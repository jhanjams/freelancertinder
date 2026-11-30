"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Briefcase, Search, Eye, EyeOff, Info, Linkedin } from "lucide-react";
import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";
import { Button, Field, useToast, cn, Card } from "./ui";
import { api, useFetch } from "@/lib/client";

const ALL_DEMOS = [
  { label: "Job seeker", email: "talent@demo.pickme.app", pw: "Demo@1234", hint: "Ananya Rao · Graphic designer", next: "/talent" },
  { label: "Recruiter", email: "recruiter@demo.pickme.app", pw: "Demo@1234", hint: "Meenakshi · Sweet Crumbs Bakery", next: "/recruiter" },
  { label: "Both roles", email: "both@demo.pickme.app", pw: "Demo@1234", hint: "Aarav · talent + recruiter", next: "/talent" },
  { label: "Admin", email: "admin@pickme.app", pw: "Admin@12345", hint: "Demo admin (local dev only)", next: "/admin" },
];
const DEMOS = ALL_DEMOS.filter((d) => process.env.NODE_ENV !== "production" || d.label !== "Admin"); // never advertise admin credentials on a live site
function Frame({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="navy-gradient relative hidden flex-col justify-between overflow-hidden p-12 text-cream lg:flex">
        <Logo light />
        <div className="relative z-10"><p className="text-5xl font-extrabold leading-[1.05]">Talent meets<br /><span className="text-gold">opportunity.</span></p><p className="mt-4 max-w-md text-cream/70">Swipe. Match. Work. Discover people who need your skills — and the opportunities that need you.</p></div>
        <p className="text-xs text-cream/50">PICK ME does not independently verify every skill, qualification or employment claim.</p>
        <div className="floaty pointer-events-none absolute -right-16 bottom-16 h-64 w-48 rotate-6 rounded-3xl border border-white/10 bg-white/5 backdrop-blur" style={{ ["--r" as any]: "6deg" }} />
        <div className="floaty pointer-events-none absolute right-16 bottom-10 h-64 w-48 -rotate-6 rounded-3xl border border-gold/30 bg-gold/10 backdrop-blur" style={{ ["--r" as any]: "-6deg", animationDelay: "1s" }} />
      </div>
      <div className="flex flex-col px-5 py-6 sm:px-10">
        <div className="mb-8 flex items-center justify-between lg:justify-end"><div className="lg:hidden"><Logo /></div><ThemeToggle /></div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center pb-10"><h1 className="text-3xl font-extrabold">{title}</h1><p className="mt-1.5 text-sub">{subtitle}</p><div className="mt-7">{children}</div></div>
      </div>
    </div>
  );
}
const GoogleIcon = () => <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" /><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z" /><path fill="#FBBC05" d="M10.5 28.7A14.5 14.5 0 0 1 9.5 24c0-1.6.3-3.2.8-4.7l-7.9-6.1A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.8l7.9-6.1z" /><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.9 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" /></svg>;
function LinkedInButton({ role }: { role?: string }) {
  const { data } = useFetch<any>("/api/auth/providers"); const sp = useSearchParams(); const err = sp.get("error");
  const btn = "mb-3 flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-line bg-surface font-semibold transition hover:border-gold hover:bg-gold/10";
  return (
    <>
      {err && <p role="alert" className="mb-3 rounded-lg bg-rose-500/10 px-3 py-2 text-sm font-medium text-rose-700 dark:text-rose-300">{err}</p>}
      {(data?.google || data?.linkedin) && <>
        {data?.google && <a href={`/api/auth/google${role ? `?role=${role}` : ""}`} className={btn}><GoogleIcon />Continue with Google</a>}
        {data?.linkedin && <a href={`/api/auth/linkedin${role ? `?role=${role}` : ""}`} className={btn}><Linkedin className="h-5 w-5 text-[#0A66C2]" />Continue with LinkedIn</a>}
        <div className="mb-4 mt-1 flex items-center gap-3 text-xs text-sub"><span className="h-px flex-1 bg-line" />or use email<span className="h-px flex-1 bg-line" /></div></>}
    </>
  );
}
function PasswordInput({ value, onChange, id, autoComplete }: { value: string; onChange: (v: string) => void; id: string; autoComplete: string }) {
  const [show, setShow] = useState(false);
  return <div className="relative"><input id={id} type={show ? "text" : "password"} className="input pr-11" value={value} onChange={(e) => onChange(e.target.value)} autoComplete={autoComplete} /><button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-3 top-1/2 -translate-y-1/2 text-sub">{show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button></div>;
}

