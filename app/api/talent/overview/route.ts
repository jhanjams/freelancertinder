import { q } from "@/lib/db";
import { route } from "@/lib/http";
import { requireRole } from "@/lib/auth";
import { discoverJobs } from "@/lib/services";
import { talentCompletion } from "@/lib/profile";

export const GET = route(async () => {
  const u = await requireRole("talent");
  const c = async (sql: string, ...p: any[]) => (await q.get<{ c: number }>(sql, ...p))!.c;
  const recs = (await discoverJobs(u.id, {})).filter((j) => !j.proposal).slice(0, 6);
  const prof = await q.get("SELECT profile_views FROM job_seeker_profiles WHERE user_id=?", u.id);
  return {
    completion: await talentCompletion(u.id), recommendations: recs,
    metrics: { matches: await c("SELECT COUNT(*) c FROM matches WHERE talent_id=?", u.id), pending: await c("SELECT COUNT(*) c FROM proposals WHERE talent_id=? AND status IN ('submitted','under_review','shortlisted','interview_requested')", u.id), active: await c("SELECT COUNT(*) c FROM employment_records WHERE talent_id=? AND status IN ('hired','in_progress','offer_made')", u.id), proposals: await c("SELECT COUNT(*) c FROM proposals WHERE talent_id=? AND status<>'withdrawn'", u.id), views: prof?.profile_views ?? 0, saved: await c("SELECT COUNT(*) c FROM saved_jobs WHERE user_id=?", u.id) },
    recentMessages: await q.all(`SELECT m.body,m.created_at,c.id cid,u.name sender FROM messages m JOIN conversations c ON c.id=m.conversation_id JOIN users u ON u.id=m.sender_id WHERE c.talent_id=? AND m.is_system=0 ORDER BY m.id DESC LIMIT 4`, u.id),
    saved: await q.all("SELECT j.id,j.title FROM saved_jobs s JOIN job_listings j ON j.id=s.job_id WHERE s.user_id=? AND j.status='active' LIMIT 5", u.id),
  };
});
