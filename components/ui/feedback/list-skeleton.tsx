import { Skeleton } from "@/components/ui/feedback/skeleton";

export function ListSkeleton() {
  return (
    <div role="status" aria-busy="true" className="grid gap-4 min-[700px]:grid-cols-[repeat(auto-fill,minmax(310px,1fr))]">
      <span className="sr-only">Loading</span>
      {[0, 1, 2].map((key) => (
        <Skeleton key={key} aria-hidden className="h-36 rounded-lg" />
      ))}
    </div>
  );
}
