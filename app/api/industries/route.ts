import { q } from "@/lib/db";
import { route } from "@/lib/http";
export const GET = route(async () => ({ industries: (await q.all("SELECT name FROM industries ORDER BY name")).map((r) => r.name) }));
