import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { q } from "@/lib/db";
import { route, HttpError } from "@/lib/http";
import { createSession, hashPassword } from "@/lib/auth";
import { appBase } from "@/lib/linkedin";

// Step 2: exchange the code, read name/email/photo from LinkedIn's userinfo, sign in or create the account.
// LinkedIn's public API does NOT provide work history or skills, so those are still filled in on PICK ME.
export const GET = route(async (req) => {
  const sp = req.nextUrl.searchParams; const cookie = req.cookies.get("pm_li_state")?.value || ""; const [state, intent] = cookie.split(":");
  const fail = (m: string) => NextResponse.redirect(`${appBase(req)}/login?error=${encodeURIComponent(m)}`);
  if (sp.get("error")) return fail("LinkedIn sign-in was cancelled.");
  if (!state || state !== sp.get("state") || !sp.get("code")) return fail("LinkedIn sign-in could not be verified. Please try again.");
  const tok: any = await (await fetch("https://www.linkedin.com/oauth/v2/accessToken", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ grant_type: "authorization_code", code: sp.get("code")!, redirect_uri: `${appBase(req)}/api/auth/linkedin/callback`, client_id: process.env.LINKEDIN_CLIENT_ID!, client_secret: process.env.LINKEDIN_CLIENT_SECRET! }) })).json().catch(() => ({}));
  if (!tok.access_token) return fail("LinkedIn didn't accept the sign-in. Check the app's redirect URL.");
  const me: any = await (await fetch("https://api.linkedin.com/v2/userinfo", { headers: { authorization: `Bearer ${tok.access_token}` } })).json().catch(() => ({}));
  if (!me.sub || !me.email) return fail("LinkedIn didn't share an email address.");
  const email = String(me.email).toLowerCase();
  let u = await q.get("SELECT * FROM users WHERE linkedin_sub=?", me.sub) || await q.get("SELECT * FROM users WHERE email=?", email);
  if (u?.status === "suspended") return fail("This account has been suspended.");
  if (u && await q.get("SELECT 1 FROM user_roles WHERE user_id=? AND role='admin'", u.id)) return fail("Admin accounts must sign in with a password.");
  if (!u) {
    const id = await q.tx(async () => { const uid = (await q.run("INSERT INTO users(email,password_hash,name,avatar_url,email_verified,linkedin_sub) VALUES (?,?,?,?,1,?)", email, hashPassword(randomBytes(24).toString("hex")), me.name || email.split("@")[0], me.picture || null, me.sub)).lastInsertRowid; await q.run("INSERT INTO user_roles(user_id,role) VALUES (?,?)", uid, intent === "recruiter" ? "recruiter" : "talent"); return uid; });
    u = (await q.get("SELECT * FROM users WHERE id=?", id))!;
  } else if (!u.linkedin_sub) await q.run("UPDATE users SET linkedin_sub=?, avatar_url=COALESCE(avatar_url,?) WHERE id=?", me.sub, me.picture || null, u.id);
  await createSession(u.id);
  const roles = (await q.all("SELECT role FROM user_roles WHERE user_id=?", u.id)).map((r) => r.role);
  const next = roles.includes("admin") ? "/admin" : roles.includes("talent") ? (u.onboarded_talent ? "/talent" : "/onboarding/talent") : (u.onboarded_recruiter ? "/recruiter" : "/onboarding/recruiter");
  const res = NextResponse.redirect(`${appBase(req)}${next}`); res.cookies.delete("pm_li_state"); return res;
});