function LoginInner() {
  const router = useRouter(); const sp = useSearchParams(); const toast = useToast();
  const [email, setEmail] = useState(""); const [pw, setPw] = useState(""); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const submit = async (e?: string, p?: string) => {
    setBusy(true); setErr("");
    try { const r = await api("/api/auth/login", { body: { email: e ?? email, password: p ?? pw } }); const next = sp.get("next"); router.push(next && next.startsWith("/") ? next : r.next); router.refresh(); }
    catch (x: any) { setErr(x.message); toast(x.message, "error"); } finally { setBusy(false); }
  };
  return (
    <Frame title="Welcome back" subtitle="Sign in to continue your hiring or job search.">
      <LinkedInButton />
      <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="space-y-4" noValidate>
        <Field label="Email"><input type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="you@example.com" /></Field>
        <Field label="Password"><PasswordInput id="pw" value={pw} onChange={setPw} autoComplete="current-password" /></Field>
        {err && <p role="alert" className="rounded-lg bg-rose-500/10 px-3 py-2 text-sm font-medium text-rose-700 dark:text-rose-300">{err}</p>}
        <Button size="lg" className="w-full" loading={busy}>Sign in</Button>
        <div className="flex justify-between text-sm"><Link href="/forgot-password" className="font-semibold text-sub hover:text-ink">Forgot password?</Link><Link href="/signup" className="font-semibold hover:underline">Create account</Link></div>
      </form>
      <Card className="mt-8 p-4">
        <p className="mb-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-sub"><Info className="h-3.5 w-3.5" />Demo accounts · sample data only</p>
        <div className="grid grid-cols-2 gap-2">{DEMOS.map((d) => <button key={d.email} disabled={busy} onClick={() => submit(d.email, d.pw)} className="rounded-xl border border-line p-2.5 text-left hover:border-gold hover:bg-gold/10 disabled:opacity-50"><span className="block text-sm font-bold">{d.label}</span><span className="block text-[11px] leading-tight text-sub">{d.hint}</span></button>)}</div>
        <p className="mt-2 text-[11px] text-sub">One click signs you in. Demo password: <code>Demo@1234</code></p>
      </Card>
    </Frame>
  );
}
export const LoginForm = () => <Suspense><LoginInner /></Suspense>;

