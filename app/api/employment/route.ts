import { q } from "@/lib/db";
import { route } from "@/lib/http";
import { requireUser } from "@/lib/auth";
export const GET = route(async () => {
  const u = await requireUser();
  const rows = await q.all(`SELECT e.*, j.title, c.name company, t.name talent_name FROM employment_records e JOIN job_listings j ON j.id=e.job_id LEFT JOIN companies c ON c.id=j.company_id JOIN users t ON t.id=e.talent_id WHERE e.talent_id=? OR e.recruiter_id=? ORDER BY e.updated_at DESC`, u.id, u.id);
  return { records: rows.map((r) => ({ ...r, role: r.talent_id === u.id ? "talent" : "recruiter" })) };
});
