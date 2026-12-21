import { PhoneFrame } from "./DeviceFrame";
import type { Screenshot } from "./screenshots";

/** Real phone screens from a test game (sample teams), 390×844 at 2x. */
const phoneShot = (src: string, alt: string): Screenshot => ({
  src,
  alt,
  width: 780,
  height: 1688,
});

const STEPS = [
  {
    title: "Enter the PIN",
    body: "It's on the venue screen. Or scan the QR code next to it.",
    shot: phoneShot(
      "/landing/how-to-play-pin.webp",
      "A phone on the join page: the game PIN filled in and a team name typed.",
    ),
  },
  {
    title: "Name your team",
    body: "Type your team name and you get your own avatar and colour. One phone per team is all you need.",
    shot: phoneShot(
      "/landing/how-to-play-team.webp",
      "A team's phone after joining: its avatar, its name and a note that it's waiting for the host.",
    ),
  },
  {
    title: "Answer on your phone",
    body: "The host reads each question. Type or tap your answer before time runs out.",
    shot: phoneShot(
      "/landing/how-to-play-answer.webp",
      "A team's phone during a question: the question, a countdown and the answer typed in.",
    ),
  },
];

/** The three steps of joining a game, each with a real phone screen. Slides up over the hero as you scroll. */
export function HowToPlay() {
  return (
      <section
        aria-labelledby="how-title"
        className="relative z-10 -mt-10 rounded-t-[2.5rem] bg-white shadow-[0_-12px_32px_rgb(28_26_43/0.08)] min-[860px]:-mt-14 min-[860px]:rounded-t-[3.5rem]"
      >
        <div className="mx-auto w-full max-w-[90rem] px-5 py-16 min-[860px]:px-10 min-[860px]:py-24">
          <h2
            id="how-title"
            className="font-display text-[clamp(1.9rem,4vw,3rem)] leading-[1.05] font-extrabold tracking-[-0.02em]"
          >
            How to play
          </h2>
          <ol className="mt-8 grid gap-6 min-[860px]:mt-12 min-[860px]:grid-cols-3 min-[860px]:gap-10">
            {STEPS.map((step, index) => (
              <li
                key={step.title}
                className="landing-reveal grid content-start justify-items-center gap-3 text-center"
              >
                <PhoneFrame
                  shot={step.shot}
                  sizes="(min-width: 860px) 15rem, 14rem"
                  className="mb-4 w-[min(14rem,70vw)] justify-self-center min-[860px]:w-60"
                />
                <p className="flex items-center justify-center gap-3 font-display text-[1.5rem] font-extrabold">
                  <span
                    aria-hidden
                    className="grid size-10 shrink-0 place-items-center rounded-full border-[2.5px] border-ink-900 bg-butter-400 text-[1.2rem]"
                  >
                    {index + 1}
                  </span>
                  {step.title}
                </p>
                <p className="max-w-[38ch] text-[1.05rem] leading-relaxed text-ink-700">
                  {step.body}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>
  );
}
