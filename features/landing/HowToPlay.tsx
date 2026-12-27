import Image from "next/image";
import { DIAMOND_PANELS } from "@/components/brand/DiamondMark";
import { RevealWords } from "./story/RevealWords";

/** Real phone screens from a test game (sample teams), 390×844 at 2x. */
const STEPS = [
  {
    title: "Enter the PIN",
    body: "It's on the venue screen. Or scan the QR code next to it.",
    src: "/landing/how-to-play-pin.webp",
    alt: "A phone on the join page: the game PIN filled in and a team name typed.",
    // The stage colour for this step (pastels: indigo-100, pink-200, white), and the two diamond panels it lights.
    stage: "#e0e0f3",
    panels: [0, 1],
  },
  {
    title: "Name your team",
    body: "Type your team name and you get your own avatar and colour. One phone per team is all you need.",
    src: "/landing/how-to-play-team.webp",
    alt: "A team's phone after joining: its avatar, its name and a note that it's waiting for the host.",
    stage: "#ffd8fc",
    panels: [2, 3],
  },
  {
    title: "Answer on your phone",
    body: "The host reads each question. Type or tap your answer before time runs out.",
    src: "/landing/how-to-play-answer.webp",
    alt: "A team's phone during a question: the question, a countdown and the answer typed in.",
    stage: "#ffffff",
    panels: [4, 5],
  },
];

/**
 * How to play, told on one stage: the section pins while you scroll, the phone stays put and its screen moves
 * through the three steps, each step lights two panels of the diamond and gives the stage its own colour.
 * The markup is a plain list of the steps; LandingMotion turns it into the story (never with reduced motion).
 */
export function HowToPlay() {
  return (
    <section
      aria-labelledby="how-title"
      data-story
      data-stages={STEPS.map((step) => step.stage).join(",")}
      className="relative overflow-hidden text-ink-900"
      style={{ backgroundColor: STEPS[0].stage }}
    >
      <div data-story-pin className="mx-auto grid min-h-dvh w-full max-w-[80rem] content-center gap-8 px-5 py-16 min-[860px]:grid-cols-[1fr_1fr] min-[860px]:items-center min-[860px]:gap-16 min-[860px]:px-10">
        <div className="grid content-start gap-8">
          <h2 id="how-title" className="font-display text-[clamp(2.4rem,6vw,4.5rem)] leading-[0.95] font-extrabold tracking-[-0.035em]">
            <RevealWords text="How to play" />
          </h2>
          <ol data-story-steps className="grid gap-10">
            {STEPS.map((step, index) => (
              <li key={step.title} data-story-step className="grid content-start gap-3">
                <p className="flex items-center gap-4 font-display text-[clamp(1.6rem,3.4vw,2.4rem)] leading-tight font-extrabold">
                  <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-full border-2 border-ink-900 bg-white text-lg">
                    {index + 1}
                  </span>
                  {step.title}
                </p>
                <p className="max-w-[36ch] text-[1.1rem] leading-relaxed text-ink-700">{step.body}</p>
                {/* The list without the story shows each step's own screen. */}
                <Image src={step.src} alt={step.alt} width={780} height={1688} sizes="14rem" data-story-inline-shot className="mt-2 w-56 rounded-[1.6rem] border-[6px] border-ink-900" />
              </li>
            ))}
          </ol>
        </div>

        {/* The story's stage: one phone inside the diamond; hidden until LandingMotion runs the story. */}
        <div data-story-stage aria-hidden className="relative hidden place-items-center">
          <svg viewBox="-22 -22 144 144" className="absolute h-[min(78vh,40rem)] w-auto max-[859px]:h-[min(56vh,26rem)]">
            <g transform="rotate(-45 50 50)" fill="white" fillOpacity="0" stroke="var(--ink-900)" strokeOpacity="0.3" strokeWidth="1.2">
              {DIAMOND_PANELS.map((panel) => (
                <rect key={`${panel.x}-${panel.y}`} data-story-panel {...panel} />
              ))}
            </g>
          </svg>
          <div className="relative w-[min(15rem,42vw)] overflow-hidden rounded-[1.8rem] border-[6px] border-ink-900 bg-ink-900 shadow-[0_30px_80px_rgb(0_0_0/0.45)] max-[859px]:w-[min(11rem,40vw)]">
            {STEPS.map((step, index) => (
              <Image
                key={step.src}
                src={step.src}
                alt=""
                width={780}
                height={1688}
                sizes="15rem"
                data-story-shot
                className={index === 0 ? "relative block h-auto w-full" : "absolute inset-0 block h-auto w-full"}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
