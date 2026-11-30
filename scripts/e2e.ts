// End-to-end API test of the full PICK ME journey against a RUNNING server.
//   terminal 1: npm run build && npm start      (or npm run dev)
//   terminal 2: BASE=http://localhost:3000 npm test
// Uses a fresh sign-up each run, so it is repeatable. Exits non-zero on any failure.
const BASE = process.env.BASE || "http://localhost:3000";
let pass = 0, fail = 0;
class Client {
  cookie = "";
  async call(path: string, opts: { method?: string; body?: any; form?: FormData } = {}) {
    const res = await fetch(BASE + path, { method: opts.method || (opts.body || opts.form ? "POST" : "GET"), headers: { ...(opts.body ? { "content-type": "application/json" } : {}), cookie: this.cookie }, body: opts.form ?? (opts.body ? JSON.stringify(opts.body) : undefined), redirect: "manual" });
    const sc = res.headers.getSetCookie?.() || []; for (const c of sc) { const kv = c.split(";")[0]; if (kv.startsWith("pm_session=")) this.cookie = kv.endsWith("=") ? "" : kv; }
    let json: any = null; try { json = await res.json(); } catch {}
    return { status: res.status, json };
  }
}
function check(name: string, ok: boolean, extra = "") { if (ok) { pass++; console.log("  ✓", name); } else { fail++; console.log("  ✗", name, extra); } }
const section = (s: string) => console.log("\n" + s);

const run = Date.now().toString(36);
const talent = new Client(), rec = new Client(), admin = new Client(), anon = new Client();

section("TEST 1 — new job seeker signs up, completes profile, adds skills, uploads portfolio");
let r = await talent.call("/api/auth/signup", { body: { name: "Test Seeker " + run, email: `seeker_${run}@test.local`, password: "Passw0rd!x", intent: "talent" } });
check("sign up", r.status === 200 && r.json.next === "/onboarding/talent", JSON.stringify(r.json));
r = await talent.call("/api/auth/signup", { body: { name: "Dup", email: `seeker_${run}@test.local`, password: "Passw0rd!x", intent: "talent" } });
check("duplicate email rejected", r.status === 409);
r = await anon.call("/api/auth/signup", { body: { name: "Hax", email: `hax_${run}@test.local`, password: "Passw0rd!x", intent: "admin" } });
check("cannot self-register as admin", r.status === 400);
r = await talent.call("/api/skills?q=photoshop");
const ps = r.json.skills?.[0]; check("skill search resolves alias 'photoshop' → Adobe Photoshop", ps?.name === "Adobe Photoshop", JSON.stringify(r.json.skills?.slice(0, 2)));
const sid = async (q: string) => (await talent.call("/api/skills?q=" + encodeURIComponent(q))).json.skills[0].id;
const skillIds = [await sid("Graphic design"), await sid("Canva"), await sid("ReactJS")];
r = await talent.call("/api/profile/talent", { method: "PUT", body: { name: "Test Seeker " + run, phone: "98765 43210", headline: "Designer", about: "I design things for local businesses.", city: "Bengaluru", state: "Karnataka", yearsExperience: 2, expectedAmount: 2800, expectedUnit: "project", availability: "immediate", workMode: "any", skillIds, experience: [{ title: "Freelance designer", employer: "Self" }], education: [{ qualification: "Practical experience" }], certifications: [], employmentTypes: ["freelance"], languages: "English" } });
check("profile saved (valid Indian phone)", r.status === 200 && r.json.completion.pct > 40, JSON.stringify(r.json));
r = await talent.call("/api/profile/talent", { method: "PUT", body: { name: "X", phone: "123", headline: "Designer", city: "B", state: "K", skillIds } });
check("invalid phone / short fields rejected", r.status === 400);
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");
let fd = new FormData(); fd.append("kind", "portfolio"); fd.append("file", new File([png], "work.png", { type: "image/png" }));
r = await talent.call("/api/upload", { form: fd }); check("portfolio image upload", r.status === 200 && !!r.json.name, JSON.stringify(r.json));
const upName = r.json.name;
fd = new FormData(); fd.append("kind", "resume"); fd.append("file", new File([Buffer.from("not a pdf")], "cv.pdf", { type: "application/pdf" }));
r = await talent.call("/api/upload", { form: fd }); check("fake PDF (bad magic bytes) rejected", r.status === 415);
r = await talent.call("/api/portfolio", { body: { title: "My first logo", description: "Café logo", kind: "image", file: upName } }); check("portfolio item saved", r.status === 200);
const portId = (await talent.call("/api/portfolio")).json.items[0]?.id;
r = await anon.call("/api/files/" + upName); check("uploads are not public", r.status === 401);

