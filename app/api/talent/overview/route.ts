import { q } from "@/lib/db";
import { route } from "@/lib/http";
import { requireRole } from "@/lib/auth";
import { discoverJobs } from "@/lib/services";
import { talentCompletion } from "@/lib/profile";

export const GET = route(async () => {
  const u = await requireRole("talent");
  const [jobs, prof, completion, n, recentMessages, saved] = await Promise.all([
    discoverJobs(u.id, {}),
    q.get("SELECT profile_views FROM job_seeker_profiles WHERE user_id=?", u.id),
    talentCompletion(u.id),
    q.get<any>(`SELECT (SELECT COUNT(*) FROM matches WHERE talent_id=?) matches,
      (SELECT COUNT(*) FROM proposals WHERE talent_id=? AND status IN ('submitted','under_review','shortlisted','interview_requested')) pending,
      (SELECT COUNT(*) FROM employment_records WHERE talent_id=? AND status IN ('hired','in_progress','offer_made')) active,
      (SELECT COUNT(*) FROM proposals WHERE talent_id=? AND status<>'withdrawn') proposals,
      (SELECT COUNT(*) FROM saved_jobs WHERE user_id=?) saved`, u.id, u.id, u.id, u.id, u.id),
    q.all(`SELECT m.body,m.created_at,c.id cid,u.name sender FROM messages m JOIN conversations c ON c.id=m.conversation_id JOIN users u ON u.id=m.sender_id WHERE c.talent_id=? AND m.is_system=0 ORDER BY m.id DESC LIMIT 4`, u.id),
    q.all("SELECT j.id,j.title FROM saved_jobs s JOIN job_listings j ON j.id=s.job_id WHERE s.user_id=? AND j.status='active' LIMIT 5", u.id),
  ]);
  return {
    completion, recommendations: jobs.filter((j) => !j.proposal).slice(0, 6),
    metrics: { matches: n.matches, pending: n.pending, active: n.active, proposals: n.proposals, views: prof?.profile_views ?? 0, saved: n.saved },
    recentMessages, saved,
  };
});
