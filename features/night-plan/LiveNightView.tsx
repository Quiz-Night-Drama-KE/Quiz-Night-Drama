import Link from "next/link";
import { ChevronLeftIcon, LockIcon, PlayIcon } from "@/components/icons";
import { Chip } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { QuestionTypeChip } from "@/features/questions/questionTypes";
import { kindOfQuestion } from "@/lib/questions/kinds";
import { formatLongDate } from "@/lib/nights/dates";
import type { NightPlan } from "./queries";

/**
 * A night that's live: its plan, read-only. The running game reads these questions, so nothing can
 * change until the game ends (the database refuses it too); run the night from the host controls.
 */
export function LiveNightView({ plan }: Readonly<{ plan: NightPlan }>) {
  return (
    <>
      <Link href="/plan" className="-ml-2 mb-2 inline-flex min-h-11 w-fit items-center gap-1 rounded-pill px-2 text-sm font-bold hover:bg-ink-100">
        <ChevronLeftIcon aria-hidden className="size-4" />
        Quiz nights
      </Link>
      <div className="mb-4 grid gap-1">
        <h1 className="font-display text-[clamp(1.8rem,4vw,2.4rem)] leading-tight font-extrabold">{plan.title}</h1>
        <p className="text-ink-600">
          {formatLongDate(plan.nightDate)}
          {plan.venue && `, ${plan.venue}`}
        </p>
      </div>
      <Notice
        tone="warning"
        role="status"
        title="This night is live"
        action={
          <Link href="/live/game" className={buttonVariants({ size: "sm" })}>
            <PlayIcon aria-hidden />
            Open host controls
          </Link>
        }
      >
        Its rounds and questions are locked until the game ends, so what teams see can’t change mid-game.
      </Notice>
      <div className="mt-5 grid gap-3">
        {plan.rounds.map((round) => (
          <section key={round.id} aria-label={`Round ${round.number}: ${round.topic}`} className="rounded-md border border-ink-200 bg-white">
            <header className="flex flex-wrap items-center gap-2 border-b border-ink-200 px-4 py-3">
              <LockIcon aria-hidden className="size-4 text-ink-600" />
              <h2 className="font-display text-lg font-extrabold">
                Round {round.number}: {round.topic}
              </h2>
              <Chip>
                {round.questions.length} question{round.questions.length === 1 ? "" : "s"}
              </Chip>
            </header>
            <ol className="divide-y divide-ink-100">
              {round.questions.map((item, index) => (
                <li key={item.id} className="flex flex-wrap items-start justify-between gap-2 px-4 py-2.5">
                  <span>
                    <b className="mr-1.5 text-ink-600 tabular-nums">{index + 1}.</b>
                    {item.question.text}
                  </span>
                  <QuestionTypeChip type={item.question.type} kind={kindOfQuestion(item.question)} />
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>
    </>
  );
}
