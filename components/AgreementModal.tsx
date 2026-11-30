"use client";
import { CheckCircle2, FileSignature, Handshake } from "lucide-react";
import { useEffect, useState } from "react";
import { api, useFetch } from "@/lib/client";
import { Badge, Button, Field, Modal, Skeleton, useToast } from "@/components/ui";
import { inr, UNIT_LABEL } from "@/lib/format";

/** Terms both sides accept after a match. When both accept, the hire is recorded automatically. */
export function AgreementModal({ open, onClose, jobId, talentId, onChanged }: { open: boolean; onClose: () => void; jobId: number; talentId: number; onChanged?: () => void }) {
  const toast = useToast(); const { data, loading, reload } = useFetch<any>(open ? `/api/agreements?jobId=${jobId}&talentId=${talentId}` : null, [jobId, talentId, open]);
  const [f, setF] = useState<any>({ scope: "", amount: "", unit: "project", timeline: "", startDate: "" }); const [edit, setEdit] = useState(false); const [busy, setBusy] = useState("");
  const a = data?.agreement; const role = data?.myRole; const showEdit = edit || (!!data && (!a || a.status === "declined"));
  useEffect(() => { if (!data) return; const s = a || data.defaults; setF({ scope: s.scope || "", amount: s.amount ?? "", unit: s.unit || "project", timeline: s.timeline || "", startDate: s.start_date || s.startDate || "" }); setEdit(!a || a.status === "declined"); }, [data]); // eslint-disable-line
  const act = async (action: string) => {
    setBusy(action);
    try { await api("/api/agreements", { body: { jobId, talentId, action, ...(action === "propose" ? { scope: f.scope, amount: f.amount === "" ? null : Number(f.amount), unit: f.unit, timeline: f.timeline, startDate: f.startDate } : {}) } }); toast(action === "accept" ? "Agreed! 🎉" : action === "decline" ? "Terms declined" : "Terms sent"); await reload(true); onChanged?.(); }
    catch (e: any) { toast(e.message, "error"); } finally { setBusy(""); }
  };
  const waitingOnMe = a?.status === "proposed" && a.proposed_by !== role; const waitingOnThem = a?.status === "proposed" && a.proposed_by === role;
  return (
    <Modal open={open} onClose={onClose} title={<span className="flex items-center gap-2"><FileSignature className="h-5 w-5" />Agreement</span>} size="md"
      footer={loading || !data ? undefined : showEdit ? <><Button variant="ghost" onClick={() => (a && a.status !== "declined" ? setEdit(false) : onClose())}>Cancel</Button><Button loading={busy === "propose"} onClick={() => act("propose")}>{a ? "Send revised terms" : "Propose terms"}</Button></> : waitingOnMe ? <><Button variant="ghost" loading={busy === "decline"} onClick={() => act("decline")}>Decline</Button><Button variant="outline" onClick={() => setEdit(true)}>Counter-propose</Button><Button loading={busy === "accept"} onClick={() => act("accept")} icon={<CheckCircle2 className="h-4 w-4" />}>Accept terms</Button></> : undefined}>
      {loading || !data ? <Skeleton className="h-48" /> : showEdit ? (
        <div className="space-y-4"><p className="text-sm text-sub">Agree exactly what's being done, for how much, and by when. The other side can accept, decline or counter.</p>
          <Field label="What's included (scope & deliverables)"><textarea className="input min-h-24" value={f.scope} onChange={(e) => setF({ ...f, scope: e.target.value })} maxLength={1500} /></Field>
          <div className="grid gap-4 sm:grid-cols-3"><Field label="Price (₹)"><input type="number" min={0} className="input" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} /></Field>
            <Field label="Per"><select className="input" value={f.unit} onChange={(e) => setF({ ...f, unit: e.target.value })}>{["hour", "day", "month", "project"].map((u) => <option key={u}>{u}</option>)}</select></Field>
            <Field label="Start date"><input type="date" className="input" value={f.startDate} onChange={(e) => setF({ ...f, startDate: e.target.value })} /></Field></div>
          <Field label="Timeline / delivery"><input className="input" value={f.timeline} onChange={(e) => setF({ ...f, timeline: e.target.value })} placeholder="e.g. 5 working days" /></Field></div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between"><p className="font-display text-xl font-semibold italic">{data.jobTitle}</p><Badge tone={a.status === "agreed" ? "green" : a.status === "declined" ? "red" : "gold"}>{a.status === "agreed" ? "Agreed" : a.status === "declined" ? "Declined" : "Awaiting response"}</Badge></div>
          <div className="rounded-2xl border border-line p-4"><p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-sub">Scope</p><p className="whitespace-pre-line text-sm">{a.scope}</p></div>
          <div className="grid grid-cols-3 gap-3 text-sm"><div className="rounded-2xl bg-ink/5 p-3"><p className="text-[11px] font-bold uppercase text-sub">Price</p><p className="font-bold">{a.amount ? inr(a.amount) + (UNIT_LABEL[a.unit] || "") : "—"}</p></div><div className="rounded-2xl bg-ink/5 p-3"><p className="text-[11px] font-bold uppercase text-sub">Timeline</p><p className="font-bold">{a.timeline || "—"}</p></div><div className="rounded-2xl bg-ink/5 p-3"><p className="text-[11px] font-bold uppercase text-sub">Start</p><p className="font-bold">{a.start_date || "—"}</p></div></div>
          <ul className="space-y-1.5 text-sm"><li className="flex items-center gap-2"><CheckCircle2 className={a.recruiter_agreed_at ? "h-4 w-4 text-emerald-500" : "h-4 w-4 text-sub/40"} />Client {a.recruiter_agreed_at ? "agreed" : "hasn't agreed yet"}</li><li className="flex items-center gap-2"><CheckCircle2 className={a.talent_agreed_at ? "h-4 w-4 text-emerald-500" : "h-4 w-4 text-sub/40"} />Freelancer {a.talent_agreed_at ? "agreed" : "hasn't agreed yet"}</li></ul>
          {a.status === "agreed" && <p className="flex items-center gap-2 rounded-2xl bg-emerald-500/10 p-3 text-sm font-semibold"><Handshake className="h-4 w-4" />Both sides agreed. The project is confirmed and tracked under Applications.</p>}
          {waitingOnThem && <p className="rounded-2xl bg-ink/5 p-3 text-sm text-sub">Waiting for the other side to respond. <button className="font-bold underline" onClick={() => setEdit(true)}>Edit terms</button></p>}
          {a.status === "declined" && <Button onClick={() => setEdit(true)}>Propose new terms</Button>}
          <p className="text-[11px] text-sub">This is a simple record of what you both agreed on PICK ME. It isn't a legal contract and no payments are handled here.</p>
        </div>
      )}
    </Modal>
  );
}
