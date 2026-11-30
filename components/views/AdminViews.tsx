"use client";
import { useMemo, useState, type ReactNode } from "react";
import { Ban, BadgeCheck, Briefcase, Check, FileText, Flag, Handshake, Layers, Merge, Pause, Play, Plus, Search, ShieldCheck, Sparkles, Tags, Trash2, Trophy, UserCheck, Users, X } from "lucide-react";
import { api, useFetch } from "@/lib/client";
import { Avatar, Badge, Button, Card, ConfirmDialog, EmptyState, ErrorState, Field, Modal, Skeleton, Tabs, useToast, cn } from "@/components/ui";
import { PageHead } from "./TalentViews";
import { timeAgo } from "@/lib/format";
import { TalentProfileModal } from "@/components/swipe/Modals";

// ---- tiny chart primitives (SVG, no deps) ----
function Bars({ data, label }: { data: { k: string; n: number }[]; label: string }) {
  const max = Math.max(1, ...data.map((d) => d.n)); const h = 120;
  if (!data.length) return <p className="py-10 text-center text-sm text-sub">No data in this period.</p>;
  return (
    <figure><svg viewBox={`0 0 ${data.length * 36} ${h + 26}`} className="w-full" role="img" aria-label={label}>
      {data.map((d, i) => { const bh = (d.n / max) * h; return <g key={i}><rect x={i * 36 + 6} y={h - bh} width="24" height={bh} rx="5" fill="#3CC1B7" /><text x={i * 36 + 18} y={h - bh - 4} textAnchor="middle" fontSize="9" fontWeight="700" fill="currentColor">{d.n}</text><text x={i * 36 + 18} y={h + 14} textAnchor="middle" fontSize="8" fill="currentColor" opacity=".55">{d.k}</text></g>; })}
    </svg></figure>
  );
}
function Line({ data, label }: { data: { k: string; n: number }[]; label: string }) {
  const max = Math.max(1, ...data.map((d) => d.n)); const w = 400, h = 110;
  if (data.length < 2) return <Bars data={data} label={label} />;
  const pts = data.map((d, i) => [(i / (data.length - 1)) * (w - 20) + 10, h - (d.n / max) * (h - 16) - 4]);
  const path = pts.map((p, i) => `${i ? "L" : "M"}${p[0]},${p[1]}`).join(" ");
  return (<svg viewBox={`0 0 ${w} ${h + 22}`} className="w-full" role="img" aria-label={label}><path d={`${path} L${pts[pts.length - 1][0]},${h} L${pts[0][0]},${h} Z`} fill="#3CC1B7" opacity=".18" /><path d={path} fill="none" stroke="#3CC1B7" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />{pts.map((p, i) => <g key={i}><circle cx={p[0]} cy={p[1]} r="3.5" fill="#3CC1B7" /><text x={p[0]} y={h + 14} textAnchor="middle" fontSize="8" fill="currentColor" opacity=".55">{data[i].k}</text></g>)}</svg>);
}
function HBars({ data }: { data: { name: string; n: number }[] }) {
  const max = Math.max(1, ...data.map((d) => d.n));
  return <div className="space-y-2.5">{data.map((d) => <div key={d.name}><div className="mb-1 flex justify-between text-xs font-semibold"><span>{d.name}</span><span>{d.n}</span></div><div className="h-2 rounded-full bg-ink/10"><div className="h-full rounded-full gold-gradient" style={{ width: `${(d.n / max) * 100}%` }} /></div></div>)}</div>;
}

