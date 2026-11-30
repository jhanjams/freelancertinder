"use client";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, BadgeCheck, Calendar, Check, CheckCircle2, FileText, Flag, HelpCircle, MessageCircle, Send, Sparkles, ThumbsDown, ThumbsUp, UserCheck, Wand2, XCircle, Ban, Star, Phone, Mail } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { api, useFetch } from "@/lib/client";
import { Avatar, Badge, Button, Chip, Field, MatchDNA, MatchRing, Modal, Skeleton, useToast, cn } from "@/components/ui";
import { linkedinSearchUrl } from "@/lib/linkedin";
import { AVAIL_LABEL, EMPLOYMENT_LABEL, MODE_LABEL, STATUS_COLORS, inr, payRange, UNIT_LABEL, timeAgo } from "@/lib/format";

// ---------------- Match explanation ----------------
export function MatchPanel({ match, weights, feedback }: { match: any; weights?: any; feedback?: { jobId: number; talentId: number; side: "talent" | "recruiter" } }) {
  const toast = useToast(); const [voted, setVoted] = useState<boolean | null>(null);
  const label = match.overall >= 85 ? "Excellent match" : match.overall >= 70 ? "Strong match" : match.overall >= 50 ? "Good potential" : "Stretch";
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-4"><MatchRing score={match.overall} size={84} /><div><p className="text-xs font-bold uppercase tracking-wide text-sub">Overall compatibility</p><p className="text-2xl font-extrabold">{match.overall}% · {label}</p>{!match.eligible && <Badge tone="red"><AlertTriangle className="h-3 w-3" />Missing mandatory skill</Badge>}</div></div>
      <div><p className="mb-2.5 text-sm font-bold">Match DNA</p><MatchDNA breakdown={match.breakdown} weights={weights} /></div>
      {match.strengths?.length > 0 && <div><p className="mb-2 text-sm font-bold">Why this is a strong match</p><ul className="space-y-1.5 text-sm">{match.strengths.map((s: string, i: number) => <li key={i} className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />{s}</li>)}</ul></div>}
      {match.gaps?.length > 0 && <div><p className="mb-2 text-sm font-bold">Where it's weaker</p><ul className="space-y-1.5 text-sm">{match.gaps.map((s: string, i: number) => <li key={i} className="flex gap-2"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />{s}</li>)}</ul></div>}
      {match.notes?.length > 0 && <p className="text-xs text-sub">{match.notes.join(" ")}</p>}
      <p className="rounded-lg bg-ink/5 p-2.5 text-[11px] text-sub">Scores use job-related criteria only. PICK ME doesn't independently verify skills or qualifications, and never uses age, gender, religion, caste, disability or ethnicity.</p>
      {feedback && <div className="flex items-center justify-between rounded-xl border border-line p-3"><p className="text-sm font-semibold">Was this recommendation relevant?</p>
        <div className="flex gap-2">{([true, false] as const).map((v) => <Button key={String(v)} size="sm" variant={voted === v ? "gold" : "outline"} icon={v ? <ThumbsUp className="h-3.5 w-3.5" /> : <ThumbsDown className="h-3.5 w-3.5" />} onClick={async () => { try { await api("/api/feedback", { body: { ...feedback, relevant: v } }); setVoted(v); toast("Thanks — this helps improve recommendations."); } catch (e: any) { toast(e.message, "error"); } }}>{v ? "Yes" : "No"}</Button>)}</div></div>}
    </div>
  );
}
export function MatchModal({ open, onClose, jobId, talentId, side }: { open: boolean; onClose: () => void; jobId: number; talentId?: number; side: "talent" | "recruiter" }) {
  const { data, loading } = useFetch<any>(open ? `/api/match-explain?jobId=${jobId}${talentId ? `&talentId=${talentId}` : ""}` : null, [jobId, talentId]);
  return <Modal open={open} onClose={onClose} title="Why this match?">{loading || !data?.match ? <Skeleton className="h-64" /> : <MatchPanel match={data.match} weights={data.weights} feedback={{ jobId, talentId: talentId || 0, side }} />}</Modal>;
}

