import { notFound } from "next/navigation";
import { TalentOverview } from "@/components/views/TalentViews";
import { RecruiterOverview } from "@/components/views/RecruiterViews";
import { AdminOverview } from "@/components/views/AdminViews";
export const dynamic = "force-dynamic";
export default async function Page({ params }: { params: Promise<{ mode: string }> }) {
  const { mode } = await params;
  if (mode === "talent") return <TalentOverview />; if (mode === "recruiter") return <RecruiterOverview />; if (mode === "admin") return <AdminOverview />;
  notFound();
}
