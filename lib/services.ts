// Core domain logic: cards, proposals, two-sided swipes, mutual matches, hiring, messaging rules.
import { q } from "./db.ts";
import { filterAsync, someAsync } from "./async.ts";
import { HttpError } from "./http.ts";
import { notify, activity } from "./notify.ts";
import { loadCandidate, scoreCandidateForJob, scoreFor, rankJobsForTalent, rankTalentForJob, loadGraph } from "./match-data.ts";
import type { MatchResult } from "./matching.ts";

export const PROPOSAL_STATUS_LABEL: Record<string, string> = {
  submitted: "Submitted", under_review: "Under Review", shortlisted: "Shortlisted", interview_requested: "Interview Requested",
  mutual_match: "Mutual Match", accepted: "Accepted", rejected: "Rejected", withdrawn: "Withdrawn", hired: "Hired",
};

// ---------- cards ----------
export function jobSkills(jobId: number) {
  return q.all("SELECT s.id,s.name,r.importance,r.mandatory FROM job_required_skills r JOIN skills s ON s.id=r.skill_id WHERE r.job_id=? ORDER BY r.importance, s.name", jobId);
}
const ANYI = "= ANY(?::int[])";
const groupBy = (rows: any[], key: string) => { const m = new Map<number, any[]>(); for (const r of rows) { const a = m.get(r[key]); if (a) a.push(r); else m.set(r[key], [r]); } return m; };

/** Batched job cards: 4 queries total however many jobs (a card used to cost ~4 queries each). Order of `jobs` is preserved. */
export async function jobCards(jobs: any[], matches?: Map<number, MatchResult | null>, viewerId?: number) {
  if (!jobs.length) return [];
  const jobIds = jobs.map((j) => j.id as number); const compIds = [...new Set(jobs.map((j) => j.company_id).filter(Boolean))] as number[];
  const [comps, skills, saved, props] = await Promise.all([
    compIds.length ? q.all(`SELECT id,name,logo_url,industry,is_individual,description,location,size FROM companies WHERE id ${ANYI}`, compIds) : [],
    q.all(`SELECT r.job_id,s.id,s.name,r.importance,r.mandatory FROM job_required_skills r JOIN skills s ON s.id=r.skill_id WHERE r.job_id ${ANYI} ORDER BY r.importance, s.name`, jobIds),
    viewerId ? q.all(`SELECT job_id FROM saved_jobs WHERE user_id=? AND job_id ${ANYI}`, viewerId, jobIds) : [],
    viewerId ? q.all(`SELECT id,status,job_id FROM proposals WHERE talent_id=? AND job_id ${ANYI}`, viewerId, jobIds) : [],
  ]);
  const C = new Map(comps.map((c) => [c.id, c])), S = groupBy(skills, "job_id"), SV = new Set(saved.map((r) => r.job_id)), P = new Map(props.map((r) => [r.job_id, r]));
  return jobs.map((j) => {
    const comp = C.get(j.company_id);
    const out: any = {
      id: j.id, title: j.title, description: j.description, employmentType: j.employment_type, industry: j.industry,
      occupation: j.occupation_text, minExperience: j.min_experience, educationReq: j.education_req, certificationsReq: j.certifications_req, languages: j.languages,
      responsibilities: j.responsibilities, deliverables: j.deliverables,
      budgetMin: j.budget_min, budgetMax: j.budget_max, payUnit: j.pay_unit, negotiable: !!j.negotiable, workMode: j.work_mode, city: j.city, state: j.state,
      joiningDate: j.joining_date, deadline: j.deadline, workingHours: j.working_hours, urgent: !!j.urgent, status: j.status, createdAt: j.created_at, isDemo: !!j.is_demo,
      recruiterId: j.recruiter_id, categoryId: j.category_id,
      company: { name: comp?.name || "Independent client", logo: comp?.logo_url || null, industry: comp?.industry || null, individual: !!comp?.is_individual, description: comp?.description || null, location: comp?.location || null, size: comp?.size || null },
      skills: (S.get(j.id) || []).map(({ id, name, importance, mandatory }) => ({ id, name, importance, mandatory })),
    };
    const m = matches?.get(j.id); if (m) out.match = m;
    if (viewerId) { out.saved = SV.has(j.id); const p = P.get(j.id); out.proposal = p ? { id: p.id, status: p.status } : null; }
    return out;
  });
}
export async function jobCard(j: any, match?: MatchResult | null, viewerId?: number) {
  return (await jobCards([j], match ? new Map([[j.id, match]]) : undefined, viewerId))[0];
}

/** Talent cards for recruiters, batched (~15 queries total instead of ~12 per card). Contact details are withheld unless the talent consented AND a match exists.
 *  Each item may carry its own jobId (adds proposal / shortlisted / matched for that job). Result is parallel to `items`; null when the profile is missing. */
