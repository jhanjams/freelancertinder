import { q } from "@/lib/db";
import { route } from "@/lib/http";

// Search occupations by name, alias, industry/category, or skill.
export const GET = route(async (req) => {
  const sp = req.nextUrl.searchParams; const term = (sp.get("q") || "").trim(); const like = `%${term}%`; const id = sp.get("id");
  const detail = async (o: any) => ({
    ...o, aliases: (await q.all("SELECT alias FROM occupation_aliases WHERE occupation_id=?", o.id)).map((a) => a.alias),
    skills: await q.all("SELECT s.id,s.name FROM occupation_skills os JOIN skills s ON s.id=os.skill_id WHERE os.occupation_id=?", o.id),
    related: await q.all("SELECT r.id,r.name FROM occupation_related x JOIN occupations r ON r.id=x.related_id WHERE x.occupation_id=?", o.id),
  });
  if (id) { const o = await q.get("SELECT o.*, c.name category FROM occupations o LEFT JOIN skill_categories c ON c.id=o.category_id WHERE o.id=?", Number(id)); return { occupation: o ? await detail(o) : null }; }
  const rows = await q.all(`SELECT o.id,o.category_id,o.name,o.subcategory,o.industry,o.degree_required,o.regulated,o.qualifications,o.certifications,o.employment_types,c.name category
    FROM occupations o LEFT JOIN skill_categories c ON c.id=o.category_id
    WHERE o.active=1 AND (?='' OR o.name LIKE ? OR o.subcategory LIKE ? OR o.industry LIKE ? OR c.name LIKE ?
      OR EXISTS (SELECT 1 FROM occupation_aliases a WHERE a.occupation_id=o.id AND a.alias LIKE ?)
      OR EXISTS (SELECT 1 FROM occupation_skills os JOIN skills s ON s.id=os.skill_id WHERE os.occupation_id=o.id AND s.name LIKE ?))
    ORDER BY (CASE WHEN o.name LIKE ? THEN 0 ELSE 1 END), o.name LIMIT ?`, term, like, like, like, like, like, like, `${term}%`, Math.min(Number(sp.get("limit") || 15), 50));
  return { occupations: await Promise.all(rows.map(async (o) => ({ ...o, skills: await q.all("SELECT s.id,s.name FROM occupation_skills os JOIN skills s ON s.id=os.skill_id WHERE os.occupation_id=?", o.id) }))) };
});
