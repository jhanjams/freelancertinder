import { q } from "@/lib/db";
import { route } from "@/lib/http";
import { requireRole } from "@/lib/auth";
import { proposalOuts, talentCards, jobCard } from "@/lib/services";
import { scorePairs } from "@/lib/match-data";

export const GET = route(async (req) => {
  const u = await requireRole("recruiter");
  const jobId = Number(req.nextUrl.searchParams.get("jobId") || 0);
  const [jobs, rows] = await Promise.all([
    q.all("SELECT * FROM job_listings WHERE recruiter_id=? AND status<>'removed' ORDER BY id DESC", u.id),
    q.all(`SELECT p.* FROM proposals p JOIN job_listings j ON j.id=p.job_id WHERE j.recruiter_id=? ${jobId ? "AND j.id=?" : ""} AND p.status<>'withdrawn' ORDER BY p.match_score DESC, p.created_at DESC`, ...(jobId ? [u.id, jobId] : [u.id])),
  ]);
  const jids = [...new Set(rows.map((p) => p.job_id))], tids = [...new Set(rows.map((p) => p.talent_id))];
  const [jobRows, matchRows, empRows, pouts] = await Promise.all([
    jids.length ? q.all("SELECT * FROM job_listings WHERE id = ANY(?::int[])", jids) : [],
    jids.length ? q.all("SELECT job_id,talent_id FROM matches WHERE job_id = ANY(?::int[]) AND talent_id = ANY(?::int[])", jids, tids) : [],
    jids.length ? q.all("SELECT id,status,job_id,talent_id FROM employment_records WHERE job_id = ANY(?::int[]) AND talent_id = ANY(?::int[])", jids, tids) : [],
    proposalOuts(rows),
  ]);
  const JM = new Map(jobRows.map((j) => [j.id, j])), MT = new Set(matchRows.map((m) => `${m.job_id}:${m.talent_id}`)), EM = new Map(empRows.map((e) => [`${e.job_id}:${e.talent_id}`, { id: e.id, status: e.status }]));
  const scores = await scorePairs(rows.map((p) => ({ talentId: p.talent_id, job: JM.get(p.job_id) })));
  const cards = await talentCards(rows.map((p, i) => ({ id: p.talent_id, match: scores[i], jobId: p.job_id })), u.id);
  const applications = rows.map((p, i) => ({ proposal: pouts[i], candidate: cards[i], job: { id: p.job_id, title: JM.get(p.job_id)?.title }, matched: MT.has(`${p.job_id}:${p.talent_id}`), employment: EM.get(`${p.job_id}:${p.talent_id}`) || null }));
  return { applications, jobs: jobs.map((j) => ({ id: j.id, title: j.title, status: j.status })), jobCard: jobId ? await jobCard(await q.get("SELECT * FROM job_listings WHERE id=? AND recruiter_id=?", jobId, u.id) || jobs[0]) : null };
});
