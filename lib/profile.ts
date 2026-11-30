import { q } from "./db.ts";
export async function talentCompletion(userId: number) {
  const u = await q.get("SELECT * FROM users WHERE id=?", userId); const p = await q.get("SELECT * FROM job_seeker_profiles WHERE user_id=?", userId);
  if (!u || !p) return { pct: 0, missing: ["Create your profile"] };
  const count = async (t: string) => (await q.get<{ c: number }>(`SELECT COUNT(*) c FROM ${t} WHERE user_id=?`, userId))!.c;
  const checks: [string, boolean, number][] = [
    ["Add a headline", !!p.headline, 8], ["Write an About section", !!p.about && p.about.length > 30, 10], ["Add your city", !!p.city, 6],
    ["Add at least 3 skills", await count("user_skills") >= 3, 16], ["Add work experience", await count("experience") > 0 || p.years_experience > 0, 10],
    ["Add education or practical qualification", await count("education") > 0, 8], ["Add certifications (optional but helpful)", await count("certifications") > 0, 6],
    ["Set expected pay", !!p.expected_amount, 8], ["Add languages", !!p.languages, 4], ["Upload a profile photo", !!u.avatar_url, 6],
    ["Add portfolio work", (await q.get<{ c: number }>("SELECT COUNT(*) c FROM portfolio_items i JOIN portfolios pf ON pf.id=i.portfolio_id WHERE pf.user_id=?", userId))!.c > 0, 10],
    ["Upload a CV/resume (PDF)", !!p.resume_file, 4], ["Add a phone number", !!u.phone, 4],
  ];
  const pct = checks.reduce((s, [, ok, w]) => s + (ok ? w : 0), 0);
  return { pct, missing: checks.filter(([, ok]) => !ok).map(([m]) => m) };
}
export async function recruiterCompletion(userId: number) {
  const r = await q.get("SELECT * FROM recruiter_profiles WHERE user_id=?", userId); const c = r?.company_id ? await q.get("SELECT * FROM companies WHERE id=?", r.company_id) : null;
  if (!c) return { pct: 0, missing: ["Create your company profile"] };
  const checks: [string, boolean][] = [["Add a description", !!c.description], ["Add industry", !!c.industry], ["Add location", !!c.location], ["Add a logo", !!c.logo_url], ["Add a website", !!c.website], ["Add contact details", !!c.contact_email || !!c.contact_phone]];
  return { pct: Math.round((checks.filter(([, o]) => o).length / checks.length) * 100), missing: checks.filter(([, o]) => !o).map(([m]) => m) };
}
