"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Camera } from "lucide-react";
import { api, useFetch } from "@/lib/client";
import { Avatar, Button, Card, Field, Progress, Skeleton, useToast, cn } from "@/components/ui";
import { uploadFile } from "./PortfolioManager";
import { FieldPicker } from "@/components/FieldPicker";

const SIZES = ["1", "2-10", "11-50", "51-200", "201-500", "500+"];
export function RecruiterProfileForm({ onboarding = false }: { onboarding?: boolean }) {
  const router = useRouter(); const toast = useToast(); const { data, loading, reload } = useFetch<any>("/api/profile/recruiter"); const { data: inds } = useFetch<any>("/api/industries");
  const [f, setF] = useState<any>({ name: "", designation: "", individual: false, companyName: "", industry: "", description: "", location: "", website: "", contactEmail: "", contactPhone: "", size: "", logoUrl: null, preferredFields: "", linkedinUrl: "" }); const [errs, setErrs] = useState<Record<string, string>>({}); const [busy, setBusy] = useState(false); const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { if (!data) return; const c = data.company; setF({ name: data.name, designation: data.designation || "", individual: !!c?.is_individual, companyName: c?.is_individual ? "" : c?.name || "", industry: c?.industry || "", description: c?.description || "", location: c?.location || "", website: c?.website || "", contactEmail: c?.contact_email || "", contactPhone: c?.contact_phone || "", size: c?.size || "", logoUrl: c?.logo_url || null, preferredFields: c?.preferred_fields || "", linkedinUrl: data.linkedinUrl || "" }); }, [data]);
  const set = (k: string, v: any) => setF((s: any) => ({ ...s, [k]: v }));
  const save = async () => {
    const e: Record<string, string> = {};
    if (f.name.trim().length < 2) e.name = "Enter your name"; if (!f.individual && !f.companyName.trim()) e.companyName = "Enter your company or organisation name"; if (f.location.trim().length < 2) e.location = "Add a location";
    if (f.website && !/^https?:\/\//.test(f.website)) e.website = "Website must start with https://"; if (f.contactEmail && !/^\S+@\S+\.\S+$/.test(f.contactEmail)) e.contactEmail = "Enter a valid email";
    setErrs(e); if (Object.keys(e).length) { toast("Please fix the highlighted fields.", "error"); return; }
    setBusy(true);
    try { await api("/api/profile/recruiter", { method: "PUT", body: f }); toast(onboarding ? "Company profile created!" : "Saved"); if (onboarding) { router.push("/recruiter"); router.refresh(); } else reload(); } catch (x: any) { toast(x.message, "error"); } finally { setBusy(false); }
  };
  if (loading) return <div className="space-y-4"><Skeleton className="h-10 w-64" /><Skeleton className="h-96" /></div>;
  return (
    <div>
      {!onboarding && <div className="mb-6 flex flex-wrap items-end justify-between gap-4"><div><h1 className="text-3xl font-extrabold">Company Profile</h1><p className="text-sub">Candidates see this when they view your openings.</p></div><Card className="w-full p-4 sm:w-72"><div className="mb-2 flex justify-between text-sm font-semibold"><span>Completion</span><span>{data?.completion?.pct}%</span></div><Progress value={data?.completion?.pct ?? 0} /></Card></div>}
      <Card className="space-y-5 p-5 sm:p-7">
        <div className="grid grid-cols-2 gap-3">{[[false, "Company / organisation"], [true, "Individual client"]].map(([v, l]: any) => <button key={l} type="button" aria-pressed={f.individual === v} onClick={() => set("individual", v)} className={cn("rounded-2xl border-2 p-3.5 text-left text-sm font-bold", f.individual === v ? "border-gold bg-gold/15" : "border-line")}>{l}<span className="mt-0.5 block text-xs font-normal text-sub">{v ? "Hiring for yourself or your household" : "Startup, business, school, hospital…"}</span></button>)}</div>
        <div className="flex items-center gap-4"><Avatar name={f.companyName || f.name || "Co"} src={f.logoUrl} size={64} className="!rounded-2xl" /><div><input ref={ref} type="file" accept="image/jpeg,image/png,image/webp,image/svg+xml" className="hidden" onChange={async (e) => { const file = e.target.files?.[0]; if (!file) return; try { const r = await uploadFile("logo", file); set("logoUrl", r.url); toast("Logo uploaded — save to apply."); } catch (x: any) { toast(x.message, "error"); } }} /><Button variant="outline" size="sm" icon={<Camera className="h-4 w-4" />} onClick={() => ref.current?.click()}>{f.individual ? "Upload photo" : "Upload logo"}</Button></div></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Your name" error={errs.name}><input className="input" value={f.name} onChange={(e) => set("name", e.target.value)} /></Field>
          <Field label="Your designation"><input className="input" placeholder="Founder, HR Manager, Parent…" value={f.designation} onChange={(e) => set("designation", e.target.value)} /></Field>
          {!f.individual && <Field label="Company name" error={errs.companyName}><input className="input" value={f.companyName} onChange={(e) => set("companyName", e.target.value)} /></Field>}
          <Field label="Industry"><input list="inds" className="input" value={f.industry} onChange={(e) => set("industry", e.target.value)} /><datalist id="inds">{inds?.industries?.map((i: string) => <option key={i} value={i} />)}</datalist></Field>
          <Field label="Location" error={errs.location}><input className="input" placeholder="City, State" value={f.location} onChange={(e) => set("location", e.target.value)} /></Field>
          {!f.individual && <Field label="Company size"><select className="input" value={f.size} onChange={(e) => set("size", e.target.value)}><option value="">Select…</option>{SIZES.map((s) => <option key={s}>{s}</option>)}</select></Field>}
          <Field label="Website" error={errs.website}><input className="input" placeholder="https://" value={f.website} onChange={(e) => set("website", e.target.value)} /></Field>
          <Field label="LinkedIn (profile or company page)"><input className="input" placeholder="https://www.linkedin.com/company/your-company" value={f.linkedinUrl} onChange={(e) => set("linkedinUrl", e.target.value)} /></Field>
          <Field label="Contact email" error={errs.contactEmail}><input className="input" value={f.contactEmail} onChange={(e) => set("contactEmail", e.target.value)} /></Field>
          <Field label="Contact phone"><input className="input" placeholder="+91 …" value={f.contactPhone} onChange={(e) => set("contactPhone", e.target.value)} /></Field>
        </div>
        <Field label="Fields I'm looking to hire for" hint="Pick the kinds of talent you want to meet — e.g. Photographer. Discover Talent then shows only freelancers in these fields to swipe through."><FieldPicker value={f.preferredFields ? f.preferredFields.split(",").filter(Boolean) : []} onChange={(v) => set("preferredFields", v.join(","))} /></Field>
        <Field label="About"><textarea className="input min-h-28" maxLength={1200} value={f.description} onChange={(e) => set("description", e.target.value)} /></Field>
        <div className="flex justify-end"><Button size="lg" loading={busy} onClick={save}>{onboarding ? "Create profile & continue" : "Save changes"}</Button></div>
      </Card>
    </div>
  );
}
