"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { FileSignature, ArrowLeft, BadgeCheck, Ban, Bell, Check, CheckCheck, Flag, Handshake, MessageCircle, Send, ShieldCheck, Trophy, Upload } from "lucide-react";
import { api, useFetch } from "@/lib/client";
import { Avatar, Badge, Button, Card, EmptyState, ErrorState, Field, MatchRing, Skeleton, Toggle, useToast, cn, ConfirmDialog } from "@/components/ui";
import { JobDetailModal, ReportDialog, TalentProfileModal } from "@/components/swipe/Modals";
import { PageHead } from "./TalentViews";
import { timeAgo, STATUS_COLORS } from "@/lib/format";
import { uploadFile } from "./PortfolioManager";
import { AgreementModal } from "@/components/AgreementModal";
import { LinkedInShare } from "@/components/LinkedInShare";

// ---------------- Messages ----------------
export function Messages({ mode }: { mode: string }) { return <Suspense><MessagesInner mode={mode} /></Suspense>; }
function MessagesInner({ mode }: { mode: string }) {
  const sp = useSearchParams(); const toast = useToast(); const { data, loading, error, reload } = useFetch<any>("/api/conversations");
  const [active, setActive] = useState<number | null>(Number(sp.get("c")) || null); const [msgs, setMsgs] = useState<any[]>([]); const [me, setMe] = useState(0); const [text, setText] = useState(""); const [sending, setSending] = useState(false);
  const [agree, setAgree] = useState(false); const [profile, setProfile] = useState(false); const [job, setJob] = useState<any>(null); const [report, setReport] = useState(false); const endRef = useRef<HTMLDivElement>(null); const lastId = useRef(0);
  const convs: any[] = data?.conversations || []; const conv = convs.find((c) => c.id === active);
  useEffect(() => { if (!active && convs[0] && typeof window !== "undefined" && window.innerWidth >= 1024) setActive(convs[0].id); }, [convs, active]);
  useEffect(() => { // load + poll (Supabase Realtime would replace this in production)
    if (!active) return; let stop = false; setMsgs([]); lastId.current = 0;
    const tick = async () => { try { const r = await api(`/api/conversations/${active}/messages?after=${lastId.current}`); if (stop) return; setMe(r.me); if (r.messages.length) { lastId.current = r.messages[r.messages.length - 1].id; setMsgs((m) => [...m, ...r.messages.filter((x: any) => !m.some((y) => y.id === x.id))]); reload(true); } } catch {} };
    tick(); const t = setInterval(tick, 3000); return () => { stop = true; clearInterval(t); };
  }, [active]); // eslint-disable-line
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs.length, active]);
  const send = async () => { const b = text.trim(); if (!b || !active) return; setSending(true); try { await api(`/api/conversations/${active}/messages`, { body: { body: b } }); setText(""); const r = await api(`/api/conversations/${active}/messages?after=${lastId.current}`); if (r.messages.length) { lastId.current = r.messages[r.messages.length - 1].id; setMsgs((m) => [...m, ...r.messages.filter((x: any) => !m.some((y) => y.id === x.id))]); } reload(true); } catch (e: any) { toast(e.message, "error"); } finally { setSending(false); } };
  if (error) return <ErrorState message={error} retry={reload} />;
  const reasonLabel: Record<string, string> = { match: "Mutual match", interview: "Interview invite", info_request: "Info request" };
  return (
    <div><PageHead title="Messages" sub="Conversations unlock on a mutual match, an interview invite, or an information request." />
      {loading ? <Skeleton className="h-96" /> : convs.length === 0 ? <EmptyState icon={<MessageCircle className="h-7 w-7" />} title="No conversations yet" body={mode === "talent" ? "When a recruiter matches with you, your conversation appears here." : "Match with a candidate or send an interview invite to start a conversation."} action={<Link href={`/${mode}/${mode === "talent" ? "discover" : "applications"}`}><Button>{mode === "talent" ? "Discover opportunities" : "Review applications"}</Button></Link>} /> : (
        <Card className="grid h-[calc(100dvh-14rem)] min-h-[480px] overflow-hidden lg:grid-cols-[320px_1fr]">
          <div className={cn("scroll-thin overflow-y-auto border-r border-line", active && "hidden lg:block")}>
            {convs.map((c) => <button key={c.id} onClick={() => setActive(c.id)} className={cn("flex w-full gap-3 border-b border-line/60 p-4 text-left hover:bg-gold/10", active === c.id && "bg-gold/15")}>
              <Avatar name={c.other.name || "?"} src={c.other.avatar_url} size={44} /><div className="min-w-0 flex-1"><div className="flex items-center justify-between gap-2"><p className="truncate font-bold">{c.other.name}</p>{c.last && <span className="shrink-0 text-[11px] text-sub">{timeAgo(c.last.created_at)}</span>}</div><p className="truncate text-xs font-semibold text-sub">{c.job?.title}</p><div className="flex items-center justify-between gap-2"><p className={cn("truncate text-sm", c.unread ? "font-semibold" : "text-sub")}>{c.last?.body || "No messages yet"}</p>{c.unread > 0 && <span className="shrink-0 rounded-full bg-gold px-1.5 text-[11px] font-extrabold text-navy">{c.unread}</span>}</div></div></button>)}
          </div>
          <div className={cn("flex min-h-0 flex-col", !active && "hidden lg:flex")}>
            {!conv ? <div className="m-auto text-sm text-sub">Select a conversation</div> : <>
              <div className="flex items-center gap-3 border-b border-line p-3.5"><button className="rounded-lg p-1.5 hover:bg-ink/5 lg:hidden" onClick={() => setActive(null)} aria-label="Back"><ArrowLeft className="h-5 w-5" /></button><Avatar name={conv.other.name} src={conv.other.avatar_url} size={40} />
                <div className="min-w-0 flex-1"><p className="truncate font-bold">{conv.other.name}</p><p className="truncate text-xs text-sub"><Badge tone="gold" className="mr-1.5">{reasonLabel[conv.reason]}</Badge>{conv.job?.title}</p></div>
                {mode === "recruiter" ? <Button size="sm" variant="outline" onClick={() => setProfile(true)}>Profile</Button> : <Button size="sm" variant="outline" onClick={async () => { const r = await api(`/api/jobs/${conv.job.id}`).catch(() => null); if (r) setJob(r.job); }}>Job</Button>}
                {conv.matched && <Button size="sm" variant="soft" icon={<FileSignature className="h-4 w-4" />} onClick={() => setAgree(true)}>Agreement</Button>}<button onClick={() => setReport(true)} aria-label="Report or block" title="Report or block" className="rounded-lg p-2 text-sub hover:bg-rose-500/10 hover:text-rose-600"><Flag className="h-4 w-4" /></button></div>
              <div className="scroll-thin flex-1 space-y-2 overflow-y-auto bg-ink/[.03] p-4">
                {msgs.map((m, i) => m.is_system ? <p key={m.id} className="mx-auto max-w-md rounded-xl bg-gold/20 px-3 py-2 text-center text-xs font-medium">{m.body}</p> :
                  <div key={m.id} className={cn("flex", m.sender_id === me ? "justify-end" : "justify-start")}><div className={cn("max-w-[80%] rounded-2xl px-3.5 py-2 text-sm", m.sender_id === me ? "rounded-br-md bg-navy text-cream dark:bg-gold dark:text-navy" : "rounded-bl-md bg-surface shadow-card")}><p className="whitespace-pre-wrap break-words">{m.body}</p>
                    <p className="mt-0.5 flex items-center justify-end gap-1 text-[10px] opacity-60">{new Date(m.created_at.replace(" ", "T") + "Z").toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}{m.sender_id === me && (m.read_at ? <CheckCheck className="h-3 w-3 text-sky-400" aria-label="Read" /> : <Check className="h-3 w-3" aria-label="Sent" />)}</p></div></div>)}
                <div ref={endRef} /></div>
              <form onSubmit={(e) => { e.preventDefault(); send(); }} className="safe-bottom flex gap-2 border-t border-line p-3"><input className="input" placeholder="Write a message…" value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} aria-label="Message" /><Button disabled={!text.trim()} loading={sending} icon={<Send className="h-4 w-4" />} aria-label="Send">Send</Button></form></>}
          </div></Card>)}
      <TalentProfileModal talentId={profile && conv ? conv.other.id : null} jobId={conv?.job?.id} onClose={() => setProfile(false)} />
      <JobDetailModal job={job} onClose={() => setJob(null)} />
      {conv && conv.matched && <AgreementModal open={agree} onClose={() => setAgree(false)} jobId={conv.job.id} talentId={conv.talentId} />}
      {conv && <ReportDialog open={report} onClose={() => setReport(false)} targetType="user" targetId={conv.other.id} name={conv.other.name} canBlock />}
    </div>
  );
}