export async function talentCards(items: { id: number; match?: MatchResult | null; jobId?: number }[], viewerId: number | null) {
  if (!items.length) return [] as any[];
  const uids = [...new Set(items.map((i) => i.id))]; const jobIds = [...new Set(items.map((i) => i.jobId).filter(Boolean))] as number[];
  const [users, profs, skills, edu, certs, exps, port, ver, vmatch] = await Promise.all([
    q.all(`SELECT * FROM users WHERE id ${ANYI}`, uids),
    q.all(`SELECT * FROM job_seeker_profiles WHERE user_id ${ANYI}`, uids),
    q.all(`SELECT us.user_id,s.id,s.name FROM user_skills us JOIN skills s ON s.id=us.skill_id WHERE us.user_id ${ANYI} ORDER BY s.name`, uids),
    q.all(`SELECT user_id,qualification,institution,field,year FROM education WHERE user_id ${ANYI}`, uids),
    q.all(`SELECT user_id,id,name,issuer,year FROM certifications WHERE user_id ${ANYI}`, uids),
    q.all(`SELECT user_id,title,employer,start_year,end_year,description FROM experience WHERE user_id ${ANYI} ORDER BY start_year DESC`, uids),
    q.all(`SELECT pf.user_id,i.id,i.title,i.description,i.kind,i.accent,i.link,i.file FROM portfolio_items i JOIN portfolios pf ON pf.id=i.portfolio_id WHERE pf.user_id ${ANYI} ORDER BY i.id DESC`, uids),
    q.all(`SELECT user_id,kind FROM verification_requests WHERE status='approved' AND user_id ${ANYI}`, uids),
    viewerId ? q.all(`SELECT DISTINCT talent_id FROM matches WHERE recruiter_id=? AND talent_id ${ANYI}`, viewerId, uids) : [],
  ]);
  const occIds = [...new Set(profs.map((p) => p.occupation_id).filter(Boolean))] as number[];
  const [occs, props, shorts, jmatches] = await Promise.all([
    occIds.length ? q.all(`SELECT id,name FROM occupations WHERE id ${ANYI}`, occIds) : [],
    jobIds.length ? q.all(`SELECT * FROM proposals WHERE job_id ${ANYI} AND talent_id ${ANYI}`, jobIds, uids) : [],
    jobIds.length ? q.all(`SELECT DISTINCT talent_id,job_id FROM shortlists WHERE kind='shortlist' AND job_id ${ANYI} AND talent_id ${ANYI}`, jobIds, uids) : [],
    jobIds.length ? q.all(`SELECT talent_id,job_id FROM matches WHERE job_id ${ANYI} AND talent_id ${ANYI}`, jobIds, uids) : [],
  ]);
  const pouts = await proposalOuts(props);
  const U = new Map(users.map((r) => [r.id, r])), P = new Map(profs.map((r) => [r.user_id, r])), SK = groupBy(skills, "user_id"), ED = groupBy(edu, "user_id"), CE = groupBy(certs, "user_id"),
    EX = groupBy(exps, "user_id"), PO = groupBy(port, "user_id"), VE = groupBy(ver, "user_id"), VM = new Set(vmatch.map((r) => r.talent_id)), OC = new Map(occs.map((o) => [o.id, o.name])),
    PR = new Map(pouts.map((p) => [`${p.jobId}:${p.talentId}`, p])), SH = new Set(shorts.map((r) => `${r.job_id}:${r.talent_id}`)), JM = new Set(jmatches.map((r) => `${r.job_id}:${r.talent_id}`));
  return items.map((it) => {
    const u = U.get(it.id), p = P.get(it.id); if (!u || !p) return null;
    const kinds = (VE.get(it.id) || []).map((r) => String(r.kind).toLowerCase()); const matched = viewerId ? VM.has(it.id) : false;
    const card: any = {
      id: it.id, name: u.name, avatar: u.avatar_url, linkedin: u.linkedin_url || null, publicProfile: !!u.public_profile, headline: p.headline, about: p.about, city: p.city, state: p.state, country: p.country,
      years: p.years_experience, languages: p.languages, employmentTypes: p.employment_types, expectedAmount: p.expected_amount, expectedUnit: p.expected_unit,
      availability: p.availability, workMode: p.work_mode, isDemo: !!u.is_demo,
      skills: (SK.get(it.id) || []).map(({ id, name }) => ({ id, name })),
      education: (ED.get(it.id) || []).map(({ qualification, institution, field, year }) => ({ qualification, institution, field, year })),
      certifications: (CE.get(it.id) || []).map(({ id, name, issuer, year }) => ({ id, name, issuer, year, verified: kinds.some((k) => k.includes(String(name).slice(0, 8).toLowerCase())) })),
      experience: (EX.get(it.id) || []).map(({ title, employer, start_year, end_year, description }) => ({ title, employer, start_year, end_year, description })),
      portfolio: (PO.get(it.id) || []).map(({ id, title, description, kind, accent, link, file }) => ({ id, title, description, kind, accent, link, file })),
      verified: (VE.get(it.id) || []).map((r) => r.kind),
      occupation: p.occupation_id ? OC.get(p.occupation_id) ?? null : null,
      contactVisible: matched && !!(u.privacy_show_phone || u.privacy_show_email),
      phone: matched && u.privacy_show_phone ? u.phone : null, email: matched && u.privacy_show_email ? u.email : null,
      hasResume: !!p.resume_file, resumeFile: matched ? p.resume_file : null,
    };
    if (it.match) card.match = it.match;
    if (it.jobId) { const k = `${it.jobId}:${it.id}`; card.proposal = PR.get(k) ?? null; card.shortlisted = SH.has(k); card.matched = JM.has(k); }
    return card;
  });
}
export async function talentCard(userId: number, viewerId: number | null, match?: MatchResult | null, jobId?: number) {
  return (await talentCards([{ id: userId, match, jobId }], viewerId))[0] ?? null;
}

