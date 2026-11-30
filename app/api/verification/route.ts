import { z } from "zod";
import { q } from "@/lib/db";
import { route, body, HttpError } from "@/lib/http";
import { requireUser } from "@/lib/auth";
export const GET = route(async () => { const u = await requireUser(); return { requests: await q.all("SELECT id,kind,detail,status,admin_note,created_at,reviewed_at FROM verification_requests WHERE user_id=? ORDER BY id DESC", u.id) }; });
export const POST = route(async (req) => {
  const u = await requireUser();
  const d = z.object({ kind: z.string().trim().min(3).max(80), detail: z.string().trim().min(3, "Add licence/registration details").max(500), documentFile: z.string().regex(/^[a-f0-9]{32}\.\w+$/).optional() }).parse(await body(req));
  if (d.documentFile && !await q.get("SELECT 1 FROM files WHERE name=? AND owner_id=?", d.documentFile, u.id)) throw new HttpError(400, "Document not found.");
  if (await q.get("SELECT 1 FROM verification_requests WHERE user_id=? AND kind=? AND status='pending'", u.id, d.kind)) throw new HttpError(409, "You already have a pending request for this.");
  await q.run("INSERT INTO verification_requests(user_id,kind,detail,document_file) VALUES (?,?,?,?)", u.id, d.kind, d.detail, d.documentFile ?? null);
  return { ok: true };
});
