import { z } from "zod";
import { q } from "@/lib/db";
import { route, body, HttpError } from "@/lib/http";
import { createSession, checkPassword, rateLimit } from "@/lib/auth";

export const POST = route(async (req) => {
  const d = z.object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(1) }).parse(await body(req));
  await rateLimit("login:" + d.email, 10);
  const u = await q.get("SELECT * FROM users WHERE email=?", d.email);
  if (!u || !checkPassword(d.password, u.password_hash)) throw new HttpError(401, "Incorrect email or password.");
  if (u.status !== "active") throw new HttpError(403, "This account has been suspended. Contact support.");
  await createSession(u.id);
  const roles = (await q.all("SELECT role FROM user_roles WHERE user_id=?", u.id)).map((r) => r.role);
  const next = roles.includes("admin") ? "/admin" : roles.includes("talent") ? (u.onboarded_talent ? "/talent" : "/onboarding/talent") : roles.includes("recruiter") ? (u.onboarded_recruiter ? "/recruiter" : "/onboarding/recruiter") : "/";
  return { ok: true, next };
});
