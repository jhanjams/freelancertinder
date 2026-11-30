"use client";
import { Filter, X } from "lucide-react";
import { useState } from "react";
import { Button, Chip, Field, Modal, cn } from "@/components/ui";
import { SkillPicker, type SkillOpt } from "@/components/SkillPicker";
import { AVAIL_LABEL, EMPLOYMENT_LABEL, MODE_LABEL } from "@/lib/format";

export type JobFilters = { q: string; category: string; type: string[]; mode: string[]; city: string; maxExp: string; minPay: string; posted: string; urgent: boolean; availability: string; education: string; skills: SkillOpt[]; sort: string };
export const emptyJobFilters: JobFilters = { q: "", category: "", type: [], mode: [], city: "", maxExp: "", minPay: "", posted: "", urgent: false, availability: "", education: "", skills: [], sort: "match" };
export function toQuery(f: JobFilters, extra: Record<string, string> = {}) {
  const p = new URLSearchParams(extra);
  if (f.q) p.set("q", f.q); if (f.category) p.set("category", f.category); if (f.type.length) p.set("type", f.type.join(",")); if (f.mode.length) p.set("mode", f.mode.join(",")); if (f.city) p.set("city", f.city);
  if (f.maxExp) p.set("maxExp", f.maxExp); if (f.minPay) p.set("minPay", f.minPay); if (f.posted) p.set("posted", f.posted); if (f.urgent) p.set("urgent", "1"); if (f.availability) p.set("availability", f.availability); if (f.education) p.set("education", f.education);
  if (f.skills.length) p.set("skills", f.skills.map((s) => s.id).join(",")); if (f.sort) p.set("sort", f.sort); return p.toString();
}
const Multi = ({ options, value, onChange }: { options: Record<string, string>; value: string[]; onChange: (v: string[]) => void }) => (
  <div className="flex flex-wrap gap-2">{Object.entries(options).map(([k, l]) => { const on = value.includes(k); return <button type="button" key={k} aria-pressed={on} onClick={() => onChange(on ? value.filter((x) => x !== k) : [...value, k])} className={cn("rounded-full border px-3 py-1.5 text-xs font-semibold", on ? "border-gold bg-gold/25" : "border-line hover:border-gold/60")}>{l}</button>; })}</div>
);
export const SORTS: Record<string, string> = { match: "Best AI match", recent: "Recently posted", pay: "Highest compensation", nearest: "Nearest location" };

export function JobFilterBar({ value, onApply, categories }: { value: JobFilters; onApply: (f: JobFilters) => void; categories: { id: number; name: string }[] }) {
  const [open, setOpen] = useState(false); const [f, setF] = useState(value); const set = (k: keyof JobFilters, v: any) => setF((s) => ({ ...s, [k]: v }));
  const count = [value.category, value.type.length, value.mode.length, value.city, value.maxExp, value.minPay, value.posted, value.urgent, value.availability, value.education, value.skills.length].filter(Boolean).length;
  return (
    <div className="flex items-center gap-2">
      <form className="min-w-0 flex-1" onSubmit={(e) => { e.preventDefault(); onApply({ ...value, q: f.q }); }}><input className="input" placeholder="Search title, skill or occupation…" value={f.q} onChange={(e) => set("q", e.target.value)} aria-label="Search" /></form>
      <select aria-label="Sort" className="input !w-auto hidden sm:block" value={value.sort} onChange={(e) => { onApply({ ...value, sort: e.target.value }); setF({ ...f, sort: e.target.value }); }}>{Object.entries(SORTS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
      <Button variant="outline" onClick={() => { setF(value); setOpen(true); }} icon={<Filter className="h-4 w-4" />}>Filters{count > 0 && <span className="ml-1 rounded-full bg-gold px-1.5 text-xs text-navy">{count}</span>}</Button>
      {count > 0 && <button className="text-xs font-semibold text-sub underline" onClick={() => { onApply({ ...emptyJobFilters, q: value.q, sort: value.sort }); setF({ ...emptyJobFilters, q: value.q, sort: value.sort }); }}>Clear all</button>}
      <Modal open={open} onClose={() => setOpen(false)} title="Filters" size="lg" footer={<><Button variant="ghost" onClick={() => setF({ ...emptyJobFilters, q: f.q, sort: f.sort })}>Clear all</Button><Button onClick={() => { onApply(f); setOpen(false); }}>Show results</Button></>}>
        <div className="space-y-5">
          <Field label="Sort by"><select className="input" value={f.sort} onChange={(e) => set("sort", e.target.value)}>{Object.entries(SORTS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
          <Field label="Category"><select className="input" value={f.category} onChange={(e) => set("category", e.target.value)}><option value="">All categories</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
          <Field label="Employment type"><Multi options={EMPLOYMENT_LABEL} value={f.type} onChange={(v) => set("type", v)} /></Field>
          <Field label="Work arrangement"><Multi options={{ remote: MODE_LABEL.remote, onsite: MODE_LABEL.onsite, hybrid: MODE_LABEL.hybrid }} value={f.mode} onChange={(v) => set("mode", v)} /></Field>
          <Field label="Skills"><SkillPicker value={f.skills} onChange={(v) => set("skills", v)} allowSuggest={false} placeholder="Filter by skills…" /></Field>
          <div className="grid gap-4 sm:grid-cols-3"><Field label="City / state"><input className="input" value={f.city} onChange={(e) => set("city", e.target.value)} /></Field><Field label="Max experience required (yrs)"><input type="number" min={0} className="input" value={f.maxExp} onChange={(e) => set("maxExp", e.target.value)} /></Field><Field label="Min pay (₹, upper range)"><input type="number" min={0} className="input" value={f.minPay} onChange={(e) => set("minPay", e.target.value)} /></Field></div>
          <div className="grid gap-4 sm:grid-cols-3"><Field label="Date posted"><select className="input" value={f.posted} onChange={(e) => set("posted", e.target.value)}><option value="">Any time</option><option value="1">Last 24 hours</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option></select></Field>
            <Field label="Joining within"><select className="input" value={f.availability} onChange={(e) => set("availability", e.target.value)}><option value="">Any</option>{["immediate", "within_2_weeks", "within_1_month"].map((k) => <option key={k} value={k}>{AVAIL_LABEL[k]}</option>)}</select></Field>
            <Field label="Education / certification"><input className="input" placeholder="e.g. ITI, B.Ed, GNM" value={f.education} onChange={(e) => set("education", e.target.value)} /></Field></div>
          <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={f.urgent} onChange={(e) => set("urgent", e.target.checked)} className="h-4 w-4 accent-[#3CC1B7]" />Urgent openings only</label>
        </div>
      </Modal>
    </div>
  );
}
export function FilterChips({ f, onRemove }: { f: JobFilters; onRemove: (k: keyof JobFilters, v?: any) => void }) {
  const chips: [string, keyof JobFilters, any?][] = [];
  f.type.forEach((t) => chips.push([EMPLOYMENT_LABEL[t], "type", t])); f.mode.forEach((t) => chips.push([MODE_LABEL[t], "mode", t])); f.skills.forEach((s) => chips.push([s.name, "skills", s.id]));
  if (f.city) chips.push([f.city, "city"]); if (f.urgent) chips.push(["Urgent", "urgent"]);
  if (!chips.length) return null;
  return <div className="flex flex-wrap gap-1.5">{chips.map(([l, k, v], i) => <Chip key={i} onRemove={() => onRemove(k, v)}>{l}</Chip>)}</div>;
}
void X;