// ---------------- Report / block ----------------
export function ReportDialog({ open, onClose, targetType, targetId, name, canBlock }: { open: boolean; onClose: () => void; targetType: "user" | "job"; targetId: number; name: string; canBlock?: boolean }) {
  const toast = useToast(); const [reason, setReason] = useState("Inappropriate content"); const [details, setDetails] = useState(""); const [busy, setBusy] = useState(false);
  return (
    <Modal open={open} onClose={onClose} title={`Report ${name}`} size="sm" footer={<>{canBlock && targetType === "user" && <Button variant="outline" onClick={async () => { try { await api("/api/blocks", { body: { userId: targetId, block: true } }); toast(`${name} blocked. They can no longer message you.`); onClose(); } catch (e: any) { toast(e.message, "error"); } }} icon={<Ban className="h-4 w-4" />}>Block</Button>}<Button variant="ghost" onClick={onClose}>Cancel</Button>
      <Button variant="danger" loading={busy} onClick={async () => { setBusy(true); try { const r = await api("/api/reports", { body: { targetType, targetId, reason, details } }); toast(r.message); onClose(); } catch (e: any) { toast(e.message, "error"); } finally { setBusy(false); } }}>Submit report</Button></>}>
      <div className="space-y-4"><Field label="Reason"><select className="input" value={reason} onChange={(e) => setReason(e.target.value)}>{["Inappropriate content", "Misleading information", "Spam or scam", "Harassment", "Fake profile or listing", "Other"].map((r) => <option key={r}>{r}</option>)}</select></Field>
        <Field label="Details (optional)"><textarea className="input min-h-20" maxLength={1000} value={details} onChange={(e) => setDetails(e.target.value)} /></Field></div>
    </Modal>
  );
}

// ---------------- Job details ----------------
export function JobDetailModal({ job, onClose, onApply, onExplain, onSave }: { job: any | null; onClose: () => void; onApply?: () => void; onExplain?: () => void; onSave?: () => void }) {
  const [report, setReport] = useState(false);
  if (!job) return null;
  const row = (l: string, v: any) => v ? <div className="flex justify-between gap-4 border-b border-line/60 py-2 text-sm last:border-0"><span className="text-sub">{l}</span><span className="text-right font-semibold">{v}</span></div> : null;
  return (
    <>
      <Modal open={!!job} onClose={onClose} size="lg" title={job.title} footer={<>{onSave && <Button variant="outline" icon={<Star className="h-4 w-4" />} onClick={onSave}>{job.saved ? "Saved" : "Save for later"}</Button>}{job.proposal ? <Badge tone="green"><Check className="h-3 w-3" />Applied · {job.proposal.status.replace("_", " ")}</Badge> : onApply && <Button onClick={onApply} icon={<Send className="h-4 w-4" />}>Apply with a proposal</Button>}</>}>
        <div className="grid gap-6 md:grid-cols-[1.4fr_1fr]">
          <div className="space-y-5">
            <div className="flex items-center gap-3"><Avatar name={job.company.name} src={job.company.logo} size={48} className="!rounded-2xl" /><div><p className="font-bold">{job.company.name}</p><p className="text-xs text-sub">{job.company.industry} {job.isDemo && "· Sample listing"}</p></div></div>
            <div><h3 className="mb-1 font-bold">About this opportunity</h3><p className="whitespace-pre-line text-sm text-ink/80">{job.description}</p></div>
            {job.responsibilities && <div><h3 className="mb-1 font-bold">Responsibilities</h3><p className="whitespace-pre-line text-sm text-ink/80">{job.responsibilities}</p></div>}
            {job.deliverables && <div><h3 className="mb-1 font-bold">Deliverables</h3><p className="whitespace-pre-line text-sm text-ink/80">{job.deliverables}</p></div>}
            <div><h3 className="mb-2 font-bold">Skills</h3><div className="flex flex-wrap gap-1.5">{job.skills.map((s: any) => <Chip key={s.id} tone={s.importance === "required" ? "match" : "default"}>{s.name}{s.mandatory ? " · mandatory" : s.importance === "preferred" ? " · preferred" : ""}</Chip>)}</div></div>
            <button onClick={() => setReport(true)} className="flex items-center gap-1.5 text-xs font-semibold text-sub hover:text-rose-600"><Flag className="h-3.5 w-3.5" />Report this listing</button>
          </div>
          <div className="space-y-4">
            {job.match && <button onClick={onExplain} className="flex w-full items-center gap-3 rounded-2xl border border-line p-3 text-left hover:border-gold"><MatchRing score={job.match.overall} size={60} /><div><p className="text-sm font-bold">Your match</p><p className="text-xs text-sub">Tap for the full breakdown</p></div></button>}
            <div className="rounded-2xl border border-line px-4 py-2">{row("Type", EMPLOYMENT_LABEL[job.employmentType])}{row("Pay", payRange(job.budgetMin, job.budgetMax, job.payUnit, job.negotiable))}{row("Work mode", MODE_LABEL[job.workMode])}{row("Location", job.city ? `${job.city}, ${job.state || ""}` : "Remote")}{row("Experience", job.minExperience ? `${job.minExperience}+ years` : "Freshers welcome")}{row("Education", job.educationReq)}{row("Certifications", job.certificationsReq)}{row("Languages", job.languages)}{row("Joining", job.joiningDate)}{row("Apply by", job.deadline)}{row("Hours", job.workingHours)}</div>
          </div>
        </div>
      </Modal>
      <ReportDialog open={report} onClose={() => setReport(false)} targetType="job" targetId={job.id} name="this listing" />
    </>
  );
}

