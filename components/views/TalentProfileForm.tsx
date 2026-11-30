"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Camera, FileText, Plus, Trash2, Sparkles, Check } from "lucide-react";
import { api, useFetch } from "@/lib/client";
import { Avatar, Badge, Button, Card, Field, Progress, Skeleton, useToast, cn } from "@/components/ui";
import { SkillPicker, type SkillOpt } from "@/components/SkillPicker";
import { PortfolioManager, uploadFile } from "./PortfolioManager";
import { AVAIL_LABEL, EMPLOYMENT_LABEL, MODE_LABEL } from "@/lib/format";

const STEPS = ["Personal", "Professional", "Experience & education", "Skills & preferences", "Portfolio & documents"];
const empty = { linkedinUrl: "", name: "", phone: "", headline: "", about: "", city: "", state: "", country: "India", preferredLocations: "", yearsExperience: 0, languages: "", employmentTypes: [] as string[], expectedAmount: "" as any, expectedUnit: "month", availability: "flexible", workMode: "any", occupationId: null as number | null, occupationName: "", skills: [] as SkillOpt[], experience: [] as any[], education: [] as any[], certifications: [] as any[] };

export function TalentProfileForm({ onboarding = false }: { onboarding?: boolean }) {
  const router = useRouter(); const toast = useToast(); const { data, loading, reload } = useFetch<any>("/api/profile/talent");
  const [f, setF] = useState<typeof empty>(empty); const [step, setStep] = useState(0); const [errs, setErrs] = useState<Record<string, string>>({}); const [busy, setBusy] = useState(false); const [avatar, setAvatar] = useState<string | null>(null);
  const [occTerm, setOccTerm] = useState(""); const [occs, setOccs] = useState<any[]>([]); const [resume, setResume] = useState<string | null>(null); const avRef = useRef<HTMLInputElement>(null); const cvRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!data) return; const p = data.profile;
    setAvatar(p?.avatar || null); setResume(p?.resume_file || null);
    setF({ ...empty, linkedinUrl: p?.linkedin_url || "", name: p?.name || "", phone: p?.phone || "", headline: p?.headline || "", about: p?.about || "", city: p?.city || "", state: p?.state || "", country: p?.country || "India", preferredLocations: p?.preferred_locations || "", yearsExperience: p?.years_experience ?? 0, languages: p?.languages || "", employmentTypes: (p?.employment_types || "").split(",").filter(Boolean), expectedAmount: p?.expected_amount ?? "", expectedUnit: p?.expected_unit || "month", availability: p?.availability || "flexible", workMode: p?.work_mode || "any", occupationId: p?.occupation_id ?? null, occupationName: data.occupation?.name || "", skills: data.skills, experience: data.experience.map((e: any) => ({ title: e.title, employer: e.employer || "", startYear: e.start_year ?? "", endYear: e.end_year ?? "", description: e.description || "" })), education: data.education.map((e: any) => ({ qualification: e.qualification, institution: e.institution || "", field: e.field || "", year: e.year ?? "" })), certifications: data.certifications.map((e: any) => ({ name: e.name, issuer: e.issuer || "", year: e.year ?? "", licenseNo: e.license_no || "" })) });
  }, [data]);
  useEffect(() => { if (occTerm.length < 2) { setOccs([]); return; } const t = setTimeout(async () => { const r = await api(`/api/occupations?q=${encodeURIComponent(occTerm)}&limit=6`); setOccs(r.occupations); }, 180); return () => clearTimeout(t); }, [occTerm]);
  const set = (k: string, v: any) => setF((s) => ({ ...s, [k]: v }));
  const validate = (s: number) => {
    const e: Record<string, string> = {};
    if (s === 0) { if (f.name.trim().length < 2) e.name = "Enter your full name"; if (f.phone && f.phone.replace(/\D/g, "").replace(/^91/, "").length !== 10) e.phone = "Enter a 10-digit Indian mobile number"; if (!f.city.trim()) e.city = "Enter your city"; if (!f.state.trim()) e.state = "Enter your state"; }
    if (s === 1) { if (!f.occupationId) e.occupation = "Choose the field you work in so clients can find you"; if (f.headline.trim().length < 3) e.headline = "Add a short headline, e.g. “Electrician · 8 years”"; }
    if (s === 3 && f.skills.length < 1) e.skills = "Add at least one skill";
    setErrs(e); return !Object.keys(e).length;
  };
  const save = async (finish = false) => {
    for (let s = 0; s <= 3; s++) if (!validate(s)) { setStep(s); toast("Please fix the highlighted fields.", "error"); return; }
    setBusy(true);
    try {
      const body = { ...f, expectedAmount: f.expectedAmount === "" ? null : Number(f.expectedAmount), skillIds: f.skills.map((s) => s.id), yearsExperience: Number(f.yearsExperience) || 0, experience: f.experience.filter((e) => e.title?.trim()).map((e) => ({ ...e, startYear: e.startYear === "" ? null : Number(e.startYear), endYear: e.endYear === "" ? null : Number(e.endYear) })), education: f.education.filter((e) => e.qualification?.trim()).map((e) => ({ ...e, year: e.year === "" ? null : Number(e.year) })), certifications: f.certifications.filter((e) => e.name?.trim()).map((e) => ({ ...e, year: e.year === "" ? null : Number(e.year) })) };
      await api("/api/profile/talent", { method: "PUT", body });
      toast(finish && onboarding ? "Profile created — let's find you opportunities!" : "Profile saved");
      if (finish && onboarding) { router.push("/talent/discover"); router.refresh(); } else reload();
    } catch (x: any) { toast(x.message, "error"); } finally { setBusy(false); }
  };
  const up = async (kind: "avatar" | "resume", file?: File) => { if (!file) return; try { const r = await uploadFile(kind, file); if (kind === "avatar") setAvatar(r.url); else setResume(r.name); toast(kind === "avatar" ? "Photo updated" : "CV uploaded"); } catch (x: any) { toast(x.message, "error"); } };
  if (loading) return <div className="space-y-4"><Skeleton className="h-10 w-64" /><Skeleton className="h-64" /></div>;
  const completion = data?.completion?.pct ?? 0;
  const L = <T extends any>(k: "experience" | "education" | "certifications", blank: T) => ({ add: () => set(k, [...(f as any)[k], blank]), del: (i: number) => set(k, (f as any)[k].filter((_: any, x: number) => x !== i)), upd: (i: number, key: string, v: any) => set(k, (f as any)[k].map((r: any, x: number) => (x === i ? { ...r, [key]: v } : r))) });
  const ex = L("experience", { title: "", employer: "", startYear: "", endYear: "", description: "" }), ed = L("education", { qualification: "", institution: "", field: "", year: "" }), ce = L("certifications", { name: "", issuer: "", year: "", licenseNo: "" });
  return (
    <div>
      {!onboarding && <div className="mb-6 flex flex-wrap items-end justify-between gap-4"><div><h1 className="text-3xl font-extrabold">My Profile</h1><p className="text-sub">Keep this up to date — it powers your match scores.</p></div><Card className="w-full p-4 sm:w-72"><div className="mb-2 flex justify-between text-sm font-semibold"><span>Profile completion</span><span>{completion}%</span></div><Progress value={completion} />{data?.completion?.missing?.length > 0 && <p className="mt-2 text-xs text-sub">Next: {data.completion.missing[0]}</p>}</Card></div>}
      <div className="scroll-thin mb-6 flex gap-2 overflow-x-auto pb-1" role="tablist">{STEPS.map((s, i) => <button key={s} role="tab" aria-selected={step === i} onClick={() => { if (onboarding && i > step && !validate(step)) return; setStep(i); }} className={cn("flex items-center gap-2 whitespace-nowrap rounded-full border px-3.5 py-2 text-sm font-semibold transition", step === i ? "border-gold bg-gold/25" : "border-line hover:border-gold/60")}><span className={cn("flex h-5 w-5 items-center justify-center rounded-full text-[11px]", step > i ? "bg-gold text-navy" : "bg-ink/10")}>{step > i ? <Check className="h-3 w-3" /> : i + 1}</span>{s}</button>)}</div>
      <Card className="p-5 sm:p-7">
        {step === 0 && <div className="space-y-5">
          <div className="flex items-center gap-4"><Avatar name={f.name || "You"} src={avatar} size={72} /><div><input ref={avRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => up("avatar", e.target.files?.[0])} /><Button variant="outline" size="sm" icon={<Camera className="h-4 w-4" />} onClick={() => avRef.current?.click()}>Upload photo</Button><p className="mt-1 text-xs text-sub">Optional · JPG/PNG/WebP up to 3 MB</p></div></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name" error={errs.name}><input className="input" value={f.name} onChange={(e) => set("name", e.target.value)} /></Field>
            <Field label="Phone (private)" error={errs.phone} hint="Only shown to matched recruiters if you allow it in Settings."><input className="input" inputMode="tel" placeholder="+91 98765 43210" value={f.phone} onChange={(e) => set("phone", e.target.value)} /></Field>
            <Field label="Current city" error={errs.city}><input className="input" value={f.city} onChange={(e) => set("city", e.target.value)} /></Field>
            <Field label="State" error={errs.state}><input className="input" value={f.state} onChange={(e) => set("state", e.target.value)} /></Field>
            <Field label="LinkedIn profile (optional)" hint="Recruiters can open it from your profile. Use the link to your profile."><input className="input" placeholder="https://www.linkedin.com/in/your-name" value={f.linkedinUrl} onChange={(e) => set("linkedinUrl", e.target.value)} /></Field>
            <Field label="Country"><input className="input" value={f.country} onChange={(e) => set("country", e.target.value)} /></Field>
            <Field label="Preferred working locations" hint="Comma separated cities"><input className="input" placeholder="Pune, Mumbai" value={f.preferredLocations} onChange={(e) => set("preferredLocations", e.target.value)} /></Field>
          </div></div>}
        {step === 1 && <div className="space-y-5">
          <Field label="Professional headline" error={errs.headline}><input className="input" placeholder="e.g. Electrician · wiring & panels, 8 years" value={f.headline} onChange={(e) => set("headline", e.target.value)} maxLength={120} /></Field>
          <Field label="About me" hint="No degree? Describe your practical experience and the work you're proud of."><textarea className="input min-h-28" value={f.about} onChange={(e) => set("about", e.target.value)} maxLength={1200} /></Field>
          <Field label="Your field — what do you do?" error={errs.occupation} hint="Clients choose the fields they want to hire for, so pick yours: e.g. “photographer”, “nanny”, “UI designer”.">
            <div className="relative"><input className="input" value={f.occupationId ? f.occupationName : occTerm} onChange={(e) => { set("occupationId", null); set("occupationName", ""); setOccTerm(e.target.value); }} placeholder="Start typing an occupation…" />
              {occs.length > 0 && !f.occupationId && <div className="absolute z-20 mt-1 w-full rounded-xl border border-line bg-surface p-1 shadow-lift">{occs.map((o) => <button key={o.id} type="button" className="flex w-full flex-col rounded-lg px-3 py-2 text-left text-sm hover:bg-gold/15" onClick={() => { setF((s) => ({ ...s, occupationId: o.id, occupationName: o.name, skills: [...s.skills, ...o.skills.filter((k: any) => !s.skills.some((x) => x.id === k.id))].slice(0, 40) })); setOccs([]); toast(`Added typical ${o.name} skills — remove any that don't apply.`, "info"); }}><span className="font-semibold">{o.name}</span><span className="text-xs text-sub">{o.category}{o.degree_required ? " · degree usually required" : " · practical experience welcome"}</span></button>)}</div>}</div></Field>
          <div className="grid gap-4 sm:grid-cols-2"><Field label="Years of experience"><input type="number" min={0} max={60} step={0.5} className="input" value={f.yearsExperience} onChange={(e) => set("yearsExperience", e.target.value)} /></Field>
            <Field label="Languages spoken" hint="Comma separated"><input className="input" placeholder="Hindi, English, Telugu" value={f.languages} onChange={(e) => set("languages", e.target.value)} /></Field></div></div>}
        {step === 2 && <div className="space-y-8">
          {([["Work history", "experience", ex, [["title", "Role / title"], ["employer", "Employer / client"], ["startYear", "From (year)"], ["endYear", "To (year)"]]], ["Education & qualifications", "education", ed, [["qualification", "Qualification (or practical training)"], ["institution", "Institution"], ["field", "Field"], ["year", "Year"]]], ["Certifications & licences", "certifications", ce, [["name", "Certificate / licence"], ["issuer", "Issued by"], ["year", "Year"], ["licenseNo", "Licence / reg. no. (private)"]]]] as any[]).map(([title, key, h, fields]) => (
            <section key={key}><div className="mb-3 flex items-center justify-between"><h3 className="font-bold">{title}</h3><Button variant="outline" size="sm" icon={<Plus className="h-4 w-4" />} onClick={h.add}>Add</Button></div>
              {key === "education" && <p className="mb-3 text-xs text-sub">No formal degree? Add practical training or write “Practical experience”.</p>}
              {(f as any)[key].length === 0 && <p className="rounded-xl border border-dashed border-line p-4 text-center text-sm text-sub">Nothing added yet.</p>}
              <div className="space-y-3">{(f as any)[key].map((row: any, i: number) => <div key={i} className="relative grid gap-3 rounded-xl border border-line p-4 sm:grid-cols-2"><button aria-label="Remove" onClick={() => h.del(i)} className="absolute right-2 top-2 rounded-lg p-1.5 text-rose-600 hover:bg-rose-500/10"><Trash2 className="h-4 w-4" /></button>{fields.map(([k, label]: any) => <Field key={k} label={label}><input className="input" value={row[k] ?? ""} onChange={(e) => h.upd(i, k, e.target.value)} /></Field>)}</div>)}</div>
              {key === "certifications" && <p className="mt-2 text-xs text-sub">PICK ME does not independently verify credentials. Regulated roles can request manual verification in Settings.</p>}</section>))}</div>}
        {step === 3 && <div className="space-y-6">
          <Field label="Your skills" error={errs.skills} hint="Searchable library — aliases like “JS” → JavaScript work too."><SkillPicker value={f.skills} onChange={(v) => set("skills", v)} /></Field>
          <div className="grid gap-4 sm:grid-cols-3"><Field label="Expected pay (₹)"><input type="number" min={0} className="input" value={f.expectedAmount} onChange={(e) => set("expectedAmount", e.target.value)} /></Field>
            <Field label="Per"><select className="input" value={f.expectedUnit} onChange={(e) => set("expectedUnit", e.target.value)}><option value="hour">Hour</option><option value="day">Day</option><option value="month">Month</option><option value="project">Project (fixed)</option></select></Field>
            <Field label="Availability"><select className="input" value={f.availability} onChange={(e) => set("availability", e.target.value)}>{Object.entries(AVAIL_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field></div>
          <Field label="Work arrangement"><div className="flex flex-wrap gap-2">{Object.entries(MODE_LABEL).map(([k, v]) => <button key={k} type="button" aria-pressed={f.workMode === k} onClick={() => set("workMode", k)} className={cn("rounded-full border px-4 py-2 text-sm font-semibold", f.workMode === k ? "border-gold bg-gold/25" : "border-line")}>{v}</button>)}</div></Field>
          <Field label="Preferred employment types"><div className="flex flex-wrap gap-2">{Object.entries(EMPLOYMENT_LABEL).map(([k, v]) => { const on = f.employmentTypes.includes(k); return <button key={k} type="button" aria-pressed={on} onClick={() => set("employmentTypes", on ? f.employmentTypes.filter((x) => x !== k) : [...f.employmentTypes, k])} className={cn("rounded-full border px-3.5 py-1.5 text-sm font-semibold", on ? "border-gold bg-gold/25" : "border-line")}>{v}</button>; })}</div></Field></div>}
        {step === 4 && <div className="space-y-7">
          <section><h3 className="mb-1 font-bold">CV / résumé (PDF)</h3><p className="mb-3 text-sm text-sub">Optional. Private — only recruiters you apply to or match with can open it.</p>
            <input ref={cvRef} type="file" accept="application/pdf" className="hidden" onChange={(e) => up("resume", e.target.files?.[0])} />
            <div className="flex flex-wrap items-center gap-3"><Button variant="outline" icon={<FileText className="h-4 w-4" />} onClick={() => cvRef.current?.click()}>{resume ? "Replace CV" : "Upload CV"}</Button>{resume && <Badge tone="green"><Check className="h-3 w-3" />CV on file</Badge>}</div></section>
          <section><h3 className="mb-3 font-bold">Portfolio & work samples</h3><PortfolioManager compact /></section></div>}
      </Card>
      <div className="mt-6 flex items-center justify-between">
        <Button variant="ghost" icon={<ArrowLeft className="h-4 w-4" />} disabled={step === 0} onClick={() => setStep(step - 1)}>Back</Button>
        <div className="flex gap-2">
          {!onboarding && <Button variant="outline" loading={busy} onClick={() => save(false)}>Save changes</Button>}
          {step < STEPS.length - 1 ? <Button onClick={() => { if (validate(step)) setStep(step + 1); }}>Next<ArrowRight className="h-4 w-4" /></Button> : <Button loading={busy} onClick={() => save(true)} icon={<Sparkles className="h-4 w-4" />}>{onboarding ? "Finish & discover" : "Save profile"}</Button>}
        </div>
      </div>
    </div>
  );
}
