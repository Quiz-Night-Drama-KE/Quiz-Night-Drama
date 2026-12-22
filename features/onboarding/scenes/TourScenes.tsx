import { TeamAvatar } from "@/components/brand/TeamAvatar";
import { CheckIcon } from "@/components/icons";
import { cn } from "@/lib/utils";
import { MiniNightCard, Stage } from "./Stage";

/** Step 1: the Nights tab and a night's card with Go live. */
export function NightsScene() {
  return (
    <Stage tint="bg-indigo-50">
      <div className="grid w-full max-w-80 gap-2">
        <div className="flex gap-1 text-[0.65rem] font-bold">
          <span className="rounded-pill border-2 border-ink-900 bg-white px-2 py-0.5 ring-3 ring-pink-500/45">Nights</span>
          <span className="px-2 py-0.5 text-ink-600">Questions</span>
          <span className="px-2 py-0.5 text-ink-600">Team</span>
        </div>
        <MiniNightCard title="Friday Fun Quiz" venue="The Junction" date="Fri 9 Jan" canGoLive />
      </div>
    </Stage>
  );
}

const QUESTIONS = [
  { text: "Which planet has the most moons?", topic: "Science" },
  { text: "What is the capital of Rwanda?", topic: "Geography" },
  { text: "Who painted the Mona Lisa?", topic: "Art" },
];

/** Step 2: the question bank, with the never-repeats promise. */
export function QuestionsScene() {
  return (
    <Stage tint="bg-butter-50">
      <div className="grid w-full max-w-80 gap-1.5">
        {QUESTIONS.map((question) => (
          <div key={question.text} className="flex min-w-0 items-center gap-2 rounded-lg border-2 border-ink-900 bg-white px-2 py-1.5">
            <span className="min-w-0 flex-1 truncate text-[0.7rem] font-bold">{question.text}</span>
            <span className="shrink-0 rounded-pill bg-indigo-50 px-1.5 py-0.5 text-[0.6rem] font-bold text-indigo-700">{question.topic}</span>
          </div>
        ))}
        <p className="flex items-center gap-1 text-[0.65rem] font-bold">
          <CheckIcon className="size-3.5 shrink-0 text-success" /> Never repeats at the same venue
        </p>
      </div>
    </Stage>
  );
}

/** Step 3: the venue screen on the TV, teams joining on their phones. */
export function LiveScene() {
  return (
    <Stage tint="bg-pink-50">
      <div className="flex w-full max-w-80 items-end justify-center gap-[4%]">
        <div className="grid w-[56%] gap-0.5">
          <div className="grid aspect-video place-items-center rounded-lg border-[2.5px] border-ink-900 bg-indigo-800 text-center text-white">
            <div>
              <p className="text-[0.55rem] opacity-80">Join with game PIN</p>
              <p className="font-display text-base font-extrabold tracking-wider">482 913</p>
            </div>
          </div>
          <div className="mx-auto h-1.5 w-1/4 rounded-b bg-ink-900" />
        </div>
        <div className="flex w-[36%] items-end gap-[6%] pb-1.5">
          {[2, 7, 12].map((avatar, index) => (
            <div key={avatar} className="grid aspect-[9/16] flex-1 place-items-center rounded-md border-2 border-ink-900 bg-white">
              <TeamAvatar avatar={avatar} colour={index * 3} className="aspect-square size-auto w-[70%]" />
            </div>
          ))}
        </div>
      </div>
    </Stage>
  );
}

const CROWD = [
  { avatar: 3, colour: 0 },
  { avatar: 11, colour: 3 },
  { avatar: 0, colour: 2 },
  { avatar: 6, colour: 5 },
  { avatar: 14, colour: 6 },
];

/** Step 4: the teams cheering, and the setup checklist that comes next. */
export function ReadyScene() {
  return (
    <Stage tint="bg-mint-50">
      <div className="grid w-full max-w-72 justify-items-center gap-2">
        <div className="flex -space-x-2">
          {CROWD.map(({ avatar, colour }, index) => (
            <TeamAvatar key={avatar} avatar={avatar} colour={colour} className={cn("size-10 ring-[2.5px] ring-ink-900", index % 2 && "translate-y-1")} />
          ))}
        </div>
        <div className="grid w-full gap-0.5 rounded-lg border-2 border-ink-900 bg-white px-2.5 py-1.5 text-[0.65rem]">
          <p className="font-bold">Get set up: 4 quick steps</p>
          <p className="truncate text-ink-600">Venues, past quizzes, team, first night</p>
        </div>
      </div>
    </Stage>
  );
}
