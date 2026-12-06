# Story rehaul: handover of Phases B and C (6 Dec 2026)

This is for the engineer who takes over the story rehaul from Claude Code. Read `CLAUDE.md` at the repository root
first: its rules apply to you too (Dustin reads replies on his phone; say what you checked and what you could not).

## Where things stand

- Branch `fix-hub3-and-glitches`. Phase A ends at commit `d4721e4`; this folder was added in the commit after it.
  Nothing in `src/`, `tools/`, `tests/` or `netlify/` has changed since `d4721e4`.
- **Phase A is done, reviewed and pushed** (`6c921f5`, `020b486`, `045a6a5`, `d4721e4`; 26 files, +5,218 / -331):
  - `src/tour/gossip.js`: the rumor bus. `S.rumors` (at most 40), `rumorLog`, `rumorTick`, `HOOK.rumorSay`. A rumor
    dies after 21 days.
  - `src/tour/conseq.js`: `CQ()` and `S.cq`; factions `FAC` = vos, boyd, indie (`factionSet`, `factionBetray`);
    lockouts (`lockSet`, `lockLift`, `lockOf`); venue bans (`banSet`, `banAt`); timed demands (`demandAdd`);
    `rollCollision`; `tipHeat`; `conseqTick` at `slotHook(5.9)`. Switches in `T.rules.conseq`; `factionAuto` ships off.
  - Resistance in `folk.js` and `love.js`: pushes that are refused, a locked-out person who turns away.
  - Live lines (`src/tour/talk.js`, `netlify/functions/tour-talk.mts`): people push back, and replies can act:
    `walk_out`, `revoke_access`, `spread_rumor`, `issue_ultimatum`, `tip_heat`, `secret_invite`, `defect_or_betray`.
  - `window.CITY.api` getters in `src/tour/api.js`: `worldState`, `rumors`, `ultimatums`, `lockouts`, `districts`.
    `worldState().activeGate`, `.lockedDistricts`, `.endingReady` and `districts()` return placeholders that Phase B fills.
  - `tests/conseq.mjs` (442 checks). Phase A's own design is `phaseA-design.md` here; its lines on "Phase B" list two
    jobs it left for Phase B: remove the leak dice (`leakRolls` in love.js) and write `betray` on the side choices
    that need it.
- **Phase B is designed, not built.** `phaseB-design.md` is the design, written from three read-only maps of the code
  (`phaseB-maps.md`) and then attacked by two critics (`phaseB-critiques.md`, 39 points with file:line evidence).
  If `phaseB-design.md` says it is the DRAFT, the critics' points were not yet folded in: decide each on the
  evidence before building. `phaseB-beats-map.txt` lists every beat (id, leg/day/slot, fixed or not, flags read and set).
- **Phase C is not started.**

## The task

The blueprint is `docs/tour/STORY_REHAUL_V2.md`. Section 7 has the phases, section 8 the acceptance tests.

- **Phase B**: the seven Miami districts in `src/tour/packs/mia/city.json` (basin, velvet, stage, sandbar, penthouse,
  river, ocean) with access gates, clientele and state-driven encounters; the three faction paths (vos, boyd, indie);
  the five irreversible story gates; race results that fork the story; the four endings; and a graph check in
  `tools/pack-check.mjs` that proves every path reaches an ending. Acceptance: two runs of Miami Act I differ visibly
  (scenes, open and locked districts, who is at Bay 7, Feed headlines).
- **Phase C**: add `agenda`, `gate`, `turnOn`, `dealbreaker`, `rivalOf`, `allyOf` to every person in `mia/people.json`
  and `tr/people.json` (and compile them into `netlify/lib/talkcast.json` in `tools/packs.mjs`); rewrite the named
  arcs, greetings, texts, late-night invites and morning-after scenes in the bolder voice, within the hard lines below.

Suggested build order for Phase B, one step at a time, running the tests and committing after each:

1. Engine: districts and how `go()`, the map and `placeActs` read them; `districts()` and `worldState()` filled; the
   gate records; faction commit wiring; race forks in `src/tour/race.js`; the ending resolver on the existing season end.
2. The checker and old saves: the graph check, the new keys in pack-check's `KEYS` and `classify`, and old-save defaults
   (run them after `S=loadSave()||fresh()` in boot, not inside `loadSave`: critique point 7 / 14).
3. Gates 1 and 2 and the three paths' Act I content; `tests/branch.mjs` with two scripted Act I runs.
4. Gates 3 and 4 and what a named rival says after a win, a head-to-head loss or a DNF.
5. Gate 5, the four endings, the district encounter text, runs to each ending in `tests/branch.mjs`.

## Decisions already made (keep them)

- **Yanet is never a lover.** She is 34, `rom` 0, and Chela's family. The blueprint puts her in Gate 3: leave her out.
- **The player has no mother or father in their life** (grandmother Chela raised them). No line mentions either, dead or
  alive. The blueprint's Boyd line about "your father" is not used.
