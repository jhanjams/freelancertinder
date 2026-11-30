import { z } from "zod";
import { q } from "@/lib/db";
import { route, body, HttpError } from "@/lib/http";
import { hashPassword } from "@/lib/auth";
export const POST = route(async (req) => {
  const d = z.object({ token: z.string().min(10), password: z.string().min(8, "Use at least 8 characters").max(100) }).parse(await body(req));
  const r = await q.get("SELECT * FROM password_resets WHERE token=? AND used=0 AND expires_at > datetime('now')", d.token);
  if (!r) throw new HttpError(400, "This reset link is invalid or has expired.");
  await q.tx(async () => { await q.run("UPDATE users SET password_hash=? WHERE id=?", hashPassword(d.password), r.user_id); await q.run("UPDATE password_resets SET used=1 WHERE token=?", d.token); await q.run("DELETE FROM sessions WHERE user_id=?", r.user_id); });
  return { ok: true };
});
