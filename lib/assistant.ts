// Pick Me Assistant: role-aware, page-aware. Uses Claude when configured, otherwise a rule-based assistant with built-in platform knowledge.
// Only the signed-in user's own data (and data any recruiter may already browse) is used. Never other users' private details.
import { q } from "./db.ts";
import { callClaude, type AiSource } from "./ai.ts";
import { talentCompletion } from "./profile.ts";
import { rankJobsForTalent, rankTalentForJob, scoreFor } from "./match-data.ts";
import type { SessionUser } from "./auth.ts";

export type AssistantAction = { label: string; href: string };
export type AssistantReply = { reply: string; actions: AssistantAction[]; source: AiSource };

const has = (s: string, ...k: (string | RegExp)[]) => k.some((x) => (typeof x === "string" ? s.includes(x) : x.test(s)));

export function suggestedPrompts(mode: string) {
  if (mode === "recruiter") return ["How do I post a job?", "Show me candidates with Python experience", "How do I shortlist someone?", "Explain match scores", "How do I confirm a hire?"];
  if (mode === "admin") return ["How do I approve a skill suggestion?", "How do I review verification requests?", "What do the platform metrics mean?"];
  return ["How do I find graphic design jobs?", "Why am I getting a low match score?", "Help me write a proposal", "How can I improve my profile?", "How do swipes work?"];
}

