// PICK ME explainable matching engine. PURE functions (no DB access) — see lib/match-data.ts for loaders.
// Weighted model (configurable via admin Platform Settings):
//   skills 35 · experience 20 · budget 15 · qualifications 10 · location/work-mode 10 · availability 10
// Only skills the recruiter flags `mandatory` can make a candidate ineligible. No protected attributes are used.

export type Weights = { skills: number; experience: number; budget: number; qualifications: number; location: number; availability: number };
export const DEFAULT_WEIGHTS: Weights = { skills: 35, experience: 20, budget: 15, qualifications: 10, location: 10, availability: 10 };

export type SkillGraph = {
  names: Map<number, string>;
  category: Map<number, number | null>;
  related: Map<string, number>; // "a:b" (a<b) -> strength
};
export type Candidate = {
  skillIds: number[]; years: number; expectedAmount: number | null; expectedUnit: string | null;
  availability: string; workMode: string; city: string | null; state: string | null; preferredLocations: string[];
  credentialTexts: string[]; // education, certifications, qualifications (lowercased match corpus)
  experienceTitles: string[]; headline: string | null;
};
export type JobReq = {
  title: string; minExperience: number; skills: { id: number; importance: "required" | "preferred"; mandatory: boolean }[];
  budgetMin: number | null; budgetMax: number | null; payUnit: string; negotiable: boolean;
  workMode: string; city: string | null; state: string | null; joiningInDays: number | null;
  educationReq: string | null; certificationsReq: string | null; degreeRequired?: boolean;
};
export type MatchResult = {
  overall: number;
  breakdown: Record<keyof Weights, number>;
  matchedSkills: string[]; relatedSkills: string[]; missingSkills: string[]; missingMandatory: string[];
  strengths: string[]; gaps: string[]; eligible: boolean; notes: string[];
};

const key = (a: number, b: number) => (a < b ? `${a}:${b}` : `${b}:${a}`);
const clamp = (n: number) => Math.max(0, Math.min(100, n));
// Normalise a pay figure to a monthly equivalent so hourly/daily/monthly can be compared. 'project' is not convertible.
const HOURS = 160, DAYS = 26;
function toMonthly(amount: number, unit: string): number | null {
  if (unit === "hour") return amount * HOURS; if (unit === "day") return amount * DAYS; if (unit === "month") return amount; return null;
}

export function skillSimilarity(have: Set<number>, want: number, g: SkillGraph): { score: number; via?: number } {
  if (have.has(want)) return { score: 1 };
  let best = 0, via: number | undefined;
  for (const h of have) {
    const r = g.related.get(key(h, want));
    if (r !== undefined && r > best) { best = r; via = h; }
  }
  if (best === 0) {
    const wc = g.category.get(want);
    if (wc != null) for (const h of have) if (g.category.get(h) === wc) { best = 0.3; via = h; break; } // same field, weak signal
  }
  return { score: best, via };
}

