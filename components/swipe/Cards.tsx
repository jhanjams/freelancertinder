"use client";
import { ArrowUpRight, BadgeCheck, Building2, CalendarDays, CheckCircle2, ClipboardList, FolderOpen, MapPin, User, Wallet, Zap } from "lucide-react";
import { Avatar, Badge, Chip, MatchRing } from "@/components/ui";
import { AVAIL_LABEL, EMPLOYMENT_LABEL, MODE_LABEL, payRange, inr, UNIT_LABEL } from "@/lib/format";

const dl = (d?: string | null) => (d ? new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : null);
const stop = { onPointerDownCapture: (e: React.PointerEvent) => e.stopPropagation() };
const Label = ({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) => <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-sub">{icon}{children}</p>;

/** Project card (talent swipes on it): WHO is hiring, WHAT they want, and WHAT they require at a glance. */
export function JobSwipeCard({ job, onExplain, onOpen }: { job: any; onExplain?: () => void; onOpen?: () => void }) {
  const mine = new Set<string>(job.match?.matchedSkills || []);
  const req = job.skills.filter((s: any) => s.importance === "required"); const pref = job.skills.filter((s: any) => s.importance !== "required");
  const needs: string[] = [
    req.length ? `Skills: ${req.map((s: any) => s.name).join(", ")}` : "",
    job.minExperience ? `${job.minExperience}+ years of experience` : "Beginners welcome",
    job.deliverables ? `Deliver: ${job.deliverables.split("\n")[0]}` : "",
    job.educationReq ? `Education: ${job.educationReq}` : "",
    `${payRange(job.budgetMin, job.budgetMax, job.payUnit)}${job.negotiable ? " (negotiable)" : ""}`,
    job.deadline || job.joiningDate ? `${job.deadline ? "Apply by" : "Start"} ${dl(job.deadline || job.joiningDate)}` : "",
    job.workMode === "remote" ? "Work remotely" : `${MODE_LABEL[job.workMode]} · ${job.city}`,
  ].filter(Boolean);
  return (
    <div className="flex h-full select-none flex-col overflow-hidden rounded-[2rem] border border-line bg-surface shadow-lift">
      <div className="border-b border-line bg-gold/10 px-6 pb-5 pt-6">
        <div className="flex items-start gap-4">
          <Avatar name={job.company.name} src={job.company.logo} size={56} className="!rounded-2xl" />
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-sub"><Building2 className="h-3 w-3" />{job.company.individual ? "Individual client" : "Hiring company"}</p>
            <p className="font-display text-xl font-semibold italic leading-tight">{job.company.name}</p>
            <p className="mt-1 line-clamp-2 text-sm text-ink/70">{job.company.description || `${job.company.industry || "Client"} ${job.company.location ? "· " + job.company.location : ""}`}</p>
          </div>
          {job.match && <button onClick={(e) => { e.stopPropagation(); onExplain?.(); }} {...stop} aria-label={`${job.match.overall}% match — see breakdown`} className="rounded-full bg-surface p-1 shadow-card transition hover:scale-105"><MatchRing score={job.match.overall} size={64} /></button>}
        </div>
      </div>
      <div className="scroll-thin flex-1 space-y-5 overflow-y-auto p-6">
        <div>
          <h3 className="font-display text-[28px] font-semibold italic leading-[1.15]">{job.title}</h3>
          <div className="mt-2.5 flex flex-wrap gap-1.5">{job.isDemo && <Badge tone="gold">Sample</Badge>}{job.urgent && <Badge tone="red"><Zap className="h-3 w-3" />Urgent</Badge>}<Badge>{EMPLOYMENT_LABEL[job.employmentType]}</Badge><Badge><MapPin className="h-3 w-3" />{job.workMode === "remote" ? "Remote" : job.city}</Badge></div>
        </div>
        <div><Label icon={<ClipboardList className="h-3.5 w-3.5" />}>About the project</Label><p className="line-clamp-4 text-[15px] leading-relaxed text-ink/85">{job.description}</p></div>
        <div className="rounded-2xl border border-gold/40 bg-gold/10 p-4">
          <Label icon={<CheckCircle2 className="h-3.5 w-3.5" />}>What they require — at a glance</Label>
          <ul className="space-y-1.5 text-sm">{needs.map((n, i) => <li key={i} className="flex gap-2"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-gold-dark" />{n}</li>)}</ul>
        </div>
        <div><Label icon={<Wallet className="h-3.5 w-3.5" />}>Skills — highlighted ones are yours</Label>
          <div className="flex flex-wrap gap-1.5">{req.map((s: any) => <Chip key={s.id} tone={mine.has(s.name) ? "match" : "default"}>{mine.has(s.name) && "✓ "}{s.name}</Chip>)}{pref.map((s: any) => <Chip key={s.id}>{s.name} · nice to have</Chip>)}</div></div>
        {job.match?.strengths?.[0] && <p className="rounded-2xl bg-ink/5 p-3.5 text-sm"><b>Why it fits you:</b> {job.match.strengths[0]}</p>}
        <button {...stop} onClick={(e) => { e.stopPropagation(); onOpen?.(); }} className="flex items-center gap-1 text-sm font-bold underline-offset-4 hover:underline">Read the full brief <ArrowUpRight className="h-4 w-4" /></button>
      </div>
    </div>
  );
}

/** Freelancer card (client swipes on it): WHO they are, WHAT they do, their WORK, and a way to open everything. */
export function TalentSwipeCard({ t, onExplain, onOpen }: { t: any; onExplain?: () => void; onOpen?: () => void }) {
  const need = new Set<string>(t.match?.matchedSkills || []);
  return (
    <div className="flex h-full select-none flex-col overflow-hidden rounded-[2rem] border border-line bg-surface shadow-lift">
      <div className="border-b border-line bg-gold/10 px-6 pb-5 pt-6">
        <div className="flex items-start gap-4">
          <Avatar name={t.name} src={t.avatar} size={76} className="ring-4 ring-surface" />
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-sub"><User className="h-3 w-3" />Freelancer{t.occupation ? ` · ${t.occupation}` : ""}</p>
            <h3 className="flex items-center gap-1.5 font-display text-[26px] font-semibold italic leading-tight">{t.name}{t.verified?.length > 0 && <BadgeCheck className="h-5 w-5 text-gold-dark" aria-label="Has admin-verified credentials" />}</h3>
            <p className="mt-0.5 line-clamp-2 text-sm text-ink/70">{t.headline}</p>
          </div>
          {t.match && <button onClick={(e) => { e.stopPropagation(); onExplain?.(); }} {...stop} aria-label={`${t.match.overall}% match — see breakdown`} className="rounded-full bg-surface p-1 shadow-card transition hover:scale-105"><MatchRing score={t.match.overall} size={64} /></button>}
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">{t.isDemo && <Badge tone="gold">Sample</Badge>}{t.proposal && <Badge tone="green">Applied to your opening</Badge>}{t.matched && <Badge tone="gold">Matched</Badge>}</div>
      </div>
      <div className="scroll-thin flex-1 space-y-5 overflow-y-auto p-6">
        {t.about && <div><Label icon={<User className="h-3.5 w-3.5" />}>About them</Label><p className="line-clamp-4 text-[15px] leading-relaxed text-ink/85">{t.about}</p></div>}
        <div className="grid grid-cols-2 gap-2.5 text-sm">
          <div className="rounded-2xl bg-ink/5 p-3.5"><p className="text-[11px] font-bold uppercase text-sub">Experience</p><p className="mt-0.5 font-bold">{t.years} years</p></div>
          <div className="rounded-2xl bg-ink/5 p-3.5"><p className="text-[11px] font-bold uppercase text-sub">Based in</p><p className="mt-0.5 font-bold">{t.city}</p></div>
          <div className="rounded-2xl bg-ink/5 p-3.5"><p className="text-[11px] font-bold uppercase text-sub">Charges</p><p className="mt-0.5 font-bold">{t.expectedAmount ? inr(t.expectedAmount) + (UNIT_LABEL[t.expectedUnit] || "") : "Not set"}</p></div>
          <div className="rounded-2xl bg-ink/5 p-3.5"><p className="text-[11px] font-bold uppercase text-sub">Available</p><p className="mt-0.5 font-bold">{AVAIL_LABEL[t.availability]}</p></div>
        </div>
        <div><Label icon={<CalendarDays className="h-3.5 w-3.5" />}>Skills — highlighted ones fit your opening</Label><div className="flex flex-wrap gap-1.5">{t.skills.slice(0, 10).map((s: any) => <Chip key={s.id} tone={need.has(s.name) ? "match" : "default"}>{need.has(s.name) && "✓ "}{s.name}</Chip>)}{t.skills.length > 10 && <Chip>+{t.skills.length - 10}</Chip>}</div></div>
        <div>
          <Label icon={<FolderOpen className="h-3.5 w-3.5" />}>Their work</Label>
          {t.portfolio.length ? <div className="grid grid-cols-2 gap-2.5">{t.portfolio.slice(0, 4).map((p: any) => (
            <button key={p.id} {...stop} onClick={(e) => { e.stopPropagation(); onOpen?.(); }} className="group relative h-24 overflow-hidden rounded-2xl p-3 text-left text-navy transition hover:scale-[1.02]" style={{ background: `linear-gradient(135deg, ${p.accent || "#9FE3DC"}, ${(p.accent || "#9FE3DC")}99)` }}>
              {p.file && /\.(jpg|png|webp)$/.test(p.file) && <img src={`/api/files/${p.file}`} alt="" className="absolute inset-0 h-full w-full object-cover" />}
              <span className="relative text-xs font-bold leading-tight">{p.title}</span><span className="absolute bottom-2 right-2 text-[10px] font-bold opacity-0 transition group-hover:opacity-100">View →</span></button>))}</div> : <p className="rounded-2xl border border-dashed border-line p-3 text-sm text-sub">No portfolio yet.</p>}
        </div>
        {t.match?.strengths?.[0] && <p className="rounded-2xl bg-ink/5 p-3.5 text-sm"><b>Why they fit:</b> {t.match.strengths[0]}</p>}
        <button {...stop} onClick={(e) => { e.stopPropagation(); onOpen?.(); }} className="flex items-center gap-1 text-sm font-bold underline-offset-4 hover:underline">View full profile &amp; all their work <ArrowUpRight className="h-4 w-4" /></button>
      </div>
    </div>
  );
}
