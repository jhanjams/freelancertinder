import { q } from "@/lib/db";
import { route, HttpError } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { scoreFor, getWeights } from "@/lib/match-data";
import { matchLabel } from "@/lib/matching";

// Talent sees their own match for a job; a recruiter sees a candidate's match only for their own job.
export const GET = route(async (req) => {
  const u = await requireUser(); const sp = req.nextUrl.searchParams;
  const jobId = Number(sp.get("jobId")); const talentId = Number(sp.get("talentId") || u.id);
  const job = await q.get("SELECT recruiter_id FROM job_listings WHERE id=?", jobId);
  if (!job) throw new HttpError(404, "Not found.");
  if (talentId !== u.id && job.recruiter_id !== u.id) throw new HttpError(403, "Not allowed.");
  const m = await scoreFor(talentId, jobId);
  return { match: m, label: m ? matchLabel(m.overall) : null, weights: await getWeights() };
});
