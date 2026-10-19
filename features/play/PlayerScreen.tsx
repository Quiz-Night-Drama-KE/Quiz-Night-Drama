"use client";

import { ArrowDownIcon, ArrowUpIcon, CheckIcon, FlagIcon, LoaderCircleIcon, SquareCheckIcon, SquareIcon, Volume2Icon, VolumeXIcon, XIcon } from "@/components/icons";
import Link from "next/link";
import { useCallback, useEffect, useState, useTransition } from "react";
import { Chip } from "@/components/ui/badge";
import { SlideText } from "@/components/ui/slide-text";
import { Toggle } from "@/components/ui/toggle";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FormMessage } from "@/features/auth/FormMessage";
import { useGameEvents } from "@/features/live/useGameEvents";
import type { CurrentQuestion, MarkedQuestion, PlayerView } from "@/lib/live/playerView";
import { cn } from "@/lib/utils";
import { flagMark, leaveGame, submitAnswer } from "./actions";
import { useNewQuestionCue } from "./useNewQuestionCue";

type Status = { state: "saving" } | { state: "saved" } | { state: "error"; message: string };

function SaveStatus({ status }: { status?: Status }) {
  if (!status) return null;
  if (status.state === "saving")
    return (
      <span role="status" className="flex items-center gap-1.5 text-sm text-ink-600">
        <LoaderCircleIcon aria-hidden className="size-4 animate-spin" /> Saving…
      </span>
    );
  if (status.state === "saved")
    return (
      <span role="status" className="flex items-center gap-1.5 text-sm font-bold text-success">
        <CheckIcon aria-hidden className="size-4" /> Saved
      </span>
    );
  return <FormMessage>{status.message}</FormMessage>;
}

type ControlProps = { question: CurrentQuestion; onSave: (value: string | string[]) => void };

const LETTERS = "ABCD";

function AnswerControl({ question, onSave }: ControlProps) {
  const saved = question.myAnswer;
  const [text, setText] = useState(typeof saved === "string" ? saved : "");
  const [order, setOrder] = useState<string[]>(Array.isArray(saved) && question.type === "reorder" ? saved : (question.items ?? []));
  const options = question.options ?? [];

  if (question.type === "button") {
    return (
      <div className="grid gap-2">
        {options.map((option, index) => (
          <Toggle key={option} variant="option" pressed={saved === option} onPressedChange={() => onSave(option)}>
            {LETTERS[index]}. {option}
          </Toggle>
        ))}
      </div>
    );
  }
  if (question.type === "checkbox") {
    const chosen = Array.isArray(saved) ? saved : [];
    return (
      <div className="grid gap-2">
        <p className="text-sm text-ink-600">Pick every answer that’s right.</p>
        {options.map((option, index) => {
          const isChosen = chosen.includes(option);
          return (
            <Toggle
              key={option}
              variant="option"
              pressed={isChosen}
              onPressedChange={() => onSave(isChosen ? chosen.filter((item) => item !== option) : [...chosen, option])}
              className="data-pressed:bg-type-checkbox-bg data-pressed:text-type-checkbox-fg"
            >
              {isChosen ? <SquareCheckIcon aria-hidden /> : <SquareIcon aria-hidden />}
              {LETTERS[index]}. {option}
            </Toggle>
          );
        })}
      </div>
    );
  }
  if (question.type === "reorder") {
    const move = (from: number, to: number) => {
      const next = [...order];
      [next[from], next[to]] = [next[to], next[from]];
      setOrder(next);
    };
    return (
      <div className="grid gap-2">
        <ol className="grid gap-1.5">
          {order.map((item, index) => (
            <li key={item} className="flex items-center gap-2 rounded-md bg-type-reorder-bg px-2.5 py-1.5 font-bold text-type-reorder-fg">
              <span aria-hidden>{index + 1}</span>
              <span className="flex-1 text-ink-900">{item}</span>
              <Button variant="ghost" size="icon-sm" aria-label={`Move ${item} up`} disabled={index === 0} onClick={() => move(index, index - 1)}>
                <ArrowUpIcon aria-hidden />
              </Button>
              <Button variant="ghost" size="icon-sm" aria-label={`Move ${item} down`} disabled={index === order.length - 1} onClick={() => move(index, index + 1)}>
                <ArrowDownIcon aria-hidden />
              </Button>
            </li>
          ))}
        </ol>
        <Button size="sm" className="justify-self-start" onClick={() => onSave(order)}>
          {Array.isArray(saved) ? "Save this order again" : "Use this order"}
        </Button>
      </div>
    );
  }
  if (question.type === "range" || question.type === "typeanswer") {
    return (
      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          onSave(text);
        }}
      >
        <Input
          aria-label={`Answer to question ${question.number}`}
          inputMode={question.type === "range" ? "decimal" : undefined}
          placeholder={question.type === "range" ? `Your number${question.unit ? ` (${question.unit})` : ""}` : "Your answer"}
          value={text}
          maxLength={100}
          onChange={(event) => setText(event.target.value)}
        />
        <Button type="submit">Save</Button>
      </form>
    );
  }
  // Info slide: optional image and text, and a check-in poll when the host added one.
  return (
    <div className="grid gap-2.5">
      {question.imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element -- a host upload from Supabase Storage, already resized
        <img src={question.imageUrl} alt="" className="max-h-60 w-full rounded-md bg-ink-50 object-contain" />
      )}
      {question.body && <SlideText text={question.body} className="text-[0.95rem]" />}
      {question.checkinOptions && (
        <div className="grid gap-2">
          {question.checkinOptions.map((option) => (
            <Toggle key={option} variant="option" pressed={saved === option} onPressedChange={() => onSave(option)} className="data-pressed:bg-type-info-bg data-pressed:text-type-info-fg">
              {option}
            </Toggle>
          ))}
          {saved && <p className="text-sm text-ink-600">Thanks!</p>}
        </div>
      )}
    </div>
  );
}

