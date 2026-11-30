import { z } from "zod";
import { q } from "@/lib/db";
import { route, body, HttpError } from "@/lib/http";
import { requireUser, rateLimit } from "@/lib/auth";
export const POST = route(async (req) => {
  const u = await requireUser(); await rateLimit("report:" + u.id, 10);
  const d = z.object({ targetType: z.enum(["user", "job", "message"]), targetId: z.number(), reason: z.string().trim().min(3, "Choose a reason").max(100), details: z.string().max(1000).optional() }).parse(await body(req));
  if (d.targetType === "user" && d.targetId === u.id) throw new HttpError(400, "You can't report yourself.");
  await q.run("INSERT INTO reports(reporter_id,target_type,target_id,reason,details) VALUES (?,?,?,?,?)", u.id, d.targetType, d.targetId, d.reason, d.details ?? null);
  return { ok: true, message: "Thanks — our team will review this report." };
});
