"use client";
import { useCallback, useEffect, useState } from "react";

export class ApiError extends Error { constructor(message: string, public status: number) { super(message); } }
// Responses are cached in memory so going back to a page shows its last data instantly while a fresh copy loads in the background.
const cache = new Map<string, any>();
export const clearApiCache = () => cache.clear();
export async function api<T = any>(url: string, opts: { method?: string; body?: any } = {}): Promise<T> {
  const method = opts.method || (opts.body ? "POST" : "GET");
  const res = await fetch(url, { method, headers: opts.body ? { "content-type": "application/json" } : undefined, body: opts.body ? JSON.stringify(opts.body) : undefined });
  let data: any = null; try { data = await res.json(); } catch {}
  if (!res.ok) throw new ApiError(data?.error || "Something went wrong. Please try again.", res.status);
  if (method !== "GET" && url.startsWith("/api/auth/")) cache.clear(); // signing in/out switches user: never show the previous user's data
  return data as T;
}
export function useFetch<T = any>(url: string | null, deps: any[] = []) {
  const [data, setData] = useState<T | null>(() => (url && cache.has(url) ? cache.get(url) : null)); const [loading, setLoading] = useState(!!url && !cache.has(url)); const [error, setError] = useState<string | null>(null);
  const load = useCallback(async (silent = false) => {
    if (!url) return; if (!silent && !cache.has(url)) setLoading(true);
    try { const d = await api<T>(url); cache.set(url, d); setData(d); setError(null); } catch (e: any) { setError(e.message); } finally { setLoading(false); }
  }, [url]); // eslint-disable-line
  useEffect(() => { if (url && cache.has(url)) { setData(cache.get(url)); setLoading(false); } load(true); }, [load, ...deps]); // eslint-disable-line
  return { data, loading, error, reload: load, setData };
}
