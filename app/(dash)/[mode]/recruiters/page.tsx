import { notFound } from "next/navigation";
import { AdminUsers } from "@/components/views/AdminViews";
export const dynamic = "force-dynamic";
export default async function Page({ params }: { params: Promise<{ mode: string }> }) {
  const { mode } = await params;
  if (mode === "admin") return <AdminUsers kind="recruiters" />;
  notFound();
}
