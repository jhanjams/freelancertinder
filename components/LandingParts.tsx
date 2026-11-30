"use client";
import { animate, AnimatePresence, motion, useMotionValue, useTransform, useInView } from "framer-motion";
import { Check, X, MapPin, Wallet, Heart } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { MatchRing } from "./ui";

export function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  const ref = useRef(null); const inView = useInView(ref, { once: true, margin: "-60px" });
  return <motion.div ref={ref} initial={{ opacity: 0, y: 24 }} animate={inView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6, delay, ease: "easeOut" }} className={className}>{children}</motion.div>;
}

const SAMPLES = [
  { title: "Logo & Instagram graphics", co: "Sweet Crumbs Bakery", pay: "₹3,000 fixed", loc: "Remote", skills: ["Canva", "Graphic design", "Logo design"], match: 96, hue: "#3CC1B7" },
  { title: "Electrician — apartment project", co: "Urban Builders", pay: "₹800–1,000/day", loc: "Hyderabad", skills: ["Electrician", "Wiring", "Panels"], match: 88, hue: "#8FB8E8" },
  { title: "Primary Maths Teacher", co: "BrightPath School", pay: "₹28–38k/month", loc: "New Delhi", skills: ["Primary teaching", "Mathematics"], match: 81, hue: "#34D399" },
  { title: "Full-time Nanny", co: "Bhatia Family", pay: "₹16–22k/month", loc: "Gurugram", skills: ["Childcare", "First aid"], match: 90, hue: "#F28B82" },
];
function SwipeCard({ s, top, onSwipe, index }: { s: (typeof SAMPLES)[number]; top: boolean; onSwipe: (dir: "left" | "right") => void; index: number }) {
  const x = useMotionValue(0); const rot = useTransform(x, [-200, 200], [-14, 14]); const yes = useTransform(x, [20, 120], [0, 1]); const no = useTransform(x, [-120, -20], [1, 0]);
  return (
    <motion.div style={{ x, rotate: rot, zIndex: 10 - index }} drag={top ? "x" : false} dragConstraints={{ left: 0, right: 0 }} dragElastic={0.9} whileTap={{ cursor: "grabbing" }}
      onDragEnd={(_, i) => { if (i.offset.x > 110) onSwipe("right"); else if (i.offset.x < -110) onSwipe("left"); else animate(x, 0, { type: "spring", stiffness: 400, damping: 30 }); }}
      initial={{ scale: 1 - index * 0.05, y: index * 14, opacity: 1 - index * 0.2 }} animate={{ scale: 1 - index * 0.05, y: index * 14, opacity: 1 - index * 0.2 }} exit={{ x: x.get() > 0 ? 500 : -500, opacity: 0, rotate: x.get() > 0 ? 20 : -20, transition: { duration: 0.3 } }}
      className="absolute inset-0 touch-pan-y select-none rounded-3xl border border-white/10 bg-white p-5 text-navy shadow-lift">
      <motion.div style={{ opacity: yes }} className="absolute left-5 top-5 z-10 -rotate-12 rounded-xl border-4 border-emerald-500 px-3 py-1 text-lg font-black text-emerald-600">INTERESTED</motion.div>
      <motion.div style={{ opacity: no }} className="absolute right-5 top-5 z-10 rotate-12 rounded-xl border-4 border-rose-500 px-3 py-1 text-lg font-black text-rose-600">PASS</motion.div>
      <div className="flex items-start justify-between"><div className="flex h-12 w-12 items-center justify-center rounded-2xl text-lg font-black" style={{ background: s.hue }}>{s.co[0]}</div><MatchRing score={s.match} size={58} /></div>
      <h3 className="mt-5 text-xl font-extrabold leading-tight">{s.title}</h3><p className="text-sm text-navy/60">{s.co}</p>
      <div className="mt-4 flex flex-wrap gap-2 text-xs font-semibold text-navy/70"><span className="flex items-center gap-1 rounded-lg bg-navy/5 px-2 py-1"><Wallet className="h-3.5 w-3.5" />{s.pay}</span><span className="flex items-center gap-1 rounded-lg bg-navy/5 px-2 py-1"><MapPin className="h-3.5 w-3.5" />{s.loc}</span></div>
      <div className="mt-4 flex flex-wrap gap-1.5">{s.skills.map((k) => <span key={k} className="rounded-lg bg-[#3CC1B7]/30 px-2 py-1 text-xs font-bold">{k}</span>)}</div>
      <div className="absolute inset-x-5 bottom-5 rounded-xl bg-navy/5 p-3 text-xs text-navy/60">Sample opportunity · drag the card or use the buttons</div>
    </motion.div>
  );
}
export function HeroPreview() {
  const [n, setN] = useState(0); const [last, setLast] = useState<"left" | "right" | null>(null);
  const visible = [0, 1, 2].map((i) => ({ s: SAMPLES[(n + i) % SAMPLES.length], key: n + i }));
  const swipe = (d: "left" | "right") => { setLast(d); setN((v) => v + 1); setTimeout(() => setLast(null), 900); };
  return (
    <div className="relative mx-auto w-full max-w-[340px]">
      <div className="relative h-[400px]"><AnimatePresence>{visible.slice().reverse().map(({ s, key }) => { const idx = visible.findIndex((v) => v.key === key); return <SwipeCard key={key} s={s} index={idx} top={idx === 0} onSwipe={swipe} />; })}</AnimatePresence></div>
      <div className="mt-6 flex items-center justify-center gap-5">
        <button onClick={() => swipe("left")} aria-label="Pass" className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-rose-400 bg-rose-500/25 text-rose-300 backdrop-blur transition hover:scale-110 hover:bg-rose-500 hover:text-white"><X className="h-6 w-6" strokeWidth={3} /></button>
        <button onClick={() => swipe("right")} aria-label="Interested" className="flex h-16 w-16 items-center justify-center rounded-full gold-gradient text-navy shadow-lift transition hover:scale-110"><Heart className="h-7 w-7" fill="currentColor" /></button>
        <button onClick={() => swipe("right")} aria-label="Apply" className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-emerald-400 bg-emerald-500/25 text-emerald-300 backdrop-blur transition hover:scale-110 hover:bg-emerald-500 hover:text-white"><Check className="h-6 w-6" strokeWidth={3} /></button>
      </div>
      <p aria-live="polite" className="mt-3 h-5 text-center text-sm font-semibold text-gold">{last === "right" ? "Nice — in PICK ME you'd now send a quick proposal ✨" : last === "left" ? "Passed. Next opportunity →" : ""}</p>
    </div>
  );
}
