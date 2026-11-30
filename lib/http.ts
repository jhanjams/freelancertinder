import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";

export class HttpError extends Error { constructor(public status: number, message: string) { super(message); } }

type Ctx = { params: Promise<any> };
/** Wraps a route handler: JSON in/out, consistent errors, no stack leaks. */
export function route(fn: (req: NextRequest, ctx: Ctx) => Promise<any>) {
  return async (req: NextRequest, ctx: Ctx) => {
    try {
      const r = await fn(req, ctx);
      return r instanceof Response ? r : NextResponse.json(r ?? { ok: true });
    } catch (e: any) {
      if (e instanceof HttpError) return NextResponse.json({ error: e.message }, { status: e.status });
      if (e instanceof ZodError) return NextResponse.json({ error: e.issues.map((i) => `${i.path.join(".") || "input"}: ${i.message}`).join("; "), issues: e.issues }, { status: 400 });
      if (e?.message?.includes("UNIQUE")) return NextResponse.json({ error: "That already exists." }, { status: 409 });
      console.error("[api]", req.method, req.nextUrl.pathname, e);
      return NextResponse.json({ error: "Something went wrong on our side. Please try again." }, { status: 500 });
    }
  };
}
export async function body<T = any>(req: NextRequest): Promise<T> {
  try { return (await req.json()) as T; } catch { throw new HttpError(400, "Invalid request body."); }
}
export const num = (v: any, d = 0) => { const n = Number(v); return Number.isFinite(n) ? n : d; };
