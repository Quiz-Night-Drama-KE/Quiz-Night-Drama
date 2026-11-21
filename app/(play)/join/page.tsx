import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { JoinForm } from "@/features/play/JoinForm";
import { WhatsAppButton } from "@/features/shell/WhatsAppButton";

export const metadata: Metadata = { title: "Join the quiz · Quiz Night Drama" };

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
      <WhatsAppButton />
    </>
  );
}
