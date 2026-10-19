"use client";

import { useCallback, useEffect, useState } from "react";
import { Wordmark } from "@/components/brand/Wordmark";
import {
  MoonIcon,
  SunIcon,
  TrophyTileIcon,
  UsersIcon,
} from "@/components/icons";
import { SlideText } from "@/components/ui/slide-text";
import { Toggle } from "@/components/ui/toggle";
import { cn } from "@/lib/utils";
import { useGameEvents } from "./useGameEvents";
import type { VenueView } from "./venue";

const formatPin = (pin: string) => `${pin.slice(0, 3)} ${pin.slice(3)}`;
const LIGHTS_DOWN_KEY = "tn-lights-down";
const LETTERS = "ABCD";

/** What everyone in the venue sees on the TV: readable across a room, one thing at a time. */
export function VenueScreen() {
  const [view, setView] = useState<VenueView | null | undefined>(undefined);
  const [isLightsDown, setIsLightsDown] = useState(false);

  const load = useCallback(async () => {
    const response = await fetch("/api/live/screen", { cache: "no-store" });
    if (response.ok) setView((await response.json()) as VenueView | null);
  }, []);

  useEffect(() => {
    // The screen follows a game the host runs elsewhere, so it fetches on mount and on every change.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
    try {
      setIsLightsDown(localStorage.getItem(LIGHTS_DOWN_KEY) === "1");
    } catch {
      // Storage can be unavailable; the light theme is the default anyway.
    }
  }, [load]);
  useGameEvents(view?.gameId ?? null, load, 3000);

  const toggleLights = () => {
    const next = !isLightsDown;
    setIsLightsDown(next);
    try {
      localStorage.setItem(LIGHTS_DOWN_KEY, next ? "1" : "0");
    } catch {
      // Not remembered, but still switched for this session.
    }
  };

  const showLateJoin =
    view && (view.phase === "question" || view.phase === "marking");

  return (
    <div
      data-theme={isLightsDown ? "lights-down" : "light"}
      className="flex min-h-dvh flex-col bg-(--color-screen-bg) text-(--color-screen-fg) transition-colors duration-(--duration-slow)"
    >
      <header className="flex items-center gap-4 border-b border-(--color-screen-line) px-[clamp(1rem,3vw,2.5rem)] py-3">
        <Wordmark />
        {view && (
          <p className="hidden min-w-0 flex-1 truncate text-center font-display text-[clamp(1rem,1.4vw,1.25rem)] font-semibold text-(--color-screen-muted) min-[700px]:block">
            {view.title}
            {view.venue && ` · ${view.venue}`}
          </p>
        )}
        <Toggle
          pressed={isLightsDown}
          onPressedChange={toggleLights}
          size="sm"
          aria-label={isLightsDown ? "Lights up" : "Lights down"}
          className="ml-auto text-(--color-screen-muted) hover:bg-(--color-screen-surface) hover:text-(--color-screen-fg) data-pressed:bg-transparent data-pressed:text-(--color-screen-muted)"
        >
          {isLightsDown ? (
            <SunIcon aria-hidden className="size-4" />
          ) : (
            <MoonIcon aria-hidden className="size-4" />
          )}
          <span className="max-[520px]:sr-only">
            {isLightsDown ? "Lights up" : "Lights down"}
          </span>
        </Toggle>
      </header>

      <main
        className="mx-auto grid w-full max-w-375 flex-1 content-center px-[clamp(1rem,4vw,4rem)] py-[clamp(1.5rem,4vh,3rem)]"
        aria-live="polite"
      >
        <ScreenContent view={view} />
      </main>

      {showLateJoin && (
        <footer className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 border-t border-(--color-screen-line) px-4 py-3 text-[clamp(0.95rem,1.4vw,1.25rem)] text-(--color-screen-muted)">
          Joining late? Go to{" "}
          <b className="text-(--color-screen-fg)">{view.joinAddress}</b> and
          enter{" "}
          <b className="rounded-pill bg-pink-500 px-3 py-0.5 font-display tracking-[0.06em] text-indigo-700 tabular-nums">
            {formatPin(view.pin)}
          </b>
        </footer>
      )}
    </div>
  );
}

const big = "font-display font-extrabold leading-[1.08] tracking-[-0.02em]";
const eyebrow =
  "font-display text-[clamp(1rem,1.6vw,1.4rem)] font-semibold text-(--color-screen-muted)";

