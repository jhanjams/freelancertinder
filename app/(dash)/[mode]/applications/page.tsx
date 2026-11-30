import { notFound } from "next/navigation";
import { TalentApplications } from "@/components/views/TalentViews";
import { RecruiterApplications } from "@/components/views/RecruiterViews";
import { AdminApplications } from "@/components/views/AdminViews";
export const dynamic = "force-dynamic";
export default async function Page({ params }: { params: Promise<{ mode: string }> }) {
  const { mode } = await params;
  if (mode === "talent") return <TalentApplications />; if (mode === "recruiter") return <RecruiterApplications />; if (mode === "admin") return <AdminApplications />;
  notFound();
}
