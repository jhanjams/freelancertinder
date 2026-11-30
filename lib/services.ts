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
export async function jobCard(j: any, match?: MatchResult | null, viewerId?: number) {
  const comp = await q.get("SELECT name,logo_url,industry,is_individual,description,location,size FROM companies WHERE id=?", j.company_id);
  const out: any = {
    id: j.id, title: j.title, description: j.description, employmentType: j.employment_type, industry: j.industry,
    occupation: j.occupation_text, minExperience: j.min_experience, educationReq: j.education_req, certificationsReq: j.certifications_req, languages: j.languages,
    responsibilities: j.responsibilities, deliverables: j.deliverables,
    budgetMin: j.budget_min, budgetMax: j.budget_max, payUnit: j.pay_unit, negotiable: !!j.negotiable, workMode: j.work_mode, city: j.city, state: j.state,
    joiningDate: j.joining_date, deadline: j.deadline, workingHours: j.working_hours, urgent: !!j.urgent, status: j.status, createdAt: j.created_at, isDemo: !!j.is_demo,
    recruiterId: j.recruiter_id, categoryId: j.category_id,
    company: { name: comp?.name || "Independent client", logo: comp?.logo_url || null, industry: comp?.industry || null, individual: !!comp?.is_individual, description: comp?.description || null, location: comp?.location || null, size: comp?.size || null },
    skills: await jobSkills(j.id),
  };
  if (match) out.match = match;
  if (viewerId) {
    out.saved = !!await q.get("SELECT 1 FROM saved_jobs WHERE user_id=? AND job_id=?", viewerId, j.id);
    const p = await q.get("SELECT id,status FROM proposals WHERE job_id=? AND talent_id=?", j.id, viewerId);
    out.proposal = p ? { id: p.id, status: p.status } : null;
  }
  return out;
}

/** Talent card for recruiters. Contact details are withheld unless the talent consented AND a match exists. */
export async function talentCard(userId: number, viewerId: number | null, match?: MatchResult | null, jobId?: number) {
  const u = await q.get("SELECT * FROM users WHERE id=?", userId); const p = await q.get("SELECT * FROM job_seeker_profiles WHERE user_id=?", userId);
  if (!u || !p) return null;
  const skills = await q.all("SELECT s.id,s.name FROM user_skills us JOIN skills s ON s.id=us.skill_id WHERE us.user_id=? ORDER BY s.name", userId);
  const edu = await q.all("SELECT qualification,institution,field,year FROM education WHERE user_id=?", userId);
  const certs = await Promise.all((await q.all("SELECT id,name,issuer,year FROM certifications WHERE user_id=?", userId)).map(async (c) => ({ ...c, verified: !!await q.get("SELECT 1 FROM verification_requests WHERE user_id=? AND status='approved' AND kind LIKE ?", userId, `%${c.name.slice(0, 8)}%`) })));
  const exp = await q.all("SELECT title,employer,start_year,end_year,description FROM experience WHERE user_id=? ORDER BY start_year DESC", userId);
  const portfolio = await q.all("SELECT i.id,i.title,i.description,i.kind,i.accent,i.link,i.file FROM portfolio_items i JOIN portfolios pf ON pf.id=i.portfolio_id WHERE pf.user_id=? ORDER BY i.id DESC", userId);
  const verifiedKinds = (await q.all("SELECT kind FROM verification_requests WHERE user_id=? AND status='approved'", userId)).map((r) => r.kind);
  const matched = viewerId ? !!await q.get("SELECT 1 FROM matches WHERE talent_id=? AND recruiter_id=?", userId, viewerId) : false;
  const card: any = {
    id: userId, name: u.name, avatar: u.avatar_url, linkedin: u.linkedin_url || null, publicProfile: !!u.public_profile, headline: p.headline, about: p.about, city: p.city, state: p.state, country: p.country,
    years: p.years_experience, languages: p.languages, employmentTypes: p.employment_types, expectedAmount: p.expected_amount, expectedUnit: p.expected_unit,
    availability: p.availability, workMode: p.work_mode, isDemo: !!u.is_demo, skills, education: edu, certifications: certs, experience: exp, portfolio, verified: verifiedKinds,
    occupation: p.occupation_id ? (await q.get("SELECT name FROM occupations WHERE id=?", p.occupation_id))?.name : null,
    contactVisible: matched && !!(u.privacy_show_phone || u.privacy_show_email),
    phone: matched && u.privacy_show_phone ? u.phone : null, email: matched && u.privacy_show_email ? u.email : null,
    hasResume: !!p.resume_file, resumeFile: matched ? p.resume_file : null,
  };
  if (match) card.match = match;
  if (jobId) {
    const pr = await q.get("SELECT * FROM proposals WHERE job_id=? AND talent_id=?", jobId, userId);
    card.proposal = pr ? await proposalOut(pr) : null;
    card.shortlisted = !!await q.get("SELECT 1 FROM shortlists WHERE talent_id=? AND job_id=? AND kind='shortlist'", userId, jobId);
    card.matched = !!await q.get("SELECT 1 FROM matches WHERE talent_id=? AND job_id=?", userId, jobId);
  }
  return card;
}

