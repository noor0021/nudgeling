# Nudgeling

A gentle day planner with a puppy called Biscuit, for students who struggle to start tasks.
A real product for a hackathon: React + Vite + TypeScript, plain CSS, localStorage. No UI library, no login, no backend.

## Source of truth
`docs/design.pdf` (13 pages, git-ignored, kept locally) is the UI source of truth. Match its layout, colors, type,
spacing, wording and artwork. Do not redesign or add a style of our own. Where the PDF has no screen
(add/edit task, running timers, playing music, etc.) design it in the same style.
If this file or older code conflicts with the build prompt, the prompt wins.

## Rules
- Responsive website, no phone frame (this replaces the frame in the original prompt). 390x844 must keep matching the PDF.
  Under 600px: the PDF layout. Tablets: one centred 600px column, hills full width. From 900px, or on a phone held
  sideways: nav on top, content on the left, a bigger Biscuit on full-width hills on the right.
- Two worlds with their own storage. `/app/` is real use: it starts empty with the first run (key `nudgeling.v2`).
  `/app/?demo` is the sample day of the PDF (key `nudgeling.demo`). The PDF comparison and most tests use the demo.
- Demo buttons (Next morning, Come back after 5 days, Start over) show only in the demo, from 600px wide, outside the content.
- Fonts: Fraunces 600 for headings, Nunito Sans 500 and 700 for everything else (self-hosted via @fontsource).
- No guilt: no overdue, no red, no broken streaks. Missed days change nothing.
- Anything that removes something offers Undo (`offerUndo` in `src/toast.ts`). It puts back only that one thing, never a
  whole old list, so newer changes survive. Deleting a task or everything asks first.
- Extra controls stay out of the PDF layout: a text button across from the title (`Header action`), or chips on the grass.
- Biscuit blinks and wags gently. Respect `prefers-reduced-motion`.
- Timers store an end timestamp so they stay correct after a refresh. All data lives in localStorage.
- Last nav tab is labelled "Safe" on every screen.
- A day turns at 4 am, not midnight (`dayAt` in `src/store.ts`): 1 am still belongs to tonight. The turn never takes
  away a screen in use (`STAY` in `src/App.tsx`); opening the app on a new day starts at Today.
- Energy is asked once a day. Low shows 3 tasks, Okay 5, High 8; the rest are "resting", never overdue.
- One bone per task per day, given on Start. Bones never reset (12 slots, new kennel at 12). More steps of the same task
  give no extra bones. Things to wear come at the counts in `GIFTS` (`src/day.ts`) and are never taken away.
- A task can repeat (`repeat`) or rest until a day (`from`). `awakeOn` in `src/actions.ts` decides when it shows.
- "Looking back" shows only what happened: no zeros, no gaps pointed out, no streaks.
- Tiny steps are suggested on the device by the list in `src/steps.ts`. The first one is always under 2 minutes.

## Pages
- `/` is the landing page (`index.html`, `src/landing/`), `/app/` is the app (`app/index.html`, `src/main.tsx`).
- The landing page is one screen that never scrolls: only the name, Biscuit's arrival and a Start button. Keep it that way.
- The name grows, Biscuit runs in, nudges it, barks, then sits beside it with tongue out. Timings are in `landing.css` and
  `arrival.ts` and must match. The bark sounds exactly when "Woof!" shows. Browsers block sound before a click, so then the
  button first says "Call Biscuit" and he waits for it. Start never barks.
- The first Start opens a tour of five short steps (`Tour.tsx`, `useTour.ts`), then the app. It shows once (key
  `nudgeling.toured`), can be skipped at every step, and is at `/?tour` any time (linked in Settings).
  It teaches by trying, with the app's own cards and buttons, and saves nothing.
- Start and the tour open the app in place, without a page load (`Front.tsx`). The app is only imported at that moment
  (`src/ready.ts`): importing `src/store.ts` earlier counts as a visit and would break the days-away check.
  The page loads `styles.css` for the tour, then `landing.css`, whose shared names are kept to `.landing`.

## Layout
- `src/store.ts` state, localStorage, demo clock (`dayOffset`), days-away check. `clean()` checks every field of saved or
  restored data, so a new field needs a line there and in `empty()`. `src/actions.ts` every rule and change.
  `src/timer.ts` timers, and noticing when one ends (chime, notification, tab title, log). `src/audio.ts` generated
  music and chime, `src/bark.ts` the bark. `src/files.ts` backup and the calendar nudge.
- `vite.config.ts` adds the security policy to the built pages and fills `src/sw.js` (offline) with the list of files.
  The policy allows no other site but Spotify's player: anything new from outside needs a line there.
- `src/components/Scene.tsx` places hills, Biscuit and props using the y values of the PDF page. On phones and tablets a
  `Stage` is the free space between content and stretches with the screen. On wide screens it fills the window behind
  the content and its cast is scaled as one drawing (`--k`, `--ground`, `--col` in `src/styles.css`).
- `src/components/` also has Biscuit and Bone (one SVG each), Page/Header, Nav. `useFocus.ts` keeps keyboard focus from
  getting lost, `radio.ts` gives choices arrow keys. `src/screens/` has one file per screen.

## Colors
Text #3D405B, paper #FFFDF8, green #4F6F5A, hills #DCEBD9 / #C9DFC8, sun #F8E3A1, input border #9C8FC4.
Backgrounds: sky #EAF4F8, meadow #F3F7EF, cream #FBF6E9, linen #F6F4EC, safe #E9E6F4, down #EEEAF6.
Tiles: lavender #E8E2F6, yellow #FBF0CC, pink #F8DCD5, blue #DDEAF3, green #DCEBD9.
Biscuit: fur #E6BC8E, ears #B98560, muzzle/belly #FBF0E0, paws/tail #D9A97A, collar #8FA8C8, tag #F8E3A1.

## Commands
- `npm run dev` (port 5173), `npm run build` (tsc + vite).
- `npm test` (dev server running): unit tests, the landing page, every rule, and every screen at 19 window sizes.
  `node tools/test.mjs <words or pattern>` runs some; `URL=http://localhost:4173/` tests another server.
  It is long: run `PART=1/3`, `2/3` and `3/3` side by side.
- `npm run test:prod` (after a build): offline, security policy, installing. `node tools/icons.mjs` redraws the icons,
  `node tools/screens.mjs` the README picture.
- `node tools/compare.mjs <pdf pages dir> <out dir>`: side by side and pixel diff against the PDF pages
  (p1.png to p13.png at 780x1688, rendered in sRGB).