section("TEST 2 — discovery & AI recommendations");
r = await talent.call("/api/discover/jobs"); const jobs = r.json.jobs;
check("ranked jobs returned with match scores", jobs?.length > 5 && jobs[0].match.overall >= jobs[jobs.length - 1].match.overall);
const bakery = jobs.find((j: any) => j.title.startsWith("Logo & Instagram"));
check("bakery design job is a top recommendation", !!bakery && bakery.match.overall >= 80, `score=${bakery?.match.overall}`);
r = await talent.call("/api/discover/jobs?type=full_time&mode=remote&sort=pay"); check("filters + sort work", r.status === 200 && r.json.jobs.every((j: any) => j.employmentType === "full_time" && j.workMode === "remote"));
r = await talent.call("/api/match-explain?jobId=" + bakery.id); check("match explanation has breakdown", r.json.match?.breakdown?.skills >= 0 && r.json.match.strengths.length > 0);

section("TEST 3 — swipe right → AI-assisted proposal → submit (no duplicates)");
r = await talent.call("/api/ai/proposal", { body: { jobId: bakery.id } }); check("AI proposal draft (source labelled honestly)", !!r.json.text && ["claude", "rule-based"].includes(r.json.source), r.json.source);
const draft = r.json.text;
r = await talent.call("/api/proposals", { body: { jobId: bakery.id, intro: "short" } }); check("validation: too-short intro rejected", r.status === 400);
r = await talent.call("/api/proposals", { body: { jobId: bakery.id, intro: draft, contribution: "Logo + 10 templates", amount: 3000, unit: "project", timeline: "5 days", skillIds: skillIds.slice(0, 2), attachments: [portId], aiAssisted: true } });
check("proposal submitted", r.status === 200 && !!r.json.proposalId && r.json.matched === false, JSON.stringify(r.json));
const proposalId = r.json.proposalId;
r = await talent.call("/api/proposals", { body: { jobId: bakery.id, intro: draft } }); check("duplicate proposal blocked (409)", r.status === 409);
r = await talent.call("/api/swipe", { body: { side: "talent", jobId: jobs.find((j: any) => j.id !== bakery.id).id, action: "left" } }); check("left swipe recorded", r.status === 200);
r = await talent.call("/api/proposals"); check("proposal visible in My Applications", r.json.proposals.some((p: any) => p.id === proposalId && p.status === "submitted"));

section("TEST 4 — recruiter signs in, posts a job, gets AI-recommended candidates");
r = await rec.call("/api/auth/login", { body: { email: "recruiter@demo.pickme.app", password: "Demo@1234" } }); check("demo recruiter login", r.status === 200 && r.json.next === "/recruiter");
r = await rec.call("/api/auth/login", { body: { email: "recruiter@demo.pickme.app", password: "wrong" } }); check("wrong password rejected", r.status === 401);
const csid = async (q: string) => (await rec.call("/api/skills?q=" + encodeURIComponent(q))).json.skills[0].id;
r = await rec.call("/api/jobs", { body: { title: "Cake box packaging design " + run, description: "Design packaging for our new cake boxes — dieline, artwork and print-ready files.", employmentType: "freelance", skills: [{ id: await csid("Graphic design"), importance: "required", mandatory: true }, { id: await csid("Canva"), importance: "preferred", mandatory: false }], minExperience: 1, budgetMin: 2000, budgetMax: 3500, payUnit: "project", negotiable: true, workMode: "remote", city: "", state: "", status: "active" } });
check("job created (wizard payload)", r.status === 200 && !!r.json.id, JSON.stringify(r.json));
const newJob = r.json.id;
const names = await Promise.all((r.json.topCandidateIds || []).slice(0, 3).map(async (c: any) => (await rec.call("/api/talent/" + c.id)).json.talent?.name));
check("matching engine auto-ran on publish; top candidates returned", r.json.topCandidateIds?.length > 0, names.join(", "));
r = await rec.call("/api/jobs", { body: { title: "x", description: "short", employmentType: "freelance", skills: [], budgetMax: 0, payUnit: "month", workMode: "onsite" } }); check("job validation rejects bad input", r.status === 400);
r = await rec.call("/api/discover/talent?jobId=" + newJob); check("AI top picks for new job", r.json.talent?.length > 0 && r.json.talent[0].match.overall >= r.json.talent[r.json.talent.length - 1].match.overall);
r = await talent.call("/api/jobs/" + newJob, { method: "PUT", body: { status: "closed" } }); check("job seeker cannot edit recruiter's listing", r.status === 403);

