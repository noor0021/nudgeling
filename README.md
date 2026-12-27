# Nudgeling

A gentle day planner with a puppy called Biscuit, for students who struggle to start.

Most planners reward finishing and punish everything else. Nudgeling rewards **starting**: tell it the thing you have
been putting off, get a step so small your hands can do it, and Biscuit fetches a bone the moment you begin. Nothing is
ever overdue, no streak can break, and a week away is met with "Good to see you".

![Nudgeling on a phone](docs/screens.png)

## Try it

```
npm install
npm run dev
```

- http://localhost:5173/ is the landing page, `/app/` is the app. It starts empty, as it would for you.
- The first Start opens a short tour. http://localhost:5173/?tour shows it again.
- **http://localhost:5173/app/?demo** is a filled sample day with buttons to skip to the next morning or come back after
  five days. It has its own storage, so it never touches real data.

## What it does

- **Makes it tiny.** "Write history essay" becomes "Open the document and type a title", then three more small steps.
  Worked out on the device from a list of what students put off. Every step can be edited.
- **Just 2 minutes.** Starting earns the bone at once. Stop whenever you like, or take the next tiny step.
- **Fits your energy.** Low shows 3 tasks, Okay 5, High 8. The rest are resting, not late.
- **Plans without guilt.** Tasks can repeat, or rest until a day. Missed days do not pile up.
- **Keeps you company.** Focus timer, a study buddy at his own desk, rain, music, your own Spotify.
- **Catches what gets in the way.** Brain dump (paste a whole list), tiny habits, "pick for me".
- **Safe Corner.** Write it out, let it go, breathe for a minute with Biscuit, or find a free helpline.
- **A puppy worth starting for.** Pet him, dress him up with what your bones brought, look back at what you did.
- **Nudges you.** Adds a daily reminder to your own calendar, so it works with the app closed.

## Private by design

There is no account, no server and no tracking. Everything lives in the browser's own storage, and the built site ships
with a security policy that blocks it from sending data anywhere. The one exception is Spotify's player, which loads
only when you open it. You can save a backup file, open it on another device, or delete everything, in Settings.

It installs to the home screen and works without internet.

## How it is built

React, TypeScript and Vite, with plain CSS and no UI library. Biscuit, the hills and every sound are drawn or generated
in code. `CLAUDE.md` has the rules of the product and a map of the source.

| Command | What it does |
| --- | --- |
| `npm run build` | Type check and build to `dist/` |
| `npm test` | Unit tests, then every rule and every screen at 19 window sizes (needs `npm run dev`) |
| `npm run test:prod` | The built site: offline, security policy, installing (needs a build) |

To run the long suite faster, split it over terminals: `PART=1/3 node tools/test.mjs`, then `2/3` and `3/3`.

To publish, put `dist/` on any static host. For a folder such as GitHub Pages, build with `BASE=/nudgeling/ npm run build`,
or run the "Publish" workflow by hand. Set `SITE_URL` to the site's full address too, so shared links show their picture.

Nudgeling is not a medical service. If you are in danger, call your local emergency number.