// ---------------- Match celebration ----------------
export function MatchCelebration({ open, onClose, left, right, onStart, onDetails }: { open: boolean; onClose: () => void; left: { name: string; sub?: string; src?: string | null }; right: { name: string; sub?: string; src?: string | null }; onStart: () => void; onDetails?: () => void }) {
  const confetti = useMemo(() => Array.from({ length: 36 }, (_, i) => ({ id: i, x: Math.random() * 100, d: 2.4 + Math.random() * 2.2, delay: Math.random() * 0.8, c: ["#3CC1B7", "#FBF6EA", "#8FB8E8", "#F28B82", "#34D399"][i % 5], r: Math.random() * 360, s: 6 + Math.random() * 8 })), []);
  useEffect(() => { if (!open) return; const h = (e: KeyboardEvent) => e.key === "Escape" && onClose(); window.addEventListener("keydown", h); return () => window.removeEventListener("keydown", h); }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div role="dialog" aria-modal="true" aria-label="It's a match" className="navy-gradient fixed inset-0 z-[110] flex flex-col items-center justify-center overflow-hidden px-6 text-center text-cream" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          {confetti.map((c) => <motion.span key={c.id} className="absolute top-0 block rounded-sm" style={{ left: `${c.x}%`, width: c.s, height: c.s * 1.6, background: c.c, rotate: c.r }} initial={{ y: -40, opacity: 1 }} animate={{ y: "105vh", rotate: c.r + 360, opacity: [1, 1, 0.8] }} transition={{ duration: c.d, delay: c.delay, ease: "easeIn" }} />)}
          <div aria-hidden className="absolute h-[520px] w-[520px] rounded-full bg-gold/15 blur-3xl" />
          <motion.h1 initial={{ scale: 0.5, opacity: 0, rotate: -6 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} transition={{ type: "spring", damping: 12, delay: 0.15 }} className="relative text-5xl font-black tracking-tight sm:text-7xl"><span className="gold-gradient bg-clip-text text-transparent">IT'S A MATCH!</span></motion.h1>
          <motion.p initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.5 }} className="relative mt-3 max-w-md text-lg text-cream/80">Looks like you have something great to build together.</motion.p>
          <div className="relative mt-10 flex items-center gap-4 sm:gap-8">
            {[left, right].map((p, i) => (
              <motion.div key={i} initial={{ x: i ? 120 : -120, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ type: "spring", damping: 16, delay: 0.35 }} className="flex w-32 flex-col items-center sm:w-44">
                <div className="rounded-full p-1 gold-gradient"><Avatar name={p.name} src={p.src} size={96} className="ring-4 ring-navy" /></div><p className="mt-3 font-bold leading-tight">{p.name}</p>{p.sub && <p className="text-xs text-cream/60">{p.sub}</p>}
              </motion.div>
            ))}
            <motion.div initial={{ scale: 0 }} animate={{ scale: [0, 1.4, 1] }} transition={{ delay: 0.8, duration: 0.5 }} className="absolute left-1/2 top-8 -translate-x-1/2 text-4xl" aria-hidden>💛</motion.div>
          </div>
          <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.9 }} className="relative mt-12 flex w-full max-w-sm flex-col gap-3">
            <Button size="lg" onClick={onStart} icon={<MessageCircle className="h-5 w-5" />}>Start Conversation</Button>
            <Button size="lg" variant="outline" className="!border-white/25 !bg-white/5 !text-cream hover:!bg-white/10" onClick={onDetails || onClose}>View Match Details</Button>
            <button onClick={onClose} className="text-sm font-semibold text-cream/60 hover:text-cream">Keep swiping</button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ---------------- Proposal submission (talent swipe right) ----------------
