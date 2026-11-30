"use client";
import clsx from "clsx";
import { motion, AnimatePresence } from "framer-motion";
import { Loader2, X, Inbox } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode, type ButtonHTMLAttributes } from "react";
import { initials } from "@/lib/format";

export const cn = clsx;

// ---------- Button ----------
type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "gold" | "navy" | "outline" | "ghost" | "danger" | "soft"; size?: "sm" | "md" | "lg"; loading?: boolean; icon?: ReactNode };
export function Button({ variant = "gold", size = "md", loading, icon, className, children, disabled, ...p }: BtnProps) {
  const v = {
    gold: "gold-gradient text-navy shadow-[0_6px_18px_-6px_rgba(60,193,183,.8)] hover:brightness-105 active:scale-[.98]",
    navy: "bg-navy text-cream hover:bg-navy-elevated dark:bg-cream dark:text-navy dark:hover:bg-white",
    outline: "border border-line bg-surface text-ink hover:border-gold hover:bg-gold/10",
    ghost: "text-ink hover:bg-ink/5",
    soft: "bg-gold/15 text-ink hover:bg-gold/25",
    danger: "bg-rose-600 text-white hover:bg-rose-700",
  }[variant];
  const s = { sm: "h-8 px-3 text-xs gap-1.5", md: "h-10 px-4 text-sm gap-2", lg: "h-12 px-6 text-base gap-2" }[size];
  return (
    <button {...p} disabled={disabled || loading} className={cn("inline-flex select-none items-center justify-center whitespace-nowrap rounded-xl font-semibold transition disabled:opacity-50", v, s, className)}>
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : icon}{children}
    </button>
  );
}
export const Card = ({ className, children, ...p }: React.HTMLAttributes<HTMLDivElement>) => <div {...p} className={cn("card", className)}>{children}</div>;
export function Badge({ children, tone = "neutral", className }: { children: ReactNode; tone?: "neutral" | "gold" | "green" | "red" | "blue" | "navy"; className?: string }) {
  const t = { neutral: "bg-ink/5 text-ink/80", gold: "bg-gold/25 text-navy dark:text-gold", green: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300", red: "bg-rose-500/15 text-rose-700 dark:text-rose-300", blue: "bg-sky-500/15 text-sky-700 dark:text-sky-300", navy: "bg-navy text-cream" }[tone];
  return <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold", t, className)}>{children}</span>;
}
export function Field({ label, error, hint, children }: { label?: string; error?: string; hint?: string; children: ReactNode }) {
  return <div>{label && <label className="label">{label}</label>}{children}{hint && !error && <p className="mt-1 text-xs text-sub">{hint}</p>}{error && <p role="alert" className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>}</div>;
}
export function Avatar({ name, src, size = 40, className }: { name: string; src?: string | null; size?: number; className?: string }) {
  const hue = [...name].reduce((a, c) => a + c.charCodeAt(0), 0) % 5;
  const bg = ["from-teal-200 to-teal-300", "from-amber-100 to-amber-200", "from-sky-200 to-sky-300", "from-emerald-100 to-emerald-200", "from-stone-200 to-stone-300"][hue];
  if (src) return <img src={src} alt={name} width={size} height={size} className={cn("shrink-0 rounded-full object-cover", className)} style={{ width: size, height: size }} />;
  return <div aria-label={name} className={cn("flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br font-bold text-navy", bg, className)} style={{ width: size, height: size, fontSize: size * 0.38 }}>{initials(name)}</div>;
}
export function Skeleton({ className }: { className?: string }) { return <div className={cn("skeleton h-4 w-full", className)} />; }
export function Spinner() { return <Loader2 className="h-5 w-5 animate-spin text-sub" />; }
export function EmptyState({ icon, title, body, action }: { icon?: ReactNode; title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line px-6 py-14 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gold/20 text-navy dark:text-gold">{icon || <Inbox className="h-7 w-7" />}</div>
      <h3 className="text-lg font-bold">{title}</h3>{body && <p className="mt-1 max-w-sm text-sm text-sub">{body}</p>}{action && <div className="mt-5">{action}</div>}
    </div>
  );
}
export function ErrorState({ message, retry }: { message: string; retry?: () => void }) {
  return <EmptyState title="Couldn't load this" body={message} action={retry && <Button variant="outline" onClick={retry}>Try again</Button>} />;
}
export function Progress({ value, className, tone = "gold" }: { value: number; className?: string; tone?: "gold" | "green" }) {
  return <div className={cn("h-2 w-full overflow-hidden rounded-full bg-ink/10", className)} role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}><motion.div initial={{ width: 0 }} animate={{ width: `${value}%` }} transition={{ duration: 0.8, ease: "easeOut" }} className={cn("h-full rounded-full", tone === "gold" ? "gold-gradient" : "bg-emerald-500")} /></div>;
}
export function Toggle({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="flex w-full items-center justify-between gap-4 rounded-xl border border-line p-3.5 text-left hover:border-gold/60">
      <span><span className="block text-sm font-semibold">{label}</span>{hint && <span className="block text-xs text-sub">{hint}</span>}</span>
      <span className={cn("relative h-6 w-11 shrink-0 rounded-full transition", checked ? "bg-gold" : "bg-ink/20")}><span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition", checked ? "left-[22px]" : "left-0.5")} /></span>
    </button>
  );
}
export function Tabs<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: { id: T; label: string; count?: number }[] }) {
  return (
    <div className="scroll-thin flex gap-1 overflow-x-auto rounded-xl bg-ink/5 p-1" role="tablist">
      {items.map((i) => <button key={i.id} role="tab" aria-selected={value === i.id} onClick={() => onChange(i.id)} className={cn("whitespace-nowrap rounded-lg px-3.5 py-1.5 text-sm font-semibold transition", value === i.id ? "bg-surface text-ink shadow" : "text-sub hover:text-ink")}>{i.label}{i.count !== undefined && <span className="ml-1.5 text-xs opacity-70">{i.count}</span>}</button>)}
    </div>
  );
}

