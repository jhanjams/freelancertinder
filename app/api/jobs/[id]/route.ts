import { z } from "zod";
import { q } from "@/lib/db";
import { route, body, HttpError } from "@/lib/http";
import { requireUser, requireRole } from "@/lib/auth";
import { jobSchema, saveJob } from "@/lib/jobs";
import { jobCard } from "@/lib/services";
import { scoreFor } from "@/lib/match-data";

export const GET = route(async (req, ctx) => {
  const u = await requireUser(); const id = Number((await ctx.params).id);
  const j = await q.get("SELECT * FROM job_listings WHERE id=?", id);
  if (!j || (j.status === "removed" && !u.isAdmin) || (!["active", "closed"].includes(j.status) && j.recruiter_id !== u.id && !u.isAdmin)) throw new HttpError(404, "Opportunity not found.");
  const match = u.isTalent && j.recruiter_id !== u.id ? await scoreFor(u.id, id) : null;
  return { job: await jobCard(j, match, u.id), owner: j.recruiter_id === u.id };
});
export const PUT = route(async (req, ctx) => {
  const u = await requireRole("recruiter"); const id = Number((await ctx.params).id);
  const raw = await body(req);
  if (raw && Object.keys(raw).length === 1 && raw.status) { // status-only change: pause / close / reopen
    const status = z.enum(["active", "paused", "closed"]).parse(raw.status);
    const r = await q.run("UPDATE job_listings SET status=?,updated_at=datetime('now') WHERE id=? AND recruiter_id=? AND status<>'removed'", status, id, u.id);
    if (!r.changes) throw new HttpError(404, "Opening not found.");
    return { ok: true };
  }
  await saveJob(u.id, jobSchema.parse(raw), id);
  return { ok: true };
});
export const DELETE = route(async (_req, ctx) => {
  const u = await requireRole("recruiter"); const id = Number((await ctx.params).id);
  const r = await q.run("DELETE FROM job_listings WHERE id=? AND recruiter_id=?", id, u.id);
  if (!r.changes) throw new HttpError(404, "Opening not found.");
  return { ok: true };
});
