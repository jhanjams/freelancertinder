import { route, HttpError } from "@/lib/http";
import { requireRole } from "@/lib/auth";
import { discoverTalent } from "@/lib/services";
import { q } from "@/lib/db";
export const GET = route(async (req) => {
  const u = await requireRole("recruiter");
  const f = Object.fromEntries(req.nextUrl.searchParams.entries());
  let jobId = Number(f.jobId);
  if (!jobId) jobId = (await q.get("SELECT id FROM job_listings WHERE recruiter_id=? AND status='active' ORDER BY id DESC", u.id))?.id;
  if (!jobId) throw new HttpError(400, "Post an opening first, then PICK ME can recommend candidates.");
  const talent = await discoverTalent(u.id, jobId, f);
  return { jobId, talent };
});
