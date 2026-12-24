"use server";

import { randomBytes } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { ActionResult } from "@/lib/actions/common";
import { validAnswer } from "@/lib/live/answers";
import { clientIpFrom } from "@/lib/http/clientIp";
import { isOffensiveTeamName, OFFENSIVE_TEAM_NAME_MESSAGE } from "@/lib/live/teamNameFilter";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { cookieOptions, DEVICE_COOKIE, loadPlayerView, TEAM_COOKIE, teamToken } from "./join/session";

export type JoinState = { error?: string; field?: "pin" | "name" | "code"; pin?: string; name?: string; code?: string };

const JOIN_ERRORS: Record<string, { field?: JoinState["field"]; message: string }> = {
  TNP01: { message: "Too many attempts. Wait a few minutes, then try again." },
  TNP02: { field: "pin", message: "No game is running with that PIN. Check the venue screen." },
  TNP03: { field: "name", message: "Another team already has that name, or one that looks the same. Try another." },
  TNP04: { field: "pin", message: "This game has finished, so teams can’t join any more." },
  TNP05: { field: "pin", message: "This game is full. Ask the host if they can make room." },
};

export async function joinGame(_previous: JoinState, formData: FormData): Promise<JoinState> {
  const pin = String(formData.get("pin") ?? "").replace(/\D/g, "");
  const name = String(formData.get("name") ?? "").trim();
  if (pin.length !== 6) return { error: "Enter all 6 digits of the game PIN.", field: "pin", pin, name };
  if (!name) return { error: "Enter a team name.", field: "name", pin, name };
  if (name.length > 30) return { error: "Keep the team name to 30 characters.", field: "name", pin, name };
  // Names are compared on their letters and numbers only, so a name needs some.
  if (!/[\p{L}\p{N}]/u.test(name)) return { error: "Use some letters or numbers in your team name.", field: "name", pin, name };

  if (isOffensiveTeamName(name)) return { error: OFFENSIVE_TEAM_NAME_MESSAGE, field: "name", pin, name };

  const cookieStore = await cookies();
  let deviceKey = cookieStore.get(DEVICE_COOKIE)?.value;
  if (!deviceKey) {
    deviceKey = randomBytes(16).toString("hex");
    cookieStore.set(DEVICE_COOKIE, deviceKey, { ...cookieOptions, maxAge: 60 * 60 * 24 * 365 });
  }

  // join_game is server-only: the secret-key client passes the real IP for PIN-guessing limits.
  const clientIp = clientIpFrom(await headers());
  const { data, error } = await createAdminClient().rpc("join_game", { game_pin: pin, team_name: name, device_key: deviceKey, client_ip: clientIp });
  const row = data?.[0];
  const code = error?.code ?? row?.error_code ?? undefined;
  if (code || !row?.team_token) {
    const known = code ? JOIN_ERRORS[code] : undefined;
    if (!known) console.error("Couldn't join game", error?.code, error?.message);
    return { error: known?.message ?? "You couldn’t join right now. Try again.", field: known?.field, pin, name };
  }

  // A night lasts a few hours; the token stops working when the game closes anyway.
  cookieStore.set(TEAM_COOKIE, row.team_token, { ...cookieOptions, maxAge: 60 * 60 * 12 });
  redirect("/play");
}

/**
 * Moves a team onto this phone with the game PIN and the team's code (shown on its old phone).
 * The old phone stops working; the team keeps its name, answers and score.
 */
