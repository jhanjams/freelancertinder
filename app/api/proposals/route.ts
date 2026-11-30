import { z } from "zod";
import { q } from "@/lib/db";
import { route, body } from "@/lib/http";
import { requireRole, rateLimit } from "@/lib/auth";
import { submitProposal, proposalOut, jobCard } from "@/lib/services";
import { scoreFor } from "@/lib/match-data";

const schema = z.object({
  jobId: z.number(), intro: z.string().trim().min(20, "Write a short introduction (at least 20 characters)").max(2000),
  contribution: z.string().trim().max(1000).optional().or(z.literal("")), amount: z.coerce.number().min(0).nullable().optional(),
  unit: z.enum(["hour", "day", "month", "project"]).default("project"), timeline: z.string().trim().max(120).optional().or(z.literal("")),
  skillIds: z.array(z.number()).max(30).default([]), attachments: z.array(z.number()).max(6).default([]), aiAssisted: z.boolean().optional(),
});
export const GET = route(async () => {
  const u = await requireRole("talent");
  const rows = q.all("SELECT * FROM proposals WHERE talent_id=? ORDER BY updated_at DESC", u.id);
  return { proposals: rows.map((p) => { const j = q.get("SELECT * FROM job_listings WHERE id=?", p.job_id); return { ...proposalOut(p), job: j ? jobCard(j, null, u.id) : null, matched: !!q.get("SELECT 1 FROM matches WHERE job_id=? AND talent_id=?", p.job_id, u.id), employment: q.get("SELECT id,status FROM employment_records WHERE job_id=? AND talent_id=?", p.job_id, u.id) || null, conversationId: q.get("SELECT id FROM conversations WHERE job_id=? AND talent_id=?", p.job_id, u.id)?.id ?? null, liveScore: scoreFor(u.id, p.job_id)?.overall }; }) };
});
export const POST = route(async (req) => {
  const u = await requireRole("talent");
  rateLimit("proposal:" + u.id, 30);
  const d = schema.parse(await body(req));
  return submitProposal(u.id, { ...d, contribution: d.contribution || undefined, timeline: d.timeline || undefined });
});
