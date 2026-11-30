// SQLite via Node's built-in node:sqlite (no native build step). Schema in db/schema.sql.
import fs from "node:fs";
import path from "node:path";
import { seedAll, ensureAdmin } from "./seed.ts";

type Row = Record<string, any>;
const g = globalThis as any;

function open() {
  const sqlite = (process as any).getBuiltinModule("node:sqlite");
  const file = process.env.DATABASE_PATH || path.join(process.cwd(), "data", "pickme.db");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new sqlite.DatabaseSync(file);
  db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;");
  const schema = fs.readFileSync(path.join(process.cwd(), "db", "schema.sql"), "utf8");
  db.exec(schema);
  for (const sql of ["ALTER TABLE companies ADD COLUMN preferred_fields TEXT", "ALTER TABLE users ADD COLUMN linkedin_url TEXT", "ALTER TABLE users ADD COLUMN linkedin_sub TEXT", "ALTER TABLE users ADD COLUMN public_profile INTEGER NOT NULL DEFAULT 0"]) { try { db.exec(sql); } catch {} } // migration for DBs created before this column
  db.prepare("INSERT OR IGNORE INTO schema_migrations(version) VALUES ('001_initial')").run();
  return db;
}

export function getDb() {
  if (!g.__pickme_db) {
    g.__pickme_db = open();
    const n = g.__pickme_db.prepare("SELECT COUNT(*) c FROM users").get().c;
    if (n === 0) seedAll(g.__pickme_db);
    ensureAdmin(g.__pickme_db);
  }
  return g.__pickme_db;
}

export const q = {
  all<T = Row>(sql: string, ...p: any[]): T[] { return getDb().prepare(sql).all(...p) as T[]; },
  get<T = Row>(sql: string, ...p: any[]): T | undefined { return (getDb().prepare(sql).get(...p) as T) || undefined; },
  run(sql: string, ...p: any[]): { lastInsertRowid: number; changes: number } {
    const r = getDb().prepare(sql).run(...p);
    return { lastInsertRowid: Number(r.lastInsertRowid), changes: Number(r.changes) };
  },
  tx<T>(fn: () => T): T {
    const db = getDb();
    db.exec("BEGIN");
    try { const r = fn(); db.exec("COMMIT"); return r; } catch (e) { db.exec("ROLLBACK"); throw e; }
  },
};

export function setting(key: string, fallback: string) {
  return q.get<{ value: string }>("SELECT value FROM platform_settings WHERE key=?", key)?.value ?? fallback;
}