/** Batched proposal output (skills, timeline events, attachments): 3 queries total. */
export async function proposalOuts(ps: any[]) {
  if (!ps.length) return [];
  const pids = ps.map((p) => p.id as number); const attIds = new Set<number>(); const parsed = new Map<number, number[]>();
  for (const p of ps) { try { const a = JSON.parse(p.attachments || "[]"); if (Array.isArray(a)) { const n = a.map(Number).filter(Number.isFinite); parsed.set(p.id, n); n.forEach((x) => attIds.add(x)); } } catch {} }
  const [skills, events, atts] = await Promise.all([
    q.all(`SELECT ps.proposal_id,s.id,s.name FROM proposal_skills ps JOIN skills s ON s.id=ps.skill_id WHERE ps.proposal_id ${ANYI}`, pids),
    q.all(`SELECT proposal_id,status,note,created_at FROM proposal_events WHERE proposal_id ${ANYI} ORDER BY id`, pids),
    attIds.size ? q.all(`SELECT id,title,kind,accent FROM portfolio_items WHERE id ${ANYI}`, [...attIds]) : [],
  ]);
  const S = groupBy(skills, "proposal_id"), E = groupBy(events, "proposal_id"), A = new Map(atts.map((a) => [a.id, a]));
  return ps.map((p) => ({
    id: p.id, jobId: p.job_id, talentId: p.talent_id, intro: p.intro, contribution: p.contribution, amount: p.proposed_amount, unit: p.proposed_unit, timeline: p.timeline, status: p.status, statusLabel: PROPOSAL_STATUS_LABEL[p.status], matchScore: p.match_score, aiAssisted: !!p.ai_assisted, recruiterNote: p.recruiter_note, createdAt: p.created_at, updatedAt: p.updated_at,
    skills: (S.get(p.id) || []).map(({ id, name }) => ({ id, name })),
    events: (E.get(p.id) || []).map(({ status, note, created_at }) => ({ status, note, created_at })),
    attachments: (parsed.get(p.id) || []).map((id) => A.get(id)).filter(Boolean).map(({ id, title, kind, accent }: any) => ({ id, title, kind, accent })),
  }));
}
export async function proposalOut(p: any) { return (await proposalOuts([p]))[0]; }

// ---------- discovery ----------
export async function discoverJobs(talentId: number, f: Record<string, any>) {
  let sql = `SELECT j.* FROM job_listings j JOIN users u ON u.id=j.recruiter_id WHERE j.status='active' AND u.status='active' AND j.recruiter_id<>?
    AND NOT EXISTS (SELECT 1 FROM blocks b WHERE (b.blocker_id=? AND b.blocked_id=j.recruiter_id) OR (b.blocker_id=j.recruiter_id AND b.blocked_id=?))`;
  const p: any[] = [talentId, talentId, talentId];
  const list = (v: any) => (Array.isArray(v) ? v : String(v || "").split(",")).map((x: string) => x.trim()).filter(Boolean);
  if (f.category) { const ids = list(f.category).map(Number); sql += ` AND (j.category_id IN (${ids.map(() => "?").join(",") || "NULL"}))`; p.push(...ids); }
  if (f.type) { const t = list(f.type); sql += ` AND j.employment_type IN (${t.map(() => "?").join(",")})`; p.push(...t); }
  if (f.mode) { const t = list(f.mode); sql += ` AND j.work_mode IN (${t.map(() => "?").join(",")})`; p.push(...t); }
  if (f.city) { sql += " AND (j.city LIKE ? OR j.state LIKE ?)"; p.push(`%${f.city}%`, `%${f.city}%`); }
  if (f.maxExp !== undefined && f.maxExp !== "") { sql += " AND j.min_experience<=?"; p.push(Number(f.maxExp)); }
  if (f.urgent === "1" || f.urgent === true) sql += " AND j.urgent=1";
  if (f.posted) { sql += " AND j.created_at >= datetime('now', ?)"; p.push(`-${Number(f.posted)} days`); }
  if (f.skills) { const s = list(f.skills).map(Number); sql += ` AND EXISTS (SELECT 1 FROM job_required_skills r WHERE r.job_id=j.id AND r.skill_id IN (${s.map(() => "?").join(",") || "NULL"}))`; p.push(...s); }
  if (f.education) { sql += " AND (j.education_req LIKE ? OR j.certifications_req LIKE ?)"; p.push(`%${f.education}%`, `%${f.education}%`); }
  if (f.availability) { const d = { immediate: 7, within_2_weeks: 14, within_1_month: 31 }[String(f.availability)]; if (d) { sql += " AND (j.joining_date IS NULL OR j.joining_date <= date('now', ?))"; p.push(`+${d} days`); } }
  if (f.q) { sql += " AND (j.title LIKE ? OR j.description LIKE ? OR j.occupation_text LIKE ? OR EXISTS (SELECT 1 FROM job_required_skills r JOIN skills s ON s.id=r.skill_id WHERE r.job_id=j.id AND s.name LIKE ?))"; p.push(...Array(4).fill(`%${f.q}%`)); }
  if (f.minPay) { sql += " AND (j.budget_max IS NULL OR j.budget_max>=?)"; p.push(Number(f.minPay)); }
  if (f.hideActed !== "0") sql += " AND NOT EXISTS (SELECT 1 FROM swipe_actions s WHERE s.actor_id=? AND s.actor_side='talent' AND s.job_id=j.id AND s.action IN ('left','right'))"; if (f.hideActed !== "0") p.push(talentId);
  const jobs = await q.all(sql, ...p);
  const ranked = await rankJobsForTalent(talentId, jobs);
  const sort = f.sort || "match";
  const monthly = (j: any) => (j.budget_max || 0) * (j.pay_unit === "day" ? 26 : j.pay_unit === "hour" ? 160 : 1);
  if (sort === "recent") ranked.sort((a, b) => b.job.created_at.localeCompare(a.job.created_at));
  else if (sort === "pay") ranked.sort((a, b) => monthly(b.job) - monthly(a.job));
  else if (sort === "nearest") {
    const me = await q.get("SELECT city,state FROM job_seeker_profiles WHERE user_id=?", talentId);
    const d = (j: any) => (j.work_mode === "remote" ? 1 : (j.city || "").toLowerCase() === (me?.city || "").toLowerCase() ? 0 : (j.state || "") === (me?.state || "") ? 2 : 3);
    ranked.sort((a, b) => d(a.job) - d(b.job) || b.match.overall - a.match.overall);
  }
  return jobCards(ranked.map((r) => r.job), new Map(ranked.map((r) => [r.job.id, r.match] as [number, MatchResult])), talentId);
}

