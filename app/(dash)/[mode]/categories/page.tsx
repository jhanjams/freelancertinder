import { notFound } from "next/navigation";
import { AdminCategories } from "@/components/views/AdminViews";
export const dynamic = "force-dynamic";
export default async function Page({ params }: { params: Promise<{ mode: string }> }) {
  const { mode } = await params;
  if (mode === "admin") return <AdminCategories />;
  notFound();
}
