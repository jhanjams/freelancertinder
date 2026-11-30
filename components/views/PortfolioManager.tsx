"use client";
import { FileText, Image as ImageIcon, Link2, Plus, Trash2, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { api, useFetch } from "@/lib/client";
import { Button, Card, ConfirmDialog, EmptyState, Field, Modal, Skeleton, useToast } from "@/components/ui";

export async function uploadFile(kind: string, file: File) {
  const fd = new FormData(); fd.append("kind", kind); fd.append("file", file);
  const res = await fetch("/api/upload", { method: "POST", body: fd }); const j = await res.json();
  if (!res.ok) throw new Error(j.error || "Upload failed"); return j as { name: string; url: string; original: string };
}
export function PortfolioManager({ compact = false }: { compact?: boolean }) {
  const { data, loading, reload } = useFetch<any>("/api/portfolio"); const toast = useToast();
  const [open, setOpen] = useState(false); const [del, setDel] = useState<number | null>(null); const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ title: "", description: "", kind: "project", link: "" }); const [file, setFile] = useState<File | null>(null); const [errs, setErrs] = useState<Record<string, string>>({}); const inp = useRef<HTMLInputElement>(null);
  const save = async () => {
    const e: Record<string, string> = {}; if (f.title.trim().length < 2) e.title = "Give your work a title"; if (f.link && !/^https?:\/\//.test(f.link)) e.link = "Link must start with https://"; setErrs(e); if (Object.keys(e).length) return;
    setBusy(true);
    try { let fname: string | undefined; if (file) fname = (await uploadFile("portfolio", file)).name; await api("/api/portfolio", { body: { ...f, kind: file ? (file.type === "application/pdf" ? "document" : "image") : f.kind, file: fname } }); toast("Added to your portfolio"); setOpen(false); setF({ title: "", description: "", kind: "project", link: "" }); setFile(null); reload(); }
    catch (x: any) { toast(x.message, "error"); } finally { setBusy(false); }
  };
  return (
    <div>
      <div className="mb-4 flex items-center justify-between"><p className="text-sm text-sub">{compact ? "Optional — add work samples, images or PDFs." : "Show recruiters what you can do. Images and PDFs are supported."}</p><Button size="sm" icon={<Plus className="h-4 w-4" />} onClick={() => setOpen(true)}>Add work</Button></div>
      {loading ? <Skeleton className="h-28" /> : !data?.items.length ? <EmptyState icon={<ImageIcon className="h-7 w-7" />} title="No portfolio items yet" body="Portfolios are optional, but profiles with work samples get noticed faster. No formal degree? Your work speaks for itself." action={<Button onClick={() => setOpen(true)}>Add your first item</Button>} /> :
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{data.items.map((it: any) => (
          <Card key={it.id} className="overflow-hidden"><div className="relative flex h-28 items-center justify-center" style={{ background: `linear-gradient(135deg, ${it.accent || "#3CC1B7"}, ${it.accent || "#3CC1B7"}55)` }}>
            {it.file && /\.(jpg|png|webp)$/.test(it.file) ? <img src={`/api/files/${it.file}`} alt={it.title} className="h-full w-full object-cover" /> : it.file ? <FileText className="h-10 w-10 text-navy/70" /> : <ImageIcon className="h-10 w-10 text-navy/50" />}
            <button aria-label={`Delete ${it.title}`} onClick={() => setDel(it.id)} className="absolute right-2 top-2 rounded-lg bg-white/90 p-1.5 text-rose-600 hover:bg-white"><Trash2 className="h-4 w-4" /></button></div>
            <div className="p-3.5"><p className="font-bold leading-tight">{it.title}</p>{it.description && <p className="mt-1 line-clamp-2 text-xs text-sub">{it.description}</p>}
              <div className="mt-2 flex gap-3 text-xs font-semibold">{it.file && <a className="flex items-center gap-1 hover:underline" target="_blank" href={`/api/files/${it.file}`}><FileText className="h-3.5 w-3.5" />Open file</a>}{it.link && <a className="flex items-center gap-1 hover:underline" target="_blank" rel="noreferrer" href={it.link}><Link2 className="h-3.5 w-3.5" />Link</a>}</div></div></Card>))}</div>}
      <Modal open={open} onClose={() => setOpen(false)} title="Add portfolio work" footer={<><Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button><Button loading={busy} onClick={save}>Save</Button></>}>
        <div className="space-y-4">
          <Field label="Title" error={errs.title}><input className="input" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="e.g. Café rebrand, Apartment wiring" /></Field>
          <Field label="Description (optional)"><textarea className="input min-h-20" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} maxLength={500} /></Field>
          <Field label="Link (optional)" error={errs.link}><input className="input" value={f.link} onChange={(e) => setF({ ...f, link: e.target.value })} placeholder="https://…" /></Field>
          <Field label="Image or PDF (optional)" hint="JPG, PNG, WebP or PDF · up to 8 MB. Files are private to signed-in users.">
            <input ref={inp} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="hidden" onChange={(e) => setFile(e.target.files?.[0] || null)} />
            <button type="button" onClick={() => inp.current?.click()} className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-line p-4 text-sm font-semibold hover:border-gold"><Upload className="h-4 w-4" />{file ? file.name : "Choose a file"}</button></Field>
        </div>
      </Modal>
      <ConfirmDialog open={del !== null} onClose={() => setDel(null)} title="Remove this item?" body="It will be removed from your portfolio. Proposals that attached it keep their text." confirmLabel="Remove" danger onConfirm={async () => { await api(`/api/portfolio?id=${del}`, { method: "DELETE" }); toast("Removed"); reload(); }} />
    </div>
  );
}
