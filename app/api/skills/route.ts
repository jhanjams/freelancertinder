import { z } from "zod";
import { q } from "@/lib/db";
import { route, body } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { invalidateGraph } from "@/lib/match-data";

// Searchable skill autocomplete over names AND aliases (database-backed, never hardcoded in the UI).
export const GET = route(async (req) => {
  const sp = req.nextUrl.searchParams; const term = (sp.get("q") || "").trim(); const cat = sp.get("category"); const limit = Math.min(Number(sp.get("limit") || 20), 60);
  const ids = (sp.get("ids") || "").split(",").map(Number).filter(Boolean);
  if (ids.length) return { skills: await q.all(`SELECT id,name FROM skills WHERE id IN (${ids.map(() => "?").join(",")})`, ...ids) };
  const like = `%${term}%`;
  const rows = await q.all(`SELECT s.id,s.name,c.name category, c.id category_id,
      (SELECT alias FROM skill_aliases a WHERE a.skill_id=s.id AND a.alias LIKE ? LIMIT 1) matched_alias
    FROM skills s LEFT JOIN skill_categories c ON c.id=s.category_id
    WHERE s.active=1 AND s.status='approved' AND s.merged_into IS NULL ${cat ? "AND s.category_id=?" : ""}
      AND (s.name LIKE ? OR EXISTS (SELECT 1 FROM skill_aliases a WHERE a.skill_id=s.id AND a.alias LIKE ?))
    ORDER BY (CASE WHEN s.name LIKE ? THEN 0 ELSE 1 END), length(s.name) LIMIT ?`, like, ...(cat ? [Number(cat)] : []), like, like, `${term}%`, limit);
  return { skills: rows, categories: sp.get("withCategories") ? await q.all("SELECT id,name,icon FROM skill_categories WHERE active=1 ORDER BY name") : undefined };
});
// Users suggest a custom skill; admins approve it later.
export const POST = route(async (req) => {
  const u = await requireUser();
  const d = z.object({ name: z.string().trim().min(2).max(60), categoryId: z.number().optional() }).parse(await body(req));
  const ex = await q.get("SELECT id,name,status FROM skills WHERE name=?", d.name) || await q.get("SELECT s.id,s.name,s.status FROM skill_aliases a JOIN skills s ON s.id=a.skill_id WHERE a.alias=?", d.name);
  if (ex) return { skill: ex, existing: true };
  const id = (await q.run("INSERT INTO skills(name,category_id,status,suggested_by) VALUES (?,?, 'pending', ?)", d.name, d.categoryId ?? null, u.id)).lastInsertRowid;
  invalidateGraph();
  return { skill: { id, name: d.name, status: "pending" }, existing: false, message: "Thanks! Your skill suggestion will be reviewed by an admin. You can use it on your profile meanwhile." };
});
