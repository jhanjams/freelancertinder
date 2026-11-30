import { notFound } from "next/navigation";
import { TalentDiscover } from "@/components/views/TalentViews";
import { RecruiterDiscover } from "@/components/views/RecruiterViews";
export const dynamic = "force-dynamic";
export default async function Page({ params }: { params: Promise<{ mode: string }> }) {
  const { mode } = await params;
  if (mode === "talent") return <TalentDiscover />; if (mode === "recruiter") return <RecruiterDiscover />;
  notFound();
}
