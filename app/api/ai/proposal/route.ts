import { z } from "zod";
import { route, body } from "@/lib/http";
import { requireRole, rateLimit } from "@/lib/auth";
import { generateProposal } from "@/lib/ai";
export const POST = route(async (req) => {
  const u = await requireRole("talent");
  await rateLimit("ai:" + u.id, 20);
  const d = z.object({ jobId: z.number(), highlight: z.array(z.string()).max(10).optional() }).parse(await body(req));
  return generateProposal(u.id, d.jobId, d.highlight || []);
});
