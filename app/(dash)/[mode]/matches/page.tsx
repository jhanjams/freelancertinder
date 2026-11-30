import { notFound } from "next/navigation";
import { Matches } from "@/components/views/SharedViews";
import { AdminMatches } from "@/components/views/AdminViews";
export const dynamic = "force-dynamic";
export default async function Page({ params }: { params: Promise<{ mode: string }> }) {
  const { mode } = await params;
  if (mode === "talent" || mode === "recruiter") return <Matches mode={mode} />; if (mode === "admin") return <AdminMatches />;
  notFound();
}
