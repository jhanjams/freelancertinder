import { z } from "zod";
import { q } from "@/lib/db";
import { route, body } from "@/lib/http";
import { requireUser, rateLimit } from "@/lib/auth";
import { conversationFor } from "@/lib/services";
import { notify, activity } from "@/lib/notify";

export const GET = route(async (req, ctx) => {
  const u = await requireUser(); const c = await conversationFor(u.id, Number((await ctx.params).id));
  await q.run("UPDATE messages SET read_at=datetime('now') WHERE conversation_id=? AND sender_id<>? AND read_at IS NULL", c.id, u.id);
  const after = Number(req.nextUrl.searchParams.get("after") || 0);
  return { messages: await q.all("SELECT id,sender_id,body,is_system,read_at,created_at FROM messages WHERE conversation_id=? AND id>? ORDER BY id", c.id, after), me: u.id };
});
export const POST = route(async (req, ctx) => {
  const u = await requireUser(); const c = await conversationFor(u.id, Number((await ctx.params).id));
  await rateLimit("msg:" + u.id, 60);
  const d = z.object({ body: z.string().trim().min(1, "Write a message").max(2000) }).parse(await body(req));
  const id = (await q.run("INSERT INTO messages(conversation_id,sender_id,body) VALUES (?,?,?)", c.id, u.id, d.body)).lastInsertRowid;
  const other = c.talent_id === u.id ? c.recruiter_id : c.talent_id;
  const recent = await q.get("SELECT 1 FROM notifications WHERE user_id=? AND type='message' AND read=0 AND link=? AND created_at > datetime('now','-10 minutes')", other, `/${c.talent_id === u.id ? "recruiter" : "talent"}/messages?c=${c.id}`);
  if (!recent) await notify(other, "message", "New message", `${u.name} sent you a message.`, `/${c.talent_id === u.id ? "recruiter" : "talent"}/messages?c=${c.id}`);
  await activity(u.id, "message");
  return { id };
});