function MarkedItem({ item, onFlag }: { item: MarkedQuestion; onFlag: (note: string) => Promise<string | undefined> }) {
  const [isFlagging, setIsFlagging] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();
  return (
    <li className={cn("grid gap-1.5 rounded-md border bg-white px-3.5 py-3", item.isCorrect ? "border-mint-400 bg-mint-50" : "border-red-200")}>
      <p className="font-bold">
        {item.number}. {item.text}
      </p>
      <div className="flex items-center justify-between gap-2 text-[0.92rem]">
        <span>{item.myAnswer}</span>
        <Chip variant={item.isCorrect ? "success" : "destructive"}>
          {item.isCorrect ? <CheckIcon aria-hidden /> : <XIcon aria-hidden />}
          {item.isCorrect ? "Right" : "Wrong"}
        </Chip>
      </div>
      {!item.isCorrect && <p className="text-sm text-ink-600">Answer: {item.correctAnswer}</p>}
      {item.dispute ? (
        <p className="text-sm">
          <Chip variant={item.dispute.status === "awarded" ? "success" : item.dispute.status === "open" ? "warning" : "default"}>
            {item.dispute.status === "open" ? "Flag sent" : item.dispute.status === "awarded" ? "Point awarded" : "Mark kept"}
          </Chip>
          {item.dispute.reply && <span className="ml-2">Host: {item.dispute.reply}</span>}
        </p>
      ) : (
        !item.isCorrect &&
        (isFlagging ? (
          <form
            className="grid gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              startTransition(async () => {
                const failure = await onFlag(note);
                if (failure) setError(failure);
                else setIsFlagging(false);
              });
            }}
          >
            <Input aria-label="What’s wrong with the mark?" placeholder="What’s wrong with the mark?" maxLength={300} value={note} onChange={(event) => setNote(event.target.value)} />
            <FormMessage>{error}</FormMessage>
            <div className="flex gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setIsFlagging(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={isPending}>
                Send flag
              </Button>
            </div>
          </form>
        ) : (
          <Button variant="ghost" size="sm" className="justify-self-start" onClick={() => setIsFlagging(true)}>
            <FlagIcon aria-hidden />
            Flag this mark
          </Button>
        ))
      )}
    </li>
  );
}

