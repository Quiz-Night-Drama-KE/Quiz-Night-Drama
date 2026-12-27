# API reference

The inventory of every way something outside a component reaches the server: HTTP routes, server actions and database functions. The machine-readable contract for the HTTP routes and the database functions is [`api/openapi.yaml`](api/openapi.yaml) (OpenAPI 3.1). Read this file for the map and the conventions, the spec for exact parameters and responses.

**Rule: a new endpoint (route handler, server action file, or `.rpc()` database function) is added to this file and to the OpenAPI spec in the same commit.** Changing a signature, grant, status code or error code updates both too. A reviewer should be able to find every entry point from this page.

How to render the spec as a web page: `npx --yes @redocly/cli build-docs rules/api/openapi.yaml -o docs/api.html` (private, gitignored). Check it with `npx --yes @redocly/cli lint --config rules/api/redocly.yaml rules/api/openapi.yaml`.

Counts at the time of writing: 5 route handlers, 36 server-action files with 86 exported actions, 34 database functions called through `.rpc()` (plus 1 internal realtime check).

## Who can call what

| Caller | How they are identified | Reaches |
| --- | --- | --- |
| **Anonymous visitor** | Nothing. Browser holds only the publishable key. | Public pages, `/auth/*`. No table access (RLS, no anon policies). |
| **Phone (team)** | httpOnly cookie `tn_team` (64-hex team token), plus `tn_device` (device key). | `GET /api/play/state`, the `play` server actions, and the token-checked database functions. |
| **Signed-in member** | Supabase session cookies (`sb-*`), read with `getClaims()`. Member of one or more organizations. | Host routes, host server actions, the `authenticated` database functions. RLS limits every row to their organizations. |
| **Owner** | Member whose `role = 'owner'`. | Everything an admin can, plus deleting the organization and editing other members' names. |
| **Server only** | Supabase secret key (`SUPABASE_SECRET_KEY`), `service_role`. | `join_game`, `rejoin_team`, `start_ai_request`, `finish_ai_request`. Never reachable from a browser. |

Roles are `owner` and `admin` only; everyone who is a member can host nights.

## 1. HTTP route handlers

All are Next.js App Router handlers. Browsers call them with cookies; none takes an API key. Every response sets its own `Cache-Control`; routes under `app/api` are `no-store`.

| Method and path | Caller | Purpose | Responses |
| --- | --- | --- | --- |
| `GET /api/play/state` | Phone with `tn_team` | The team's game state (`not_joined`, `playing`, `ended`). Polled and refetched on game events. | 200 `PlayerState`; 429 `slow_down` with `Retry-After: 10` (database error TNP12); 503 `unavailable`. |
| `GET /api/live/screen` | Signed-in member | The venue screen's view of the member's running game. | 200 `VenueView` or `null` (no running game or not signed in). No error branch in the handler: an unexpected failure is a framework 500. |
| `POST /api/import/freshness` | Signed-in member | Asks AI which questions in an import review have out-of-date answers. Costs 1 AI unit per group. | 200 `{ reasons: (string\|null)[] }`; 400 bad body; 401 signed out; 429 AI allowance or rate used up (`Retry-After: 60`); 502 AI failed (`{ error }`). |
| `GET /auth/callback` | Browser following an email or OAuth link | Exchanges `?code=` for a session cookie, then redirects to a same-site `next`. | 307 redirect to `next` on success, otherwise `/login?error=callback`. |
| `GET /auth/confirm` | Browser following a branded auth email | Verifies `?token_hash=&type=` and signs the person in. | 307 redirect to `next` (with `email_change=done\|half` for `email_change`), otherwise `/login?error=callback`. |

Notes

