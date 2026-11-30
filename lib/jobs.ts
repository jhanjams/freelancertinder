import { z } from "zod";
import { q } from "./db.ts";
import { HttpError } from "./http.ts";

export const jobSchema = z.object({
  title: z.string().trim().min(3, "Give the opportunity a clear title").max(120),
  description: z.string().trim().min(20, "Describe the opportunity (at least 20 characters)").max(5000),
  employmentType: z.enum(["freelance", "full_time", "part_time", "temporary", "contract", "hourly", "daily_wage"]),
  industry: z.string().max(80).optional().or(z.literal("")),
  categoryId: z.number().nullable().optional(), occupationId: z.number().nullable().optional(), occupationText: z.string().trim().max(100).optional().or(z.literal("")),
  skills: z.array(z.object({ id: z.number(), importance: z.enum(["required", "preferred"]), mandatory: z.boolean().default(false) })).min(1, "Add at least one skill"),
  minExperience: z.coerce.number().min(0).max(50).default(0), educationReq: z.string().max(200).optional().or(z.literal("")), certificationsReq: z.string().max(200).optional().or(z.literal("")),
  languages: z.string().max(200).optional().or(z.literal("")), responsibilities: z.string().max(2000).optional().or(z.literal("")), deliverables: z.string().max(2000).optional().or(z.literal("")),
  budgetMin: z.coerce.number().min(0).nullable().optional(), budgetMax: z.coerce.number().min(1, "Enter a maximum budget/salary").nullable(),
  payUnit: z.enum(["hour", "day", "month", "project"]), negotiable: z.boolean().default(false),
  workMode: z.enum(["remote", "onsite", "hybrid"]), city: z.string().trim().max(60).optional().or(z.literal("")), state: z.string().trim().max(60).optional().or(z.literal("")),
  joiningDate: z.string().optional().or(z.literal("")), deadline: z.string().optional().or(z.literal("")), workingHours: z.string().max(100).optional().or(z.literal("")), urgent: z.boolean().default(false),
  status: z.enum(["draft", "active", "paused", "closed"]).default("active"),
}).refine((d) => d.workMode === "remote" || !!d.city, { message: "City is required for on-site and hybrid work", path: ["city"] })
  .refine((d) => !d.budgetMin || !d.budgetMax || d.budgetMin <= d.budgetMax, { message: "Minimum can't exceed maximum", path: ["budgetMin"] });
export type JobInput = z.infer<typeof jobSchema>;

export async function saveJob(recruiterId: number, d: JobInput, id?: number) {
  const rp = await q.get("SELECT company_id FROM recruiter_profiles WHERE user_id=?", recruiterId);
  if (!rp) throw new HttpError(400, "Complete your recruiter profile first.");
  const cat = d.categoryId ?? (d.occupationId ? (await q.get("SELECT category_id c FROM occupations WHERE id=?", d.occupationId))?.c : null) ?? null;
  const vals = [d.title, d.description, d.employmentType, d.industry || null, cat, d.occupationId ?? null, d.occupationText || null, d.minExperience, d.educationReq || null, d.certificationsReq || null, d.languages || null, d.responsibilities || null, d.deliverables || null, d.budgetMin ?? null, d.budgetMax, d.payUnit, d.negotiable ? 1 : 0, d.workMode, d.city || null, d.state || null, d.joiningDate || null, d.deadline || null, d.workingHours || null, d.urgent ? 1 : 0, d.status];
  return q.tx(async () => {
    let jid = id;
    if (id) {
      const own = await q.get("SELECT 1 FROM job_listings WHERE id=? AND recruiter_id=?", id, recruiterId);
      if (!own) throw new HttpError(404, "Opening not found.");
      await q.run("UPDATE job_listings SET title=?,description=?,employment_type=?,industry=?,category_id=?,occupation_id=?,occupation_text=?,min_experience=?,education_req=?,certifications_req=?,languages=?,responsibilities=?,deliverables=?,budget_min=?,budget_max=?,pay_unit=?,negotiable=?,work_mode=?,city=?,state=?,joining_date=?,deadline=?,working_hours=?,urgent=?,status=?,updated_at=datetime('now') WHERE id=?", ...vals, id);
      await q.run("DELETE FROM job_required_skills WHERE job_id=?", id);
    } else jid = (await q.run("INSERT INTO job_listings(title,description,employment_type,industry,category_id,occupation_id,occupation_text,min_experience,education_req,certifications_req,languages,responsibilities,deliverables,budget_min,budget_max,pay_unit,negotiable,work_mode,city,state,joining_date,deadline,working_hours,urgent,status,recruiter_id,company_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)", ...vals, recruiterId, rp.company_id)).lastInsertRowid;
    for (const s of d.skills) if (await q.get("SELECT 1 FROM skills WHERE id=?", s.id)) await q.run("INSERT OR REPLACE INTO job_required_skills VALUES (?,?,?,?)", jid, s.id, s.importance, s.mandatory ? 1 : 0);
    return jid!;
  });
}
