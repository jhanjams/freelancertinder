import { notFound } from "next/navigation";
import { SettingsView } from "@/components/views/SharedViews";
import { AdminSettings } from "@/components/views/AdminViews";
export const dynamic = "force-dynamic";
export default async function Page({ params }: { params: Promise<{ mode: string }> }) {
  const { mode } = await params;
  if (mode === "talent" || mode === "recruiter") return <SettingsView mode={mode} />; if (mode === "admin") return <AdminSettings />;
  notFound();
}