- `next` is passed through `safeRedirectPath`: only same-site paths starting with a single `/` are accepted, otherwise the fallback `/` home path is used.
- `/api/live/screen` and `/api/import/freshness` check the session inside the handler through `getHost()` (the proxy only refreshes the session cookie). The freshness route answers 401 when signed out.
- Every response also carries the app-wide headers from `proxy.ts` (`Content-Security-Policy` with a per-request nonce, `X-Robots-Tag: noindex` on non-indexable paths).
- Rate limits: there is no HTTP-layer limit in the app. `/api/play/state` is limited in the database (240 reads per minute per team token, TNP12). Add a Vercel or Cloudflare firewall rule for anything else; see `operations.md`.

## 2. Server actions

Server actions are **not a public HTTP API.** Next.js posts to them as `POST <page url>` with a `Next-Action` header holding an internal id that changes on every build, and an encoded body. Do not call them from outside the app; they are listed so the behaviour is documented and testable.

Conventions (`lib/actions/common.ts`)

- Every host action starts with `getHost()` and returns `{ error: SIGNED_OUT }` when there is no session or organization ("You’ve been signed out. Log in again to keep working.").
- Row ids are validated with `z.uuid()` before use; invalid input returns `{ error }`, never throws.
- `ActionResult = { error?: string }`. `FormResult<Field> = ActionResult & { errors?: Partial<Record<Field,string>>; message?: string }` for form actions: per-field errors under `errors`, whole-form text under `error`/`errors.form`, confirmation under `message`.
- Form actions used with `useActionState` take `(previous, formData)`.
- Queries also filter by `host.orgId`; RLS is the second line.
- AI-using actions go through `withAiAllowance(host, orgId, feature, fn)`, which claims an allowance (`start_ai_request`) before the call and records tokens after (`finish_ai_request`).

Access column: **Host** = signed-in member (admin or owner), **Owner** = owner only, **Phone** = team token cookie, **Anon** = nobody signed in.

### Phone (`features/play`) — Phone / Anon

| Action | Input | Result | Database call |
| --- | --- | --- | --- |
| `joinGame` | form `pin` (6 digits), `name` (1–30 chars, needs a letter or digit, profanity-filtered) | redirect `/play`, or `JoinState { error, field: "pin"\|"name", pin, name }` | `join_game` (secret key) |
| `rejoinTeam` | form `pin`, `code` (5 chars A–Z0–9) | redirect `/play`, or `JoinState` | `rejoin_team` (secret key) |
| `submitAnswer(questionId, value)` | uuid, answer value validated by `validAnswer` per question type | `{ error? }` | `submit_answer` |
| `flagMark(questionId, note)` | uuid, note (cut to 300) | `{ error? }` | `flag_mark` |
| `submitCheckin(choice)` | integer 0–3 | `{ error? }` | `submit_checkin` |
| `leaveGame()` | none | redirect `/join`; clears `tn_team` | `leave_game` (best effort) |

### Auth (`features/auth`) — Anon (some Host)

| Action | Input | Result |
| --- | --- | --- |
| `signIn` | form `email`, `password`, `remember`, captcha token | redirect `/`, or `AuthFormState { errors: { email, password, form }, email }` |
| `signUp` | form `name`, `organization`, `email`, `password`, captcha | `AuthFormState` (`done: true` = confirm-your-email step) |
| `requestPasswordReset` | form `email`, captcha | `AuthFormState` (`done: true`; never reveals whether the address exists) |
| `updatePassword` | form `password` (8+ chars, a letter and a number); needs the recovery session | `AuthFormState` / redirect |
| `signInWithGoogle` | none | redirect to Google via Supabase OAuth |
| `signOut` | none | redirect `/login` |
| `completeInvitation` (`signup/welcomeActions.ts`) | form `name`, `password`, `invitation` (uuid) | `AuthFormState`; calls `respond_to_invitation(accept: true)` |

### Account and organizations — Host (Owner where noted)

