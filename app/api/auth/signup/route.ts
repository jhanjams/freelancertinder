import { z } from "zod";
import { q } from "@/lib/db";
import { route, body, HttpError } from "@/lib/http";
import { createSession, hashPassword, rateLimit } from "@/lib/auth";

const schema = z.object({
  name: z.string().trim().min(2, "Enter your full name").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(8, "Use at least 8 characters").max(100),
  intent: z.enum(["talent", "recruiter"]),
});
export const POST = route(async (req) => {
  await rateLimit("signup:" + (req.headers.get("x-forwarded-for") || "local"), 20);
  const d = schema.parse(await body(req));
  if (await q.get("SELECT 1 FROM users WHERE email=?", d.email)) throw new HttpError(409, "An account with this email already exists. Try signing in.");
  const id = await q.tx(async () => {
    // Admin is NEVER created here; roles are limited to talent/recruiter by the schema above.
    const uid = (await q.run("INSERT INTO users(email,password_hash,name,email_verified) VALUES (?,?,?,1)", d.email, hashPassword(d.password), d.name)).lastInsertRowid;
    await q.run("INSERT INTO user_roles(user_id,role) VALUES (?,?)", uid, d.intent);
    return uid;
  });
  await createSession(id);
  return { ok: true, next: `/onboarding/${d.intent}` };
});
