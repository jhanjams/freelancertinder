import { z } from "zod";
import { route, body } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { agreementAction, getAgreement } from "@/lib/services";
export const GET = route(async (req) => {
  const u = await requireUser(); const sp = req.nextUrl.searchParams;
  return getAgreement(u.id, Number(sp.get("jobId")), Number(sp.get("talentId")));
});
export const POST = route(async (req) => {
  const u = await requireUser();
  const d = z.object({ jobId: z.number(), talentId: z.number(), action: z.enum(["propose", "accept", "decline"]), scope: z.string().max(1500).optional(), amount: z.coerce.number().min(0).nullable().optional(), unit: z.enum(["hour", "day", "month", "project"]).optional(), timeline: z.string().max(200).optional(), startDate: z.string().max(20).optional() }).parse(await body(req));
  return agreementAction(u.id, d);
});
