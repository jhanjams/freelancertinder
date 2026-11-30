// `npm run seed` — connects to Postgres (DATABASE_URL), applies the schema if missing and seeds if empty.
// `npm run reset-db` drops every app table first (DESTRUCTIVE: confirm with RESET_CONFIRM=yes).
import { q, ready, closeDb } from "../lib/db.ts";
if (process.argv.includes("--reset")) {
  if (process.env.RESET_CONFIRM !== "yes") { console.error("Refusing to wipe the database. Re-run with RESET_CONFIRM=yes to confirm."); process.exit(1); }
  const tables = await q.all<{ tablename: string }>("SELECT tablename FROM pg_tables WHERE schemaname='public'").catch(() => []);
  for (const t of tables) await q.run(`DROP TABLE IF EXISTS public."${t.tablename}" CASCADE`);
}
await ready();
const c = async (t: string) => (await q.get<{ c: number }>(`SELECT COUNT(*) c FROM ${t}`))!.c;
console.log("PICK ME database ready:", { users: await c("users"), skills: await c("skills"), occupations: await c("occupations"), jobs: await c("job_listings"), proposals: await c("proposals"), matches: await c("matches") });
await closeDb();