async function knowledge(user: SessionUser, mode: string, msg: string): Promise<{ reply: string; actions: AssistantAction[] }> {
  const m = msg.toLowerCase();
  const A = (label: string, href: string) => ({ label, href });
  const first = user.name.split(" ")[0];

  if (has(m, /^(hi|hello|hey|namaste)\b/)) return { reply: `Hi ${first}! I'm the Pick Me Assistant. I can ${mode === "recruiter" ? "help you post jobs, find candidates and manage your pipeline" : "help you complete your profile, find opportunities and write proposals"}. What would you like to do?`, actions: [] };

  // ---------- recruiter ----------
  if (mode === "recruiter") {
    if (has(m, "post a job", "create a job", "new job", "job listing", "post a opening", "post an opening", "write a job description", "job description")) {
      return { reply: "Posting is a 5-step wizard: 1) opportunity details, 2) required & preferred skills (mark any as mandatory only if truly essential), 3) compensation, 4) location & availability, 5) review & publish. As soon as you publish, PICK ME runs the matching engine and shows your top candidates with reasons.\n\nTip: for trades and daily-wage work you don't need a degree requirement — just list the skills and experience.", actions: [A("Open job wizard", "/recruiter/post")] };
    }
    if (has(m, /candidates? with ([a-z+#.\- ]+)/, "find candidates", "show me candidates", "find talent", "find a ")) {
      const mt = m.match(/(?:with|who know|knowing|skilled in)\s+([a-z0-9+#.\- ]+?)(?: experience| skills?)?\s*[?.!]*$/);
      const term = mt?.[1]?.trim();
      if (term) {
        const rows = await q.all(`SELECT u.id,u.name,p.headline,p.years_experience y,p.city FROM users u JOIN job_seeker_profiles p ON p.user_id=u.id JOIN user_skills us ON us.user_id=u.id JOIN skills s ON s.id=us.skill_id
          WHERE u.status='active' AND u.privacy_discoverable=1 AND (s.name LIKE ? OR EXISTS (SELECT 1 FROM skill_aliases a WHERE a.skill_id=s.id AND a.alias LIKE ?)) GROUP BY u.id, u.name, p.headline, p.years_experience, p.city ORDER BY p.years_experience DESC LIMIT 4`, `%${term}%`, `%${term}%`);
        if (rows.length) return { reply: `I found ${rows.length} discoverable candidate${rows.length > 1 ? "s" : ""} listing “${term}”:\n` + rows.map((r) => `• ${r.name} — ${r.headline} (${r.y} yrs, ${r.city})`).join("\n") + "\n\nOpen Discover Talent, pick one of your openings and swipe to see full match breakdowns. Note that skills are self-reported and not independently verified.", actions: [A("Discover talent", "/recruiter/discover")] };
        return { reply: `I couldn't find discoverable candidates listing “${term}”. Try a related skill or broaden the location. You can also post a job — candidates who match will be notified.`, actions: [A("Discover talent", "/recruiter/discover"), A("Post a job", "/recruiter/post")] };
      }
      return { reply: "Open Discover Talent, choose which opening you're hiring for, and PICK ME ranks candidates by match score. Swipe right (or press →) to review a candidate, or ← to pass. Filters let you narrow by skills, city, experience and availability.", actions: [A("Discover talent", "/recruiter/discover")] };
    }
    if (has(m, "shortlist")) return { reply: "To shortlist: open Candidate Applications (or swipe right on a candidate), then choose “Shortlist” in the review dialog. Shortlisted candidates move to the Shortlisted stage of your pipeline and the candidate is notified. You can remove a shortlist any time.", actions: [A("Candidate applications", "/recruiter/applications")] };
    if (has(m, "hire", "confirm a hire")) return { reply: "A mutual match isn't a hire. Once you've talked with the candidate in Messages, open the match and press “Confirm Hire”. That creates an employment record you can move through Offer made → Hired → In progress → Completed.", actions: [A("Your matches", "/recruiter/matches")] };
    if (has(m, "compare")) return { reply: "In Candidate Applications, select an opening and use the comparison view: it lines up each applicant's match score, skills matched, proposed price and availability side by side so you can compare quickly.", actions: [A("Candidate applications", "/recruiter/applications")] };
    if (has(m, "interview")) return { reply: "In the candidate review dialog, choose “Invite for interview”, pick a date/time and mode. The candidate is notified and a conversation is opened for you both.", actions: [A("Candidate applications", "/recruiter/applications")] };
  }
  // ---------- talent ----------
  if (mode === "talent") {
    if (has(m, "graphic", "design job", "find job", "find work", "find a job", "opportunit", "jobs for", "looking for work")) {
      const rows = (await rankJobsForTalent(user.id, await q.all("SELECT * FROM job_listings WHERE status='active' AND recruiter_id<>? LIMIT 100", user.id))).slice(0, 3);
      const list = rows.length ? "\n\nTop picks for you right now:\n" + rows.map((r) => `• ${r.job.title} — ${r.match.overall}% match`).join("\n") : "";
      return { reply: "Open Discover: your best-matched opportunities appear first. Swipe right (or press →) to apply — you'll write a short proposal — or swipe left to pass. You can filter by category, skills, location, work mode and pay." + list, actions: [A("Discover opportunities", "/talent/discover")] };
    }
    if (has(m, "low match", "match score", "why am i", "why is my score", "understand match")) {
      const rows = await rankJobsForTalent(user.id, await q.all("SELECT * FROM job_listings WHERE status='active' AND recruiter_id<>? LIMIT 100", user.id));
      const worst = rows.filter((r) => r.match.overall < 60)[0];
      let extra = "";
      if (worst) extra = `\n\nFor example, “${worst.job.title}” scores ${worst.match.overall}%. ${worst.match.gaps.slice(0, 2).join(" ")} Adding the missing skills to your profile (only if you truly have them) is the fastest way to raise it.`;
      return { reply: "Your match score is a weighted blend: Skills 35%, Experience 20%, Budget 15%, Qualifications 10%, Location & work-mode 10%, Availability 10%. Related skills (like Canva ↔ Graphic design) count partially. Tap any match score to see the exact breakdown and what's missing." + extra, actions: [A("Update my skills", "/talent/profile")] };
    }
    if (has(m, "proposal", "apply", "cover")) return { reply: "When you swipe right on an opportunity, a proposal dialog opens. It pre-selects your relevant skills — pick which to highlight, add a short intro and what you can contribute, set your price and timeline, and optionally attach portfolio items. Press “Write with AI” for a draft built from your real profile (you can edit it before sending). You can only submit one proposal per listing, and you can edit or withdraw it until it's accepted.", actions: [A("Discover opportunities", "/talent/discover"), A("My applications", "/talent/applications")] };
    if (has(m, "improve", "profile", "complete", "add skill", "portfolio")) {
      const c = await talentCompletion(user.id);
      return { reply: `Your profile is ${c.pct}% complete.` + (c.missing.length ? " Next best steps:\n" + c.missing.slice(0, 4).map((x) => "• " + x).join("\n") : " Nice work!") + "\n\nNo degree? That's fine — describe your practical experience and add photos or samples of your work.", actions: [A("Edit profile", "/talent/profile"), A("My portfolio", "/talent/portfolio")] };
    }
    if (has(m, "swipe")) return { reply: "Swipe right (or →) = interested, swipe left (or ←) = pass. On PICK ME a right swipe opens a proposal so the recruiter hears from you. When the recruiter also swipes right on you for that job, it's a mutual match and messaging unlocks. A match is not a hire — the recruiter confirms hires separately.", actions: [A("Start swiping", "/talent/discover")] };
  }
  // ---------- admin ----------
  if (mode === "admin") {
    if (has(m, "skill")) return { reply: "Go to Skill Database: add skills/categories, edit aliases, merge duplicates, deactivate obsolete skills, and approve or reject user-suggested skills under “Pending suggestions”.", actions: [A("Skill database", "/admin/skills")] };
    if (has(m, "verif")) return { reply: "Verification Requests lists submitted credentials. Review the details, then Approve or Reject with a note. Nothing is shown as verified until you approve it. Every action is written to the audit log.", actions: [A("Verification requests", "/admin/verification")] };
  }
  // ---------- shared ----------
  if (has(m, "message", "chat", "conversation")) return { reply: "Messaging opens when there's a mutual match, or when a recruiter sends an interview invite or information request. Find all conversations in Messages — each one shows the related job for context.", actions: [{ label: "Open messages", href: `/${mode}/messages` }] };
  if (has(m, "verified", "verification", "licen")) return { reply: "PICK ME does not independently verify every skill, qualification or employment claim. For regulated roles (nursing, childcare, medical, legal) you can submit credentials in Settings → Verification; an admin reviews them manually and only approved items show a “Verified” badge.", actions: [{ label: "Settings", href: `/${mode === "admin" ? "admin" : mode}/settings` }] };
  if (has(m, "dark mode", "theme")) return { reply: "Use the sun/moon button in the top bar to switch light and dark mode. Your choice is remembered.", actions: [] };
  if (has(m, "privacy", "phone", "contact", "block", "report")) return { reply: "Your phone and email stay private unless you opt in under Settings → Privacy, and even then they're shared only with matched recruiters. You can report or block a user from any profile or conversation.", actions: [{ label: "Privacy settings", href: `/${mode}/settings` }] };

  return {
    reply: mode === "recruiter"
      ? "I can help with posting jobs, finding and comparing candidates, shortlisting, interviews and confirming hires. Try asking: “How do I post a job?” or “Show me candidates with Python experience”."
      : mode === "admin" ? "I can explain admin tools: users, listings, skills, verification, reports and analytics." : "I can help with your profile, finding opportunities, understanding match scores and writing proposals. Try: “Help me write a proposal” or “Why am I getting a low match score?”.",
    actions: mode === "recruiter" ? [A("Post a job", "/recruiter/post"), A("Discover talent", "/recruiter/discover")] : mode === "talent" ? [A("Discover", "/talent/discover"), A("My profile", "/talent/profile")] : [],
  };
}

export async function assistantReply(user: SessionUser, mode: string, page: string, message: string, history: { role: "user" | "assistant"; content: string }[]): Promise<AssistantReply> {
  const base = await knowledge(user, mode, message);
  const sys = `You are "Pick Me Assistant" inside PICK ME, an Indian talent-and-jobs marketplace with swipe-based matching. The user is a ${mode}. They are on page ${page}. Be concise (max 120 words), friendly and accurate. Platform facts: match score weights Skills35/Experience20/Budget15/Qualifications10/Location10/Availability10; right-swipe by talent opens a proposal; mutual match needs proposal + recruiter interest; a match is not a hire; platform doesn't independently verify claims; messaging only after match or interview invite. Never reveal other users' private data. If unsure, say so. Baseline guidance to stay consistent with:\n${base.reply}`;
  const ai = await callClaude(sys, [...history.slice(-8), { role: "user", content: message }], 450);
  return { reply: ai || base.reply, actions: base.actions, source: ai ? "claude" : "rule-based" };
}
void rankTalentForJob; void scoreFor;