export function ProposalModal({ job, onClose, onDone }: { job: any | null; onClose: () => void; onDone: (r: { matched: boolean; matchId?: number; conversationId?: number }) => void }) {
  const toast = useToast(); const { data: prof } = useFetch<any>(job ? "/api/profile/talent" : null, [job?.id]); const { data: port } = useFetch<any>(job ? "/api/portfolio" : null, [job?.id]);
  const [skillIds, setSkillIds] = useState<number[]>([]); const [intro, setIntro] = useState(""); const [contrib, setContrib] = useState(""); const [amount, setAmount] = useState<string>(""); const [unit, setUnit] = useState("project"); const [timeline, setTimeline] = useState("");
  const [att, setAtt] = useState<number[]>([]); const [aiBusy, setAiBusy] = useState(false); const [aiSrc, setAiSrc] = useState<string | null>(null); const [busy, setBusy] = useState(false); const [done, setDone] = useState<any>(null); const [errs, setErrs] = useState<Record<string, string>>({}); const [matchOpen, setMatchOpen] = useState(false);
  const jobSkillNames = useMemo(() => new Set((job?.skills || []).map((s: any) => s.name.toLowerCase())), [job]);
  useEffect(() => {
    if (!job) return; setDone(null); setErrs({}); setIntro(""); setContrib(""); setAiSrc(null); setAtt([]); setUnit(job.payUnit); setAmount(job.budgetMax ? String(job.budgetMax) : ""); setTimeline(job.joiningDate ? `Can start by ${job.joiningDate}` : "");
  }, [job?.id]); // eslint-disable-line
  useEffect(() => { if (!prof || !job) return; const matched = new Set((job.match?.matchedSkills || []).map((x: string) => x.toLowerCase())); setSkillIds(prof.skills.filter((s: any) => matched.has(s.name.toLowerCase()) || jobSkillNames.has(s.name.toLowerCase())).map((s: any) => s.id)); }, [prof, job?.id]); // eslint-disable-line
  if (!job) return null;
  const suggested = (prof?.skills || []).filter((s: any) => jobSkillNames.has(s.name.toLowerCase()) || (job.match?.matchedSkills || []).includes(s.name));
  const others = (prof?.skills || []).filter((s: any) => !suggested.includes(s));
  const toggle = (id: number) => setSkillIds((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]));
  const ai = async () => {
    setAiBusy(true);
    try { const r = await api("/api/ai/proposal", { body: { jobId: job.id, highlight: (prof?.skills || []).filter((s: any) => skillIds.includes(s.id)).map((s: any) => s.name) } }); setIntro(r.text); if (!contrib) setContrib(r.contribution); setAiSrc(r.source); toast(r.source === "claude" ? "Drafted by Claude from your profile — edit freely." : "Drafted from your profile with the built-in template (no AI key configured) — edit freely.", "info"); }
    catch (e: any) { toast(e.message, "error"); } finally { setAiBusy(false); }
  };
  const submit = async () => {
    const e: Record<string, string> = {}; if (intro.trim().length < 20) e.intro = "Write a short introduction (at least 20 characters)."; if (amount && Number(amount) < 0) e.amount = "Enter a valid amount."; setErrs(e); if (Object.keys(e).length) return;
    setBusy(true);
    try { const r = await api("/api/proposals", { body: { jobId: job.id, intro, contribution: contrib, amount: amount ? Number(amount) : null, unit, timeline, skillIds, attachments: att, aiAssisted: !!aiSrc } }); setDone(r); }
    catch (x: any) { toast(x.message, "error"); if (x.status === 409) onDone({ matched: false }); } finally { setBusy(false); }
  };
  return (
    <>
      <Modal open={!!job} onClose={() => { if (done) onDone({ matched: !!done.matched, matchId: done.matchId, conversationId: done.conversationId }); else onClose(); }} size="lg" title={done ? "Proposal submitted" : "Send your proposal"}
        footer={done ? <>{done.matched ? <Button onClick={() => onDone({ matched: true, matchId: done.matchId, conversationId: done.conversationId })} icon={<Sparkles className="h-4 w-4" />}>See your match!</Button> : <Button onClick={() => onDone({ matched: false })}>Continue swiping</Button>}<Link href="/talent/applications"><Button variant="outline">Track my applications</Button></Link></> :
          <><Button variant="ghost" onClick={onClose}>Cancel</Button><Button loading={busy} onClick={submit} icon={<Send className="h-4 w-4" />}>Submit proposal</Button></>}>
        {done ? (
          <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="py-6 text-center"><div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full gold-gradient"><Check className="h-8 w-8 text-navy" /></div>
            <h3 className="text-xl font-extrabold">You're in the running!</h3><p className="mx-auto mt-2 max-w-sm text-sm text-sub">{job.company.name} has been notified. {done.matched ? "They already showed interest in you — it's a match!" : "You'll hear back here and in notifications when they respond."}</p></motion.div>
        ) : (
          <div className="space-y-5">
            <div className="flex items-center gap-3 rounded-2xl bg-ink/5 p-3.5"><Avatar name={job.company.name} src={job.company.logo} size={44} className="!rounded-xl" /><div className="min-w-0 flex-1"><p className="truncate font-bold">{job.title}</p><p className="text-xs text-sub">{job.company.name} · {payRange(job.budgetMin, job.budgetMax, job.payUnit, job.negotiable)}</p></div>{job.match && <button onClick={() => setMatchOpen(true)}><MatchRing score={job.match.overall} size={50} /></button>}</div>
            <div className="rounded-2xl border border-gold/40 bg-gold/10 p-3.5 text-sm"><p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-sub">What they require</p><p>{job.skills.filter((s: any) => s.importance === "required").map((s: any) => s.name).join(", ")} · {job.minExperience ? `${job.minExperience}+ yrs` : "beginners welcome"} · {payRange(job.budgetMin, job.budgetMax, job.payUnit, job.negotiable)}{job.deliverables ? ` · Deliver: ${job.deliverables.split("\n")[0]}` : ""}</p></div>
            <Field label="Skills to highlight" hint="We suggested the skills from your profile that fit this opportunity.">
              {!prof ? <Skeleton className="h-8" /> : <div className="space-y-2"><div className="flex flex-wrap gap-1.5">{suggested.map((s: any) => <button type="button" key={s.id} onClick={() => toggle(s.id)} aria-pressed={skillIds.includes(s.id)} className={cn("rounded-lg border px-2.5 py-1 text-xs font-semibold", skillIds.includes(s.id) ? "border-gold bg-gold/30" : "border-line")}>{skillIds.includes(s.id) && "✓ "}{s.name}</button>)}{suggested.length === 0 && <p className="text-xs text-sub">None of your listed skills match directly — pick any that apply below.</p>}</div>
                {others.length > 0 && <details className="text-xs"><summary className="cursor-pointer font-semibold text-sub">More of your skills</summary><div className="mt-2 flex flex-wrap gap-1.5">{others.map((s: any) => <button type="button" key={s.id} onClick={() => toggle(s.id)} aria-pressed={skillIds.includes(s.id)} className={cn("rounded-lg border px-2.5 py-1 font-semibold", skillIds.includes(s.id) ? "border-gold bg-gold/30" : "border-line")}>{s.name}</button>)}</div></details>}</div>}
            </Field>
            <Field label="Short professional introduction" error={errs.intro}>
              <textarea className="input min-h-32" value={intro} onChange={(e) => setIntro(e.target.value)} maxLength={2000} placeholder="Introduce yourself in a few sentences…" />
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2"><Button type="button" variant="soft" size="sm" loading={aiBusy} onClick={ai} icon={<Wand2 className="h-4 w-4" />}>Write with AI</Button>{aiSrc && <span className="text-xs text-sub">{aiSrc === "claude" ? "Drafted by Claude from your real profile" : "Drafted by built-in template (no AI key configured)"} · you can edit</span>}</div>
            </Field>
            <Field label="What can you contribute?"><textarea className="input min-h-20" value={contrib} onChange={(e) => setContrib(e.target.value)} maxLength={1000} placeholder="Deliverables, strengths, how you work…" /></Field>
            <div className="grid gap-4 sm:grid-cols-3"><Field label="Your price (₹)" error={errs.amount}><input type="number" min={0} className="input" value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
              <Field label="Per"><select className="input" value={unit} onChange={(e) => setUnit(e.target.value)}>{Object.entries({ hour: "Hour", day: "Day", month: "Month", project: "Project (fixed)" }).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
              <Field label="Timeline / availability"><input className="input" value={timeline} onChange={(e) => setTimeline(e.target.value)} placeholder="e.g. 5 days" maxLength={120} /></Field></div>
            {port?.items?.length > 0 && <Field label="Attach portfolio (optional)"><div className="flex flex-wrap gap-2">{port.items.map((p: any) => <button type="button" key={p.id} onClick={() => setAtt((l) => (l.includes(p.id) ? l.filter((x) => x !== p.id) : [...l, p.id]))} aria-pressed={att.includes(p.id)} className={cn("flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold", att.includes(p.id) ? "border-gold bg-gold/30" : "border-line")}><FileText className="h-3.5 w-3.5" />{p.title}</button>)}</div></Field>}
          </div>
        )}
      </Modal>
      <MatchModal open={matchOpen} onClose={() => setMatchOpen(false)} jobId={job.id} side="talent" />
    </>
  );
}

