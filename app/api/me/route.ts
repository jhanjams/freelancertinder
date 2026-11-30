import { z } from "zod";
import { q } from "@/lib/db";
import { route, body, HttpError } from "@/lib/http";
import { getUser, requireUser } from "@/lib/auth";

export const GET = route(async () => {
  const u = await getUser();
  if (!u) return { user: null };
  const unread = (await q.get<{ c: number }>("SELECT COUNT(*) c FROM notifications WHERE user_id=? AND read=0", u.id))!.c;
  const unreadMsgs = (await q.get<{ c: number }>(`SELECT COUNT(*) c FROM messages m JOIN conversations c ON c.id=m.conversation_id WHERE (c.talent_id=? OR c.recruiter_id=?) AND m.sender_id<>? AND m.read_at IS NULL AND m.is_system=0`, u.id, u.id, u.id))!.c;
  return { user: { ...u, unread, unreadMsgs } };
});
// Activate the second capability on the same account (no second account needed).
export const POST = route(async (req) => {
  const u = await requireUser();
  const { role } = z.object({ role: z.enum(["talent", "recruiter"]) }).parse(await body(req));
  if (!u.roles.includes(role)) await q.run("INSERT INTO user_roles(user_id,role) VALUES (?,?)", u.id, role);
  const onboarded = role === "talent" ? u.onboarded_talent : u.onboarded_recruiter;
  return { ok: true, next: onboarded ? `/${role}` : `/onboarding/${role}` };
});
