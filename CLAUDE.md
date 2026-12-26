# Nudgeling

A gentle day planner with a puppy called Biscuit, for students who struggle to start tasks.
Prototype only: React + Vite + TypeScript, plain CSS, localStorage. No UI library, no login, no backend.

## Source of truth
`docs/design.pdf` (13 pages, git-ignored, kept locally) is the UI source of truth. Match its layout, colors, type,
spacing, wording and artwork. Do not redesign or add a style of our own. Where the PDF has no screen
(add/edit task, running timers, playing music, etc.) design it in the same style.
If this file or older code conflicts with the build prompt, the prompt wins.

## Rules
- Responsive website, no phone frame (this replaces the frame in the original prompt). 390x844 must keep matching the PDF.
  Under 600px: the PDF layout. Tablets: one centred 600px column, hills full width. From 900px, or on a phone held
  sideways: nav on top, content on the left, a bigger Biscuit on full-width hills on the right.
- Demo buttons (Next morning, Come back after 5 days, Start over) show from 600px wide, outside the content.
- Fonts: Fraunces 600 for headings, Nunito Sans 500 and 700 for everything else (self-hosted via @fontsource).
- No guilt: no overdue, no red, no broken streaks. Missed days change nothing.
- Biscuit blinks and wags gently. Respect `prefers-reduced-motion`.
- Timers store an end timestamp so they stay correct after a refresh. All data lives in localStorage.
- Last nav tab is labelled "Safe" on every screen.
- Energy is asked once a day. Low shows 3 tasks, Okay 5, High 8; the rest are "resting", never overdue.
- One bone per task per day, given on Start. Bones never reset (12 slots, new kennel at 12).

## Pages
- `/` is the landing page (`index.html`, `src/landing/`), `/app/` is the app (`app/index.html`, `src/main.tsx`).
- The landing page is one screen that never scrolls: only the name, Biscuit's arrival and a Start button. Keep it that way.
- It must never import `src/store.ts`: loading it counts as a visit and would break the days-away check.
  Colors, fonts, buttons and Biscuit's blink and wag are shared through `src/base.css`.
- On arrival the name "Nudgeling" grows, Biscuit runs in, nudges it, barks, then sits beside it with tongue out.
  Timings are in `landing.css` and `arrival.ts` and must match. Browsers block sound before a click, so "Woof!" always
  shows and the first click barks aloud if the arrival was silent. A click or key skips it.
  If that first click is Start, the app opens just after the bark, because leaving the page cuts the sound.

## Layout
- `src/store.ts` state, localStorage, demo clock (`dayOffset`), days-away check. `src/actions.ts` every rule and change.
  `src/timer.ts` timers. `src/audio.ts` generated music.
- `src/components/Scene.tsx` places hills, Biscuit and props using the y values of the PDF page. On phones and tablets a
  `Stage` is the free space between content and stretches with the screen. On wide screens it fills the window behind
  the content and its cast is scaled as one drawing (`--k`, `--ground`, `--col` in `src/styles.css`).
- `src/components/` also has Biscuit and Bone (one SVG each), Page/Header, Nav. `src/screens/` has one file per screen.

## Colors
Text #3D405B, paper #FFFDF8, green #4F6F5A, hills #DCEBD9 / #C9DFC8, sun #F8E3A1, input border #9C8FC4.
Backgrounds: sky #EAF4F8, meadow #F3F7EF, cream #FBF6E9, linen #F6F4EC, safe #E9E6F4, down #EEEAF6.
Tiles: lavender #E8E2F6, yellow #FBF0CC, pink #F8DCD5, blue #DDEAF3, green #DCEBD9.
Biscuit: fur #E6BC8E, ears #B98560, muzzle/belly #FBF0E0, paws/tail #D9A97A, collar #8FA8C8, tag #F8E3A1.

## Commands
- `npm run dev` (port 5173), `npm run build` (tsc + vite).
- `npm test` (dev server running): the landing page, every rule, and every screen at 19 window sizes.
  `node tools/test.mjs <words or pattern>` runs some; `URL=http://localhost:4173/` tests another server.
- `node tools/compare.mjs <pdf pages dir> <out dir>`: side by side and pixel diff against the PDF pages
  (p1.png to p13.png at 780x1688, rendered in sRGB).
