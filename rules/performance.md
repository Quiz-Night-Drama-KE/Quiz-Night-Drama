# Speed, limits and scale

## Reading data

- Read any list that can pass 1,000 rows with `selectAllPages` (`lib/supabase/selectAllPages.ts`) and a unique final `order`; Supabase stops at 1,000 even when `.limit(5000)` asks for more, and says nothing.
- Split long `.in()` id lists with `chunks` (`lib/supabase/chunks.ts`); thousands of ids don't fit in a URL.
- Fail loudly when a page of a report or export can't be read; a file with rows missing looks complete.
- Start independent reads together with `Promise.all`; each sequential await adds a round trip.
- Use the narrowest query that answers the question (`runningGameTitle`, not `getRunningGame`, for a title); the full game reads every answer.
- Name the columns and filter by `org_id`; it keeps payloads small and uses the indexes.
- Count with `{ count: "exact", head: true }`; don't fetch rows to count them.
- Add an index in a new migration when a new query filters or sorts on a column no index leads with.

## Client bundle

- Load `xlsx` with `await import()` or inside the parse worker; it is too large for a page's first load.
- Put `"use client"` on the smallest component that needs it; everything it imports ships to the browser.

## Live game

- Subscribe through `useGameEvents`; it throttles answer bursts, never overlaps reloads and polls if Realtime drops.
- Turn on `onActivity` only for host and venue screens; phones reloading on every answer grows with teams squared.
- Set `connectedPollMs` well above `pollMs` on screens that many devices open; broadcasts already carry the changes.

## Limits and AI

- Enforce abuse limits in the database or server, never only in the browser; anyone can call the API directly.
- Claim AI allowance (`start_ai_request`) before every Gemini call; it holds the platform, organization and user caps.
- Cap the rows fed into prompts; token cost and latency grow with the library.

## Known limits and next steps

In the order they are likely to bite:

1. Venue screen: polls every 3s even while Realtime is connected, and each load runs the full `getRunningGame` (every answer). Set a longer `connectedPollMs` after testing a full night, including the winner screen.
2. Live game reloads: every host or venue refresh recomputes standings from all answers. With many teams, keep running scores in the database.
3. Nights page: loads every night, and every question of every past night, to show counts and percent correct. Move the totals into a view or RPC and page the past tab on the server. Past nights beyond 1,000 are cut off.
4. Venues page: counts nights in code from an unpaged read, so counts go wrong after 1,000 nights. Aggregate in the database.
5. Topic lists: read every round or question to find distinct topics. Replace with a `group by` RPC.
6. Difficulty and "Hardest" library filters: scan up to 5,000 questions per page view. A generated share-correct column would let the database filter, sort and page.
7. Export: 50 nights builds every sheet in one server action; watch memory and response size.
