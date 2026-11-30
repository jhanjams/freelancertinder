import { q } from "@/lib/db";
import { route, body } from "@/lib/http";
import { requireRole } from "@/lib/auth";
import { jobSchema, saveJob } from "@/lib/jobs";
import { jobCards } from "@/lib/services";
import { rankTalentForJob } from "@/lib/match-data";
import { notify } from "@/lib/notify";

export const GET = route(async (req) => {
  const u = await requireRole("recruiter");
  const status = req.nextUrl.searchParams.get("status");
  const jobs = await q.all(`SELECT * FROM job_listings WHERE recruiter_id=? AND status<>'removed' ${status ? "AND status=?" : ""} ORDER BY created_at DESC`, ...(status ? [u.id, status] : [u.id]));
  const ids = jobs.map((j) => j.id);
  const [cards, props, mats, shorts] = await Promise.all([
    jobCards(jobs),
    ids.length ? q.all("SELECT job_id, COUNT(*) c FROM proposals WHERE status<>'withdrawn' AND job_id = ANY(?::int[]) GROUP BY job_id", ids) : [],
    ids.length ? q.all("SELECT job_id, COUNT(*) c FROM matches WHERE job_id = ANY(?::int[]) GROUP BY job_id", ids) : [],
    ids.length ? q.all("SELECT job_id, COUNT(*) c FROM shortlists WHERE kind='shortlist' AND job_id = ANY(?::int[]) GROUP BY job_id", ids) : [],
  ]);
  const cnt = (rows: any[]) => new Map(rows.map((r) => [r.job_id, r.c as number]));
  const P = cnt(props), M = cnt(mats), S = cnt(shorts);
  return { jobs: cards.map((c) => ({ ...c, proposals: P.get(c.id) || 0, matches: M.get(c.id) || 0, shortlisted: S.get(c.id) || 0 })) };
});
export const POST = route(async (req) => {
  const u = await requireRole("recruiter");
  const d = jobSchema.parse(await body(req));
  const id = await saveJob(u.id, d);
  const job = (await q.get("SELECT * FROM job_listings WHERE id=?", id))!;
  // Auto-run matching on publish and notify the top relevant candidates (without exposing the recruiter's private data).
  const top = job.status === "active" ? await rankTalentForJob(job, 5) : [];
  for (const t of top.filter((x) => x.match.overall >= 70 && x.match.eligible).slice(0, 3)) await notify(t.talentId, "recommendation", "New opportunity selected for you", `“${job.title}” looks like a ${t.match.overall}% match.`, "/talent/discover");
  return { ok: true, id, topCandidateIds: top.map((t) => ({ id: t.talentId, score: t.match.overall })) };
});
