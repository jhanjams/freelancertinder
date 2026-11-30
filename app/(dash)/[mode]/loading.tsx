import { Skeleton } from "@/components/ui";

// Shown instantly while the next page's code and data load, so navigating never feels frozen.
export default function Loading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading">
      <div className="space-y-2"><Skeleton className="h-8 w-64 !rounded-lg" /><Skeleton className="h-4 w-96 max-w-full" /></div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-24 !rounded-2xl" />)}</div>
      <Skeleton className="h-64 !rounded-2xl" />
    </div>
  );
}
