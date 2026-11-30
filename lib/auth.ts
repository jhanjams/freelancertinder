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
  const u = await q.get(`SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=? AND s.expires_at > datetime('now')`, t);
  if (!u || u.status !== "active") return null;
  const roles = (await q.all("SELECT role FROM user_roles WHERE user_id=?", u.id)).map((r) => r.role as string);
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

/** Simple DB-backed fixed-window rate limiter. */
export async function rateLimit(key: string, max: number, windowSec = 60) {
  const now = Date.now();
  await q.run("DELETE FROM rate_limits WHERE ts < ?", now - windowSec * 1000);
  const n = (await q.get<{ c: number }>("SELECT COUNT(*) c FROM rate_limits WHERE key=?", key))!.c;
  if (n >= max) throw new HttpError(429, "Too many attempts. Please wait a minute and try again.");
  await q.run("INSERT INTO rate_limits(key,ts) VALUES (?,?)", key, now);
}
