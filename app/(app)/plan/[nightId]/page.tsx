import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { AiAllowance } from "@/features/ai/AiAllowance";
import { AddRoundDialog } from "@/features/night-plan/AddRoundDialog";
import { NightHeader } from "@/features/night-plan/NightHeader";
import { ReadinessLine } from "@/features/night-plan/ReadinessLine";
import { ReviewSection } from "@/features/night-plan/ReviewSection";
import { bankCountFor } from "@/features/night-plan/bankCoverage";
import { getBankOverview } from "@/features/question-bank/actions";
import { RoundsSection } from "@/features/night-plan/RoundsSection";
import { getNightPlan, listNightQuestionTopics } from "@/features/night-plan/queries";
import { listTopics, listVenues } from "@/features/nights/queries";
import { ListSkeleton } from "@/features/shell/PageHeader";
import { PRESET_TOPICS } from "@/lib/nights/topics";
import { Notice } from "@/components/ui/notice";

export const metadata: Metadata = { title: "Quiz night – Quiz Night Drama" };

type Params = Promise<{ nightId: string }>;

async function NightPlanPage({ params }: Readonly<{ params: Params }>) {
  const { nightId } = await params;
  if (!z.uuid().safeParse(nightId).success) notFound();

  const [plan, venues, usedTopics, overview, nightTopics] = await Promise.all([getNightPlan(nightId), listVenues(), listTopics(), getBankOverview(), listNightQuestionTopics(nightId)]);
  if (!plan) notFound();
  if (plan.status === "played") redirect("/past-quizzes");

  const bankCounts = "error" in overview ? undefined : Object.fromEntries(plan.rounds.map((round) => [round.id, bankCountFor(round.topic, overview, nightTopics)]));
  const topics = [...new Set([...PRESET_TOPICS, ...usedTopics])].sort((a, b) => a.localeCompare(b));

  return (
    <>
      <NightHeader plan={plan} venues={venues} />
      <ReadinessLine readiness={plan.readiness} />
      <AiAllowance />
      {plan.unreadableCount > 0 && (
        <Notice tone="warning" role="alert" className="mt-3">
          {plan.unreadableCount} question{plan.unreadableCount === 1 ? " couldn’t" : "s couldn’t"} be read and {plan.unreadableCount === 1 ? "is" : "are"} hidden.
        </Notice>
      )}
      <ReviewSection nightId={plan.id} pending={plan.pending} rounds={plan.rounds} />
      <section aria-labelledby="rounds-heading" className="mt-6 grid gap-3">
        <div className="flex items-center justify-between gap-3">
          <h2 id="rounds-heading" className="font-display text-xl font-extrabold">
            Rounds
          </h2>
          <AddRoundDialog nightId={plan.id} roundCount={plan.rounds.length} topics={topics} />
        </div>
        <RoundsSection nightId={plan.id} orgId={plan.orgId} rounds={plan.rounds} bankCounts={bankCounts} />
      </section>
    </>
  );
}

export default function Page({ params }: Readonly<{ params: Params }>) {
  return (
    <Suspense fallback={<ListSkeleton />}>
      <NightPlanPage params={params} />
    </Suspense>
  );
}
