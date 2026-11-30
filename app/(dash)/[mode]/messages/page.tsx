import { notFound } from "next/navigation";
import { Messages } from "@/components/views/SharedViews";
export const dynamic = "force-dynamic";
export default async function Page({ params }: { params: Promise<{ mode: string }> }) {
  const { mode } = await params;
  if (mode === "talent" || mode === "recruiter") return <Messages mode={mode} />;
  notFound();
}
