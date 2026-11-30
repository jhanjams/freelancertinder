import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { q } from "@/lib/db";
import { route } from "@/lib/http";
import { createSession, hashPassword } from "@/lib/auth";
import { appBase } from "@/lib/linkedin";
import { supabaseAuthClient } from "@/lib/supabase";

// Step 2: Supabase redirects back with ?code=. Exchange it, read the verified Google identity, then sign in or create the PICK ME account.
export const GET = route(async (req) => {
  const sp = req.nextUrl.searchParams; const base = appBase(req);
  const fail = (m: string) => NextResponse.redirect(`${base}/login?error=${encodeURIComponent(m)}`);
  if (sp.get("error") || !sp.get("code")) return fail("Google sign-in was cancelled.");
  const supabase = await supabaseAuthClient();
  const { error } = await supabase.auth.exchangeCodeForSession(sp.get("code")!);
  if (error) return fail("Google sign-in could not be verified. Please try again.");
  const { data: { user: gu } } = await supabase.auth.getUser();
  await supabase.auth.signOut({ scope: "local" }); // we only needed the identity; PICK ME uses its own session cookie
  const email = gu?.email?.toLowerCase();
  if (!gu || !email || !gu.email_confirmed_at) return fail("Google didn't share a verified email address.");

  const meta: any = gu.user_metadata || {};
  const name = String(meta.full_name || meta.name || email.split("@")[0]).slice(0, 80);
  const intent = sp.get("role") === "recruiter" ? "recruiter" : "talent";
  let u = await q.get("SELECT * FROM users WHERE auth_id=?", gu.id) || await q.get("SELECT * FROM users WHERE email=?", email);
  if (u?.status === "suspended") return fail("This account has been suspended. Contact support.");
  if (u && await q.get("SELECT 1 FROM user_roles WHERE user_id=? AND role='admin'", u.id)) return fail("Admin accounts must sign in with a password.");
  if (!u) {
    const id = await q.tx(async () => {
      const uid = (await q.run("INSERT INTO users(email,password_hash,name,avatar_url,email_verified,auth_id,auth_provider) VALUES (?,?,?,?,1,?,'google')", email, hashPassword(randomBytes(24).toString("hex")), name, meta.avatar_url || meta.picture || null, gu.id)).lastInsertRowid;
      await q.run("INSERT INTO user_roles(user_id,role) VALUES (?,?)", uid, intent);
      return uid;
    });
    u = (await q.get("SELECT * FROM users WHERE id=?", id))!;
  } else if (!u.auth_id) await q.run("UPDATE users SET auth_id=?, avatar_url=COALESCE(avatar_url,?) WHERE id=?", gu.id, meta.avatar_url || meta.picture || null, u.id);

  await createSession(u.id);
  const roles = (await q.all("SELECT role FROM user_roles WHERE user_id=?", u.id)).map((r) => r.role);
  const next = roles.includes("talent") ? (u.onboarded_talent ? "/talent" : "/onboarding/talent") : (u.onboarded_recruiter ? "/recruiter" : "/onboarding/recruiter");
  return NextResponse.redirect(`${base}${next}`);
});
