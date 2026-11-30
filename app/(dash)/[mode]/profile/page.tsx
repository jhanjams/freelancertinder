import { notFound } from "next/navigation";
import { TalentProfile } from "@/components/views/TalentViews";
export const dynamic = "force-dynamic";
export default async function Page({ params }: { params: Promise<{ mode: string }> }) {
  const { mode } = await params;
  if (mode === "talent") return <TalentProfile />;
  notFound();
}
