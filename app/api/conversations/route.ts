import { q } from "@/lib/db";
import { route } from "@/lib/http";
import { requireUser } from "@/lib/auth";

export const GET = route(async () => {
  const u = await requireUser();
  const rows = await q.all(`SELECT c.* FROM conversations c WHERE (c.talent_id=? OR c.recruiter_id=?)
    AND NOT EXISTS (SELECT 1 FROM blocks b WHERE (b.blocker_id=? AND b.blocked_id=(CASE WHEN c.talent_id=? THEN c.recruiter_id ELSE c.talent_id END)) OR (b.blocked_id=? AND b.blocker_id=(CASE WHEN c.talent_id=? THEN c.recruiter_id ELSE c.talent_id END)))
    ORDER BY COALESCE((SELECT MAX(id) FROM messages m WHERE m.conversation_id=c.id),0) DESC`, u.id, u.id, u.id, u.id, u.id, u.id);
  return { conversations: await Promise.all(rows.map(async (c) => {
    const talentSide = c.talent_id === u.id; const otherId = talentSide ? c.recruiter_id : c.talent_id;
    const other = await q.get("SELECT u.id,u.name,u.avatar_url,p.headline FROM users u LEFT JOIN job_seeker_profiles p ON p.user_id=u.id WHERE u.id=?", otherId);
    const job = await q.get("SELECT j.id,j.title,j.status,co.name company FROM job_listings j LEFT JOIN companies co ON co.id=j.company_id WHERE j.id=?", c.job_id);
    const last = await q.get("SELECT body,created_at,sender_id FROM messages WHERE conversation_id=? ORDER BY id DESC LIMIT 1", c.id);
    const company = talentSide ? job?.company : undefined;
    return { id: c.id, talentId: c.talent_id, recruiterId: c.recruiter_id, matched: !!await q.get("SELECT 1 FROM matches WHERE job_id=? AND talent_id=?", c.job_id, c.talent_id), reason: c.reason, other: { ...other, name: talentSide ? (company || other?.name) : other?.name, person: other?.name }, job, last, unread: (await q.get<{ c: number }>("SELECT COUNT(*) c FROM messages WHERE conversation_id=? AND sender_id<>? AND read_at IS NULL AND is_system=0", c.id, u.id))!.c, talentSide };
  })) };
});