// ---------------- Full candidate profile ----------------
export function TalentProfileModal({ talentId, jobId, onClose, extra }: { talentId: number | null; jobId?: number; onClose: () => void; extra?: React.ReactNode }) {
  const { data, loading, error } = useFetch<any>(talentId ? `/api/talent/${talentId}${jobId ? `?jobId=${jobId}` : ""}` : null, [talentId, jobId]); const [report, setReport] = useState(false);
  const t = data?.talent;
  return (
    <>
      <Modal open={!!talentId} onClose={onClose} size="lg" title="Candidate profile">
        {loading ? <Skeleton className="h-72" /> : error ? <p className="text-sm text-rose-600">{error}</p> : t && (
          <div className="space-y-6">
            <div className="flex items-start gap-4"><Avatar name={t.name} src={t.avatar} size={80} /><div className="flex-1"><h3 className="flex items-center gap-1.5 text-2xl font-extrabold">{t.name}{t.verified?.length > 0 && <BadgeCheck className="h-5 w-5 text-gold-dark" />}</h3><p className="text-sub">{t.headline}</p><div className="mt-2 flex flex-wrap gap-1.5">{t.isDemo && <Badge tone="gold">Sample profile</Badge>}{t.occupation && <Badge>{t.occupation}</Badge>}<Badge>{t.city}, {t.state}</Badge><Badge>{t.years} yrs</Badge></div></div>{t.match && <MatchRing score={t.match.overall} size={70} />}</div>
            {t.about && <p className="text-sm leading-relaxed text-ink/80">{t.about}</p>}
            <div className="grid gap-3 sm:grid-cols-3 text-sm"><div className="rounded-xl bg-ink/5 p-3"><p className="text-[11px] font-bold uppercase text-sub">Expects</p><p className="font-bold">{t.expectedAmount ? inr(t.expectedAmount) + (UNIT_LABEL[t.expectedUnit] || "") : "Not set"}</p></div><div className="rounded-xl bg-ink/5 p-3"><p className="text-[11px] font-bold uppercase text-sub">Availability</p><p className="font-bold">{AVAIL_LABEL[t.availability]}</p></div><div className="rounded-xl bg-ink/5 p-3"><p className="text-[11px] font-bold uppercase text-sub">Work mode</p><p className="font-bold">{MODE_LABEL[t.workMode]}</p></div></div>
            <div><h4 className="mb-2 font-bold">Skills</h4><div className="flex flex-wrap gap-1.5">{t.skills.map((s: any) => <Chip key={s.id} tone={t.match?.matchedSkills?.includes(s.name) ? "match" : "default"}>{s.name}</Chip>)}</div></div>
            {t.experience.length > 0 && <div><h4 className="mb-2 font-bold">Experience</h4><ul className="space-y-2 text-sm">{t.experience.map((e: any, i: number) => <li key={i}><b>{e.title}</b>{e.employer && ` · ${e.employer}`} <span className="text-sub">{e.start_year}–{e.end_year || "now"}</span>{e.description && <p className="text-sub">{e.description}</p>}</li>)}</ul></div>}
            <div className="grid gap-4 sm:grid-cols-2"><div><h4 className="mb-2 font-bold">Education</h4><ul className="space-y-1 text-sm">{t.education.map((e: any, i: number) => <li key={i}>{e.qualification}{e.institution && <span className="text-sub"> · {e.institution}</span>}</li>)}{!t.education.length && <li className="text-sub">Not listed</li>}</ul></div>
              <div><h4 className="mb-2 font-bold">Certifications</h4><ul className="space-y-1 text-sm">{t.certifications.map((c: any) => <li key={c.id} className="flex items-center gap-1.5">{c.name} {c.verified ? <Badge tone="green"><BadgeCheck className="h-3 w-3" />Verified</Badge> : <Badge>Self-reported</Badge>}</li>)}{!t.certifications.length && <li className="text-sub">None listed</li>}</ul></div></div>
            {t.portfolio.length > 0 && <div><h4 className="mb-2 font-bold">Portfolio</h4><div className="grid gap-2 sm:grid-cols-3">{t.portfolio.map((p: any) => <div key={p.id} className="rounded-xl p-3 text-navy" style={{ background: p.accent || "#3CC1B7" }}><p className="text-sm font-bold">{p.title}</p><p className="line-clamp-2 text-xs opacity-80">{p.description}</p>{p.file && <a href={`/api/files/${p.file}`} target="_blank" className="mt-1 inline-flex items-center gap-1 text-xs font-bold underline"><FileText className="h-3 w-3" />Open file</a>}{p.link && <a href={p.link} target="_blank" rel="noreferrer" className="ml-2 mt-1 inline-block text-xs font-bold underline">Link</a>}</div>)}</div></div>}
            <div className="rounded-xl border border-line p-3 text-sm">{t.contactVisible ? <div className="space-y-1"><p className="font-semibold">Contact (shared because you matched and they allowed it)</p>{t.phone && <p className="flex items-center gap-2"><Phone className="h-4 w-4" />{t.phone}</p>}{t.email && <p className="flex items-center gap-2"><Mail className="h-4 w-4" />{t.email}</p>}</div> : <p className="text-sub">Contact details are private. Use PICK ME messaging after a match.</p>}</div>
            {t.hasResume && (t.resumeFile ? <a className="inline-flex items-center gap-1.5 text-sm font-semibold underline" target="_blank" href={`/api/files/${t.resumeFile}`}><FileText className="h-4 w-4" />Open résumé (PDF)</a> : <p className="text-xs text-sub">A résumé is on file — it unlocks after a mutual match.</p>)}
            <p className="text-[11px] text-sub">Skills and qualifications are self-reported; PICK ME does not independently verify them unless marked Verified.</p>
            <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm font-semibold">{t.linkedin ? <a className="underline" href={t.linkedin} target="_blank" rel="noopener noreferrer">View their LinkedIn →</a> : <a className="text-sub underline" href={linkedinSearchUrl(t.name, t.occupation || "")} target="_blank" rel="noopener noreferrer">Search for them on LinkedIn →</a>}</div>
            {extra}
            <button onClick={() => setReport(true)} className="flex items-center gap-1.5 text-xs font-semibold text-sub hover:text-rose-600"><Flag className="h-3.5 w-3.5" />Report or block this user</button>
          </div>
        )}
      </Modal>
      {t && <ReportDialog open={report} onClose={() => setReport(false)} targetType="user" targetId={t.id} name={t.name} canBlock />}
    </>
  );
}

