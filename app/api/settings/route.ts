import { z } from "zod";
import { q } from "@/lib/db";
import { route, body, HttpError } from "@/lib/http";
import { requireUser, checkPassword, hashPassword } from "@/lib/auth";
export const GET = route(async () => { const u = await requireUser(); const r = (await q.get("SELECT privacy_show_phone p, privacy_show_email e, privacy_discoverable d, public_profile pp FROM users WHERE id=?", u.id))!; return { publicProfile: !!r.pp, id: u.id, showPhone: !!r.p, showEmail: !!r.e, discoverable: !!r.d, email: u.email }; });
export const PUT = route(async (req) => {
  const u = await requireUser(); const raw = await body(req);
  if (raw.newPassword !== undefined) {
    const d = z.object({ currentPassword: z.string(), newPassword: z.string().min(8, "Use at least 8 characters").max(100) }).parse(raw);
    const row = (await q.get("SELECT password_hash h FROM users WHERE id=?", u.id))!;
    if (!checkPassword(d.currentPassword, row.h)) throw new HttpError(400, "Current password is incorrect.");
    await q.run("UPDATE users SET password_hash=? WHERE id=?", hashPassword(d.newPassword), u.id);
    return { ok: true };
  }
  const d = z.object({ showPhone: z.boolean(), showEmail: z.boolean(), discoverable: z.boolean(), publicProfile: z.boolean().default(false) }).parse(raw);
  await q.run("UPDATE users SET privacy_show_phone=?, privacy_show_email=?, privacy_discoverable=?, public_profile=? WHERE id=?", d.showPhone ? 1 : 0, d.showEmail ? 1 : 0, d.discoverable ? 1 : 0, d.publicProfile ? 1 : 0, u.id);
  return { ok: true };
});
