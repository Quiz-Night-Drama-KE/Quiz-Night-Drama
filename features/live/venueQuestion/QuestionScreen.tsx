import { MusicIcon } from "@/components/icons";
import { SlideText } from "@/components/ui/layout/slide-text";
import { cn } from "@/lib/utils";
import { QuestionClock } from "../timing/CountdownRing";
import { AnswerBars } from "./AnswerBars";
import { AnswerDrumroll } from "./AnswerDrumroll";
import { AnswerField } from "./AnswerField";
import { FastestTeams } from "./FastestTeams";
import { Hint } from "../venue/Hint";
import { useAnswerReveal } from "./useAnswerReveal";
import type { VenueView } from "../venueView/venue";
import { big, eyebrow, roundLabel } from "../venue/venueStyles";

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
  // Once the question closes, a short drumroll plays before the answer appears.
  const stage = useAnswerReveal(`${question.number}:${question.text}`, !!(question.answer || question.answerOrder));
  const isRevealed = stage === "revealed";
  const answerOrder = isRevealed ? question.answerOrder : null;
  const tiles = question.options ?? answerOrder ?? question.items;
  // When the answer shows on a put-in-order question, the tiles sort into the right order, numbered.
  const isOrderRevealed = !!answerOrder;
  // A poll's tally shows all along; a choice question's only shows with its answer.
  const optionCounts = question.type === "info" || isRevealed ? question.optionCounts : null;
  return (
    <div className="grid gap-[clamp(0.6rem,2.2vh,1.6rem)]">
      <div className="flex flex-wrap items-center gap-4">
        {question.number !== null && (
          <span
            aria-label={`Question ${question.number}`}
            className="grid size-[clamp(3.5rem,min(6vw,9.6vh),5.5rem)] shrink-0 place-items-center rounded-full bg-pink-500 font-display text-[clamp(1.6rem,min(3vw,4.8vh),2.6rem)] font-extrabold text-indigo-700 shadow-[0_0_0_4px_var(--color-screen-bg),0_0_0_7px_var(--color-badge-ring)] animate-in zoom-in-50"
          >
            {question.number}
          </span>
        )}
        <p className={eyebrow}>{roundLabel(view.round)}</p>
        {question.isBonus && (
          <span className="rounded-pill bg-butter-400 px-4 py-1 font-display text-[clamp(1rem,min(1.6vw,2.56vh),1.4rem)] font-extrabold text-indigo-800 motion-safe:animate-pulse">
            Double points!
          </span>
        )}
        {question.type !== "info" && (
          <QuestionClock secondsLeft={view.secondsLeft} questionId={`${question.number}:${question.text}`} total={view.questionSeconds} size="lg" className="ms-auto" />
        )}
      </div>
      {/* Long questions step down a size, so the question and its choices fit a laptop as well as a venue TV. */}
      <h1
        className={cn(
          big,
          "max-w-[44ch] text-pretty",
          question.text.length > 160
            ? "text-[clamp(1.3rem,min(2.5vw,4vh),2.6rem)]"
            : question.text.length > 90
              ? "text-[clamp(1.4rem,min(2.9vw,4.6vh),3rem)]"
              : "text-[clamp(1.5rem,min(3.4vw,5.2vh),3.4rem)]",
        )}
      >
        {question.text}
      </h1>
      {optionCounts && <AnswerBars counts={optionCounts} isPoll={question.type === "info"} />}
      {tiles && !optionCounts && (
        <ol
          aria-label={isOrderRevealed ? "The right order" : undefined}
          className={cn("grid gap-3", isOrderRevealed ? "max-w-[50rem]" : "min-[700px]:grid-cols-2")}
        >
          {tiles.map((tile, index) => (
            <li
              key={tile}
              style={isOrderRevealed ? { animationDelay: `${index * 120}ms` } : undefined}
              className={cn(
                "flex items-center gap-4 rounded-lg border-2 border-(--color-screen-line) bg-(--color-screen-surface) px-[clamp(0.9rem,min(1.5vw,2.4vh),1.4rem)] py-[clamp(0.5rem,1.1vh,1rem)] text-[clamp(1.1rem,min(2vw,3.2vh),1.85rem)] font-bold",
                // The right order slides in one by one, numbered in mint.
                isOrderRevealed &&
                  "border-mint-400 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-left-4 motion-safe:fill-mode-both motion-safe:duration-500",
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "grid size-[clamp(2.2rem,min(3.4vw,5.44vh),3rem)] shrink-0 place-items-center rounded-[22%] font-display text-[clamp(1.1rem,min(1.6vw,2.56vh),1.4rem)] font-extrabold",
                  isOrderRevealed ? "bg-mint-400 text-indigo-700" : "bg-indigo-700 text-white",
                )}
              >
                {isOrderRevealed ? index + 1 : LETTERS[index]}
              </span>
              <span className="sr-only">{isOrderRevealed ? `${index + 1}.` : `${LETTERS[index]}.`} </span>
              {tile}
            </li>
          ))}
        </ol>
      )}
      {question.type === "checkbox" && (
        <Hint>Pick every answer that’s right</Hint>
      )}
      {question.items && <Hint>{isOrderRevealed ? "The right order" : "Put these in the right order"}</Hint>}
      {question.type === "range" && !isRevealed && (
        <>
          <AnswerField placeholder="Type a number on your phone" unit={question.unit} isNumber />
          {question.acceptsRange && <Hint>Close counts!</Hint>}
        </>
      )}
      {question.musicAsk && (
        <div className="flex items-center gap-4">
          <span aria-hidden className="grid size-[clamp(3rem,min(5vw,8vh),4.5rem)] shrink-0 place-items-center rounded-full bg-pink-500 text-indigo-700">
            <MusicIcon className="size-1/2 animate-pulse" />
          </span>
          <Hint>
            Listen… then type {question.musicAsk === "both" ? "the song and the artist" : question.musicAsk === "song" ? "the song" : "the artist"} on your phone
            {question.musicAsk === "both" ? " (1 point each)" : ""}
          </Hint>
        </div>
      )}
      {question.type === "typeanswer" && !isRevealed && <AnswerField placeholder="Type your answer on your phone" />}
      {question.imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element -- a host upload from Supabase Storage, already resized
        <img
          src={question.imageUrl}
          alt=""
          className="max-h-[25vh] max-w-full justify-self-start rounded-lg object-contain"
        />
      )}
      {question.body && (
        <SlideText
          text={question.body}
          className="max-w-[60ch] text-[clamp(1.1rem,min(2vw,3.2vh),1.8rem)]"
        />
      )}
      {question.hasCheckin && <Hint>Answer the check-in on your phone</Hint>}
      {/* Time's up stops the answers; the answer itself waits for the host. */}
      {stage === "open" && view.secondsLeft === 0 && question.type !== "info" && <Hint>Time’s up! The answer is coming…</Hint>}
      {stage === "revealing" && <AnswerDrumroll />}
      {question.answer && isRevealed && (
        <div
          role="status"
          className="flex flex-wrap items-baseline gap-x-4 gap-y-1 justify-self-start rounded-lg bg-mint-400 px-[clamp(1rem,min(2vw,3.2vh),1.8rem)] py-[clamp(0.7rem,1.5vh,1.2rem)] text-indigo-700 shadow-[0_0_0_4px_var(--color-screen-bg),0_0_0_7px_var(--mint-400)] motion-safe:animate-in motion-safe:zoom-in-90 motion-safe:fade-in-0 motion-safe:duration-500"
        >
          <span className="font-display text-[clamp(1rem,min(1.6vw,2.56vh),1.4rem)] font-bold">Answer</span>
          <span className="font-display text-[clamp(1.6rem,min(3.4vw,5.44vh),3.2rem)] leading-tight font-extrabold">{question.answer}</span>
        </div>
      )}
      <FastestTeams teams={view.fastest ?? []} />
    </div>
  );
}
