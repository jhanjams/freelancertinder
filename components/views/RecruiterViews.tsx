"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Briefcase, Calendar, Check, CheckCircle2, Columns3, Eye, FileText, Flame, Handshake, Layers, ListChecks, MessageCircle, Pause, Pencil, Play, PlusCircle, Search, Send, Sparkles, Star, Trash2, Trophy, UserCheck, Users, XCircle } from "lucide-react";
import { api, useFetch } from "@/lib/client";
import { Avatar, Badge, Button, Card, Chip, ConfirmDialog, EmptyState, ErrorState, Field, MatchRing, Modal, Progress, Skeleton, Tabs, useToast, cn } from "@/components/ui";
import { SwipeDeck } from "@/components/swipe/SwipeDeck";
import { TalentSwipeCard } from "@/components/swipe/Cards";
import { MatchCelebration, MatchModal, ReviewModal, TalentProfileModal } from "@/components/swipe/Modals";
import { SkillPicker, type SkillOpt } from "@/components/SkillPicker";
import { EMPLOYMENT_LABEL, MODE_LABEL, STATUS_COLORS, AVAIL_LABEL, inr, payRange, timeAgo, UNIT_LABEL } from "@/lib/format";
import { PageHead } from "./TalentViews";
import { FieldPicker } from "@/components/FieldPicker";
import { LinkedInShare } from "@/components/LinkedInShare";
import { RecruiterProfileForm } from "./RecruiterProfileForm";