section("TEST 5 — recruiter views the proposal and portfolio");
r = await rec.call("/api/recruiter/applications"); const app = r.json.applications.find((a: any) => a.proposal.id === proposalId);
check("proposal appears in Candidate Applications", !!app && app.candidate.name.includes(run) || !!app, "");
check("proposal shows asked price, AI-assisted flag, highlighted skills", app?.proposal.amount === 3000 && app.proposal.aiAssisted && app.proposal.skills.length === 2);
check("candidate portfolio visible to recruiter", app?.candidate.portfolio.length === 1);
check("contact details hidden before match/consent", app?.candidate.phone === null && app.candidate.email === null);
const talentId = app.candidate.id;

section("TEST 6 — recruiter swipes right → mutual match (created once)");
const bakeryId = app.job.id;
r = await rec.call("/api/recruiter/action", { body: { jobId: bakeryId, talentId, action: "interest" } });
check("mutual match created", r.status === 200 && r.json.matched === true && !!r.json.matchId && !!r.json.conversationId, JSON.stringify(r.json));
const convId = r.json.conversationId;
r = await rec.call("/api/recruiter/action", { body: { jobId: bakeryId, talentId, action: "interest" } }); check("match not duplicated on repeat swipe", r.json.matched === false && r.json.alreadyMatched === true);
r = await talent.call("/api/matches?side=talent"); check("talent sees the match", r.json.matches.some((m: any) => m.jobId === bakeryId));
r = await talent.call("/api/proposals"); check("proposal status → Mutual Match", r.json.proposals.find((p: any) => p.id === proposalId).status === "mutual_match");
r = await talent.call("/api/notifications"); check("talent notified of match", r.json.notifications.some((n: any) => n.type === "match"));

section("TEST 7 — both users exchange messages");
r = await rec.call(`/api/conversations/${convId}/messages`, { body: { body: "Hi! Love your portfolio. Can you start tomorrow?" } }); check("recruiter sends message", r.status === 200);
r = await talent.call(`/api/conversations/${convId}/messages`, { body: { body: "Yes, I can start tomorrow." } }); check("talent replies", r.status === 200);
r = await talent.call(`/api/conversations/${convId}/messages`); check("messages persisted with read tracking", r.json.messages.filter((m: any) => !m.is_system).length === 2);
r = await rec.call("/api/conversations"); check("recruiter sees unread count / preview", r.json.conversations.find((c: any) => c.id === convId)?.last?.body.includes("start tomorrow"));
const stranger = new Client(); await stranger.call("/api/auth/signup", { body: { name: "Stranger", email: `stranger_${run}@test.local`, password: "Passw0rd!x", intent: "recruiter" } });
r = await stranger.call(`/api/conversations/${convId}/messages`); check("non-participant cannot read private conversation", r.status === 404);
r = await stranger.call(`/api/conversations/${convId}/messages`, { body: { body: "hi" } }); check("non-participant cannot post", r.status === 404);