function SignupInner() {
  const router = useRouter(); const sp = useSearchParams(); const toast = useToast();
  const [intent, setIntent] = useState<"talent" | "recruiter">(sp.get("role") === "recruiter" ? "recruiter" : "talent");
  const [f, setF] = useState({ name: "", email: "", password: "" }); const [errs, setErrs] = useState<Record<string, string>>({}); const [busy, setBusy] = useState(false);
  const submit = async () => {
    const e: Record<string, string> = {};
    if (f.name.trim().length < 2) e.name = "Enter your full name"; if (!/^\S+@\S+\.\S+$/.test(f.email)) e.email = "Enter a valid email"; if (f.password.length < 8) e.password = "Use at least 8 characters";
    setErrs(e); if (Object.keys(e).length) return;
    setBusy(true);
    try { const r = await api("/api/auth/signup", { body: { ...f, intent } }); toast("Account created — let's set up your profile."); router.push(r.next); router.refresh(); } catch (x: any) { setErrs({ form: x.message }); toast(x.message, "error"); } finally { setBusy(false); }
  };
  return (
    <Frame title="Create your account" subtitle="One account. Find work, hire, or both.">
      <div className="mb-5 grid grid-cols-2 gap-3">
        {([["talent", "I'm Looking for Work", Search], ["recruiter", "I'm Looking to Hire", Briefcase]] as const).map(([k, label, Icon]) => (
          <button key={k} type="button" onClick={() => setIntent(k)} aria-pressed={intent === k} className={cn("rounded-2xl border-2 p-3.5 text-left transition", intent === k ? "border-gold bg-gold/15" : "border-line hover:border-gold/50")}><Icon className="mb-2 h-5 w-5" /><span className="text-sm font-bold leading-tight">{label}</span></button>
        ))}
      </div>
      <LinkedInButton role={intent} />
      <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="space-y-4" noValidate>
        <Field label="Full name" error={errs.name}><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoComplete="name" /></Field>
        <Field label="Email" error={errs.email}><input type="email" className="input" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} autoComplete="email" /></Field>
        <Field label="Password" error={errs.password} hint="At least 8 characters."><PasswordInput id="spw" value={f.password} onChange={(v) => setF({ ...f, password: v })} autoComplete="new-password" /></Field>
        {errs.form && <p role="alert" className="rounded-lg bg-rose-500/10 px-3 py-2 text-sm font-medium text-rose-700 dark:text-rose-300">{errs.form}</p>}
        <Button size="lg" className="w-full" loading={busy}>Create account</Button>
        <p className="text-center text-sm text-sub">Already have an account? <Link href="/login" className="font-semibold text-ink hover:underline">Sign in</Link></p>
      </form>
    </Frame>
  );
}
export const SignupForm = () => <Suspense><SignupInner /></Suspense>;

export function ForgotForm() {
  const [email, setEmail] = useState(""); const [done, setDone] = useState<any>(null); const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  return (
    <Frame title="Reset your password" subtitle="We'll send a reset link to your email.">
      {done ? (
        <div className="space-y-4"><p className="rounded-xl bg-emerald-500/10 p-4 text-sm font-medium">{done.message}</p>
          {done.demoLink && <div className="rounded-xl border border-dashed border-gold p-4 text-sm"><p className="mb-1 font-bold">Demo mode</p><p className="mb-2 text-sub">No email provider is configured locally, so here's your reset link:</p><Link className="break-all font-semibold underline" href={done.demoLink}>Open reset link</Link></div>}
          <Link href="/login" className="block text-center text-sm font-semibold hover:underline">Back to sign in</Link></div>
      ) : (
        <form onSubmit={async (e) => { e.preventDefault(); setBusy(true); setErr(""); try { setDone(await api("/api/auth/forgot", { body: { email } })); } catch (x: any) { setErr(x.message); } finally { setBusy(false); } }} className="space-y-4" noValidate>
          <Field label="Email" error={err}><input type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
          <Button size="lg" className="w-full" loading={busy}>Send reset link</Button>
          <Link href="/login" className="block text-center text-sm font-semibold text-sub hover:text-ink">Back to sign in</Link>
        </form>
      )}
    </Frame>
  );
}
function ResetInner() {
  const sp = useSearchParams(); const router = useRouter(); const toast = useToast(); const [pw, setPw] = useState(""); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  return (
    <Frame title="Choose a new password" subtitle="Use at least 8 characters.">
      <form onSubmit={async (e) => { e.preventDefault(); setBusy(true); setErr(""); try { await api("/api/auth/reset", { body: { token: sp.get("token") || "", password: pw } }); toast("Password updated. Please sign in."); router.push("/login"); } catch (x: any) { setErr(x.message); } finally { setBusy(false); } }} className="space-y-4">
        <Field label="New password" error={err}><PasswordInput id="rpw" value={pw} onChange={setPw} autoComplete="new-password" /></Field>
        <Button size="lg" className="w-full" loading={busy}>Update password</Button>
      </form>
    </Frame>
  );
}
export const ResetForm = () => <Suspense><ResetInner /></Suspense>;
