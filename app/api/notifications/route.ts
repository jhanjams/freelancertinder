import { z } from "zod";
import { q } from "@/lib/db";
import { route, body } from "@/lib/http";
import { requireUser } from "@/lib/auth";
export const GET = route(async (req) => {
  const u = await requireUser(); const limit = Math.min(Number(req.nextUrl.searchParams.get("limit") || 30), 200);
  return { notifications: await q.all("SELECT * FROM notifications WHERE user_id=? ORDER BY id DESC LIMIT ?", u.id, limit), unread: (await q.get<{ c: number }>("SELECT COUNT(*) c FROM notifications WHERE user_id=? AND read=0", u.id))!.c };
});
export const POST = route(async (req) => {
  const u = await requireUser();
  const d = z.object({ id: z.number().optional(), all: z.boolean().optional() }).parse(await body(req));
  if (d.all) await q.run("UPDATE notifications SET read=1 WHERE user_id=?", u.id); else if (d.id) await q.run("UPDATE notifications SET read=1 WHERE id=? AND user_id=?", d.id, u.id);
  return { ok: true };
});
