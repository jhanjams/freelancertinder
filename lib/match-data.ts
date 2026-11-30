// DB loaders that feed the pure matching engine.
import { q, setting } from "./db.ts";
import { computeMatch, DEFAULT_WEIGHTS, type Candidate, type JobReq, type MatchResult, type SkillGraph, type Weights } from "./matching.ts";

const g = globalThis as any;

export function invalidateGraph() { g.__pm_graph = null; }
export async function loadGraph(): Promise<SkillGraph> {
  const now = Date.now();
  if (g.__pm_graph && now - g.__pm_graph.at < 20000) return g.__pm_graph.v;
  const names = new Map<number, string>(), category = new Map<number, number | null>(), related = new Map<string, number>();
  for (const s of await q.all("SELECT id,name,category_id FROM skills WHERE merged_into IS NULL")) { names.set(s.id, s.name); category.set(s.id, s.category_id); }
  for (const r of await q.all("SELECT skill_id a, related_id b, strength s FROM skill_related")) related.set(r.a < r.b ? `${r.a}:${r.b}` : `${r.b}:${r.a}`, r.s);
  const v = { names, category, related };
  g.__pm_graph = { at: now, v };
  return v;
}

export async function getWeights(): Promise<Weights> {
  try { const w = JSON.parse(await setting("match_weights", "")); if (w && typeof w.skills === "number") return w; } catch {}
  return DEFAULT_WEIGHTS;
}

export async function loadCandidate(userId: number): Promise<Candidate | null> {
  const p = await q.get("SELECT * FROM job_seeker_profiles WHERE user_id=?", userId);
  if (!p) return null;
  const skillIds = (await q.all("SELECT skill_id FROM user_skills WHERE user_id=?", userId)).map((r) => r.skill_id);
  const edu = (await q.all("SELECT qualification,field FROM education WHERE user_id=?", userId)).map((e) => `${e.qualification} ${e.field || ""}`);
  const certs = (await q.all("SELECT name,issuer FROM certifications WHERE user_id=?", userId)).map((e) => `${e.name} ${e.issuer || ""}`);
  const exps = await q.all("SELECT title,description FROM experience WHERE user_id=?", userId);
  return {
    skillIds, years: p.years_experience || 0, expectedAmount: p.expected_amount, expectedUnit: p.expected_unit, availability: p.availability,
    workMode: p.work_mode, city: p.city, state: p.state, preferredLocations: String(p.preferred_locations || "").split(",").map((x: string) => x.trim()).filter(Boolean),
    credentialTexts: [...edu, ...certs], experienceTitles: exps.map((e) => e.title), headline: p.headline,
  };
}

export async function loadJobReq(job: any): Promise<JobReq> {
  const skills = (await q.all("SELECT skill_id id, importance, mandatory FROM job_required_skills WHERE job_id=?", job.id)).map((s) => ({ id: s.id, importance: s.importance, mandatory: !!s.mandatory }));
  let joiningInDays: number | null = null;
  if (job.joining_date) { const d = Math.ceil((Date.parse(job.joining_date) - Date.now()) / 86400000); joiningInDays = Number.isFinite(d) ? Math.max(0, d) : null; }
  return {
    title: job.title, minExperience: job.min_experience || 0, skills, budgetMin: job.budget_min, budgetMax: job.budget_max, payUnit: job.pay_unit, negotiable: !!job.negotiable,
    workMode: job.work_mode, city: job.city, state: job.state, joiningInDays, educationReq: job.education_req, certificationsReq: job.certifications_req,
  };
}

export async function scoreCandidateForJob(cand: Candidate, job: any): Promise<MatchResult> {
  return computeMatch(cand, await loadJobReq(job), await loadGraph(), await getWeights());
}
export async function scoreFor(talentId: number, jobId: number): Promise<MatchResult | null> {
  const cand = await loadCandidate(talentId); const job = await q.get("SELECT * FROM job_listings WHERE id=?", jobId);
  return cand && job ? await scoreCandidateForJob(cand, job) : null;
}

/** Rank talent for a job. Excludes suspended users, undiscoverable profiles and blocked pairs. */
export async function rankTalentForJob(job: any, limit = 50) {
  const rows = await q.all(`SELECT u.id FROM users u JOIN user_roles r ON r.user_id=u.id AND r.role='talent' JOIN job_seeker_profiles p ON p.user_id=u.id
    WHERE u.status='active' AND u.privacy_discoverable=1 AND u.onboarded_talent=1 AND u.id<>?
    AND NOT EXISTS (SELECT 1 FROM blocks b WHERE (b.blocker_id=? AND b.blocked_id=u.id) OR (b.blocker_id=u.id AND b.blocked_id=?))`, job.recruiter_id, job.recruiter_id, job.recruiter_id);
  const jr = await loadJobReq(job), graph = await loadGraph(), w = await getWeights();
  const out = [];
  for (const r of rows) { const c = await loadCandidate(r.id); if (c) out.push({ talentId: r.id, match: computeMatch(c, jr, graph, w) }); }
  return out.sort((a, b) => b.match.overall - a.match.overall).slice(0, limit);
}

/** Rank active jobs for a talent. */
export async function rankJobsForTalent(talentId: number, jobs: any[]) {
  const c = await loadCandidate(talentId); if (!c) return [];
  const graph = await loadGraph(), w = await getWeights();
  const out: { job: any; match: MatchResult }[] = [];
  for (const j of jobs) out.push({ job: j, match: computeMatch(c, await loadJobReq(j), graph, w) });
  return out.sort((a, b) => b.match.overall - a.match.overall);
}
