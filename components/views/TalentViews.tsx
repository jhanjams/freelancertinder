"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { ArrowRight, Briefcase, Eye, FileText, Flame, Handshake, Heart, MessageCircle, Search, Send, Sparkles, Star, Trophy, Wand2, Bookmark } from "lucide-react";
import { api, useFetch } from "@/lib/client";
import { Avatar, Badge, Button, Card, ConfirmDialog, EmptyState, ErrorState, Field, MatchRing, Modal, Progress, Skeleton, Tabs, useToast, cn } from "@/components/ui";
import { SwipeDeck } from "@/components/swipe/SwipeDeck";
import { JobSwipeCard } from "@/components/swipe/Cards";
import { JobDetailModal, MatchCelebration, MatchModal, ProposalModal } from "@/components/swipe/Modals";
import { FilterChips, JobFilterBar, emptyJobFilters, toQuery, type JobFilters } from "./Filters";
import { EMPLOYMENT_LABEL, STATUS_COLORS, payRange, timeAgo, inr, UNIT_LABEL } from "@/lib/format";
import { PortfolioManager } from "./PortfolioManager";
import { TalentProfileForm } from "./TalentProfileForm";

const Stat = ({ icon, label, value, href }: { icon: React.ReactNode; label: string; value: any; href?: string }) => {
  const inner = <Card className="p-4 transition hover:border-gold"><div className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-gold/25">{icon}</div><p className="text-2xl font-extrabold">{value}</p><p className="text-xs font-semibold text-sub">{label}</p></Card>;
  return href ? <Link href={href}>{inner}</Link> : inner;
};
export const PageHead = ({ title, sub, action }: { title: string; sub?: string; action?: React.ReactNode }) => <div className="mb-6 flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-2xl font-extrabold sm:text-3xl">{title}</h1>{sub && <p className="mt-1 hidden text-sub sm:block">{sub}</p>}</div>{action}</div>;

