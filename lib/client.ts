"use client";
import { useCallback, useEffect, useState } from "react";

export class ApiError extends Error { constructor(message: string, public status: number) { super(message); } }
export async function api<T = any>(url: string, opts: { method?: string; body?: any } = {}): Promise<T> {
  const res = await fetch(url, { method: opts.method || (opts.body ? "POST" : "GET"), headers: opts.body ? { "content-type": "application/json" } : undefined, body: opts.body ? JSON.stringify(opts.body) : undefined });
  let data: any = null; try { data = await res.json(); } catch {}
  if (!res.ok) throw new ApiError(data?.error || "Something went wrong. Please try again.", res.status);
  return data as T;
}
export function useFetch<T = any>(url: string | null, deps: any[] = []) {
  const [data, setData] = useState<T | null>(null); const [loading, setLoading] = useState(!!url); const [error, setError] = useState<string | null>(null);
  const load = useCallback(async (silent = false) => {
    if (!url) return; if (!silent) setLoading(true);
    try { setData(await api<T>(url)); setError(null); } catch (e: any) { setError(e.message); } finally { setLoading(false); }
  }, [url]); // eslint-disable-line
  useEffect(() => { load(); }, [load, ...deps]); // eslint-disable-line
  return { data, loading, error, reload: load, setData };
}