// ---------------- Recruiter review (swipe right on a candidate) ----------------
export function ReviewModal({ cand, jobs, jobId, onJobChange, onClose, onResult }: { cand: any | null; jobs: any[]; jobId: number; onJobChange?: (id: number) => void; onClose: () => void; onResult: (r: { action: string; matched?: boolean; matchId?: number; conversationId?: number }) => void }) {
  const toast = useToast(); const [note, setNote] = useState(""); const [busy, setBusy] = useState<string | null>(null); const [mode, setMode] = useState<"" | "interview" | "info">(""); const [when, setWhen] = useState(""); const [imode, setImode] = useState("chat"); const [msg, setMsg] = useState(""); const [explain, setExplain] = useState(false); const [profile, setProfile] = useState(false);
  useEffect(() => { setNote(""); setMode(""); setMsg(""); setWhen(""); }, [cand?.id]);
  if (!cand) return null;
  const m = cand.match; const p = cand.proposal; const job = jobs.find((j) => j.id === jobId);
  const budgetFit = m?.breakdown?.budget ?? 0; const expFit = m?.breakdown?.experience ?? 0;
  const run = async (action: string, extra: any = {}) => {
    setBusy(action);
    try { const r = await api("/api/recruiter/action", { body: { jobId, talentId: cand.id, action, note: note || undefined, ...extra } }); toast({ interest: r.matched ? "It's a match!" : "Interest recorded", shortlist: "Shortlisted", request_info: "Request sent", interview: "Interview invite sent", pass: "Passed" }[action] || "Done"); onResult({ action, matched: r.matched, matchId: r.matchId, conversationId: r.conversationId }); }
    catch (e: any) { toast(e.message, "error"); } finally { setBusy(null); }
  };
  return (
    <>
      <Modal open={!!cand} onClose={onClose} size="lg" title="Review candidate" footer={mode ? <><Button variant="ghost" onClick={() => setMode("")}>Back</Button>{mode === "interview" ? <Button loading={busy === "interview"} onClick={() => { if (!when) return toast("Choose a date and time.", "error"); run("interview", { when, mode: imode }); }} icon={<Calendar className="h-4 w-4" />}>Send invite</Button> : <Button loading={busy === "request_info"} onClick={() => run("request_info", { message: msg })} icon={<Send className="h-4 w-4" />}>Send request</Button>}</> :
        <><Button variant="ghost" loading={busy === "pass"} onClick={() => run("pass")} icon={<XCircle className="h-4 w-4" />}>Pass</Button><Button variant="outline" onClick={() => setMode("info")} icon={<HelpCircle className="h-4 w-4" />}>Request info</Button><Button variant="outline" onClick={() => setMode("interview")} icon={<Calendar className="h-4 w-4" />}>Invite to interview</Button><Button variant="soft" loading={busy === "shortlist"} onClick={() => run("shortlist")} icon={<Star className="h-4 w-4" />}>Shortlist</Button><Button loading={busy === "interest"} onClick={() => run("interest")} icon={<UserCheck className="h-4 w-4" />}>Express interest</Button></>}>
        <div className="space-y-5">
          <div className="flex items-center gap-4"><Avatar name={cand.name} src={cand.avatar} size={64} /><div className="min-w-0 flex-1"><h3 className="text-xl font-extrabold">{cand.name}</h3><p className="line-clamp-2 text-sm text-sub">{cand.headline}</p><button onClick={() => setProfile(true)} className="mt-1 text-xs font-bold underline">View full profile & portfolio</button></div>{m && <button onClick={() => setExplain(true)}><MatchRing score={m.overall} size={66} /></button>}</div>
          <Field label="Considering for opportunity"><select className="input" value={jobId} onChange={(e) => onJobChange?.(Number(e.target.value))} disabled={!onJobChange || jobs.length < 2}>{jobs.map((j) => <option key={j.id} value={j.id}>{j.title}</option>)}</select></Field>
          {p && <div className="rounded-2xl border-2 border-gold bg-gold/10 p-4"><div className="mb-2 flex items-center justify-between"><p className="flex items-center gap-1.5 text-sm font-extrabold"><Send className="h-4 w-4" />Submitted proposal</p><span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", STATUS_COLORS[p.status])}>{p.statusLabel}</span></div>
            <p className="whitespace-pre-line text-sm">{p.intro}</p>{p.contribution && <p className="mt-2 text-sm text-ink/80"><b>Contribution:</b> {p.contribution}</p>}
            <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold"><Badge tone="gold">Asks {p.amount ? inr(p.amount) + (UNIT_LABEL[p.unit] || "") : "—"}</Badge>{p.timeline && <Badge>{p.timeline}</Badge>}{p.aiAssisted && <Badge tone="blue"><Sparkles className="h-3 w-3" />AI-assisted draft</Badge>}{p.skills.map((s: any) => <Chip key={s.id} tone="match">{s.name}</Chip>)}</div></div>}
          {m && <div className="grid gap-3 sm:grid-cols-3 text-sm">
            <div className="rounded-xl bg-ink/5 p-3"><p className="text-[11px] font-bold uppercase text-sub">Skills matched</p><p className="font-bold">{m.matchedSkills.length}/{(job?.skills?.length) || m.matchedSkills.length + m.missingSkills.length}</p><p className="text-xs text-sub">{m.matchedSkills.slice(0, 3).join(", ") || "—"}</p></div>
            <div className="rounded-xl bg-ink/5 p-3"><p className="text-[11px] font-bold uppercase text-sub">Experience</p><p className="font-bold">{cand.years} yrs · {expFit}%</p><p className="text-xs text-sub">{job?.minExperience ? `Needs ${job.minExperience}+` : "No minimum"}</p></div>
            <div className="rounded-xl bg-ink/5 p-3"><p className="text-[11px] font-bold uppercase text-sub">Budget fit</p><p className="font-bold">{budgetFit}%</p><p className="text-xs text-sub">{cand.expectedAmount ? `Expects ${inr(cand.expectedAmount)}${UNIT_LABEL[cand.expectedUnit] || ""}` : "Not specified"}</p></div></div>}
          <div className="text-sm"><p className="mb-1 font-bold">Qualifications</p><p className="text-sub">{[...cand.education.map((e: any) => e.qualification), ...cand.certifications.map((c: any) => c.name + (c.verified ? " (verified)" : " (self-reported)"))].join(" · ") || "None listed — consider practical experience and portfolio."}</p></div>
          {m?.gaps?.length > 0 && <div className="rounded-xl bg-amber-500/10 p-3 text-xs"><b>Honest gaps:</b> {m.gaps.slice(0, 2).join(" ")}</div>}
          {mode === "" && <Field label="Private recruiter notes"><textarea className="input min-h-16" value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} placeholder="Only you can see this." /></Field>}
          {mode === "interview" && <div className="grid gap-4 sm:grid-cols-2 rounded-xl border border-line p-4"><Field label="Date & time"><input type="datetime-local" className="input" value={when} onChange={(e) => setWhen(e.target.value)} /></Field><Field label="Mode"><select className="input" value={imode} onChange={(e) => setImode(e.target.value)}><option value="chat">Chat on PICK ME</option><option value="phone">Phone call</option><option value="in_person">In person</option><option value="online">Online meeting</option></select></Field></div>}
          {mode === "info" && <Field label="What would you like to know?"><textarea className="input min-h-24" value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Ask about recent work, availability, pricing…" /></Field>}
        </div>
      </Modal>
      <MatchModal open={explain} onClose={() => setExplain(false)} jobId={jobId} talentId={cand.id} side="recruiter" />
      <TalentProfileModal talentId={profile ? cand.id : null} jobId={jobId} onClose={() => setProfile(false)} />
    </>
  );
}
void timeAgo; void EMPLOYMENT_LABEL;
