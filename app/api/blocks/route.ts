import { z } from "zod";
import { q } from "@/lib/db";
import { route, body, HttpError } from "@/lib/http";
import { requireUser } from "@/lib/auth";
export const GET = route(async () => { const u = await requireUser(); return { blocked: await q.all("SELECT b.blocked_id id, u.name FROM blocks b JOIN users u ON u.id=b.blocked_id WHERE b.blocker_id=?", u.id) }; });
export const POST = route(async (req) => {
  const u = await requireUser();
  const d = z.object({ userId: z.number(), block: z.boolean().default(true) }).parse(await body(req));
  if (d.userId === u.id) throw new HttpError(400, "You can't block yourself.");
  if (d.block) await q.run("INSERT OR IGNORE INTO blocks(blocker_id,blocked_id) VALUES (?,?)", u.id, d.userId); else await q.run("DELETE FROM blocks WHERE blocker_id=? AND blocked_id=?", u.id, d.userId);
  return { ok: true };
});
