import { z } from "zod";
import { q } from "@/lib/db";
import { route, body, HttpError } from "@/lib/http";
import { requireUser } from "@/lib/auth";

const ACCENTS = ["#3CC1B7", "#8FB8E8", "#F28B82", "#34D399", "#C4A1FF"];
async function portfolioId(uid: number) { return (await q.get("SELECT id FROM portfolios WHERE user_id=?", uid))?.id ?? (await q.run("INSERT INTO portfolios(user_id) VALUES (?)", uid)).lastInsertRowid; }
export const GET = route(async () => {
  const u = await requireUser();
  return { items: await q.all("SELECT i.* FROM portfolio_items i JOIN portfolios p ON p.id=i.portfolio_id WHERE p.user_id=? ORDER BY i.id DESC", u.id) };
});
export const POST = route(async (req) => {
  const u = await requireUser();
  const d = z.object({ title: z.string().trim().min(2, "Give your work a title").max(100), description: z.string().max(500).optional(), kind: z.enum(["project", "image", "document", "certificate", "sample"]).default("project"), file: z.string().regex(/^[a-f0-9]{32}\.\w+$/).optional().nullable(), link: z.string().url("Enter a valid link").optional().or(z.literal("")) }).parse(await body(req));
  if (d.file && !await q.get("SELECT 1 FROM files WHERE name=? AND owner_id=?", d.file, u.id)) throw new HttpError(400, "Upload not found.");
  const id = (await q.run("INSERT INTO portfolio_items(portfolio_id,title,description,kind,file,link,accent) VALUES (?,?,?,?,?,?,?)", await portfolioId(u.id), d.title, d.description ?? null, d.kind, d.file ?? null, d.link || null, ACCENTS[Math.floor(Math.random() * ACCENTS.length)])).lastInsertRowid;
  return { ok: true, id };
});
export const DELETE = route(async (req) => {
  const u = await requireUser();
  const id = Number(req.nextUrl.searchParams.get("id"));
  const r = await q.run("DELETE FROM portfolio_items WHERE id=? AND portfolio_id IN (SELECT id FROM portfolios WHERE user_id=?)", id, u.id);
  if (!r.changes) throw new HttpError(404, "Item not found.");
  return { ok: true };
});
