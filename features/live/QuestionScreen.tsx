import { MusicIcon } from "@/components/icons";
import { SlideText } from "@/components/ui/slide-text";
import { cn } from "@/lib/utils";
import { QuestionClock } from "./CountdownRing";
import { Hint } from "./Hint";
import type { VenueView } from "./venue";
import { big, eyebrow, roundLabel } from "./venueStyles";

const LETTERS = "ABCD";

type QuestionScreenProps = {
  view: VenueView;
  question: NonNullable<VenueView["question"]>;
};

/** The question being asked, with its choices and a hint on how to answer. */
export function QuestionScreen({
  view,
  question,
}: Readonly<QuestionScreenProps>) {
  const unitHint = question.unit ? ` (${question.unit})` : "";
  const tiles = question.options ?? question.items;
  return (
    <div className="grid gap-[clamp(1rem,3vh,2rem)]">
      <div className="flex flex-wrap items-center gap-4">
        {question.number !== null && (
          <span
            aria-label={`Question ${question.number}`}
            className="grid size-[clamp(3.5rem,6vw,5.5rem)] shrink-0 place-items-center rounded-full bg-pink-500 font-display text-[clamp(1.6rem,3vw,2.6rem)] font-extrabold text-indigo-700 shadow-[0_0_0_4px_var(--color-screen-bg),0_0_0_7px_var(--color-badge-ring)] animate-in zoom-in-50"
          >
            {question.number}
          </span>
        )}
        <p className={eyebrow}>{roundLabel(view.round)}</p>
        {question.type !== "info" && (
          <QuestionClock secondsLeft={view.secondsLeft} questionId={`${question.number}:${question.text}`} total={view.questionSeconds} size="lg" className="ms-auto" />
        )}
      </div>
      <h1 className={cn(big, "max-w-[30ch] text-[clamp(1.9rem,4vw,3.8rem)]")}>
        {question.text}
      </h1>
      {tiles && (
        <ol className="grid gap-3 min-[700px]:grid-cols-2">
          {tiles.map((tile, index) => (
            <li
              key={tile}
              className="flex items-center gap-4 rounded-lg border-2 border-(--color-screen-line) bg-(--color-screen-surface) px-[clamp(0.9rem,1.5vw,1.4rem)] py-[clamp(0.7rem,1.3vh,1.1rem)] text-[clamp(1.2rem,2.2vw,2rem)] font-bold"
            >
              <span
                aria-hidden
                className="grid size-[clamp(2.2rem,3.4vw,3rem)] shrink-0 place-items-center rounded-full bg-indigo-700 font-display text-[clamp(1.1rem,1.6vw,1.4rem)] font-extrabold text-white"
              >
                {LETTERS[index]}
              </span>
              <span className="sr-only">{LETTERS[index]}. </span>
              {tile}
            </li>
          ))}
        </ol>
      )}
      {question.type === "checkbox" && (
        <Hint>Pick every answer that’s right</Hint>
      )}
      {question.items && <Hint>Put these in the right order</Hint>}
      {question.type === "range" && (
        <Hint>Answer with a number{unitHint}.{question.acceptsRange ? " Close counts!" : ""}</Hint>
      )}
      {question.musicAsk && (
        <div className="flex items-center gap-4">
          <span aria-hidden className="grid size-[clamp(3rem,5vw,4.5rem)] shrink-0 place-items-center rounded-full bg-pink-500 text-indigo-700">
            <MusicIcon className="size-1/2 animate-pulse" />
          </span>
          <Hint>
            Listen… then type {question.musicAsk === "both" ? "the song and the artist" : question.musicAsk === "song" ? "the song" : "the artist"} on your phone
            {question.musicAsk === "both" ? " (1 point each)" : ""}
          </Hint>
        </div>
      )}
      {question.type === "typeanswer" && (
        <Hint>Type your answer on your phone</Hint>
      )}
      {question.imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element -- a host upload from Supabase Storage, already resized
        <img
          src={question.imageUrl}
          alt=""
          className="max-h-[45vh] max-w-full justify-self-start rounded-lg object-contain"
        />
      )}
      {question.body && (
        <SlideText
          text={question.body}
          className="max-w-[60ch] text-[clamp(1.1rem,2vw,1.8rem)]"
        />
      )}
      {question.hasCheckin && <Hint>Answer the check-in on your phone</Hint>}
      {question.answer && (
        <div
          role="status"
          className="flex flex-wrap items-baseline gap-x-4 gap-y-1 justify-self-start rounded-lg bg-mint-400 px-[clamp(1rem,2vw,1.8rem)] py-[clamp(0.7rem,1.5vh,1.2rem)] text-indigo-700 shadow-[0_0_0_4px_var(--color-screen-bg),0_0_0_7px_var(--mint-400)] motion-safe:animate-in motion-safe:zoom-in-90 motion-safe:fade-in-0 motion-safe:duration-500"
        >
          <span className="font-display text-[clamp(1rem,1.6vw,1.4rem)] font-bold">Answer</span>
          <span className="font-display text-[clamp(1.6rem,3.4vw,3.2rem)] leading-tight font-extrabold">{question.answer}</span>
        </div>
      )}
    </div>
  );
}
