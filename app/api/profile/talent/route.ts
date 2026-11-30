import { z } from "zod";
import { filterAsync } from "@/lib/async";
import { q } from "@/lib/db";
import { route, body, HttpError } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { normalisePhone } from "@/lib/format";
import { talentCard } from "@/lib/services";
import { talentCompletion } from "@/lib/profile";
import { LINKEDIN_RE } from "@/lib/linkedin";

const schema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().optional().or(z.literal("")),
  headline: z.string().trim().min(3, "Add a short headline").max(120),
  about: z.string().trim().max(1200).optional().or(z.literal("")),
  city: z.string().trim().min(2, "Enter your city").max(60), state: z.string().trim().min(2, "Enter your state").max(60), country: z.string().trim().max(60).default("India"),
  preferredLocations: z.string().max(200).optional().or(z.literal("")),
  yearsExperience: z.coerce.number().min(0).max(60).default(0),
  languages: z.string().max(200).optional().or(z.literal("")),
  employmentTypes: z.array(z.string()).default([]),
  expectedAmount: z.coerce.number().min(0).max(100000000).nullable().optional(), expectedUnit: z.enum(["hour", "day", "month", "project"]).default("month"),
  availability: z.enum(["immediate", "within_2_weeks", "within_1_month", "flexible"]).default("flexible"),
  workMode: z.enum(["remote", "onsite", "hybrid", "any"]).default("any"),
  occupationId: z.number().nullable().optional(),
  skillIds: z.array(z.number()).max(60).default([]),
  experience: z.array(z.object({ title: z.string().trim().min(2), employer: z.string().optional(), startYear: z.coerce.number().nullable().optional(), endYear: z.coerce.number().nullable().optional(), description: z.string().optional() })).max(15).default([]),
  education: z.array(z.object({ qualification: z.string().trim().min(2), institution: z.string().optional(), field: z.string().optional(), year: z.coerce.number().nullable().optional() })).max(10).default([]),
  certifications: z.array(z.object({ name: z.string().trim().min(2), issuer: z.string().optional(), year: z.coerce.number().nullable().optional(), licenseNo: z.string().optional() })).max(15).default([]),
  linkedinUrl: z.string().trim().regex(LINKEDIN_RE, "Use your LinkedIn profile link, e.g. https://www.linkedin.com/in/your-name").optional().or(z.literal("")),
  onboarding: z.boolean().optional(),
});

export const GET = route(async () => {
  const u = await requireUser();
  const [p, card, linkedin, skills, experience, education, certifications, completion] = await Promise.all([
    q.get("SELECT * FROM job_seeker_profiles WHERE user_id=?", u.id),
    talentCard(u.id, null),
    q.get("SELECT linkedin_url l FROM users WHERE id=?", u.id),
    q.all("SELECT s.id,s.name FROM user_skills us JOIN skills s ON s.id=us.skill_id WHERE us.user_id=?", u.id),
    q.all("SELECT * FROM experience WHERE user_id=? ORDER BY start_year DESC", u.id), q.all("SELECT * FROM education WHERE user_id=?", u.id),
    q.all("SELECT * FROM certifications WHERE user_id=?", u.id), talentCompletion(u.id),
  ]);
  const occupation = p?.occupation_id ? await q.get("SELECT id,name FROM occupations WHERE id=?", p.occupation_id) : null;
  return {
    profile: p ? { ...p, name: u.name, phone: u.phone, email: u.email, avatar: u.avatar_url, linkedin_url: linkedin?.l ?? "" } : null, card: p ? card : null,
    skills, experience, education, certifications, completion, occupation,
  };
});
export const PUT = route(async (req) => {
  const u = await requireUser();
  if (!u.isTalent) await q.run("INSERT OR IGNORE INTO user_roles(user_id,role) VALUES (?, 'talent')", u.id);
  const d = schema.parse(await body(req));
  let phone: string | null = u.phone;
  if (d.phone) { phone = normalisePhone(d.phone); if (!phone) throw new HttpError(400, "Enter a valid 10-digit Indian mobile number (e.g. +91 98765 43210)."); } else phone = null;
  const ids = await filterAsync(d.skillIds, (id) => q.get("SELECT 1 FROM skills WHERE id=?", id));
  await q.tx(async () => {
    await q.run("UPDATE users SET name=?, phone=?, linkedin_url=?, onboarded_talent=1 WHERE id=?", d.name, phone, d.linkedinUrl || null, u.id);
    const ex = await q.get("SELECT 1 FROM job_seeker_profiles WHERE user_id=?", u.id);
    const vals = [d.headline, d.about || null, d.city, d.state, d.country, d.preferredLocations || d.city, d.yearsExperience, d.languages || null, d.employmentTypes.join(","), d.expectedAmount ?? null, d.expectedUnit, d.availability, d.workMode, d.occupationId ?? null];
    if (ex) await q.run("UPDATE job_seeker_profiles SET headline=?,about=?,city=?,state=?,country=?,preferred_locations=?,years_experience=?,languages=?,employment_types=?,expected_amount=?,expected_unit=?,availability=?,work_mode=?,occupation_id=?,updated_at=datetime('now') WHERE user_id=?", ...vals, u.id);
    else await q.run("INSERT INTO job_seeker_profiles(headline,about,city,state,country,preferred_locations,years_experience,languages,employment_types,expected_amount,expected_unit,availability,work_mode,occupation_id,user_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)", ...vals, u.id);
    await q.run("DELETE FROM user_skills WHERE user_id=?", u.id); for (const id of ids) await q.run("INSERT OR IGNORE INTO user_skills VALUES (?,?)", u.id, id);
    await q.run("DELETE FROM experience WHERE user_id=?", u.id); for (const e of d.experience) await q.run("INSERT INTO experience(user_id,title,employer,start_year,end_year,description) VALUES (?,?,?,?,?,?)", u.id, e.title, e.employer ?? null, e.startYear ?? null, e.endYear ?? null, e.description ?? null);
    await q.run("DELETE FROM education WHERE user_id=?", u.id); for (const e of d.education) await q.run("INSERT INTO education(user_id,qualification,institution,field,year) VALUES (?,?,?,?,?)", u.id, e.qualification, e.institution ?? null, e.field ?? null, e.year ?? null);
    await q.run("DELETE FROM certifications WHERE user_id=?", u.id); for (const e of d.certifications) await q.run("INSERT INTO certifications(user_id,name,issuer,year,license_no) VALUES (?,?,?,?,?)", u.id, e.name, e.issuer ?? null, e.year ?? null, e.licenseNo ?? null);
    if (!await q.get("SELECT 1 FROM portfolios WHERE user_id=?", u.id)) await q.run("INSERT INTO portfolios(user_id) VALUES (?)", u.id);
  });
  return { ok: true, completion: await talentCompletion(u.id) };
});
