import { z } from "zod";
import { q } from "@/lib/db";
import { route, body } from "@/lib/http";
import { requireRole, rateLimit } from "@/lib/auth";
import { submitProposal, proposalOuts, jobCards } from "@/lib/services";
import { scorePairs } from "@/lib/match-data";

const schema = z.object({
  jobId: z.number(), intro: z.string().trim().min(20, "Write a short introduction (at least 20 characters)").max(2000),
  contribution: z.string().trim().max(1000).optional().or(z.literal("")), amount: z.coerce.number().min(0).nullable().optional(),
  unit: z.enum(["hour", "day", "month", "project"]).default("project"), timeline: z.string().trim().max(120).optional().or(z.literal("")),
  skillIds: z.array(z.number()).max(30).default([]), attachments: z.array(z.number()).max(6).default([]), aiAssisted: z.boolean().optional(),
});
export const GET = route(async () => {
  const u = await requireRole("talent");
  const rows = await q.all("SELECT * FROM proposals WHERE talent_id=? ORDER BY updated_at DESC", u.id);
  const jids = [...new Set(rows.map((p) => p.job_id))];
  const [jobRows, matchRows, empRows, convRows] = await Promise.all([
    jids.length ? q.all("SELECT * FROM job_listings WHERE id = ANY(?::int[])", jids) : [],
    q.all("SELECT job_id FROM matches WHERE talent_id=?", u.id),
    q.all("SELECT id,status,job_id FROM employment_records WHERE talent_id=?", u.id),
    q.all("SELECT id,job_id FROM conversations WHERE talent_id=?", u.id),
  ]);
  const JM = new Map(jobRows.map((j) => [j.id, j]));
  const [pouts, cards, scores] = await Promise.all([proposalOuts(rows), jobCards(jobRows, undefined, u.id), scorePairs(rows.map((p) => ({ talentId: u.id, job: JM.get(p.job_id) })))]);
  const CD = new Map(cards.map((c) => [c.id, c])), MT = new Set(matchRows.map((m) => m.job_id)), EM = new Map(empRows.map((e) => [e.job_id, { id: e.id, status: e.status }])), CV = new Map(convRows.map((c) => [c.job_id, c.id]));
  return { proposals: rows.map((p, i) => ({ ...pouts[i], job: CD.get(p.job_id) ?? null, matched: MT.has(p.job_id), employment: EM.get(p.job_id) || null, conversationId: CV.get(p.job_id) ?? null, liveScore: scores[i]?.overall })) };
});
export const POST = route(async (req) => {
  const u = await requireRole("talent");
  await rateLimit("proposal:" + u.id, 30);
  const d = schema.parse(await body(req));
  return submitProposal(u.id, { ...d, contribution: d.contribution || undefined, timeline: d.timeline || undefined });
});
