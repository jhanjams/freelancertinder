"use client";
import { Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { api, useFetch } from "@/lib/client";
import { Chip, cn } from "@/components/ui";

/** Pick the fields (categories like "Design & Creative", or specific occupations like "Photographer") a client hires for.
 *  Tokens: "c:<categoryId>" / "o:<occupationId>". */
export function FieldPicker({ value, onChange, compact = false }: { value: string[]; onChange: (v: string[]) => void; compact?: boolean }) {
  const { data: cats } = useFetch<any>("/api/skills?limit=1&withCategories=1");
  const [names, setNames] = useState<Record<string, string>>({}); const [term, setTerm] = useState(""); const [res, setRes] = useState<any[]>([]); const wrap = useRef<HTMLDivElement>(null);
  useEffect(() => { // resolve labels for tokens
    value.forEach(async (t) => {
      if (names[t]) return;
      if (t[0] === "c") { const c = cats?.categories?.find((x: any) => x.id === Number(t.slice(2))); if (c) setNames((n) => ({ ...n, [t]: c.name })); }
      else { const r = await api(`/api/occupations?id=${t.slice(2)}`).catch(() => null); if (r?.occupation) setNames((n) => ({ ...n, [t]: r.occupation.name })); }
    });
  }, [value, cats]); // eslint-disable-line
  useEffect(() => { if (term.length < 2) { setRes([]); return; } const t = setTimeout(async () => setRes((await api(`/api/occupations?q=${encodeURIComponent(term)}&limit=6`)).occupations), 160); return () => clearTimeout(t); }, [term]);
  const toggle = (t: string) => onChange(value.includes(t) ? value.filter((x) => x !== t) : [...value, t]);
  return (
    <div ref={wrap} className="space-y-3">
      <div className="flex flex-wrap gap-1.5">{value.map((t) => <Chip key={t} tone="match" onRemove={() => toggle(t)}>{names[t] || "…"}</Chip>)}{!value.length && <span className="text-xs text-sub">No field chosen yet</span>}</div>
      <div className="relative"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-sub" />
        <input className="input pl-9" placeholder="Search a field or role — photography, nanny, electrician…" value={term} onChange={(e) => setTerm(e.target.value)} aria-label="Search fields" />
        {res.length > 0 && <div className="absolute z-20 mt-1 w-full rounded-2xl border border-line bg-surface p-1 shadow-lift">{res.map((o) => <button key={o.id} type="button" onClick={() => { toggle("o:" + o.id); setNames((n) => ({ ...n, ["o:" + o.id]: o.name })); setTerm(""); setRes([]); }} className="flex w-full flex-col rounded-xl px-3 py-2 text-left text-sm hover:bg-gold/20"><span className="font-semibold">{o.name}</span><span className="text-xs text-sub">{o.category}</span></button>)}</div>}</div>
      {!compact && <div className="flex flex-wrap gap-1.5">{cats?.categories?.map((c: any) => { const t = "c:" + c.id; const on = value.includes(t); return <button type="button" key={c.id} aria-pressed={on} onClick={() => toggle(t)} className={cn("rounded-full border px-3 py-1.5 text-xs font-semibold", on ? "border-gold bg-gold/40" : "border-line hover:border-gold")}>{c.name}</button>; })}</div>}
    </div>
  );
}