export async function discoverTalent(recruiterId: number, jobId: number, f: Record<string, any>) {
  const job = await q.get("SELECT * FROM job_listings WHERE id=? AND recruiter_id=?", jobId, recruiterId);
  if (!job) throw new HttpError(404, "Opening not found.");
  let ranked = await rankTalentForJob(job, 200);
  const list = (v: any) => String(v || "").split(",").map((x) => x.trim()).filter(Boolean);
  const tids = ranked.map((r) => r.talentId);
  const toks = f.field ? String(f.field).split(",").filter((t) => /^[co]:\d+$/.test(t)) : [];
  // Load everything the filters need once, then filter in memory (this used to run several queries per candidate).
  const needProf = !!(f.city || f.minExp || f.availability || f.mode || f.sort === "exp" || toks.length);
  const needSkills = !!(f.skills || toks.length);
  const [profRows, skillRows, acted] = await Promise.all([
    needProf && tids.length ? q.all(`SELECT user_id,city,state,years_experience,availability,work_mode,occupation_id FROM job_seeker_profiles WHERE user_id ${ANYI}`, tids) : [],
    needSkills && tids.length ? q.all(`SELECT us.user_id,us.skill_id,s.category_id FROM user_skills us JOIN skills s ON s.id=us.skill_id WHERE us.user_id ${ANYI}`, tids) : [],
    f.hideActed !== "0" ? q.all("SELECT talent_id FROM swipe_actions WHERE actor_id=? AND actor_side='recruiter' AND job_id=? AND action IN ('left','right')", recruiterId, jobId) : [],
  ]);
  const PF = new Map(profRows.map((r) => [r.user_id, r])), SK = groupBy(skillRows, "user_id");
  if (f.skills) { const s = list(f.skills).map(Number); ranked = ranked.filter((r) => (SK.get(r.talentId) || []).some((x) => s.includes(x.skill_id))); }
  if (f.city) ranked = ranked.filter((r) => { const p = PF.get(r.talentId); return `${p?.city} ${p?.state}`.toLowerCase().includes(String(f.city).toLowerCase()); });
  if (f.minExp) ranked = ranked.filter((r) => (PF.get(r.talentId)?.years_experience || 0) >= Number(f.minExp));
  if (f.availability) ranked = ranked.filter((r) => PF.get(r.talentId)?.availability === f.availability);
  if (f.mode) { const m = list(f.mode); ranked = ranked.filter((r) => m.includes(PF.get(r.talentId)?.work_mode)); }
  let cards: Map<number, any> | null = null;
  if (f.q) { // free-text search needs names/skills: build the cards once and reuse them for the response
    const all = await talentCards(ranked.map((r) => ({ id: r.talentId, match: r.match, jobId })), recruiterId);
    cards = new Map(ranked.map((r, i) => [r.talentId, all[i]] as [number, any]));
    ranked = ranked.filter((r) => { const t = cards!.get(r.talentId); return t && `${t.name} ${t.headline} ${t.skills.map((s: any) => s.name).join(" ")} ${t.occupation}`.toLowerCase().includes(String(f.q).toLowerCase()); });
  }
  if (toks.length) { // client's chosen field(s): tokens c:<category id> / o:<occupation id>
    const occToks = toks.filter((t) => t[0] === "o").map((t) => Number(t.slice(2)));
    const [occSkillRows, occRows] = await Promise.all([
      occToks.length ? q.all(`SELECT occupation_id,skill_id FROM occupation_skills WHERE occupation_id ${ANYI}`, occToks) : [],
      q.all(`SELECT id,category_id FROM occupations WHERE id ${ANYI}`, [...new Set(profRows.map((p) => p.occupation_id).filter(Boolean))]),
    ]);
    const OS = groupBy(occSkillRows, "occupation_id"), OCAT = new Map(occRows.map((o) => [o.id, o.category_id]));
    ranked = ranked.filter((r) => toks.some((t) => {
      const id = Number(t.slice(2)); const p = PF.get(r.talentId); const mine = SK.get(r.talentId) || [];
      if (t[0] === "o") return p?.occupation_id === id || (OS.get(id) || []).some((os) => mine.some((m) => m.skill_id === os.skill_id));
      return (p?.occupation_id && OCAT.get(p.occupation_id) === id) || mine.some((m) => m.category_id === id);
    }));
  }
  if (f.hideActed !== "0") { const done = new Set(acted.map((r) => r.talent_id)); ranked = ranked.filter((r) => !done.has(r.talentId)); }
  if ((f.sort || "match") === "exp") ranked.sort((a, b) => (PF.get(b.talentId)?.years_experience || 0) - (PF.get(a.talentId)?.years_experience || 0));
  if (cards) return ranked.map((r) => cards!.get(r.talentId)).filter(Boolean);
  return (await talentCards(ranked.map((r) => ({ id: r.talentId, match: r.match, jobId })), recruiterId)).filter(Boolean);
}

// ---------- matches / conversations ----------
export async function ensureConversation(jobId: number, talentId: number, recruiterId: number, reason: "match" | "interview" | "info_request") {
  const ex = await q.get("SELECT id FROM conversations WHERE job_id=? AND talent_id=?", jobId, talentId);
  if (ex) { if (reason === "match") await q.run("UPDATE conversations SET reason='match' WHERE id=?", ex.id); return ex.id as number; }
  return (await q.run("INSERT INTO conversations(job_id,talent_id,recruiter_id,reason) VALUES (?,?,?,?)", jobId, talentId, recruiterId, reason)).lastInsertRowid;
}
async function systemMessage(convId: number, senderId: number, text: string) { await q.run("INSERT INTO messages(conversation_id,sender_id,body,is_system) VALUES (?,?,?,1)", convId, senderId, text); }
async function setProposalStatus(pid: number, status: string, actor: number, note?: string) {
  await Promise.all([
    q.run("UPDATE proposals SET status=?, updated_at=datetime('now') WHERE id=?", status, pid),
    q.run("INSERT INTO proposal_events(proposal_id,status,note,actor_id) VALUES (?,?,?,?)", pid, status, note ?? null, actor),
  ]);
}