/** The PIN as two groups of chunky digit tiles, readable across a room. */
function PinTiles({ pin }: { pin: string }) {
  const groups = [pin.slice(0, 3), pin.slice(3)];
  return (
    <p
      aria-label={`Game PIN ${formatPin(pin)}`}
      className="flex flex-wrap gap-[clamp(0.75rem,2vw,1.5rem)]"
    >
      {groups.map((group, groupIndex) => (
        <span
          key={groupIndex}
          aria-hidden
          className="flex gap-[clamp(0.3rem,0.8vw,0.6rem)]"
        >
          {[...group].map((digit, index) => (
            <span
              key={index}
              className="grid h-[clamp(3.6rem,8vw,6.5rem)] w-[clamp(2.7rem,6vw,5rem)] place-items-center rounded-md border-(length:--outline-width) border-(--color-outline) bg-(--color-screen-bg) font-display text-[clamp(2.2rem,5.5vw,4.5rem)] leading-none font-extrabold text-(--color-screen-fg) tabular-nums shadow-[0_var(--lift)_0_var(--pink-500)]"
            >
              {digit}
            </span>
          ))}
        </span>
      ))}
    </p>
  );
}

function Lobby({ view }: { view: VenueView }) {
  const steps = [
    <>
      Scan the code, or go to{" "}
      <b className="text-(--color-screen-fg)">{view.joinAddress}</b>
    </>,
    <>Enter the game PIN</>,
    <>Pick a team name. One phone per team</>,
  ];
  return (
    <div className="grid items-center gap-[clamp(1.5rem,4vw,4rem)] min-[860px]:grid-cols-[auto_1fr]">
      {view.qrSvg && (
        <figure className="grid justify-items-center gap-3 justify-self-center">
          {/* Generated on our server by the qrcode library from the join URL: only path data, never user text. */}
          <div
            role="img"
            aria-label="QR code to join this game"
            className="w-[clamp(180px,26vw,340px)] rounded-lg border-(length:--outline-width) border-(--color-outline) bg-white p-[clamp(0.6rem,1.2vw,1rem)] shadow-[0_var(--lift)_0_var(--pink-500)] [&_svg]:block [&_svg]:h-auto [&_svg]:w-full"
            dangerouslySetInnerHTML={{ __html: view.qrSvg }}
          />
          <figcaption className="font-display text-lg font-semibold text-(--color-screen-muted)">
            Scan to join
          </figcaption>
        </figure>
      )}
      <div className="grid gap-[clamp(1rem,2.5vh,1.75rem)] max-[859px]:justify-items-center max-[859px]:text-center">
        <h1 className={cn(big, "text-[clamp(2rem,4.5vw,4rem)]")}>
          Grab a phone and join the quiz
        </h1>
        <ol className="grid gap-2.5 text-[clamp(1rem,1.6vw,1.4rem)] text-(--color-screen-muted) max-[859px]:justify-items-start max-[859px]:text-left">
          {steps.map((step, index) => (
            <li key={index} className="flex items-center gap-3">
              <span
                aria-hidden
                className="grid size-[clamp(1.75rem,2.4vw,2.25rem)] shrink-0 place-items-center rounded-full bg-pink-500 font-display text-[clamp(0.9rem,1.2vw,1.1rem)] font-extrabold text-indigo-700"
              >
                {index + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
        <PinTiles pin={view.pin} />
        <div className="grid gap-2 rounded-lg bg-(--color-screen-surface) px-4 py-3 max-[859px]:w-full">
          <p className="flex items-center gap-2 font-bold max-[859px]:justify-center">
            <UsersIcon aria-hidden className="size-5" />
            {view.teams.length
              ? `${view.teams.length} team${view.teams.length === 1 ? "" : "s"} in`
              : "Waiting for teams"}
            {!view.teams.length && (
              <span
                aria-hidden
                className="size-2 animate-pulse rounded-full bg-pink-500"
              />
            )}
          </p>
          {view.teams.length > 0 && (
            <ul className="flex flex-wrap gap-1.5 max-[859px]:justify-center">
              {view.teams.map((team) => (
                <li
                  key={team}
                  className="rounded-pill bg-(--color-screen-bg) px-3 py-1 text-[clamp(0.9rem,1.2vw,1.1rem)] font-bold animate-in fade-in-0 zoom-in-95"
                >
                  {team}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

const roundLabel = (round: VenueView["round"]) =>
  round ? `Round ${round.number + 1} · ${round.topic}` : "";

function QuestionScreen({
  view,
  question,
}: {
  view: VenueView;
  question: NonNullable<VenueView["question"]>;
}) {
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
        <Hint>
          Answer with a number{question.unit ? ` (${question.unit})` : ""}.
          Close counts!
        </Hint>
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
        <SlideText text={question.body} className="max-w-[60ch] text-[clamp(1.1rem,2vw,1.8rem)]" />
      )}
      {question.hasCheckin && <Hint>Answer the check-in on your phone</Hint>}
    </div>
  );
}

function Hint({ children }: { children: React.ReactNode }) {
  return (
    <p className="w-fit rounded-pill bg-(--color-screen-surface) px-4 py-1.5 text-[clamp(1rem,1.6vw,1.4rem)] font-bold text-(--color-screen-muted)">
      {children}
    </p>
  );
}

function Standings({ view, isFinal }: { view: VenueView; isFinal: boolean }) {
  const standings = view.standings ?? [];
  return (
    <div className="mx-auto grid w-full max-w-250 gap-[clamp(1rem,3vh,1.75rem)]">
      <div className="grid justify-items-center gap-2 text-center">
        {isFinal && (
          <TrophyTileIcon
            aria-hidden
            className="size-[clamp(3rem,6vw,5rem)] text-pink-500"
          />
        )}
        <p className={eyebrow}>
          {isFinal ? "Final standings" : `${roundLabel(view.round)} marked`}
        </p>
        <h1 className={cn(big, "text-[clamp(1.8rem,3.6vw,3.4rem)]")}>
          {isFinal
            ? standings[0]
              ? `${standings[0].name} win${standings.filter((entry) => entry.rank === 1).length > 1 ? " it together" : "s"}!`
              : "And the winners are…"
            : "Check your marks on your phone"}
        </h1>
        {!isFinal && (
          <p className="text-[clamp(1rem,1.5vw,1.3rem)] text-(--color-screen-muted)">
            Something wrong? Flag it there. Standings may change once flags are
            settled.
          </p>
        )}
      </div>
      <ol className="grid gap-2">
        {standings.map((entry) => {
          const isTop = entry.rank <= 3;
          return (
            <li
              key={entry.teamId}
              className={cn(
                "flex items-center gap-4 rounded-lg px-[clamp(0.9rem,1.5vw,1.4rem)] py-[clamp(0.5rem,1.2vh,0.9rem)] text-[clamp(1.2rem,2.2vw,2rem)] tabular-nums",
                entry.rank === 1
                  ? "bg-pink-500 text-indigo-700"
                  : "bg-(--color-screen-surface)",
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "grid size-[clamp(2.2rem,3.4vw,3rem)] shrink-0 place-items-center rounded-full font-display text-[clamp(1rem,1.6vw,1.4rem)] font-extrabold",
                  entry.rank === 1
                    ? "bg-white text-indigo-700"
                    : isTop
                      ? "bg-indigo-700 text-white"
                      : "border-2 border-(--color-screen-line)",
                )}
              >
                {entry.rank}
              </span>
              <span className="sr-only">{entry.rank}. </span>
              <span
                className={cn("min-w-0 flex-1 truncate", isTop && "font-bold")}
              >
                {entry.name}
              </span>
              <b className="font-display font-extrabold">{entry.score}</b>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function Centered({
  title,
  children,
}: {
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="grid justify-items-center gap-3 text-center">
      <h1 className={cn(big, "max-w-[24ch] text-[clamp(2rem,4.5vw,3.8rem)]")}>
        {title}
      </h1>
      {children && (
        <p className="max-w-[50ch] text-[clamp(1rem,1.6vw,1.4rem)] text-(--color-screen-muted)">
          {children}
        </p>
      )}
    </div>
  );
}

function ScreenContent({ view }: { view: VenueView | null | undefined }) {
  if (view === undefined)
    return <p className="text-center text-(--color-screen-muted)">Loading…</p>;
  if (view === null)
    return (
      <Centered title="No game is running">
        Start a night from Go live, and this screen shows the PIN for teams to
        join.
      </Centered>
    );
  if (view.phase === "lobby") return <Lobby view={view} />;
  if (view.phase === "question" && view.question)
    return <QuestionScreen view={view} question={view.question} />;
  if ((view.phase === "marking" || view.phase === "final") && view.standings)
    return <Standings view={view} isFinal={view.phase === "final"} />;
  if (view.phase === "final") {
    return (
      <Centered title="Winners coming up…">
        The host is settling {view.openDisputes} flagged mark
        {view.openDisputes === 1 ? "" : "s"}.
      </Centered>
    );
  }
  return <Centered title={roundLabel(view.round)} />;
}
