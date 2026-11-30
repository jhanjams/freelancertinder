"use client";
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from "framer-motion";
import { Heart, Info, RotateCcw, Star, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/components/ui";

type Props<T extends { id: number }> = {
  items: T[]; renderCard: (item: T) => ReactNode; empty: ReactNode;
  onLeft: (item: T) => void | Promise<void>;
  /** Return true when the right-swipe was committed (e.g. proposal submitted) so the card can leave; false snaps it back. */
  onRight: (item: T) => Promise<boolean>;
  onSave?: (item: T) => void; onDetails?: (item: T) => void; disabled?: boolean; rightLabel?: string; saveLabel?: string;
};

function Card<T extends { id: number }>({ item, top, depth, exitDir, children, onSwipe, onTap }: { item: T; top: boolean; depth: number; exitDir: number; children: ReactNode; onSwipe: (dir: "left" | "right") => void; onTap?: () => void }) {
  const x = useMotionValue(0); const rotate = useTransform(x, [-250, 250], [-12, 12]);
  const yes = useTransform(x, [30, 140], [0, 1]); const no = useTransform(x, [-140, -30], [1, 0]);
  return (
    <motion.div custom={exitDir} style={{ x: top ? x : 0, rotate: top ? rotate : 0, zIndex: 10 - depth, touchAction: "pan-y" }}
      drag={top ? "x" : false} dragConstraints={{ left: 0, right: 0 }} dragElastic={0.85} dragSnapToOrigin
      onDragEnd={(_, i) => { if (i.offset.x > 110 || i.velocity.x > 600) onSwipe("right"); else if (i.offset.x < -110 || i.velocity.x < -600) onSwipe("left"); else animate(x, 0, { type: "spring", stiffness: 400, damping: 30 }); }}
      initial={{ scale: 0.94, y: 20 }} animate={{ scale: 1 - depth * 0.04, y: depth * 14, filter: depth ? "brightness(.92)" : "brightness(1)" }}
      exit={{ x: exitDir * 700, rotate: exitDir * 18, opacity: 0, transition: { duration: 0.35 } }}
      className={cn("absolute inset-0", top ? "cursor-grab active:cursor-grabbing" : "pointer-events-none")} aria-hidden={!top}>
      {top && <>
        <motion.div style={{ opacity: yes }} className="pointer-events-none absolute left-5 top-5 z-20 -rotate-12 rounded-xl border-4 border-emerald-500 bg-white/80 px-3 py-1 text-xl font-black tracking-wide text-emerald-600">INTERESTED</motion.div>
        <motion.div style={{ opacity: no }} className="pointer-events-none absolute right-5 top-5 z-20 rotate-12 rounded-xl border-4 border-rose-500 bg-white/80 px-3 py-1 text-xl font-black tracking-wide text-rose-600">PASS</motion.div>
      </>}
      {children}
    </motion.div>
  );
}

export function SwipeDeck<T extends { id: number }>({ items, renderCard, empty, onLeft, onRight, onSave, onDetails, disabled, rightLabel = "Interested", saveLabel = "Save" }: Props<T>) {
  const [gone, setGone] = useState<number[]>([]); const [exitDir, setExitDir] = useState(1); const [busy, setBusy] = useState(false); const history = useRef<number[]>([]);
  const queue = items.filter((i) => !gone.includes(i.id)); const top = queue[0];
  const act = useCallback(async (dir: "left" | "right") => {
    if (!top || busy || disabled) return;
    if (dir === "left") { // pass: the card leaves instantly; the server is told in the background (no waiting, no locked buttons)
      setExitDir(-1); setGone((g) => [...g, top.id]); history.current.push(top.id);
      Promise.resolve(onLeft(top)).catch(() => {});
      return;
    }
    setBusy(true);
    try { const ok = await onRight(top); if (ok) { setExitDir(1); setGone((g) => [...g, top.id]); } }
    finally { setBusy(false); }
  }, [top, busy, disabled, onLeft, onRight]);
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement; if (disabled || /INPUT|TEXTAREA|SELECT/.test(t.tagName) || t.isContentEditable) return;
      if (e.key === "ArrowLeft") { e.preventDefault(); act("left"); } else if (e.key === "ArrowRight") { e.preventDefault(); act("right"); }
    };
    window.addEventListener("keydown", h); return () => window.removeEventListener("keydown", h);
  }, [act, disabled]);
  const visible = queue.slice(0, 3);
  return (
    <div>
      <div className="relative mx-auto h-[min(760px,calc(100dvh-300px))] min-h-[520px] w-full max-w-[600px]" role="group" aria-label="Swipe deck. Use left and right arrow keys to pass or show interest.">
        <AnimatePresence custom={exitDir}>
          {visible.slice().reverse().map((it) => { const d = visible.findIndex((v) => v.id === it.id); return <Card key={it.id} item={it} top={d === 0} depth={d} exitDir={exitDir} onSwipe={act}>{renderCard(it)}</Card>; })}
        </AnimatePresence>
        {!top && <div className="absolute inset-0 flex items-center">{empty}</div>}
      </div>
      {top && (
        <div className="mt-5 flex items-center justify-center gap-4">
          <button onClick={() => act("left")} disabled={disabled || busy} aria-label="Pass (left arrow)" title="Pass ←" className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-rose-300 bg-surface text-rose-500 shadow-card transition hover:scale-110 hover:bg-rose-500 hover:text-white disabled:opacity-50"><X className="h-6 w-6" /></button>
          {onSave && <button onClick={() => onSave(top)} aria-label={saveLabel} title={saveLabel} className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-surface text-sub shadow-card transition hover:scale-110 hover:text-gold-dark"><Star className="h-5 w-5" /></button>}
          {onDetails && <button onClick={() => onDetails(top)} aria-label="View full details" title="View full details" className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-surface text-sub shadow-card transition hover:scale-110 hover:text-ink"><Info className="h-5 w-5" /></button>}
          <button onClick={() => act("right")} disabled={disabled || busy} aria-label={`${rightLabel} (right arrow)`} title={`${rightLabel} →`} className="flex h-20 w-20 items-center justify-center rounded-full gold-gradient text-navy shadow-lift transition hover:scale-110 disabled:opacity-50"><Heart className="h-8 w-8" fill="currentColor" /></button>
        </div>
      )}
      {top && <p className="mt-3 hidden text-center text-xs text-sub md:block">Tip: press <kbd className="rounded border border-line px-1.5">←</kbd> to pass, <kbd className="rounded border border-line px-1.5">→</kbd> for {rightLabel.toLowerCase()}</p>}
      {gone.length > 0 && <div className="mt-2 flex justify-center"><button onClick={() => setGone([])} className="flex items-center gap-1.5 text-xs font-semibold text-sub hover:text-ink"><RotateCcw className="h-3.5 w-3.5" />Show passed cards again</button></div>}
    </div>
  );
}
