import { z } from "zod";
import { NextRequest } from "next/server";
import { q } from "@/lib/db";
import { route, body, HttpError } from "@/lib/http";
import { requireRole } from "@/lib/auth";
import { audit, notify } from "@/lib/notify";
import { invalidateGraph, getWeights } from "@/lib/match-data";
import { jobCard, talentCard } from "@/lib/services";

// All admin operations: server-side role check on EVERY request + audit logging for every mutation.
type Ctx = { params: Promise<{ path: string[] }> };

async function handle(req: NextRequest, ctx: Ctx) {
  const admin = await requireRole("admin");
  const [res, a, b] = (await ctx.params).path;
  const sp = req.nextUrl.searchParams; const m = req.method;
  const c = async (sql: string, ...p: any[]) => (await q.get<{ c: number }>(sql, ...p))!.c;
  const like = `%${sp.get("q") || ""}%`;

  if (res === "stats" && m === "GET") {
    const week = (table: string, col = "created_at", where = "1=1") => q.all(`SELECT to_char(date_trunc('week', ${col}::timestamp), 'MM-DD') wk, COUNT(*) n FROM ${table} WHERE ${where} AND ${col} >= date('now','-56 days') GROUP BY wk ORDER BY MIN(${col})`);
    const hired = await c("SELECT COUNT(*) c FROM employment_records WHERE status IN ('hired','in_progress','completed')");
    const matches = await c("SELECT COUNT(*) c FROM matches");
    const fb = (await q.get("SELECT COUNT(*) n, COALESCE(SUM(relevant),0) y, COALESCE(SUM(CASE WHEN a.is_demo=1 THEN 1 ELSE 0 END),0) demo FROM recommendation_feedback f JOIN users a ON a.id=f.user_id"))!;
    return {
      totals: {
        users: await c("SELECT COUNT(*) c FROM users"), talent: await c("SELECT COUNT(*) c FROM user_roles WHERE role='talent'"), recruiters: await c("SELECT COUNT(*) c FROM user_roles WHERE role='recruiter'"),
        jobs: await c("SELECT COUNT(*) c FROM job_listings WHERE status<>'removed'"), activeJobs: await c("SELECT COUNT(*) c FROM job_listings WHERE status='active'"), proposals: await c("SELECT COUNT(*) c FROM proposals"), matches, hired,
        pendingVerification: await c("SELECT COUNT(*) c FROM verification_requests WHERE status='pending'"), openReports: await c("SELECT COUNT(*) c FROM reports WHERE status='open'"), pendingSkills: await c("SELECT COUNT(*) c FROM skills WHERE status='pending'"),
        demoUsers: await c("SELECT COUNT(*) c FROM users WHERE is_demo=1"), demoJobs: await c("SELECT COUNT(*) c FROM job_listings WHERE is_demo=1"),
      },
      charts: {
        registrations: await week("users"), jobsPosted: await week("job_listings"), proposals: await week("proposals"), matches: await week("matches"),
        categories: await q.all("SELECT COALESCE(c.name,'Other') name, COUNT(*) n FROM job_listings j LEFT JOIN skill_categories c ON c.id=j.category_id WHERE j.status<>'removed' GROUP BY c.name ORDER BY n DESC LIMIT 8"),
        activity: await q.all("SELECT date(created_at) d, COUNT(*) n FROM activity_log WHERE created_at >= date('now','-14 days') GROUP BY d ORDER BY d"),
      },
      success: {
        proposalToMatch: await c("SELECT COUNT(*) c FROM proposals") ? Math.round((matches / await c("SELECT COUNT(*) c FROM proposals")) * 100) : 0,
        hiringConversion: matches ? Math.round((hired / matches) * 100) : 0,
        recommendationRelevance: fb.n ? Math.round((fb.y / fb.n) * 100) : null, feedbackCount: fb.n,
        repeatUsers: await c("SELECT COUNT(DISTINCT user_id) c FROM sessions s WHERE (SELECT COUNT(*) FROM sessions s2 WHERE s2.user_id=s.user_id)>1"),
        satisfaction: null,
      },
      note: "Charts count real database rows. Records flagged is_demo are seeded sample data. Satisfaction survey is not collected yet.",
    };
  }
  if (res === "users") {
    if (m === "GET" && !a) {
      const role = sp.get("role"); const status = sp.get("status");
      const rows = await q.all(`SELECT u.id,u.name,u.email,u.status,u.is_demo,u.created_at,u.last_login_at,(SELECT group_concat(role) FROM user_roles r WHERE r.user_id=u.id) roles FROM users u
        WHERE (u.name LIKE ? OR u.email LIKE ?) ${role ? "AND EXISTS (SELECT 1 FROM user_roles r WHERE r.user_id=u.id AND r.role=?)" : ""} ${status ? "AND u.status=?" : ""} ORDER BY u.id DESC LIMIT 300`, like, like, ...(role ? [role] : []), ...(status ? [status] : []));
      return { users: rows };
    }
    if (m === "GET" && a) {
      const id = Number(a); const u = await q.get("SELECT id,name,email,phone,status,is_demo,created_at,last_login_at FROM users WHERE id=?", id);
      if (!u) throw new HttpError(404, "User not found");
      return { user: u, roles: (await q.all("SELECT role FROM user_roles WHERE user_id=?", id)).map((r) => r.role), talent: await q.get("SELECT 1 x FROM job_seeker_profiles WHERE user_id=?", id) ? await talentCard(id, null) : null, company: await q.get("SELECT c.* FROM recruiter_profiles r JOIN companies c ON c.id=r.company_id WHERE r.user_id=?", id) ?? null, reports: await q.all("SELECT * FROM reports WHERE target_type='user' AND target_id=?", id) };
    }
    if (m === "PATCH" && a) {
      const d = z.object({ status: z.enum(["active", "suspended"]) }).parse(await body(req)); const id = Number(a);
      if (id === admin.id) throw new HttpError(400, "You can't suspend your own admin account.");
      if (await q.get("SELECT 1 FROM user_roles WHERE user_id=? AND role='admin'", id)) throw new HttpError(403, "Admin accounts can't be changed here.");
      await q.run("UPDATE users SET status=? WHERE id=?", d.status, id);
      if (d.status === "suspended") { await q.run("DELETE FROM sessions WHERE user_id=?", id); await q.run("UPDATE job_listings SET status='paused' WHERE recruiter_id=? AND status='active'", id); }
      await audit(admin.id, `user.${d.status}`, "user", id); return { ok: true };
    }
  }
  if ((res === "recruiters" || res === "jobseekers") && m === "GET") {
    const role = res === "recruiters" ? "recruiter" : "talent";
    return { users: await q.all(`SELECT u.id,u.name,u.email,u.status,u.is_demo,u.created_at, ${role === "recruiter" ? "co.name company, (SELECT COUNT(*) FROM job_listings j WHERE j.recruiter_id=u.id) jobs" : "p.headline, p.city, p.years_experience yrs, (SELECT COUNT(*) FROM proposals x WHERE x.talent_id=u.id) proposals"}
      FROM users u JOIN user_roles r ON r.user_id=u.id AND r.role=? ${role === "recruiter" ? "LEFT JOIN recruiter_profiles rp ON rp.user_id=u.id LEFT JOIN companies co ON co.id=rp.company_id" : "LEFT JOIN job_seeker_profiles p ON p.user_id=u.id"}
      WHERE (u.name LIKE ? OR u.email LIKE ?) ORDER BY u.id DESC LIMIT 300`, role, like, like) };
  }
  if (res === "companies" && m === "GET") return { companies: await q.all("SELECT c.*, u.status owner_status, (SELECT COUNT(*) FROM job_listings j WHERE j.company_id=c.id) jobs FROM companies c LEFT JOIN users u ON u.id=c.owner_id WHERE c.name LIKE ? ORDER BY c.id DESC", like) };
  if (res === "jobs") {
    if (m === "GET") return { jobs: await q.all("SELECT j.id,j.title,j.status,j.employment_type,j.city,j.created_at,j.is_demo,c.name company,(SELECT COUNT(*) FROM proposals p WHERE p.job_id=j.id) proposals,(SELECT COUNT(*) FROM reports r WHERE r.target_type='job' AND r.target_id=j.id AND r.status='open') reports FROM job_listings j LEFT JOIN companies c ON c.id=j.company_id WHERE j.title LIKE ? ORDER BY j.id DESC LIMIT 300", like) };
    if (m === "PATCH" && a) {
      const d = z.object({ status: z.enum(["active", "paused", "closed", "removed"]) }).parse(await body(req)); const id = Number(a);
      const j = await q.get("SELECT recruiter_id,title FROM job_listings WHERE id=?", id); if (!j) throw new HttpError(404, "Listing not found");
      await q.run("UPDATE job_listings SET status=?, updated_at=datetime('now') WHERE id=?", d.status, id);
      if (d.status === "removed" || d.status === "paused") await notify(j.recruiter_id, "status", `Your listing was ${d.status}`, `“${j.title}” was ${d.status} by PICK ME moderators.`, "/recruiter/openings");
      await audit(admin.id, `job.${d.status}`, "job", id, j.title); return { ok: true };
    }
  }
  if (res === "applications" && m === "GET") return { applications: await q.all("SELECT p.id,p.status,p.match_score,p.created_at,t.name talent,j.title job,c.name company FROM proposals p JOIN users t ON t.id=p.talent_id JOIN job_listings j ON j.id=p.job_id LEFT JOIN companies c ON c.id=j.company_id ORDER BY p.id DESC LIMIT 300") };
  if (res === "matches" && m === "GET") return { matches: await q.all("SELECT m.id,m.score,m.created_at,t.name talent,j.title job,c.name company,e.status employment FROM matches m JOIN users t ON t.id=m.talent_id JOIN job_listings j ON j.id=m.job_id LEFT JOIN companies c ON c.id=j.company_id LEFT JOIN employment_records e ON e.job_id=m.job_id AND e.talent_id=m.talent_id ORDER BY m.id DESC LIMIT 300") };

  // ----- taxonomy -----
  if (res === "categories") {
    if (m === "GET") return { categories: await q.all("SELECT c.*, (SELECT COUNT(*) FROM skills s WHERE s.category_id=c.id) skills, (SELECT COUNT(*) FROM occupations o WHERE o.category_id=c.id) occupations FROM skill_categories c ORDER BY c.name") };
    if (m === "POST") { const d = z.object({ name: z.string().trim().min(2).max(60), icon: z.string().optional() }).parse(await body(req)); const id = (await q.run("INSERT INTO skill_categories(name,slug,icon) VALUES (?,?,?)", d.name, d.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"), d.icon ?? "Layers")).lastInsertRowid; await audit(admin.id, "category.create", "category", id, d.name); return { ok: true, id }; }
    if (m === "PATCH" && a) { const d = z.object({ name: z.string().trim().min(2).optional(), active: z.boolean().optional() }).parse(await body(req)); if (d.name) await q.run("UPDATE skill_categories SET name=? WHERE id=?", d.name, Number(a)); if (d.active !== undefined) await q.run("UPDATE skill_categories SET active=? WHERE id=?", d.active ? 1 : 0, Number(a)); await audit(admin.id, "category.update", "category", Number(a)); return { ok: true }; }
  }
  if (res === "skills") {
    if (m === "GET") {
      const st = sp.get("status"); const cat = sp.get("category");
      return { skills: await q.all(`SELECT s.id,s.name,s.active,s.status,s.category_id,c.name category,(SELECT group_concat(alias, ', ') FROM skill_aliases a WHERE a.skill_id=s.id) aliases,
        (SELECT COUNT(*) FROM user_skills u WHERE u.skill_id=s.id) users,(SELECT COUNT(*) FROM job_required_skills j WHERE j.skill_id=s.id) jobs, sb.name suggested_by
        FROM skills s LEFT JOIN skill_categories c ON c.id=s.category_id LEFT JOIN users sb ON sb.id=s.suggested_by WHERE s.merged_into IS NULL AND (s.name LIKE ? OR EXISTS (SELECT 1 FROM skill_aliases a WHERE a.skill_id=s.id AND a.alias LIKE ?)) ${st ? "AND s.status=?" : ""} ${cat ? "AND s.category_id=?" : ""} ORDER BY s.name LIMIT 400`, like, like, ...(st ? [st] : []), ...(cat ? [Number(cat)] : [])) };
    }
    if (m === "POST" && a === "merge") {
      const d = z.object({ fromId: z.number(), toId: z.number() }).parse(await body(req));
      if (d.fromId === d.toId) throw new HttpError(400, "Choose two different skills.");
      await q.tx(async () => {
        const from = await q.get("SELECT name FROM skills WHERE id=?", d.fromId); if (!from) throw new HttpError(404, "Skill not found");
        await q.run("INSERT OR IGNORE INTO user_skills SELECT user_id, ?::int FROM user_skills WHERE skill_id=?", d.toId, d.fromId); await q.run("DELETE FROM user_skills WHERE skill_id=?", d.fromId);
        await q.run("INSERT OR IGNORE INTO job_required_skills SELECT job_id, ?::int, importance, mandatory FROM job_required_skills WHERE skill_id=?", d.toId, d.fromId); await q.run("DELETE FROM job_required_skills WHERE skill_id=?", d.fromId);
        await q.run("INSERT OR IGNORE INTO proposal_skills SELECT proposal_id, ?::int FROM proposal_skills WHERE skill_id=?", d.toId, d.fromId); await q.run("DELETE FROM proposal_skills WHERE skill_id=?", d.fromId);
        await q.run("INSERT OR IGNORE INTO occupation_skills SELECT occupation_id, ?::int FROM occupation_skills WHERE skill_id=?", d.toId, d.fromId); await q.run("DELETE FROM occupation_skills WHERE skill_id=?", d.fromId);
        await q.run("UPDATE skill_aliases SET skill_id=? WHERE skill_id=?", d.toId, d.fromId);
        await q.run("INSERT OR IGNORE INTO skill_aliases(skill_id,alias) VALUES (?,?)", d.toId, from.name);
        await q.run("DELETE FROM skill_related WHERE skill_id=? OR related_id=?", d.fromId, d.fromId);
        await q.run("UPDATE skills SET merged_into=?, active=0 WHERE id=?", d.toId, d.fromId);
      });
      invalidateGraph(); await audit(admin.id, "skill.merge", "skill", d.fromId, `into ${d.toId}`); return { ok: true };
    }
    if (m === "POST") {
      const d = z.object({ name: z.string().trim().min(2).max(60), categoryId: z.number().nullable().optional(), aliases: z.string().optional() }).parse(await body(req));
      const id = (await q.run("INSERT INTO skills(name,category_id) VALUES (?,?)", d.name, d.categoryId ?? null)).lastInsertRowid;
      for (const al of (d.aliases || "").split(",").map((x) => x.trim()).filter(Boolean)) await q.run("INSERT OR IGNORE INTO skill_aliases(skill_id,alias) VALUES (?,?)", id, al);
      invalidateGraph(); await audit(admin.id, "skill.create", "skill", id, d.name); return { ok: true, id };
    }
    if (m === "PATCH" && a) {
      const id = Number(a);
      const d = z.object({ name: z.string().trim().min(2).optional(), categoryId: z.number().nullable().optional(), active: z.boolean().optional(), status: z.enum(["approved", "rejected", "pending"]).optional(), aliases: z.string().optional() }).parse(await body(req));
      if (d.name) await q.run("UPDATE skills SET name=? WHERE id=?", d.name, id);
      if (d.categoryId !== undefined) await q.run("UPDATE skills SET category_id=? WHERE id=?", d.categoryId, id);
      if (d.active !== undefined) await q.run("UPDATE skills SET active=? WHERE id=?", d.active ? 1 : 0, id);
      if (d.status) { await q.run("UPDATE skills SET status=?, active=? WHERE id=?", d.status, d.status === "approved" ? 1 : 0, id); const sb = await q.get("SELECT suggested_by,name FROM skills WHERE id=?", id); if (sb?.suggested_by) await notify(sb.suggested_by, "status", `Skill suggestion ${d.status}`, `“${sb.name}” was ${d.status}.`, "/talent/profile"); }
      if (d.aliases !== undefined) { await q.run("DELETE FROM skill_aliases WHERE skill_id=?", id); for (const al of d.aliases.split(",").map((x) => x.trim()).filter(Boolean)) await q.run("INSERT OR IGNORE INTO skill_aliases(skill_id,alias) VALUES (?,?)", id, al); }
      invalidateGraph(); await audit(admin.id, "skill.update", "skill", id, JSON.stringify(d)); return { ok: true };
    }
  }
  if (res === "occupations") {
    if (m === "GET") return { occupations: await q.all(`SELECT o.id,o.name,o.subcategory,o.active,o.degree_required,o.regulated,o.qualifications,o.certifications,o.employment_types,c.name category,(SELECT group_concat(alias,', ') FROM occupation_aliases a WHERE a.occupation_id=o.id) aliases,(SELECT COUNT(*) FROM occupation_skills s WHERE s.occupation_id=o.id) skills FROM occupations o LEFT JOIN skill_categories c ON c.id=o.category_id WHERE o.name LIKE ? ORDER BY o.name LIMIT 300`, like) };
    if (m === "POST") {
      const d = z.object({ name: z.string().trim().min(2).max(80), categoryId: z.number().nullable().optional(), subcategory: z.string().optional(), aliases: z.string().optional(), skills: z.string().optional(), qualifications: z.string().optional(), certifications: z.string().optional(), degreeRequired: z.boolean().optional(), regulated: z.boolean().optional(), employmentTypes: z.string().optional() }).parse(await body(req));
      const id = (await q.run("INSERT INTO occupations(name,category_id,subcategory,qualifications,certifications,degree_required,regulated,employment_types) VALUES (?,?,?,?,?,?,?,?)", d.name, d.categoryId ?? null, d.subcategory ?? null, d.qualifications || null, d.certifications || null, d.degreeRequired ? 1 : 0, d.regulated ? 1 : 0, d.employmentTypes || "full_time,part_time,contract,freelance")).lastInsertRowid;
      for (const al of (d.aliases || "").split(",").map((x) => x.trim()).filter(Boolean)) await q.run("INSERT OR IGNORE INTO occupation_aliases(occupation_id,alias) VALUES (?,?)", id, al);
      for (const sn of (d.skills || "").split(",").map((x) => x.trim()).filter(Boolean)) {
        const sid = (await q.get("SELECT id FROM skills WHERE name=?", sn))?.id ?? (await q.run("INSERT INTO skills(name,category_id) VALUES (?,?)", sn, d.categoryId ?? null)).lastInsertRowid;
        await q.run("INSERT OR IGNORE INTO occupation_skills VALUES (?,?)", id, sid);
      }
      invalidateGraph(); await audit(admin.id, "occupation.create", "occupation", id, d.name); return { ok: true, id };
    }
    if (m === "PATCH" && a) { const d = z.object({ active: z.boolean().optional(), name: z.string().trim().min(2).optional() }).parse(await body(req)); if (d.active !== undefined) await q.run("UPDATE occupations SET active=? WHERE id=?", d.active ? 1 : 0, Number(a)); if (d.name) await q.run("UPDATE occupations SET name=? WHERE id=?", d.name, Number(a)); await audit(admin.id, "occupation.update", "occupation", Number(a)); return { ok: true }; }
  }
  if (res === "reports") {
    if (m === "GET") return { reports: await q.all("SELECT r.*, u.name reporter, CASE r.target_type WHEN 'user' THEN (SELECT name FROM users WHERE id=r.target_id) WHEN 'job' THEN (SELECT title FROM job_listings WHERE id=r.target_id) ELSE 'message #'||r.target_id END target FROM reports r JOIN users u ON u.id=r.reporter_id ORDER BY (r.status='open') DESC, r.id DESC LIMIT 200") };
    if (m === "PATCH" && a) { const d = z.object({ status: z.enum(["resolved", "dismissed", "open"]) }).parse(await body(req)); await q.run("UPDATE reports SET status=? WHERE id=?", d.status, Number(a)); await audit(admin.id, `report.${d.status}`, "report", Number(a)); return { ok: true }; }
  }
  if (res === "verification") {
    if (m === "GET") return { requests: await q.all("SELECT v.*, u.name, u.email, u.is_demo, (CASE WHEN v.document_file IS NOT NULL THEN 1 ELSE 0 END) \"hasDoc\" FROM verification_requests v JOIN users u ON u.id=v.user_id ORDER BY (v.status='pending') DESC, v.id DESC LIMIT 200") };
    if (m === "PATCH" && a) {
      const d = z.object({ status: z.enum(["approved", "rejected"]), note: z.string().max(500).optional() }).parse(await body(req));
      const v = await q.get("SELECT * FROM verification_requests WHERE id=?", Number(a)); if (!v) throw new HttpError(404, "Request not found");
      await q.run("UPDATE verification_requests SET status=?, admin_note=?, reviewed_by=?, reviewed_at=datetime('now') WHERE id=?", d.status, d.note ?? null, admin.id, v.id);
      await notify(v.user_id, "status", `Verification ${d.status}`, `Your “${v.kind}” verification was ${d.status}.${d.note ? " Note: " + d.note : ""}`, "/talent/settings");
      await audit(admin.id, `verification.${d.status}`, "verification", v.id, v.kind); return { ok: true };
    }
  }
  if (res === "settings") {
    if (m === "GET") return { weights: await getWeights() };
    if (m === "PUT") {
      const d = z.object({ weights: z.object({ skills: z.number().min(0).max(100), experience: z.number().min(0).max(100), budget: z.number().min(0).max(100), qualifications: z.number().min(0).max(100), location: z.number().min(0).max(100), availability: z.number().min(0).max(100) }) }).parse(await body(req));
      const total = Object.values(d.weights).reduce((x, y) => x + y, 0);
      if (total !== 100) throw new HttpError(400, `Weights must add up to 100 (currently ${total}).`);
      await q.run("INSERT OR REPLACE INTO platform_settings VALUES ('match_weights', ?)", JSON.stringify(d.weights)); await audit(admin.id, "settings.weights", "settings", undefined, JSON.stringify(d.weights)); return { ok: true };
    }
  }
  if (res === "audit" && m === "GET") return { logs: await q.all("SELECT l.*, u.name admin FROM admin_audit_logs l JOIN users u ON u.id=l.admin_id ORDER BY l.id DESC LIMIT 200") };
  void jobCard;
  throw new HttpError(404, "Unknown admin endpoint.");
}
export const GET = route(handle);
export const POST = route(handle);
export const PATCH = route(handle);
export const PUT = route(handle);
export const DELETE = route(handle);