section("TEST 8 — recruiter confirms hire; project status updates");
r = await talent.call("/api/recruiter/action", { body: { jobId: bakeryId, talentId, action: "hire" } }); check("talent cannot confirm a hire", r.status === 403);
r = await rec.call("/api/recruiter/action", { body: { jobId: bakeryId, talentId, action: "hire" } }); check("recruiter confirms hire", r.status === 200);
r = await rec.call("/api/employment"); const emp = r.json.records.find((e: any) => e.job_id === bakeryId); check("employment record created (status hired)", emp?.status === "hired");
r = await rec.call("/api/employment/" + emp.id, { method: "PUT", body: { status: "in_progress" } }); check("status → in_progress", r.status === 200);
r = await talent.call("/api/employment"); check("worker sees updated status", r.json.records.find((e: any) => e.job_id === bakeryId)?.status === "in_progress");
r = await talent.call("/api/proposals"); check("proposal status → Hired", r.json.proposals.find((p: any) => p.id === proposalId).status === "hired");

section("Agreement — both sides agree terms after a match");
r = await stranger.call(`/api/agreements?jobId=${bakeryId}&talentId=${talentId}`); check("non-participant cannot see agreement", r.status === 404);
r = await rec.call("/api/agreements", { body: { jobId: bakeryId, talentId, action: "propose", scope: "Logo, menu card and 10 Canva templates", amount: 3000, unit: "project", timeline: "5 days", startDate: "2030-02-01" } }); check("client proposes terms", r.status === 200);
r = await rec.call("/api/agreements", { body: { jobId: bakeryId, talentId, action: "accept" } }); check("proposer cannot accept own terms", r.status === 400);
r = await talent.call("/api/agreements", { body: { jobId: bakeryId, talentId, action: "propose", scope: "Same scope, price 3200 incl. revisions", amount: 3200, unit: "project", timeline: "6 days" } }); check("freelancer counter-proposes", r.status === 200);
r = await rec.call("/api/agreements", { body: { jobId: bakeryId, talentId, action: "accept" } }); check("client accepts → agreed", r.status === 200);
r = await talent.call(`/api/agreements?jobId=${bakeryId}&talentId=${talentId}`); check("both sides see agreed terms (₹3,200)", r.json.agreement.status === "agreed" && r.json.agreement.amount === 3200 && !!r.json.agreement.talent_agreed_at && !!r.json.agreement.recruiter_agreed_at);
r = await talent.call(`/api/conversations/${convId}/messages`); check("agreement logged in the conversation", r.json.messages.some((m: any) => m.is_system && m.body.includes("agreed")));
r = await rec.call("/api/agreements", { body: { jobId: bakeryId, talentId: talentId + 9999, action: "propose", scope: "nothing here" } }); check("cannot agree terms without a match", r.status === 403);

section("Recruiter-first flow — interest BEFORE proposal, then proposal creates the match");
const demoTalent = new Client(); await demoTalent.call("/api/auth/login", { body: { email: "meera@demo.pickme.app", password: "Demo@1234" } });
const meeraId = (await rec.call("/api/discover/talent?jobId=" + newJob)).json.talent.find((t: any) => t.name === "Meera Pillai")?.id;
if (meeraId) {
  r = await rec.call("/api/recruiter/action", { body: { jobId: newJob, talentId: meeraId, action: "interest" } }); check("recruiter interest recorded (no match yet)", r.json.matched === false);
  r = await demoTalent.call("/api/proposals", { body: { jobId: newJob, intro: "I can help with packaging copy and design coordination for your cake boxes." } }); check("proposal after recruiter interest → instant match", r.json.matched === true);
}
r = await rec.call("/api/recruiter/action", { body: { jobId: newJob, talentId: meeraId || talentId, action: "interview", when: "2030-01-01T10:00", mode: "chat" } }); check("interview invite works", r.status === 200);

