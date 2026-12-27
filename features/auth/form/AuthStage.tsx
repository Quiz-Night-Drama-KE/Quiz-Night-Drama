import { type DoodleName, QuizDoodle } from "@/components/brand/QuizDoodle";

const PLACED: { doodle: DoodleName; left: string; top: string; size: string; tilt: number; colour: string }[] = [
  { doodle: "question", left: "8%", top: "9%", size: "3.4rem", tilt: -12, colour: "text-indigo-100" },
  { doodle: "diamond", left: "44%", top: "5%", size: "2.1rem", tilt: 0, colour: "text-indigo-100" },
  { doodle: "star", left: "78%", top: "7%", size: "2.9rem", tilt: 10, colour: "text-butter-200" },
  { doodle: "trophy", left: "80%", top: "44%", size: "3.2rem", tilt: 8, colour: "text-mint-200" },
  { doodle: "bulb", left: "5%", top: "57%", size: "3.1rem", tilt: -8, colour: "text-butter-200" },
  { doodle: "mic", left: "84%", top: "74%", size: "2.5rem", tilt: 12, colour: "text-indigo-100" },
  { doodle: "piece", left: "13%", top: "84%", size: "2.7rem", tilt: 14, colour: "text-mint-200" },
  { doodle: "bubble", left: "60%", top: "82%", size: "3.3rem", tilt: -6, colour: "text-pink-200" },
];

/**
 * The night-stage backdrop of the sign-in panel: a soft spotlight, pastel doodles glowing like neon signs, and a scalloped edge that spills onto the form side. Decorative only.
 */
export function AuthStage() {
  return (
    <>
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden bg-[radial-gradient(60%_45%_at_50%_45%,rgb(224_224_243/0.16),transparent_70%)]">
        {PLACED.map(({ doodle, left, top, size, tilt, colour }) => (
          <QuizDoodle key={doodle} name={doodle} strokeWidth={2} className={`absolute drop-shadow-[0_0_6px_currentColor] ${colour}`} style={{ left, top, width: size, rotate: `${tilt}deg` }} />
        ))}
      </div>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-y-0 left-full w-6 bg-ink-900 [mask:radial-gradient(circle_at_left,#000_23px,transparent_24px)_0_0/24px_48px_repeat-y]"
      />
    </>
  );
}