export async function rejoinTeam(_previous: JoinState, formData: FormData): Promise<JoinState> {
  const pin = String(formData.get("pin") ?? "").replace(/\D/g, "");
  const code = String(formData.get("code") ?? "").replace(/[^A-Za-z0-9]/g, "").toUpperCase();
  if (pin.length !== 6) return { error: "Enter all 6 digits of the game PIN.", field: "pin", pin, code };
  if (code.length !== 5) return { error: "Enter your team’s 5-character code.", field: "code", pin, code };

  const cookieStore = await cookies();
  let deviceKey = cookieStore.get(DEVICE_COOKIE)?.value;
  if (!deviceKey) {
    deviceKey = randomBytes(16).toString("hex");
    cookieStore.set(DEVICE_COOKIE, deviceKey, { ...cookieOptions, maxAge: 60 * 60 * 24 * 365 });
  }
  const clientIp = clientIpFrom(await headers());
  const { data, error } = await createAdminClient().rpc("rejoin_team", { game_pin: pin, team_code: code, device_key: deviceKey, client_ip: clientIp });
  const row = data?.[0];
  const failure = error?.code ?? row?.error_code ?? undefined;
  if (failure || !row?.team_token) {
    if (failure === "TNP01") return { error: "Too many attempts. Wait a few minutes, then try again.", pin, code };
    if (failure === "TNP02") return { error: "No team with that code is playing with that PIN. Check both.", field: "code", pin, code };
    if (failure === "TNP09") return { error: "This phone is already playing in another team.", pin, code };
    console.error("Couldn't rejoin team", error?.code, error?.message);
    return { error: "You couldn’t rejoin right now. Try again.", pin, code };
  }
  cookieStore.set(TEAM_COOKIE, row.team_token, { ...cookieOptions, maxAge: 60 * 60 * 12 });
  redirect("/play");
}

export type PlayResult = ActionResult;

/** Locks in the team's answer to the open question. The first answer is final (check-ins excepted). */
export async function submitAnswer(questionId: string, value: unknown): Promise<PlayResult> {
  const token = await teamToken();
  const view = await loadPlayerView();
  if (!token || !view) return { error: "This game has ended." };
  const question = view.current.find((item) => item.id === questionId);
  if (!question) return { error: "Answers for this question are closed." };
  const payload = validAnswer(question, value);
  if (!payload) return { error: question.type === "range" ? "Enter a number." : "Choose or type an answer first." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("submit_answer", { team_token: token, answered_question_id: questionId, answer_payload: payload });
  if (error) {
    if (error.code === "TNP10") return { error: "Slow down a moment, then try again." };
    if (error.code === "TNP07") return { error: "Time’s up for this question." };
    if (error.code === "TNP08") return { error: "Your answer is already locked in." };
    return { error: error.code === "TNP06" ? "Answers for this question are closed." : "Your answer couldn’t be saved. Try again." };
  }
  return {};
}

/** Flags a mark the team thinks is wrong. The host settles it before the final scores. */
export async function flagMark(questionId: string, note: string): Promise<PlayResult> {
  const token = await teamToken();
  if (!token || !z.uuid().safeParse(questionId).success) return { error: "This game has ended." };
  if (typeof note !== "string") return { error: "Your flag couldn’t be sent. Try again." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("flag_mark", { team_token: token, flagged_question_id: questionId, flag_note: note.slice(0, 300) });
  if (error) return { error: error.code === "TNP10" ? "Slow down a moment, then try again." : "Your flag couldn’t be sent. Try again." };
  return {};
}

/** Leaves the game: the team is removed (so its name leaves the venue screen), then this phone forgets it. */
export async function leaveGame(): Promise<void> {
  const token = await teamToken();
  if (token) {
    const supabase = await createClient();
    // Best effort: even if removing the team fails, this phone still leaves.
    await supabase.rpc("leave_game", { team_token: token });
  }
  (await cookies()).delete(TEAM_COOKIE);
  redirect("/join");
}

/** The team's pick in the between-rounds "How's it going?" check-in (0–3). It can change until the next round. */
export async function submitCheckin(choice: number): Promise<PlayResult> {
  const token = await teamToken();
  if (!token) return { error: "This game has ended." };
  if (!Number.isInteger(choice) || choice < 0 || choice > 3) return { error: "Pick one of the answers." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("submit_checkin", { team_token: token, picked: choice });
  if (error?.code === "TNP10") return { error: "Slow down a moment, then try again." };
  if (error?.code === "TNP11") return { error: "Your team has already answered." };
  if (error) return { error: error.code === "TNP06" ? "The check-in has closed." : "Your answer couldn’t be sent. Try again." };
  return {};
}