// ---------------- Overview ----------------
const PIPE = [["submitted", "Submitted"], ["under_review", "Under review"], ["shortlisted", "Shortlisted"], ["interview_requested", "Interview"], ["mutual_match", "Matched"], ["hired", "Hired"]] as const;
export function RecruiterOverview() {
  const { data, loading, error, reload } = useFetch<any>("/api/recruiter/overview"); const [review, setReview] = useState<any>(null); const router = useRouter(); const [celebrate, setCelebrate] = useState<any>(null);
  if (error) return <ErrorState message={error} retry={reload} />;
  if (loading || !data) return <div className="space-y-4"><Skeleton className="h-36" /><div className="grid grid-cols-2 gap-3 md:grid-cols-4">{[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <Skeleton key={i} className="h-24" />)}</div><Skeleton className="h-64" /></div>;
  const m = data.metrics; const total = Object.values(data.pipeline as Record<string, number>).reduce((a, b) => a + b, 0) || 1;
  const tiles = [[Briefcase, "Active openings", m.activeOpenings, "/recruiter/openings"], [FileText, "Total applications", m.totalApplications, "/recruiter/applications"], [Sparkles, "AI-recommended candidates", m.recommended, "/recruiter/discover"], [Send, "Pending proposals", m.pending, "/recruiter/applications"], [Handshake, "Mutual matches", m.mutualMatches, "/recruiter/matches"], [Star, "Shortlisted", m.shortlisted, "/recruiter/applications"], [Trophy, "Hired", m.hired, "/recruiter/matches"]] as const;
  return (
    <div className="space-y-8">
      <div className="navy-gradient flex flex-wrap items-center justify-between gap-5 rounded-3xl p-6 text-cream sm:p-8"><div><p className="text-sm font-semibold text-gold">Recruiter dashboard</p><h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">Find the right talent, faster.</h1><p className="mt-1 text-cream/70">{m.pending} proposal{m.pending === 1 ? "" : "s"} waiting for your review.</p></div>
        <div className="flex flex-wrap gap-3"><Link href="/recruiter/post" className="inline-flex h-12 items-center gap-2 rounded-xl gold-gradient px-5 font-bold text-navy"><PlusCircle className="h-5 w-5" />Post a Job</Link><Link href="/recruiter/discover" className="inline-flex h-12 items-center gap-2 rounded-xl border border-white/25 px-5 font-bold hover:bg-white/10"><Flame className="h-5 w-5" />Discover Talent</Link></div></div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{tiles.map(([Icon, l, v, href]) => <Link key={l} href={href}><Card className="p-4 transition hover:border-gold"><div className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-gold/25"><Icon className="h-5 w-5" /></div><p className="text-2xl font-extrabold">{v}</p><p className="text-xs font-semibold text-sub">{l}</p></Card></Link>)}</div>
      <Card className="p-5"><div className="mb-4 flex items-center justify-between"><h2 className="font-extrabold">Hiring pipeline</h2><span className="text-xs text-sub">{m.hired} hired · {total} total proposals</span></div>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">{PIPE.map(([k, l]) => <Link key={k} href="/recruiter/applications" className="rounded-xl bg-ink/5 p-3 text-center transition hover:bg-gold/20"><p className="text-2xl font-extrabold">{data.pipeline[k] || 0}</p><p className="text-[11px] font-semibold text-sub">{l}</p></Link>)}</div>
        <div className="mt-4 flex h-2.5 overflow-hidden rounded-full bg-ink/10">{PIPE.map(([k], i) => <div key={k} style={{ width: `${((data.pipeline[k] || 0) / total) * 100}%`, opacity: 0.35 + i * 0.13 }} className="gold-gradient" />)}</div></Card>
      <section><div className="mb-4 flex items-end justify-between"><div><h2 className="text-xl font-extrabold">AI's Top Picks</h2><p className="text-sm text-sub">Best-matched candidates across your active openings, with reasons.</p></div><Link href="/recruiter/discover" className="text-sm font-bold hover:underline">Swipe through candidates →</Link></div>
        {data.picks.length === 0 ? <EmptyState icon={<Sparkles className="h-7 w-7" />} title="No top picks yet" body={m.activeOpenings ? "Candidates scoring 70%+ will appear here." : "Post your first job and PICK ME will recommend candidates instantly."} action={<Link href="/recruiter/post"><Button>Post a job</Button></Link>} /> :
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{data.picks.map((p: any) => (
            <Card key={p.jobId + "-" + p.talent.id} className="flex flex-col p-5"><div className="flex items-center gap-3"><Avatar name={p.talent.name} size={46} /><div className="min-w-0 flex-1"><p className="truncate font-bold">{p.talent.name}</p><p className="truncate text-xs text-sub">{p.talent.headline}</p></div><MatchRing score={p.talent.match.overall} size={52} /></div>
              <p className="mt-3 text-xs font-semibold text-sub">For: {p.jobTitle}</p><ul className="mt-2 flex-1 space-y-1 text-xs">{p.talent.match.strengths.slice(0, 3).map((s: string, i: number) => <li key={i} className="flex gap-1.5"><CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />{s}</li>)}</ul>
              <Button size="sm" className="mt-4" onClick={() => setReview({ cand: p.talent, jobId: p.jobId })}>Review candidate</Button></Card>))}</div>}</section>
      <section><h2 className="mb-3 text-xl font-extrabold">Recent activity</h2>{data.recentActivity.length === 0 ? <p className="text-sm text-sub">No activity yet.</p> : <Card className="divide-y divide-line">{data.recentActivity.map((a: any) => <div key={a.id} className="flex items-center justify-between gap-3 p-4 text-sm"><span><b>{a.name}</b> · {a.title}</span><span className={cn("shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold", STATUS_COLORS[a.status])}>{a.status.replace("_", " ")}</span></div>)}</Card>}</section>
      <ReviewModal cand={review?.cand} jobs={[{ id: review?.jobId, title: review?.cand?.proposal ? "Selected opening" : "Selected opening" }]} jobId={review?.jobId} onClose={() => setReview(null)} onResult={(r) => { const c = review.cand; setReview(null); reload(true); if (r.matched) setCelebrate({ cand: c, ...r }); }} />
      <MatchCelebration open={!!celebrate} onClose={() => setCelebrate(null)} left={{ name: "You" }} right={{ name: celebrate?.cand?.name || "", sub: celebrate?.cand?.headline }} onStart={() => router.push(`/recruiter/messages?c=${celebrate?.conversationId}`)} onDetails={() => router.push("/recruiter/matches")} />
    </div>
  );
}

// ---------------- Discover talent ----------------
export function RecruiterDiscover() {
  return <Suspense><DiscoverInner /></Suspense>;
}
function DiscoverInner() {
  const sp = useSearchParams(); const router = useRouter(); const toast = useToast();
  const { data: jobsData, loading: jl } = useFetch<any>("/api/jobs?status=active"); const jobs: any[] = jobsData?.jobs || [];
  const [jobId, setJobId] = useState<number>(Number(sp.get("jobId")) || 0); useEffect(() => { if (!jobId && jobs[0]) setJobId(jobs[0].id); }, [jobs, jobId]);
  const [f, setF] = useState({ q: "", city: "", minExp: "", availability: "", mode: "", sort: "match", skills: [] as SkillOpt[] }); const [fields, setFields] = useState<string[]>([]); const [fo2, setFo2] = useState(false); const { data: myProf } = useFetch<any>("/api/profile/recruiter"); useEffect(() => { const pf = myProf?.company?.preferred_fields; if (pf) setFields(pf.split(",").filter(Boolean)); }, [myProf]); const [view, setView] = useState<"swipe" | "list">("swipe"); const [fo, setFo] = useState(false);
  const qs = new URLSearchParams({ jobId: String(jobId), sort: f.sort, ...(f.q && { q: f.q }), ...(f.city && { city: f.city }), ...(f.minExp && { minExp: f.minExp }), ...(f.availability && { availability: f.availability }), ...(f.mode && { mode: f.mode }), ...(fields.length && { field: fields.join(",") }), ...(f.skills.length && { skills: f.skills.map((s) => s.id).join(",") }) }).toString();
  const { data, loading, error, reload } = useFetch<any>(jobId ? `/api/discover/talent?${qs}` : null, [qs]);
  const [review, setReview] = useState<any>(null); const [profile, setProfile] = useState<number | null>(null); const [explain, setExplain] = useState<any>(null); const [celebrate, setCelebrate] = useState<any>(null); const resolver = useRef<((ok: boolean) => void) | null>(null);
  const ask = (c: any) => new Promise<boolean>((res) => { resolver.current = res; setReview(c); });
  const finish = (ok: boolean, r?: any) => { const c = review; setReview(null); resolver.current?.(ok); resolver.current = null; if (ok) { reload(true); if (r?.matched) setCelebrate({ cand: c, ...r }); } };
  const talent: any[] = data?.talent || [];
  if (!jl && jobs.length === 0) return <div><PageHead title="Discover Talent" /><EmptyState icon={<Briefcase className="h-7 w-7" />} title="Post an opening first" body="PICK ME ranks candidates against a specific opening. Post your first job in about two minutes." action={<Link href="/recruiter/post"><Button>Post a job</Button></Link>} /></div>;
  return (
    <div>
      <PageHead title="Discover Talent" sub="Swipe right to review a candidate. Swipe left to pass." action={<Tabs value={view} onChange={setView} items={[{ id: "swipe", label: "Swipe" }, { id: "list", label: "List" }]} />} />
      <Card className="mb-4 p-4"><p className="mb-2 text-sm font-bold">Which field are you looking for?</p><FieldPicker compact value={fields} onChange={setFields} /><p className="mt-2 text-xs text-sub">Only freelancers in these fields appear in the swipe deck. Save them as defaults in Company Profile.</p></Card>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <select aria-label="Opening" className="input !w-auto max-w-full flex-1 font-semibold sm:flex-none" value={jobId} onChange={(e) => setJobId(Number(e.target.value))}>{jobs.map((j) => <option key={j.id} value={j.id}>Hiring for: {j.title}</option>)}</select>
        <form className="min-w-[180px] flex-1" onSubmit={(e) => e.preventDefault()}><input className="input" placeholder="Search name, skill, occupation…" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} aria-label="Search" /></form>
        <select aria-label="Sort" className="input !w-auto" value={f.sort} onChange={(e) => setF({ ...f, sort: e.target.value })}><option value="match">Best AI match</option><option value="exp">Most experience</option></select>
        <Button variant="outline" onClick={() => setFo(true)} icon={<Layers className="h-4 w-4" />}>Filters</Button></div>
      {error ? <ErrorState message={error} retry={reload} /> : loading || !data ? <div className="mx-auto max-w-[460px]"><Skeleton className="h-[520px] !rounded-3xl" /></div> : view === "swipe" ? (
        <SwipeDeck key={qs} items={talent} disabled={!!review || !!profile || !!explain || !!celebrate} renderCard={(t) => <TalentSwipeCard t={t} onExplain={() => setExplain(t)} onOpen={() => setProfile(t.id)} />}
          onLeft={async (t) => { await api("/api/swipe", { body: { side: "recruiter", jobId, talentId: t.id, action: "left" } }).catch(() => {}); }} onRight={(t) => ask(t)}
          onSave={async (t) => { try { await api("/api/swipe", { body: { side: "recruiter", jobId, talentId: t.id, action: "save" } }); toast("Candidate saved"); } catch (e: any) { toast(e.message, "error"); } }}
          onDetails={(t) => setProfile(t.id)} rightLabel="Review" saveLabel="Save candidate"
          empty={<EmptyState icon={<Users className="h-7 w-7" />} title="No more candidates" body="You've reviewed everyone who matches these filters. Loosen the filters, or post another opening." action={<Button variant="outline" onClick={() => setF({ q: "", city: "", minExp: "", availability: "", mode: "", sort: "match", skills: [] })}>Clear filters</Button>} />} />
      ) : talent.length === 0 ? <EmptyState icon={<Search className="h-7 w-7" />} title="No candidates found" body="Try fewer filters." /> : (
        <div className="grid gap-3 md:grid-cols-2">{talent.map((t) => <Card key={t.id} className="flex gap-4 p-4"><button onClick={() => setExplain(t)} aria-label="Match breakdown"><MatchRing score={t.match.overall} size={56} /></button><div className="min-w-0 flex-1"><p className="font-bold">{t.name}</p><p className="line-clamp-1 text-sm text-sub">{t.headline}</p><div className="mt-1.5 flex flex-wrap gap-1">{t.skills.slice(0, 4).map((s: any) => <Chip key={s.id}>{s.name}</Chip>)}</div><div className="mt-3 flex gap-2"><Button size="sm" variant="outline" onClick={() => setProfile(t.id)}>Profile</Button><Button size="sm" onClick={() => ask(t).then((ok) => { if (ok) reload(true); })}>Review</Button></div></div></Card>)}</div>)}
      <Modal open={fo} onClose={() => setFo(false)} title="Filter candidates" footer={<><Button variant="ghost" onClick={() => setF({ ...f, city: "", minExp: "", availability: "", mode: "", skills: [] })}>Clear all</Button><Button onClick={() => setFo(false)}>Apply</Button></>}>
        <div className="space-y-4"><Field label="Skills"><SkillPicker value={f.skills} onChange={(v) => setF({ ...f, skills: v })} allowSuggest={false} /></Field>
          <div className="grid gap-4 sm:grid-cols-2"><Field label="City / state"><input className="input" value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} /></Field><Field label="Min experience (yrs)"><input type="number" min={0} className="input" value={f.minExp} onChange={(e) => setF({ ...f, minExp: e.target.value })} /></Field>
            <Field label="Availability"><select className="input" value={f.availability} onChange={(e) => setF({ ...f, availability: e.target.value })}><option value="">Any</option>{Object.entries(AVAIL_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
            <Field label="Work mode"><select className="input" value={f.mode} onChange={(e) => setF({ ...f, mode: e.target.value })}><option value="">Any</option><option value="remote">Remote</option><option value="onsite">On-site</option><option value="hybrid">Hybrid</option></select></Field></div></div></Modal>
      <ReviewModal cand={review} jobs={jobs} jobId={jobId} onJobChange={(id) => { setJobId(id); setReview(null); resolver.current?.(false); }} onClose={() => finish(false)} onResult={(r) => finish(true, r)} />
      <TalentProfileModal talentId={profile} jobId={jobId} onClose={() => setProfile(null)} />
      {explain && <MatchModal open onClose={() => setExplain(null)} jobId={jobId} talentId={explain.id} side="recruiter" />}
      <MatchCelebration open={!!celebrate} onClose={() => setCelebrate(null)} left={{ name: "You", sub: jobs.find((j) => j.id === jobId)?.company?.name }} right={{ name: celebrate?.cand?.name || "", sub: celebrate?.cand?.headline }} onStart={() => router.push(`/recruiter/messages?c=${celebrate?.conversationId}`)} onDetails={() => router.push("/recruiter/matches")} />
    </div>
  );
}

// ---------------- Openings ----------------
export function RecruiterOpenings() {
  const { data, loading, error, reload } = useFetch<any>("/api/jobs"); const toast = useToast(); const [del, setDel] = useState<any>(null); const [tab, setTab] = useState("all");
  if (error) return <ErrorState message={error} retry={reload} />;
  const jobs: any[] = data?.jobs || []; const list = jobs.filter((j) => tab === "all" || j.status === tab);
  const setStatus = async (j: any, status: string) => { try { await api(`/api/jobs/${j.id}`, { method: "PUT", body: { status } }); toast(status === "active" ? "Opening is live" : `Opening ${status}`); reload(true); } catch (e: any) { toast(e.message, "error"); } };
  const tone: Record<string, any> = { active: "green", paused: "gold", closed: "neutral", draft: "blue" };
  return (
    <div>
      <PageHead title="My Openings" sub="Create, edit, pause or close your listings." action={<Link href="/recruiter/post"><Button icon={<PlusCircle className="h-4 w-4" />}>Post a Job</Button></Link>} />
      <div className="mb-5"><Tabs value={tab} onChange={setTab} items={[{ id: "all", label: "All", count: jobs.length }, ...["active", "paused", "closed", "draft"].map((s) => ({ id: s, label: s[0].toUpperCase() + s.slice(1), count: jobs.filter((j) => j.status === s).length }))]} /></div>
      {loading ? <div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-32" />)}</div> : list.length === 0 ? <EmptyState icon={<Briefcase className="h-7 w-7" />} title="No openings here" body="Post a job and get AI-recommended candidates instantly." action={<Link href="/recruiter/post"><Button>Post a job</Button></Link>} /> :
        <div className="space-y-3">{list.map((j) => (
          <Card key={j.id} className="p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><div className="flex flex-wrap items-center gap-2"><h3 className="text-lg font-bold">{j.title}</h3><Badge tone={tone[j.status]}>{j.status}</Badge>{j.isDemo && <Badge tone="gold">Sample</Badge>}{j.urgent && <Badge tone="red">Urgent</Badge>}</div><p className="mt-1 text-sm text-sub">{EMPLOYMENT_LABEL[j.employmentType]} · {payRange(j.budgetMin, j.budgetMax, j.payUnit)} · {j.workMode === "remote" ? "Remote" : j.city} · posted {timeAgo(j.createdAt)}</p></div>
            <div className="flex gap-5 text-center"><div><p className="text-xl font-extrabold">{j.proposals}</p><p className="text-[11px] font-semibold text-sub">Proposals</p></div><div><p className="text-xl font-extrabold">{j.shortlisted}</p><p className="text-[11px] font-semibold text-sub">Shortlisted</p></div><div><p className="text-xl font-extrabold">{j.matches}</p><p className="text-[11px] font-semibold text-sub">Matches</p></div></div></div>
            <div className="mt-4 flex flex-wrap gap-2"><Link href={`/recruiter/applications?jobId=${j.id}`}><Button size="sm" icon={<ListChecks className="h-4 w-4" />}>Applications</Button></Link><Link href={`/recruiter/discover?jobId=${j.id}`}><Button size="sm" variant="soft" icon={<Flame className="h-4 w-4" />}>Find talent</Button></Link><Link href={`/recruiter/post?edit=${j.id}`}><Button size="sm" variant="outline" icon={<Pencil className="h-4 w-4" />}>Edit</Button></Link>
              {j.status === "active" ? <Button size="sm" variant="outline" icon={<Pause className="h-4 w-4" />} onClick={() => setStatus(j, "paused")}>Pause</Button> : j.status !== "removed" && <Button size="sm" variant="outline" icon={<Play className="h-4 w-4" />} onClick={() => setStatus(j, "active")}>{j.status === "closed" ? "Reopen" : "Publish"}</Button>}
              {j.status !== "closed" && <Button size="sm" variant="ghost" icon={<XCircle className="h-4 w-4" />} onClick={() => setStatus(j, "closed")}>Close</Button>}<Button size="sm" variant="ghost" className="!text-rose-600" icon={<Trash2 className="h-4 w-4" />} onClick={() => setDel(j)}>Delete</Button></div>{j.status === "active" && <div className="mt-3 border-t border-line pt-3"><LinkedInShare path={`/opportunity/${j.id}`} text={`We're hiring: ${j.title}. Apply on Pick Me:`} label="Post this opening to LinkedIn" /></div>}</Card>))}</div>}
      <ConfirmDialog open={!!del} onClose={() => setDel(null)} title="Delete this opening?" body={`“${del?.title}” and its proposals will be permanently deleted. This cannot be undone. Consider closing it instead to keep the history.`} confirmLabel="Delete permanently" danger onConfirm={async () => { try { await api(`/api/jobs/${del.id}`, { method: "DELETE" }); toast("Opening deleted"); reload(true); } catch (e: any) { toast(e.message, "error"); } }} />
    </div>
  );
}

// ---------------- Candidate applications (pipeline) ----------------
const EMP_STATUSES = ["match_confirmed", "interview_stage", "offer_made", "hired", "in_progress", "completed", "cancelled"];
export function RecruiterApplications() { return <Suspense><AppsInner /></Suspense>; }
function AppsInner() {
  const sp = useSearchParams(); const router = useRouter(); const toast = useToast(); const [jobId, setJobId] = useState(Number(sp.get("jobId")) || 0); const [stage, setStage] = useState("all");
  const { data, loading, error, reload } = useFetch<any>(`/api/recruiter/applications${jobId ? `?jobId=${jobId}` : ""}`, [jobId]);
  const [review, setReview] = useState<any>(null); const [compare, setCompare] = useState<number[]>([]); const [cmpOpen, setCmpOpen] = useState(false); const [hire, setHire] = useState<any>(null); const [celebrate, setCelebrate] = useState<any>(null); const [profile, setProfile] = useState<any>(null);
  if (error) return <ErrorState message={error} retry={reload} />;
  const apps: any[] = data?.applications || []; const list = apps.filter((a) => stage === "all" || a.proposal.status === stage);
  const quick = async (a: any, action: string, extra: any = {}) => { try { const r = await api("/api/recruiter/action", { body: { jobId: a.job.id, talentId: a.candidate.id, action, ...extra } }); toast({ shortlist: "Shortlisted", pass: "Passed", interest: r.matched ? "It's a match!" : "Interest recorded", review: "Marked under review" }[action] || "Done"); reload(true); if (r.matched) setCelebrate({ cand: a.candidate, ...r }); } catch (e: any) { toast(e.message, "error"); } };
  const sel = apps.filter((a) => compare.includes(a.proposal.id));
  return (
    <div>
      <PageHead title="Candidate Applications" sub="Review proposals, compare applicants and move candidates through your pipeline." />
      <div className="mb-4 flex flex-wrap items-center gap-3"><select aria-label="Opening" className="input !w-auto max-w-full font-semibold" value={jobId} onChange={(e) => setJobId(Number(e.target.value))}><option value={0}>All openings</option>{data?.jobs?.map((j: any) => <option key={j.id} value={j.id}>{j.title}</option>)}</select>
        {compare.length >= 2 && <Button onClick={() => setCmpOpen(true)} icon={<Columns3 className="h-4 w-4" />}>Compare {compare.length}</Button>}{compare.length > 0 && <button className="text-xs font-semibold text-sub underline" onClick={() => setCompare([])}>Clear selection</button>}</div>
      <div className="mb-5"><Tabs value={stage} onChange={setStage} items={[{ id: "all", label: "All", count: apps.length }, ...["submitted", "under_review", "shortlisted", "interview_requested", "mutual_match", "hired", "rejected"].map((s) => ({ id: s, label: s === "mutual_match" ? "Matched" : s[0].toUpperCase() + s.slice(1).replace("_", " "), count: apps.filter((a) => a.proposal.status === s).length }))]} /></div>
      {loading ? <div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-36" />)}</div> : list.length === 0 ? <EmptyState icon={<FileText className="h-7 w-7" />} title="No applications in this view" body="Proposals appear here when candidates swipe right on your openings. Meanwhile, you can discover talent proactively." action={<Link href="/recruiter/discover"><Button>Discover talent</Button></Link>} /> :
        <div className="space-y-3">{list.map((a) => {
          const p = a.proposal, c = a.candidate;
          return (
            <Card key={p.id} className="p-5"><div className="flex items-start gap-4"><input type="checkbox" aria-label={`Compare ${c.name}`} checked={compare.includes(p.id)} onChange={(e) => setCompare((l) => (e.target.checked ? [...l, p.id].slice(-4) : l.filter((x) => x !== p.id)))} className="mt-1 h-4 w-4 accent-[#3CC1B7]" />
              <button onClick={() => setProfile(c.id + ":" + a.job.id)} aria-label="Open profile"><Avatar name={c.name} src={c.avatar} size={52} /></button>
              <div className="min-w-0 flex-1"><div className="flex flex-wrap items-start justify-between gap-2"><div><button onClick={() => setProfile(c.id + ":" + a.job.id)} className="text-lg font-bold hover:underline">{c.name}</button><p className="text-sm text-sub">{c.headline}</p><p className="mt-0.5 text-xs text-sub">Applied to <b>{a.job.title}</b> · {timeAgo(p.createdAt)}</p></div><div className="flex items-center gap-3"><span className={cn("rounded-full px-3 py-1 text-xs font-bold", STATUS_COLORS[p.status])}>{p.statusLabel}</span><button onClick={() => setReview(a)}><MatchRing score={c.match?.overall ?? p.matchScore ?? 0} size={50} /></button></div></div>
                <p className="mt-3 line-clamp-2 text-sm text-ink/80">{p.intro}</p>
                <div className="mt-2 flex flex-wrap gap-1.5"><Badge tone="gold">Asks {p.amount ? inr(p.amount) + (UNIT_LABEL[p.unit] || "") : "—"}</Badge>{p.timeline && <Badge>{p.timeline}</Badge>}{p.aiAssisted && <Badge tone="blue"><Sparkles className="h-3 w-3" />AI-assisted</Badge>}{p.skills.slice(0, 4).map((s: any) => <Chip key={s.id} tone="match">{s.name}</Chip>)}</div>
                {a.employment && <p className="mt-3 flex flex-wrap items-center gap-2 rounded-lg bg-emerald-500/10 p-2.5 text-sm font-semibold"><Trophy className="h-4 w-4" />Employment status:
                  <select aria-label="Employment status" className="rounded-lg border border-line bg-surface px-2 py-1 text-xs" value={a.employment.status} onChange={async (e) => { try { await api(`/api/employment/${a.employment.id}`, { method: "PUT", body: { status: e.target.value } }); toast("Status updated"); reload(true); } catch (x: any) { toast(x.message, "error"); } }}>{EMP_STATUSES.map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}</select></p>}
                <div className="mt-4 flex flex-wrap gap-2"><Button size="sm" onClick={() => setReview(a)} icon={<Eye className="h-4 w-4" />}>Review</Button>
                  {!["shortlisted", "hired", "mutual_match", "rejected"].includes(p.status) && <Button size="sm" variant="soft" onClick={() => quick(a, "shortlist")} icon={<Star className="h-4 w-4" />}>Shortlist</Button>}
                  {!a.matched && !["rejected"].includes(p.status) && <Button size="sm" variant="outline" onClick={() => quick(a, "interest")} icon={<UserCheck className="h-4 w-4" />}>Express interest</Button>}
                  {a.matched && p.status !== "hired" && <Button size="sm" variant="gold" onClick={() => setHire(a)} icon={<Trophy className="h-4 w-4" />}>Confirm Hire</Button>}
                  {a.matched && <Link href="/recruiter/messages"><Button size="sm" variant="outline" icon={<MessageCircle className="h-4 w-4" />}>Message</Button></Link>}
                  {!["rejected", "hired", "mutual_match"].includes(p.status) && <Button size="sm" variant="ghost" onClick={() => quick(a, "pass")} icon={<XCircle className="h-4 w-4" />}>Pass</Button>}</div></div></div></Card>);
        })}</div>}
      <ReviewModal cand={review ? { ...review.candidate, proposal: review.proposal } : null} jobs={(data?.jobs || []).map((j: any) => ({ ...j, skills: [] }))} jobId={review?.job.id || 0} onClose={() => setReview(null)} onResult={(r) => { const c = review.candidate; setReview(null); reload(true); if (r.matched) setCelebrate({ cand: c, ...r }); }} />
      <TalentProfileModal talentId={profile ? Number(profile.split(":")[0]) : null} jobId={profile ? Number(profile.split(":")[1]) : undefined} onClose={() => setProfile(null)} />
      <Modal open={cmpOpen} onClose={() => setCmpOpen(false)} title="Compare applicants" size="xl"><div className="scroll-thin overflow-x-auto"><table className="w-full min-w-[620px] text-sm"><thead><tr className="text-left"><th className="p-2" />{sel.map((a) => <th key={a.proposal.id} className="p-2"><div className="flex items-center gap-2"><Avatar name={a.candidate.name} size={32} /><span>{a.candidate.name}</span></div></th>)}</tr></thead><tbody>
        {[["Match", (a: any) => `${a.candidate.match?.overall ?? "—"}%`], ["Skills fit", (a: any) => `${a.candidate.match?.breakdown.skills}%`], ["Experience", (a: any) => `${a.candidate.years} yrs`], ["Asks", (a: any) => (a.proposal.amount ? inr(a.proposal.amount) + (UNIT_LABEL[a.proposal.unit] || "") : "—")], ["Budget fit", (a: any) => `${a.candidate.match?.breakdown.budget}%`], ["Availability", (a: any) => AVAIL_LABEL[a.candidate.availability]], ["Location", (a: any) => a.candidate.city], ["Skills matched", (a: any) => (a.candidate.match?.matchedSkills || []).join(", ") || "—"], ["Gaps", (a: any) => (a.candidate.match?.gaps || []).slice(0, 2).join(" ") || "None"], ["Status", (a: any) => a.proposal.statusLabel]].map(([l, fn]: any) => <tr key={l} className="border-t border-line align-top"><td className="p-2 font-bold text-sub">{l}</td>{sel.map((a) => <td key={a.proposal.id} className="p-2">{fn(a)}</td>)}</tr>)}</tbody></table></div></Modal>
      <ConfirmDialog open={!!hire} onClose={() => setHire(null)} title="Confirm this hire?" body={`This confirms ${hire?.candidate.name} for “${hire?.job.title}”, notifies them, and creates a project tracking record. A match alone is not a hire — only confirm after you've agreed terms.`} confirmLabel="Confirm Hire" onConfirm={async () => { await quick(hire, "hire"); }} />
      <MatchCelebration open={!!celebrate} onClose={() => setCelebrate(null)} left={{ name: "You" }} right={{ name: celebrate?.cand?.name || "", sub: celebrate?.cand?.headline }} onStart={() => router.push(`/recruiter/messages?c=${celebrate?.conversationId}`)} onDetails={() => router.push("/recruiter/matches")} />
    </div>
  );
}

// ---------------- Post a job wizard ----------------
type JobForm = { title: string; description: string; employmentType: string; industry: string; occupationId: number | null; occupationText: string; categoryId: number | null; skills: (SkillOpt & { importance: "required" | "preferred"; mandatory: boolean })[]; minExperience: string; educationReq: string; certificationsReq: string; languages: string; responsibilities: string; deliverables: string; budgetMin: string; budgetMax: string; payUnit: string; negotiable: boolean; workMode: string; city: string; state: string; joiningDate: string; deadline: string; workingHours: string; urgent: boolean };
const blankJob: JobForm = { title: "", description: "", employmentType: "full_time", industry: "", occupationId: null, occupationText: "", categoryId: null, skills: [], minExperience: "0", educationReq: "", certificationsReq: "", languages: "", responsibilities: "", deliverables: "", budgetMin: "", budgetMax: "", payUnit: "month", negotiable: false, workMode: "onsite", city: "", state: "", joiningDate: "", deadline: "", workingHours: "", urgent: false };
const WSTEPS = ["Opportunity", "Requirements", "Compensation", "Location", "Review"];
export function PostJob() { return <Suspense><PostInner /></Suspense>; }
function PostInner() {
  const sp = useSearchParams(); const router = useRouter(); const toast = useToast(); const editId = Number(sp.get("edit")) || 0;
  const [f, setF] = useState<JobForm>(blankJob); const [step, setStep] = useState(0); const [errs, setErrs] = useState<Record<string, string>>({}); const [busy, setBusy] = useState(false); const [published, setPublished] = useState<any>(null);
  const { data: existing } = useFetch<any>(editId ? `/api/jobs/${editId}` : null); const { data: inds } = useFetch<any>("/api/industries"); const { data: cats } = useFetch<any>("/api/skills?limit=1&withCategories=1");
  const [occTerm, setOccTerm] = useState(""); const [occs, setOccs] = useState<any[]>([]); const [occInfo, setOccInfo] = useState<any>(null);
  useEffect(() => { const j = existing?.job; if (!j) return; setF({ title: j.title, description: j.description, employmentType: j.employmentType, industry: j.industry || "", occupationId: null, occupationText: j.occupation || "", categoryId: j.categoryId, skills: j.skills.map((s: any) => ({ id: s.id, name: s.name, importance: s.importance, mandatory: !!s.mandatory })), minExperience: String(j.minExperience), educationReq: j.educationReq || "", certificationsReq: j.certificationsReq || "", languages: j.languages || "", responsibilities: j.responsibilities || "", deliverables: j.deliverables || "", budgetMin: j.budgetMin ?? "", budgetMax: j.budgetMax ?? "", payUnit: j.payUnit, negotiable: j.negotiable, workMode: j.workMode, city: j.city || "", state: j.state || "", joiningDate: j.joiningDate || "", deadline: j.deadline || "", workingHours: j.workingHours || "", urgent: j.urgent }); }, [existing]);
  useEffect(() => { if (occTerm.length < 2) { setOccs([]); return; } const t = setTimeout(async () => setOccs((await api(`/api/occupations?q=${encodeURIComponent(occTerm)}&limit=7`)).occupations), 180); return () => clearTimeout(t); }, [occTerm]);
  const set = (k: keyof JobForm, v: any) => setF((s) => ({ ...s, [k]: v }));
  const pickOcc = (o: any) => { setOccInfo(o); setOccs([]); setOccTerm(""); setF((s) => ({ ...s, occupationId: o.id, occupationText: o.name, title: s.title || o.name, categoryId: o.category_id ?? s.categoryId, industry: s.industry || o.industry || "", educationReq: s.educationReq || (o.degree_required ? o.qualifications || "" : "Practical experience accepted — no degree required"), certificationsReq: s.certificationsReq || o.certifications || "", skills: [...s.skills, ...o.skills.filter((k: any) => !s.skills.some((x) => x.id === k.id)).map((k: any) => ({ id: k.id, name: k.name, importance: "required" as const, mandatory: false }))].slice(0, 30) })); toast(`Added typical skills for ${o.name}. Adjust as needed.`, "info"); };
  const validate = (s: number) => {
    const e: Record<string, string> = {};
    if (s === 0) { if (f.title.trim().length < 3) e.title = "Give the opportunity a clear title"; if (f.description.trim().length < 20) e.description = "Describe the opportunity (at least 20 characters)"; }
    if (s === 1 && f.skills.length < 1) e.skills = "Add at least one skill";
    if (s === 2) { if (!f.budgetMax || Number(f.budgetMax) < 1) e.budgetMax = "Enter a maximum budget / salary"; if (f.budgetMin && Number(f.budgetMin) > Number(f.budgetMax)) e.budgetMin = "Minimum can't exceed maximum"; }
    if (s === 3 && f.workMode !== "remote" && !f.city.trim()) e.city = "City is required for on-site and hybrid work";
    setErrs(e); return !Object.keys(e).length;
  };
  const submit = async (status: "active" | "draft") => {
    for (let s = 0; s < 4; s++) if (!validate(s)) { setStep(s); toast("Please fix the highlighted fields.", "error"); return; }
    setBusy(true);
    try {
      const body = { ...f, status, categoryId: f.categoryId, occupationId: f.occupationId, minExperience: Number(f.minExperience) || 0, budgetMin: f.budgetMin === "" ? null : Number(f.budgetMin), budgetMax: Number(f.budgetMax), skills: f.skills.map((s) => ({ id: s.id, importance: s.importance, mandatory: s.mandatory })) };
      if (editId) { await api(`/api/jobs/${editId}`, { method: "PUT", body }); toast("Opening updated"); router.push("/recruiter/openings"); }
      else { const r = await api("/api/jobs", { body }); toast(status === "active" ? "Published! Running AI matching…" : "Saved as draft"); if (status === "active") setPublished(r); else router.push("/recruiter/openings"); }
    } catch (x: any) { toast(x.message, "error"); } finally { setBusy(false); }
  };
  if (published) return <PublishedResult id={published.id} title={f.title} />;
  const skillRow = (s: JobForm["skills"][number]) => (
    <div key={s.id} className="flex flex-wrap items-center gap-2 rounded-xl border border-line p-2.5"><span className="flex-1 text-sm font-semibold">{s.name}</span>
      <select aria-label={`${s.name} importance`} className="rounded-lg border border-line bg-surface px-2 py-1 text-xs font-semibold" value={s.importance} onChange={(e) => set("skills", f.skills.map((x) => (x.id === s.id ? { ...x, importance: e.target.value as any, mandatory: e.target.value === "preferred" ? false : x.mandatory } : x)))}><option value="required">Required</option><option value="preferred">Preferred</option></select>
      <label className={cn("flex items-center gap-1 text-xs font-semibold", s.importance === "preferred" && "opacity-40")} title="Candidates without this skill are marked ineligible. Use sparingly."><input type="checkbox" disabled={s.importance === "preferred"} checked={s.mandatory} onChange={(e) => set("skills", f.skills.map((x) => (x.id === s.id ? { ...x, mandatory: e.target.checked } : x)))} className="accent-[#3CC1B7]" />Mandatory</label>
      <button aria-label={`Remove ${s.name}`} onClick={() => set("skills", f.skills.filter((x) => x.id !== s.id))} className="rounded p-1 text-rose-600 hover:bg-rose-500/10"><Trash2 className="h-4 w-4" /></button></div>);
  return (
    <div className="mx-auto max-w-3xl">
      <PageHead title={editId ? "Edit opening" : "Post a Job"} sub="Five quick steps. As soon as you publish, AI recommends candidates." />
      <ol className="mb-6 flex items-center gap-1 overflow-x-auto" aria-label="Steps">{WSTEPS.map((s, i) => <li key={s} className="flex items-center gap-1"><button onClick={() => { if (i <= step || validate(step)) setStep(i); }} className={cn("flex items-center gap-2 whitespace-nowrap rounded-full border px-3 py-1.5 text-sm font-semibold", step === i ? "border-gold bg-gold/25" : "border-line")}><span className={cn("flex h-5 w-5 items-center justify-center rounded-full text-[11px]", step > i ? "bg-gold text-navy" : "bg-ink/10")}>{step > i ? <Check className="h-3 w-3" /> : i + 1}</span>{s}</button>{i < 4 && <span className="h-0.5 w-3 bg-ink/10" />}</li>)}</ol>
      <Card className="p-5 sm:p-7">
        {step === 0 && <div className="space-y-5">
          <Field label="Start from an occupation (optional)" hint="Search any occupation, alias or skill — e.g. “mistri”, “nanny”, “React developer”. We'll suggest skills; not in the list? Just type your own title below."><div className="relative"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-sub" /><input className="input pl-9" value={occTerm} onChange={(e) => setOccTerm(e.target.value)} placeholder="Search occupations…" />
            {occs.length > 0 && <div className="absolute z-20 mt-1 w-full rounded-xl border border-line bg-surface p-1 shadow-lift">{occs.map((o) => <button key={o.id} type="button" onClick={() => pickOcc(o)} className="flex w-full flex-col rounded-lg px-3 py-2 text-left text-sm hover:bg-gold/15"><span className="font-semibold">{o.name}</span><span className="text-xs text-sub">{o.category} · {o.degree_required ? "degree usually required" : "no degree required"}{o.regulated ? " · licence/registration applies" : ""}</span></button>)}</div>}</div></Field>
          {occInfo && <p className="rounded-xl bg-gold/15 p-3 text-xs">Based on <b>{occInfo.name}</b>. {occInfo.regulated && "This occupation is regulated — consider requiring a licence and use manual verification."}</p>}
          <Field label="Job / project title" error={errs.title}><input className="input" value={f.title} onChange={(e) => set("title", e.target.value)} maxLength={120} placeholder="e.g. Logo & Instagram graphics for our bakery" /></Field>
          <Field label="Description" error={errs.description}><textarea className="input min-h-36" value={f.description} onChange={(e) => set("description", e.target.value)} maxLength={5000} placeholder="What needs to be done, for whom, and what good looks like…" /></Field>
          <div className="grid gap-4 sm:grid-cols-2"><Field label="Employment type"><select className="input" value={f.employmentType} onChange={(e) => set("employmentType", e.target.value)}>{Object.entries(EMPLOYMENT_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
            <Field label="Category"><select className="input" value={f.categoryId ?? ""} onChange={(e) => set("categoryId", e.target.value ? Number(e.target.value) : null)}><option value="">Auto / none</option>{cats?.categories?.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
            <Field label="Industry"><input list="jinds" className="input" value={f.industry} onChange={(e) => set("industry", e.target.value)} /><datalist id="jinds">{inds?.industries?.map((i: string) => <option key={i} value={i} />)}</datalist></Field>
            <Field label="Occupation / role label"><input className="input" value={f.occupationText} onChange={(e) => set("occupationText", e.target.value)} placeholder="Any occupation — even if not listed" /></Field></div></div>}
        {step === 1 && <div className="space-y-6">
          <Field label="Skills" error={errs.skills} hint="Search the skill library. Mark each as required or preferred; flag mandatory only for true must-haves."><SkillPicker value={[]} onChange={(v) => { const add = v.filter((x) => !f.skills.some((s) => s.id === x.id)).map((x) => ({ ...x, importance: "required" as const, mandatory: false })); set("skills", [...f.skills, ...add]); }} /></Field>
          <div className="space-y-2">{f.skills.map(skillRow)}{f.skills.length === 0 && <p className="rounded-xl border border-dashed border-line p-4 text-center text-sm text-sub">No skills yet.</p>}</div>
          <div className="grid gap-4 sm:grid-cols-2"><Field label="Minimum experience (years)"><input type="number" min={0} step={0.5} className="input" value={f.minExperience} onChange={(e) => set("minExperience", e.target.value)} /></Field><Field label="Languages"><input className="input" placeholder="Hindi, English" value={f.languages} onChange={(e) => set("languages", e.target.value)} /></Field>
            <Field label="Education requirement" hint="Leave practical where a degree isn't needed."><input className="input" value={f.educationReq} onChange={(e) => set("educationReq", e.target.value)} /></Field><Field label="Certifications / licences"><input className="input" value={f.certificationsReq} onChange={(e) => set("certificationsReq", e.target.value)} /></Field></div>
          <Field label="Responsibilities"><textarea className="input min-h-24" value={f.responsibilities} onChange={(e) => set("responsibilities", e.target.value)} /></Field><Field label="Deliverables"><textarea className="input min-h-24" value={f.deliverables} onChange={(e) => set("deliverables", e.target.value)} /></Field></div>}
        {step === 2 && <div className="space-y-5"><div className="grid gap-4 sm:grid-cols-3"><Field label="Minimum (₹)" error={errs.budgetMin}><input type="number" min={0} className="input" value={f.budgetMin} onChange={(e) => set("budgetMin", e.target.value)} /></Field><Field label="Maximum (₹)" error={errs.budgetMax}><input type="number" min={0} className="input" value={f.budgetMax} onChange={(e) => set("budgetMax", e.target.value)} /></Field>
          <Field label="Payment basis"><select className="input" value={f.payUnit} onChange={(e) => set("payUnit", e.target.value)}><option value="hour">Hourly</option><option value="day">Daily</option><option value="month">Monthly</option><option value="project">Fixed project</option></select></Field></div>
          <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={f.negotiable} onChange={(e) => set("negotiable", e.target.checked)} className="h-4 w-4 accent-[#3CC1B7]" />Budget is negotiable</label>
          <p className="rounded-xl bg-ink/5 p-3 text-xs text-sub">Preview: <b className="text-ink">{payRange(Number(f.budgetMin) || null, Number(f.budgetMax) || null, f.payUnit, f.negotiable)}</b></p></div>}
        {step === 3 && <div className="space-y-5"><Field label="Work arrangement"><div className="flex flex-wrap gap-2">{["remote", "onsite", "hybrid"].map((m) => <button key={m} type="button" aria-pressed={f.workMode === m} onClick={() => set("workMode", m)} className={cn("rounded-full border px-4 py-2 text-sm font-semibold", f.workMode === m ? "border-gold bg-gold/25" : "border-line")}>{MODE_LABEL[m]}</button>)}</div></Field>
          <div className="grid gap-4 sm:grid-cols-2"><Field label={`City${f.workMode === "remote" ? " (optional)" : ""}`} error={errs.city}><input className="input" value={f.city} onChange={(e) => set("city", e.target.value)} /></Field><Field label="State"><input className="input" value={f.state} onChange={(e) => set("state", e.target.value)} /></Field>
            <Field label="Required joining date"><input type="date" className="input" value={f.joiningDate} onChange={(e) => set("joiningDate", e.target.value)} /></Field><Field label="Application deadline"><input type="date" className="input" value={f.deadline} onChange={(e) => set("deadline", e.target.value)} /></Field></div>
          <Field label="Working hours / shift details"><input className="input" placeholder="e.g. 9am–6pm, Mon–Sat" value={f.workingHours} onChange={(e) => set("workingHours", e.target.value)} /></Field>
          <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={f.urgent} onChange={(e) => set("urgent", e.target.checked)} className="h-4 w-4 accent-[#3CC1B7]" />Mark as urgent</label></div>}
        {step === 4 && <div className="space-y-4 text-sm"><h3 className="text-lg font-extrabold">{f.title}</h3><p className="line-clamp-4 text-ink/80">{f.description}</p>
          <div className="grid gap-3 sm:grid-cols-2">{[["Type", EMPLOYMENT_LABEL[f.employmentType]], ["Pay", payRange(Number(f.budgetMin) || null, Number(f.budgetMax) || null, f.payUnit, f.negotiable)], ["Work mode", `${MODE_LABEL[f.workMode]}${f.city ? ` · ${f.city}` : ""}`], ["Experience", `${f.minExperience || 0}+ years`], ["Education", f.educationReq || "Not specified"], ["Joining / deadline", `${f.joiningDate || "—"} / ${f.deadline || "—"}`]].map(([l, v]) => <div key={l} className="rounded-xl bg-ink/5 p-3"><p className="text-[11px] font-bold uppercase text-sub">{l}</p><p className="font-semibold">{v}</p></div>)}</div>
          <div className="flex flex-wrap gap-1.5">{f.skills.map((s) => <Chip key={s.id} tone={s.importance === "required" ? "match" : "default"}>{s.name}{s.mandatory ? " · mandatory" : s.importance === "preferred" ? " · preferred" : ""}</Chip>)}</div>
          <p className="rounded-xl bg-gold/15 p-3 text-xs">When you publish, PICK ME runs the matching engine and shows candidates with explanations. Matching only uses job-related criteria.</p></div>}
      </Card>
      <div className="mt-6 flex items-center justify-between"><Button variant="ghost" icon={<ArrowLeft className="h-4 w-4" />} disabled={step === 0} onClick={() => setStep(step - 1)}>Back</Button>
        <div className="flex gap-2">{step === 4 ? <>{!editId && <Button variant="outline" loading={busy} onClick={() => submit("draft")}>Save draft</Button>}<Button loading={busy} onClick={() => submit("active")} icon={<Sparkles className="h-4 w-4" />}>{editId ? "Save changes" : "Publish & find candidates"}</Button></> : <Button onClick={() => { if (validate(step)) setStep(step + 1); }}>Next<ArrowRight className="h-4 w-4" /></Button>}</div></div>
    </div>
  );
}
function PublishedResult({ id, title }: { id: number; title: string }) {
  const { data, loading } = useFetch<any>(`/api/discover/talent?jobId=${id}`); const [profile, setProfile] = useState<number | null>(null); const [explain, setExplain] = useState<any>(null);
  const top = (data?.talent || []).slice(0, 5);
  return (
    <div className="mx-auto max-w-3xl"><div className="mb-6 rounded-3xl navy-gradient p-8 text-center text-cream"><div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full gold-gradient"><Check className="h-7 w-7 text-navy" /></div><h1 className="text-2xl font-extrabold">“{title}” is live!</h1><p className="mt-1 text-cream/70">Here are your AI-recommended candidates.</p></div>
      <h2 className="mb-3 text-xl font-extrabold">Top matches</h2>
      {loading ? <Skeleton className="h-60" /> : top.length === 0 ? <EmptyState title="No candidates yet" body="No one on PICK ME matches this opening yet. New talent joins daily — we'll notify you." /> : <div className="space-y-3">{top.map((t: any, i: number) => (
        <Card key={t.id} className="p-4"><div className="flex items-center gap-3"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-gold/30 text-sm font-extrabold">{i + 1}</span><Avatar name={t.name} size={44} /><div className="min-w-0 flex-1"><p className="font-bold">{t.name}</p><p className="truncate text-xs text-sub">{t.headline}</p></div><button onClick={() => setExplain(t)}><MatchRing score={t.match.overall} size={52} /></button></div>
          <ul className="mt-3 space-y-1 text-xs">{t.match.strengths.slice(0, 2).map((s: string, k: number) => <li key={k} className="flex gap-1.5"><CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />{s}</li>)}{t.match.gaps[0] && <li className="flex gap-1.5 text-sub">⚠ {t.match.gaps[0]}</li>}</ul>
          <Button size="sm" variant="outline" className="mt-3" onClick={() => setProfile(t.id)}>View profile</Button></Card>))}</div>}
      <div className="mt-6 flex flex-wrap gap-3"><Link href={`/recruiter/discover?jobId=${id}`}><Button icon={<Flame className="h-4 w-4" />}>Swipe through candidates</Button></Link><Link href="/recruiter/openings"><Button variant="outline">My openings</Button></Link></div>
      <TalentProfileModal talentId={profile} jobId={id} onClose={() => setProfile(null)} />{explain && <MatchModal open onClose={() => setExplain(null)} jobId={id} talentId={explain.id} side="recruiter" />}</div>
  );
}

export const CompanyProfile = () => <RecruiterProfileForm />;
void Handshake; void Calendar; void Send; void Progress;
