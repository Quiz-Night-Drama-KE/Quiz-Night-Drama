import { cn } from "@/lib/utils";
import { BrowserFrame, PhoneFrame, TvFrame } from "../DeviceFrame";
import { SCREENSHOTS, type Screenshot } from "../screenshots";

type Feature = {
  title: string;
  body: string;
  shot: Screenshot;
  frame: "phone" | "tv" | "browser";
};

const FEATURES: Feature[] = [
  {
    title: "The venue screen runs itself",
    body: "Open it on the TV or projector. It follows your phone: each question, the countdown, and the scores between rounds.",
    shot: SCREENSHOTS.leaderboard,
    frame: "tv",
  },
  {
    title: "Every team's phone is their answer pad",
    body: "Teams scan the QR code or type the PIN, pick a name and an avatar, and answer from their table. No app to download, no accounts.",
    shot: SCREENSHOTS.joinPhone,
    frame: "phone",
  },
  {
    title: "A little drama on every answer",
    body: "The fastest teams appear on the screen as they lock in, and a drumroll builds before each answer is revealed.",
    shot: SCREENSHOTS.drumroll,
    frame: "tv",
  },
  {
    title: "Help writing questions, and you decide",
    body: "Ask for questions on a topic and AI drafts them. Nothing reaches your night until you've approved or edited it.",
    shot: SCREENSHOTS.aiQuestions,
    frame: "browser",
  },
  {
    title: "Bring your old quizzes with you",
    body: "Upload past quizzes from CSV or Excel files, Quiz.com exports included. You review each question once, and it joins your library for next time.",
    shot: SCREENSHOTS.importNights,
    frame: "browser",
  },
];

function FeatureShot({ feature }: Readonly<{ feature: Feature }>) {
  if (feature.frame === "phone") {
    return (
      <PhoneFrame
        shot={feature.shot}
        sizes="280px"
        className="mx-auto w-[min(58vw,240px)] -rotate-2"
      />
    );
  }
  if (feature.frame === "tv") {
    return (
      <TvFrame shot={feature.shot} sizes="(min-width: 900px) 50vw, 90vw" />
    );
  }
  return (
    <BrowserFrame shot={feature.shot} sizes="(min-width: 900px) 50vw, 90vw" />
  );
}

/** What you get: five features, each with a screenshot in the right device frame. */
export function HostFeatures() {
  return (
      <section
        aria-labelledby="features-title"
        className="bg-ink-50 py-20 min-[860px]:py-28"
      >
        <h2 id="features-title" className="sr-only">
          What you get
        </h2>
        <div className="mx-auto grid max-w-[90rem] gap-20 px-5 min-[860px]:gap-28 min-[860px]:px-10">
          {FEATURES.map((feature, index) => (
            <article
              key={feature.title}
              className="grid items-center gap-8 min-[900px]:grid-cols-2 min-[900px]:gap-16"
            >
              <div
                className={cn(
                  "grid gap-4",
                  index % 2 === 1 && "min-[900px]:order-2",
                )}
              >
                <h3 className="max-w-[18ch] font-display text-[clamp(1.75rem,3vw,2.5rem)] leading-[1.08] font-extrabold tracking-[-0.02em] text-balance">
                  {feature.title}
                </h3>
                <p className="max-w-[44ch] text-[1.1rem] leading-relaxed text-ink-700">
                  {feature.body}
                </p>
              </div>
              <div className={cn(feature.frame === "phone" && "py-4")}>
                <FeatureShot feature={feature} />
              </div>
            </article>
          ))}
        </div>
      </section>
  );
}
