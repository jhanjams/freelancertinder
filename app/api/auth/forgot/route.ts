import { z } from "zod";
import { randomBytes } from "node:crypto";
import { q } from "@/lib/db";
import { route, body } from "@/lib/http";
import { rateLimit } from "@/lib/auth";

// No email provider in local mode: the reset link is returned (demo mode) and logged. In production, wire an email sender here.
export const POST = route(async (req) => {
  const d = z.object({ email: z.string().trim().toLowerCase().email("Enter a valid email") }).parse(await body(req));
  await rateLimit("forgot:" + d.email, 5);
  const u = await q.get("SELECT id FROM users WHERE email=?", d.email);
  let link: string | undefined;
  if (u) {
    const token = randomBytes(24).toString("hex");
    await q.run("INSERT INTO password_resets(token,user_id,expires_at) VALUES (?,?,datetime('now','+1 hour'))", token, u.id);
    link = `/reset-password?token=${token}`;
    if (process.env.NODE_ENV !== "production") console.log("[pickme] password reset link (demo mode, no email provider):", link); // never log reset tokens in production
  }
  // Same message either way so accounts can't be enumerated; demo link only exposed outside production.
  return { ok: true, message: "If an account exists for that email, a reset link has been sent.", demoLink: process.env.NODE_ENV !== "production" ? link : undefined };
});