/** A team captain's phone: answer the open round, look back at marked rounds, flag wrong marks. */
export function PlayerScreen() {
  const [view, setView] = useState<PlayerView | null | undefined>(undefined);
  const [statuses, setStatuses] = useState<Record<string, Status>>({});

  const load = useCallback(async () => {
    const response = await fetch("/api/play/state", { cache: "no-store" });
    if (response.ok) setView((await response.json()) as PlayerView | null);
  }, []);

  useEffect(() => {
    // Fetching on mount is the point here: the phone follows a game happening elsewhere.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);
  const notify = useGameEvents(view?.gameId ?? null, load);
  const { newestId, isSoundOn, toggleSound } = useNewQuestionCue(view ? view.current.map((question) => question.id) : null);
  useEffect(() => {
    if (newestId) document.getElementById(`question-${newestId}`)?.scrollIntoView?.({ behavior: "smooth", block: "center" });
  }, [newestId]);

  if (view === undefined) {
    return (
      <p role="status" className="flex items-center gap-2 text-ink-600">
        <LoaderCircleIcon aria-hidden className="size-4 animate-spin" /> Finding your game…
      </p>
    );
  }
  if (view === null) {
    return (
      <div className="grid gap-3">
        <h1 className="font-display text-[1.6rem] font-extrabold">This game has ended</h1>
        <p className="text-ink-600">The game you joined has finished, or this phone hasn’t joined one yet.</p>
        <Link href="/join" className={buttonVariants({ size: "lg" })}>
          Join a game
        </Link>
      </div>
    );
  }

  const save = async (question: CurrentQuestion, value: string | string[]) => {
    setStatuses((current) => ({ ...current, [question.id]: { state: "saving" } }));
    const result = await submitAnswer(question.id, value);
    setStatuses((current) => ({ ...current, [question.id]: result.error ? { state: "error", message: result.error } : { state: "saved" } }));
    if (!result.error) {
      notify();
      await load();
    }
  };

  const header = (
    <div className="flex items-center justify-between gap-3">
      <div>
        <h1 className="font-display text-[1.5rem] leading-tight font-extrabold">{view.team.name}</h1>
        <p className="text-sm text-ink-600">{view.title}</p>
      </div>
      <div className="flex items-center gap-1">
        <Toggle pressed={isSoundOn} onPressedChange={toggleSound} size="sm" aria-label={isSoundOn ? "Turn the new-question sound off" : "Turn the new-question sound on"} className="size-9 justify-center px-0 data-pressed:bg-indigo-100 data-pressed:text-indigo-700">
          {isSoundOn ? <Volume2Icon aria-hidden /> : <VolumeXIcon aria-hidden />}
        </Toggle>
        <Chip variant="info" className="text-base">
          {view.score} pts
        </Chip>
      </div>
    </div>
  );

  const thisRound =
    view.phase === "lobby" ? (
      <p>You’re in. Keep this page open: the host will start soon, and questions will appear here and on the screen.</p>
    ) : view.phase === "question" ? (
      <div className="grid gap-3">
        <p className="text-sm text-ink-600">
          Round {(view.round?.number ?? 0) + 1}: {view.round?.topic}. You can change answers until the host ends the round.
        </p>
        {view.current.map((question) => (
          <section
            key={question.id}
            id={`question-${question.id}`}
            aria-label={question.number ? `Question ${question.number}` : question.text}
            className={cn("grid gap-2.5 rounded-md border border-ink-200 bg-white px-3.5 py-3", question.id === newestId && "border-indigo-700 shadow-[inset_0_0_0_1px_var(--indigo-700)]")}
          >
            {question.id === newestId && (
              <Chip variant="button" className="animate-in fade-in-0 zoom-in-95">
                New question
              </Chip>
            )}
            <p className="font-bold">
              {question.number ? `${question.number}. ` : ""}
              {question.text}
            </p>
            <AnswerControl question={question} onSave={(value) => void save(question, value)} />
            <SaveStatus status={statuses[question.id]} />
          </section>
        ))}
      </div>
    ) : view.phase === "marking" ? (
      <p>Round marked. Check your marks under Past rounds, and flag any you think are wrong.</p>
    ) : (
      <p>That’s the last round. Watch the screen for the winners.</p>
    );

  return (
    <div className="grid gap-4">
      {header}
      <Tabs defaultValue="now">
        <TabsList className="w-full">
          <TabsTrigger value="now">This round</TabsTrigger>
          <TabsTrigger value="past">Past rounds ({view.marked.length})</TabsTrigger>
        </TabsList>
        <TabsContent value="now" className="pt-2">
          {thisRound}
        </TabsContent>
        <TabsContent value="past" className="grid gap-4 pt-2">
          {view.marked.length ? (
            view.marked.map((round) => (
              <section key={round.number} className="grid gap-2">
                <h2 className="flex items-center justify-between font-bold">
                  <span>
                    Round {round.number + 1}: {round.topic}
                  </span>
                  <span>
                    {round.score} / {round.total}
                  </span>
                </h2>
                <ol className="grid gap-2">
                  {round.questions.map((item) => (
                    <MarkedItem
                      key={item.id}
                      item={item}
                      onFlag={async (note) => {
                        const result = await flagMark(item.id, note);
                        if (!result.error) {
                          notify();
                          await load();
                        }
                        return result.error;
                      }}
                    />
                  ))}
                </ol>
              </section>
            ))
          ) : (
            <p className="text-ink-600">Marked rounds appear here.</p>
          )}
        </TabsContent>
      </Tabs>
      <form action={leaveGame}>
        <Button type="submit" variant="link" size="sm">
          Leave game
        </Button>
      </form>
    </div>
  );
}
