// PostgreSQL (Supabase) data layer. Schema in db/schema.pg.sql.
// The app's SQL was written for SQLite; `toPg()` translates the few dialect differences so call sites stay readable:
//   ? placeholders, datetime('now'[,mod]), INSERT OR IGNORE/REPLACE, LIKE (case-insensitive), group_concat, lastInsertRowid.
import fs from "node:fs";
import path from "node:path";
import { AsyncLocalStorage } from "node:async_hooks";
import pg from "pg";
import { seedAll, ensureAdmin } from "./seed.ts";

type Row = Record<string, any>;
export type Exec = {
  all<T = Row>(sql: string, ...p: any[]): Promise<T[]>;
  get<T = Row>(sql: string, ...p: any[]): Promise<T | undefined>;
  run(sql: string, ...p: any[]): Promise<{ lastInsertRowid: number; changes: number }>;
};
const g = globalThis as any;

// COUNT()/SUM() come back as bigint/numeric strings by default; the app expects JS numbers.
pg.types.setTypeParser(20, (v: string) => Number(v));
pg.types.setTypeParser(1700, (v: string) => Number(v));

const NOW_FMT = `'YYYY-MM-DD HH24:MI:SS'`;
const nowExpr = (interval?: string) => `to_char((now()${interval ? ` + ${interval}` : ""}) at time zone 'utc', ${NOW_FMT})`;

const CONFLICT: Record<string, string> = {
  platform_settings: "ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value",
  job_required_skills: "ON CONFLICT (job_id, skill_id) DO UPDATE SET importance=EXCLUDED.importance, mandatory=EXCLUDED.mandatory",
};

let idTables: Set<string> | null = null;
function tablesWithId() {
  if (!idTables) {
    const schema = fs.readFileSync(path.join(process.cwd(), "db", "schema.pg.sql"), "utf8");
    idTables = new Set([...schema.matchAll(/CREATE TABLE IF NOT EXISTS (\w+)\s*\(\s*id SERIAL/g)].map((m) => m[1]));
  }
  return idTables;
}

const cache = new Map<string, { text: string; insertsWithId: boolean }>();
export function toPg(sql: string): { text: string; insertsWithId: boolean } {
  const hit = cache.get(sql);
  if (hit) return hit;
  let s = sql;
  // datetime('now') / datetime('now', '+1 hour') / datetime('now', ?)
  s = s.replace(/datetime\(\s*'now'\s*,\s*'([^']+)'\s*\)/gi, (_m, mod) => nowExpr(`interval '${mod}'`));
  s = s.replace(/datetime\(\s*'now'\s*,\s*\?\s*\)/gi, () => nowExpr(`(?)::interval`));
  s = s.replace(/datetime\(\s*'now'\s*\)/gi, () => nowExpr());
  s = s.replace(/\bdate\(\s*'now'\s*,\s*\?\s*\)/gi, () => `to_char((now() + (?)::interval) at time zone 'utc', 'YYYY-MM-DD')`);
  s = s.replace(/\bdate\(\s*'now'\s*,\s*'([^']+)'\s*\)/gi, (_m, mod) => `to_char((now() + interval '${mod}') at time zone 'utc', 'YYYY-MM-DD')`);
  s = s.replace(/\bdate\(\s*'now'\s*\)/gi, () => `to_char(now() at time zone 'utc', 'YYYY-MM-DD')`);
  s = s.replace(/\bgroup_concat\(\s*([^(),]+?)\s*,\s*('[^']*')\s*\)/gi, "string_agg(($1)::text, $2)");
  s = s.replace(/\bgroup_concat\(\s*([^(),]+?)\s*\)/gi, "string_agg(($1)::text, ',')");
  s = s.replace(/\bifnull\(/gi, "COALESCE(");
  s = s.replace(/\bLIKE\b/g, "ILIKE");
  let tail = "";
  let m: RegExpMatchArray | null;
  if ((m = s.match(/^\s*INSERT\s+OR\s+IGNORE\s+INTO\b/i))) { s = s.replace(/INSERT\s+OR\s+IGNORE\s+INTO/i, "INSERT INTO"); tail = " ON CONFLICT DO NOTHING"; }
  else if ((m = s.match(/^\s*INSERT\s+OR\s+REPLACE\s+INTO\s+(\w+)/i))) { if (!CONFLICT[m[1]]) throw new Error("No conflict rule for REPLACE into " + m[1]); tail = " " + CONFLICT[m[1]]; s = s.replace(/INSERT\s+OR\s+REPLACE\s+INTO/i, "INSERT INTO"); }
  s += tail;
  let insertsWithId = false;
  const ins = s.match(/^\s*INSERT\s+INTO\s+(\w+)/i);
  if (ins && tablesWithId().has(ins[1]) && !/\bRETURNING\b/i.test(s)) { s += " RETURNING id"; insertsWithId = true; }
  // ? -> $1, $2 … (skipping anything inside '…' string literals)
  let out = "", n = 0, inStr = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === "'") inStr = !inStr;
    out += c === "?" && !inStr ? "$" + ++n : c;
  }
  const r = { text: out, insertsWithId };
  cache.set(sql, r);
  return r;
}

const SQL_LOG = !!process.env.PM_SQL_LOG; // PM_SQL_LOG=1 prints every query + timing (for profiling)
const txStore = new AsyncLocalStorage<pg.PoolClient>();
const initStore = new AsyncLocalStorage<boolean>(); // true while init()/seeding runs, so its own queries don't wait on init

function pool(): pg.Pool {
  if (!g.__pickme_pool) {
    if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set (see .env.example).");
    g.__pickme_pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false }, max: process.env.VERCEL ? 3 : 8, idleTimeoutMillis: process.env.VERCEL ? 20000 : 120000, keepAlive: true });
    g.__pickme_pool.on("error", (e: Error) => console.error("[pg pool]", e.message));
  }
  return g.__pickme_pool;
}

