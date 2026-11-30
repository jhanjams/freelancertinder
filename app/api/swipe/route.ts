import { z } from "zod";
import { q } from "@/lib/db";
import { route, body, HttpError } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { recruiterAction } from "@/lib/services";
import { activity } from "@/lib/notify";

// Records swipes that don't need a modal: pass (left) and save. RIGHT swipes are recorded by the proposal / recruiter-review flows.
export const POST = route(async (req) => {
  const u = await requireUser();
  const d = z.object({ side: z.enum(["talent", "recruiter"]), jobId: z.number(), talentId: z.number().optional(), action: z.enum(["left", "save", "unsave"]) }).parse(await body(req));
  if (d.side === "talent") {
    if (!u.isTalent) throw new HttpError(403, "Talent role required.");
    if (!await q.get("SELECT 1 FROM job_listings WHERE id=? AND status='active'", d.jobId)) throw new HttpError(404, "Opportunity not found.");
    const ins = (action: string) => q.run("INSERT INTO swipe_actions(actor_id,actor_side,job_id,talent_id,action) VALUES (?,?,?,?,?)", u.id, "talent", d.jobId, u.id, action);
    if (d.action === "save") await Promise.all([q.run("INSERT OR IGNORE INTO saved_jobs(user_id,job_id) VALUES (?,?)", u.id, d.jobId), ins("save"), activity(u.id, "swipe")]);
    else if (d.action === "unsave") await Promise.all([q.run("DELETE FROM saved_jobs WHERE user_id=? AND job_id=?", u.id, d.jobId), activity(u.id, "swipe")]);
    else await Promise.all([ins("left"), activity(u.id, "swipe")]);
    return { ok: true };
  } else {
    if (!u.isRecruiter) throw new HttpError(403, "Recruiter role required.");
    if (!d.talentId) throw new HttpError(400, "talentId required.");
    await recruiterAction(u.id, { jobId: d.jobId, talentId: d.talentId, action: d.action === "left" ? "pass" : "save" });
  }
  await activity(u.id, "swipe");
  return { ok: true };
});
