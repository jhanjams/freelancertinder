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

export async function loadCandidate(userId: number): Promise<Candidate | null> { return (await loadCandidates([userId])).get(userId) ?? null; }

/** Batched version of loadCandidate: 5 queries total no matter how many people (ranking used to cost ~10 queries per person). */
export async function loadCandidates(userIds: number[]): Promise<Map<number, Candidate>> {
  const out = new Map<number, Candidate>(); if (!userIds.length) return out;
  const [profiles, skills, edus, certs, exps] = await Promise.all([
    q.all("SELECT * FROM job_seeker_profiles WHERE user_id = ANY(?::int[])", userIds),
    q.all("SELECT user_id, skill_id FROM user_skills WHERE user_id = ANY(?::int[])", userIds),
    q.all("SELECT user_id, qualification, field FROM education WHERE user_id = ANY(?::int[])", userIds),
    q.all("SELECT user_id, name, issuer FROM certifications WHERE user_id = ANY(?::int[])", userIds),
    q.all("SELECT user_id, title FROM experience WHERE user_id = ANY(?::int[])", userIds),
  ]);
  const by = (rows: any[]) => { const m = new Map<number, any[]>(); for (const r of rows) { const a = m.get(r.user_id); if (a) a.push(r); else m.set(r.user_id, [r]); } return m; };
  const S = by(skills), E = by(edus), C = by(certs), X = by(exps);
  for (const p of profiles) {
    const id = p.user_id as number;
    out.set(id, {
      skillIds: (S.get(id) || []).map((r) => r.skill_id), years: p.years_experience || 0, expectedAmount: p.expected_amount, expectedUnit: p.expected_unit, availability: p.availability,
      workMode: p.work_mode, city: p.city, state: p.state, preferredLocations: String(p.preferred_locations || "").split(",").map((x: string) => x.trim()).filter(Boolean),
      credentialTexts: [...(E.get(id) || []).map((e) => `${e.qualification} ${e.field || ""}`), ...(C.get(id) || []).map((e) => `${e.name} ${e.issuer || ""}`)],
      experienceTitles: (X.get(id) || []).map((e) => e.title), headline: p.headline,
    });
  }
  return out;
}

/** Batched version of loadJobReq: one query for the required skills of every job. */
export async function loadJobReqs(jobs: any[]): Promise<Map<number, JobReq>> {
  const out = new Map<number, JobReq>(); if (!jobs.length) return out;
  const rows = await q.all("SELECT job_id, skill_id id, importance, mandatory FROM job_required_skills WHERE job_id = ANY(?::int[])", jobs.map((j) => j.id));
  for (const j of jobs) out.set(j.id, buildJobReq(j, rows.filter((r) => r.job_id === j.id).map((s) => ({ id: s.id, importance: s.importance, mandatory: !!s.mandatory }))));
  return out;
}

export async function loadJobReq(job: any): Promise<JobReq> {
  const skills = (await q.all("SELECT skill_id id, importance, mandatory FROM job_required_skills WHERE job_id=?", job.id)).map((s) => ({ id: s.id, importance: s.importance, mandatory: !!s.mandatory }));
  return buildJobReq(job, skills);
}
function buildJobReq(job: any, skills: JobReq["skills"]): JobReq {
  let joiningInDays: number | null = null;
  if (job.joining_date) { const d = Math.ceil((Date.parse(job.joining_date) - Date.now()) / 86400000); joiningInDays = Number.isFinite(d) ? Math.max(0, d) : null; }
  return {
    title: job.title, minExperience: job.min_experience || 0, skills, budgetMin: job.budget_min, budgetMax: job.budget_max, payUnit: job.pay_unit, negotiable: !!job.negotiable,
    workMode: job.work_mode, city: job.city, state: job.state, joiningInDays, educationReq: job.education_req, certificationsReq: job.certifications_req,
  };
}

export async function scoreCandidateForJob(cand: Candidate, job: any): Promise<MatchResult> {
  const [jr, graph, w] = await Promise.all([loadJobReq(job), loadGraph(), getWeights()]);
  return computeMatch(cand, jr, graph, w);
}
export async function scoreFor(talentId: number, jobId: number): Promise<MatchResult | null> {
  const [cands, job] = await Promise.all([loadCandidates([talentId]), q.get("SELECT * FROM job_listings WHERE id=?", jobId)]);
  const cand = cands.get(talentId);
  return cand && job ? await scoreCandidateForJob(cand, job) : null;
}

/** Rank talent for several jobs at once (eligible people + their data are loaded once and shared). Result is parallel to `jobs`. */
export async function rankTalentForJobs(jobs: any[], limit = 50) {
  if (!jobs.length) return [] as { talentId: number; match: MatchResult }[][];
  const eligible = new Map<number, number[]>(); // recruiter id -> eligible talent ids
  for (const rid of new Set(jobs.map((j) => j.recruiter_id as number))) {
    const rows = await q.all(`SELECT u.id FROM users u JOIN user_roles r ON r.user_id=u.id AND r.role='talent' JOIN job_seeker_profiles p ON p.user_id=u.id
      WHERE u.status='active' AND u.privacy_discoverable=1 AND u.onboarded_talent=1 AND u.id<>?
      AND NOT EXISTS (SELECT 1 FROM blocks b WHERE (b.blocker_id=? AND b.blocked_id=u.id) OR (b.blocker_id=u.id AND b.blocked_id=?))`, rid, rid, rid);
    eligible.set(rid, rows.map((r) => r.id));
  }
  const [cands, reqs, graph, w] = await Promise.all([loadCandidates([...new Set([...eligible.values()].flat())]), loadJobReqs(jobs), loadGraph(), getWeights()]);
  return jobs.map((job) => {
    const jr = reqs.get(job.id)!; const out = [];
    for (const id of eligible.get(job.recruiter_id) || []) { const c = cands.get(id); if (c) out.push({ talentId: id, match: computeMatch(c, jr, graph, w) }); }
    return out.sort((a, b) => b.match.overall - a.match.overall).slice(0, limit);
  });
}
/** Rank talent for a job. Excludes suspended users, undiscoverable profiles and blocked pairs. */
export async function rankTalentForJob(job: any, limit = 50) { return (await rankTalentForJobs([job], limit))[0]; }

/** Score many (talent, job) pairs with a handful of queries. Result is parallel to `pairs`; null when the profile is missing. */
export async function scorePairs(pairs: { talentId: number; job: any }[]): Promise<(MatchResult | null)[]> {
  if (!pairs.length) return [];
  const jobs = [...new Map(pairs.filter((p) => p.job).map((p) => [p.job.id, p.job])).values()];
  const [cands, reqs, graph, w] = await Promise.all([loadCandidates([...new Set(pairs.map((p) => p.talentId))]), loadJobReqs(jobs), loadGraph(), getWeights()]);
  return pairs.map((p) => { const c = cands.get(p.talentId), r = p.job && reqs.get(p.job.id); return c && r ? computeMatch(c, r, graph, w) : null; });
}

/** Rank active jobs for a talent. */
export async function rankJobsForTalent(talentId: number, jobs: any[]) {
  const c = await loadCandidate(talentId); if (!c) return [];
  const graph = await loadGraph(), w = await getWeights();
  const out: { job: any; match: MatchResult }[] = [];
  const reqs = await loadJobReqs(jobs);
  for (const j of jobs) out.push({ job: j, match: computeMatch(c, reqs.get(j.id)!, graph, w) });
  return out.sort((a, b) => b.match.overall - a.match.overall);
}
