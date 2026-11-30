import { q } from "@/lib/db";
import { route } from "@/lib/http";
export const GET = route(async () => ({ industries: q.all("SELECT name FROM industries ORDER BY name").map((r) => r.name) }));
