"use client";

import { CheckIcon, CopyIcon, ExternalLinkIcon, MonitorIcon, RefreshCwIcon, Trash2Icon, XIcon } from "@/components/icons";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Chip } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Notice } from "@/components/ui/notice";
import { Toggle } from "@/components/ui/toggle";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { FormMessage } from "@/features/auth/FormMessage";
import { QuestionTypeChip } from "@/features/questions/questionTypes";
import { isMarkedCorrect } from "@/lib/live/scoring";
import type { HostStep } from "@/lib/live/state";
import { describeAnswer } from "@/lib/questions/storage";
import type { Question } from "@/lib/questions/types";
import { abandonGame, advance, closeGame, newPin, removeTeam, setMark, settleDispute } from "./actions";
import type { GameAnswer, GameDispute, HostGame } from "./queries";
import { useGameEvents } from "./useGameEvents";

const formatPin = (pin: string) => `${pin.slice(0, 3)} ${pin.slice(3)}`;

function answerText(payload: unknown): string {
  const value = (payload as { value?: unknown } | null)?.value;
  if (Array.isArray(value)) return value.length ? value.join(", ") : "(blank)";
  return typeof value === "string" && value ? value : "(blank)";
}

/** The host's controls for the running game. Every change also tells the venue screen and phones to refresh. */
export function HostControls({ game, joinUrl }: { game: HostGame; joinUrl: string }) {
  const router = useRouter();
  const notify = useGameEvents(game.id, () => router.refresh());
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();
  const [copied, setCopied] = useState(false);

  const run = (action: () => Promise<{ error?: string }>) =>
    startTransition(async () => {
      const result = await action();
      setError(result.error ?? "");
      if (!result.error) notify();
    });
  const step = (name: HostStep) => run(() => advance(game.id, name));

  const round = game.rounds.find((entry) => entry.number === game.currentRound);
  const isLastRound = game.currentRound >= game.rounds.length - 1;
  const openDisputes = game.disputes.filter((dispute) => dispute.status === "open");
  const teamName = (teamId: string) => game.teams.find((team) => team.id === teamId)?.name ?? "Team";
  const answerOf = (teamId: string, questionId: string): GameAnswer | undefined =>
    game.answers.find((answer) => answer.teamId === teamId && answer.questionId === questionId);

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="grid gap-1">
          <h1 className="font-display text-[1.65rem] leading-tight font-extrabold min-[860px]:text-[2rem]">{game.title}</h1>
          <p className="text-ink-600">
            {game.venue}. Game PIN <b className="text-ink-900">{formatPin(game.pin)}</b>, {game.teams.length} team{game.teams.length === 1 ? "" : "s"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href="/screen" target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 rounded-pill px-3 py-2 text-sm font-bold text-link underline decoration-indigo-200 underline-offset-3 hover:decoration-2">
            <MonitorIcon aria-hidden className="size-4" />
            Open the venue screen
            <ExternalLinkIcon aria-hidden className="size-3.5" />
          </a>
          <ConfirmDialog
            trigger={
              <Button variant="destructive" size="sm">
                End without saving
              </Button>
            }
            title="End this quiz without saving?"
            description="Scores are deleted and questions won’t be marked as used. The quiz goes back to your Library as a draft."
            confirmLabel="End quiz"
            onConfirm={async () => {
              const result = await abandonGame(game.id);
              if (!result.error) notify();
              return result;
            }}
          />
        </div>
      </div>

      <FormMessage>{error}</FormMessage>

      {game.phase === "lobby" && (
        <section aria-label="Lobby" className="grid gap-4 rounded-lg border border-ink-200 bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-pink-200 bg-pink-50 px-4 py-3">
            <div>
              <p className="text-sm text-ink-600">Game PIN for tonight</p>
              <p className="font-display text-[1.8rem] leading-none font-extrabold tracking-[0.06em] tabular-nums">{formatPin(game.pin)}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(joinUrl);
                    setCopied(true);
                  } catch {
                    setError(`Copying didn’t work. The join link is ${joinUrl}`);
                  }
                }}
              >
                {copied ? <CheckIcon aria-hidden /> : <CopyIcon aria-hidden />}
                {copied ? "Copied" : "Copy join link"}
              </Button>
              <ConfirmDialog
                trigger={
                  <Button variant="ghost" size="sm">
                    <RefreshCwIcon aria-hidden />
                    New PIN
                  </Button>
                }
                title="Make a new PIN?"
                description="The old PIN stops working, so give teams the new one. Teams already in stay in."
                confirmLabel="Make a new PIN"
                onConfirm={async () => {
                  const result = await newPin(game.id);
                  if (!result.error) notify();
                  return result;
                }}
              />
            </div>
          </div>
          <p className="text-sm text-ink-600">Teams scan the QR code on the venue screen or enter the PIN. One phone per team. Late teams can join after you start.</p>
          <h2 className="font-bold">Teams ({game.teams.length})</h2>
          {game.teams.length ? (
            <ul className="grid gap-1.5">
              {game.teams.map((team) => (
                <li key={team.id} className="flex items-center justify-between gap-2 border-b border-ink-100 py-1.5">
                  {team.name}
                  <ConfirmDialog
                    trigger={
                      <Button variant="ghost" size="icon-sm" aria-label={`Remove ${team.name}`}>
                        <Trash2Icon aria-hidden />
                      </Button>
                    }
                    title={`Remove ${team.name}?`}
                    description="Their phone is disconnected and any answers they gave tonight are deleted."
                    confirmLabel="Remove team"
                    onConfirm={async () => {
                      const result = await removeTeam(game.id, team.id);
                      if (!result.error) notify();
                      return result;
                    }}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-ink-600">No teams yet. They appear here as they join.</p>
          )}
          <Button className="justify-self-start" disabled={!game.teams.length || isPending} onClick={() => step("startRound")}>
            Start round 1
          </Button>
        </section>
      )}

      {game.phase === "question" && round && (
        <QuestionPhase game={game} roundIndex={game.currentRound} isPending={isPending} onStep={step} answerOf={answerOf} />
      )}

      {game.phase !== "lobby" && game.disputes.length > 0 && (
        <Disputes game={game} disputes={game.disputes} teamName={teamName} answerOf={answerOf} onSettle={run} />
      )}

      {game.phase === "marking" && round && (
        <section aria-labelledby="marking-heading" className="grid gap-3 rounded-lg border border-ink-200 bg-white p-4">
          <div className="flex flex-wrap items-center gap-2">
            <Chip variant="success">Round {round.number + 1} marked</Chip>
          </div>
          <p className="text-sm text-ink-600">
            Answers were marked automatically: typed answers ignore capitals, spacing, punctuation and accents, and small typos are accepted (shown as close match). Tap a mark to change it.
          </p>
          <h2 id="marking-heading" className="font-bold">
            Round {round.number + 1} answers
          </h2>
          <ol className="grid gap-3">
            {round.questions
              .filter((item) => item.question.type !== "info")
              .map((item, index) => (
                <li key={item.id} className="grid gap-1.5 border-b border-ink-100 pb-3">
                  <p className="text-[0.92rem]">
                    <b>{index + 1}.</b> {item.question.text} <span className="text-ink-600">→ {describeAnswer(item.question)}</span>
                  </p>
                  {game.teams.map((team) => {
                    const answer = answerOf(team.id, item.id);
                    const isRight = isMarkedCorrect(answer);
                    return (
                      <div key={team.id} className="flex items-center justify-between gap-2 text-[0.92rem]">
                        <span>
                          {team.name}: <i>{answerText(answer?.payload)}</i> {answer?.isCloseMatch && <Chip variant="warning">close match</Chip>}
                        </span>
                        <Toggle
                          size="sm"
                          pressed={isRight}
                          onPressedChange={(nextIsRight) => run(() => setMark(game.id, team.id, item.id, nextIsRight))}
                          aria-label={`${team.name}: marked ${isRight ? "right" : "wrong"}. Change it.`}
                          disabled={isPending}
                          className="w-24 justify-center rounded-pill border-2 border-red-200 bg-red-50 text-red-700 hover:bg-red-50 hover:text-red-700 data-pressed:border-mint-400 data-pressed:bg-mint-100 data-pressed:text-mint-700"
                        >
                          {isRight ? <CheckIcon aria-hidden /> : <XIcon aria-hidden />}
                          {isRight ? "Right" : "Wrong"}
                        </Toggle>
                      </div>
                    );
                  })}
                </li>
              ))}
          </ol>
          <Button className="justify-self-start" disabled={isPending} onClick={() => step(isLastRound ? "finish" : "nextRound")}>
            {isLastRound ? "Finish quiz" : `Start round ${round.number + 2}: ${game.rounds[game.currentRound + 1]?.topic ?? ""}`}
          </Button>
        </section>
      )}

      {game.phase === "final" && (
        <section aria-labelledby="final-heading" className="grid gap-3 rounded-lg border border-ink-200 bg-white p-4">
          <h2 id="final-heading" className="font-display text-xl font-extrabold">
            Final scores
          </h2>
          {openDisputes.length ? (
            <Notice tone="warning">
              Settle {openDisputes.length} flagged mark{openDisputes.length === 1 ? "" : "s"} to unlock the final scores.
            </Notice>
          ) : (
            <ol className="grid gap-1">
              {game.standings.map((entry) => (
                <li key={entry.teamId} className="flex justify-between border-b border-ink-100 py-1.5 tabular-nums">
                  <span>
                    {entry.rank}. {entry.name}
                  </span>
                  <b>{entry.score}</b>
                </li>
              ))}
            </ol>
          )}
          <Button className="justify-self-start" disabled={!!openDisputes.length || isPending} onClick={() => run(() => closeGame(game.id))}>
            Announce winners and close the night
          </Button>
          <p className="text-sm text-ink-600">Closing marks tonight’s questions as used at {game.venue}, so they won’t come up there again.</p>
        </section>
      )}
    </div>
  );
}