/** Mutual match = talent submitted a (live) proposal AND the recruiter expressed interest, for the SAME job. Created once. */
export async function tryCreateMatch(jobId: number, talentId: number): Promise<{ matched: boolean; created: boolean; matchId?: number; conversationId?: number }> {
  const r = await tryCreateMatchInner(jobId, talentId);
  return r.matched ? { ...r, conversationId: (await q.get("SELECT id FROM conversations WHERE job_id=? AND talent_id=?", jobId, talentId))?.id } : r;
}
async function tryCreateMatchInner(jobId: number, talentId: number): Promise<{ matched: boolean; created: boolean; matchId?: number }> {
  const [job, prop, interest, existing] = await Promise.all([
    q.get("SELECT * FROM job_listings WHERE id=?", jobId),
    q.get("SELECT * FROM proposals WHERE job_id=? AND talent_id=? AND status NOT IN ('withdrawn','rejected')", jobId, talentId),
    q.get("SELECT 1 x FROM swipe_actions WHERE actor_id=(SELECT recruiter_id FROM job_listings WHERE id=?) AND actor_side='recruiter' AND job_id=? AND talent_id=? AND action='right'", jobId, jobId, talentId),
    q.get("SELECT id FROM matches WHERE job_id=? AND talent_id=?", jobId, talentId),
  ]);
  if (!job) return { matched: false, created: false };
  if (existing) return { matched: true, created: false, matchId: existing.id };
  if (!prop || !interest) return { matched: false, created: false };
  const m = await scoreFor(talentId, jobId);
  const res = await q.run("INSERT OR IGNORE INTO matches(job_id,talent_id,recruiter_id,proposal_id,score) VALUES (?,?,?,?,?)", jobId, talentId, job.recruiter_id, prop.id, m?.overall ?? null);
  if (res.changes === 0) return { matched: true, created: false, matchId: (await q.get("SELECT id FROM matches WHERE job_id=? AND talent_id=?", jobId, talentId))?.id };
  const convId = await ensureConversation(jobId, talentId, job.recruiter_id, "match");
  if (["submitted", "under_review", "shortlisted"].includes(prop.status)) await setProposalStatus(prop.id, "mutual_match", job.recruiter_id, "Both sides expressed interest");
  await systemMessage(convId, job.recruiter_id, "🎉 It's a match! You both expressed interest in “" + job.title + "”. Say hello to get started.");
  const comp = (await q.get("SELECT name FROM companies WHERE id=?", job.company_id))?.name || "the client";
  await notify(talentId, "match", "It's a match!", `${comp} is interested in you for “${job.title}”. Start a conversation.`, "/talent/messages");
  const tname = (await q.get("SELECT name FROM users WHERE id=?", talentId))?.name;
  await notify(job.recruiter_id, "match", "It's a match!", `${tname} and you matched on “${job.title}”.`, "/recruiter/messages");
  await activity(talentId, "match");
  return { matched: true, created: true, matchId: res.lastInsertRowid };
}

// ---------- proposals ----------
export async function submitProposal(talentId: number, d: { jobId: number; intro: string; contribution?: string; amount?: number | null; unit?: string; timeline?: string; skillIds?: number[]; attachments?: number[]; aiAssisted?: boolean }) {
  // All the independent checks + the match score run at the same time (this used to be ~30 sequential queries).
  const [job, hasProfile, blocked, prior, ms, ownAtt, tuser] = await Promise.all([
    q.get("SELECT * FROM job_listings WHERE id=?", d.jobId),
    q.get("SELECT 1 FROM job_seeker_profiles WHERE user_id=?", talentId),
    q.get("SELECT 1 FROM blocks b JOIN job_listings j ON j.id=? WHERE b.blocker_id=j.recruiter_id AND b.blocked_id=?", d.jobId, talentId),
    q.get("SELECT * FROM proposals WHERE job_id=? AND talent_id=?", d.jobId, talentId),
    scoreFor(talentId, d.jobId),
    d.attachments?.length ? q.all("SELECT i.id FROM portfolio_items i JOIN portfolios p ON p.id=i.portfolio_id WHERE i.id = ANY(?::int[]) AND p.user_id=?", d.attachments, talentId) : Promise.resolve([] as any[]),
    q.get("SELECT name FROM users WHERE id=?", talentId),
  ]);
  if (!job || job.status !== "active") throw new HttpError(404, "This opportunity is no longer accepting proposals.");
  if (job.recruiter_id === talentId) throw new HttpError(400, "You can't apply to your own listing.");
  if (!hasProfile) throw new HttpError(400, "Complete your talent profile first.");
  if (blocked) throw new HttpError(403, "You can't apply to this listing.");
  if (prior && prior.status !== "withdrawn") throw new HttpError(409, "You've already submitted a proposal for this opportunity.");
  const mine = new Set(ownAtt.map((r) => r.id)); const myAtt = (d.attachments || []).filter((id) => mine.has(id));
  const skillIds = [...new Set(d.skillIds || [])];
  let pid: number;
  if (prior) { // re-submit after withdrawal (rare): keep the simple transactional path
    pid = await q.tx(async () => {
      const id = prior.id;
      await q.run("UPDATE proposals SET intro=?,contribution=?,proposed_amount=?,proposed_unit=?,timeline=?,attachments=?,ai_assisted=?,match_score=?,status='submitted',updated_at=datetime('now') WHERE id=?", d.intro, d.contribution ?? null, d.amount ?? null, d.unit ?? "project", d.timeline ?? null, JSON.stringify(myAtt), d.aiAssisted ? 1 : 0, ms?.overall ?? null, id);
      await q.run("DELETE FROM proposal_skills WHERE proposal_id=?", id);
      for (const sid of skillIds) await q.run("INSERT OR IGNORE INTO proposal_skills VALUES (?,?)", id, sid);
      await q.run("INSERT INTO swipe_actions(actor_id,actor_side,job_id,talent_id,action) VALUES (?,?,?,?,?)", talentId, "talent", d.jobId, talentId, "right");
      await q.run("INSERT INTO proposal_events(proposal_id,status,actor_id) VALUES (?,?,?)", id, "submitted", talentId);
      return id;
    });
  } else { // new proposal: ONE atomic statement (proposal + skills + swipe + timeline event)
    const row = await q.get<{ id: number }>(`WITH p AS (INSERT INTO proposals(job_id,talent_id,intro,contribution,proposed_amount,proposed_unit,timeline,attachments,ai_assisted,match_score) VALUES (?,?,?,?,?,?,?,?,?,?) RETURNING id),
      s AS (INSERT INTO proposal_skills(proposal_id,skill_id) SELECT p.id, x FROM p, unnest(?::int[]) x ON CONFLICT DO NOTHING),
      w AS (INSERT INTO swipe_actions(actor_id,actor_side,job_id,talent_id,action) VALUES (?,?,?,?,?)),
      e AS (INSERT INTO proposal_events(proposal_id,status,actor_id) SELECT p.id, 'submitted', ?::int FROM p)
      SELECT id FROM p`,
      d.jobId, talentId, d.intro, d.contribution ?? null, d.amount ?? null, d.unit ?? "project", d.timeline ?? null, JSON.stringify(myAtt), d.aiAssisted ? 1 : 0, ms?.overall ?? null,
      skillIds, talentId, "talent", d.jobId, talentId, "right", talentId);
    pid = row!.id;
  }
  // Notify + log + check for a mutual match at the same time (no waiting on each other).
  const [m] = await Promise.all([
    tryCreateMatch(d.jobId, talentId), // recruiter may already have expressed interest
    notify(job.recruiter_id, "proposal", "New proposal received", `${tuser?.name} applied to “${job.title}” (${ms?.overall ?? "—"}% match).`, "/recruiter/applications"),
    activity(talentId, "proposal"),
  ]);
  return { proposalId: pid, matched: m.matched && m.created, matchId: m.matchId, conversationId: m.conversationId, matchScore: ms?.overall ?? null };
}

