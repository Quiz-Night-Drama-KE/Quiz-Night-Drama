---
version: 1
slug: "app-page-tsx"
primary_target: "app/page.tsx"
related_targets: []
---

# Landing page (/)

Scope: public landing page at `/`, first iteration. Signed-in hosts skip it to Nights. The hosts-and-venues version (features/landing/HostLandingPage.tsx) waits for commercial launch.

Audience: players at a quiz night holding a PIN from the venue screen; secondarily hosts (log in, book a demo).
Action: enter the PIN and Join (goes to /join with the PIN filled in). Secondary: Host log in, Book a demo (WhatsApp).
Constraints: app's own world; never "pub"; location-neutral; responsive from 320px; all motion off under reduced motion.

## Direction contract

THESIS: The page is a join box. The PIN field is the biggest, loudest thing on screen, like the join bar players already know from quiz sites; nothing competes with it. Refuses a marketing hero.
OWN-WORLD: Very soft indigo ground, a pink-200 join panel with an ink outline and pink lift, a white pill PIN field in big Bricolage digits, a magenta Join that lights up when the PIN is complete, real team avatars in team colours, butter host strip, ink footer.
STORY: A player types the PIN, sees Join light up, taps Join and lands on /join to name their team. A host finds Log in or Book a demo.
FIRST VIEWPORT: Wordmark and Host log in; the join panel centred, heading "Join a game", PIN field and Join in one row from 640px (stacked below); the avatar lobby row beneath.
FORM: "Join box first". The user first locked the rolled "three-screens" structure (recorded answer), then overrode it in words: "Change the landing page since for the first iteration. It moslty for users to join games … Borrow from quiz.com, very conspicous Join indicator". seed:cca315900081c496
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

Motion: panel drops in once; avatars pop in one by one; Join wiggles when the PIN completes; on scroll the hero eases back under the white How to play sheet, and the steps rise (scroll timelines, where supported). Focus rings are pink-500 across the page, never indigo or cyan.