// ---------------- Notifications ----------------
export function Notifications() {
  const { data, loading, error, reload } = useFetch<any>("/api/notifications?limit=200"); const router = useRouter();
  if (error) return <ErrorState message={error} retry={reload} />;
  const icons: Record<string, any> = { match: Handshake, hire: Trophy, message: MessageCircle };
  return (
    <div><PageHead title="Notifications" sub="Your full notification history." action={data?.unread > 0 ? <Button variant="outline" size="sm" icon={<CheckCheck className="h-4 w-4" />} onClick={async () => { await api("/api/notifications", { body: { all: true } }); reload(true); }}>Mark all read</Button> : undefined} />
      {loading ? <Skeleton className="h-64" /> : !data.notifications.length ? <EmptyState icon={<Bell className="h-7 w-7" />} title="Nothing here yet" body="Match alerts, proposal updates and messages show up here." /> : <Card className="divide-y divide-line">{data.notifications.map((n: any) => { const I = icons[n.type] || Bell; return (
        <button key={n.id} onClick={async () => { if (!n.read) await api("/api/notifications", { body: { id: n.id } }); if (n.link) router.push(n.link); else reload(true); }} className={cn("flex w-full gap-3 p-4 text-left hover:bg-gold/10", !n.read && "bg-gold/10")}><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold/25"><I className="h-5 w-5" /></div><div className="min-w-0 flex-1"><p className="font-semibold">{n.title}</p><p className="text-sm text-sub">{n.body}</p><p className="mt-0.5 text-xs text-sub/80">{timeAgo(n.created_at)}</p></div>{!n.read && <span className="mt-2 h-2.5 w-2.5 rounded-full bg-gold" />}</button>); })}</Card>}
    </div>
  );
}

// ---------------- Matches ----------------
export function Matches({ mode }: { mode: "talent" | "recruiter" }) {
  const { data, loading, error, reload } = useFetch<any>(`/api/matches?side=${mode}`); const toast = useToast(); const [hire, setHire] = useState<any>(null); const [profile, setProfile] = useState<any>(null); const [agree, setAgree] = useState<any>(null);
  if (error) return <ErrorState message={error} retry={reload} />;
  const list: any[] = data?.matches || [];
  const EMP = ["match_confirmed", "interview_stage", "offer_made", "hired", "in_progress", "completed", "cancelled"];
  return (
    <div><PageHead title={mode === "talent" ? "My Matches" : "Matches"} sub="Mutual interest on both sides. A match unlocks messaging — agree the terms together, and the recruiter confirms the hire." />
      {loading ? <Skeleton className="h-48" /> : list.length === 0 ? <EmptyState icon={<Handshake className="h-7 w-7" />} title="No matches yet" body={mode === "talent" ? "Apply to opportunities — when a recruiter swipes right on you, it's a match." : "When you express interest in a candidate who has applied, you'll match."} action={<Link href={`/${mode}/${mode === "talent" ? "discover" : "applications"}`}><Button>{mode === "talent" ? "Start swiping" : "Review applications"}</Button></Link>} /> :
        <div className="grid gap-4 md:grid-cols-2">{list.map((m) => {
          const other = mode === "talent" ? { name: m.company?.name || "Client", sub: m.job?.title, avatar: m.company?.logo_url } : { name: m.talent.name, sub: m.talent.headline, avatar: m.talent.avatar_url };
          return (
            <Card key={m.id} className="p-5"><div className="flex items-center gap-3"><div className="rounded-full p-0.5 gold-gradient"><Avatar name={other.name} src={other.avatar} size={52} className="ring-2 ring-surface" /></div><div className="min-w-0 flex-1"><p className="truncate font-bold">{other.name}</p><p className="truncate text-xs text-sub">{other.sub}</p></div><MatchRing score={m.score ?? 0} size={52} /></div>
              <p className="mt-3 text-sm"><b>For:</b> {m.job?.title}</p><p className="text-xs text-sub">Matched {timeAgo(m.createdAt)}</p>
              <div className="mt-3 flex flex-wrap gap-2">{m.proposalStatus && <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-bold", STATUS_COLORS[m.proposalStatus])}>{m.proposalStatus.replace("_", " ")}</span>}{m.employment && <Badge tone="green"><Trophy className="h-3 w-3" />{m.employment.status.replace("_", " ")}</Badge>}</div>
              <div className="mt-4 flex flex-wrap gap-2">{m.conversationId && <Link href={`/${mode}/messages?c=${m.conversationId}`}><Button size="sm" icon={<MessageCircle className="h-4 w-4" />}>Message</Button></Link>}
                <Button size="sm" variant="outline" icon={<FileSignature className="h-4 w-4" />} onClick={() => setAgree(m)}>Agreement</Button>
                {mode === "recruiter" && <Button size="sm" variant="outline" onClick={() => setProfile(m)}>View profile</Button>}
                {mode === "recruiter" && !m.employment && <Button size="sm" variant="gold" icon={<Trophy className="h-4 w-4" />} onClick={() => setHire(m)}>Confirm Hire</Button>}
                {mode === "recruiter" && m.employment && <select aria-label="Employment status" className="rounded-lg border border-line bg-surface px-2 text-xs font-semibold" value={m.employment.status} onChange={async (e) => { try { await api(`/api/employment/${m.employment.id}`, { method: "PUT", body: { status: e.target.value } }); toast("Status updated"); reload(true); } catch (x: any) { toast(x.message, "error"); } }}>{EMP.map((st) => <option key={st} value={st}>{st.replace("_", " ")}</option>)}</select>}</div></Card>);
        })}</div>}
      <TalentProfileModal talentId={profile?.talentId ?? null} jobId={profile?.jobId} onClose={() => setProfile(null)} />
      {agree && <AgreementModal open onClose={() => setAgree(null)} jobId={agree.jobId} talentId={agree.talentId} onChanged={() => reload(true)} />}
      <ConfirmDialog open={!!hire} onClose={() => setHire(null)} title="Confirm this hire?" body={`This confirms ${hire?.talent?.name} for “${hire?.job?.title}” and creates a tracking record. Only confirm after you've agreed terms.`} confirmLabel="Confirm Hire" onConfirm={async () => { try { await api("/api/recruiter/action", { body: { jobId: hire.jobId, talentId: hire.talentId, action: "hire" } }); toast("Hire confirmed 🎉"); reload(true); } catch (e: any) { toast(e.message, "error"); } }} />
    </div>
  );
}

// ---------------- Settings ----------------
export function SettingsView({ mode }: { mode: "talent" | "recruiter" }) {
  const toast = useToast(); const { data, reload } = useFetch<any>("/api/settings"); const { data: ver, reload: reloadVer } = useFetch<any>("/api/verification"); const { data: blocked, reload: reloadBlocked } = useFetch<any>("/api/blocks");
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "" }); const [pwBusy, setPwBusy] = useState(false); const [v, setV] = useState({ kind: "", detail: "" }); const [vFile, setVFile] = useState<File | null>(null); const [vBusy, setVBusy] = useState(false); const fileRef = useRef<HTMLInputElement>(null);
  const savePrivacy = async (patch: any) => { const next = { showPhone: data.showPhone, showEmail: data.showEmail, discoverable: data.discoverable, publicProfile: data.publicProfile, ...patch }; try { await api("/api/settings", { method: "PUT", body: next }); toast("Privacy updated"); reload(true); } catch (e: any) { toast(e.message, "error"); } };
  return (
    <div className="mx-auto max-w-3xl space-y-6"><PageHead title="Settings" />
      <Card className="space-y-3 p-5"><h2 className="font-extrabold">Privacy</h2>{data && <>
        <Toggle checked={data.discoverable} onChange={(x) => savePrivacy({ discoverable: x })} label="Discoverable by recruiters" hint="Turn off to hide your profile from candidate discovery. Proposals you send are still visible to that recruiter." />
        {mode === "talent" && <><Toggle checked={data.publicProfile} onChange={(x) => savePrivacy({ publicProfile: x })} label="Public profile page (for sharing)" hint="Creates a shareable page with your name, headline, skills and selected work — no phone, email or pay. Off by default." />{data.publicProfile && <div className="rounded-xl border border-line p-3.5"><p className="mb-2 text-sm font-semibold">Share your profile on LinkedIn</p><LinkedInShare path={`/u/${data.id}`} text="I'm open to freelance work — here's my profile on Pick Me:" label="Post my profile to LinkedIn" /></div>}</>}
        <Toggle checked={data.showPhone} onChange={(x) => savePrivacy({ showPhone: x })} label="Share my phone number with matched recruiters" hint="Off by default. Only people you've matched with can ever see it." />
        <Toggle checked={data.showEmail} onChange={(x) => savePrivacy({ showEmail: x })} label="Share my email with matched recruiters" hint="Off by default." /></>}</Card>
      <Card className="p-5"><h2 className="mb-1 font-extrabold">Verification</h2><p className="mb-4 text-sm text-sub">PICK ME does not independently verify every claim. Regulated roles (nursing, childcare, medical, legal) can submit a licence or registration for manual admin review. Only approved items show a <b>Verified</b> badge.</p>
        <div className="space-y-2">{ver?.requests?.map((r: any) => <div key={r.id} className="flex items-center justify-between gap-3 rounded-xl border border-line p-3 text-sm"><div><p className="font-semibold">{r.kind}</p><p className="text-xs text-sub">{r.detail}{r.admin_note ? ` · Admin: ${r.admin_note}` : ""}</p></div><Badge tone={r.status === "approved" ? "green" : r.status === "rejected" ? "red" : "gold"}>{r.status === "approved" && <BadgeCheck className="h-3 w-3" />}{r.status}</Badge></div>)}{!ver?.requests?.length && <p className="rounded-xl border border-dashed border-line p-3 text-center text-sm text-sub">Not submitted</p>}</div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2"><Field label="What are you verifying?"><input className="input" placeholder="e.g. Nursing council registration" value={v.kind} onChange={(e) => setV({ ...v, kind: e.target.value })} /></Field><Field label="Licence / registration details"><input className="input" value={v.detail} onChange={(e) => setV({ ...v, detail: e.target.value })} /></Field></div>
        <div className="mt-3 flex flex-wrap items-center gap-3"><input ref={fileRef} type="file" accept="image/jpeg,image/png,application/pdf" className="hidden" onChange={(e) => setVFile(e.target.files?.[0] || null)} /><Button variant="outline" size="sm" icon={<Upload className="h-4 w-4" />} onClick={() => fileRef.current?.click()}>{vFile ? vFile.name : "Attach document (private)"}</Button>
          <Button size="sm" loading={vBusy} icon={<ShieldCheck className="h-4 w-4" />} onClick={async () => { setVBusy(true); try { let documentFile: string | undefined; if (vFile) documentFile = (await uploadFile("verification", vFile)).name; await api("/api/verification", { body: { ...v, documentFile } }); toast("Submitted for review"); setV({ kind: "", detail: "" }); setVFile(null); reloadVer(true); } catch (e: any) { toast(e.message, "error"); } finally { setVBusy(false); } }}>Request verification</Button></div></Card>
      <Card className="p-5"><h2 className="mb-3 font-extrabold">Change password</h2><div className="grid gap-3 sm:grid-cols-2"><Field label="Current password"><input type="password" className="input" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} autoComplete="current-password" /></Field><Field label="New password"><input type="password" className="input" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} autoComplete="new-password" /></Field></div>
        <Button className="mt-3" loading={pwBusy} onClick={async () => { setPwBusy(true); try { await api("/api/settings", { method: "PUT", body: pw }); toast("Password changed"); setPw({ currentPassword: "", newPassword: "" }); } catch (e: any) { toast(e.message, "error"); } finally { setPwBusy(false); } }}>Update password</Button></Card>
      <Card className="p-5"><h2 className="mb-3 font-extrabold">Blocked users</h2>{blocked?.blocked?.length ? blocked.blocked.map((b: any) => <div key={b.id} className="flex items-center justify-between border-b border-line py-2 text-sm last:border-0"><span>{b.name}</span><Button size="sm" variant="outline" icon={<Ban className="h-4 w-4" />} onClick={async () => { await api("/api/blocks", { body: { userId: b.id, block: false } }); toast("Unblocked"); reloadBlocked(true); }}>Unblock</Button></div>) : <p className="text-sm text-sub">You haven't blocked anyone.</p>}</Card>
      <p className="text-center text-xs text-sub">Mode: {mode}. Use the top bar to switch between finding work and hiring on the same account.</p>
    </div>
  );
}
