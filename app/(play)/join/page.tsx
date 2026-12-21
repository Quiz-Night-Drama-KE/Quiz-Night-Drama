import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/feedback/skeleton";
import { JoinForm } from "@/features/play/join/JoinForm";
import { publicPageMetadata } from "@/lib/site/seo";

export const metadata: Metadata = publicPageMetadata("Join the quiz – Quiz Night Drama", "/join");

export default function JoinPage() {
  return (
    <>
      <Suspense
        fallback={
          <div aria-hidden className="grid gap-4">
            <Skeleton className="h-9 w-48" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        }
      >
        <JoinForm />
      </Suspense>
    </>
  );
}
