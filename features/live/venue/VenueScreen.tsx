"use client";

import { useCallback, useEffect, useState } from "react";
import { Wordmark } from "@/components/brand/Wordmark";
// Lights down is switched off for now: bring MoonIcon and SunIcon back with it.
import { Volume2Icon, VolumeXIcon } from "@/components/icons";
import { Toggle } from "@/components/ui/inputs/toggle";
import { ScreenContent } from "./ScreenContent";
import { useGameEvents } from "../useGameEvents";
import { useVenueSound } from "../sound/useVenueSound";
import type { VenueView } from "../venueView/venue";
import { formatPin } from "@/lib/format/pin";
import ticketStyles from "./ticket.module.css";

// Lights down (the dark theme) is switched off for now. To bring it back, restore the commented code below.
// const LIGHTS_DOWN_KEY = "tn-lights-down";

/** What everyone in the venue sees on the TV: readable across a room, one thing at a time. */
export function VenueScreen() {
  const [view, setView] = useState<VenueView | null | undefined>(undefined);
  // const [isLightsDown, setIsLightsDown] = useState(false);
  const isLightsDown = false;

  const load = useCallback(async () => {
    const response = await fetch("/api/live/screen", { cache: "no-store" });
    if (response.ok) setView((await response.json()) as VenueView | null);
  }, []);

  useEffect(() => {
    // The screen follows a game the host runs elsewhere, so it fetches on mount and on every change.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
    // try {
    //   setIsLightsDown(localStorage.getItem(LIGHTS_DOWN_KEY) === "1");
    // } catch {
    //   // Storage can be unavailable; the light theme is the default anyway.
    // }
  }, [load]);
  const { isSoundOn, toggleSound } = useVenueSound(view);
  // Team activity reloads too: answers and the fastest teams show as they come in.
  // Polling is only the fallback: every 30s while realtime is connected, every 3s when it drops.
  useGameEvents(view?.gameId ?? null, load, { pollMs: 3000, connectedPollMs: 30_000, onActivity: true });
  // Time running out changes nothing in the database, so fetch again just after it does: that brings the answer.
  const secondsLeft = view?.secondsLeft ?? null;
  const hasAnswer = !!view?.question?.answer;
  useEffect(() => {
    if (secondsLeft === null || hasAnswer) return;
    const timer = setTimeout(() => void load(), secondsLeft * 1000 + 300);
    return () => clearTimeout(timer);
  }, [secondsLeft, hasAnswer, load]);

  // const toggleLights = () => {
  //   const next = !isLightsDown;
  //   setIsLightsDown(next);
  //   try {
  //     localStorage.setItem(LIGHTS_DOWN_KEY, next ? "1" : "0");
  //   } catch {
  //     // Not remembered, but still switched for this session.
  //   }
  // };

  const showLateJoin =
    view && (view.phase === "question" || view.phase === "marking");

  return (
    <div
      data-theme={isLightsDown ? "lights-down" : "light"}
      className={`${ticketStyles.stage} flex h-dvh flex-col overflow-hidden text-(--color-screen-fg)`}
    >
      {/* The header and footer sit on the ink around the ticket, so they take the dark screen's colours. */}
      <header data-theme="lights-down" className="flex items-center gap-4 px-[clamp(1rem,min(3vw,4.8vh),2.5rem)] py-3">
        <Wordmark tone="white" className="text-[clamp(1.5rem,min(2vw,3.2vh),2.25rem)] min-[860px]:text-[clamp(1.5rem,min(2vw,3.2vh),2.25rem)]" />
        {view && (
          <p className="hidden min-w-0 flex-1 truncate text-center font-display text-[clamp(1rem,min(1.4vw,2.24vh),1.25rem)] font-semibold text-(--color-screen-muted) min-[700px]:block">
            {view.title}
            {/* Titles often already name the venue ("Ballpoint, Fri 27 Nov"): don't say it twice. */}
            {view.venue && !view.title.includes(view.venue) && `, ${view.venue}`}
          </p>
        )}
        <Toggle
          pressed={isSoundOn}
          onPressedChange={() => void toggleSound()}
          size="sm"
          aria-label={isSoundOn ? "Sound off" : "Sound on"}
          className="ml-auto text-(--color-screen-muted) hover:bg-(--color-screen-surface) hover:text-(--color-screen-fg) data-pressed:bg-transparent data-pressed:text-(--color-screen-muted)"
        >
          {isSoundOn ? <Volume2Icon aria-hidden className="size-4" /> : <VolumeXIcon aria-hidden className="size-4" />}
          <span className="max-[520px]:sr-only">{isSoundOn ? "Sound off" : "Sound on"}</span>
        </Toggle>
        {/* Lights down is switched off for now.
        <Toggle
          pressed={isLightsDown}
          onPressedChange={toggleLights}
          size="sm"
          aria-label={isLightsDown ? "Lights up" : "Lights down"}
          className="text-(--color-screen-muted) hover:bg-(--color-screen-surface) hover:text-(--color-screen-fg) data-pressed:bg-transparent data-pressed:text-(--color-screen-muted)"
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
        */}
      </header>

      <div className="flex min-h-0 flex-1 px-[clamp(0.75rem,min(3vw,4.8vh),2.5rem)] pb-[clamp(0.75rem,min(3vw,4.8vh),2.5rem)]">
        <div className={`${ticketStyles.ticket} flex min-h-0 flex-1`}>
         
          <main
            className="mx-auto grid min-h-0 w-full max-w-375 flex-1 [align-content:safe_center] overflow-hidden px-[clamp(2rem,min(5vw,8vh),5rem)] py-[clamp(1.5rem,5vh,4rem)]"
            aria-live="polite"
          >
            <ScreenContent view={view} />
          </main>
        </div>
      </div>

      {showLateJoin && (
        <footer data-theme="lights-down" className="-mt-[clamp(0.25rem,min(1.5vw,2.4vh),1.5rem)] flex flex-wrap items-center justify-center gap-x-3 gap-y-1 px-4 py-3 text-[clamp(0.95rem,min(1.4vw,2.24vh),1.25rem)] text-(--color-screen-muted)">
          Joining late? Go to{" "}
          <b className="text-(--color-screen-fg)">{view.joinAddress}</b> and
          enter{" "}
          <b className="rounded-pill bg-pink-500 px-3 py-0.5 font-display tracking-[0.06em] text-ink-900 tabular-nums">
            {formatPin(view.pin)}
          </b>
        </footer>
      )}
    </div>
  );
}
