import { q } from "@/lib/db";
import { route } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { jobCard } from "@/lib/services";
import { scoreFor } from "@/lib/match-data";

export const GET = route(async (req) => {
  const u = await requireUser(); const side = req.nextUrl.searchParams.get("side") === "recruiter" ? "recruiter" : "talent";
  const rows = q.all(`SELECT m.* FROM matches m WHERE ${side === "talent" ? "m.talent_id" : "m.recruiter_id"}=? ORDER BY m.created_at DESC`, u.id);
  return { matches: rows.map((m) => {
    const j = q.get("SELECT * FROM job_listings WHERE id=?", m.job_id); const other = q.get("SELECT u.id,u.name,u.avatar_url,p.headline,p.city FROM users u LEFT JOIN job_seeker_profiles p ON p.user_id=u.id WHERE u.id=?", side === "talent" ? m.recruiter_id : m.talent_id);
    const comp = j ? q.get("SELECT name,logo_url FROM companies WHERE id=?", j.company_id) : null;
    return { id: m.id, createdAt: m.created_at, score: scoreFor(m.talent_id, m.job_id)?.overall ?? m.score, job: j ? jobCard(j) : null, talent: q.get("SELECT u.id,u.name,u.avatar_url,p.headline,p.city FROM users u LEFT JOIN job_seeker_profiles p ON p.user_id=u.id WHERE u.id=?", m.talent_id), company: comp, other,
      conversationId: q.get("SELECT id FROM conversations WHERE job_id=? AND talent_id=?", m.job_id, m.talent_id)?.id, proposalStatus: q.get("SELECT status FROM proposals WHERE job_id=? AND talent_id=?", m.job_id, m.talent_id)?.status, employment: q.get("SELECT id,status FROM employment_records WHERE job_id=? AND talent_id=?", m.job_id, m.talent_id) || null, jobId: m.job_id, talentId: m.talent_id };
  }) };
});
