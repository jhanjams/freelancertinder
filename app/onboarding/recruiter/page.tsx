import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { RecruiterProfileForm } from "@/components/views/RecruiterProfileForm";

export const dynamic = "force-dynamic";
export default async function Page() {
  const u = await getUser(); if (!u) redirect("/login?next=/onboarding/recruiter");
  return (
    <div className="min-h-dvh"><header className="border-b border-line"><div className="container-x flex h-16 items-center justify-between"><Logo /><ThemeToggle /></div></header>
      <main className="container-x max-w-4xl py-8"><p className="text-sm font-bold uppercase tracking-widest text-sub">Welcome, {u.name.split(" ")[0]}</p><h1 className="mt-1 text-3xl font-extrabold">Tell us about your business</h1><p className="mb-8 mt-1 text-sub">Tell us about your business</p><RecruiterProfileForm onboarding /></main></div>
  );
}
