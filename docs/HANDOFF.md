# Holeshot: handover (19 Dec 2026)

For the next engineer (ChatGPT) taking over from Claude Code and Gemini. Read `CLAUDE.md` at the root first: it is the
project's rulebook and applies to you. The owner is Dustin Charrier. He plays on an iPhone and reads replies on his phone:
keep replies short, lead with the answer, and always say what you checked and what you could not.

## What the game is

A phone web game: closed-course racing on skis on the water, inside a story. Static web app (three.js r128, no
framework), hosted on Netlify from `dist/`, installs to the home screen and plays offline.

- **`/` : Plate One**, the story game (`src/tour/`): a racer's season set in an invented Miami, with a touring calendar,
  people with bonds, trust and agendas, texts, dates, rivals, money, the law, and races at each stop.
- **`/n/` : the 3D Miami** (Gemini's open world, `app/` and `tools/next/`): walkable places (a home loft, the Haulover
  sandbar and a superyacht party deck, Stiltsville, a bay cruise), 42 3D characters who move and gesture, hangouts,
  dinners, and the same story underneath through `window.CITY.api`.
- The racing (`src/game/`) is shared: `core.js` is the physics and AI, `r3.js` the 3D view.
- Side Hustle City (`src/city/`) is the older life sim; `/classic` now redirects to `/`.

## Where it stands

- **Everything is live.** `main` is `8f25169` (PR #18, merged 19 Dec 2026): Gemini's `unified-3d-story` branch plus the
  rehaul plan from `city-v3-a99k5y`. Netlify builds `main` with `npm run build` and serves `dist/`.
- **Story rehaul, Phases A to C, are in.** Blueprint `docs/tour/STORY_REHAUL_V2.md`.
  - A: the world answers back (`src/tour/gossip.js`, `conseq.js`): rumors that spread, lockouts, bans, timed
    ultimatums, people who refuse you; live lines (`netlify/functions/tour-talk.mts`, `src/tour/talk.js`) can act
    against you (walk out, spread a rumor, tip the law, and so on).
  - B: seven Miami districts, three sides (Vos, Boyd, independent), five irreversible gates, race results that fork the
    story, four endings (`src/tour/branch.js`; design in `docs/tour/handoff/phaseB-design.md`).
  - C: trait fields on every person (agenda, gate, turn-on, dealbreaker, rivals, allies) and bolder scenes.
- **Older notes:** `docs/tour/handoff/README.md` (the Phase B/C handover, with the rules), `docs/next/PLAN.md` and
  `DESIGN.md` (the plan to make one game from Plate One and the 3D version).

## Checked at the merge (19 Dec)

- Builds. Node suites green: `tests/branch.mjs` 165, `kernel` 120, `conseq` 442, `api` 44, `love` 141, `packs` 79,
  `world` 68, `k5`-`k8` 49/72/79/60, `packs-fixture/run.mjs` 346, `talk` OK, `npm run -s test:next` (bit-identical replay).
  `node tools/pack-check.mjs --stats`: 0 errors.
- Racing browser test (`npm test`) passes.
- **`tests/tour.mjs` fails one check**: a new video call from Marin covers the screen where the test expects the phone
  button. Most likely the test is stale, not a bug; first job is to update the test (or the scene) and confirm.
- No secrets found in the merged code.

## Not checked

- The 3D Miami at `/n/` in a browser, and anything on a real phone (frame rate, layout, loading the 42 models).
- Whole seasons played by a person. The four endings are proven by tests, not by play.
- Gemini's work was not independently reviewed. It changed `models/people/`, `app/` and `src/game/` freely; the racing
  smoke test and the deterministic replay still pass.
- Live lines and photographs on the deployed site after this merge.

## Commands

`npm run build` (always after editing `src/`), `npm start` (serve on :8000), the suites above one at a time,
`CHROME=/opt/pw-browsers/chromium_headless_shell node tests/tour.mjs` (fixed port, ~90 s, never two at once),
`npm test` (racing), `npm run sim` (races in Node after any change to `core.js`).

## Hard lines (Dustin's standing rules)

- Nothing sexually explicit; nights fade at the door. Everyone in romance or nightlife is 25 or older.
- Yanet is never a lover (family). The player has no mother or father in their life (grandmother Chela raised them).
- The real riders (Vanjae Ramgeet, Vaylon Ramgeet, Garrett Loftin, JJ McLean, Chris Macclugage, Dustin Charrier) race and
  appear in results only, never in a scene, fix or bet. Never invent their stats.
- No real businesses, venues or brands; no "Vice"; no Grand Theft Auto names. Never "jet ski" on screen: ski or hull.
- Place names must pass the pack allow and deny lists (`docs/tour/bible.md`).
- The 988 crisis guard in `tour-talk.mts` stays untouched.
- Photographs and live lines spend Dustin's Netlify credits: don't raise picture budgets, don't start mass generation.
- Logos on some models (Yamaha, Monster, maker names) must come off before any App Store release.

## Waiting on Dustin

- Whether the 3D Miami (`/n/`) should become the main entrance.
- Acceleration retuned to his speed logs (20 to 65 mph).
- The Miami ski as the player's default; the #45 rider models; ski-50 and the trophy (logos to remove, trophy to cut down).
- Remaking the older Miami photographs in the new look (spends credits).

## Git

- Work on a branch and merge to `main` through a pull request; `main` is live.
- No force pushes or history rewrites. Plain-sentence commit messages, no model names in code or commits.
