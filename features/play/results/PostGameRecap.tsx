import { ChevronDownIcon } from "@/components/icons";
import { AnswerText } from "@/features/questions/OrderedAnswer";
import type { PlayerView } from "@/lib/live/playerView";

/** The team's marked answers, shown only after the host closes the game. */
export function PostGameRecap({ view }: Readonly<{ view: PlayerView }>) {
  const rounds = [...view.marked].reverse();
  const total = rounds.reduce((sum, round) => sum + round.total, 0);

  return (
    <section aria-labelledby="final-results-heading" className="grid gap-3">
      <div className="grid gap-1">
        <h2 id="final-results-heading" className="font-display text-xl font-extrabold">
          Final results
        </h2>
        <p className="text-ink-600">
          Your team scored{" "}
          <b className="text-ink-900 tabular-nums">
            {view.score} / {total} points
          </b>
          .
        </p>
      </div>
      <ol className="grid gap-2">
        {rounds.map((round) => (
          <li key={round.number}>
            {/* One shared name: opening a round closes the one that was open. */}
            <details name="final-results-round" className="group rounded-md border border-ink-200 bg-white">
              <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 p-3 font-bold [&::-webkit-details-marker]:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-focus-ring)">
                <span className="min-w-0 flex-1 wrap-break-word">
                  Round {round.number + 1}
                  {round.topic && `: ${round.topic}`}
                </span>
                <span className="shrink-0 text-sm text-ink-600 tabular-nums">
                  {round.score} / {round.total} pts
                </span>
                <ChevronDownIcon aria-hidden className="size-5 shrink-0 text-ink-600 transition-transform group-open:rotate-180" />
              </summary>
              <ol className="grid gap-2 border-t border-ink-100 px-3 py-3">
                {round.questions.map((question) => (
                  <li key={question.id} className="grid gap-2 rounded-md bg-ink-50 p-3">
                    <p className="font-bold">
                      <span className="text-ink-600">{question.number}.</span> {question.text}
                    </p>
                    <dl className="grid gap-2 text-sm min-[380px]:grid-cols-2">
                      <div className="min-w-0">
                        <dt className="text-ink-600">Your answer</dt>
                        <dd className="wrap-break-word font-semibold"><AnswerText text={question.myAnswer} /></dd>
                      </div>
                      <div className="min-w-0">
                        <dt className="text-ink-600">Correct answer</dt>
                        <dd className="wrap-break-word font-semibold">
                          {question.correctAnswer ? <AnswerText text={question.correctAnswer} /> : "Not available"}
                        </dd>
                      </div>
                    </dl>
                    <p className="text-sm text-ink-600 tabular-nums">
                      {question.points} / {question.maxPoints} points
                    </p>
                  </li>
                ))}
              </ol>
            </details>
          </li>
        ))}
      </ol>
    </section>
  );
}