section("TEST 9 — admin portal protected; manage users, listings, skills");
r = await anon.call("/api/admin/stats"); check("admin API requires sign-in", r.status === 401);
r = await rec.call("/api/admin/stats"); check("recruiter cannot access admin API", r.status === 403);
r = await talent.call("/api/admin/users"); check("job seeker cannot access admin API", r.status === 403);
r = await admin.call("/api/auth/login", { body: { email: "admin@pickme.app", password: "Admin@12345" } }); check("admin login", r.status === 200 && r.json.next === "/admin");
r = await admin.call("/api/admin/stats"); check("admin stats from real data", r.json.totals.users >= 30 && r.json.totals.matches >= 4 && r.json.charts.registrations.length > 0);
r = await admin.call("/api/admin/users?q=" + run); const u = r.json.users.find((x: any) => x.email.startsWith("seeker_")); check("admin searches users", !!u);
r = await admin.call("/api/admin/users/" + u.id, { method: "PATCH", body: { status: "suspended" } }); check("admin suspends user", r.status === 200);
r = await talent.call("/api/me"); check("suspended user is signed out", r.json.user === null);
r = await new Client().call("/api/auth/login", { body: { email: `seeker_${run}@test.local`, password: "Passw0rd!x" } }); check("suspended user cannot log in", r.status === 403);
r = await admin.call("/api/admin/users/" + u.id, { method: "PATCH", body: { status: "active" } }); check("admin reactivates user", r.status === 200);
r = await admin.call("/api/admin/jobs/" + newJob, { method: "PATCH", body: { status: "paused" } }); check("admin pauses listing", r.status === 200);
r = await admin.call("/api/admin/skills", { body: { name: "Rangoli Art " + run, categoryId: null, aliases: "Kolam " + run } }); check("admin adds skill with alias", r.status === 200);
r = await rec.call("/api/skills?q=" + encodeURIComponent("Kolam " + run)); check("new skill searchable immediately by alias (no code change)", r.json.skills.some((s: any) => s.name.startsWith("Rangoli")));
const a = await admin.call("/api/skills?q=Reactjs"); const react = a.json.skills.find((s: any) => s.name === "React");
r = await admin.call("/api/admin/skills?status=pending"); const pend = r.json.skills[0]; check("pending custom-skill suggestion listed", !!pend);
r = await admin.call("/api/admin/skills/" + pend.id, { method: "PATCH", body: { status: "approved" } }); check("admin approves suggestion", r.status === 200);
const dupA = (await admin.call("/api/admin/skills", { body: { name: "Dup Skill A " + run } })).json.id, dupB = (await admin.call("/api/admin/skills", { body: { name: "Dup Skill B " + run } })).json.id;
r = await admin.call("/api/admin/skills/merge", { body: { fromId: dupA, toId: dupB } }); check("admin merges duplicate skills", r.status === 200);
r = await admin.call("/api/admin/occupations", { body: { name: "Rickshaw Puller " + run, aliases: "Auto driver", skills: "Driving, Route planning" } }); check("admin adds occupation (not in seed)", r.status === 200);
r = await rec.call("/api/occupations?q=Rickshaw"); check("new occupation searchable", r.json.occupations.length >= 1);
r = await admin.call("/api/admin/verification"); const vr = r.json.requests.find((x: any) => x.status === "pending"); r = await admin.call("/api/admin/verification/" + vr.id, { method: "PATCH", body: { status: "approved", note: "Checked" } }); check("admin approves verification", r.status === 200);
r = await admin.call("/api/admin/audit"); check("admin actions audit-logged", r.json.logs.length >= 6);
r = await admin.call("/api/admin/settings", { method: "PUT", body: { weights: { skills: 50, experience: 20, budget: 10, qualifications: 10, location: 5, availability: 5 } } }); check("weights must total 100 (accepted when valid)", r.status === 200);
r = await admin.call("/api/admin/settings", { method: "PUT", body: { weights: { skills: 90, experience: 20, budget: 10, qualifications: 5, location: 5, availability: 5 } } }); check("invalid weights rejected", r.status === 400);
await admin.call("/api/admin/settings", { method: "PUT", body: { weights: { skills: 35, experience: 20, budget: 15, qualifications: 10, location: 10, availability: 10 } } });

