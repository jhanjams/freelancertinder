import { q } from "@/lib/db";
import { route, HttpError } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { talentCard } from "@/lib/services";
import { scoreFor } from "@/lib/match-data";

export const GET = route(async (req, ctx) => {
  const u = await requireUser(); const id = Number((await ctx.params).id);
  const jobId = Number(req.nextUrl.searchParams.get("jobId") || 0) || undefined;
  const target = await q.get("SELECT privacy_discoverable d, status FROM users WHERE id=?", id);
  if (!target || target.status !== "active") throw new HttpError(404, "Profile not found.");
  const involved = !!await q.get("SELECT 1 FROM proposals p JOIN job_listings j ON j.id=p.job_id WHERE p.talent_id=? AND j.recruiter_id=?", id, u.id);
  if (id !== u.id && !u.isAdmin && !(u.isRecruiter && (target.d || involved))) throw new HttpError(403, "This profile is private.");
  if (id !== u.id && u.isRecruiter) await q.run("UPDATE job_seeker_profiles SET profile_views=profile_views+1 WHERE user_id=?", id);
  const owns = jobId && await q.get("SELECT 1 FROM job_listings WHERE id=? AND recruiter_id=?", jobId, u.id);
  const m = owns ? await scoreFor(id, jobId!) : null;
  return { talent: await talentCard(id, u.id, m, owns ? jobId : undefined), blocked: !!await q.get("SELECT 1 FROM blocks WHERE blocker_id=? AND blocked_id=?", u.id, id) };
});