| Action | Input | Result | Notes |
| --- | --- | --- | --- |
| `updateDisplayName` | form `name` (≤80) | `FormState` | |
| `updateEmail` | form `email` | `FormState` | Supabase sends confirmation links to both addresses. |
| `updatePassword` (account) | form `password` (+ `current` when one exists) | `FormState` | First password sets `app_metadata.has_password` through the admin client. |
| `updateOrganizationName` | form `name` (≤120) | `FormState` | |
| `deleteOrganization(confirmName)` | exact organization name | `{ error? }` | **Owner.** `delete_organization`. |
| `switchOrganization(orgId)` | uuid | `{ error? }` | Sets `tn_org` cookie after checking membership. |
| `respondToInvitation(invitationId, accept)` | uuid, boolean | `{ error? }` | `respond_to_invitation` |
| `dismissSetupChecklist`, `restoreSetupChecklist` (`onboarding`) | none | `{ error? }` | `dismiss_setup_checklist`, `restore_setup_checklist` |

### Team (`features/users`) — Host (Owner where noted)

| Action | Input | Result | Notes |
| --- | --- | --- | --- |
| `inviteMember` | form `email` | `InviteState` (`sentCount`) | `create_invitation` then Supabase admin invite email. Limits TNI01/TNI02. |
| `cancelInvitation(invitationId)` | uuid | `{ error? }` | `cancel_invitation` |
| `removeMember(userId)` | uuid | `{ error? }` | `remove_organization_member`; deletes the account if it was their only organization. |
| `updateMemberName(userId, name)` | uuid, name | `{ error?, errors?: { name } }` | **Owner.** Admin client. |

### Venues — Host

`saveVenue(venueId|null, VenueInput)` → `VenueResult` (`update_venue` renames and cascades to nights); `deleteVenue(id)`, `deleteVenues(ids)` → `ActionResult` (`+ skipped` count; venues with live or played nights are kept).

### Nights and planning — Host

| Action | Result | Notes |
| --- | --- | --- |
| `createNight(prev, formData)` (`nights`) | `NewNightState` | One night per venue per date (23505 → field error). |
| `duplicateNight(sourceId, prev, formData)` | `NewNightState` | Copies rounds and questions with `copied_from`. |
| `deleteNights(ids)` | `ActionResult` | Only drafts delete (TNL01 / played-night guard). |
| `exportNightResults(nightIds)` | `{ error?, sheets? }` | Spreadsheet rows for played nights. |
| `updateNight(nightId, prev, formData)`, `deleteNight(nightId)` (`night-plan`) | `NewNightState` / `ActionResult` | Live nights are locked (TNL01); a played night cannot return to draft (TNN01). |
| `addRound`, `updateRound`, `removeRound`, `reorderRounds` | `RoundFormState` / `ActionResult` | `reorderRounds` calls `reorder_rounds`. |
| `setCheckinTone(nightId, tone)`, `saveRoundCheckin(nightId, roundId, checkin\|null)` | `ActionResult` | Between-rounds check-ins. |
| `approveQuestions`, `keepDatedQuestion`, `applyTimelessRewrite` (`review/reviewActions.ts`) | `ActionResult` | Malformed night ids return an error. |
| `rejectQuestion`, `deleteQuestion` (`review/rejectQuestion.ts`) | `ActionResult` | Approved originals stay in the library. |
| `saveQuestion(...)`, `checkForRepeat({ nightId, text, questionId? })` (`questions/editor`) | `ActionResult` / `RepeatCheck` | |
| `lookUpYouTubeVideo(videoId)` (`questions/fields`) | `{ title, song, artist } \| null` | Host only. Music clips are out of scope this iteration. |

### Question library — Host

`searchBank`, `addFromBank` (picker); `getBankOverview` (`question_topic_counts`); `updateLibraryQuestion`, `keepLibraryQuestion(s)`, `selectAllLibraryQuestions(filters)` → `{ ids?, error? }`, `restoreLibraryQuestion(s)`, `questionNights(ids)`; `deleteLibraryQuestion(s)` (a question asked on a played night cannot be deleted, TNQ01); `recheckLibraryQuestions(ids)` (AI, `tag_topics`).

