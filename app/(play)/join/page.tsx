import type { Metadata } from "next";
import { Suspense } from "react";
import { JoinForm } from "@/features/play/JoinForm";

export const metadata: Metadata = { title: "Join the quiz · Quiz Night Drama" };

export default function JoinPage() {
  return (
    <Suspense>
      <JoinForm />
    </Suspense>
  );
}
