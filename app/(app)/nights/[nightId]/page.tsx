import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { AiAllowance } from "@/features/ai/AiAllowance";
import { AddRoundDialog } from "@/features/night-plan/rounds/AddRoundDialog";
import { NightHeader } from "@/features/night-plan/NightHeader";
import { ReviewSection } from "@/features/night-plan/review/ReviewSection";
import { RoundsSection } from "@/features/night-plan/rounds/RoundsSection";
import { LiveNightView } from "@/features/night-plan/LiveNightView";
import { getNightPlan } from "@/features/night-plan/queries";
import { PastQuizView } from "@/features/quiz/PastQuizView";
import { getPastQuiz } from "@/features/quiz/queries";
import { listTopics, listVenues } from "@/features/nights/queries";
import { ListSkeleton } from "@/components/ui/feedback/list-skeleton";
import { PRESET_TOPICS } from "@/lib/nights/topics";

/** AI drafting and checks (with web search) can take minutes; Vercel allows up to 300 seconds. */
export const maxDuration = 300;

export const metadata: Metadata = { title: "Quiz night – Quiz Night Drama" };

type Params = Promise<{ nightId: string }>;

async function NightPlanPage({ params }: Readonly<{ params: Params }>) {
  const { nightId } = await params;
  if (!z.uuid().safeParse(nightId).success) notFound();

  const [plan, venues, usedTopics] = await Promise.all([getNightPlan(nightId), listVenues(), listTopics()]);
  if (!plan) notFound();
  if (plan.status === "live") return <LiveNightView plan={plan} />;
  if (plan.status === "played") {
    // Played nights (run in the app or imported) show their questions and results.
    const quiz = await getPastQuiz(nightId);
    if (!quiz) notFound();
    return <PastQuizView quiz={quiz} />;
  }

  const topics = [...new Set([...PRESET_TOPICS, ...usedTopics])].sort((a, b) => a.localeCompare(b));

  return (
    <>
      <NightHeader plan={plan} venues={venues} />
      <AiAllowance />
      {plan.unreadableCount > 0 && (
        <p className="mt-2 text-sm text-warning">
          {plan.unreadableCount} question{plan.unreadableCount === 1 ? " couldn’t" : "s couldn’t"} be read and {plan.unreadableCount === 1 ? "is" : "are"} hidden.
        </p>
      )}
      <ReviewSection nightId={plan.id} pending={plan.pending} rounds={plan.rounds} />
      <section aria-labelledby="rounds-heading" className="mt-6 grid gap-3">
        <div className="flex items-center justify-between gap-3">
          <h2 id="rounds-heading" className="font-display text-xl font-extrabold">
            Rounds
          </h2>
          <AddRoundDialog nightId={plan.id} roundCount={plan.rounds.length} topics={topics} />
        </div>
        <RoundsSection nightId={plan.id} orgId={plan.orgId} rounds={plan.rounds} />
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
