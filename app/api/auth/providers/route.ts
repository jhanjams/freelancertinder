import { route } from "@/lib/http";
import { supabaseConfigured } from "@/lib/supabase";
export const GET = route(async () => ({ linkedin: !!(process.env.LINKEDIN_CLIENT_ID && process.env.LINKEDIN_CLIENT_SECRET), google: supabaseConfigured() }));
