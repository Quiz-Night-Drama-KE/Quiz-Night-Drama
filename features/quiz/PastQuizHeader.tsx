import { CalendarIcon, MapPinIcon } from "@/components/icons";
import { Chip } from "@/components/ui/feedback/badge";
import { DateTile } from "@/features/nights/list/NightCard";
import { formatLongDate } from "@/lib/nights/dates";
import { DeleteQuizButton } from "./DeleteQuizButton";
import { DownloadResults } from "./DownloadResults";
import type { PastQuiz } from "./queries";

function Stat({ label, value }: Readonly<{ label: string; value: string }>) {
  return (
    <div className="grid gap-0.5 bg-white px-4 py-3">
      <dt className="text-sm text-ink-600">{label}</dt>
      <dd className="font-display text-2xl font-extrabold text-ink-900 tabular-nums">{value}</dd>
    </div>
  );
}

/** A past quiz's title, date and venue, with its results summary. */
export function PastQuizHeader({ quiz }: Readonly<{ quiz: PastQuiz }>) {
  const { summary } = quiz;
  const measured = summary.difficulty.easy + summary.difficulty.medium + summary.difficulty.hard;
  return (
    <header className="mb-5 grid gap-4 rounded-lg border border-ink-200 bg-white p-4 min-[860px]:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <DateTile dateIso={quiz.nightDate} />
          <div className="grid gap-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-[1.65rem] leading-tight font-extrabold tracking-[-0.01em] min-[860px]:text-[2rem]">{quiz.title}</h1>
              {quiz.imported && <Chip variant="outline">Imported</Chip>}
            </div>
            <p className="flex flex-wrap gap-x-4 gap-y-1 text-ink-600">
              <span className="flex items-center gap-1.5">
                <CalendarIcon aria-hidden className="size-4" />
                {formatLongDate(quiz.nightDate)}
              </span>
              {!quiz.imported && quiz.venue && (
                <span className="flex items-center gap-1.5">
                  <MapPinIcon aria-hidden className="size-4" />
                  {quiz.venue}
                </span>
              )}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <DownloadResults nightId={quiz.id} hasTeamResults={quiz.hasTeamResults} />
          <DeleteQuizButton nightId={quiz.id} title={quiz.title} questionCount={quiz.questionCount} />
        </div>
      </div>
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-md border border-ink-200 bg-ink-200 min-[700px]:grid-cols-4">
        <Stat label="Questions" value={String(quiz.questionCount)} />
        <Stat label="Players" value={summary.players ? String(summary.players) : "–"} />
        <Stat label="Answered right" value={summary.percentCorrect === null ? "–" : `${summary.percentCorrect}%`} />
        <div className="grid gap-1.5 bg-white px-4 py-3">
          <dt className="text-sm text-ink-600">Difficulty</dt>
          <dd>
            {measured ? (
              <span className="flex flex-wrap gap-1">
                {summary.difficulty.easy > 0 && <Chip variant="success">{summary.difficulty.easy} easy</Chip>}
                {summary.difficulty.medium > 0 && <Chip variant="warning">{summary.difficulty.medium} medium</Chip>}
                {summary.difficulty.hard > 0 && <Chip variant="destructive">{summary.difficulty.hard} hard</Chip>}
              </span>
            ) : (
              <span className="text-sm text-ink-600">Not enough results yet</span>
            )}
          </dd>
        </div>
      </dl>
    </header>
  );
}
