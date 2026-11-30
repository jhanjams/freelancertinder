import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { TalentProfileForm } from "@/components/views/TalentProfileForm";

export const dynamic = "force-dynamic";
export default async function Page() {
  const u = await getUser(); if (!u) redirect("/login?next=/onboarding/talent");
  return (
    <div className="min-h-dvh"><header className="border-b border-line"><div className="container-x flex h-16 items-center justify-between"><Logo /><ThemeToggle /></div></header>
      <main className="container-x max-w-4xl py-8"><p className="text-sm font-bold uppercase tracking-widest text-sub">Welcome, {u.name.split(" ")[0]}</p><h1 className="mt-1 text-3xl font-extrabold">Let's build your profile</h1><p className="mb-8 mt-1 text-sub">Let's build your profile</p><TalentProfileForm onboarding /></main></div>
  );
}
