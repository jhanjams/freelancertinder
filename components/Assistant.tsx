"use client";
import { AnimatePresence, motion } from "framer-motion";
import { Bot, Send, Sparkles, X, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/client";
import { cn } from "./ui";

type Msg = { role: "user" | "assistant"; content: string; actions?: { label: string; href: string }[]; source?: string };
export function Assistant({ mode }: { mode: string }) {
  const [open, setOpen] = useState(false); const [msgs, setMsgs] = useState<Msg[]>([]); const [input, setInput] = useState(""); const [busy, setBusy] = useState(false);
  const [prompts, setPrompts] = useState<string[]>([]); const [engine, setEngine] = useState("rule-based"); const path = usePathname(); const end = useRef<HTMLDivElement>(null);
  const key = `pm_chat_${mode}`;
  useEffect(() => { try { const s = sessionStorage.getItem(key); if (s) setMsgs(JSON.parse(s)); } catch {} api(`/api/ai/assistant?mode=${mode}`).then((r) => { setPrompts(r.prompts); setEngine(r.engine); }).catch(() => {}); }, [key, mode]);
  useEffect(() => { try { sessionStorage.setItem(key, JSON.stringify(msgs.slice(-30))); } catch {} end.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs, key, open]);
  const send = async (text: string) => {
    const t = text.trim(); if (!t || busy) return; setInput(""); const history = msgs.map((m) => ({ role: m.role, content: m.content }));
    setMsgs((m) => [...m, { role: "user", content: t }]); setBusy(true);
    try { const r = await api("/api/ai/assistant", { body: { message: t, mode, page: path, history } }); setMsgs((m) => [...m, { role: "assistant", content: r.reply, actions: r.actions, source: r.source }]); }
    catch (e: any) { setMsgs((m) => [...m, { role: "assistant", content: e.message }]); } finally { setBusy(false); }
  };
  return (
    <>
      <button onClick={() => setOpen(true)} aria-label="Open Pick Me Assistant" className={cn("fixed bottom-20 right-4 z-[60] flex h-14 items-center gap-2 rounded-full gold-gradient px-4 font-bold text-navy shadow-lift transition hover:scale-105 lg:bottom-6 lg:right-6", open && "pointer-events-none opacity-0")}>
        <Sparkles className="h-5 w-5" /><span className="hidden sm:inline">Pick Me Assistant</span>
      </button>
      <AnimatePresence>
        {open && (
          <motion.aside initial={{ opacity: 0, y: 30, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 30 }} aria-label="Pick Me Assistant"
            className="fixed inset-x-0 bottom-0 z-[90] flex h-[85dvh] flex-col overflow-hidden rounded-t-3xl border border-line bg-surface shadow-lift sm:inset-x-auto sm:bottom-6 sm:right-6 sm:h-[600px] sm:max-h-[calc(100dvh-3rem)] sm:w-[400px] sm:rounded-3xl">
            <div className="navy-gradient flex items-center gap-3 px-4 py-3.5 text-cream">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold text-navy"><Bot className="h-5 w-5" /></div>
              <div className="flex-1"><p className="font-bold leading-tight">Pick Me Assistant</p><p className="text-xs text-cream/70">{engine === "claude" ? "Powered by Claude" : "Built-in guide · rule-based"}</p></div>
              <button onClick={() => setOpen(false)} aria-label="Close assistant" className="rounded-lg p-1.5 hover:bg-white/10"><X className="h-5 w-5" /></button>
            </div>
            <div className="scroll-thin flex-1 space-y-3 overflow-y-auto p-4">
              {msgs.length === 0 && (
                <div className="space-y-3">
                  <div className="rounded-2xl rounded-tl-md bg-ink/5 p-3.5 text-sm">Hi! I know this platform inside out. Ask me anything about {mode === "recruiter" ? "hiring on PICK ME" : mode === "admin" ? "the admin tools" : "finding work, profiles and proposals"} — I can also take you to the right screen.</div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-sub">Try asking</p>
                  <div className="flex flex-wrap gap-2">{prompts.map((p) => <button key={p} onClick={() => send(p)} className="rounded-full border border-line px-3 py-1.5 text-left text-xs font-semibold hover:border-gold hover:bg-gold/10">{p}</button>)}</div>
                </div>
              )}
              {msgs.map((m, i) => (
                <div key={i} className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}>
                  <div className={cn("max-w-[88%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed", m.role === "user" ? "rounded-br-md bg-navy text-cream dark:bg-gold dark:text-navy" : "rounded-tl-md bg-ink/5")}>
                    {m.content}
                    {m.actions?.length ? <div className="mt-2.5 flex flex-wrap gap-2">{m.actions.map((a) => <Link key={a.href} href={a.href} onClick={() => setOpen(false)} className="inline-flex items-center gap-1 rounded-lg bg-gold px-2.5 py-1.5 text-xs font-bold text-navy hover:brightness-105">{a.label}<ArrowUpRight className="h-3.5 w-3.5" /></Link>)}</div> : null}
                    {m.source && <p className="mt-1.5 text-[10px] uppercase tracking-wide opacity-50">{m.source === "claude" ? "Claude" : "Rule-based answer"}</p>}
                  </div>
                </div>
              ))}
              {busy && <div className="flex gap-1 px-2 py-1">{[0, 1, 2].map((i) => <span key={i} className="h-2 w-2 animate-bounce rounded-full bg-sub" style={{ animationDelay: `${i * 0.15}s` }} />)}</div>}
              <div ref={end} />
            </div>
            <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="safe-bottom flex gap-2 border-t border-line p-3">
              <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask Pick Me Assistant…" className="input" aria-label="Message" maxLength={800} />
              <button disabled={busy || !input.trim()} aria-label="Send" className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl gold-gradient text-navy disabled:opacity-50"><Send className="h-4 w-4" /></button>
            </form>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}
