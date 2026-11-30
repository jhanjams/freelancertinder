"use client";
import { Plus, Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/client";
import { Chip, useToast } from "@/components/ui";

export type SkillOpt = { id: number; name: string };
/** Database-backed searchable multi-select with alias matching and custom-skill suggestions. */
export function SkillPicker({ value, onChange, placeholder = "Search skills (e.g. Canva, Welding, Nursing)…", max = 40, allowSuggest = true, categoryId }: { value: SkillOpt[]; onChange: (v: SkillOpt[]) => void; placeholder?: string; max?: number; allowSuggest?: boolean; categoryId?: number | null }) {
  const [term, setTerm] = useState(""); const [open, setOpen] = useState(false); const [results, setResults] = useState<any[]>([]); const [loading, setLoading] = useState(false);
  const wrap = useRef<HTMLDivElement>(null); const toast = useToast();
  useEffect(() => {
    if (!open) return; setLoading(true);
    const t = setTimeout(async () => { try { const r = await api(`/api/skills?q=${encodeURIComponent(term)}&limit=12${categoryId ? `&category=${categoryId}` : ""}`); setResults(r.skills); } finally { setLoading(false); } }, 160);
    return () => clearTimeout(t);
  }, [term, open, categoryId]);
  useEffect(() => { const h = (e: MouseEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); }; document.addEventListener("mousedown", h); return () => document.removeEventListener("mousedown", h); }, []);
  const add = (s: SkillOpt) => { if (value.length >= max) return toast(`You can add up to ${max} skills.`, "info"); if (!value.some((v) => v.id === s.id)) onChange([...value, { id: s.id, name: s.name }]); setTerm(""); };
  const suggest = async () => {
    try { const r = await api("/api/skills", { body: { name: term.trim() } }); add(r.skill); toast(r.existing ? `Added “${r.skill.name}”` : "Added — it will be reviewed by an admin."); } catch (e: any) { toast(e.message, "error"); }
  };
  const exact = results.some((r) => r.name.toLowerCase() === term.trim().toLowerCase());
  return (
    <div ref={wrap} className="relative">
      <div className="mb-2 flex flex-wrap gap-1.5">{value.map((s) => <Chip key={s.id} onRemove={() => onChange(value.filter((v) => v.id !== s.id))}>{s.name}</Chip>)}</div>
      <div className="relative"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-sub" />
        <input className="input pl-9" value={term} placeholder={placeholder} onFocus={() => setOpen(true)} onChange={(e) => { setTerm(e.target.value); setOpen(true); }} role="combobox" aria-expanded={open} aria-autocomplete="list" />
      </div>
      {open && (
        <div className="scroll-thin absolute z-30 mt-1.5 max-h-64 w-full overflow-y-auto rounded-xl border border-line bg-surface p-1 shadow-lift" role="listbox">
          {loading && !results.length && <p className="px-3 py-2 text-sm text-sub">Searching…</p>}
          {results.map((r) => {
            const on = value.some((v) => v.id === r.id);
            return <button type="button" key={r.id} role="option" aria-selected={on} disabled={on} onClick={() => add(r)} className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm hover:bg-gold/15 disabled:opacity-40">
              <span className="font-medium">{r.name}{r.matched_alias && <span className="ml-2 text-xs font-normal text-sub">(also “{r.matched_alias}”)</span>}</span><span className="text-xs text-sub">{r.category}</span></button>;
          })}
          {!loading && !results.length && <p className="px-3 py-2 text-sm text-sub">No matching skills.</p>}
          {allowSuggest && term.trim().length >= 2 && !exact && <button type="button" onClick={suggest} className="mt-1 flex w-full items-center gap-2 rounded-lg border border-dashed border-line px-3 py-2 text-left text-sm font-semibold hover:border-gold"><Plus className="h-4 w-4" />Suggest “{term.trim()}” as a new skill</button>}
        </div>
      )}
    </div>
  );
}