### Import — Host

`listLibraryQuestionTexts()`, `importQuiz(...)` (`import_quiz`, 1–500 questions), `reviewImportWithAi(input)` (AI `check_answers`), `suggestMissingAnswers(...)`, `suggestCurrentAnswer(question)` (AI `check_answers`, web search). The freshness check is the route in section 1, not an action.

### AI — Host

`prepareRoundFill`, `fillRoundWithAi(nightId, roundId)` → `{ error?, added? }` (`fill_round`), `suggestForEditor(input)` → `{ error?, spec? }` (`editor_help`), `applyAiSuggestion(nightId, questionId)` → `ActionResult`.

### Live game (`features/live/actions`) — Host

| Action | Result | Database |
| --- | --- | --- |
| `startGame(nightId, limits)`, `newPin(gameId)`, `removeTeam(gameId, teamId)` | `ActionResult` | tables (RLS) |
| `advance(gameId, step)`, `revealPlace(gameId, place)`, `abandonGame(gameId)` | `ActionResult` | conditional update; phase changes only through `advance` |
| `showLeaderboard`, `showRoundResults`, `addTime(gameId)` | `ActionResult` | `host_show_leaderboard_early`, `host_mark_answers` |
| `setMark`, `setPoints`, `settleDispute(disputeId, decision, reply, acceptInFuture)` | `ActionResult` | tables, `host_mark_answers` |
| `closeGame(gameId)` | `ActionResult` | `close_game` (TNC01–03) |
| `getTeamCode(teamId)`, `newTeamCode(teamId)` | `{ code } \| { error }` | `host_team_code`, `host_new_team_code` |

## 3. Database functions

Called through PostgREST as `POST {SUPABASE_URL}/rest/v1/rpc/<name>` with a JSON object of named arguments. The app calls them with `supabase-js` `.rpc()`. Headers: `apikey` always; `Authorization: Bearer <jwt>` for signed-in calls (supabase-js adds both). Source of truth: the latest definition in `supabase/migrations/`.

Kinds: **definer** runs with owner rights and checks access inside; **invoker** runs as the caller so RLS applies.

### Phone: anonymous with a team token (`anon`, `authenticated`)

| Function | Arguments | Returns | Kind | Errors | Limit |
| --- | --- | --- | --- | --- | --- |
| `player_game_data` | `team_token text` | `jsonb` player view | definer | TNP12 | 240 reads/min per token (`read` bucket) |
| `player_checkin` | `team_token text` | `jsonb { isFrozen, checkin }` | definer | TNP12 | shares the 240/min `read` bucket |
| `leave_game` | `team_token text` | void | definer | TNP12 | 10/min per token |
| `submit_answer` | `team_token`, `answered_question_id uuid`, `answer_payload jsonb` | void | definer | TNP05–TNP08, TNP10 | 30 writes/min per team |
| `flag_mark` | `team_token`, `flagged_question_id uuid`, `flag_note text` | void | definer | TNP05, TNP06, TNP10 | 30 writes/min per team |
| `submit_checkin` | `team_token`, `picked smallint` | void | definer | TNP05, TNP06, TNP10, TNP11 | 30 writes/min per team |

Every phone function rejects anything that isn't shaped like a token (`private.is_team_token`: 8–128 chars of letters, digits, `_`, `-`) before touching a table. Counters live in `private.phone_rate_limits` (keyed by a hash of the token, never the token) and `private.team_throttle`. The three write functions (`submit_answer`, `flag_mark`, `submit_checkin`) check it in `private.team_for_token` and fail like an unknown token (TNP05); they are also limited by the per-team throttle.

### Server only (`service_role`)

