// AI service abstraction. Uses Claude (server-side only) when ANTHROPIC_API_KEY is set; otherwise deterministic fallbacks.
// Every response says which engine produced it — we never pretend an AI API was called.
import { q } from "./db.ts";
import { scoreFor } from "./match-data.ts";

export type AiSource = "claude" | "rule-based";

export async function callClaude(system: string, messages: { role: "user" | "assistant"; content: string }[], maxTokens = 600): Promise<string | null> {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return null;
  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model: process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5", max_tokens: maxTokens, system, messages }),
      signal: AbortSignal.timeout(20000),
    });
    if (!res.ok) { console.warn("[ai] Claude API error", res.status); return null; }
    const j: any = await res.json();
    const t = j.content?.filter((b: any) => b.type === "text").map((b: any) => b.text).join("\n").trim();
    return t || null;
  } catch (e) { console.warn("[ai] Claude unavailable:", (e as Error).message); return null; }
}
export const aiConfigured = () => !!process.env.ANTHROPIC_API_KEY;

export async function generateProposal(talentId: number, jobId: number, highlight: string[] = []): Promise<{ text: string; contribution: string; source: AiSource }> {
  const u = await q.get("SELECT name FROM users WHERE id=?", talentId); const p = await q.get("SELECT * FROM job_seeker_profiles WHERE user_id=?", talentId);
  const j = await q.get("SELECT * FROM job_listings WHERE id=?", jobId);
  if (!u || !p || !j) throw new Error("not found");
  const comp = (await q.get("SELECT name FROM companies WHERE id=?", j.company_id))?.name || "your team";
  const mySkills = (await q.all("SELECT s.name FROM user_skills us JOIN skills s ON s.id=us.skill_id WHERE us.user_id=?", talentId)).map((r) => r.name as string);
  const need = (await q.all("SELECT s.name FROM job_required_skills r JOIN skills s ON s.id=r.skill_id WHERE r.job_id=?", jobId)).map((r) => r.name as string);
  const match = await scoreFor(talentId, jobId);
  const hl = highlight.length ? highlight : match?.matchedSkills.length ? match.matchedSkills : mySkills.slice(0, 4);
  const exp = await q.get("SELECT title,employer FROM experience WHERE user_id=? ORDER BY start_year DESC", talentId);
  const first = u.name.split(" ")[0];

  const facts = `Candidate: ${u.name}; headline: ${p.headline}; ${p.years_experience} years experience; skills: ${mySkills.join(", ")}; latest role: ${exp ? exp.title + (exp.employer ? " at " + exp.employer : "") : "n/a"}; about: ${p.about}.\nJob: ${j.title} at ${comp}; needs: ${need.join(", ")}; description: ${j.description}\nSkills to highlight: ${hl.join(", ")}`;
  const ai = await callClaude(
    "You write short, honest, warm job proposals (90-130 words) for Indian freelancers and workers. Use ONLY the facts provided; never invent employers, results, certifications or numbers. Plain text, first person, no greeting placeholders.",
    [{ role: "user", content: `Write the introduction for this proposal.\n${facts}` }], 400);
  if (ai) return { text: ai, contribution: `I can contribute ${hl.slice(0, 3).join(", ")} and clear, regular communication.`, source: "claude" };

  const yrs = p.years_experience ? `${p.years_experience}+ year${p.years_experience === 1 ? "" : "s"} of experience` : "hands-on experience";
  const text = `Hello ${comp.startsWith("your") ? "" : comp + " team"}, I'm ${first}. ${p.headline ? p.headline + ". " : ""}I have ${yrs} and work with ${hl.slice(0, 4).join(", ")}, which lines up with what you need for “${j.title}”. ` +
    (exp ? `Most recently I worked as ${exp.title}${exp.employer ? " at " + exp.employer : ""}. ` : "") +
    `I'm based in ${p.city || "India"} and can start ${p.availability === "immediate" ? "immediately" : p.availability === "within_2_weeks" ? "within two weeks" : p.availability === "within_1_month" ? "within a month" : "on a flexible timeline"}. I'd be glad to share examples of my work and discuss how I can help.`;
  return { text, contribution: `I can contribute ${hl.slice(0, 3).join(", ")}, reliable delivery and clear communication.`, source: "rule-based" };
}
