import { q } from "@/lib/db";
import { route } from "@/lib/http";
import { requireRole } from "@/lib/auth";
import { rankTalentForJob } from "@/lib/match-data";
import { talentCard } from "@/lib/services";
import { recruiterCompletion } from "@/lib/profile";

export const GET = route(async () => {
  const u = await requireRole("recruiter");
  const c = async (sql: string, ...p: any[]) => (await q.get<{ c: number }>(sql, ...p))!.c;
  const jobs = await q.all("SELECT * FROM job_listings WHERE recruiter_id=? AND status='active'", u.id);
  const pipeline: Record<string, number> = {};
  for (const r of await q.all("SELECT p.status s, COUNT(*) c FROM proposals p JOIN job_listings j ON j.id=p.job_id WHERE j.recruiter_id=? GROUP BY p.status", u.id)) pipeline[r.s] = r.c;
  const picks: any[] = [];
  let recommended = 0;
  for (const j of jobs.slice(0, 6)) {
    const top = (await rankTalentForJob(j, 6)).filter((t) => t.match.overall >= 70 && t.match.eligible);
    recommended += top.length;
    for (const t of top.slice(0, 3)) picks.push({ jobId: j.id, jobTitle: j.title, talent: await talentCard(t.talentId, u.id, t.match, j.id) });
  }
  picks.sort((a, b) => b.talent.match.overall - a.talent.match.overall);
  const hired = await c("SELECT COUNT(*) c FROM employment_records WHERE recruiter_id=? AND status IN ('hired','in_progress','completed')", u.id);
  const feedback = await q.get("SELECT COUNT(*) n, SUM(relevant) y FROM recommendation_feedback WHERE user_id=? AND side='recruiter'", u.id);
  return {
    metrics: {
      activeOpenings: jobs.length, totalApplications: await c("SELECT COUNT(*) c FROM proposals p JOIN job_listings j ON j.id=p.job_id WHERE j.recruiter_id=? AND p.status<>'withdrawn'", u.id), recommended,
      pending: (pipeline.submitted || 0) + (pipeline.under_review || 0), mutualMatches: await c("SELECT COUNT(*) c FROM matches WHERE recruiter_id=?", u.id),
      shortlisted: await c("SELECT COUNT(*) c FROM shortlists WHERE recruiter_id=? AND kind='shortlist'", u.id), hired,
    },
    pipeline, picks: picks.slice(0, 6), completion: await recruiterCompletion(u.id), feedback,
    recentActivity: await q.all("SELECT p.id,p.status,p.updated_at,j.title,u.name FROM proposals p JOIN job_listings j ON j.id=p.job_id JOIN users u ON u.id=p.talent_id WHERE j.recruiter_id=? ORDER BY p.updated_at DESC LIMIT 6", u.id),
  };
});
