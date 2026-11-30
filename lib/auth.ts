import { cookies } from "next/headers";
import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { q } from "./db.ts";
import { HttpError } from "./http.ts";

export type SessionUser = {
  id: number; email: string; name: string; phone: string | null; avatar_url: string | null; status: string; is_demo: number;
  onboarded_talent: number; onboarded_recruiter: number; roles: string[]; isAdmin: boolean; isTalent: boolean; isRecruiter: boolean;
};
const COOKIE = "pm_session";
const DAYS = 30;

export async function createSession(userId: number) {
  const token = randomBytes(32).toString("hex");
  const exp = new Date(Date.now() + DAYS * 86400000).toISOString().replace("T", " ").slice(0, 19);
  await q.run("INSERT INTO sessions(token,user_id,expires_at) VALUES (?,?,?)", token, userId, exp);
  await q.run("UPDATE users SET last_login_at=datetime('now') WHERE id=?", userId);
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: DAYS * 86400 });
}
export async function destroySession() {
  const c = await cookies(); const t = c.get(COOKIE)?.value;
  if (t) await q.run("DELETE FROM sessions WHERE token=?", t);
  c.delete(COOKIE);
}
export async function getUser(): Promise<SessionUser | null> {
  const t = (await cookies()).get(COOKIE)?.value;
  if (!t) return null;
  const u = await q.get(`SELECT u.*, COALESCE(array_agg(r.role) FILTER (WHERE r.role IS NOT NULL), '{}') AS roles FROM sessions s JOIN users u ON u.id=s.user_id LEFT JOIN user_roles r ON r.user_id=u.id WHERE s.token=? AND s.expires_at > datetime('now') GROUP BY u.id`, t);
  if (!u || u.status !== "active") return null;
  const roles: string[] = u.roles || [];
  return { id: u.id, email: u.email, name: u.name, phone: u.phone, avatar_url: u.avatar_url, status: u.status, is_demo: u.is_demo, onboarded_talent: u.onboarded_talent, onboarded_recruiter: u.onboarded_recruiter, roles, isAdmin: roles.includes("admin"), isTalent: roles.includes("talent"), isRecruiter: roles.includes("recruiter") };
}
export async function requireUser(): Promise<SessionUser> {
  const u = await getUser(); if (!u) throw new HttpError(401, "Please sign in to continue."); return u;
}
export async function requireRole(role: "talent" | "recruiter" | "admin"): Promise<SessionUser> {
  const u = await requireUser();
  if (!u.roles.includes(role)) throw new HttpError(403, `This area needs the ${role} role.`);
  return u;
}
export const hashPassword = (p: string) => bcrypt.hashSync(p, 10);
export const checkPassword = (p: string, h: string) => bcrypt.compareSync(p, h);

/** Simple DB-backed sliding-window rate limiter: ONE query (count + conditional insert). */
export async function rateLimit(key: string, max: number, windowSec = 60) {
  const now = Date.now(), cutoff = now - windowSec * 1000;
  const ok = await q.get(`WITH c AS (SELECT COUNT(*)::int n FROM rate_limits WHERE key=? AND ts >= ?) INSERT INTO rate_limits(key,ts) SELECT ?::text, ?::bigint FROM c WHERE c.n < ? RETURNING 1 AS ok`, key, cutoff, key, now, max);
  if (!ok) throw new HttpError(429, "Too many attempts. Please wait a minute and try again.");
  if (Math.random() < 0.05) q.run("DELETE FROM rate_limits WHERE ts < ?", now - 3600 * 1000).catch(() => {}); // tidy old rows now and then
}
