"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, Briefcase, Building2, CheckCheck, ChevronDown, FileText, Flame, FolderKanban, FolderOpen, Handshake, Home, LayoutDashboard, ListChecks, LogOut, Menu, MessageCircle, PlusCircle, Settings, ShieldCheck, Tags, Users, UserSquare2, X, Layers, Flag, BadgeCheck, Heart, Sparkles, UserCog } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";
import { Assistant } from "./Assistant";
import { Avatar, Badge, Button, useToast, cn } from "./ui";
import { api, useFetch } from "@/lib/client";
import { timeAgo } from "@/lib/format";

export type ShellUser = { id: number; name: string; email: string; avatar: string | null; isTalent: boolean; isRecruiter: boolean; isAdmin: boolean; isDemo: boolean };
type NavItem = { href: string; label: string; icon: any; badge?: "msgs"; mobile?: boolean };

const NAV: Record<string, NavItem[]> = {
  talent: [
    { href: "", label: "Overview", icon: LayoutDashboard, mobile: true }, { href: "/discover", label: "Discover", icon: Flame, mobile: true }, { href: "/applications", label: "My Applications", icon: FileText },
    { href: "/matches", label: "My Matches", icon: Heart, mobile: true }, { href: "/messages", label: "Messages", icon: MessageCircle, badge: "msgs", mobile: true }, { href: "/portfolio", label: "My Portfolio", icon: FolderOpen },
    { href: "/profile", label: "My Profile", icon: UserSquare2, mobile: true }, { href: "/settings", label: "Settings", icon: Settings },
  ],
  recruiter: [
    { href: "", label: "Overview", icon: LayoutDashboard, mobile: true }, { href: "/post", label: "Post a Job", icon: PlusCircle }, { href: "/discover", label: "Discover Talent", icon: Flame, mobile: true },
    { href: "/openings", label: "My Openings", icon: Briefcase, mobile: true }, { href: "/applications", label: "Candidate Applications", icon: ListChecks, mobile: true }, { href: "/matches", label: "Matches", icon: Handshake },
    { href: "/messages", label: "Messages", icon: MessageCircle, badge: "msgs", mobile: true }, { href: "/company", label: "Company Profile", icon: Building2 }, { href: "/settings", label: "Settings", icon: Settings },
  ],
  admin: [
    { href: "", label: "Overview", icon: LayoutDashboard, mobile: true }, { href: "/users", label: "Users", icon: Users, mobile: true }, { href: "/recruiters", label: "Recruiters", icon: Briefcase }, { href: "/jobseekers", label: "Job Seekers", icon: UserCog },
    { href: "/companies", label: "Companies", icon: Building2 }, { href: "/jobs", label: "Jobs & Projects", icon: FolderKanban, mobile: true }, { href: "/applications", label: "Applications", icon: FileText }, { href: "/matches", label: "Matches", icon: Handshake },
    { href: "/skills", label: "Skill Database", icon: Tags, mobile: true }, { href: "/categories", label: "Categories", icon: Layers }, { href: "/reports", label: "Reports", icon: Flag }, { href: "/verification", label: "Verification Requests", icon: BadgeCheck, mobile: true }, { href: "/settings", label: "Platform Settings", icon: Settings },
  ],
};
const MODE_LABEL: Record<string, string> = { talent: "Talent", recruiter: "Recruiter", admin: "Admin" };

