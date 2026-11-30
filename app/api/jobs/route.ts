import { q } from "@/lib/db";
import { route, body } from "@/lib/http";
import { requireRole } from "@/lib/auth";
import { jobSchema, saveJob } from "@/lib/jobs";
import { jobCard } from "@/lib/services";
import { rankTalentForJob } from "@/lib/match-data";
import { notify } from "@/lib/notify";

export const GET = route(async (req) => {
  const u = await requireRole("recruiter");
  const status = req.nextUrl.searchParams.get("status");
  const jobs = await q.all(`SELECT * FROM job_listings WHERE recruiter_id=? AND status<>'removed' ${status ? "AND status=?" : ""} ORDER BY created_at DESC`, ...(status ? [u.id, status] : [u.id]));
  return { jobs: await Promise.all(jobs.map(async (j) => ({ ...await jobCard(j), proposals: (await q.get("SELECT COUNT(*) c FROM proposals WHERE job_id=? AND status<>'withdrawn'", j.id))!.c, matches: (await q.get("SELECT COUNT(*) c FROM matches WHERE job_id=?", j.id))!.c, shortlisted: (await q.get("SELECT COUNT(*) c FROM shortlists WHERE job_id=? AND kind='shortlist'", j.id))!.c }))) };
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
