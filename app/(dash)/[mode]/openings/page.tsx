import { notFound } from "next/navigation";
import { RecruiterOpenings } from "@/components/views/RecruiterViews";
export const dynamic = "force-dynamic";
export default async function Page({ params }: { params: Promise<{ mode: string }> }) {
  const { mode } = await params;
  if (mode === "recruiter") return <RecruiterOpenings />;
  notFound();
}
