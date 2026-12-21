const STEPS = [
  {
    title: "Plan",
    body: "Build the night from questions you've asked before, with AI help for the gaps. Repeats for your regulars are flagged.",
  },
  {
    title: "Play",
    body: "You read each question and set the pace. The venue screen shows it, and teams answer on their phones.",
  },
  {
    title: "Score",
    body: "Typed answers are marked as they come in. Teams can flag a mark, and you settle it at the break.",
  },
];

/** How a night works: plan, play, score. */
export function HostSteps() {
  return (
      <section
        aria-labelledby="steps-title"
        className="mx-auto w-full max-w-[90rem] px-5 py-20 min-[860px]:px-10 min-[860px]:py-28"
      >
        <h2
          id="steps-title"
          className="max-w-[20ch] font-display text-[clamp(2rem,4vw,3.25rem)] leading-[1.05] font-extrabold tracking-[-0.02em] text-balance"
        >
          How a night works
        </h2>
        <ol className="mt-10 grid gap-10 min-[860px]:grid-cols-3 min-[860px]:gap-12">
          {STEPS.map((step, index) => (
            <li
              key={step.title}
              className="grid content-start gap-3 border-t-(length:--outline-width) border-ink-900 pt-5"
            >
              <p className="font-display text-[1.6rem] font-extrabold text-indigo-700">
                <span aria-hidden className="me-3 text-magenta-700">
                  {index + 1}
                </span>
                {step.title}
              </p>
              <p className="max-w-[40ch] text-[1.05rem] leading-relaxed text-ink-700">
                {step.body}
              </p>
            </li>
          ))}
        </ol>
      </section>
  );
}