// ---------------- Overview ----------------
export function TalentOverview() {
  const { data, loading, error, reload } = useFetch<any>("/api/talent/overview"); const [detail, setDetail] = useState<any>(null);
  if (error) return <ErrorState message={error} retry={reload} />;
  if (loading || !data) return <div className="space-y-4"><Skeleton className="h-40" /><div className="grid grid-cols-2 gap-3 md:grid-cols-5">{[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-24" />)}</div><Skeleton className="h-64" /></div>;
  const m = data.metrics;
  return (
    <div className="space-y-8">
      <div className="navy-gradient relative overflow-hidden rounded-3xl p-6 text-cream sm:p-8">
        <div className="relative z-10 grid gap-6 sm:grid-cols-[1fr_auto] sm:items-center"><div><p className="text-sm font-semibold text-gold">Swipe. Match. Work.</p><h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">Ready to find your next opportunity?</h1><p className="mt-1 max-w-lg text-cream/70">{data.recommendations.length} opportunities were selected for you based on your skills, pay and availability.</p>
          <Link href="/talent/discover" className="mt-5 inline-flex h-12 items-center gap-2 rounded-xl gold-gradient px-6 font-bold text-navy shadow-lift"><Flame className="h-5 w-5" />Discover Opportunities<ArrowRight className="h-4 w-4" /></Link></div>
          <div className="w-full rounded-2xl bg-white/10 p-4 sm:w-64"><div className="mb-2 flex justify-between text-sm font-semibold"><span>Profile completion</span><span>{data.completion.pct}%</span></div><Progress value={data.completion.pct} />{data.completion.missing[0] && <Link href="/talent/profile" className="mt-2 block text-xs text-gold hover:underline">Next: {data.completion.missing[0]} →</Link>}</div></div>
        <div aria-hidden className="absolute -right-10 -top-10 h-56 w-56 rounded-full bg-gold/10 blur-2xl" />
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <Stat icon={<Handshake className="h-5 w-5" />} label="Mutual matches" value={m.matches} href="/talent/matches" /><Stat icon={<Send className="h-5 w-5" />} label="Pending proposals" value={m.pending} href="/talent/applications" />
        <Stat icon={<Briefcase className="h-5 w-5" />} label="Active projects / jobs" value={m.active} href="/talent/applications" /><Stat icon={<Eye className="h-5 w-5" />} label="Profile views" value={m.views} /><Stat icon={<Bookmark className="h-5 w-5" />} label="Saved" value={m.saved} />
      </div>
      <section><div className="mb-4 flex items-end justify-between"><div><h2 className="text-xl font-extrabold">Opportunities Selected for You</h2><p className="text-sm text-sub">Ranked by your match score. Tap a score to see why.</p></div><Link href="/talent/discover" className="text-sm font-bold hover:underline">Swipe through all →</Link></div>
        {data.recommendations.length === 0 ? <EmptyState title="No new recommendations" body="You've seen everything for now. Add more skills to your profile to widen your matches." action={<Link href="/talent/profile"><Button>Update profile</Button></Link>} /> :
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{data.recommendations.map((j: any) => (
            <Card key={j.id} className="flex flex-col p-5"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="line-clamp-2 font-bold leading-snug">{j.title}</p><p className="text-sm text-sub">{j.company.name}</p></div><MatchRing score={j.match.overall} size={52} /></div>
              <p className="mt-3 text-sm font-semibold">{payRange(j.budgetMin, j.budgetMax, j.payUnit)}</p><p className="mt-2 flex-1 rounded-lg bg-gold/15 p-2.5 text-xs"><b>Why recommended:</b> {j.match.strengths[0] || "Related to your profile."}</p>
              <div className="mt-3 flex gap-2"><Button variant="outline" size="sm" className="flex-1" onClick={() => setDetail(j)}>Details</Button><Link href="/talent/discover" className="flex-1"><Button size="sm" className="w-full">Swipe</Button></Link></div></Card>))}</div>}
      </section>
      <div className="grid gap-6 lg:grid-cols-2">
        <section><h2 className="mb-3 text-xl font-extrabold">Recent messages</h2>{data.recentMessages.length === 0 ? <EmptyState icon={<MessageCircle className="h-7 w-7" />} title="No messages yet" body="Messaging unlocks when you match with a recruiter." /> :
          <Card className="divide-y divide-line">{data.recentMessages.map((r: any, i: number) => <Link key={i} href={`/talent/messages?c=${r.cid}`} className="flex gap-3 p-4 hover:bg-gold/10"><Avatar name={r.sender} size={38} /><div className="min-w-0"><p className="text-sm font-bold">{r.sender} <span className="font-normal text-sub">· {timeAgo(r.created_at)}</span></p><p className="truncate text-sm text-sub">{r.body}</p></div></Link>)}</Card>}</section>
        <section><h2 className="mb-3 text-xl font-extrabold">Saved for later</h2>{data.saved.length === 0 ? <EmptyState icon={<Bookmark className="h-7 w-7" />} title="Nothing saved" body="Tap the star on any card to save it here." /> : <Card className="divide-y divide-line">{data.saved.map((s: any) => <Link key={s.id} href="/talent/discover" className="block p-4 text-sm font-semibold hover:bg-gold/10">{s.title}</Link>)}</Card>}</section>
      </div>
      <JobDetailModal job={detail} onClose={() => setDetail(null)} />
    </div>
  );
}

// ---------------- Discover (swipe + list) ----------------
export function TalentDiscover() {
  const router = useRouter(); const toast = useToast();
  const [filters, setFilters] = useState<JobFilters>(emptyJobFilters); const [view, setView] = useState<"swipe" | "list">("swipe");
  const { data, loading, error, reload } = useFetch<any>(`/api/discover/jobs?${toQuery(filters)}`, [JSON.stringify(filters)]); const { data: cats } = useFetch<any>("/api/skills?limit=1&withCategories=1");
  const { data: me } = useFetch<any>("/api/me");
  const [proposalJob, setProposalJob] = useState<any>(null); const [detail, setDetail] = useState<any>(null); const [explain, setExplain] = useState<any>(null); const [celebrate, setCelebrate] = useState<any>(null);
  const resolver = useRef<((ok: boolean) => void) | null>(null);
  const jobs: any[] = data?.jobs || [];
  const askProposal = (job: any) => new Promise<boolean>((res) => { resolver.current = res; setProposalJob(job); });
  const closeProposal = (ok: boolean, r?: any) => {
    const job = proposalJob; setProposalJob(null); resolver.current?.(ok); resolver.current = null;
    if (ok && r?.matched && job) setCelebrate({ job, conversationId: r.conversationId });
  };
  const save = async (j: any) => { try { await api("/api/swipe", { body: { side: "talent", jobId: j.id, action: j.saved ? "unsave" : "save" } }); toast(j.saved ? "Removed from saved" : "Saved for later"); reload(true); } catch (e: any) { toast(e.message, "error"); } };
  const removeFilter = (k: keyof JobFilters, v?: any) => setFilters((f) => ({ ...f, [k]: Array.isArray(f[k]) ? (f[k] as any[]).filter((x: any) => (typeof x === "object" ? x.id !== v : x !== v)) : k === "urgent" ? false : "" }));
  return (
    <div>
      <PageHead title="Discover" sub="Swipe right to apply with a proposal. Swipe left to pass." action={<Tabs value={view} onChange={setView} items={[{ id: "swipe", label: "Swipe" }, { id: "list", label: "List" }]} />} />
      <div className="mb-3"><JobFilterBar value={filters} onApply={setFilters} categories={cats?.categories || []} /></div>
      <div className="mb-5"><FilterChips f={filters} onRemove={removeFilter} /></div>
      {error ? <ErrorState message={error} retry={reload} /> : loading ? <div className="mx-auto max-w-[460px]"><Skeleton className="h-[520px] !rounded-3xl" /></div> : view === "swipe" ? (
        <SwipeDeck items={jobs} disabled={!!proposalJob || !!detail || !!explain || !!celebrate}
          renderCard={(j) => <JobSwipeCard job={j} onExplain={() => setExplain(j)} onOpen={() => setDetail(j)} />}
          onLeft={async (j) => { await api("/api/swipe", { body: { side: "talent", jobId: j.id, action: "left" } }).catch(() => {}); }}
          onRight={async (j) => { if (j.proposal) { toast("You've already applied to this one.", "info"); return false; } return askProposal(j); }}
          onSave={save} onDetails={setDetail} rightLabel="Apply" saveLabel="Save for later"
          empty={<EmptyState icon={<Sparkles className="h-7 w-7" />} title="You're all caught up" body="No more opportunities match these filters. Clear filters or check back soon — we'll notify you about new matches." action={<div className="flex gap-2"><Button variant="outline" onClick={() => setFilters(emptyJobFilters)}>Clear filters</Button><Link href="/talent/profile"><Button>Add skills</Button></Link></div>} />} />
      ) : jobs.length === 0 ? <EmptyState icon={<Search className="h-7 w-7" />} title="No opportunities found" body="Try removing a filter or searching a broader term." action={<Button onClick={() => setFilters(emptyJobFilters)}>Clear all filters</Button>} /> : (
        <div className="grid gap-3 md:grid-cols-2">{jobs.map((j) => (
          <Card key={j.id} className="flex gap-4 p-4"><button onClick={() => setExplain(j)} aria-label="Match breakdown"><MatchRing score={j.match.overall} size={56} /></button><div className="min-w-0 flex-1"><p className="font-bold leading-snug">{j.title}</p><p className="text-sm text-sub">{j.company.name} · {j.workMode === "remote" ? "Remote" : j.city}</p><p className="mt-1 text-sm font-semibold">{payRange(j.budgetMin, j.budgetMax, j.payUnit)}</p>
            <div className="mt-3 flex flex-wrap gap-2"><Button size="sm" variant="outline" onClick={() => setDetail(j)}>Details</Button>{j.proposal ? <Badge tone="green">Applied</Badge> : <Button size="sm" onClick={() => askProposal(j).then((ok) => { if (ok) reload(true); })}>Apply</Button>}<Button size="sm" variant="ghost" onClick={() => save(j)}>{j.saved ? "Saved ✓" : "Save"}</Button></div></div></Card>))}</div>
      )}
      <ProposalModal job={proposalJob} onClose={() => closeProposal(false)} onDone={(r) => closeProposal(true, r)} />
      <JobDetailModal job={detail} onClose={() => setDetail(null)} onSave={detail ? () => save(detail) : undefined} onExplain={() => { setExplain(detail); }} onApply={detail && !detail.proposal ? () => { const j = detail; setDetail(null); askProposal(j).then((ok) => { if (ok) reload(true); }); } : undefined} />
      {explain && <MatchModal open onClose={() => setExplain(null)} jobId={explain.id} side="talent" />}
      <MatchCelebration open={!!celebrate} onClose={() => { setCelebrate(null); reload(true); }} left={{ name: me?.user?.name || "You", sub: "You" }} right={{ name: celebrate?.job.company.name || "", sub: celebrate?.job.title }}
        onStart={() => router.push(`/talent/messages${celebrate?.conversationId ? `?c=${celebrate.conversationId}` : ""}`)} onDetails={() => router.push("/talent/matches")} />
    </div>
  );
}

// ---------------- Applications ----------------
const TIMELINE = ["submitted", "under_review", "shortlisted", "interview_requested", "mutual_match", "hired"];
export function TalentApplications() {
  const { data, loading, error, reload } = useFetch<any>("/api/proposals"); const toast = useToast(); const [tab, setTab] = useState("all"); const [edit, setEdit] = useState<any>(null); const [withdraw, setWithdraw] = useState<any>(null); const [open, setOpen] = useState<any>(null);
  if (error) return <ErrorState message={error} retry={reload} />;
  const all: any[] = data?.proposals || [];
  const groups: Record<string, (p: any) => boolean> = { all: () => true, active: (p) => !["rejected", "withdrawn", "hired"].includes(p.status), matched: (p) => p.matched, hired: (p) => p.status === "hired", closed: (p) => ["rejected", "withdrawn"].includes(p.status) };
  const list = all.filter(groups[tab]);
  return (
    <div>
      <PageHead title="My Applications" sub="Track every proposal and see how recruiters respond." />
      <div className="mb-5"><Tabs value={tab} onChange={setTab} items={[{ id: "all", label: "All", count: all.length }, { id: "active", label: "Active", count: all.filter(groups.active).length }, { id: "matched", label: "Matched", count: all.filter(groups.matched).length }, { id: "hired", label: "Hired", count: all.filter(groups.hired).length }, { id: "closed", label: "Closed", count: all.filter(groups.closed).length }]} /></div>
      {loading ? <div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-32" />)}</div> : list.length === 0 ? <EmptyState icon={<FileText className="h-7 w-7" />} title="No applications here" body="Swipe right on an opportunity to send your first proposal." action={<Link href="/talent/discover"><Button>Discover opportunities</Button></Link>} /> : (
        <div className="space-y-4">{list.map((p) => {
          const idx = TIMELINE.indexOf(p.status); const dead = ["rejected", "withdrawn"].includes(p.status);
          return (
            <Card key={p.id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><button onClick={() => setOpen(p)} className="text-left text-lg font-bold leading-snug hover:underline">{p.job?.title}</button><p className="text-sm text-sub">{p.job?.company.name} · applied {timeAgo(p.createdAt)}</p></div>
                <div className="flex items-center gap-3"><span className={cn("rounded-full px-3 py-1 text-xs font-bold", STATUS_COLORS[p.status])}>{p.statusLabel}</span>{p.liveScore != null && <MatchRing score={p.liveScore} size={46} />}</div></div>
              {!dead && <ol className="mt-4 flex items-center gap-1 overflow-x-auto" aria-label="Progress">{TIMELINE.map((s, i) => <li key={s} className="flex items-center gap-1"><span className={cn("whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold", i <= idx ? "bg-gold/40 text-ink" : "bg-ink/5 text-sub")}>{s.replace("_", " ")}</span>{i < TIMELINE.length - 1 && <span className={cn("h-0.5 w-3 shrink-0", i < idx ? "bg-gold" : "bg-ink/10")} />}</li>)}</ol>}
              {p.employment && <p className="mt-3 rounded-lg bg-emerald-500/10 p-2.5 text-sm font-semibold"><Trophy className="mr-1.5 inline h-4 w-4" />Project status: {p.employment.status.replace("_", " ")}</p>}
              <div className="mt-4 flex flex-wrap gap-2">{p.conversationId && <Link href={`/talent/messages?c=${p.conversationId}`}><Button size="sm" icon={<MessageCircle className="h-4 w-4" />}>Message</Button></Link>}
                <Button size="sm" variant="outline" onClick={() => setOpen(p)}>View details</Button>
                {!["accepted", "hired", "withdrawn", "rejected"].includes(p.status) && <Button size="sm" variant="outline" onClick={() => setEdit(p)}>Edit proposal</Button>}
                {!["hired", "withdrawn", "rejected"].includes(p.status) && <Button size="sm" variant="ghost" onClick={() => setWithdraw(p)}>Withdraw</Button>}</div>
            </Card>);
        })}</div>
      )}
      <Modal open={!!open} onClose={() => setOpen(null)} title={open?.job?.title} size="md">{open && <div className="space-y-4 text-sm"><div className="flex items-center justify-between"><span className={cn("rounded-full px-3 py-1 text-xs font-bold", STATUS_COLORS[open.status])}>{open.statusLabel}</span>{open.matchScore != null && <span className="text-xs text-sub">Match at submission: {open.matchScore}%</span>}</div>
        <div><p className="mb-1 font-bold">Your proposal</p><p className="whitespace-pre-line text-ink/80">{open.intro}</p></div>{open.contribution && <div><p className="mb-1 font-bold">Contribution</p><p className="text-ink/80">{open.contribution}</p></div>}
        <p><b>Your price:</b> {open.amount ? inr(open.amount) + (UNIT_LABEL[open.unit] || "") : "—"} · <b>Timeline:</b> {open.timeline || "—"}</p>
        <div><p className="mb-2 font-bold">Status history</p><ul className="space-y-2 border-l-2 border-gold/50 pl-4">{open.events.map((e: any, i: number) => <li key={i} className="relative"><span className="absolute -left-[22px] top-1 h-2.5 w-2.5 rounded-full bg-gold" /><p className="font-semibold capitalize">{e.status.replace("_", " ")}{e.note ? ` — ${e.note}` : ""}</p><p className="text-xs text-sub">{timeAgo(e.created_at)}</p></li>)}</ul></div></div>}</Modal>
      <EditProposal p={edit} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); toast("Proposal updated"); reload(true); }} />
      <ConfirmDialog open={!!withdraw} onClose={() => setWithdraw(null)} title="Withdraw this proposal?" body="The recruiter will be notified. You can apply again later if the listing is still open." confirmLabel="Withdraw" danger onConfirm={async () => { try { await api(`/api/proposals/${withdraw.id}`, { method: "DELETE" }); toast("Proposal withdrawn"); reload(true); } catch (e: any) { toast(e.message, "error"); } }} />
    </div>
  );
}
function EditProposal({ p, onClose, onSaved }: { p: any; onClose: () => void; onSaved: () => void }) {
  const toast = useToast(); const [f, setF] = useState<any>(null); const [busy, setBusy] = useState(false);
  if (p && (!f || f.id !== p.id)) setF({ id: p.id, intro: p.intro, contribution: p.contribution || "", amount: p.amount ?? "", unit: p.unit || "project", timeline: p.timeline || "" });
  return (
    <Modal open={!!p} onClose={onClose} title="Edit proposal" footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button loading={busy} onClick={async () => { setBusy(true); try { await api(`/api/proposals/${p.id}`, { method: "PUT", body: { intro: f.intro, contribution: f.contribution, amount: f.amount === "" ? null : Number(f.amount), unit: f.unit, timeline: f.timeline } }); onSaved(); } catch (e: any) { toast(e.message, "error"); } finally { setBusy(false); } }}>Save changes</Button></>}>
      {f && <div className="space-y-4"><Field label="Introduction"><textarea className="input min-h-28" value={f.intro} onChange={(e) => setF({ ...f, intro: e.target.value })} /></Field><Field label="Contribution"><textarea className="input min-h-20" value={f.contribution} onChange={(e) => setF({ ...f, contribution: e.target.value })} /></Field>
        <div className="grid gap-4 sm:grid-cols-3"><Field label="Price (₹)"><input type="number" className="input" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} /></Field><Field label="Per"><select className="input" value={f.unit} onChange={(e) => setF({ ...f, unit: e.target.value })}>{["hour", "day", "month", "project"].map((u) => <option key={u}>{u}</option>)}</select></Field><Field label="Timeline"><input className="input" value={f.timeline} onChange={(e) => setF({ ...f, timeline: e.target.value })} /></Field></div></div>}
    </Modal>
  );
}

// ---------------- Portfolio / Profile pages ----------------
export const TalentPortfolio = () => <div><PageHead title="My Portfolio" sub="Work samples, images and documents. Entirely optional." /><PortfolioManager /></div>;
export const TalentProfile = () => <TalentProfileForm />;
void Heart; void Star; void Wand2;
