// `npm run seed` — opens the DB (creating schema) and seeds if empty. `npm run reset-db` wipes first.
import { getDb } from "../lib/db.ts";
const db = getDb();
const c = (t: string) => db.prepare(`SELECT COUNT(*) c FROM ${t}`).get().c;
console.log("PICK ME database ready:", { users: c("users"), skills: c("skills"), occupations: c("occupations"), jobs: c("job_listings"), proposals: c("proposals"), matches: c("matches") });
