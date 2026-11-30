import { z } from "zod";
import { route, body } from "@/lib/http";
import { requireRole } from "@/lib/auth";
import { updateEmployment } from "@/lib/services";
export const PUT = route(async (req, ctx) => {
  const u = await requireRole("recruiter");
  const d = z.object({ status: z.string(), note: z.string().max(500).optional() }).parse(await body(req));
  return updateEmployment(u.id, Number((await ctx.params).id), d.status, d.note);
});