// ---------- Modal (centered on desktop, bottom sheet on mobile) ----------
export function Modal({ open, onClose, title, children, size = "md", footer, hideClose }: { open: boolean; onClose: () => void; title?: ReactNode; children: ReactNode; size?: "sm" | "md" | "lg" | "xl"; footer?: ReactNode; hideClose?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey); const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [open, onClose]);
  const w = { sm: "sm:max-w-md", md: "sm:max-w-xl", lg: "sm:max-w-3xl", xl: "sm:max-w-5xl" }[size];
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center sm:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-navy-night/70 backdrop-blur-sm" onClick={onClose} aria-hidden />
          <motion.div ref={ref} role="dialog" aria-modal="true" aria-label={typeof title === "string" ? title : "Dialog"} initial={{ y: 40, opacity: 0, scale: 0.98 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: 40, opacity: 0 }} transition={{ type: "spring", damping: 28, stiffness: 320 }}
            className={cn("relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl border border-line bg-surface shadow-lift sm:rounded-3xl", w)}>
            {(title || !hideClose) && (
              <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
                <h2 className="text-lg font-bold leading-tight">{title}</h2>
                {!hideClose && <button onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-sub hover:bg-ink/5 hover:text-ink"><X className="h-5 w-5" /></button>}
              </div>
            )}
            <div className="scroll-thin min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
            {footer && <div className="safe-bottom flex flex-wrap items-center justify-end gap-2 border-t border-line bg-surface px-5 py-3">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
export function ConfirmDialog({ open, onClose, onConfirm, title, body, confirmLabel = "Confirm", danger }: { open: boolean; onClose: () => void; onConfirm: () => void | Promise<void>; title: string; body: string; confirmLabel?: string; danger?: boolean }) {
  const [busy, setBusy] = useState(false);
  return (
    <Modal open={open} onClose={onClose} title={title} size="sm" footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant={danger ? "danger" : "gold"} loading={busy} onClick={async () => { setBusy(true); try { await onConfirm(); } finally { setBusy(false); onClose(); } }}>{confirmLabel}</Button></>}>
      <p className="text-sm text-sub">{body}</p>
    </Modal>
  );
}

// ---------- Toasts ----------
type Toast = { id: number; kind: "success" | "error" | "info"; text: string };
const ToastCtx = createContext<(text: string, kind?: Toast["kind"]) => void>(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }: { children: ReactNode }) {
  const [list, setList] = useState<Toast[]>([]);
  const push = useCallback((text: string, kind: Toast["kind"] = "success") => {
    const id = Date.now() + Math.random(); setList((l) => [...l.slice(-3), { id, kind, text }]);
    setTimeout(() => setList((l) => l.filter((t) => t.id !== id)), 4200);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[120] flex flex-col items-center gap-2 px-4 sm:bottom-6 sm:items-end sm:pr-6" aria-live="polite">
        <AnimatePresence>
          {list.map((t) => (
            <motion.div key={t.id} initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0, scale: 0.95 }} className={cn("pointer-events-auto flex max-w-sm items-center gap-2.5 rounded-xl px-4 py-3 text-sm font-semibold shadow-lift", t.kind === "error" ? "bg-rose-600 text-white" : t.kind === "info" ? "bg-navy text-cream" : "bg-navy text-cream dark:bg-cream dark:text-navy")}>
              <span className={cn("h-2 w-2 rounded-full", t.kind === "error" ? "bg-white" : "bg-gold")} />{t.text}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  );
}

// ---------- Match visuals ----------
export function MatchRing({ score, size = 56, label = true }: { score: number; size?: number; label?: boolean }) {
  const r = (size - 8) / 2, c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} aria-label={`${score}% match`}>
      <svg width={size} height={size} className="-rotate-90"><circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeOpacity=".12" strokeWidth="5" />
        <motion.circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#3CC1B7" strokeWidth="5" strokeLinecap="round" strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - score / 100) }} transition={{ duration: 1, ease: "easeOut" }} /></svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center leading-none"><span className="font-extrabold" style={{ fontSize: size * 0.3 }}>{score}%</span>{label && size >= 64 && <span className="mt-0.5 text-[9px] font-semibold uppercase tracking-wide text-sub">match</span>}</div>
    </div>
  );
}
export const DNA_LABELS: Record<string, string> = { skills: "Skills", experience: "Experience", budget: "Budget", qualifications: "Qualifications", location: "Location", availability: "Availability" };
export function MatchDNA({ breakdown, weights }: { breakdown: Record<string, number>; weights?: Record<string, number> }) {
  return (
    <div className="space-y-2.5">
      {Object.entries(DNA_LABELS).map(([k, label], i) => (
        <div key={k}>
          <div className="mb-1 flex justify-between text-xs font-semibold"><span>{label}{weights && <span className="ml-1 font-normal text-sub">· {weights[k]}%</span>}</span><span>{breakdown[k]}%</span></div>
          <div className="h-2 overflow-hidden rounded-full bg-ink/10"><motion.div initial={{ width: 0 }} animate={{ width: `${breakdown[k]}%` }} transition={{ delay: i * 0.07, duration: 0.7, ease: "easeOut" }} className={cn("h-full rounded-full", breakdown[k] >= 80 ? "gold-gradient" : breakdown[k] >= 55 ? "bg-amber-300" : "bg-rose-400")} /></div>
        </div>
      ))}
    </div>
  );
}
export function Chip({ children, tone = "default", onRemove }: { children: ReactNode; tone?: "default" | "match" | "missing"; onRemove?: () => void }) {
  return <span className={cn("inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold", tone === "match" ? "bg-gold/30 text-navy dark:text-gold" : tone === "missing" ? "bg-rose-500/10 text-rose-700 dark:text-rose-300" : "bg-ink/5 text-ink/80")}>{children}{onRemove && <button type="button" aria-label="Remove" onClick={onRemove} className="-mr-1 rounded p-0.5 hover:bg-ink/10"><X className="h-3 w-3" /></button>}</span>;
}
