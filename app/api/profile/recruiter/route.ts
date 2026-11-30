import { z } from "zod";
import { q } from "@/lib/db";
import { route, body, HttpError } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { normalisePhone } from "@/lib/format";
import { recruiterCompletion } from "@/lib/profile";
import { LINKEDIN_RE } from "@/lib/linkedin";

const schema = z.object({
  name: z.string().trim().min(2).max(80), designation: z.string().trim().max(80).optional().or(z.literal("")),
  individual: z.boolean().default(false),
  companyName: z.string().trim().max(100).optional().or(z.literal("")),
  industry: z.string().trim().max(80).optional().or(z.literal("")), description: z.string().max(1200).optional().or(z.literal("")),
  location: z.string().trim().min(2, "Add a location").max(100), website: z.string().url("Enter a valid website (https://…)").optional().or(z.literal("")),
  contactEmail: z.string().email("Enter a valid contact email").optional().or(z.literal("")), contactPhone: z.string().optional().or(z.literal("")),
  linkedinUrl: z.string().trim().regex(LINKEDIN_RE, "Use a LinkedIn profile or company link, e.g. https://www.linkedin.com/company/your-company").optional().or(z.literal("")),
  size: z.string().max(20).optional().or(z.literal("")), preferredFields: z.string().max(300).regex(/^([co]:\d+,?)*$/).optional().or(z.literal("")), logoUrl: z.string().max(200).optional().nullable(),
});
export const GET = route(async () => {
  const u = await requireUser();
  const r = await q.get("SELECT * FROM recruiter_profiles WHERE user_id=?", u.id);
  const c = r?.company_id ? await q.get("SELECT * FROM companies WHERE id=?", r.company_id) : null;
  return { name: u.name, linkedinUrl: (await q.get("SELECT linkedin_url l FROM users WHERE id=?", u.id))?.l ?? "", designation: r?.designation ?? "", company: c, completion: await recruiterCompletion(u.id) };
});
export const PUT = route(async (req) => {
  const u = await requireUser();
  const d = schema.parse(await body(req));
  if (!d.individual && !d.companyName) throw new HttpError(400, "Enter your company or organisation name, or choose “I'm an individual client”.");
  let phone: string | null = null;
  if (d.contactPhone) { phone = normalisePhone(d.contactPhone); if (!phone) throw new HttpError(400, "Enter a valid 10-digit Indian mobile number."); }
  const cname = d.individual ? (d.companyName || `${d.name} (individual client)`) : d.companyName!;
  await q.tx(async () => {
    await q.run("INSERT OR IGNORE INTO user_roles(user_id,role) VALUES (?, 'recruiter')", u.id);
    await q.run("UPDATE users SET name=?, linkedin_url=?, onboarded_recruiter=1 WHERE id=?", d.name, d.linkedinUrl || null, u.id);
    let r = await q.get("SELECT * FROM recruiter_profiles WHERE user_id=?", u.id);
    let cid = r?.company_id as number | undefined;
    const logo = d.logoUrl && d.logoUrl.startsWith("/api/files/") ? d.logoUrl : null;
    if (cid) await q.run("UPDATE companies SET name=?,industry=?,description=?,location=?,website=?,contact_email=?,contact_phone=?,size=?,is_individual=?,preferred_fields=?,logo_url=COALESCE(?,logo_url) WHERE id=? AND owner_id=?", cname, d.industry || null, d.description || null, d.location, d.website || null, d.contactEmail || null, phone, d.size || null, d.individual ? 1 : 0, d.preferredFields || null, logo, cid, u.id);
    else cid = (await q.run("INSERT INTO companies(owner_id,name,industry,description,location,website,contact_email,contact_phone,size,is_individual,preferred_fields,logo_url) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)", u.id, cname, d.industry || null, d.description || null, d.location, d.website || null, d.contactEmail || null, phone, d.size || null, d.individual ? 1 : 0, d.preferredFields || null, logo)).lastInsertRowid;
    if (r) await q.run("UPDATE recruiter_profiles SET company_id=?, designation=?, updated_at=datetime('now') WHERE user_id=?", cid, d.designation || null, u.id);
    else await q.run("INSERT INTO recruiter_profiles(user_id,company_id,designation) VALUES (?,?,?)", u.id, cid, d.designation || null);
  });
  return { ok: true, completion: await recruiterCompletion(u.id) };
});
