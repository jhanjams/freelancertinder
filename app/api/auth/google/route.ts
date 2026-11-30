import { NextResponse } from "next/server";
import { route, HttpError } from "@/lib/http";
import { appBase } from "@/lib/linkedin";
import { supabaseAuthClient, supabaseConfigured } from "@/lib/supabase";

// Step 1 of "Continue with Google": ask Supabase Auth for the Google consent URL and send the browser there.
export const GET = route(async (req) => {
  if (!supabaseConfigured()) throw new HttpError(503, "Google sign-in isn't configured on this server.");
  const role = req.nextUrl.searchParams.get("role") === "recruiter" ? "recruiter" : "talent";
  const supabase = await supabaseAuthClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${appBase(req)}/api/auth/google/callback?role=${role}`, queryParams: { prompt: "select_account" } },
  });
  if (error || !data.url) return NextResponse.redirect(`${appBase(req)}/login?error=${encodeURIComponent("Google sign-in is unavailable right now.")}`);
  return NextResponse.redirect(data.url);
});
