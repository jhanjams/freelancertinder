import { z } from "zod";
import { route, body } from "@/lib/http";
import { requireUser, rateLimit } from "@/lib/auth";
import { assistantReply, suggestedPrompts } from "@/lib/assistant";
import { aiConfigured } from "@/lib/ai";
export const GET = route(async (req) => {
  const u = await requireUser(); const mode = req.nextUrl.searchParams.get("mode") || "talent";
  return { prompts: suggestedPrompts(mode), engine: aiConfigured() ? "claude" : "rule-based", name: u.name.split(" ")[0] };
});
export const POST = route(async (req) => {
  const u = await requireUser();
  await rateLimit("assistant:" + u.id, 30);
  const d = z.object({ message: z.string().trim().min(1).max(800), mode: z.enum(["talent", "recruiter", "admin"]), page: z.string().max(200).default("/"), history: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(2000) })).max(20).default([]) }).parse(await body(req));
  const mode = d.mode === "admin" && !u.isAdmin ? "talent" : d.mode === "recruiter" && !u.isRecruiter ? "talent" : d.mode === "talent" && !u.isTalent && u.isRecruiter ? "recruiter" : d.mode;
  return assistantReply(u, mode, d.page, d.message, d.history);
});