type QuestionPhaseProps = {
  game: HostGame;
  roundIndex: number;
  isPending: boolean;
  onStep: (step: HostStep) => void;
  answerOf: (teamId: string, questionId: string) => GameAnswer | undefined;
};

function QuestionPhase({ game, roundIndex, isPending, onStep, answerOf }: QuestionPhaseProps) {
  const round = game.rounds.find((entry) => entry.number === roundIndex)!;
  const revealed = round.questions.filter((item) => item.position < game.shown);
  const latest = revealed.at(-1);
  const scoredCount = round.questions.filter((item) => item.question.type !== "info").length;
  const latestNumber = revealed.filter((item) => item.question.type !== "info").length;
  const hasMore = game.shown < round.questions.length;
  const answered = latest ? game.teams.filter((team) => answerOf(team.id, latest.id)).length : 0;

  return (
    <section aria-label="Current question" className="grid gap-3 rounded-lg border border-ink-200 bg-white p-4">
      <div className="flex flex-wrap items-center gap-2">
        <Chip>
          Round {round.number + 1} of {game.rounds.length}: {round.topic}
        </Chip>
        {latest && <QuestionTypeChip type={latest.question.type} />}
      </div>
      {latest && (
        <>
          <h2 className="font-display text-xl font-extrabold">{latest.question.type === "info" ? "Info slide" : `Question ${latestNumber} of ${scoredCount}`}</h2>
          <p className="text-lg">{latest.question.text}</p>
          {latest.question.type === "info" ? (
            <CheckinTally game={game} questionId={latest.id} slide={latest.question} answerOf={answerOf} />
          ) : (
            <>
              <p className="text-[0.95rem]">
                Answer: <b className="text-success">{describeAnswer(latest.question)}</b>
              </p>
              <p className="text-sm text-ink-600" aria-live="polite">
                {answered} of {game.teams.length} teams have answered.
              </p>
            </>
          )}
        </>
      )}
      <div className="flex flex-wrap gap-2">
        {hasMore && (
          <Button disabled={isPending} onClick={() => onStep("revealNext")}>
            Next question
          </Button>
        )}
        <Button variant={hasMore ? "outline" : "default"} disabled={isPending} onClick={() => onStep("endRound")}>
          End round and mark
        </Button>
      </div>
    </section>
  );
}

