import { route } from "@/lib/http";
import { requireRole } from "@/lib/auth";
import { discoverJobs } from "@/lib/services";
import { activity } from "@/lib/notify";
export const GET = route(async (req) => {
  const u = await requireRole("talent");
  const f = Object.fromEntries(req.nextUrl.searchParams.entries());
  const jobs = await discoverJobs(u.id, f);
  if (f.q || f.sort) await activity(u.id, "view");
  return { jobs };
});
