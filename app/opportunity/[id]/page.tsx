import Link from "next/link";
import { notFound } from "next/navigation";
import { q } from "@/lib/db";
import { Logo } from "@/components/Logo";
import { payRange, EMPLOYMENT_LABEL, MODE_LABEL } from "@/lib/format";
import { MapPin } from "lucide-react";

export const dynamic = "force-dynamic";
const get = (id: string) => q.get("SELECT j.*, c.name company, c.description company_desc FROM job_listings j LEFT JOIN companies c ON c.id=j.company_id WHERE j.id=? AND j.status='active'", Number(id));
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const j = await get((await params).id); if (!j) return {};
  return { title: `${j.title} · ${j.company} · Pick Me`, description: String(j.description).slice(0, 180), openGraph: { title: `${j.title} — ${j.company}`, description: String(j.description).slice(0, 180) } };
}
export default async function Opportunity({ params }: { params: Promise<{ id: string }> }) {
  const j = await get((await params).id); if (!j) notFound();
  const skills = await q.all("SELECT s.name, r.importance FROM job_required_skills r JOIN skills s ON s.id=r.skill_id WHERE r.job_id=?", j.id);
  return (
    <div><header className="border-b border-line"><div className="container-x flex h-16 items-center justify-between"><Logo /><Link href="/signup?role=talent" className="rounded-xl gold-gradient px-4 py-2 text-sm font-bold text-navy">Apply on Pick Me</Link></div></header>
      <main className="container-x max-w-3xl py-12">
        <p className="text-sm font-bold uppercase tracking-widest text-sub">{j.company}{j.is_demo ? " · sample listing" : ""}</p>
        <h1 className="mt-2 text-4xl font-semibold">{j.title}</h1>
        <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sub"><span>{EMPLOYMENT_LABEL[j.employment_type]}</span><span className="flex items-center gap-1"><MapPin className="h-4 w-4" />{j.work_mode === "remote" ? "Remote" : j.city}</span><span>{MODE_LABEL[j.work_mode]}</span><b className="text-ink">{payRange(j.budget_min, j.budget_max, j.pay_unit, !!j.negotiable)}</b></p>
        <p className="mt-8 whitespace-pre-line leading-relaxed">{j.description}</p>
        {j.deliverables && <><h2 className="mt-8 text-xl font-semibold">What you'll deliver</h2><p className="mt-2 whitespace-pre-line">{j.deliverables}</p></>}
        <h2 className="mt-8 text-xl font-semibold">Skills</h2><div className="mt-3 flex flex-wrap gap-2">{skills.map((s) => <span key={s.name} className="rounded-xl bg-gold/20 px-3 py-1 text-sm font-semibold">{s.name}{s.importance === "preferred" ? " · nice to have" : ""}</span>)}</div>
        <div className="mt-10 rounded-3xl border border-line bg-surface p-6"><p className="font-semibold">Interested?</p><p className="mt-1 text-sm text-sub">Create a free profile, get an AI match score and send a proposal in minutes.</p><Link href="/signup?role=talent" className="mt-4 inline-block rounded-xl gold-gradient px-5 py-3 font-bold text-navy">Apply on Pick Me</Link></div>
      </main></div>
  );
}