export async function proposalOut(p: any) {
  const skills = await q.all("SELECT s.id,s.name FROM proposal_skills ps JOIN skills s ON s.id=ps.skill_id WHERE ps.proposal_id=?", p.id);
  const events = await q.all("SELECT status,note,created_at FROM proposal_events WHERE proposal_id=? ORDER BY id", p.id);
  let attachments: any[] = [];
  try { const ids = JSON.parse(p.attachments || "[]"); if (ids.length) attachments = await q.all(`SELECT id,title,kind,accent FROM portfolio_items WHERE id IN (${ids.map(() => "?").join(",")})`, ...ids); } catch {}
  return { id: p.id, jobId: p.job_id, talentId: p.talent_id, intro: p.intro, contribution: p.contribution, amount: p.proposed_amount, unit: p.proposed_unit, timeline: p.timeline, status: p.status, statusLabel: PROPOSAL_STATUS_LABEL[p.status], matchScore: p.match_score, aiAssisted: !!p.ai_assisted, recruiterNote: p.recruiter_note, createdAt: p.created_at, updatedAt: p.updated_at, skills, events, attachments };
}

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
  return await Promise.all(ranked.map((r) => jobCard(r.job, r.match, talentId)));
}

export async function discoverTalent(recruiterId: number, jobId: number, f: Record<string, any>) {
  const job = await q.get("SELECT * FROM job_listings WHERE id=? AND recruiter_id=?", jobId, recruiterId);
  if (!job) throw new HttpError(404, "Opening not found.");
  let ranked = await rankTalentForJob(job, 200);
  const list = (v: any) => String(v || "").split(",").map((x) => x.trim()).filter(Boolean);
  if (f.skills) { const s = list(f.skills).map(Number); ranked = await filterAsync(ranked, async (r) => { const have = (await q.all("SELECT skill_id FROM user_skills WHERE user_id=?", r.talentId)).map((x) => x.skill_id); return s.some((x) => have.includes(x)); }); }
  if (f.city) ranked = await filterAsync(ranked, async (r) => { const p = await q.get("SELECT city,state FROM job_seeker_profiles WHERE user_id=?", r.talentId); return `${p?.city} ${p?.state}`.toLowerCase().includes(String(f.city).toLowerCase()); });
  if (f.minExp) ranked = await filterAsync(ranked, async (r) => ((await q.get("SELECT years_experience y FROM job_seeker_profiles WHERE user_id=?", r.talentId))?.y || 0) >= Number(f.minExp));
  if (f.availability) ranked = await filterAsync(ranked, async (r) => (await q.get("SELECT availability a FROM job_seeker_profiles WHERE user_id=?", r.talentId))?.a === f.availability);
  if (f.mode) { const m = list(f.mode); ranked = await filterAsync(ranked, async (r) => m.includes((await q.get("SELECT work_mode w FROM job_seeker_profiles WHERE user_id=?", r.talentId))?.w)); }
  if (f.q) ranked = await filterAsync(ranked, async (r) => { const t = await talentCard(r.talentId, recruiterId); return t && `${t.name} ${t.headline} ${t.skills.map((s: any) => s.name).join(" ")} ${t.occupation}`.toLowerCase().includes(String(f.q).toLowerCase()); });
  if (f.field) { // client's chosen field(s): tokens c:<category id> / o:<occupation id>
    const toks = String(f.field).split(",").filter((t) => /^[co]:\d+$/.test(t));
    const inField = (tid: number) => someAsync(toks, async (t) => {
      const id = Number(t.slice(2)); const p = await q.get("SELECT occupation_id o FROM job_seeker_profiles WHERE user_id=?", tid);
      if (t[0] === "o") return p?.o === id || !!await q.get("SELECT 1 FROM user_skills us JOIN occupation_skills os ON os.skill_id=us.skill_id WHERE us.user_id=? AND os.occupation_id=?", tid, id);
      return (p?.o && await q.get("SELECT 1 FROM occupations WHERE id=? AND category_id=?", p.o, id)) || !!await q.get("SELECT 1 FROM user_skills us JOIN skills s ON s.id=us.skill_id WHERE us.user_id=? AND s.category_id=?", tid, id);
    });
    if (toks.length) ranked = await filterAsync(ranked, (r) => inField(r.talentId));
  }
  if (f.hideActed !== "0") ranked = await filterAsync(ranked, async (r) => !await q.get("SELECT 1 FROM swipe_actions WHERE actor_id=? AND actor_side='recruiter' AND job_id=? AND talent_id=? AND action IN ('left','right')", recruiterId, jobId, r.talentId));
  const sort = f.sort || "match";
  if (sort === "exp") {
    const yrs = new Map<number, number>();
    for (const r of ranked) yrs.set(r.talentId, (await q.get("SELECT years_experience y FROM job_seeker_profiles WHERE user_id=?", r.talentId))?.y || 0);
    ranked.sort((a, b) => yrs.get(b.talentId)! - yrs.get(a.talentId)!);
  }
  return (await Promise.all(ranked.map((r) => talentCard(r.talentId, recruiterId, r.match, jobId)))).filter(Boolean);
}