function CheckinTally({ game, questionId, slide, answerOf }: { game: HostGame; questionId: string; slide: Extract<Question, { type: "info" }>; answerOf: QuestionPhaseProps["answerOf"] }) {
  const options = slide.checkin?.on ? slide.checkin.options : [];
  if (!options.length) return <p className="text-sm text-ink-600">Not scored. Move on when you’re ready.</p>;
  const choices = game.teams.map((team) => (answerOf(team.id, questionId)?.payload as { value?: unknown } | undefined)?.value);
  return (
    <div className="grid gap-1.5">
      <p className="text-sm text-ink-600" aria-live="polite">
        Check-in: {choices.filter(Boolean).length} of {game.teams.length} teams answered. Not scored.
      </p>
      <ul className="grid gap-1">
        {options.map((option) => (
          <li key={option} className="flex justify-between border-b border-ink-100 py-1 tabular-nums">
            <span>{option}</span>
            <b>{choices.filter((choice) => choice === option).length}</b>
          </li>
        ))}
      </ul>
    </div>
  );
}

type DisputesProps = {
  game: HostGame;
  disputes: GameDispute[];
  teamName: (teamId: string) => string;
  answerOf: (teamId: string, questionId: string) => GameAnswer | undefined;
  onSettle: (action: () => Promise<{ error?: string }>) => void;
};

