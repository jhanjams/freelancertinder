import { notFound, redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { Shell } from "@/components/Shell";

export const dynamic = "force-dynamic";
export default async function DashLayout({ children, params }: { children: React.ReactNode; params: Promise<{ mode: string }> }) {
  const { mode } = await params;
  if (!["talent", "recruiter", "admin"].includes(mode)) notFound();
  const user = await getUser();
  if (!user) redirect("/login?next=/" + mode);
  // Server-side role checks (admin area is never reachable without the admin role).
  if (mode === "admin" && !user.isAdmin) redirect(user.isTalent ? "/talent" : user.isRecruiter ? "/recruiter" : "/");
  if (mode === "talent") { if (!user.isTalent) redirect(user.isAdmin ? "/admin" : "/onboarding/talent"); if (!user.onboarded_talent) redirect("/onboarding/talent"); }
  if (mode === "recruiter") { if (!user.isRecruiter) redirect(user.isAdmin ? "/admin" : "/onboarding/recruiter"); if (!user.onboarded_recruiter) redirect("/onboarding/recruiter"); }
  return <Shell mode={mode} user={{ id: user.id, name: user.name, email: user.email, avatar: user.avatar_url, isTalent: user.isTalent, isRecruiter: user.isRecruiter, isAdmin: user.isAdmin, isDemo: !!user.is_demo }}>{children}</Shell>;
}
