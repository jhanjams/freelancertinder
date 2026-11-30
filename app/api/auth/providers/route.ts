import { route } from "@/lib/http";
export const GET = route(async () => ({ linkedin: !!(process.env.LINKEDIN_CLIENT_ID && process.env.LINKEDIN_CLIENT_SECRET) }));
