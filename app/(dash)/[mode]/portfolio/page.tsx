import { notFound } from "next/navigation";
import { TalentPortfolio } from "@/components/views/TalentViews";
export const dynamic = "force-dynamic";
export default async function Page({ params }: { params: Promise<{ mode: string }> }) {
  const { mode } = await params;
  if (mode === "talent") return <TalentPortfolio />;
  notFound();
}
