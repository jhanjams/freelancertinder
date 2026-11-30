import { q } from "@/lib/db";
import { route } from "@/lib/http";
import { requireUser } from "@/lib/auth";

export const GET = route(async () => {
  const u = await requireUser();
  const rows = await q.all(`SELECT c.* FROM conversations c WHERE (c.talent_id=? OR c.recruiter_id=?)
    AND NOT EXISTS (SELECT 1 FROM blocks b WHERE (b.blocker_id=? AND b.blocked_id=(CASE WHEN c.talent_id=? THEN c.recruiter_id ELSE c.talent_id END)) OR (b.blocked_id=? AND b.blocker_id=(CASE WHEN c.talent_id=? THEN c.recruiter_id ELSE c.talent_id END)))
    ORDER BY COALESCE((SELECT MAX(id) FROM messages m WHERE m.conversation_id=c.id),0) DESC`, u.id, u.id, u.id, u.id, u.id, u.id);
  if (!rows.length) return { conversations: [] };
  const otherIds = [...new Set(rows.map((c) => (c.talent_id === u.id ? c.recruiter_id : c.talent_id)))], jobIds = [...new Set(rows.map((c) => c.job_id))], convIds = rows.map((c) => c.id), tids = [...new Set(rows.map((c) => c.talent_id))];
  const [others, jobs, lasts, unreads, matches] = await Promise.all([
    q.all("SELECT u.id,u.name,u.avatar_url,p.headline FROM users u LEFT JOIN job_seeker_profiles p ON p.user_id=u.id WHERE u.id = ANY(?::int[])", otherIds),
    q.all("SELECT j.id,j.title,j.status,co.name company FROM job_listings j LEFT JOIN companies co ON co.id=j.company_id WHERE j.id = ANY(?::int[])", jobIds),
    q.all("SELECT DISTINCT ON (conversation_id) conversation_id,body,created_at,sender_id FROM messages WHERE conversation_id = ANY(?::int[]) ORDER BY conversation_id, id DESC", convIds),
    q.all("SELECT conversation_id, COUNT(*) c FROM messages WHERE conversation_id = ANY(?::int[]) AND sender_id<>? AND read_at IS NULL AND is_system=0 GROUP BY conversation_id", convIds, u.id),
    q.all("SELECT job_id,talent_id FROM matches WHERE job_id = ANY(?::int[]) AND talent_id = ANY(?::int[])", jobIds, tids),
  ]);
  const O = new Map(others.map((o) => [o.id, o])), J = new Map(jobs.map((j) => [j.id, j])), L = new Map(lasts.map((l) => [l.conversation_id, { body: l.body, created_at: l.created_at, sender_id: l.sender_id }])), UN = new Map(unreads.map((r) => [r.conversation_id, r.c as number])), MT = new Set(matches.map((m) => `${m.job_id}:${m.talent_id}`));
  return { conversations: rows.map((c) => {
    const talentSide = c.talent_id === u.id; const other = O.get(talentSide ? c.recruiter_id : c.talent_id); const job = J.get(c.job_id); const company = talentSide ? job?.company : undefined;
    return { id: c.id, talentId: c.talent_id, recruiterId: c.recruiter_id, matched: MT.has(`${c.job_id}:${c.talent_id}`), reason: c.reason, other: { ...other, name: talentSide ? (company || other?.name) : other?.name, person: other?.name }, job, last: L.get(c.id), unread: UN.get(c.id) || 0, talentSide };
  }) };
});