// ---------------- Overview ----------------
export function AdminOverview() {
  const { data, loading, error, reload } = useFetch<any>("/api/admin/stats");
  if (error) return <ErrorState message={error} retry={reload} />;
  if (loading || !data) return <div className="space-y-4"><Skeleton className="h-24" /><div className="grid grid-cols-2 gap-3 md:grid-cols-4">{[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <Skeleton key={i} className="h-24" />)}</div></div>;
  const t = data.totals, c = data.charts, s = data.success;
  const tiles = [[Users, "Registered users", t.users], [Briefcase, "Active recruiters", t.recruiters], [UserCheck, "Active job seekers", t.talent], [FileText, "Jobs / projects", t.jobs], [Sparkles, "Applications", t.proposals], [Handshake, "Mutual matches", t.matches], [Trophy, "Successful hires", t.hired], [ShieldCheck, "Pending verifications", t.pendingVerification]] as const;
  return (
    <div className="space-y-6"><PageHead title="Admin overview" sub="Live counts from the platform database." />
      <p className="rounded-xl border border-dashed border-gold bg-gold/10 p-3 text-xs"><b>Heads up:</b> {data.note} Currently {t.demoUsers} demo users and {t.demoJobs} demo jobs are seeded sample data.</p>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{tiles.map(([I, l, v]) => <Card key={l} className="p-4"><div className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-gold/25"><I className="h-5 w-5" /></div><p className="text-2xl font-extrabold">{v}</p><p className="text-xs font-semibold text-sub">{l}</p></Card>)}</div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5"><h2 className="mb-2 font-extrabold">User registrations (weekly)</h2><Line data={c.registrations.map((r: any) => ({ k: r.wk, n: r.n }))} label="Registrations per week" /></Card>
        <Card className="p-5"><h2 className="mb-2 font-extrabold">Jobs posted (weekly)</h2><Bars data={c.jobsPosted.map((r: any) => ({ k: r.wk, n: r.n }))} label="Jobs posted per week" /></Card>
        <Card className="p-5"><h2 className="mb-2 font-extrabold">Proposals submitted (weekly)</h2><Bars data={c.proposals.map((r: any) => ({ k: r.wk, n: r.n }))} label="Proposals per week" /></Card>
        <Card className="p-5"><h2 className="mb-2 font-extrabold">Match trend (weekly)</h2><Bars data={c.matches.map((r: any) => ({ k: r.wk, n: r.n }))} label="Matches per week" /></Card>
        <Card className="p-5"><h2 className="mb-3 font-extrabold">Jobs by category</h2><HBars data={c.categories} /></Card>
        <Card className="p-5"><h2 className="mb-3 font-extrabold">Success metrics</h2><dl className="grid grid-cols-2 gap-3 text-sm">
          {[["Proposal → match", `${s.proposalToMatch}%`], ["Hiring conversion (match → hire)", `${s.hiringConversion}%`], ["Recommendation relevance", s.recommendationRelevance == null ? "No feedback yet" : `${s.recommendationRelevance}% (${s.feedbackCount} votes)`], ["Repeat users (2+ sessions)", s.repeatUsers], ["Open reports", t.openReports], ["Pending skill suggestions", t.pendingSkills]].map(([l, v]) => <div key={l as string} className="rounded-xl bg-ink/5 p-3"><dt className="text-[11px] font-bold uppercase text-sub">{l}</dt><dd className="mt-0.5 font-extrabold">{v}</dd></div>)}</dl><p className="mt-3 text-xs text-sub">User satisfaction isn't surveyed yet. Relevance = “Was this recommendation relevant?” votes.</p></Card>
      </div>
      <Card className="p-5"><h2 className="mb-2 font-extrabold">Platform activity (last 14 days)</h2><Bars data={c.activity.map((r: any) => ({ k: r.d.slice(5), n: r.n }))} label="Activity events per day" /></Card>
    </div>
  );
}

// ---------------- Generic table ----------------
function Table({ cols, rows, empty = "Nothing to show." }: { cols: { label: string; render: (r: any) => ReactNode; className?: string }[]; rows: any[]; empty?: string }) {
  if (!rows.length) return <EmptyState title={empty} />;
  return <Card className="scroll-thin overflow-x-auto"><table className="w-full min-w-[640px] text-sm"><thead><tr className="border-b border-line text-left text-[11px] font-bold uppercase tracking-wide text-sub">{cols.map((c) => <th key={c.label} className="p-3">{c.label}</th>)}</tr></thead>
    <tbody>{rows.map((r, i) => <tr key={r.id ?? i} className="border-b border-line/60 last:border-0 hover:bg-gold/5">{cols.map((c) => <td key={c.label} className={cn("p-3 align-middle", c.className)}>{c.render(r)}</td>)}</tr>)}</tbody></table></Card>;
}
const StatusBadge = ({ s }: { s: string }) => <Badge tone={{ active: "green", suspended: "red", paused: "gold", closed: "neutral", removed: "red", open: "red", resolved: "green", dismissed: "neutral", pending: "gold", approved: "green", rejected: "red" }[s] as any || "neutral"}>{s}</Badge>;
const SearchBar = ({ q, setQ, children }: { q: string; setQ: (v: string) => void; children?: ReactNode }) => <div className="mb-4 flex flex-wrap items-center gap-2"><div className="relative min-w-[220px] flex-1"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-sub" /><input className="input pl-9" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search…" aria-label="Search" /></div>{children}</div>;
const DemoTag = ({ r }: { r: any }) => (r.is_demo ? <Badge tone="gold" className="ml-1.5">Sample</Badge> : null);

// ---------------- Users ----------------
export function AdminUsers({ kind }: { kind: "all" | "recruiters" | "jobseekers" }) {
  const [q, setQ] = useState(""); const [role, setRole] = useState(""); const [status, setStatus] = useState(""); const toast = useToast(); const [view, setView] = useState<number | null>(null); const [confirm, setConfirm] = useState<any>(null);
  const url = kind === "all" ? `/api/admin/users?q=${encodeURIComponent(q)}${role ? `&role=${role}` : ""}${status ? `&status=${status}` : ""}` : `/api/admin/${kind}?q=${encodeURIComponent(q)}`;
  const { data, loading, error, reload } = useFetch<any>(url, [q, role, status, kind]);
  const set = async (u: any, s: string) => { try { await api(`/api/admin/users/${u.id}`, { method: "PATCH", body: { status: s } }); toast(s === "suspended" ? "Account suspended" : "Account reactivated"); reload(true); } catch (e: any) { toast(e.message, "error"); } };
  if (error) return <ErrorState message={error} retry={reload} />;
  const titles = { all: "Users", recruiters: "Recruiters", jobseekers: "Job Seekers" };
  return (
    <div><PageHead title={titles[kind]} sub="Search, review and moderate accounts. Admin actions are audit-logged." />
      <SearchBar q={q} setQ={setQ}>{kind === "all" && <><select aria-label="Role" className="input !w-auto" value={role} onChange={(e) => setRole(e.target.value)}><option value="">All roles</option><option value="talent">Job seekers</option><option value="recruiter">Recruiters</option><option value="admin">Admins</option></select><select aria-label="Status" className="input !w-auto" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">Any status</option><option value="active">Active</option><option value="suspended">Suspended</option></select></>}</SearchBar>
      {loading ? <Skeleton className="h-64" /> : <Table rows={data.users} cols={[
        { label: "User", render: (u) => <div className="flex items-center gap-3"><Avatar name={u.name} size={34} /><div><p className="font-semibold">{u.name}<DemoTag r={u} /></p><p className="text-xs text-sub">{u.email}</p></div></div> },
        { label: kind === "recruiters" ? "Company" : kind === "jobseekers" ? "Headline" : "Roles", render: (u) => <span className="text-xs">{u.company || u.headline || (u.roles || "").split(",").join(" · ")}</span> },
        { label: kind === "recruiters" ? "Jobs" : kind === "jobseekers" ? "Proposals" : "Last login", render: (u) => <span className="text-xs">{u.jobs ?? u.proposals ?? (u.last_login_at ? timeAgo(u.last_login_at) : "—")}</span> },
        { label: "Status", render: (u) => <StatusBadge s={u.status} /> },
        { label: "Actions", render: (u) => <div className="flex gap-1.5"><Button size="sm" variant="outline" onClick={() => setView(u.id)}>View</Button>{!(u.roles || "").includes("admin") && (u.status === "active" ? <Button size="sm" variant="ghost" className="!text-rose-600" icon={<Ban className="h-3.5 w-3.5" />} onClick={() => setConfirm(u)}>Suspend</Button> : <Button size="sm" variant="soft" onClick={() => set(u, "active")}>Reactivate</Button>)}</div> },
      ]} />}
      <UserDetail id={view} onClose={() => setView(null)} />
      <ConfirmDialog open={!!confirm} onClose={() => setConfirm(null)} title={`Suspend ${confirm?.name}?`} body="They'll be signed out immediately, can't log in, and their active listings are paused. You can reactivate them any time." confirmLabel="Suspend" danger onConfirm={async () => { await set(confirm, "suspended"); }} />
    </div>
  );
}
function UserDetail({ id, onClose }: { id: number | null; onClose: () => void }) {
  const { data, loading } = useFetch<any>(id ? `/api/admin/users/${id}` : null, [id]);
  return (
    <Modal open={!!id} onClose={onClose} title="User profile" size="lg">{loading || !data ? <Skeleton className="h-48" /> : <div className="space-y-4 text-sm">
      <div className="flex items-center gap-3"><Avatar name={data.user.name} size={56} /><div><p className="text-lg font-extrabold">{data.user.name}</p><p className="text-sub">{data.user.email} · {data.user.phone || "no phone"}</p><div className="mt-1 flex gap-1.5">{data.roles.map((r: string) => <Badge key={r}>{r}</Badge>)}<StatusBadge s={data.user.status} />{data.user.is_demo ? <Badge tone="gold">Sample</Badge> : null}</div></div></div>
      {data.talent && <div className="rounded-xl bg-ink/5 p-3"><p className="font-bold">{data.talent.headline}</p><p className="text-sub">{data.talent.city}, {data.talent.state} · {data.talent.years} yrs · {data.talent.skills.map((s: any) => s.name).join(", ")}</p></div>}
      {data.company && <div className="rounded-xl bg-ink/5 p-3"><p className="font-bold">{data.company.name}</p><p className="text-sub">{data.company.industry} · {data.company.location}</p></div>}
      <div><p className="mb-1 font-bold">Reports against this user ({data.reports.length})</p>{data.reports.map((r: any) => <p key={r.id} className="text-xs text-sub">• {r.reason} — {r.details || "no details"} <StatusBadge s={r.status} /></p>)}</div></div>}</Modal>
  );
}

export function AdminCompanies() {
  const [q, setQ] = useState(""); const { data, loading, error, reload } = useFetch<any>(`/api/admin/companies?q=${encodeURIComponent(q)}`, [q]);
  if (error) return <ErrorState message={error} retry={reload} />;
  return <div><PageHead title="Companies" sub="Organisations and individual clients who hire on PICK ME." /><SearchBar q={q} setQ={setQ} />{loading ? <Skeleton className="h-64" /> : <Table rows={data.companies} cols={[{ label: "Company", render: (c) => <div className="flex items-center gap-3"><Avatar name={c.name} size={34} className="!rounded-xl" /><div><p className="font-semibold">{c.name}</p><p className="text-xs text-sub">{c.is_individual ? "Individual client" : c.industry}</p></div></div> }, { label: "Location", render: (c) => c.location || "—" }, { label: "Size", render: (c) => c.size || "—" }, { label: "Jobs", render: (c) => c.jobs }, { label: "Owner", render: (c) => <StatusBadge s={c.owner_status || "active"} /> }]} />}</div>;
}

export function AdminJobs() {
  const [q, setQ] = useState(""); const toast = useToast(); const { data, loading, error, reload } = useFetch<any>(`/api/admin/jobs?q=${encodeURIComponent(q)}`, [q]); const [rm, setRm] = useState<any>(null);
  const set = async (j: any, status: string) => { try { await api(`/api/admin/jobs/${j.id}`, { method: "PATCH", body: { status } }); toast(`Listing ${status}`); reload(true); } catch (e: any) { toast(e.message, "error"); } };
  if (error) return <ErrorState message={error} retry={reload} />;
  return (
    <div><PageHead title="Jobs & Projects" sub="Monitor recruitment activity and moderate listings." /><SearchBar q={q} setQ={setQ} />
      {loading ? <Skeleton className="h-64" /> : <Table rows={data.jobs} cols={[{ label: "Listing", render: (j) => <div><p className="font-semibold">{j.title}<DemoTag r={j} /></p><p className="text-xs text-sub">{j.company} · {j.employment_type.replace("_", " ")} · {j.city || "Remote"}</p></div> }, { label: "Proposals", render: (j) => j.proposals }, { label: "Reports", render: (j) => (j.reports ? <Badge tone="red"><Flag className="h-3 w-3" />{j.reports}</Badge> : "—") }, { label: "Status", render: (j) => <StatusBadge s={j.status} /> },
        { label: "Actions", render: (j) => <div className="flex gap-1.5">{j.status === "active" ? <Button size="sm" variant="outline" icon={<Pause className="h-3.5 w-3.5" />} onClick={() => set(j, "paused")}>Pause</Button> : j.status !== "removed" && <Button size="sm" variant="outline" icon={<Play className="h-3.5 w-3.5" />} onClick={() => set(j, "active")}>Activate</Button>}{j.status !== "removed" && <Button size="sm" variant="ghost" className="!text-rose-600" icon={<Trash2 className="h-3.5 w-3.5" />} onClick={() => setRm(j)}>Remove</Button>}</div> }]} />}
      <ConfirmDialog open={!!rm} onClose={() => setRm(null)} title="Remove this listing?" body={`“${rm?.title}” will be hidden from everyone and the recruiter will be notified.`} confirmLabel="Remove" danger onConfirm={async () => { await set(rm, "removed"); }} />
    </div>
  );
}
export function AdminApplications() { const { data, loading, error, reload } = useFetch<any>("/api/admin/applications"); if (error) return <ErrorState message={error} retry={reload} />; return <div><PageHead title="Applications" sub="All proposals across the platform." />{loading ? <Skeleton className="h-64" /> : <Table rows={data.applications} cols={[{ label: "Candidate", render: (a) => a.talent }, { label: "Opening", render: (a) => <span>{a.job}<span className="block text-xs text-sub">{a.company}</span></span> }, { label: "Match", render: (a) => (a.match_score != null ? a.match_score + "%" : "—") }, { label: "Status", render: (a) => <Badge>{a.status.replace("_", " ")}</Badge> }, { label: "Submitted", render: (a) => timeAgo(a.created_at) }]} />}</div>; }
export function AdminMatches() { const { data, loading, error, reload } = useFetch<any>("/api/admin/matches"); if (error) return <ErrorState message={error} retry={reload} />; return <div><PageHead title="Matches" sub="Mutual matches and their hiring outcome." />{loading ? <Skeleton className="h-64" /> : <Table rows={data.matches} cols={[{ label: "Candidate", render: (a) => a.talent }, { label: "Opening", render: (a) => <span>{a.job}<span className="block text-xs text-sub">{a.company}</span></span> }, { label: "Score", render: (a) => (a.score != null ? a.score + "%" : "—") }, { label: "Outcome", render: (a) => (a.employment ? <Badge tone="green">{a.employment.replace("_", " ")}</Badge> : <Badge>Matched</Badge>) }, { label: "Matched", render: (a) => timeAgo(a.created_at) }]} />}</div>; }

// ---------------- Skill database ----------------
export function AdminSkills() {
  const toast = useToast(); const [tab, setTab] = useState<"skills" | "pending" | "occupations">("skills"); const [q, setQ] = useState(""); const [cat, setCat] = useState("");
  const { data: cats } = useFetch<any>("/api/admin/categories");
  const sk = useFetch<any>(tab === "occupations" ? null : `/api/admin/skills?q=${encodeURIComponent(q)}${tab === "pending" ? "&status=pending" : ""}${cat ? `&category=${cat}` : ""}`, [tab, q, cat]);
  const oc = useFetch<any>(tab === "occupations" ? `/api/admin/occupations?q=${encodeURIComponent(q)}` : null, [tab, q]);
  const [edit, setEdit] = useState<any>(null); const [add, setAdd] = useState(false); const [merge, setMerge] = useState<any>(null); const [addOcc, setAddOcc] = useState(false);
  const reload = () => { sk.reload(true); oc.reload(true); };
  const patch = async (id: number, body: any, msg: string) => { try { await api(`/api/admin/skills/${id}`, { method: "PATCH", body }); toast(msg); reload(); } catch (e: any) { toast(e.message, "error"); } };
  return (
    <div><PageHead title="Skill Database" sub="The searchable taxonomy that powers profiles, listings and matching. Changes apply instantly — no code changes needed." action={<div className="flex gap-2">{tab === "occupations" ? <Button icon={<Plus className="h-4 w-4" />} onClick={() => setAddOcc(true)}>Add occupation</Button> : <Button icon={<Plus className="h-4 w-4" />} onClick={() => setAdd(true)}>Add skill</Button>}</div>} />
      <div className="mb-4"><Tabs value={tab} onChange={(v) => { setTab(v); setQ(""); }} items={[{ id: "skills", label: "Skills" }, { id: "pending", label: "Pending suggestions", count: sk.data && tab === "pending" ? sk.data.skills.length : undefined }, { id: "occupations", label: "Occupations" }]} /></div>
      <SearchBar q={q} setQ={setQ}>{tab !== "occupations" && <select aria-label="Category" className="input !w-auto" value={cat} onChange={(e) => setCat(e.target.value)}><option value="">All categories</option>{cats?.categories.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>}</SearchBar>
      {tab !== "occupations" ? (sk.loading ? <Skeleton className="h-64" /> : <Table empty={tab === "pending" ? "No pending suggestions 🎉" : "No skills found"} rows={sk.data?.skills || []} cols={[
        { label: "Skill", render: (s) => <div><p className="font-semibold">{s.name}{s.status === "pending" && <Badge tone="gold" className="ml-1.5">Pending</Badge>}{!s.active && s.status !== "pending" && <Badge tone="red" className="ml-1.5">Inactive</Badge>}</p><p className="text-xs text-sub">{s.aliases ? `Aliases: ${s.aliases}` : "No aliases"}</p></div> },
        { label: "Category", render: (s) => <span className="text-xs">{s.category || "—"}</span> }, { label: "Used by", render: (s) => <span className="text-xs">{s.users} users · {s.jobs} jobs{s.suggested_by ? ` · by ${s.suggested_by}` : ""}</span> },
        { label: "Actions", render: (s) => <div className="flex flex-wrap gap-1.5">{s.status === "pending" ? <><Button size="sm" icon={<Check className="h-3.5 w-3.5" />} onClick={() => patch(s.id, { status: "approved" }, "Skill approved")}>Approve</Button><Button size="sm" variant="ghost" className="!text-rose-600" icon={<X className="h-3.5 w-3.5" />} onClick={() => patch(s.id, { status: "rejected" }, "Suggestion rejected")}>Reject</Button><Button size="sm" variant="outline" icon={<Merge className="h-3.5 w-3.5" />} onClick={() => setMerge(s)}>Merge</Button></> : <><Button size="sm" variant="outline" onClick={() => setEdit(s)}>Edit</Button><Button size="sm" variant="outline" icon={<Merge className="h-3.5 w-3.5" />} onClick={() => setMerge(s)}>Merge</Button><Button size="sm" variant="ghost" onClick={() => patch(s.id, { active: !s.active }, s.active ? "Skill deactivated" : "Skill reactivated")}>{s.active ? "Deactivate" : "Activate"}</Button></>}</div> },
      ]} />) : oc.loading ? <Skeleton className="h-64" /> : <Table rows={oc.data?.occupations || []} cols={[{ label: "Occupation", render: (o) => <div><p className="font-semibold">{o.name}{!o.active && <Badge tone="red" className="ml-1.5">Inactive</Badge>}</p><p className="text-xs text-sub">{o.aliases ? `Also: ${o.aliases}` : ""}</p></div> }, { label: "Category", render: (o) => <span className="text-xs">{o.category}<br />{o.subcategory}</span> }, { label: "Requirements", render: (o) => <span className="text-xs">{o.degree_required ? o.qualifications || "Degree" : "No degree required"}{o.certifications ? ` · ${o.certifications}` : ""}{o.regulated ? " · regulated" : ""}</span> }, { label: "Skills", render: (o) => o.skills }, { label: "", render: (o) => <Button size="sm" variant="ghost" onClick={async () => { await api(`/api/admin/occupations/${o.id}`, { method: "PATCH", body: { active: !o.active } }); toast(o.active ? "Deactivated" : "Activated"); reload(); }}>{o.active ? "Deactivate" : "Activate"}</Button> }]} />}
      <SkillForm open={add || !!edit} skill={edit} cats={cats?.categories || []} onClose={() => { setAdd(false); setEdit(null); }} onSaved={() => { setAdd(false); setEdit(null); reload(); }} />
      <MergeDialog from={merge} onClose={() => setMerge(null)} onDone={() => { setMerge(null); reload(); }} />
      <OccForm open={addOcc} cats={cats?.categories || []} onClose={() => setAddOcc(false)} onSaved={() => { setAddOcc(false); reload(); }} />
    </div>
  );
}
function SkillForm({ open, skill, cats, onClose, onSaved }: any) {
  const toast = useToast(); const [f, setF] = useState<any>({ name: "", categoryId: "", aliases: "" }); const [busy, setBusy] = useState(false); const [key, setKey] = useState<any>(null);
  if (open && key !== (skill?.id ?? "new")) { setKey(skill?.id ?? "new"); setF({ name: skill?.name || "", categoryId: skill?.category_id ?? "", aliases: skill?.aliases || "" }); }
  if (!open && key !== null) setKey(null);
  return (
    <Modal open={open} onClose={onClose} title={skill ? "Edit skill" : "Add skill"} size="sm" footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button loading={busy} onClick={async () => { setBusy(true); try { const body = { name: f.name, categoryId: f.categoryId ? Number(f.categoryId) : null, aliases: f.aliases }; if (skill) await api(`/api/admin/skills/${skill.id}`, { method: "PATCH", body }); else await api("/api/admin/skills", { body }); toast("Saved"); onSaved(); } catch (e: any) { toast(e.message, "error"); } finally { setBusy(false); } }}>Save</Button></>}>
      <div className="space-y-4"><Field label="Name"><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field><Field label="Category"><select className="input" value={f.categoryId} onChange={(e) => setF({ ...f, categoryId: e.target.value })}><option value="">—</option>{cats.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field><Field label="Aliases / synonyms" hint="Comma separated, e.g. ReactJS, React.js"><input className="input" value={f.aliases} onChange={(e) => setF({ ...f, aliases: e.target.value })} /></Field></div></Modal>
  );
}
function MergeDialog({ from, onClose, onDone }: any) {
  const toast = useToast(); const [q, setQ] = useState(""); const { data } = useFetch<any>(from ? `/api/admin/skills?q=${encodeURIComponent(q)}` : null, [q, from?.id]); const [busy, setBusy] = useState(false);
  return (
    <Modal open={!!from} onClose={onClose} title={`Merge “${from?.name}” into…`} size="md"><p className="mb-3 text-sm text-sub">All users, listings and proposals using this skill move to the target. “{from?.name}” becomes an alias of it.</p>
      <input className="input mb-3" placeholder="Search target skill…" value={q} onChange={(e) => setQ(e.target.value)} /><div className="scroll-thin max-h-64 space-y-1 overflow-y-auto">{data?.skills.filter((s: any) => s.id !== from?.id && s.status === "approved").slice(0, 30).map((s: any) => <button key={s.id} disabled={busy} onClick={async () => { setBusy(true); try { await api("/api/admin/skills/merge", { body: { fromId: from.id, toId: s.id } }); toast(`Merged into ${s.name}`); onDone(); } catch (e: any) { toast(e.message, "error"); } finally { setBusy(false); } }} className="flex w-full justify-between rounded-lg border border-line px-3 py-2 text-left text-sm hover:border-gold hover:bg-gold/10"><span className="font-semibold">{s.name}</span><span className="text-xs text-sub">{s.category}</span></button>)}</div></Modal>
  );
}
function OccForm({ open, cats, onClose, onSaved }: any) {
  const toast = useToast(); const [f, setF] = useState<any>({ name: "", categoryId: "", subcategory: "", aliases: "", skills: "", qualifications: "", certifications: "", degreeRequired: false, regulated: false }); const [busy, setBusy] = useState(false);
  return (
    <Modal open={open} onClose={onClose} title="Add occupation" footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button loading={busy} onClick={async () => { setBusy(true); try { await api("/api/admin/occupations", { body: { ...f, categoryId: f.categoryId ? Number(f.categoryId) : null } }); toast("Occupation added"); setF({ ...f, name: "", aliases: "", skills: "" }); onSaved(); } catch (e: any) { toast(e.message, "error"); } finally { setBusy(false); } }}>Save</Button></>}>
      <div className="space-y-4"><Field label="Occupation name"><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <div className="grid gap-4 sm:grid-cols-2"><Field label="Category"><select className="input" value={f.categoryId} onChange={(e) => setF({ ...f, categoryId: e.target.value })}><option value="">—</option>{cats.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field><Field label="Subcategory"><input className="input" value={f.subcategory} onChange={(e) => setF({ ...f, subcategory: e.target.value })} /></Field></div>
        <Field label="Alternative names" hint="Comma separated"><input className="input" value={f.aliases} onChange={(e) => setF({ ...f, aliases: e.target.value })} /></Field><Field label="Associated skills" hint="Comma separated; unknown skills are created automatically"><input className="input" value={f.skills} onChange={(e) => setF({ ...f, skills: e.target.value })} /></Field>
        <div className="grid gap-4 sm:grid-cols-2"><Field label="Qualification"><input className="input" value={f.qualifications} onChange={(e) => setF({ ...f, qualifications: e.target.value })} /></Field><Field label="Certifications / licences"><input className="input" value={f.certifications} onChange={(e) => setF({ ...f, certifications: e.target.value })} /></Field></div>
        <div className="flex gap-6 text-sm font-semibold"><label className="flex items-center gap-2"><input type="checkbox" checked={f.degreeRequired} onChange={(e) => setF({ ...f, degreeRequired: e.target.checked })} className="accent-[#3CC1B7]" />Degree usually required</label><label className="flex items-center gap-2"><input type="checkbox" checked={f.regulated} onChange={(e) => setF({ ...f, regulated: e.target.checked })} className="accent-[#3CC1B7]" />Regulated (licence)</label></div></div></Modal>
  );
}

// ---------------- Categories ----------------
export function AdminCategories() {
  const toast = useToast(); const { data, loading, error, reload } = useFetch<any>("/api/admin/categories"); const [name, setName] = useState(""); const [rn, setRn] = useState<any>(null);
  if (error) return <ErrorState message={error} retry={reload} />;
  return (
    <div><PageHead title="Categories" sub="Employment categories used for skills, occupations and listings." />
      <Card className="mb-4 flex gap-2 p-4"><input className="input" placeholder="New category name" value={name} onChange={(e) => setName(e.target.value)} /><Button icon={<Plus className="h-4 w-4" />} onClick={async () => { try { await api("/api/admin/categories", { body: { name } }); toast("Category added"); setName(""); reload(true); } catch (e: any) { toast(e.message, "error"); } }}>Add</Button></Card>
      {loading ? <Skeleton className="h-64" /> : <Table rows={data.categories} cols={[{ label: "Category", render: (c) => rn?.id === c.id ? <input autoFocus className="input" defaultValue={c.name} onBlur={async (e) => { if (e.target.value.trim() && e.target.value !== c.name) { await api(`/api/admin/categories/${c.id}`, { method: "PATCH", body: { name: e.target.value } }); toast("Renamed"); reload(true); } setRn(null); }} /> : <span className="font-semibold">{c.name}{!c.active && <Badge tone="red" className="ml-1.5">Inactive</Badge>}</span> }, { label: "Skills", render: (c) => c.skills }, { label: "Occupations", render: (c) => c.occupations }, { label: "", render: (c) => <div className="flex gap-1.5"><Button size="sm" variant="outline" onClick={() => setRn(c)}>Rename</Button><Button size="sm" variant="ghost" onClick={async () => { await api(`/api/admin/categories/${c.id}`, { method: "PATCH", body: { active: !c.active } }); reload(true); }}>{c.active ? "Deactivate" : "Activate"}</Button></div> }]} />}</div>
  );
}

// ---------------- Reports ----------------
export function AdminReports() {
  const toast = useToast(); const { data, loading, error, reload } = useFetch<any>("/api/admin/reports");
  if (error) return <ErrorState message={error} retry={reload} />;
  const set = async (r: any, status: string) => { await api(`/api/admin/reports/${r.id}`, { method: "PATCH", body: { status } }); toast(`Report ${status}`); reload(true); };
  return <div><PageHead title="Reports" sub="Reported profiles and listings." />{loading ? <Skeleton className="h-64" /> : <Table empty="No reports 🎉" rows={data.reports} cols={[{ label: "Target", render: (r) => <div><p className="font-semibold">{r.target}</p><p className="text-xs text-sub">{r.target_type}</p></div> }, { label: "Reason", render: (r) => <div><p>{r.reason}</p><p className="text-xs text-sub">{r.details}</p></div> }, { label: "Reporter", render: (r) => r.reporter }, { label: "Status", render: (r) => <StatusBadge s={r.status} /> }, { label: "", render: (r) => r.status === "open" ? <div className="flex gap-1.5"><Button size="sm" onClick={() => set(r, "resolved")}>Resolve</Button><Button size="sm" variant="ghost" onClick={() => set(r, "dismissed")}>Dismiss</Button></div> : null }]} />}</div>;
}

// ---------------- Verification ----------------
export function AdminVerification() {
  const toast = useToast(); const { data, loading, error, reload } = useFetch<any>("/api/admin/verification"); const [rv, setRv] = useState<any>(null); const [note, setNote] = useState(""); const [busy, setBusy] = useState(false);
  if (error) return <ErrorState message={error} retry={reload} />;
  const act = async (status: string) => { setBusy(true); try { await api(`/api/admin/verification/${rv.id}`, { method: "PATCH", body: { status, note } }); toast(`Marked ${status}`); setRv(null); setNote(""); reload(true); } catch (e: any) { toast(e.message, "error"); } finally { setBusy(false); } };
  return (
    <div><PageHead title="Verification Requests" sub="Manually review credentials. Nothing shows as Verified until you approve it." />
      {loading ? <Skeleton className="h-64" /> : <Table empty="No verification requests" rows={data.requests} cols={[{ label: "User", render: (r) => <div><p className="font-semibold">{r.name}{r.is_demo ? <Badge tone="gold" className="ml-1.5">Sample</Badge> : null}</p><p className="text-xs text-sub">{r.email}</p></div> }, { label: "Credential", render: (r) => <div><p className="font-semibold">{r.kind}</p><p className="text-xs text-sub">{r.detail}</p></div> }, { label: "Document", render: (r) => r.document_file ? <a className="text-xs font-bold underline" target="_blank" href={`/api/files/${r.document_file}`}>Open</a> : <span className="text-xs text-sub">None</span> }, { label: "Status", render: (r) => <StatusBadge s={r.status} /> }, { label: "", render: (r) => r.status === "pending" ? <Button size="sm" onClick={() => setRv(r)}>Review</Button> : <span className="text-xs text-sub">{timeAgo(r.reviewed_at || r.created_at)}</span> }]} />}
      <Modal open={!!rv} onClose={() => setRv(null)} title="Review credential" size="md" footer={<><Button variant="ghost" onClick={() => setRv(null)}>Cancel</Button><Button variant="danger" loading={busy} onClick={() => act("rejected")} icon={<X className="h-4 w-4" />}>Reject</Button><Button loading={busy} onClick={() => act("approved")} icon={<BadgeCheck className="h-4 w-4" />}>Approve</Button></>}>
        {rv && <div className="space-y-3 text-sm"><p><b>{rv.name}</b> · {rv.kind}</p><p className="rounded-xl bg-ink/5 p-3">{rv.detail}</p>{rv.document_file ? <a className="font-bold underline" target="_blank" href={`/api/files/${rv.document_file}`}>Open uploaded document</a> : <p className="text-sub">No document attached.</p>}<Field label="Note to user (optional)"><textarea className="input" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} /></Field></div>}</Modal></div>
  );
}

// ---------------- Platform settings ----------------
export function AdminSettings() {
  const toast = useToast(); const { data, loading, reload } = useFetch<any>("/api/admin/settings"); const { data: audit } = useFetch<any>("/api/admin/audit"); const [w, setW] = useState<any>(null); const [busy, setBusy] = useState(false);
  const weights = w || data?.weights; const total = weights ? Object.values(weights as Record<string, number>).reduce((a, b) => a + b, 0) : 0;
  const LABEL: Record<string, string> = { skills: "Required skills", experience: "Experience", budget: "Budget / salary", qualifications: "Qualifications", location: "Location & work mode", availability: "Availability" };
  return (
    <div className="space-y-6"><PageHead title="Platform Settings" sub="Matching weights and the admin audit log." />
      <Card className="p-5"><h2 className="mb-1 font-extrabold">AI matching weights</h2><p className="mb-4 text-sm text-sub">Must total 100. Applies instantly to all match scores. Never add protected characteristics here — scoring is job-related only.</p>
        {loading || !weights ? <Skeleton className="h-40" /> : <div className="space-y-4">{Object.keys(LABEL).map((k) => <div key={k} className="grid items-center gap-3 sm:grid-cols-[180px_1fr_60px]"><label className="text-sm font-semibold" htmlFor={`w-${k}`}>{LABEL[k]}</label><input id={`w-${k}`} type="range" min={0} max={60} value={weights[k]} onChange={(e) => setW({ ...weights, [k]: Number(e.target.value) })} className="accent-[#3CC1B7]" /><span className="text-right text-sm font-bold">{weights[k]}%</span></div>)}
          <div className="flex items-center justify-between"><p className={cn("text-sm font-bold", total === 100 ? "text-emerald-600" : "text-rose-600")}>Total: {total}%</p><div className="flex gap-2"><Button variant="ghost" onClick={() => setW({ skills: 35, experience: 20, budget: 15, qualifications: 10, location: 10, availability: 10 })}>Reset defaults</Button><Button disabled={total !== 100} loading={busy} onClick={async () => { setBusy(true); try { await api("/api/admin/settings", { method: "PUT", body: { weights } }); toast("Weights saved"); setW(null); reload(true); } catch (e: any) { toast(e.message, "error"); } finally { setBusy(false); } }}>Save weights</Button></div></div></div>}</Card>
      <Card className="p-5"><h2 className="mb-3 font-extrabold">Audit log</h2>{!audit ? <Skeleton className="h-32" /> : audit.logs.length === 0 ? <p className="text-sm text-sub">No admin actions yet.</p> : <div className="scroll-thin max-h-80 overflow-y-auto"><table className="w-full text-sm"><tbody>{audit.logs.map((l: any) => <tr key={l.id} className="border-b border-line/60"><td className="py-2 pr-3 font-mono text-xs">{l.action}</td><td className="pr-3 text-xs text-sub">{l.target_type} #{l.target_id} {l.detail}</td><td className="pr-3 text-xs">{l.admin}</td><td className="text-right text-xs text-sub">{timeAgo(l.created_at)}</td></tr>)}</tbody></table></div>}</Card></div>
  );
}
void useMemo; void Tags; void Layers; void TalentProfileModal;