export async function talentProposalAction(talentId: number, proposalId: number, action: "withdraw" | "edit", d?: any) {
  const p = await q.get("SELECT * FROM proposals WHERE id=? AND talent_id=?", proposalId, talentId);
  if (!p) throw new HttpError(404, "Proposal not found.");
  if (action === "withdraw") {
    if (["hired", "withdrawn"].includes(p.status)) throw new HttpError(400, "This proposal can't be withdrawn.");
    await setProposalStatus(p.id, "withdrawn", talentId);
    const job = await q.get("SELECT recruiter_id,title FROM job_listings WHERE id=?", p.job_id);
    if (job) await notify(job.recruiter_id, "status", "Proposal withdrawn", `A candidate withdrew their proposal for “${job.title}”.`, "/recruiter/applications");
    return { ok: true };
  }
  if (["accepted", "hired", "withdrawn", "rejected"].includes(p.status)) throw new HttpError(400, "This proposal can no longer be edited.");
  await q.run("UPDATE proposals SET intro=?,contribution=?,proposed_amount=?,proposed_unit=?,timeline=?,updated_at=datetime('now') WHERE id=?", d.intro ?? p.intro, d.contribution ?? p.contribution, d.amount ?? p.proposed_amount, d.unit ?? p.proposed_unit, d.timeline ?? p.timeline, p.id);
  await q.run("INSERT INTO proposal_events(proposal_id,status,note,actor_id) VALUES (?,?,?,?)", p.id, p.status, "Proposal edited by candidate", talentId);
  return { ok: true };
}

