import Link from "next/link";
import { ArrowRight, BrainCircuit, Briefcase, CheckCircle2, Handshake, Heart, MessageCircle, Search, ShieldCheck, Sparkles, Star, Users, Wand2, Zap } from "lucide-react";
import { getUser } from "@/lib/auth";
import { q } from "@/lib/db";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { HeroPreview, Reveal } from "@/components/LandingParts";
import { MatchRing } from "@/components/ui";

export const dynamic = "force-dynamic";
const CATEGORY_ICON = "🛠️";
export default async function Home() {
  const user = await getUser();
  const dash = user ? (user.isAdmin ? "/admin" : user.isTalent ? "/talent" : "/recruiter") : null;
  const cats = await q.all("SELECT c.name, c.id, (SELECT COUNT(*) FROM job_listings j WHERE j.category_id=c.id AND j.status='active') jobs, (SELECT COUNT(*) FROM occupations o WHERE o.category_id=c.id) occupations FROM skill_categories c WHERE c.active=1 ORDER BY jobs DESC, occupations DESC LIMIT 12");
  const stats = { occ: (await q.get("SELECT COUNT(*) c FROM occupations"))!.c, skills: (await q.get("SELECT COUNT(*) c FROM skills WHERE status='approved'"))!.c, jobs: (await q.get("SELECT COUNT(*) c FROM job_listings WHERE status='active'"))!.c };
  const nav = [["How it works", "#how"], ["For job seekers", "#seekers"], ["For recruiters", "#recruiters"], ["AI matching", "#ai"], ["Categories", "#categories"]];
  return (
    <div>
      <header className="absolute inset-x-0 top-0 z-30">
        <div className="container-x flex h-20 items-center gap-6">
          <Logo />
          <nav className="ml-6 hidden gap-6 text-sm font-semibold text-ink/70 lg:flex" aria-label="Sections">{nav.map(([l, h]) => <a key={h} href={h} className="hover:text-gold">{l}</a>)}</nav>
          <div className="flex-1" />
          <ThemeToggle className="!border-white/20 !bg-white/10 !text-ink" />
          {dash ? <Link href={dash} className="rounded-xl gold-gradient px-4 py-2.5 text-sm font-bold text-navy">Open dashboard</Link> : <>
            <Link href="/login" className="hidden text-sm font-semibold text-ink hover:text-gold sm:block">Sign in</Link>
            <Link href="/signup" className="rounded-xl gold-gradient px-4 py-2.5 text-sm font-bold text-navy">Get started</Link></>}
        </div>
      </header>

      <section className="navy-gradient relative overflow-hidden pb-20 pt-32 text-cream lg:pb-28 lg:pt-40">
        <div aria-hidden className="pointer-events-none absolute -left-32 top-40 h-96 w-96 rounded-full bg-gold/10 blur-3xl" />
        <div className="container-x grid items-center gap-14 lg:grid-cols-[1.15fr_.85fr]">
          <div>
            <Reveal><span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-semibold text-gold"><Sparkles className="h-3.5 w-3.5" />Talent meets opportunity · Swipe. Match. Work.</span></Reveal>
            <Reveal delay={0.05}><h1 className="mt-6 text-4xl font-extrabold leading-[1.05] sm:text-6xl">Your next opportunity is <span className="text-gold">one swipe</span> away.</h1></Reveal>
            <Reveal delay={0.1}><p className="mt-6 max-w-xl text-lg text-cream/75">Meet the people who need your skills. Discover the opportunities that need you. Let AI find the perfect match.</p></Reveal>
            <Reveal delay={0.15}>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <Link href="/signup?role=talent" className="group inline-flex h-14 items-center justify-center gap-2 rounded-2xl gold-gradient px-7 text-base font-bold text-navy shadow-lift transition hover:brightness-105"><Search className="h-5 w-5" />Find Your Opportunity<ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></Link>
                <Link href="/signup?role=recruiter" className="inline-flex h-14 items-center justify-center gap-2 rounded-2xl border border-white/25 bg-white/5 px-7 text-base font-bold backdrop-blur transition hover:bg-white/10"><Briefcase className="h-5 w-5" />Find the Right Talent</Link>
              </div>
              <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-cream/60"><Link href="/explore" className="font-semibold text-gold hover:underline">Explore the platform →</Link><span>{stats.occ}+ occupations</span><span>{stats.skills}+ skills</span><span>Built for India · ₹</span></div>
            </Reveal>
          </div>
          <Reveal delay={0.2}><HeroPreview /></Reveal>
        </div>
      </section>

      <section id="how" className="container-x py-20 lg:py-28">
        <Reveal className="mx-auto max-w-2xl text-center"><p className="text-sm font-bold uppercase tracking-widest text-sub">How PICK ME works</p><h2 className="mt-3 text-3xl font-extrabold sm:text-4xl">Hiring, reimagined as a two-sided match.</h2></Reveal>
        <div className="mt-14 grid gap-5 md:grid-cols-4">
          {[[Search, "Discover", "Swipe through opportunities or candidates ranked by an explainable AI match score."], [Heart, "Express interest", "Job seekers send a short proposal. Recruiters review and swipe right."], [Handshake, "It's a match", "When both sides are interested, messaging unlocks instantly."], [CheckCircle2, "Confirm the hire", "A match isn't a hire. Recruiters confirm hires and track progress."]].map(([Icon, t, d]: any, i) => (
            <Reveal key={t} delay={i * 0.08}><div className="card h-full p-6"><div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-gold/25"><Icon className="h-6 w-6" /></div><p className="text-xs font-bold text-sub">STEP {i + 1}</p><h3 className="mt-1 text-lg font-bold">{t}</h3><p className="mt-2 text-sm text-sub">{d}</p></div></Reveal>
          ))}
        </div>
      </section>

      <section id="seekers" className="bg-surface py-20 lg:py-28">
        <div className="container-x grid items-center gap-14 lg:grid-cols-2">
          <Reveal><p className="text-sm font-bold uppercase tracking-widest text-sub">For job seekers</p><h2 className="mt-3 text-3xl font-extrabold sm:text-4xl">Every skill deserves an opportunity.</h2>
            <p className="mt-4 text-sub">No degree? No problem. Electricians, nannies, nurses, designers and developers all build the same profile: skills, experience, and proof of work.</p>
            <ul className="mt-6 space-y-3 text-sm font-medium">{["Guided profile — practical experience counts as much as degrees", "AI-written proposals from your real profile (you edit before sending)", "Track every proposal from Submitted to Hired", "Your phone and email stay private until you choose otherwise"].map((t) => <li key={t} className="flex gap-3"><CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-gold-dark" />{t}</li>)}</ul>
            <Link href="/signup?role=talent" className="mt-8 inline-flex h-12 items-center gap-2 rounded-xl gold-gradient px-6 font-bold text-navy">Create my profile<ArrowRight className="h-4 w-4" /></Link></Reveal>
          <Reveal delay={0.1}><div className="card navy-gradient p-6 text-cream"><div className="flex items-center gap-4"><div className="flex h-14 w-14 items-center justify-center rounded-full gold-gradient text-lg font-black text-navy">AR</div><div><p className="font-bold">Sample profile · Ananya R.</p><p className="text-sm text-cream/60">Graphic designer · Bengaluru</p></div></div>
            <div className="mt-5 flex flex-wrap gap-2">{["Canva", "Graphic design", "Photoshop", "Social media design"].map((s) => <span key={s} className="rounded-lg bg-gold/20 px-2.5 py-1 text-xs font-bold text-gold">{s}</span>)}</div>
            <div className="mt-6 space-y-2 text-sm"><div className="flex justify-between"><span className="text-cream/70">Profile completion</span><b>92%</b></div><div className="h-2 rounded-full bg-white/10"><div className="h-full w-[92%] rounded-full gold-gradient" /></div></div></div></Reveal>
        </div>
      </section>

      <section id="recruiters" className="container-x grid items-center gap-14 py-20 lg:grid-cols-2 lg:py-28">
        <Reveal className="order-2 lg:order-1"><div className="card p-6"><p className="mb-4 flex items-center gap-2 text-sm font-bold"><Zap className="h-4 w-4 text-gold-dark" />AI's Top Picks · sample</p>
          {[["Ananya Rao", "Graphic designer", 98], ["Karthik S.", "UI/UX designer", 84], ["Farah K.", "Makeup artist", 41]].map(([n, r, s]: any) => <div key={n} className="flex items-center gap-3 border-t border-line py-3 first:border-0"><div className="flex h-10 w-10 items-center justify-center rounded-full bg-gold/30 text-sm font-bold">{n[0]}</div><div className="flex-1"><p className="text-sm font-bold">{n}</p><p className="text-xs text-sub">{r}</p></div><MatchRing score={s} size={46} /></div>)}</div></Reveal>
        <Reveal className="order-1 lg:order-2"><p className="text-sm font-bold uppercase tracking-widest text-sub">For recruiters</p><h2 className="mt-3 text-3xl font-extrabold sm:text-4xl">From posting to hired — in one place.</h2>
          <p className="mt-4 text-sub">Companies, startups and individuals alike: post in five guided steps, get ranked candidates instantly, and run a clean pipeline.</p>
          <ul className="mt-6 space-y-3 text-sm font-medium">{["5-step job wizard with required, preferred and mandatory skills", "Ranked candidates with honest strengths and gaps", "Review proposals, shortlist, invite to interview, confirm hire", "Report and block tools keep conversations safe"].map((t) => <li key={t} className="flex gap-3"><CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-gold-dark" />{t}</li>)}</ul>
          <Link href="/signup?role=recruiter" className="mt-8 inline-flex h-12 items-center gap-2 rounded-xl bg-navy px-6 font-bold text-cream dark:bg-cream dark:text-navy">Post an opening<ArrowRight className="h-4 w-4" /></Link></Reveal>
      </section>

      <section id="ai" className="navy-gradient py-20 text-cream lg:py-28">
        <div className="container-x"><Reveal className="mx-auto max-w-2xl text-center"><p className="text-sm font-bold uppercase tracking-widest text-gold">AI-powered matching</p><h2 className="mt-3 text-3xl font-extrabold sm:text-4xl">A match score you can actually understand.</h2><p className="mt-4 text-cream/70">No black box. Every score is a transparent weighted breakdown — and never uses age, gender, religion, caste, disability or other protected characteristics.</p></Reveal>
          <div className="mt-12 grid gap-5 lg:grid-cols-[1fr_1.2fr]">
            <Reveal><div className="rounded-3xl border border-white/10 bg-white/5 p-6">{[["Skills", 35, 100], ["Experience", 20, 100], ["Budget", 15, 100], ["Qualifications", 10, 80], ["Location", 10, 100], ["Availability", 10, 100]].map(([l, w, v]: any) => <div key={l} className="mb-3 last:mb-0"><div className="mb-1 flex justify-between text-xs font-semibold"><span>{l} <span className="font-normal text-cream/50">· {w}%</span></span><span>{v}%</span></div><div className="h-2 rounded-full bg-white/10"><div className="h-full rounded-full gold-gradient" style={{ width: v + "%" }} /></div></div>)}<p className="mt-4 text-xs text-cream/50">Sample breakdown · weights are configurable by admins</p></div></Reveal>
            <Reveal delay={0.1}><div className="grid gap-4 sm:grid-cols-2">{[[BrainCircuit, "Synonym & related skills", "“Photoshop” = “Adobe Photoshop”. Canva counts toward Graphic design."], [Wand2, "AI proposal writer", "Drafts an intro from your real profile + the job. You edit before sending."], [ShieldCheck, "Honest gaps", "We show what's missing. We never invent experience or verification."], [MessageCircle, "Pick Me Assistant", "A role-aware guide that explains scores and navigates for you."]].map(([Icon, t, d]: any) => <div key={t} className="rounded-2xl border border-white/10 bg-white/5 p-5"><Icon className="h-6 w-6 text-gold" /><h3 className="mt-3 font-bold">{t}</h3><p className="mt-1 text-sm text-cream/65">{d}</p></div>)}</div></Reveal>
          </div></div>
      </section>

      <section id="categories" className="container-x py-20 lg:py-28">
        <Reveal className="mx-auto max-w-2xl text-center"><p className="text-sm font-bold uppercase tracking-widest text-sub">Categories</p><h2 className="mt-3 text-3xl font-extrabold sm:text-4xl">Every kind of work. Not just corporate jobs.</h2><p className="mt-3 text-sub">{stats.occ} occupations and {stats.skills} skills across India's formal and informal economy — all admin-extensible.</p></Reveal>
        <div className="mt-12 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{cats.map((c, i) => <Reveal key={c.id} delay={(i % 4) * 0.05}><Link href={`/explore?category=${c.id}`} className="card flex h-full flex-col p-5 transition hover:-translate-y-1 hover:border-gold"><span className="text-2xl">{CATEGORY_ICON}</span><span className="mt-3 font-bold leading-tight">{c.name}</span><span className="mt-1 text-xs text-sub">{c.occupations} occupations · {c.jobs} open now</span></Link></Reveal>)}</div>
      </section>

      <section className="bg-surface py-20 lg:py-28"><div className="container-x"><Reveal className="mx-auto max-w-2xl text-center"><p className="text-sm font-bold uppercase tracking-widest text-sub">Why PICK ME</p><h2 className="mt-3 text-3xl font-extrabold sm:text-4xl">Built for how India actually hires.</h2></Reveal>
        <div className="mt-12 grid gap-5 md:grid-cols-3">{[[Users, "Open to everyone", "Skilled labour, domestic work, healthcare, education and tech — one platform."], [ShieldCheck, "Trust & privacy first", "Contact details stay private. Credentials are only marked Verified after manual review."], [Zap, "Fast and mobile-first", "Swipe with touch or keyboard. Proposals and messaging feel native on a phone."]].map(([Icon, t, d]: any) => <Reveal key={t}><div className="card h-full p-6"><Icon className="h-7 w-7 text-gold-dark" /><h3 className="mt-4 text-lg font-bold">{t}</h3><p className="mt-2 text-sm text-sub">{d}</p></div></Reveal>)}</div></div></section>

      <section className="container-x py-20 lg:py-28">
        <Reveal className="mx-auto max-w-2xl text-center"><p className="text-sm font-bold uppercase tracking-widest text-sub">Testimonials</p><h2 className="mt-3 text-3xl font-extrabold">What early users say</h2><p className="mt-2 inline-block rounded-full bg-gold/25 px-3 py-1 text-xs font-bold">Sample / demo data — not real customers</p></Reveal>
        <div className="mt-10 grid gap-5 md:grid-cols-3">{[["I posted a ₹3,000 logo job at lunch and had a perfect designer by evening.", "Meenakshi · bakery owner (sample)"], ["I don't have a degree, but my work photos got me three interviews.", "Ramesh · electrician (sample)"], ["The match breakdown told me exactly what to improve.", "Rohan · developer (sample)"]].map(([t, n]) => <Reveal key={n}><div className="card h-full p-6"><div className="mb-3 flex gap-0.5 text-gold">{[0, 1, 2, 3, 4].map((i) => <Star key={i} className="h-4 w-4" fill="currentColor" />)}</div><p className="font-medium">“{t}”</p><p className="mt-4 text-sm text-sub">{n}</p></div></Reveal>)}</div>
      </section>

      <section className="px-4 pb-20"><div className="navy-gradient mx-auto max-w-5xl rounded-[2rem] p-10 text-center text-cream sm:p-16"><h2 className="text-3xl font-extrabold sm:text-5xl">Ready to get picked?</h2><p className="mx-auto mt-4 max-w-xl text-cream/70">Create a free account in under a minute. Try the live demo with sample data.</p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row"><Link href="/signup?role=talent" className="inline-flex h-14 items-center justify-center rounded-2xl gold-gradient px-8 font-bold text-navy">I'm Looking for Work</Link><Link href="/signup?role=recruiter" className="inline-flex h-14 items-center justify-center rounded-2xl border border-white/25 px-8 font-bold hover:bg-white/10">I'm Looking to Hire</Link></div>
        <Link href="/login" className="mt-5 inline-block text-sm font-semibold text-gold hover:underline">Or try a demo account →</Link></div></section>

      <footer className="border-t border-line"><div className="container-x flex flex-col gap-6 py-10 md:flex-row md:items-center md:justify-between"><div><Logo /><p className="mt-2 max-w-sm text-xs text-sub">PICK ME is a marketplace. We do not independently verify every skill, qualification or employment claim.</p></div>
        <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold text-sub" aria-label="Footer"><Link href="/explore" className="hover:text-ink">Explore</Link><a href="#how" className="hover:text-ink">How it works</a><Link href="/privacy" className="hover:text-ink">Privacy</Link><Link href="/contact" className="hover:text-ink">Contact</Link><Link href="/login" className="hover:text-ink">Sign in</Link></nav></div>
        <p className="pb-8 text-center text-xs text-sub">© {new Date().getFullYear()} PICK ME · Talent meets opportunity.</p></footer>
    </div>
  );
}
