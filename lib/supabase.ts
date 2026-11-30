import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";

export const supabaseConfigured = () => !!(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

/** Supabase Auth client for route handlers. Only used for the Google OAuth handshake (PKCE verifier lives in a short-lived cookie);
 *  the app's own session (pm_session) is what authorises requests afterwards. */
export async function supabaseAuthClient() {
  const jar = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (list) => { for (const c of list) jar.set(c.name, c.value, c.options); },
    },
  });
}
