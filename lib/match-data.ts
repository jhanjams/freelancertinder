// DB loaders that feed the pure matching engine.
import { q, setting } from "./db.ts";
import { computeMatch, DEFAULT_WEIGHTS, type Candidate, type JobReq, type MatchResult, type SkillGraph, type Weights } from "./matching.ts";

const g = globalThis as any;

export function invalidateGraph() { g.__pm_graph = null; }
export function loadGraph(): SkillGraph {
  const now = Date.now();
  if (g.__pm_graph && now - g.__pm_graph.at < 20000) return g.__pm_graph.v;
  const names = new Map<number, string>(), category = new Map<number, number | null>(), related = new Map<string, number>();
  for (const s of q.all("SELECT id,name,category_id FROM skills WHERE merged_into IS NULL")) { names.set(s.id, s.name); category.set(s.id, s.category_id); }
  for (const r of q.all("SELECT skill_id a, related_id b, strength s FROM skill_related")) related.set(r.a < r.b ? `${r.a}:${r.b}` : `${r.b}:${r.a}`, r.s);
  const v = { names, category, related };
  g.__pm_graph = { at: now, v };
  return v;
}

export function getWeights(): Weights {
  try { const w = JSON.parse(setting("match_weights", "")); if (w && typeof w.skills === "number") return w; } catch {}
  return DEFAULT_WEIGHTS;
}

export function loadCandidate(userId: number): Candidate | null {
  const p = q.get("SELECT * FROM job_seeker_profiles WHERE user_id=?", userId);
  if (!p) return null;
  const skillIds = q.all("SELECT skill_id FROM user_skills WHERE user_id=?", userId).map((r) => r.skill_id);
  const edu = q.all("SELECT qualification,field FROM education WHERE user_id=?", userId).map((e) => `${e.qualification} ${e.field || ""}`);
  const certs = q.all("SELECT name,issuer FROM certifications WHERE user_id=?", userId).map((e) => `${e.name} ${e.issuer || ""}`);
  const exps = q.all("SELECT title,description FROM experience WHERE user_id=?", userId);
  return {
    skillIds, years: p.years_experience || 0, expectedAmount: p.expected_amount, expectedUnit: p.expected_unit, availability: p.availability,
    workMode: p.work_mode, city: p.city, state: p.state, preferredLocations: String(p.preferred_locations || "").split(",").map((x: string) => x.trim()).filter(Boolean),
    credentialTexts: [...edu, ...certs], experienceTitles: exps.map((e) => e.title), headline: p.headline,
  };
}

export function loadJobReq(job: any): JobReq {
  const skills = q.all("SELECT skill_id id, importance, mandatory FROM job_required_skills WHERE job_id=?", job.id).map((s) => ({ id: s.id, importance: s.importance, mandatory: !!s.mandatory }));
  let joiningInDays: number | null = null;
  if (job.joining_date) { const d = Math.ceil((Date.parse(job.joining_date) - Date.now()) / 86400000); joiningInDays = Number.isFinite(d) ? Math.max(0, d) : null; }
  return {
    title: job.title, minExperience: job.min_experience || 0, skills, budgetMin: job.budget_min, budgetMax: job.budget_max, payUnit: job.pay_unit, negotiable: !!job.negotiable,
    workMode: job.work_mode, city: job.city, state: job.state, joiningInDays, educationReq: job.education_req, certificationsReq: job.certifications_req,
  };
}

export function scoreCandidateForJob(cand: Candidate, job: any): MatchResult {
  return computeMatch(cand, loadJobReq(job), loadGraph(), getWeights());
}
export function scoreFor(talentId: number, jobId: number): MatchResult | null {
  const cand = loadCandidate(talentId); const job = q.get("SELECT * FROM job_listings WHERE id=?", jobId);
  return cand && job ? scoreCandidateForJob(cand, job) : null;
}

/** Rank talent for a job. Excludes suspended users, undiscoverable profiles and blocked pairs. */
export function rankTalentForJob(job: any, limit = 50) {
  const rows = q.all(`SELECT u.id FROM users u JOIN user_roles r ON r.user_id=u.id AND r.role='talent' JOIN job_seeker_profiles p ON p.user_id=u.id
    WHERE u.status='active' AND u.privacy_discoverable=1 AND u.onboarded_talent=1 AND u.id<>?
    AND NOT EXISTS (SELECT 1 FROM blocks b WHERE (b.blocker_id=? AND b.blocked_id=u.id) OR (b.blocker_id=u.id AND b.blocked_id=?))`, job.recruiter_id, job.recruiter_id, job.recruiter_id);
  const jr = loadJobReq(job), graph = loadGraph(), w = getWeights();
  const out = [];
  for (const r of rows) { const c = loadCandidate(r.id); if (c) out.push({ talentId: r.id, match: computeMatch(c, jr, graph, w) }); }
  return out.sort((a, b) => b.match.overall - a.match.overall).slice(0, limit);
}

/** Rank active jobs for a talent. */
export function rankJobsForTalent(talentId: number, jobs: any[]) {
  const c = loadCandidate(talentId); if (!c) return [];
  const graph = loadGraph(), w = getWeights();
  return jobs.map((j) => ({ job: j, match: computeMatch(c, loadJobReq(j), graph, w) })).sort((a, b) => b.match.overall - a.match.overall);
}
