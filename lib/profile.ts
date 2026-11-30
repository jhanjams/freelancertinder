import { q } from "./db.ts";
export async function talentCompletion(userId: number) {
  const [u, p, n] = await Promise.all([
    q.get("SELECT * FROM users WHERE id=?", userId), q.get("SELECT * FROM job_seeker_profiles WHERE user_id=?", userId),
    q.get<any>(`SELECT (SELECT COUNT(*) FROM user_skills WHERE user_id=?) skills, (SELECT COUNT(*) FROM experience WHERE user_id=?) exp, (SELECT COUNT(*) FROM education WHERE user_id=?) edu,
      (SELECT COUNT(*) FROM certifications WHERE user_id=?) certs, (SELECT COUNT(*) FROM portfolio_items i JOIN portfolios pf ON pf.id=i.portfolio_id WHERE pf.user_id=?) port`, userId, userId, userId, userId, userId),
  ]);
  if (!u || !p) return { pct: 0, missing: ["Create your profile"] };
  const checks: [string, boolean, number][] = [
    ["Add a headline", !!p.headline, 8], ["Write an About section", !!p.about && p.about.length > 30, 10], ["Add your city", !!p.city, 6],
    ["Add at least 3 skills", n.skills >= 3, 16], ["Add work experience", n.exp > 0 || p.years_experience > 0, 10],
    ["Add education or practical qualification", n.edu > 0, 8], ["Add certifications (optional but helpful)", n.certs > 0, 6],
    ["Set expected pay", !!p.expected_amount, 8], ["Add languages", !!p.languages, 4], ["Upload a profile photo", !!u.avatar_url, 6],
    ["Add portfolio work", n.port > 0, 10],
    ["Upload a CV/resume (PDF)", !!p.resume_file, 4], ["Add a phone number", !!u.phone, 4],
  ];
  const pct = checks.reduce((s, [, ok, w]) => s + (ok ? w : 0), 0);
  return { pct, missing: checks.filter(([, ok]) => !ok).map(([m]) => m) };
}
export async function recruiterCompletion(userId: number) {
  const c = await q.get("SELECT c.* FROM recruiter_profiles r JOIN companies c ON c.id=r.company_id WHERE r.user_id=?", userId);
  if (!c) return { pct: 0, missing: ["Create your company profile"] };
  const checks: [string, boolean][] = [["Add a description", !!c.description], ["Add industry", !!c.industry], ["Add location", !!c.location], ["Add a logo", !!c.logo_url], ["Add a website", !!c.website], ["Add contact details", !!c.contact_email || !!c.contact_phone]];
  return { pct: Math.round((checks.filter(([, o]) => o).length / checks.length) * 100), missing: checks.filter(([, o]) => !o).map(([m]) => m) };
}
