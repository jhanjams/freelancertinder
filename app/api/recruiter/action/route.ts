import { z } from "zod";
import { route, body } from "@/lib/http";
import { requireRole } from "@/lib/auth";
import { recruiterAction } from "@/lib/services";
export const POST = route(async (req) => {
  const u = await requireRole("recruiter");
  const d = z.object({ jobId: z.number(), talentId: z.number(), action: z.enum(["interest", "shortlist", "unshortlist", "request_info", "interview", "pass", "review", "save", "hire"]), note: z.string().max(1000).optional(), when: z.string().optional(), mode: z.string().optional(), message: z.string().max(1000).optional() }).parse(await body(req));
  return recruiterAction(u.id, d);
});