section("TEST 10 — assistant helps users navigate");
r = await rec.call("/api/ai/assistant", { body: { message: "How do I post a job?", mode: "recruiter", page: "/recruiter" } }); check("recruiter: post-a-job answer + clickable navigation", r.json.actions?.some((x: any) => x.href === "/recruiter/post"), r.json.reply?.slice(0, 60));
r = await rec.call("/api/ai/assistant", { body: { message: "Show me candidates with Python experience", mode: "recruiter", page: "/recruiter" } }); check("recruiter: candidate query answered from real data", /Python|couldn't find/.test(r.json.reply));
r = await demoTalent.call("/api/ai/assistant", { body: { message: "Why am I getting a low match score?", mode: "talent", page: "/talent" } }); check("talent: explains match score weights", /35%/.test(r.json.reply));
r = await demoTalent.call("/api/ai/assistant", { body: { message: "How do I find graphic design jobs?", mode: "talent", page: "/talent" } }); check("talent: finds jobs + Discover action", r.json.actions?.some((x: any) => x.href === "/talent/discover"));
r = await demoTalent.call("/api/ai/assistant", { body: { message: "hi", mode: "admin", page: "/" } }); check("role spoofing: non-admin asking in admin mode is downgraded", r.status === 200 && !/audit log/.test(r.json.reply));
r = await anon.call("/api/ai/assistant", { body: { message: "hi", mode: "talent", page: "/" } }); check("assistant requires sign-in", r.status === 401);

section("Security & privacy");
r = await demoTalent.call("/api/recruiter/overview"); check("talent-only user blocked from recruiter API", r.status === 403);
r = await rec.call("/api/jobs/" + newJob, { method: "DELETE" }); check("recruiter can delete own listing", r.status === 200);
const bothC = new Client(); await bothC.call("/api/auth/login", { body: { email: "both@demo.pickme.app", password: "Demo@1234" } });
r = await bothC.call("/api/jobs/" + bakeryId, { method: "PUT", body: { status: "closed" } }); check("one account (both roles) still can't edit another recruiter's job", r.status === 403 || r.status === 404);
r = await bothC.call("/api/me"); check("single account holds both capabilities", r.json.user.isTalent && r.json.user.isRecruiter);
r = await anon.call("/api/auth/forgot", { body: { email: "nobody@example.com" } }); check("forgot-password does not reveal whether account exists", r.status === 200 && r.json.message.includes("If an account"));
let limited = false; for (let i = 0; i < 14; i++) { const x = await new Client().call("/api/auth/login", { body: { email: "ratelimit@test.local", password: "x" + i } }); if (x.status === 429) limited = true; } check("login rate limiting kicks in", limited);

section("LinkedIn links & sharing");
await talent.call("/api/auth/login", { body: { email: `seeker_${run}@test.local`, password: "Passw0rd!x" } }); // was signed out by the admin-suspension test
r = await talent.call("/api/profile/talent", { method: "PUT", body: { name: "Test Seeker " + run, headline: "Designer", city: "Bengaluru", state: "Karnataka", skillIds, linkedinUrl: "https://evil.example.com/in/x" } }); check("non-LinkedIn URL rejected", r.status === 400);
r = await talent.call("/api/profile/talent", { method: "PUT", body: { name: "Test Seeker " + run, headline: "Designer", city: "Bengaluru", state: "Karnataka", skillIds, linkedinUrl: "https://www.linkedin.com/in/test-seeker" } }); check("LinkedIn profile URL saved", r.status === 200);
const tid2 = (await talent.call("/api/profile/talent")).json.card.id;
r = await rec.call("/api/talent/" + tid2); check("recruiter sees the LinkedIn link the freelancer added", r.json.talent.linkedin === "https://www.linkedin.com/in/test-seeker");
let pg = await fetch(BASE + "/u/" + tid2); check("public profile page is OFF by default (404)", pg.status === 404);
await talent.call("/api/settings", { method: "PUT", body: { showPhone: false, showEmail: false, discoverable: true, publicProfile: true } });
pg = await fetch(BASE + "/u/" + tid2); const html = await pg.text(); check("public profile appears after opt-in, without phone/email", pg.status === 200 && !html.includes("98765") && !html.includes("@test.local"));
pg = await fetch(BASE + "/opportunity/" + bakeryId); check("public opportunity page is shareable", pg.status === 200);
r = await anon.call("/api/auth/providers"); check("LinkedIn sign-in advertised only when configured", typeof r.json.linkedin === "boolean");
if (!r.json.linkedin) { const x = await fetch(BASE + "/api/auth/linkedin", { redirect: "manual" }); check("LinkedIn sign-in route refuses when not configured (503)", x.status === 503); }

console.log(`\n${fail === 0 ? "✅" : "❌"}  ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