function Disputes({ game, disputes, teamName, answerOf, onSettle }: DisputesProps) {
  const open = disputes.filter((dispute) => dispute.status === "open").length;
  const questionOf = (questionId: string) => game.rounds.flatMap((round) => round.questions).find((item) => item.id === questionId)?.question;
  return (
    <section aria-labelledby="disputes-heading" className="grid gap-3 rounded-lg border border-ink-200 bg-white p-4">
      <h2 id="disputes-heading" className="flex items-center gap-2 font-bold">
        Flagged marks {open ? <Chip variant="destructive">{open} open</Chip> : <Chip variant="success">All settled</Chip>}
      </h2>
      {[...disputes].reverse().map((dispute) => (
        <DisputeCard
          key={dispute.id}
          dispute={dispute}
          team={teamName(dispute.teamId)}
          question={questionOf(dispute.questionId)}
          theirAnswer={answerText(answerOf(dispute.teamId, dispute.questionId)?.payload)}
          onSettle={onSettle}
        />
      ))}
    </section>
  );
}

type DisputeCardProps = {
  dispute: GameDispute;
  team: string;
  question: Question | undefined;
  theirAnswer: string;
  onSettle: DisputesProps["onSettle"];
};

function DisputeCard({ dispute, team, question, theirAnswer, onSettle }: DisputeCardProps) {
  const [reply, setReply] = useState("");
  const [acceptInFuture, setAcceptInFuture] = useState(false);
  const isOpen = dispute.status === "open";
  return (
    <div className={isOpen ? "grid gap-2 rounded-md border border-red-200 bg-red-50 p-3" : "grid gap-2 rounded-md border border-ink-200 bg-ink-50 p-3"}>
      <div className="flex items-center justify-between gap-2">
        <b>{team}</b>
        {isOpen ? <Chip variant="destructive">Open</Chip> : dispute.status === "awarded" ? <Chip variant="success">Point awarded</Chip> : <Chip>Mark kept</Chip>}
      </div>
      <p className="text-sm">{question?.text}</p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-sm">
        <dt className="font-bold">Their answer</dt>
        <dd>{theirAnswer}</dd>
        <dt className="font-bold">Expected</dt>
        <dd>{question ? describeAnswer(question) : ""}</dd>
        {dispute.note && (
          <>
            <dt className="font-bold">Their note</dt>
            <dd>{dispute.note}</dd>
          </>
        )}
        {dispute.reply && (
          <>
            <dt className="font-bold">Your reply</dt>
            <dd>{dispute.reply}</dd>
          </>
        )}
      </dl>
      {isOpen && (
        <>
          <Input aria-label={`Reply to ${team} (optional)`} placeholder="Reply to the team (optional)" maxLength={300} value={reply} onChange={(event) => setReply(event.target.value)} />
          {question?.type === "typeanswer" && (
            <label className="flex items-center gap-2 text-sm">
              <Checkbox checked={acceptInFuture} onCheckedChange={setAcceptInFuture} />
              If I award it, accept this answer in future
            </label>
          )}
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => onSettle(() => settleDispute(dispute.id, "kept", reply, false))}>
              Keep the mark
            </Button>
            <Button size="sm" onClick={() => onSettle(() => settleDispute(dispute.id, "awarded", reply, acceptInFuture))}>
              Award the point
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
