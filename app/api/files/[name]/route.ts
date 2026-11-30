import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { q } from "@/lib/db";
import { route, HttpError } from "@/lib/http";
import { requireUser } from "@/lib/auth";

// Access control for uploads. Sensitive docs (resume, certificates, verification) are NEVER public.
export const GET = route(async (_req, ctx) => {
  const u = await requireUser();
  const { name } = await ctx.params;
  if (!/^[a-f0-9]{32}\.(jpg|png|webp|svg|pdf)$/.test(name)) throw new HttpError(404, "Not found");
  const f = await q.get("SELECT name,owner_id,kind,original_name,mime FROM files WHERE name=?", name);
  if (!f) throw new HttpError(404, "Not found");
  let ok = f.owner_id === u.id || u.isAdmin;
  if (!ok && (f.kind === "avatar" || f.kind === "logo")) ok = true;
  if (!ok && f.kind === "portfolio") ok = u.isRecruiter || u.isTalent; // portfolio work is meant to be seen by signed-in users
  if (!ok && f.kind === "resume") ok = !!await q.get(`SELECT 1 FROM job_listings j JOIN proposals p ON p.job_id=j.id WHERE j.recruiter_id=? AND p.talent_id=?`, u.id, f.owner_id) || !!await q.get("SELECT 1 FROM matches WHERE recruiter_id=? AND talent_id=?", u.id, f.owner_id);
  if (!ok) throw new HttpError(403, "You don't have access to this file.");
  let buf: Buffer | null = (await q.get("SELECT data FROM files WHERE name=?", name))?.data ?? null;
  if (!buf) { try { buf = fs.readFileSync(path.join(process.cwd(), "data", "uploads", name)); } catch { throw new HttpError(404, "File not found"); } } // legacy files saved on local disk
  return new NextResponse(new Uint8Array(buf), { headers: { "content-type": f.mime, "content-disposition": `inline; filename="${(f.original_name || name).replace(/[^\w.\- ]/g, "_")}"`, "x-content-type-options": "nosniff", "cache-control": "private, max-age=300", "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; img-src data:" } });
});