// ---------- matches / conversations ----------
export async function ensureConversation(jobId: number, talentId: number, recruiterId: number, reason: "match" | "interview" | "info_request") {
  const ex = await q.get("SELECT id FROM conversations WHERE job_id=? AND talent_id=?", jobId, talentId);
  if (ex) { if (reason === "match") await q.run("UPDATE conversations SET reason='match' WHERE id=?", ex.id); return ex.id as number; }
  return (await q.run("INSERT INTO conversations(job_id,talent_id,recruiter_id,reason) VALUES (?,?,?,?)", jobId, talentId, recruiterId, reason)).lastInsertRowid;
}
async function systemMessage(convId: number, senderId: number, text: string) { await q.run("INSERT INTO messages(conversation_id,sender_id,body,is_system) VALUES (?,?,?,1)", convId, senderId, text); }
async function setProposalStatus(pid: number, status: string, actor: number, note?: string) {
  await q.run("UPDATE proposals SET status=?, updated_at=datetime('now') WHERE id=?", status, pid);
  await q.run("INSERT INTO proposal_events(proposal_id,status,note,actor_id) VALUES (?,?,?,?)", pid, status, note ?? null, actor);
}

/** Mutual match = talent submitted a (live) proposal AND the recruiter expressed interest, for the SAME job. Created once. */
export async function tryCreateMatch(jobId: number, talentId: number): Promise<{ matched: boolean; created: boolean; matchId?: number; conversationId?: number }> {
  const r = await tryCreateMatchInner(jobId, talentId);
  return r.matched ? { ...r, conversationId: (await q.get("SELECT id FROM conversations WHERE job_id=? AND talent_id=?", jobId, talentId))?.id } : r;
}
async function tryCreateMatchInner(jobId: number, talentId: number): Promise<{ matched: boolean; created: boolean; matchId?: number }> {
  const job = await q.get("SELECT * FROM job_listings WHERE id=?", jobId);
  if (!job) return { matched: false, created: false };
  const prop = await q.get("SELECT * FROM proposals WHERE job_id=? AND talent_id=? AND status NOT IN ('withdrawn','rejected')", jobId, talentId);
  const interest = await q.get("SELECT 1 x FROM swipe_actions WHERE actor_id=? AND actor_side='recruiter' AND job_id=? AND talent_id=? AND action='right'", job.recruiter_id, jobId, talentId);
  const existing = await q.get("SELECT id FROM matches WHERE job_id=? AND talent_id=?", jobId, talentId);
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
  const job = await q.get("SELECT * FROM job_listings WHERE id=?", d.jobId);
  if (!job || job.status !== "active") throw new HttpError(404, "This opportunity is no longer accepting proposals.");
  if (job.recruiter_id === talentId) throw new HttpError(400, "You can't apply to your own listing.");
  if (!await q.get("SELECT 1 FROM job_seeker_profiles WHERE user_id=?", talentId)) throw new HttpError(400, "Complete your talent profile first.");
  if (await q.get("SELECT 1 FROM blocks WHERE blocker_id=? AND blocked_id=?", job.recruiter_id, talentId)) throw new HttpError(403, "You can't apply to this listing.");
  const prior = await q.get("SELECT * FROM proposals WHERE job_id=? AND talent_id=?", d.jobId, talentId);
  if (prior && prior.status !== "withdrawn") throw new HttpError(409, "You've already submitted a proposal for this opportunity.");
  const ms = await scoreFor(talentId, d.jobId);
  const myAtt = await filterAsync(d.attachments || [], (id) => q.get("SELECT 1 FROM portfolio_items i JOIN portfolios p ON p.id=i.portfolio_id WHERE i.id=? AND p.user_id=?", id, talentId));
  const pid = await q.tx(async () => {
    let id: number;
    if (prior) { // re-submit after withdrawal
      id = prior.id;
      await q.run("UPDATE proposals SET intro=?,contribution=?,proposed_amount=?,proposed_unit=?,timeline=?,attachments=?,ai_assisted=?,match_score=?,status='submitted',updated_at=datetime('now') WHERE id=?", d.intro, d.contribution ?? null, d.amount ?? null, d.unit ?? "project", d.timeline ?? null, JSON.stringify(myAtt), d.aiAssisted ? 1 : 0, ms?.overall ?? null, id);
      await q.run("DELETE FROM proposal_skills WHERE proposal_id=?", id);
    } else id = (await q.run("INSERT INTO proposals(job_id,talent_id,intro,contribution,proposed_amount,proposed_unit,timeline,attachments,ai_assisted,match_score) VALUES (?,?,?,?,?,?,?,?,?,?)", d.jobId, talentId, d.intro, d.contribution ?? null, d.amount ?? null, d.unit ?? "project", d.timeline ?? null, JSON.stringify(myAtt), d.aiAssisted ? 1 : 0, ms?.overall ?? null)).lastInsertRowid;
    for (const sid of d.skillIds || []) await q.run("INSERT OR IGNORE INTO proposal_skills VALUES (?,?)", id, sid);
    await q.run("INSERT INTO swipe_actions(actor_id,actor_side,job_id,talent_id,action) VALUES (?,?,?,?,?)", talentId, "talent", d.jobId, talentId, "right");
    await q.run("INSERT INTO proposal_events(proposal_id,status,actor_id) VALUES (?,?,?)", id, "submitted", talentId);
    return id;
  });
  const tname = (await q.get("SELECT name FROM users WHERE id=?", talentId))?.name;
  await notify(job.recruiter_id, "proposal", "New proposal received", `${tname} applied to “${job.title}” (${ms?.overall ?? "—"}% match).`, "/recruiter/applications");
  await activity(talentId, "proposal");
  const m = await tryCreateMatch(d.jobId, talentId); // recruiter may already have expressed interest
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
  const job = await q.get("SELECT * FROM job_listings WHERE id=? AND recruiter_id=?", d.jobId, recruiterId);
  if (!job) throw new HttpError(404, "Opening not found or not yours.");
  const talent = await q.get("SELECT u.id,u.name,u.status FROM users u WHERE u.id=?", d.talentId);
  if (!talent || talent.status !== "active") throw new HttpError(404, "Candidate not found.");
  const prop = await q.get("SELECT * FROM proposals WHERE job_id=? AND talent_id=?", d.jobId, d.talentId);
  const comp = (await q.get("SELECT name FROM companies WHERE id=?", job.company_id))?.name || "A client";
  const swipe = (action: string) => q.run("INSERT INTO swipe_actions(actor_id,actor_side,job_id,talent_id,action) VALUES (?,?,?,?,?)", recruiterId, "recruiter", d.jobId, d.talentId, action);
  const out: any = { ok: true, action: d.action };
  const interest = async () => {
    const had = await q.get("SELECT 1 x FROM swipe_actions WHERE actor_id=? AND actor_side='recruiter' AND job_id=? AND talent_id=? AND action='right'", recruiterId, d.jobId, d.talentId);
    await swipe("right");
    if (!had) await notify(d.talentId, "interest", "A recruiter is interested", `${comp} expressed interest in you for “${job.title}”.${prop ? "" : " Submit a proposal to match."}`, prop ? "/talent/applications" : "/talent/discover");
    const fresh = await q.get("SELECT * FROM proposals WHERE job_id=? AND talent_id=?", d.jobId, d.talentId);
    if (fresh && fresh.status === "submitted") await setProposalStatus(fresh.id, "under_review", recruiterId, "Recruiter expressed interest");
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