| Function | Arguments | Returns | Errors | Limit |
| --- | --- | --- | --- | --- |
| `join_game` | `game_pin text`, `team_name text`, `device_key text`, `client_ip text` | table `(team_token, joined_game_id, error_code)` | 22023, TNP01, TNP03–TNP05; wrong PIN comes back as `error_code = 'TNP02'` rather than an exception, so the attempt is kept | 10 attempts / 10 min per device, 30 / 10 min per IP |
| `rejoin_team` | `game_pin`, `team_code`, `device_key`, `client_ip` (all text) | table `(team_token, joined_game_id, error_code)` | TNP01, TNP02, TNP09 and others | same attempt limits |
| `start_ai_request` | `request_user_id uuid`, `request_org_id uuid`, `request_feature text` | `uuid` request id | TNA01–TNA03 | org daily allowance (default 300), per-user per-minute, platform daily units (20,000) and per-minute (120) |
| `finish_ai_request` | `request_id uuid`, `request_model text`, `used_input_tokens int`, `used_output_tokens int`, `request_succeeded boolean` | void | | |

`request_feature` is one of `fill_round`, `editor_help`, `check_answers`, `tag_topics`.

### Signed-in member (`authenticated`)

Membership of the organization is checked inside definer functions (42501) or by RLS for invoker functions.

| Function | Arguments | Returns | Kind | Used by |
| --- | --- | --- | --- | --- |
| `ai_allowance` | `target_org_id` | table `(used, daily_limit)` | definer | AI usage meter |
| `close_game` | `target_game_id` | void | definer | `closeGame` (TNC01–03) |
| `host_team_code`, `host_new_team_code` | `target_team_id` | `text` code | definer | team code button |
| `host_show_leaderboard_early` | `target_game_id`, `target_question_id`, `target_shown smallint`, `target_results jsonb` | `boolean` (false = nothing to do) | definer | `showLeaderboard` |
| `host_mark_answers` | `target_game_id`, `marks jsonb` (array of `{team_id, question_id, auto_correct, auto_points, is_close_match}`) | `integer` rows marked | invoker | ending a round |
| `game_standings` | `standings_game_id`, `scored_question_ids uuid[]`, `scored_before_question_ids uuid[]` | table `(team_id, score, time_ms, score_before, time_ms_before)` | invoker | live queries |
| `past_night_summaries` | `summary_org_id`, `search_text`, `venue_name`, `without_venue`, `from_date`, `to_date`, `page_limit` (default 10), `page_offset` | table with `total_count` per row | invoker | Nights, Past tab |
| `venue_night_stats` | `stats_org_id` | table `(venue_key, night_count, played_count, planned_count, last_played_on, is_live)` | invoker | Venues |
| `round_topics`, `question_topic_counts` | `topics_org_id` | topics / `(name, question_count)` | invoker | topic lists |
| `reorder_rounds` | `target_night_id`, `ordered_round_ids uuid[]` | void | invoker | `reorderRounds` |
| `update_venue` | `venue_id`, `venue_name` | void | invoker | `saveVenue` |
| `import_quiz` | `quiz_org_id`, `quiz_title`, `played_on date`, `quiz_questions jsonb` (1–500) | `uuid` night id | invoker | `importQuiz` (28000, 22023) |
| `create_invitation` | `target_org_id`, `invite_email`, `invite_role` | table `(invitation_id, has_account)` | definer | `inviteMember` (42501, 22023, 23505, TNI01, TNI02) |
| `cancel_invitation` | `target_invitation_id` | void | definer | 42501 |
| `respond_to_invitation` | `target_invitation_id`, `accept boolean` | `uuid` org id | definer | 42501, 22023 |
| `my_invitations` | none | table `(invitation_id, org_id, organization_name, role, invited_by_name)` | definer | invitations banner |
| `list_organization_members` | `target_org_id` | table `(user_id, email, display_name, role, joined_at)` | definer | Team page |
| `remove_organization_member` | `target_org_id`, `target_user_id` | `boolean` (account deleted) | definer | 22023, P0002, 42501 |
| `organization_deletion_impact` | `target_org_id` | table `(member_count, accounts_deleted)` | definer | delete dialog |
| `delete_organization` | `target_org_id`, `confirm_name` | `boolean` (own account deleted) | definer | owner only (42501, 22023) |
| `dismiss_setup_checklist`, `restore_setup_checklist` | `target_org_id` | void | definer | onboarding |