function NotificationBell({ mode }: { mode: string }) {
  const [open, setOpen] = useState(false); const router = useRouter(); const wrap = useRef<HTMLDivElement>(null);
  const { data, reload } = useFetch<any>("/api/notifications?limit=8");
  useEffect(() => { const t = setInterval(() => reload(true), 20000); return () => clearInterval(t); }, [reload]);
  useEffect(() => { const h = (e: MouseEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); }; document.addEventListener("mousedown", h); return () => document.removeEventListener("mousedown", h); }, []);
  const unread = data?.unread ?? 0;
  const go = async (n: any) => { if (!n.read) { await api("/api/notifications", { body: { id: n.id } }); reload(true); } setOpen(false); if (n.link) router.push(n.link); };
  return (
    <div ref={wrap} className="relative">
      <button onClick={() => { setOpen(!open); reload(true); }} aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`} className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface hover:border-gold hover:bg-gold/10">
        <Bell className="h-[18px] w-[18px]" />{unread > 0 && <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-gold px-1 text-[11px] font-extrabold text-navy">{unread > 9 ? "9+" : unread}</span>}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: 8, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8 }} className="fixed inset-x-3 top-16 z-50 overflow-hidden rounded-2xl border border-line bg-surface shadow-lift sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-[380px]">
            <div className="flex items-center justify-between border-b border-line px-4 py-3"><h3 className="font-bold">Notifications</h3>
              {unread > 0 && <button className="flex items-center gap-1 text-xs font-semibold text-sub hover:text-ink" onClick={async () => { await api("/api/notifications", { body: { all: true } }); reload(true); }}><CheckCheck className="h-3.5 w-3.5" />Mark all read</button>}</div>
            <div className="scroll-thin max-h-[60vh] overflow-y-auto">
              {!data?.notifications?.length && <p className="px-4 py-10 text-center text-sm text-sub">You're all caught up.</p>}
              {data?.notifications?.map((n: any) => (
                <button key={n.id} onClick={() => go(n)} className={cn("flex w-full gap-3 border-b border-line/60 px-4 py-3 text-left last:border-0 hover:bg-gold/10", !n.read && "bg-gold/10")}>
                  <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-gold")} />
                  <span className="min-w-0"><span className="block text-sm font-semibold">{n.title}</span><span className="block text-xs text-sub">{n.body}</span><span className="mt-0.5 block text-[11px] text-sub/80">{timeAgo(n.created_at)}</span></span>
                </button>
              ))}
            </div>
            <Link href={`/${mode}/notifications`} onClick={() => setOpen(false)} className="block border-t border-line px-4 py-3 text-center text-sm font-semibold hover:bg-gold/10">View notification history</Link>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Shell({ mode, user, children }: { mode: string; user: ShellUser; children: ReactNode }) {
  const path = usePathname(); const router = useRouter(); const toast = useToast();
  const [drawer, setDrawer] = useState(false); const [menu, setMenu] = useState(false);
  const { data: me } = useFetch<any>("/api/me");
  const items = NAV[mode]; const base = `/${mode}`;
  const active = (h: string) => (h === "" ? path === base : path.startsWith(base + h));
  useEffect(() => setDrawer(false), [path]);
  const unreadMsgs = me?.user?.unreadMsgs ?? 0;
  const logout = async () => { await api("/api/auth/logout", { method: "POST", body: {} }); router.push("/"); router.refresh(); };
  const other = mode === "talent" ? "recruiter" : "talent";
  const switchMode = async () => {
    try { if ((other === "talent" && user.isTalent) || (other === "recruiter" && user.isRecruiter)) { const r = await api("/api/me", { body: { role: other } }); router.push(r.next); } else { const r = await api("/api/me", { body: { role: other } }); toast(other === "recruiter" ? "Hiring mode activated on your account." : "Talent mode activated on your account."); router.push(r.next); } } catch (e: any) { toast(e.message, "error"); }
  };
  const NavList = ({ onNav }: { onNav?: () => void }) => (
    <nav className="space-y-1" aria-label="Main">
      {items.map((it) => {
        const on = active(it.href);
        return (
          <Link key={it.href} href={base + it.href} onClick={onNav} className={cn("group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition", on ? "bg-navy text-cream shadow dark:bg-gold dark:text-navy" : "text-ink/75 hover:bg-gold/15 hover:text-ink")}>
            <it.icon className={cn("h-[18px] w-[18px]", on ? "text-gold dark:text-navy" : "text-sub group-hover:text-ink")} /><span className="flex-1">{it.label}</span>
            {it.badge === "msgs" && unreadMsgs > 0 && <span className="rounded-full bg-gold px-1.5 text-[11px] font-extrabold text-navy">{unreadMsgs}</span>}
          </Link>
        );
      })}
    </nav>
  );
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-40 border-b border-line bg-bg/85 backdrop-blur-xl">
        <div className="flex h-16 items-center gap-3 px-3 sm:px-5">
          <button className="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface lg:hidden" onClick={() => setDrawer(true)} aria-label="Open menu"><Menu className="h-5 w-5" /></button>
          <Logo href={base} />
          {mode !== "admin" && <Badge tone="gold" className="ml-1 hidden sm:inline-flex">{MODE_LABEL[mode]} mode</Badge>}
          {mode === "admin" && <Badge tone="navy" className="ml-1"><ShieldCheck className="h-3 w-3" />Admin</Badge>}
          <div className="flex-1" />
          {mode !== "admin" && <Button variant="outline" size="sm" onClick={switchMode} className="hidden sm:inline-flex" icon={<Sparkles className="h-3.5 w-3.5" />}>{(other === "talent" ? user.isTalent : user.isRecruiter) ? `Switch to ${MODE_LABEL[other]}` : other === "recruiter" ? "Start hiring" : "Find work"}</Button>}
          <NotificationBell mode={mode} /><ThemeToggle />
          <div className="relative">
            <button onClick={() => setMenu(!menu)} className="flex items-center gap-2 rounded-xl border border-line bg-surface py-1 pl-1 pr-2 hover:border-gold" aria-label="Account menu"><Avatar name={user.name} src={user.avatar} size={32} /><ChevronDown className="hidden h-4 w-4 text-sub sm:block" /></button>
            {menu && <>
              <div className="fixed inset-0 z-40" onClick={() => setMenu(false)} />
              <div className="absolute right-0 top-12 z-50 w-64 overflow-hidden rounded-2xl border border-line bg-surface shadow-lift">
                <div className="border-b border-line p-4"><p className="font-bold">{user.name}</p><p className="truncate text-xs text-sub">{user.email}</p>{user.isDemo && <Badge tone="gold" className="mt-2">Demo account</Badge>}</div>
                {mode !== "admin" && <button onClick={() => { setMenu(false); switchMode(); }} className="flex w-full items-center gap-2 px-4 py-3 text-sm font-semibold hover:bg-gold/10 sm:hidden"><Sparkles className="h-4 w-4" />{(other === "talent" ? user.isTalent : user.isRecruiter) ? `Switch to ${MODE_LABEL[other]}` : other === "recruiter" ? "Start hiring" : "Find work"}</button>}
                <Link href="/" onClick={() => setMenu(false)} className="flex items-center gap-2 px-4 py-3 text-sm font-semibold hover:bg-gold/10"><Home className="h-4 w-4" />Home page</Link>
                <button onClick={logout} className="flex w-full items-center gap-2 px-4 py-3 text-sm font-semibold text-rose-600 hover:bg-rose-500/10"><LogOut className="h-4 w-4" />Sign out</button>
              </div>
            </>}
          </div>
        </div>
      </header>
      <div className="flex">
        <aside className="sticky top-16 hidden h-[calc(100dvh-4rem)] w-64 shrink-0 overflow-y-auto border-r border-line p-4 lg:block scroll-thin">
          <NavList />
          {user.isDemo && <div className="mt-6 rounded-xl border border-dashed border-gold/60 bg-gold/10 p-3 text-xs text-sub"><b className="text-ink">Demo data.</b> Seeded sample records are labelled “Sample”. Nothing here represents real people or businesses.</div>}
        </aside>
        <main className="min-w-0 flex-1 px-4 pb-28 pt-6 sm:px-6 lg:pb-10 lg:pt-8"><div className="mx-auto max-w-6xl">{children}</div></main>
      </div>
      {/* mobile bottom nav */}
      <nav className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 backdrop-blur-xl lg:hidden" aria-label="Primary">
        <div className="grid grid-cols-5">
          {items.filter((i) => i.mobile).slice(0, 5).map((it) => { const on = active(it.href); return (
            <Link key={it.href} href={base + it.href} className={cn("relative flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold", on ? "text-ink" : "text-sub")}>
              <span className={cn("rounded-full px-4 py-1 transition", on && "bg-gold/30")}><it.icon className="h-5 w-5" /></span>{it.label.split(" ").slice(-1)[0]}
              {it.badge === "msgs" && unreadMsgs > 0 && <span className="absolute right-[22%] top-1.5 h-2.5 w-2.5 rounded-full bg-gold ring-2 ring-surface" />}
            </Link>); })}
        </div>
      </nav>
      <AnimatePresence>
        {drawer && (
          <motion.div className="fixed inset-0 z-[70] lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="absolute inset-0 bg-navy-night/60" onClick={() => setDrawer(false)} />
            <motion.div initial={{ x: -320 }} animate={{ x: 0 }} exit={{ x: -320 }} transition={{ type: "spring", damping: 30, stiffness: 320 }} className="absolute inset-y-0 left-0 w-72 overflow-y-auto bg-bg p-4 shadow-lift">
              <div className="mb-4 flex items-center justify-between"><Logo href={base} /><button onClick={() => setDrawer(false)} aria-label="Close menu" className="rounded-lg p-2 hover:bg-ink/5"><X className="h-5 w-5" /></button></div>
              <NavList onNav={() => setDrawer(false)} />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      <Assistant mode={mode} />
    </div>
  );
}
