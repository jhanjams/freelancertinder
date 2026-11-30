import { z } from "zod";
import { route, body } from "@/lib/http";
import { requireRole } from "@/lib/auth";
import { talentProposalAction } from "@/lib/services";
export const PUT = route(async (req, ctx) => {
  const u = await requireRole("talent");
  const d = z.object({ intro: z.string().trim().min(20).max(2000), contribution: z.string().max(1000).optional(), amount: z.coerce.number().min(0).nullable().optional(), unit: z.enum(["hour", "day", "month", "project"]).optional(), timeline: z.string().max(120).optional() }).parse(await body(req));
  return talentProposalAction(u.id, Number((await ctx.params).id), "edit", { ...d, amount: d.amount ?? undefined });
});
export const DELETE = route(async (_req, ctx) => {
  const u = await requireRole("talent");
  return talentProposalAction(u.id, Number((await ctx.params).id), "withdraw");
});