export function computeMatch(c: Candidate, j: JobReq, g: SkillGraph, w: Weights = DEFAULT_WEIGHTS): MatchResult {
  const have = new Set(c.skillIds);
  const strengths: string[] = [], gaps: string[] = [], notes: string[] = [];
  const matched: string[] = [], relatedOut: string[] = [], missing: string[] = [], missingMandatory: string[] = [];

  // --- Skills (importance-weighted: required 1.0, preferred 0.5) ---
  let sNum = 0, sDen = 0;
  for (const s of j.skills) {
    const wt = s.importance === "required" ? 1 : 0.5;
    const sim = skillSimilarity(have, s.id, g);
    sDen += wt; sNum += wt * sim.score;
    const name = g.names.get(s.id) || "skill";
    if (sim.score === 1) matched.push(name);
    else if (sim.score >= 0.5) relatedOut.push(`${name} (via ${g.names.get(sim.via!)})`);
    else { missing.push(name); if (s.mandatory) missingMandatory.push(name); }
    if (s.mandatory && sim.score < 0.5 && !missingMandatory.includes(name)) missingMandatory.push(name);
  }
  const skills = sDen === 0 ? 70 : clamp((sNum / sDen) * 100);

  // --- Experience ---
  let experience: number;
  if (j.minExperience <= 0) experience = 100;
  else if (c.years >= j.minExperience) experience = 100;
  else experience = clamp((c.years / j.minExperience) * 100 * 0.9);
  if (experience < 100 && j.minExperience > 0 && c.experienceTitles.some((t) => t && j.title && overlap(t, j.title))) experience = Math.min(100, experience + 10);

  // --- Budget ---
  let budget = 65; let budgetNote = "";
  if (c.expectedAmount && j.budgetMax) {
    const cm = toMonthly(c.expectedAmount, c.expectedUnit || "month"), jm = toMonthly(j.budgetMax, j.payUnit);
    let ratio: number;
    if (c.expectedUnit && (c.expectedUnit === "project") !== (j.payUnit === "project")) { ratio = 1; budget = 60; budgetNote = "pay structures differ (project vs periodic)"; }
    else {
      ratio = cm !== null && jm !== null ? cm / jm : c.expectedAmount / j.budgetMax;
      if (ratio <= 1) budget = 100;
      else if (ratio <= 1.2) budget = 100 - (ratio - 1) * 200; // 100 → 60
      else budget = clamp(60 - (ratio - 1.2) * 100);
      if (ratio > 1 && j.negotiable) budget = Math.max(budget, 70);
    }
    if (budget >= 85) strengths.push("Expected pay is within the posted budget.");
    else if (budget < 60) gaps.push(budgetNote || "Expected pay is above the posted budget" + (j.negotiable ? " (budget is negotiable)." : "."));
  } else notes.push("Pay expectation not specified — budget fit is neutral.");

  // --- Qualifications / certifications (practical experience counts) ---
  let qualifications = 100;
  const corpus = c.credentialTexts.join(" | ").toLowerCase();
  const reqs = [j.educationReq, j.certificationsReq].filter(Boolean).flatMap((t) => String(t).split(/[,;/]|\bor\b/i).map((x) => x.trim().toLowerCase()).filter((x) => x.length > 2));
  const practicalOk = /practical|experience|any|not required|none|portfolio/.test((j.educationReq || "").toLowerCase());
  if (reqs.length) {
    const hit = reqs.filter((r) => corpus.includes(r) || r.split(" ").some((w) => w.length > 3 && corpus.includes(w))).length;
    qualifications = clamp((hit / reqs.length) * 100);
    if (practicalOk) qualifications = Math.max(qualifications, 80);
    else if (c.years >= Math.max(3, j.minExperience) && qualifications < 60) { qualifications = Math.max(qualifications, 55); notes.push("Formal qualification not listed; relevant experience considered."); }
    if (qualifications >= 80) strengths.push("Qualifications/certifications align with the requirement."); else gaps.push("Listed qualifications/certifications don't clearly cover the requirement (not verified either way).");
  }

  // --- Location + work mode ---
  let location = 100;
  const loc = (x: string | null) => (x || "").trim().toLowerCase();
  const prefs = c.preferredLocations.map(loc);
  const cmode = c.workMode;
  if (j.workMode === "remote") location = cmode === "onsite" ? 55 : 100;
  else {
    const sameCity = loc(c.city) && loc(c.city) === loc(j.city) || prefs.includes(loc(j.city));
    const sameState = loc(c.state) && loc(c.state) === loc(j.state);
    location = sameCity ? 100 : sameState ? 65 : 30;
    if (j.workMode === "onsite" && cmode === "remote") location = Math.min(location, 40);
    if (j.workMode === "hybrid" && cmode === "remote") location = Math.min(location, 60);
    if (location >= 90) strengths.push(`Based in or willing to work in ${j.city || "the job's city"}.`);
    else if (location < 60) gaps.push(`Location/work-mode fit is weaker (${j.workMode} role in ${j.city || "another city"}).`);
  }

  // --- Availability ---
  const availDays: Record<string, number> = { immediate: 0, within_2_weeks: 14, within_1_month: 30, flexible: 7 };
  const cd = availDays[c.availability] ?? 7;
  let availability = 100;
  if (j.joiningInDays !== null && j.joiningInDays >= 0) availability = cd <= j.joiningInDays ? 100 : clamp(100 - (cd - j.joiningInDays) * 4);
  if (availability >= 90) strengths.push("Available within the required timeline."); else if (availability < 70) gaps.push("May not be available by the required joining date.");

  if (matched.length) strengths.unshift(`Has ${matched.length === j.skills.length ? "all" : matched.length + " of " + j.skills.length} of the requested skills: ${matched.slice(0, 4).join(", ")}.`);
  if (relatedOut.length) strengths.push(`Related skills detected: ${relatedOut.slice(0, 2).join("; ")}.`);
  if (experience >= 100 && j.minExperience > 0) strengths.push(`Meets the ${j.minExperience}+ year experience requirement (${c.years} yrs).`);
  else if (experience < 80) gaps.push(`Experience (${c.years} yrs) is below the ${j.minExperience}-year requirement.`);
  if (missing.length) gaps.push(`Missing or unlisted: ${missing.slice(0, 4).join(", ")}.`);

  const breakdown = { skills: Math.round(skills), experience: Math.round(experience), budget: Math.round(budget), qualifications: Math.round(qualifications), location: Math.round(location), availability: Math.round(availability) };
  const totalW = Object.values(w).reduce((a, b) => a + b, 0) || 100;
  let overall = (Object.keys(w) as (keyof Weights)[]).reduce((s, k) => s + breakdown[k] * w[k], 0) / totalW;
  const eligible = missingMandatory.length === 0;
  if (!eligible) { overall = Math.min(overall, 45); gaps.unshift(`Missing mandatory skill(s): ${missingMandatory.join(", ")}.`); }
  return { overall: Math.round(overall), breakdown, matchedSkills: matched, relatedSkills: relatedOut, missingSkills: missing, missingMandatory, strengths, gaps, eligible, notes };
}

function overlap(a: string, b: string) {
  const ta = new Set(a.toLowerCase().split(/\W+/).filter((x) => x.length > 3));
  return b.toLowerCase().split(/\W+/).some((x) => ta.has(x));
}

export function matchLabel(score: number) {
  return score >= 85 ? "Excellent match" : score >= 70 ? "Strong match" : score >= 50 ? "Good potential" : "Stretch";
}
