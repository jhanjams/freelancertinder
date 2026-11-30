import fs from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { q } from "@/lib/db";
import { route, HttpError } from "@/lib/http";
import { requireUser, rateLimit } from "@/lib/auth";

const RULES: Record<string, { mimes: string[]; max: number }> = {
  avatar: { mimes: ["image/jpeg", "image/png", "image/webp"], max: 3e6 },
  logo: { mimes: ["image/jpeg", "image/png", "image/webp", "image/svg+xml"], max: 3e6 },
  resume: { mimes: ["application/pdf"], max: 5e6 },
  portfolio: { mimes: ["image/jpeg", "image/png", "image/webp", "application/pdf"], max: 8e6 },
  certificate: { mimes: ["image/jpeg", "image/png", "application/pdf"], max: 5e6 },
  verification: { mimes: ["image/jpeg", "image/png", "application/pdf"], max: 5e6 },
};
const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/svg+xml": "svg", "application/pdf": "pdf" };
const MAGIC: Record<string, (b: Buffer) => boolean> = {
  "image/jpeg": (b) => b[0] === 0xff && b[1] === 0xd8, "image/png": (b) => b.slice(1, 4).toString() === "PNG", "image/webp": (b) => b.slice(8, 12).toString() === "WEBP",
  "application/pdf": (b) => b.slice(0, 4).toString() === "%PDF", "image/svg+xml": (b) => /<svg/i.test(b.slice(0, 512).toString()),
};

export const POST = route(async (req) => {
  const u = await requireUser();
  await rateLimit("upload:" + u.id, 30);
  const form = await req.formData();
  const kind = String(form.get("kind") || ""); const file = form.get("file");
  const rule = RULES[kind];
  if (!rule) throw new HttpError(400, "Unknown upload type.");
  if (!(file instanceof File)) throw new HttpError(400, "Choose a file to upload.");
  if (file.size > rule.max) throw new HttpError(413, `File is too large (max ${Math.round(rule.max / 1e6)} MB).`);
  if (!rule.mimes.includes(file.type)) throw new HttpError(415, `Unsupported file type. Allowed: ${rule.mimes.map((m) => EXT[m]).join(", ")}.`);
  const buf = Buffer.from(await file.arrayBuffer());
  if (!MAGIC[file.type]?.(buf)) throw new HttpError(415, "The file contents don't match its type.");
  const name = `${randomBytes(16).toString("hex")}.${EXT[file.type]}`;
  const dir = path.join(process.cwd(), "data", "uploads"); fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, name), buf);
  await q.run("INSERT INTO files(name,owner_id,kind,original_name,mime,size) VALUES (?,?,?,?,?,?)", name, u.id, kind, file.name.slice(0, 120), file.type, buf.length);
  if (kind === "avatar") await q.run("UPDATE users SET avatar_url=? WHERE id=?", `/api/files/${name}`, u.id);
  if (kind === "resume") await q.run("UPDATE job_seeker_profiles SET resume_file=? WHERE user_id=?", name, u.id);
  return { name, url: `/api/files/${name}`, kind, original: file.name };
});
