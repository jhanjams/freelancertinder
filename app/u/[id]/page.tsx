import Link from "next/link";
import { notFound } from "next/navigation";
import { q } from "@/lib/db";
import { Logo } from "@/components/Logo";
import { AVAIL_LABEL } from "@/lib/format";
import { MapPin } from "lucide-react";

export const dynamic = "force-dynamic";
// Public freelancer page — ONLY exists when the freelancer switches on "Public profile". No phone, email, documents or pay shown.
const get = (id: string) => q.get("SELECT u.id,u.name,u.avatar_url,u.linkedin_url,p.* FROM users u JOIN job_seeker_profiles p ON p.user_id=u.id WHERE u.id=? AND u.public_profile=1 AND u.status='active'", Number(id));
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) { const t = await get((await params).id); return t ? { title: `${t.name} · Pick Me`, description: t.headline } : {}; }
export default async function PublicProfile({ params }: { params: Promise<{ id: string }> }) {
  const t = await get((await params).id); if (!t) notFound();
  const skills = await q.all("SELECT s.name FROM user_skills us JOIN skills s ON s.id=us.skill_id WHERE us.user_id=? ORDER BY s.name", t.id);
  const work = await q.all("SELECT i.title,i.description FROM portfolio_items i JOIN portfolios pf ON pf.id=i.portfolio_id WHERE pf.user_id=? ORDER BY i.id DESC LIMIT 6", t.id);
  return (
    <div><header className="border-b border-line"><div className="container-x flex h-16 items-center justify-between"><Logo /><Link href="/signup?role=recruiter" className="rounded-xl gold-gradient px-4 py-2 text-sm font-bold text-navy">Hire on Pick Me</Link></div></header>
      <main className="container-x max-w-3xl py-12">
        <p className="text-sm font-bold uppercase tracking-widest text-sub">Freelancer{t.is_demo ? "" : ""}</p><h1 className="mt-2 text-5xl font-semibold">{t.name}</h1><p className="mt-2 text-lg text-sub">{t.headline}</p>
        <p className="mt-3 flex items-center gap-1 text-sm text-sub"><MapPin className="h-4 w-4" />{t.city}, {t.state} · {t.years_experience} yrs · Available {AVAIL_LABEL[t.availability]?.toLowerCase()}</p>
        {t.about && <p className="mt-8 leading-relaxed">{t.about}</p>}
        <h2 className="mt-8 text-xl font-semibold">Skills</h2><div className="mt-3 flex flex-wrap gap-2">{skills.map((s) => <span key={s.name} className="rounded-xl bg-gold/20 px-3 py-1 text-sm font-semibold">{s.name}</span>)}</div>
        {work.length > 0 && <><h2 className="mt-8 text-xl font-semibold">Selected work</h2><div className="mt-3 grid gap-3 sm:grid-cols-2">{work.map((w) => <div key={w.title} className="rounded-2xl border border-line bg-surface p-4"><p className="font-semibold">{w.title}</p><p className="text-sm text-sub">{w.description}</p></div>)}</div></>}
        {t.linkedin_url && <a href={t.linkedin_url} target="_blank" rel="noopener noreferrer me" className="mt-8 inline-block text-sm font-bold underline">View on LinkedIn →</a>}
        <div className="mt-10 rounded-3xl border border-line bg-surface p-6"><p className="font-semibold">Want to work with {t.name.split(" ")[0]}?</p><p className="mt-1 text-sm text-sub">Post a job on Pick Me and swipe right — you'll match when they're interested too.</p><Link href="/signup?role=recruiter" className="mt-4 inline-block rounded-xl gold-gradient px-5 py-3 font-bold text-navy">Hire on Pick Me</Link></div>
      </main></div>
  );
}
