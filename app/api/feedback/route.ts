import { z } from "zod";
import { q } from "@/lib/db";
import { route, body } from "@/lib/http";
import { requireUser } from "@/lib/auth";
export const POST = route(async (req) => {
  const u = await requireUser();
  const d = z.object({ jobId: z.number(), talentId: z.number(), relevant: z.boolean(), side: z.enum(["talent", "recruiter"]) }).parse(await body(req));
  await q.run("INSERT INTO recommendation_feedback(user_id,job_id,talent_id,relevant,side) VALUES (?,?,?,?,?) ON CONFLICT(user_id,job_id,talent_id) DO UPDATE SET relevant=excluded.relevant", u.id, d.jobId, d.talentId, d.relevant ? 1 : 0, d.side);
  return { ok: true };
});
