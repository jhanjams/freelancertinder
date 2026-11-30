import Link from "next/link";
import { q } from "@/lib/db";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { payRange, EMPLOYMENT_LABEL } from "@/lib/format";
import { MapPin, Search } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "Explore · PICK ME" };
export default async function Explore({ searchParams }: { searchParams: Promise<{ q?: string; category?: string }> }) {
  const sp = await searchParams; const term = (sp.q || "").trim(); const cat = Number(sp.category) || 0;
  const like = `%${term}%`;
  const jobs = await q.all(`SELECT j.*, c.name company FROM job_listings j LEFT JOIN companies c ON c.id=j.company_id WHERE j.status='active' ${cat ? "AND j.category_id=?" : ""} AND (j.title LIKE ? OR j.occupation_text LIKE ? OR EXISTS (SELECT 1 FROM job_required_skills r JOIN skills s ON s.id=r.skill_id WHERE r.job_id=j.id AND s.name LIKE ?)) ORDER BY j.created_at DESC LIMIT 30`, ...(cat ? [cat] : []), like, like, like);
  const occs = term ? await q.all(`SELECT DISTINCT o.name, o.subcategory FROM occupations o WHERE o.name LIKE ? OR EXISTS (SELECT 1 FROM occupation_aliases a WHERE a.occupation_id=o.id AND a.alias LIKE ?) LIMIT 8`, like, like) : [];
  const cats = await q.all("SELECT id,name FROM skill_categories WHERE active=1 ORDER BY name");
  return (
    <div>
      <header className="border-b border-line"><div className="container-x flex h-16 items-center justify-between"><Logo /><div className="flex items-center gap-3"><ThemeToggle /><Link href="/login" className="text-sm font-semibold">Sign in</Link><Link href="/signup" className="rounded-xl gold-gradient px-4 py-2 text-sm font-bold text-navy">Get started</Link></div></div></header>
      <main className="container-x py-10">
        <h1 className="text-3xl font-extrabold sm:text-4xl">Explore opportunities</h1><p className="mt-2 text-sub">A public preview of sample opportunities. Sign up to swipe, get AI match scores and apply.</p>
        <form className="mt-6 flex gap-2" action="/explore"><div className="relative flex-1"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-sub" /><input name="q" defaultValue={term} placeholder="Search by job title, occupation or skill — e.g. electrician, nanny, Canva" className="input pl-9" aria-label="Search" /></div>{cat ? <input type="hidden" name="category" value={cat} /> : null}<button className="rounded-xl gold-gradient px-5 font-bold text-navy">Search</button></form>
        <div className="scroll-thin mt-4 flex gap-2 overflow-x-auto pb-2"><Link href="/explore" className={`whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-semibold ${!cat ? "border-gold bg-gold/20" : "border-line"}`}>All</Link>{cats.map((c) => <Link key={c.id} href={`/explore?category=${c.id}`} className={`whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-semibold ${cat === c.id ? "border-gold bg-gold/20" : "border-line hover:border-gold"}`}>{c.name}</Link>)}</div>
        {occs.length > 0 && <p className="mt-4 text-sm text-sub">Matching occupations: {occs.map((o) => o.name).join(" · ")}</p>}
        <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {jobs.map((j) => (
            <article key={j.id} className="card p-5"><div className="flex items-start justify-between gap-2"><div><h2 className="font-bold leading-snug">{j.title}</h2><p className="text-sm text-sub">{j.company}</p></div>{j.is_demo ? <span className="rounded-full bg-gold/25 px-2 py-0.5 text-[10px] font-bold">SAMPLE</span> : null}</div>
              <p className="mt-3 text-sm font-semibold">{payRange(j.budget_min, j.budget_max, j.pay_unit, !!j.negotiable)}</p>
              <p className="mt-1 flex items-center gap-1 text-xs text-sub"><MapPin className="h-3.5 w-3.5" />{j.work_mode === "remote" ? "Remote" : j.city} · {EMPLOYMENT_LABEL[j.employment_type]}</p>
              <Link href="/signup?role=talent" className="mt-4 inline-block text-sm font-bold text-ink hover:underline">Sign up to apply →</Link></article>
          ))}
          {!jobs.length && <p className="col-span-full rounded-2xl border border-dashed border-line p-10 text-center text-sub">No opportunities match that search yet. Try a broader term or clear the category.</p>}
        </div>
      </main>
    </div>
  );
}