// ---------- recruiter actions ----------
export type RecruiterAction = "interest" | "shortlist" | "unshortlist" | "request_info" | "interview" | "pass" | "review" | "save" | "hire";
export async function recruiterAction(recruiterId: number, d: { jobId: number; talentId: number; action: RecruiterAction; note?: string; when?: string; mode?: string; message?: string }) {
  const [job, talent, prop] = await Promise.all([
    q.get("SELECT j.*, c.name AS company_name FROM job_listings j LEFT JOIN companies c ON c.id=j.company_id WHERE j.id=? AND j.recruiter_id=?", d.jobId, recruiterId),
    q.get("SELECT u.id,u.name,u.status FROM users u WHERE u.id=?", d.talentId),
    q.get("SELECT * FROM proposals WHERE job_id=? AND talent_id=?", d.jobId, d.talentId),
  ]);
  if (!job) throw new HttpError(404, "Opening not found or not yours.");
  if (!talent || talent.status !== "active") throw new HttpError(404, "Candidate not found.");
  const comp = job.company_name || "A client";
  const swipe = (action: string) => q.run("INSERT INTO swipe_actions(actor_id,actor_side,job_id,talent_id,action) VALUES (?,?,?,?,?)", recruiterId, "recruiter", d.jobId, d.talentId, action);
  const out: any = { ok: true, action: d.action };
  const interest = async () => {
    const [had, fresh] = await Promise.all([
      q.get("SELECT 1 x FROM swipe_actions WHERE actor_id=? AND actor_side='recruiter' AND job_id=? AND talent_id=? AND action='right'", recruiterId, d.jobId, d.talentId),
      q.get("SELECT * FROM proposals WHERE job_id=? AND talent_id=?", d.jobId, d.talentId),
    ]);
    await Promise.all([
      swipe("right"),
      !had ? notify(d.talentId, "interest", "A recruiter is interested", `${comp} expressed interest in you for “${job.title}”.${prop ? "" : " Submit a proposal to match."}`, prop ? "/talent/applications" : "/talent/discover") : null,
      fresh && fresh.status === "submitted" ? setProposalStatus(fresh.id, "under_review", recruiterId, "Recruiter expressed interest") : null,
    ]);
    const m = await tryCreateMatch(d.jobId, d.talentId); out.matched = m.matched && m.created; out.alreadyMatched = m.matched && !m.created; out.matchId = m.matchId; out.conversationId = m.conversationId;
  };
  switch (d.action) {
    case "interest": await interest(); break;
    case "save": await q.run("INSERT OR IGNORE INTO shortlists(recruiter_id,talent_id,job_id,kind) VALUES (?,?,?,'saved')", recruiterId, d.talentId, d.jobId); break;
    case "shortlist":
      await q.run("INSERT OR IGNORE INTO shortlists(recruiter_id,talent_id,job_id,note,kind) VALUES (?,?,?,?, 'shortlist')", recruiterId, d.talentId, d.jobId, d.note ?? null);
      if (prop && !["mutual_match", "hired", "interview_requested"].includes(prop.status)) await setProposalStatus(prop.id, "shortlisted", recruiterId, d.note);
      if (prop) await notify(d.talentId, "status", "You've been shortlisted", `${comp} shortlisted you for “${job.title}”.`, "/talent/applications");
      break;
    case "unshortlist": await q.run("DELETE FROM shortlists WHERE recruiter_id=? AND talent_id=? AND job_id=? AND kind='shortlist'", recruiterId, d.talentId, d.jobId); break;
    case "review": if (prop && prop.status === "submitted") await setProposalStatus(prop.id, "under_review", recruiterId); if (d.note && prop) await q.run("UPDATE proposals SET recruiter_note=? WHERE id=?", d.note, prop.id); break;
    case "request_info": {
      const cid = await ensureConversation(d.jobId, d.talentId, recruiterId, "info_request");
      const msg = d.message?.trim() || "Could you share a bit more about your recent work and availability?";
      await q.run("INSERT INTO messages(conversation_id,sender_id,body) VALUES (?,?,?)", cid, recruiterId, msg);
      await notify(d.talentId, "message", "More information requested", `${comp} asked for more details about “${job.title}”.`, "/talent/messages");
      out.conversationId = cid; break;
    }
    case "interview": {
      if (!d.when) throw new HttpError(400, "Choose an interview date and time.");
      await q.run("INSERT INTO interviews(job_id,talent_id,recruiter_id,scheduled_at,mode,note) VALUES (?,?,?,?,?,?)", d.jobId, d.talentId, recruiterId, d.when, d.mode || "chat", d.note ?? null);
      const cid = await ensureConversation(d.jobId, d.talentId, recruiterId, "interview");
      await systemMessage(cid, recruiterId, `Interview requested for ${d.when.replace("T", " ")} (${(d.mode || "chat").replace("_", " ")}).${d.note ? " Note: " + d.note : ""}`);
      if (prop && !["hired", "mutual_match"].includes(prop.status)) await setProposalStatus(prop.id, "interview_requested", recruiterId, d.note);
      await notify(d.talentId, "interview", "Interview requested", `${comp} invited you to interview for “${job.title}” on ${d.when.replace("T", " ")}.`, "/talent/messages");
      await interest(); out.conversationId = cid; break;
    }
    case "pass":
      await swipe("left");
      if (prop && !["hired", "mutual_match"].includes(prop.status)) { await setProposalStatus(prop.id, "rejected", recruiterId, d.note); await notify(d.talentId, "status", "Proposal update", `${comp} is not moving forward with your proposal for “${job.title}”.`, "/talent/applications"); }
      break;
    case "hire": {
      const m = await q.get("SELECT id FROM matches WHERE job_id=? AND talent_id=?", d.jobId, d.talentId);
      if (!m) throw new HttpError(400, "A mutual match is needed before you can confirm a hire.");
      await q.run("INSERT OR IGNORE INTO employment_records(job_id,talent_id,recruiter_id,status,agreed_amount,agreed_unit,notes) VALUES (?,?,?, 'hired', ?, ?, ?)", d.jobId, d.talentId, recruiterId, prop?.proposed_amount ?? job.budget_max, prop?.proposed_unit ?? job.pay_unit, d.note ?? null);
      if (prop) await setProposalStatus(prop.id, "hired", recruiterId, "Hire confirmed");
      await notify(d.talentId, "hire", "You're hired! 🎉", `${comp} confirmed your hire for “${job.title}”.`, "/talent/applications");
      await activity(recruiterId, "hire"); break;
    }
  }
  return out;
}

export const EMPLOYMENT_FLOW = ["match_confirmed", "interview_stage", "offer_made", "hired", "in_progress", "completed", "cancelled"];
export async function updateEmployment(recruiterId: number, id: number, status: string, note?: string) {
  if (!EMPLOYMENT_FLOW.includes(status)) throw new HttpError(400, "Unknown status.");
  const r = await q.get("SELECT * FROM employment_records WHERE id=? AND recruiter_id=?", id, recruiterId);
  if (!r) throw new HttpError(404, "Record not found.");
  await q.run("UPDATE employment_records SET status=?, notes=COALESCE(?,notes), updated_at=datetime('now') WHERE id=?", status, note ?? null, id);
  const title = (await q.get("SELECT title FROM job_listings WHERE id=?", r.job_id))?.title;
  await notify(r.talent_id, "status", "Project status updated", `“${title}” is now ${status.replace("_", " ")}.`, "/talent/applications");
  return { ok: true };
}

// ---------- messaging rules ----------
export async function conversationFor(userId: number, convId: number) {
  const c = await q.get("SELECT * FROM conversations WHERE id=?", convId);
  if (!c || (c.talent_id !== userId && c.recruiter_id !== userId)) throw new HttpError(404, "Conversation not found.");
  const other = c.talent_id === userId ? c.recruiter_id : c.talent_id;
  if (await q.get("SELECT 1 FROM blocks WHERE (blocker_id=? AND blocked_id=?) OR (blocker_id=? AND blocked_id=?)", userId, other, other, userId)) throw new HttpError(403, "Messaging is unavailable for this conversation.");
  return c;
}

export { loadGraph, loadCandidate, scoreCandidateForJob, scoreFor };

