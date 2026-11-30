import { notFound } from "next/navigation";
import { Notifications } from "@/components/views/SharedViews";
export const dynamic = "force-dynamic";
export default async function Page({ params }: { params: Promise<{ mode: string }> }) {
  const { mode } = await params;
  return <Notifications />;
  notFound();
}
