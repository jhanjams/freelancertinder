import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { route, HttpError } from "@/lib/http";
import { appBase } from "@/lib/linkedin";

// Step 1 of "Sign in with LinkedIn" (OpenID Connect). Needs LINKEDIN_CLIENT_ID/SECRET — see README.
export const GET = route(async (req) => {
  const id = process.env.LINKEDIN_CLIENT_ID; if (!id || !process.env.LINKEDIN_CLIENT_SECRET) throw new HttpError(503, "LinkedIn sign-in isn't configured on this server.");
  const state = randomBytes(16).toString("hex"); const intent = req.nextUrl.searchParams.get("role") === "recruiter" ? "recruiter" : "talent";
  const url = new URL("https://www.linkedin.com/oauth/v2/authorization");
  url.search = new URLSearchParams({ response_type: "code", client_id: id, redirect_uri: `${appBase(req)}/api/auth/linkedin/callback`, state, scope: "openid profile email" }).toString();
  const res = NextResponse.redirect(url);
  res.cookies.set("pm_li_state", `${state}:${intent}`, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 600 });
  return res;
});