### Internal, not an endpoint

`can_listen_to_game(topic text) → boolean` is used only by the realtime authorization policies, to decide who may listen to a game's broadcast channel. It is being moved out of the public API; do not call it and do not list it in the spec as a REST path.

### Triggers that raise TN codes through table writes

Table writes made by server actions can also fail with TNL01 (live night locked), TNN01 (played night back to draft), TNQ01 (question used on a played night).

## 4. Error codes

PostgREST returns `{ "code", "details", "hint", "message" }` with an HTTP status (400 for these exceptions, 403 for 42501). Match on `code`, never on `message`.

| Code | Meaning | Shown as |
| --- | --- | --- |
| TNP01 | Too many join or rejoin attempts | "Too many attempts. Wait a few minutes…" |
| TNP02 | No running game with that PIN (returned as `error_code`) | field error on PIN |
| TNP03 | Team name taken or looks the same | field error on name |
| TNP04 | Game has finished | field error on PIN |
| TNP05 | Game is full (join) or has ended (answers) | |
| TNP06 | Answers, mark or check-in closed | "Answers for this question are closed." |
| TNP07 | Question time is up | |
| TNP08 | Answer already locked in | |
| TNP09 | This phone is already playing in another team | |
| TNP10 | Team made more than 30 writes in a minute | "Slow down a moment." |
| TNP11 | Team has already answered the check-in | |
| TNP12 | Phone read or leave limit reached (also HTTP 429 on `/api/play/state`) | |
| TNA01 | Organization's 24-hour AI allowance used | |
| TNA02 | Too many AI requests in the last minute | |
| TNA03 | AI is busy across the whole platform | |
| TNI01 | Too many invitations in a short time (20/hour, 100/day per organization) | |
| TNI02 | Invitation just sent to that address (10 minutes) | |
| TNL01 | Night is live; its details, rounds or questions can't change | |
| TNN01 | Played night can't go back to a draft | |
| TNC01 | That game isn't running | |
| TNC02 | Finish the quiz before closing the night | |
| TNC03 | Settle every flagged mark before closing | |
| TNQ01 | Question asked on a played night can't be deleted | |
| 22023 | Invalid input | |
| 23505 | Unique violation (duplicate team name, night date, member) | |
| 28000 | Not logged in | |
| 42501 | Not allowed | |
| P0002 | Not found | |

## 5. Rate limits at a glance

| Surface | Limit | Where enforced |
| --- | --- | --- |
| Join / rejoin PIN attempts | 10 per 10 min per device, 30 per 10 min per IP | database (`private.pin_attempts`) |
| Phone reads (`player_game_data`, `player_checkin`) | 240 per minute per token | database |
| `leave_game` | 10 per minute per token | database |
| Phone writes (answer, flag, check-in) | 30 per minute per team | database |
| AI | per-organization daily allowance, per-user and platform per-minute, platform daily units | database (`start_ai_request`) |
| Invitations | 20 per hour, 100 per day per organization; 10 min per address | database |
| Sign-in, sign-up, email, token verification | Supabase Auth limits (`[auth.rate_limit]` in `supabase/config.toml`; hosted values are set in the dashboard) plus captcha | Supabase Auth |
| HTTP routes | none in the app | firewall rule on the host, see `operations.md` |

## Keeping this accurate

- Add or change an entry here and in `api/openapi.yaml` in the same commit as the code.
- New anonymous function: token or PIN check, a rate limit, an entry in `supabase/tests/api_exposure.test.sql`, and a row in section 3.
- New error code: add it to section 4 and to the `TnErrorCode` schema in the spec.
- Run `npx --yes @redocly/cli lint --config rules/api/redocly.yaml rules/api/openapi.yaml` before committing.