function api(wait: boolean): Exec & { tx<T>(fn: () => Promise<T>): Promise<T> } {
  const runner = async (sql: string, p: any[]) => {
    if (wait && !initStore.getStore()) await ready();
    const { text, insertsWithId } = toPg(sql);
    const target: pg.Pool | pg.PoolClient = txStore.getStore() ?? pool();
    const t0 = SQL_LOG ? Date.now() : 0;
    const r = await target.query(text, p.map((v) => (v === undefined ? null : v)));
    if (SQL_LOG) console.log(`[sql] ${Date.now() - t0}ms ${text.replace(/\s+/g, " ").slice(0, 90)}`);
    return { r, insertsWithId };
  };
  return {
    async all<T = Row>(sql: string, ...p: any[]) { return (await runner(sql, p)).r.rows as T[]; },
    async get<T = Row>(sql: string, ...p: any[]) { return ((await runner(sql, p)).r.rows[0] as T) || undefined; },
    async run(sql: string, ...p: any[]) {
      const { r, insertsWithId } = await runner(sql, p);
      return { lastInsertRowid: insertsWithId && r.rows[0] ? Number(r.rows[0].id) : 0, changes: r.rowCount ?? 0 };
    },
    async tx<T>(fn: () => Promise<T>): Promise<T> {
      if (wait && !initStore.getStore()) await ready();
      if (txStore.getStore()) return fn(); // already inside a transaction
      const client = await pool().connect();
      try {
        await client.query("BEGIN");
        const r = await txStore.run(client, fn);
        await client.query("COMMIT");
        return r;
      } catch (e) { await client.query("ROLLBACK").catch(() => {}); throw e; }
      finally { client.release(); }
    },
  };
}

/** Raw executor used by seeding (does not wait for init, which would deadlock). */
const raw = api(false);

async function init() {
  const p = pool();
  // Fast path (every normal start): schema and data already there -> no lock, no pool starvation.
  const has = (await p.query("SELECT to_regclass('public.users') AS t")).rows[0].t;
  const n = has ? (await p.query("SELECT COUNT(*)::int c FROM users")).rows[0].c : 0;
  if (!n) {
    // First-ever start: one process creates schema + seeds. The lock lives on its own connection (outside the pool)
    // so waiters can never starve the pool, and it is released automatically if that process dies.
    const lock = new pg.Client({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
    await lock.connect();
    try {
      await lock.query("SELECT pg_advisory_lock(727275)");
      await initStore.run(true, async () => {
        if (!(await p.query("SELECT to_regclass('public.users') AS t")).rows[0].t) await p.query(fs.readFileSync(path.join(process.cwd(), "db", "schema.pg.sql"), "utf8"));
        await p.query("INSERT INTO schema_migrations(version) VALUES ('001_initial') ON CONFLICT DO NOTHING");
        const again = (await p.query("SELECT COUNT(*)::int c FROM users")).rows[0].c; // another process may have seeded while we waited
        // Seed in ONE transaction: all-or-nothing, and far faster than a commit per statement over the network.
        if (again === 0) await raw.tx(() => seedAll(raw));
      });
    } finally { await lock.end().catch(() => {}); }
  }
  try { await initStore.run(true, () => ensureAdmin(raw)); } catch (e: any) { if (e?.code !== "23505") throw e; } // lost a race to create the admin: fine
}
/** Resolves once the schema exists and seed/admin provisioning has run (once per process). */
export async function ready(): Promise<void> {
  if (!g.__pickme_ready) g.__pickme_ready = await init().catch((e) => { g.__pickme_ready = null; throw e; });
  return g.__pickme_ready;
}

export const q = api(true);

export async function setting(key: string, fallback: string) {
  return (await q.get<{ value: string }>("SELECT value FROM platform_settings WHERE key=?", key))?.value ?? fallback;
}

export async function closeDb() { await pool().end(); g.__pickme_pool = null; g.__pickme_ready = null; }
