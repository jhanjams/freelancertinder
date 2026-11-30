import { q } from "@/lib/db";
import { route } from "@/lib/http";
import { requireRole } from "@/lib/auth";
import { proposalOut, talentCard, jobCard } from "@/lib/services";
import { scoreFor } from "@/lib/match-data";

export const GET = route(async (req) => {
  const u = await requireRole("recruiter");
  const jobId = Number(req.nextUrl.searchParams.get("jobId") || 0);
  const jobs = q.all("SELECT * FROM job_listings WHERE recruiter_id=? AND status<>'removed' ORDER BY id DESC", u.id);
  const rows = q.all(`SELECT p.* FROM proposals p JOIN job_listings j ON j.id=p.job_id WHERE j.recruiter_id=? ${jobId ? "AND j.id=?" : ""} AND p.status<>'withdrawn' ORDER BY p.match_score DESC, p.created_at DESC`, ...(jobId ? [u.id, jobId] : [u.id]));
  const applications = rows.map((p) => {
    const m = scoreFor(p.talent_id, p.job_id);
    return { proposal: proposalOut(p), candidate: talentCard(p.talent_id, u.id, m, p.job_id), job: { id: p.job_id, title: q.get("SELECT title FROM job_listings WHERE id=?", p.job_id)!.title }, matched: !!q.get("SELECT 1 FROM matches WHERE job_id=? AND talent_id=?", p.job_id, p.talent_id), employment: q.get("SELECT id,status FROM employment_records WHERE job_id=? AND talent_id=?", p.job_id, p.talent_id) || null };
  });
  return { applications, jobs: jobs.map((j) => ({ id: j.id, title: j.title, status: j.status })), jobCard: jobId ? jobCard(q.get("SELECT * FROM job_listings WHERE id=? AND recruiter_id=?", jobId, u.id) || jobs[0]) : null };
});