- **Place names**: every player-visible name must pass the pack's allow and deny lists (`docs/tour/bible.md` around line
  959 for the allow list; line 111 forbids Dinner Key, Little Havana, Little Haiti, Ocean Beach, Starfish Island).
  "Star Island" and "Ocean Drive" are not allowed: use an allowed neighbourhood or an invented venue.
- District ids stay as the blueprint gives them, since the 3D side may read them. Never delete or rename an existing
  place id (beats, schedules and photographs are keyed on them).
- `docs/tour/bible.md` is the canon for facts. Where the blueprint disagrees with it on a fact, follow the bible and keep
  the blueprint's structure. `WRITING.md`, `tone-brief.md` and `romance-brief.md` say how to write.
- Dustin asked for careful usage: one builder at a time, no teams of agents unless he asks.

## Hard lines (no exceptions)

- Nothing sexually explicit, in code, prompts or text. Tension and implication are fine; nights fade at the door.
- Everyone in romance or nightlife is 25 or older; keep the existing age and `romOk` guards.
- The 988 crisis short-circuit in `netlify/functions/tour-talk.mts` stays byte for byte.
- The real roster riders race and appear in results only: they never speak, appear in a scene, or take part in a fix,
  a bet or any drama. Gate 4 (the fixed moto) is about the player's own finish only.
- No real people, businesses, venues, sponsors or brands. No "Vice" in any name. No Grand Theft Auto names or places.
- Never "jet ski" in player-visible text: say ski or hull.

## Fences (another engineer works there; do not touch)

`src/game/core.js`, anything under `models/`, `netlify/functions/tour-art.mts`, anything under `app/`, anything under
`tools/next/`. Before pushing, `git diff --stat d4721e4..HEAD -- app models src/game/core.js netlify/functions/tour-art.mts tools/next`
must print nothing.

## Engine rules

- Every change to the save goes through the same path a tap does (`did1` / `afterScene`), never around it.
- The save only grows. Old saves must load and play on, including one from before Phase A and one from mid-season before
  any gate existed. Do not change the save key.
- New systems are deterministic: no `Math.random` of their own (note `pick` in tour.js is random: pick by index).
- Read paths must not write the save: `WHEN.grudge` goes through `rvOf`, which creates `S.rv[k]` (critique point 1).
- Every faction path must reach one of the four endings; nothing may strand a season.

## Photographs cost Dustin money

Every new panel or place becomes a photograph made on his Netlify credits (about $0.068 each). Stay inside the pack
budgets that pack-check enforces and do not raise them. At `d4721e4`: **mia 1,246 of 1,260 (14 left), tr 798 of 810
(12 left)**. Reuse places, establishing shots and the 70 inserts in `tr/inserts.json`. Report how many pictures you add.

## Tests (all green at d4721e4)

Run one at a time after `node build.mjs` (restore `package-lock.json` with `git checkout` if only it changed):

| Command | Result at d4721e4 |
|---|---|
| `node tests/api.mjs` | 38 / 38 |
| `node tests/conseq.mjs` | 442 / 442 |
| `node tests/talk.mjs` | OK (133 checks) |
| `node tests/kernel.mjs` | 120 / 120 |
| `node tests/love.mjs` | 141 / 141 |
| `node tests/packs.mjs` | 79 / 79 |
| `node tests/world.mjs` | 68 passed, 0 failed |
| `node tests/k5.mjs`, `k6`, `k7`, `k8` | 49, 72, 79, 60 |
| `node tests/packs-fixture/run.mjs` | 330 / 330 |
| `node tools/pack-check.mjs --stats` | 0 errors, 49 warnings |
| `npm run -s test:next` | 8 / 8 |
| `CHROME=/opt/pw-browsers/chromium_headless_shell node tests/tour.mjs` | all passed, 119 checks, about 90 s (fixed port: never two at once) |

`tests/k7.mjs` pins the epilogue order and the end-card labels, and `tr/endings.json` keys (dock, wait, alone, noche,
next) are fixed in pack-check's `KEYS`: the endings work has to change both on purpose. Add `tests/branch.mjs` and a
`test:branch` script in `package.json`.

## Before every push

1. All the tests above green, plus `tests/branch.mjs`; `git status` clean after a build.
2. The fence diff above prints nothing.
3. The 988 crisis block in `tour-talk.mts` is identical to `d4721e4`.
4. The added lines under `src/` and `netlify/` contain no "jet ski", "Vice", "Star Island", "Ocean Drive", and no
   mention of the player's mother or father.
5. No secrets in the diff.
6. The picture count against the budgets.

## Git

- Commit on `fix-hub3-and-glitches`. No force pushes, no rewriting history, no pull request unless Dustin asks.
- Commit messages are plain sentences. Do not put a model name in commits, code or comments.

## Files here

- `README.md`: this.
- `phaseB-design.md`: the Phase B design.
- `phaseB-critiques.md`: two critics' points on the design, with evidence.
- `phaseB-maps.md`: three read-only maps of the calendar, the packs and the tools and tests at `d4721e4`.
- `phaseB-beats-map.txt`: every beat with its slot and flags.
- `phaseA-design.md`: Phase A's design, for what the spine does and what it left for Phase B.
