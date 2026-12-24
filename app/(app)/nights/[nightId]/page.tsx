import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { getAiAllowanceNote } from "@/features/ai/aiAllowanceNote";
import { ListChecksIcon } from "@/components/icons";
import { EmptyState } from "@/components/ui/feedback/empty-state";
import { Notice } from "@/components/ui/feedback/notice";
import { DuplicateNightProvider } from "@/features/nights/create/DuplicateNight";
import { FillRoundsWithAi } from "@/features/night-plan/rounds/FillRoundsWithAi";
import { AddRoundDialog } from "@/features/night-plan/rounds/AddRoundDialog";
import { NightHeader } from "@/features/night-plan/NightHeader";
import { ReviewSection } from "@/features/night-plan/review/ReviewSection";
import { RoundsSection } from "@/features/night-plan/rounds/RoundsSection";
import { CheckinsSection } from "@/features/night-plan/checkins/CheckinsSection";
import { NightPlanTabs } from "@/features/night-plan/NightPlanTabs";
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

  const [plan, venues, usedTopics, aiNote] = await Promise.all([getNightPlan(nightId), listVenues(), listTopics(), getAiAllowanceNote()]);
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
    <DuplicateNightProvider venues={venues}>
      <NightHeader plan={plan} venues={venues} />
      {plan.unreadableCount > 0 && (
        <Notice tone="warning" className="mt-3">
          {plan.unreadableCount} question{plan.unreadableCount === 1 ? " couldn’t" : "s couldn’t"} be read and {plan.unreadableCount === 1 ? "is" : "are"} hidden.
        </Notice>
      )}
      <ReviewSection nightId={plan.id} pending={plan.pending} rounds={plan.rounds} />
      {plan.rounds.length ? (
        <NightPlanTabs
          roundCount={plan.rounds.length}
          checkinTone={plan.checkinTone}
          checkins={<CheckinsSection nightId={plan.id} tone={plan.checkinTone} rounds={plan.rounds} />}
          rounds={
        <section aria-labelledby="rounds-heading" className="grid gap-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <h2 id="rounds-heading" className="sr-only">
              Rounds
            </h2>
            <div className="flex flex-wrap items-start justify-end gap-2">
              <FillRoundsWithAi nightId={plan.id} rounds={plan.rounds} aiNote={aiNote} />
              {/* A long night keeps Add round in reach at the top too; a short one has just the slot below. */}
              {plan.rounds.length >= 4 && <AddRoundDialog nightId={plan.id} roundCount={plan.rounds.length} topics={topics} usedTopics={plan.rounds.map((round) => round.topic)} />}
            </div>
          </div>
          <RoundsSection nightId={plan.id} orgId={plan.orgId} rounds={plan.rounds} aiNote={aiNote} />
          <AddRoundDialog nightId={plan.id} roundCount={plan.rounds.length} topics={topics} usedTopics={plan.rounds.map((round) => round.topic)} appearance="slot" />
        </section>
          }
        />
      ) : (
        <div className="mt-6">
          <EmptyState
            title="Plan your first round"
            icon={ListChecksIcon}
            teammates={[{ avatar: 4, colour: 1 }, { avatar: 12, colour: 6 }]}
            action={<AddRoundDialog nightId={plan.id} roundCount={0} topics={topics} />}
          >
            A night is a few rounds, each on one topic. Add a round, then fill it with AI, your library or your own questions.
          </EmptyState>
        </div>
      )}
    </DuplicateNightProvider>
  );
}

export default function Page({ params }: Readonly<{ params: Params }>) {
  return (
    <Suspense fallback={<ListSkeleton />}>
      <NightPlanPage params={params} />
    </Suspense>
  );
}