// ---------- agreements (terms both sides accept) ----------
export async function getAgreement(userId: number, jobId: number, talentId: number) {
  const m = await q.get("SELECT recruiter_id FROM matches WHERE job_id=? AND talent_id=?", jobId, talentId);
  if (!m || (userId !== talentId && userId !== m.recruiter_id)) throw new HttpError(404, "Agreement not available — a match is needed first.");
  const a = await q.get("SELECT * FROM agreements WHERE job_id=? AND talent_id=?", jobId, talentId);
  const job = (await q.get("SELECT title,deliverables,description,budget_max,pay_unit,joining_date FROM job_listings WHERE id=?", jobId))!;
  const prop = await q.get("SELECT proposed_amount,proposed_unit,timeline FROM proposals WHERE job_id=? AND talent_id=?", jobId, talentId);
  return { agreement: a || null, myRole: userId === talentId ? "talent" : "recruiter",
    defaults: { scope: job.deliverables || job.title, amount: prop?.proposed_amount ?? job.budget_max, unit: prop?.proposed_unit ?? job.pay_unit, timeline: prop?.timeline || "", startDate: job.joining_date || "" }, jobTitle: job.title };
}
export async function agreementAction(userId: number, d: { jobId: number; talentId: number; action: "propose" | "accept" | "decline"; scope?: string; amount?: number | null; unit?: string; timeline?: string; startDate?: string }) {
  const m = await q.get("SELECT recruiter_id FROM matches WHERE job_id=? AND talent_id=?", d.jobId, d.talentId);
  if (!m || (userId !== d.talentId && userId !== m.recruiter_id)) throw new HttpError(403, "You can only agree terms after a mutual match.");
  const role = userId === d.talentId ? "talent" : "recruiter"; const other = role === "talent" ? m.recruiter_id : d.talentId;
  const job = (await q.get("SELECT title FROM job_listings WHERE id=?", d.jobId))!; const conv = await q.get("SELECT id FROM conversations WHERE job_id=? AND talent_id=?", d.jobId, d.talentId);
  const sys = async (t: string) => conv && await q.run("INSERT INTO messages(conversation_id,sender_id,body,is_system) VALUES (?,?,?,1)", conv.id, userId, t);
  const link = `/${role === "talent" ? "recruiter" : "talent"}/messages${conv ? "?c=" + conv.id : ""}`;
  const ex = await q.get("SELECT * FROM agreements WHERE job_id=? AND talent_id=?", d.jobId, d.talentId);
  if (d.action === "propose") {
    if (!d.scope || d.scope.trim().length < 5) throw new HttpError(400, "Describe what is being agreed (at least 5 characters).");
    if (ex?.status === "agreed") throw new HttpError(409, "These terms are already agreed.");
    const vals = [d.scope.trim(), d.amount ?? null, d.unit ?? "project", d.timeline ?? null, d.startDate || null];
    const mine = role === "talent" ? "talent_agreed_at" : "recruiter_agreed_at", theirs = role === "talent" ? "recruiter_agreed_at" : "talent_agreed_at";
    if (ex) await q.run(`UPDATE agreements SET scope=?,amount=?,unit=?,timeline=?,start_date=?,proposed_by=?,${mine}=datetime('now'),${theirs}=NULL,status='proposed',version=version+1,updated_at=datetime('now') WHERE id=?`, ...vals, role, ex.id);
    else await q.run(`INSERT INTO agreements(scope,amount,unit,timeline,start_date,proposed_by,${mine},job_id,talent_id,recruiter_id) VALUES (?,?,?,?,?,?,datetime('now'),?,?,?)`, ...vals, role, d.jobId, d.talentId, m.recruiter_id);
    await sys(`📄 ${role === "talent" ? "Freelancer" : "Client"} proposed terms: ${d.amount ? inr0(d.amount) + " " + (d.unit || "") : "price TBD"}${d.timeline ? ", " + d.timeline : ""}. Review in Agreement.`);
    await notify(other, "agreement", "Terms proposed", `Review and accept the terms for “${job.title}”.`, link);
  } else {
    if (!ex) throw new HttpError(404, "No terms have been proposed yet.");
    if (ex.status === "agreed") throw new HttpError(409, "Already agreed.");
    if (ex.proposed_by === role) throw new HttpError(400, "The other side needs to respond to your proposal.");
    if (d.action === "decline") { await q.run("UPDATE agreements SET status='declined',updated_at=datetime('now') WHERE id=?", ex.id); await sys("Terms declined — propose new terms to continue."); await notify(other, "agreement", "Terms declined", `Terms for “${job.title}” were declined. You can propose new ones.`, link); }
    else {
      await q.run(`UPDATE agreements SET ${role}_agreed_at=datetime('now'),status='agreed',updated_at=datetime('now') WHERE id=?`, ex.id);
      await q.run("INSERT INTO employment_records(job_id,talent_id,recruiter_id,status,agreed_amount,agreed_unit,start_date,notes) VALUES (?,?,?, 'hired', ?, ?, ?, 'Agreed via PICK ME agreement') ON CONFLICT(job_id,talent_id) DO UPDATE SET agreed_amount=excluded.agreed_amount, agreed_unit=excluded.agreed_unit, start_date=excluded.start_date, updated_at=datetime('now')", d.jobId, d.talentId, m.recruiter_id, ex.amount, ex.unit, ex.start_date);
      const p = await q.get("SELECT id,status FROM proposals WHERE job_id=? AND talent_id=?", d.jobId, d.talentId);
      if (p && p.status !== "hired") await setProposalStatus(p.id, "hired", userId, "Terms agreed by both sides");
      await sys("✅ Both sides agreed to the terms. The project is now confirmed."); await notify(other, "hire", "Agreement reached 🎉", `Both of you agreed the terms for “${job.title}”.`, link); await notify(userId, "hire", "Agreement reached 🎉", `You agreed the terms for “${job.title}”.`, `/${role}/applications`);
      await activity(userId, "hire");
    }
  }
  return { ok: true };
}
const inr0 = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");
