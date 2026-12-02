# Holeshot: Plate One. Technical spec and build plan

*Version 2.1, 1 December 2026: version 1 with the design review of 1 December 2026 applied, and brought into line with GDD version 2 (its §12 lists what this spec must match) and bible version 1.1. Two people added from Dustin's 3D models on 1 Dec 2026. Written by the lead engineer for the engineers, writers and test agents who build the game. Order of authority: **decisions.md, then GDD.md, then bible.md, then this spec, then the briefs and the engine survey.** GDD version 2 has folded the bible's C1–C16 and this spec's S5 back into itself, so the order no longer undoes them. This spec changes nothing in the design. Where it has to settle something the GDD left open, it says so in §0.3; where GDD v2 and bible 1.1 still disagree, it follows the GDD and lists the point in §8.1. Repo read at HEAD `c5ec402` (one commit past the engine survey's `1f1a19f`: the smoke test and `tools/sim.mjs --grids/--contacts/--line`, which look like the racing audit's package P1). Nothing in the repo was edited.*

---

## 0. Ground rules

### 0.1 What is being built

- **The site root changes, in two merges** (GDD 11, S13). Merge one puts **Holeshot: Plate One** live at a hidden address (`/t/`) while the root still serves today's game; merge two, once Miami's and Doha's pictures are made and Dustin has approved the portraits, switches `holeshotgame.netlify.app/` to Plate One: one racer's season on the Nine Waters World Tour.
- **What it contains:**
  - Miami home legs.
  - Nine race weeks in real towns.
  - A field of twelve: the player, the nine other real roster riders, Camille Roux #11 and Nico Altamar #7.
  - Crime, heat and the law.
  - Romance with castings.
  - Music, fame and sponsors.
  - Every interaction played as a photo cutscene.
  - The racing audit's eighteen packages (decision 13), built into the plan in §7.
- **Free play stays reachable from You:** the five modes, unchanged, with their own saves. The new courses are hidden from free play's course picker (S1).
- **What leaves the build:** The Velvet Mile and Side Hustle City, at merge two. Until then the root serves a frozen copy of today's built site (§1.4). They stay in git history.

### 0.2 Hard rules every package obeys

| Rule | Enforced by |
|---|---|
| **Free play racing is unchanged.** `node tools/sim.mjs` with no flags, and with `--grids 0,3,6,9 --contacts`, prints byte-identical output before and after every non-audit package, compared with the latest audit baseline (§3.10). `node tools/chase.mjs` with no flags is unchanged. Free play's localStorage keys are never written by pro code: `holeshot.tour13`, `garage1`, `racer`, `craft`, `paint`, `site`, `mode`, `o8.*`, `o10.riv`, `o17.q` (`o18.q` and `o18.q2` once RA-15 lands) and `v12.best.*`. | `tests/bridge.mjs`, the sim diff in every racing package's check |
| **The root keeps today's game until merge two.** Until then `dist/` at the root is a byte-for-byte copy of `legacy/`, and nothing rebuilds it (§1.4). | the build's copy check, `npm run build` |
| **Real people.** The nine real riders appear only in data-built lines: the timing strip, results, standings, the weekend card and tickers. They never appear in a line, a scene, a photo prompt or a live line. The player's name (by default Dustin Charrier's, a real person's) never appears in a line about crime (GDD 1.5). | `REALPEOPLE` and `CRIMEME` in pack-check, `tests/art.mjs`, `tests/talk.mjs` |
| **The one cap.** Every story effect on the player's ski goes through `edge` and is capped at **±0.02 in total per moto, summed across the three axes** (top, turn, launch): when \|top\| + \|turn\| + \|launch\| exceeds 0.02, all three are scaled down together. Every story effect on a rival, Nico's fear included, goes through `form` under the same summed cap. This is GDD 5's default until Dustin decides (GDD 11.3 #6); a per-axis cap is one setting, `rules.capMode`. | `clampEdge` in bridge.js, `tests/bridge.mjs` |
| **No restarts.** Retire counts as a DNF. A page killed mid-moto is the one exception (§0.3 S6). | `tests/tour.mjs` |
| **Content line and fence** (GDD 1.4, 1.5; bible 1.4, 1.6). | pack-check (`GTANAME`, `PROMPTBAN`, `REALAGENCY`, `CRIMEME`, tokens, ages, `young` and `shield`, the four-panel cut to black) |
| **Saved data shape changes mean a new key.** Nothing is migrated. | review |
| **Comments are plain sentences about what the code does and why.** House style (CLAUDE.md). | review |

### 0.3 What this spec settles

| # | Settled as | Why |
|---|---|---|
| S1 | **The new courses and the pro data live in a new file, `src/game/courses.js`.** The build joins it straight after `core.js`. `RIVALS`, `RIDERS` and the `W.ev` hooks stay in core.js. **Every new site carries `pro:true`**, and free play's course picker and free play's Tour skip `pro` sites, so free play's screens stay as they are (GDD §3, 9.4); the only visible change in free play is Cayman's name. Showing the new courses in free play is Dustin's call (GDD 11.3 #8): if he wants them, the flag is dropped, the smoke baseline is updated and the picker is checked at 390 px. | `tools/sim.mjs` reads only core.js and loops over every `SITES` entry. Courses appended inside core.js would change its default output. Kept in courses.js, the default sim is byte-identical. `sim --pro` reads both files. `SITES.push` alone would have added seven courses to free play's picker. |
| S2 | **In pro mode the player's ski is the class build:** every part at level 3 (GP, the old Open), no setup trades, no garage wear. Everything else is story `edge`. The racing garage tab is hidden in pro. **Parts are story items from one table**, `tour.json` `rules.parts` (GDD 5.8, bible 2.10): each part gives **+0.005 on one axis, or wear 25% slower**, for the rest of the season, inside the one cap; the edge sheet lists them. Bay 7 sells service, parts and repairs as story items. | Engine parts, setup and wear move the ski by up to 6% each. That breaks the GDD's one cap (5.0) and makes parity with the field impossible to tune. Without the table, Halyard's $3,000 credit, the parts slots and Anil's card would buy nothing. |
| S3 | **In pro mode the story pays the purse.** The racing side runs with `HX.purse=0`. | GDD 3 has its own purse tables. |
| S4 | **A pro weekend is split across visits.** Moto 1 runs, then the story plays the pits, press, Saturday night and race morning, then the story opens moto 2. Mid-weekend state lives in the racing save (`pro.ptour1`) and is reported by `HS.report`. | GDD 4.5 puts four story seams between the motos. |
| S5 | **A fly-out partner arrives on wd4 Evening** (Thursday). GDD v2 5.4 now says the same; bible 6.2's "Flew in Friday" must read Thursday evening. | Friday has no free slot (GDD 4.2), so a "Friday arrival" could never be met as a promise. |
| S6 | **A page killed mid-moto restarts that moto from the grid**, with one line: "The race was interrupted. Back to the grid." It is counted in `S.irq`. A page killed between the flag and the story's `done` is repaired from `HS.report`, as the GDD says. | iOS kills backgrounded PWAs. A DNF for a phone call is unfair. **Dustin can veto this** (§8). |
| S7 | **Presence by anchor hour** (GDD 4.1, bible 1.11). A schedule row `[place, from, to, rule]` puts the person there in a slot when its hours **cover the slot's anchor hour**: 8 (Morning), 13 (Afternoon), 18 (Evening) or 22 (Night); `from` is inclusive, `to` exclusive, and hours run past 24 after midnight. When several rows cover it, a row with any rule key (`leg`, `wd`, `d`, `dow`, `when`) beats a row with none; among rows of the same kind the first listed wins. pack-check warns about any row that can never be chosen. | Version 1's "first overlapping row wins" let a broad first row hide every specific row below it: Rory never at `@eat`, Yanet never at Bay 7 on Fridays, Ronny never there in the evening, Nadège never at the boat show, Vos never at his own party, Boyd at the stilt house even at R8 and R9, Rafael never in the R8 grandstand. |
| S8 | **A town's Sunday resolution is one `var` group per band**, and its panels carry text variants (`v`) keyed on Camille and Nico ahead or behind. | Writing 5 bands × 4 rival combinations as 20 separate beats wastes photographs. Variants change words, not shots (GDD 8.1). |
| S9 | **Picture approval lives on the server.** Pins are written by `POST /api/tour-art-pin`, guarded by `HS_PIN_TOKEN`. Dustin types the token once in You. A committed `pins.json` is exported for tests. | Pins are made on the live site between merge one and merge two (§7 P4). Approvals must not need a deploy each. |
| S10 | **A wrong casting is never shown** (GDD 5.4, 8.5). Every picture with a two-casting person in it exists per casting combination. Each combination's chain of panels starts from **its own establishing shot**, made from the place and that casting's anchors, and its later panels are made from that shot; nothing is ever an edit of another casting's picture. When the combination a panel needs has no picture yet, the panel shows **the place photograph with face chips**, never another casting's picture. | Mixed casting combinations are possible after a change in You. An edit of the designed casting's shot would keep the wrong face. |
| S11 | **The `window.CITYON` and `window.CITY` names stay** as the contract between the racing page and the story layer. The host element is renamed `#tour`. | No churn in shell.js's frame loop and key handler. |
| S12 | **Run results use the fence's card words.** run.js's "Busted", "Delivered" and "Got away" become **Made it**, **Lost them**, **Cargo gone** and **Pinched**. "Harbor Patrol" becomes "Marine patrol". | The GTA fence (GDD 1.4). |
| S13 | **Two merges** (GDD 11). **Merge one** builds Plate One into `dist/t/` (its own page, scripts, packs, service worker scoped to `/t/`, and manifest), while `dist/` at the root is a copy of `legacy/`, today's built site frozen at E0. The hidden address Dustin is given is **`/t/`**; GDD 11's `/?tour=1` is forwarded there by a Netlify redirect, but the root's old service worker can answer `/?tour=1` from its cache, so `/t/` is the link that always works. **Merge two** builds Plate One at the root and removes `legacy/`. Whether merge two waits for the name search and the native-speaker checks is Dustin's call (GDD 11.3 #5). | Pictures can only be made on the live site, and nothing that uses a portrait is made until Dustin has pinned it. A single "merge = launch" would greet the first players with drawn stand-ins almost everywhere. A strict reading of decision 12; Dustin confirms. |
| S14 | **During merge one the tour's server functions have their own paths:** `/api/tour-art` (and `/api/tour-art/<tag>/<key>`), `/api/tour-art-make`, `/api/tour-art-pin`, `/api/tour-talk`, `/api/tour-life`, and the scheduled `tour-art-fill`. Today's `/api/art`, `/api/art-make`, `art-fill`, `/api/talk` and `/api/vegas-life` keep running unchanged for the root, and merge two deletes them. The tour's paths stay after merge two, so nothing is renamed at the switch. | The root's game still calls the old endpoints until merge two; rewriting them in place would break its photographs, live lines and cloud save. |
| S15 | **A picture's key never hashes words.** Every photographed panel carries a writer's **`shot`** (what the picture shows, at most about 25 words). A story panel's key hashes the scene id, the panel's index, its place (`bg`, roles resolved), its light, its people with their castings, and `shot`; never `cap`, `say` or `v`. The image model is sent `shot`, not the narration (GDD 8.5). | Version 1 hashed the caption, so every typo fix, speaker correction or tuning pass after launch would have made new keys, and the filler, running every minute with no daily cap, would have paid for them again. |
| S16 | **`young` and `shield` replace version 1's `minor`.** `young` is set for anyone under 25: never romanceable, never flirted with (written or live). `shield` names topics a person is kept out of by name; Varga Lili (21, U23 class) has `shield:["romance","nightlife","betting","crime"]`. | Everyone in the game is an adult; "minor" misread 21–24-year-olds. The bible keeps Lili out of those topics by name, not by age (bible 1.4, C22). |
| S17 | **`@shop` is an engine role**, not declared by towns: `bay7` in Miami, `hauler` on US road legs (R4, R9), `box` (the pit container) on every leg abroad. | Rory sleeps "in the hauler" everywhere in version 1, but the hauler exists only in the US (GDD 4.4, bible C18). |

---

## 1. Architecture and file layout

### 1.1 How the pieces fit

```
dist/        merge one: legacy/ copied as is (today's game at the root) + dist/t/ (Plate One). Merge two: Plate One at dist/.
index.html   #tour host (shadow root from <template id="tourT">), the race canvas and plates as today
  js/three.min.js, js/GLTFLoader.js        unchanged, pinned r128
  js/game.js    the racing engine: core.js + courses.js + shell.js(//@tele //@draw //@arcade //@r3 //@pro3 //@party //@run //@bridge)
                exposes window.HS; obeys window.CITYON
  js/tour.js    the story: src/tour/tour.js with its parts joined at //@ lines; one closure; talks to HS only
  packs/tr.json, mia.json, doh.json ... hav.json   content, fetched on arrival, precached by the service worker
  packs/epi.json   always loaded: every person's dock, epi and follow blocks (§4.4)
  sw.js         offline cache; pictures in cache tour-art-1 (the same name at /t/ and at the root, so pictures carry over)
netlify/functions  new: tour-art.mts (serve + ?c=), tour-artmake.mts, tour-art-fill.mts, tour-art-pin.mts, tour-talk.mts
                   unchanged until merge two, then deleted: art.mts, artmake.mts, art-fill.mts, talk.mts
netlify/server     index.ts -> /api/tour-life (new) beside /api/vegas-life (deleted at merge two)
netlify/lib        art.mts (shared machinery; today's tables stay until merge two), tourart.mts (the tour catalog and prompt
                   composition), catalog/<c>.json (built), catalog/index.json, talkcast.json (built)
```

### 1.2 Racing side: `src/game/`

| File | Status | Owner WP | What changes |
|---|---|---|---|
| `core.js` | edit, in regions | the audit's RA-4, RA-11, RA-9, RA-5, then R1, then RA-17, then R5, then RA-14, RA-16 (if wanted), RA-18 (§7) | **R1:** `RIVALS`, `RIDERS`, `RIDER_ID`, `makeSki` reads `RIDERS`, `gridUp(W,pr,pc,pace,pm,rm,order,o)` with optional `o={field,grid12,form,fear,aggr}`, `W.ev` pushes (including the hard landing, §3.1), and `aggr` and `fear` in `aiDrive`/`makeSki` (absent means untouched). **R5:** patrol spin-out (`s.spin`), the boat hunter, `chaseStep` shake and cap. **RA:** the audit packages that touch core.js, each in its own region (§7). |
| `courses.js` | **new** | R4 | `SITES.push(...)` for `harbour`, `olbia`, `quarry`, `jomtien`, `toba`, `basin` and `stpete`, each with `pro:true` (S1) and an RA-17 `start`. Also `PRO_TOUR`, `PRO_HOME`, `VARIANTS`, `variant(site,cond)`, `QREF` (reference lap times, written by `sim --qref`) and `PRO_PTS`. |
| `shell.js` | edit | E0 (markers only), then the audit's shell.js packages and R2 in the order of §7 | **E0:** marker lines `//@tele` and `//@pro3`. **RA:** the start, sound, timing, grid draw and countback, Auto by seconds, the quality governor and engine sounds (§7). **R2:** the pro season object, modes `quali`, `practice` and `duel`, the split weekend, `HS.forfeit`, the player's display override `ME`, `who(ri)` names, a 12-row board, pro payouts off, ceremonies off in pro, edge and form applied in `reset()`, `variant()` in `loadSite`, the course picker skipping `pro` sites, standings on countback (RA-13), and Auto pace by RA-12's rule once a weekend, not moved by a weekend with a throw band, a forfeit or a retirement. |
| `bridge.js` | rewrite | RA-3 (its sound lines), then R2 | The `HS` API in §3.5. `vegasEdition` and `cityRival` are removed. `PKEY` uses `HX.prefix`. `clampEdge` applies the summed cap (§0.2). |
| `tele.js` | **new** | R3 (E0 stub) | Timing points, passes, incidents, the moto and weekend reports (§3.6), crash rescues and the hard crash, throw evaluation, and the "Passed Nico" flashes. |
| `draw.js` | edit | RA-14 (optional 2D chevrons), then R6 | Marked-rival tags (always on, in hull colours), the rival gap line, and the throw-band chip in `hudOverlay`. |
| `r3.js` | edit | E0 (hook lines), then RA-6, RA-7, RA-14, then R6 | **E0:** `g3Site` reads `site.flora` and calls `g3Extra(S,P)` if it is defined. `g3Skis` calls `g3BoatGeo2(s)` when `s.boat`. **R6:** `g3Tag` for marked rivals, rider gear colours (`s.gear`), the creation turntable `g3Preview`, and the audit's note that every rigged rider has `frustumCulled=false` (twelve riders make it worse: R6 measures it and culls riders by their skis' bounds if the phone needs it). |
| `pro3.js` | **new** | R4 | Palettes for the new courses (`PAL3.harbour` and the rest), `g3Extra` scenery (quay walls, the Basin grandstand, Batak roofs, the quarry's poplars), night lighting `g3Night(on)`. |
| `party.js` | edit | R6 | Names through `who(ri)`, never `RACERS[ri]`. |
| `run.js` | edit | R5 | The run cap, shakes, the boat and its spotlight cone (drawn in `runOverlay`), night runs, and the fence's result words (S12). |
| `arcade.js` | unchanged | | |

### 1.3 Story side: `src/tour/` (one closure, built to `dist/js/tour.js`)

Every file below is joined into `tour.js` at its `//@name` line, in the order listed. They all share one scope. Sizes are rough targets. "Lifted from" names the source to copy and clean. Nothing is shared with `src/city` at runtime.

| File | Owner WP | Lifted from | Responsibility |
|---|---|---|---|
| `tour.js` | K1 | city.js L6–108, L589–661 (shape only) | The shadow root, `S`, `fresh()`, `save()`, `modal()`/`draw()`, `render()`, the click router, `did1()`, the 18+ gate, `window.CITY` and `CITYON`, the `//@` join lines. About 250 lines. |
| `clock.js` | K1 | city.js L116–169 (tick, dawn, morning, newDay) | Days (`dn`), slots, `slotStart`/`slotEnd`, morning and night hooks (`DAY_HOOKS`, `SLOT_HOOKS`), and the morning recap. About 200 lines. |
| `events.js` | K1 | city.js `EV`, `pq`, the pend loop | The `S.pend` queue (split at the first `:`) and event kinds (§4.10). About 120 lines. |
| `folk.js` | K1 | folk.js | `whenOk`/`fxDo` with the vocabulary in §2.7–2.8, `choiceOf`, greetings, chats, beats with `var`/`pri`/`ev`, hosts with their parts (`in`) and hubs (`hub`), dates, texts, calls, street, `follow` blocks, and `epi`. About 650 lines. |
| `tokens.js` | K3 | new | `{he:k}` and the other pronoun tokens, `{me}`, `{place}` and the other player tokens, and `esc`. About 80 lines. |
| `people.js` | K3 | city.js `mkp`, bond/trust/scar/meet/stage/rem/gossip | People records, castings, `inTown`, `where`, `present`, and schedules from data. About 200 lines. |
| `love.js` | K3 | new (romance brief 2–7) | Spark, jealousy and worry, states, modifiers, gates, the tones table, secrets and leaks, confrontation, the contact clock, the bid ledger, homecomings, ultimatums, `wait` clocks, and straying by neglect. About 450 lines. |
| `road.js` | K2 | new | The calendar from `tour.json`, legs, `packIn`/`packOut` (with what stays loaded, §4.4), `epi.json`, guest loads at R9 and the epilogue, departure, flights, gaps, lodging, freight or rental, fly-outs, `@role` and `@shop` resolution, and `legCheck`. About 400 lines. |
| `race.js` | K5 | city.js `enterRace`/`raceDone` (shape) | Race-week seams (GDD 4.5), the worth card, `edgeFor()`, qualifying, the moto and weekend calls to `HS`, `HS.forfeit`, purses and claims, the kiss for luck, the podium (Champagne), the press conference, the standings card, the med tent, special weekends (Cayman, Havasu's post-race hub before the dock, the home round), the throw (GDD 6.5) and bets. About 520 lines. |
| `rivals.js` | K5 | new | `S.rv` grudge and respect, head-to-head, report-driven updates (GDD 6.4), `form`, `aggr` against you, the Tour tab cards, and Havasu gestures. About 200 lines. |
| `money.js` | K6 | new | Clean (the HS wallet) and dirty money, costs, Rory's share, washing, Boyd's debt, the roof clock, Bay 7 rent, and Bank. About 200 lines. |
| `law.js` | K6 | street.js (`lawFor` idea) | Heat, light bars, local heat, the hull description, the case, `lawFor`, runs from `<c>/runs.json`, raids, warrants, Pinched, Lionel, impound, and Brito's pit visits. About 320 lines. |
| `fame.js` | K6 | hustle.js `clip`/`post` | Followers, clips, viral rolls, thresholds, the feed, press headlines, *Wake Line*, and the Morning Tide radio. About 220 lines. |
| `music.js` | K6 | new | The studio, tracks, release and streams, shows, the label, and the opening slot. About 180 lines. |
| `sponsor.js` | K6 | hustle.js `SPON` (shape) | The four sponsors, sponsor mood, clauses (VOS's clause 14 and the chrome wrap from `rules.sponsors`), payments, the review, contingency claims, and the Northwake offer. About 200 lines. |
| `tap.js` | K6 | world.js `tapGame` L33–90 | The tap-on-the-beat game as a cut panel, with the window adjusted by Flow and mood. About 90 lines. |
| `cut.js` | K4 | cut.js `cut`, `picHTML`, `cineHead`, `panelText` | The cutscene player (§4.11): panel kinds, the layout with the photo taking the height the text bands leave, the backlog, Skip, hold-to-fast-forward, resume, and late pictures. About 300 lines. |
| `ui.js` | K4 | ui.js `snap`/`deltas`/`toast`/`goals`/views | The top bar (each meter shown from the first time it matters), five tabs (Here, Map, Tour, People, You), "Skip to …" the next fixed beat, the Next line, toasts, the morning recap card, and sounds. About 480 lines. |
| `phone.js` | K4 | ui.js `phoneView` | Messages, Calls, Feed, Radio, Bank, Burner and Lionel. Calls ring through `cut`. About 250 lines. |
| `map.js` | K4 | ui.js `mapView` (idea) | The town map from `city.json` `map`, and the Tour route. About 180 lines. |
| `kinds.js` | K4 | art.js `scene()` (pattern) | Drawn stand-ins per place kind and travel set, and `faceStub` (initials on the pack accent). About 300 lines. |
| `photo.js` | P3 | photo.js | `ART`, the manifest with `?c=`, asking, kits, castings (per-casting pictures and the place-photo fallback, S10), the 3:4 sizes, face anchors, the wall, and approve and reject (with the pin token). About 320 lines. |
| `create.js` | K7 | new | The tour entry form (GDD 2.1), `HS.racer`, and `HS.preview`. About 200 lines. |
| `open.js` | K7 | new | The first ten minutes (GDD 2.2): the gate, the flash-forward run on the matte-black prologue ski, creation, "Last October", the dawn match race, Bay 7, the first choice, Sunday at Chela's, and the hook. About 150 lines; mostly sequencing of pack beats. |
| `epi.js` | K7 | city.js `verdict`/`epi` (shape) | The four axes, the End of the Dock (from `epi.json`, after Havasu's post-race hub), Noche Buena, the cards, and next season's first text. About 200 lines. |
| `talk.js` | K8 | talk.js | Live lines to `/api/tour-talk`: the body gains `c`, `cast` and `remote`; flags come from the pack and the tour. About 70 lines. |
| `cloud.js` | K8 | src/vegas/save.js | The `/api/tour-life` backup of `tour1` and `holeshot.pro.*`. About 50 lines. |
| `tour.html`, `tour.css` | K4 | city.html, city.css | Markup and styles. The accent is `var(--accent)` from the pack. |

**Packs** live in `src/tour/packs/` (§2). They are compiled by `tools/packs.mjs` and never joined into `tour.js`.

### 1.4 Build, page, service worker

`build.mjs` (owned by E0, extended by D1). Netlify runs it on every deploy (`npm run build`, publish `dist`), so the layout below is what goes live.

0. **The frozen root (merge one only).** E0 copies today's built `dist/` once into `legacy/` (committed), exactly as it is live at that moment. Until merge two, the build copies `legacy/**` into `dist/` unchanged and then checks that every root file is byte-identical to `legacy/`; Plate One is built into `dist/t/`. Nothing in `legacy/` is ever rebuilt or edited. At merge two (M2, §7) the copy step is deleted, `legacy/` with it, and steps 1–6 write to `dist/` itself.
1. **Game.** `core.js`, then `courses.js`, then `shell.js` with markers inserted: `tele`, `draw`, `arcade`, `r3`, `pro3`, `party`, `run` and `bridge`. The `--test` hooks are kept, plus `tele` (the last reports), `book(order,out)` and `pro()` (the pro season object). Parse with `new Function` as today.
2. **Story.** `src/tour/tour.js` with each part inserted at its `//@name`. A line `/*@packv*/null` gets `{c: hash}` for every pack. Parse-check.
3. **Packs.** `tools/packs.mjs` exports `compile()`, which:
   - reads `src/tour/packs`;
   - runs `pack-check`, and stops the build on any error;
   - stamps picture keys from `shot`, place, light and cast, never from words (S15, §5.3);
   - compiles every person's `dock`, `epi` and `follow` blocks, and `tr/endings.json`, into `packs/epi.json` (always loaded, §4.4);
   - writes `packs/<c>.json` (hashed `v`), `netlify/lib/catalog/<c>.json`, `netlify/lib/catalog/index.json` and `netlify/lib/talkcast.json`;
   - prints picture counts per pack, the new tags since the last build, and the dollar estimate.
4. **Page.** `src/index.html`:
   - `#city` becomes `#tour`, and `<template id="tourT">` takes `/*@tourcss*/` and `<!--@tour-->`;
   - `js/city.js` becomes `js/tour.js`;
   - the title becomes `Holeshot: Plate One` (pending Dustin's trademark search, GDD 11.3);
   - the meta description says "ski" and never "jet ski";
   - `#toCity` reads "Back to the tour".
   - During merge one the page lives at `/t/`: its manifest says `start_url` and `scope` `/t/` and names it "Plate One (preview)", and it loads `models/` and the pinned three.js from the root by absolute path (the same files).
5. **No longer built** (their output survives in `legacy/` until merge two):
   - the Vegas rewrite (L57–78) and the `vegasText` import;
   - the `src/city` join;
   - the `cast-references` and `cast-portraits` copies;
   - `classic.html`. Tests open the tour's address: `/t/` until merge two, then `/`.
6. **Service worker** (`src/sw.js`):
   - `FILES` includes `packs/*.json` and `packs/epi.json`;
   - pictures go in the cache `tour-art-1` at `/t/` and at the root alike, so pictures cached during the preview carry over to the launch;
   - the art route is `/api/tour-art/` (S14);
   - **during merge one** the worker at `/t/` has scope `/t/`, its file cache is named `t-files-<hash>`, and its activate deletes only older `t-files-` caches: it never touches the root game's caches (both games share the origin's cache storage). **At merge two** the root worker's activate deletes every cache except its own and `tour-art-1`, and `/t/sw.js` becomes a stub that deletes `t-files-` caches and unregisters itself;
   - new: a message `{prune:c, keep:[key..]}` deletes cached pictures whose key starts with `c-`, except `mia-`, `tr-` and the keys in `keep` (the pictures of a follower, of anyone holding `hv_<id>`, and of `epi.json`, §4.4). `road.js` sends it on leaving a race town.
7. **Netlify config:** during merge one, `/?tour=1` redirects to `/t/` (a forced 302 matched on the `tour` query parameter); at merge two, `/t/*` and `/?tour=1` redirect to `/` (301).
8. **`package.json` scripts:** `build`, `start`, `sim`, `sim:pro`, `test` (smoke), `test:bridge`, `test:tour`, `test:season`, `test:story`, `test:packs`, `test:lines` (runs `pack-check --stats`), `test:talk`, `test:art`, `test:photo` and `model`. Until merge two, today's server tests stay as `test:art:old` and `test:talk:old` (the old functions still run). Removed: `test:city` and `test:vegas` (their sources are no longer built; the frozen root is not rebuilt, so there is nothing for them to test).

### 1.5 What leaves the build (it stays in git)

At E0, when the build stops building them (their built output lives on in `legacy/` until merge two):

- **Story code:** `src/city/**`, including `lines/`, `cast.json`, `portraits/` and `references/`. The files stay in the tree until merge two, because today's server functions read from them.
- **The Vegas edition:** `src/vegas/**`, likewise kept in the tree until merge two.
- **Tests:** `tests/city.mjs`, `tests/vegas.mjs`, `tests/vegas-save.mjs`, `tests/getaway.mjs` and `tests/nightlife.mjs`.
- **Tools:** `tools/lines-check.mjs`, replaced by `tools/pack-check.mjs`.

At merge two (M2), when the root switches:

- `legacy/`, `src/city/**` and `src/vegas/**`.
- **Server:**
  - `netlify/lib/scenes.json`, replaced by `catalog/`.
  - The literal tables in `netlify/lib/art.mts`: `WORLD`, `PLACES`, `PEOPLE`, `TALK`, `vegasLocations`, the stage shots, `LEGACY_SCENE_SUFFIX` and `vegasText`.
  - The functions `art.mts`, `artmake.mts`, `art-fill.mts` and `talk.mts`, and their old tests.
  - `/api/vegas-life`. The `vegas_lives` table and its data stay in the database untouched, and the old Blobs store `art` is left as it is.
- **Old saves:** players' `shc`, `vegas.life` and `holeshot.velvet.*` saves stay in their browsers. On first run at the root, `tour.js` removes only `shc.art` (a cache).

### 1.6 Server

Today's functions keep running unchanged for the root until merge two (S14). Everything below is new or additive.

| File | Owner WP | Change |
|---|---|---|
| `netlify/lib/art.mts` | P1 | **Keeps the machinery,** now taking its configuration as arguments (store name, catalog, `VER`, daily-cap default) so today's functions call it exactly as before: `tagOf`, `make`, locks, strikes, `changeSpent`, `manifest`, `fetchImg`, `imageGenerator` and `makeAll`. **New, used only by the tour:** `Spec.ar` adds `"3:4"`; `pinned()` and the refusal of unpinned references; `nextPhoto` order (§5.6); `manifest(c)` scoped to a pack. `tests/art-old.mjs` (today's `tests/art.mjs`) proves the old configuration is untouched. |
| `netlify/lib/tourart.mts` | **new**, P1 | The tour's configuration: the catalog composed from `catalog/*.json` (§5.3–5.4), the store `tour-art`, `VER="t1"`, `dailyCap` default **0**, and prompt composition from `shot` (S15). |
| `netlify/functions/tour-art.mts` | **new**, P2 | `GET /api/tour-art?c=<c>` returns `ready` and `rest` for `<c>`, `tr`, `mia` and `epi` only, and writes `want/<c>` at most every 10 minutes; `GET /api/tour-art/<tag>/<key>` serves a picture. The store is `tour-art`. |
| `netlify/functions/tour-artmake.mts` | **new**, P2 | `POST /api/tour-art-make {key}`, a background function. The store is `tour-art`. A key must be in the catalog, as today. |
| `netlify/functions/tour-art-fill.mts` | **new**, P2 | Schedule `* * * * *` (fallback `*/3`, §8). It sends up to `HS_ART_FILL` requests per tick (default 2), and skips the tick while more than `HS_ART_FILL_BUSY` (default 4) pictures are being made, so players' on-screen asks come first. It never sends lazy keys (§5.3). Today's `art-fill.mts` (every 3 minutes, today's catalog) is left alone. |
| `netlify/functions/tour-art-pin.mts` | **new**, P2 | `POST /api/tour-art-pin {key, tag, ok:true\|false, note}` with header `x-pin-token`. The token must equal `HS_PIN_TOKEN`, compared in constant time. It writes `pin/<key>` = tag, or `reject/<key>` = note. `GET` lists pins and rejects. Rate-limited. |
| `netlify/functions/tour-talk.mts` | **new**, S1 | `/api/tour-talk`, built from today's `talk.mts`. The cast comes from `talkcast.json` by `c`. The body takes `c`, `cast` (`m`/`w`), `remote`, `state` (0–8), `spark` (shown as a word), `jl`, `wo` and `cold` mood. `at` takes up to 12 characters. Also: the 988 exception (§4.15), the romance and violence rules in the system prompt, the `young` and `shield` refusals, and no Vegas branch. `HS_TALK=off` and `HS_TALK_MODEL` apply to both talk functions. |
| `netlify/server/index.ts` | S1 | Adds `/api/tour-life` beside `/api/vegas-life`: cookie `__Host-tour`, table `tour_lives` (a new drizzle migration, and `tourLives` in `db/schema.ts`). Keys allowed: `tour1` and `/^holeshot\.pro\.[\w.]+$/`. Limit 600 KB. Same conflict rule (409). Merge two removes the `/api/vegas-life` route. |

---

## 2. Data formats

### 2.1 Folders

```
src/tour/packs/
  tour.json                 calendar, week templates, rules and numbers, look, bans, budgets (not a pack)
  tr/   people.json  lines/<id>.json  sets.json  press.json  wakeline.json  inserts.json  endings.json
  mia/  city.json  people.json  lines/<id>.json  street.json  radio.json  plans.json  runs.json
  doh/ pat/ cay/ dab/ olb/ gyr/ tob/ hav/   city.json  people.json  lines/<id>.json  street.json
  dab/ hav/                 runs.json as well (the US towns' runs; a crime:false pack has none)
```

- **Pack codes:** `^[a-z]{2,3}$`.
- **Ids:** follow bible 1.1. Person ids are unique across all packs. Reserved ids are refused: the roster's names and surnames, and `you`, `me`, `player`.
- **Flags:** a pack code or a `tr` person's id, then `_` (bible 1.1). Two engine forms are also allowed: `<pack>_<id>_met` (set by the engine the first time you speak with someone) and `hv_<id>` (a town heart's "see you at Havasu", set by that heart's beats).
- **Place ids** are unique within their pack, and never a travel-set id or a person id.
- **`tr/endings.json`** (C14) holds the shared ending frames: the dock frame, the Noche Buena frames and next season's texts, plus `wait` (one `{scene, ch}` played after the waiting person's dock panels; each choice carries exactly one of `walk:true`, `turn:true` (the next-highest claim with a dock block, whose dock panels then play) or `alone:true`, keys valid only there) and `alone` (beats for nobody waiting, or the alone choice: the first whose `when` holds plays, the last has none). No ♥ choice and no kiss or night panel in `dock`, `wait` or `alone` (LIMIT, BLACK). `noche`, `next`, `wait` and `alone` may name the people of any pack, and flags set in `alone` count as set for `noche` (added 1 Dec 2026). The kernel's stand-in plays `wait` and treats every choice as walk until epi.js (K7). The compiled `packs/epi.json` is built from it and from every person's `dock`, `epi` and `follow` blocks; writers never edit `epi.json`.

### 2.2 `tour.json`

The calendar, the shape of every week, and every number the systems read. Tuning a number is a data change, not a code change.

```json
{
  "v": 1,
  "epoch": "2026-11-01",
  "slots": [["m","Morning",8],["a","Afternoon",13],["e","Evening",18],["n","Night",22]],
  "legs": [
    {"id":"L0","c":"mia","from":"2026-11-01","days":5,"kind":"home","week":"miami","depart":{"wd":6,"slot":"m"},"next":"R1","gap":"Seventeen days."},
    {"id":"R1","c":"doh","from":"2026-11-23","days":7,"kind":"race","stop":0,"week":"std","heat":"none",
     "freight":5200,"rental":3400,"lodge":["crewmotel","teamhotel","niceplace"],"limit":"restraint","gap":"Three weeks."},
    {"id":"L2","c":"mia","from":"2026-12-20","days":5,"kind":"home","week":"miami","depart":{"date":"2027-01-10","slot":"m"},"gap":"Two weeks."},
    {"id":"R3","c":"cay","from":"2027-03-23","days":7,"kind":"race","stop":2,"week":"cayman","freight":1900,"heat":"none"},
    {"id":"R4","c":"dab","from":"2027-04-19","days":7,"kind":"race","stop":3,"week":"std","heat":"local","freight":600,"lodge":["hauler"]},
    {"id":"R8","c":"mia","from":"2027-09-13","days":7,"kind":"race","stop":7,"week":"homeround","heat":"miami","freight":0},
    {"id":"R9","c":"hav","from":"2027-10-04","days":7,"kind":"race","stop":8,"week":"havasu","heat":"local","freight":1400,"lodge":["hauler"]},
    {"id":"EPI","c":"mia","from":"2027-12-24","days":1,"kind":"epi"}
  ],
  "weeks": {
    "std":       {"1m":"!arrive","1a":"ride","2m":"dawn","3a":"!turn","4a":"!duel","4n":"!twist","5m":"meeting","5a":"quali","5e":"hosp",
                  "5n":"!set","6m":"pre","6a":"moto1","6e":"press","7m":"morning","7a":"moto2","7e":"!resolve"},
    "cayman":    {"1m":"!arrive","1a":"ride","2m":"dawn","3a":"!turn","4a":"!duel","4n":"!twist","5m":"meeting","5a":"practice","5e":"hosp",
                  "6m":"!camp","6a":"!forecast","6n":"!set","7m":"morning","7a":"moto","7e":"!resolve"},
    "havasu":    {"1m":"!arrive","1a":"ride","2m":"dawn","3a":"!turn","4m":"!duel","4a":"crown","4n":"!twist","5m":"meeting","5a":"quali",
                  "5e":"hosp","5n":"!set","6m":"moto3","6a":"between","6e":"press","7m":"morning","7a":"moto4","7e":"!enddock"},
    "homeround": {"1m":"!arrive","1a":"bay7","2a":"!vote","4a":"!shutters","4n":"!storm","5m":"meeting","5a":"quali","5e":"!feast",
                  "5n":"!summons","6m":"pre","6a":"moto1","6e":"press","7m":"morning","7a":"moto2","7e":"!resolve","7n":"!depart"},
    "miami":     {"1m":"!arrive","1a":"bay7","2m":"!hap","5a":"depart"}
  },
  "roles": ["stay","pits","eat","bar","beach","water","work","party"],
  "lodging": {"crewmotel":{"night":90,"en":50,"leak":0},"teamhotel":{"night":220,"en":60,"leak":0.2,"rivalScene":1},
              "niceplace":{"night":450,"en":70,"leakx":0.5,"dateSp":3},"hauler":{"night":0,"en":50},"home":{"night":0,"en":70}},
  "rules": {"purse":{"std":[6000,4200,3200,2400,1900,1600,1300,1100,900,700,550,400],"motoWin":500,"island":[10000,6000,4000],
                     "x":{"R8":1.5,"R9":1.5},"crown":12000,"season":[25000,12000,6000]},
            "costs":{"bay7":950,"living":200,"entry":450,"share":0.15,"service":[350,900],"physio":600,"respray":1800,
                     "flyout":{"dom":450,"car":700,"far":1600}},
            "start":{"cash":6200,"fol":2400,"spm":50},
            "heat":{"bars":[20,40,60,80,95],"decay":{"miami":3,"miami3":1,"away":2},"night":10,"day":20,"shake":4,"clip":12},
            "love":{"gates":{"flirt":[28,15],"ask":[35,35],"kiss":45,"night":[55,40],"talk":[60,50,40,3],"keys":[80,70]},
                    "contact":{"nag":4,"end":10},"bids":[0.8,0.5,0.3],"leakCap":0.4},
            "energy":{"bands":[60,30],"pen":[0.01,0.02]},"wear":{"moto":8,"rough":6,"rescue":5,"slow":60,"bad":85},
            "skills":{"xp":[30,80,150,250,400]},"edgeCap":0.02,"capMode":"sum",
            "bet":{"stake":10000,"odds":{"top3":[1.2,3],"win":[2,12]},"cap":40000},
            "band":{"fee":[10000,40000],"miss":1.5},
            "parts":{"pump":{"launch":0.005},"grate":{"wear":0.75},"...":"one row per part: one axis +0.005, or wear 0.75"},
            "sponsors":{"vos":{"sign":15000,"round":2500,"moot":"R6",
                               "wrap":{"hull":"#d4d9df","trim":"#14171a","slash":"#19c3b1","plate":"#d4d9df","num":"#14171a"},
                               "c14":{"bars":2,"first":{"withhold":"round","spm":-10},"second":{"end":true,"claw":15000}}},
                        "...":"halyard, lumen, fathom as GDD 5.7"},
            "runs":{"night":1,"leg":3}},
  "sets": ["gate","plane","crewmotel","teamhotel","niceplace","hallway","hauler","box","truckcab","meeting","techbay","pontoon","medtent"],
  "budget": {"tr":1050,"mia":1125,"town":230,"hav":260},
  "look": {"place":"...","portrait":"...","cut":"...","eyes":"...","guard":"..."},
  "crimeTags": ["throw","throwreview","run","desc","heat","case","raid","pinched"],
  "en": ["holeshot","moto","sponsons","..."],
  "ban": {"gta":["Grand Theft Auto","GTA","Vice City","Leonida","..."],"prompt":["sexy","sultry","..."],"agency":["Miami-Dade","Coast Guard","FWC","CBP","DEA","..."],
          "crime":["cocaine","kilo","smuggle","..."],"endear":["mijo","mija","papi","mami","chico","chica","bro","sis"]}
}
```

**Rules for `tour.json`:**

- **Legs.** Every leg names its pack. A race leg names `stop`, an index into `PRO_TOUR` in courses.js. The checker asserts that `PRO_TOUR[stop].c === leg.c` and that the legs are in date order without overlap. A leg may carry **`crew`**: people from another pack who are in that town on that leg (R5: `crew:["vale"]`, bible 4.16; the scope rule is in §6.1). **The dates are the GDD's (§3):** round 1 is Mon 23 – Sun 29 Nov 2026, a week after the real calendar's cancelled 19–21 Nov Doha round, so the gaps read "Seventeen days." after L0 and "Three weeks." after Doha.
- **Week templates** (GDD 4.5). Each key is `wd`+slot. A value marked `!` is a story seam that must be filled by a fixed beat in the pack (or a `var` group, or a hub). Any other value is an engine seam, run by `race.js` (or `road.js` for `depart`):

  | Seam | What it runs |
  |---|---|
  | `ride` | Free laps in the town's conditions: two, or **one full lap at Cayman** (`practice`, `laps` from `PRO_TOUR`) |
  | `dawn` | The 60-second scouting lap, or skip it |
  | `bay7` | Bay 7 on a Miami leg's first afternoon: service, parts, Rory |
  | `meeting` | Riders' meeting and tech |
  | `quali` | Up to 3 practice laps, then the flying lap (§3.4) |
  | `practice` | Practice only, **no qualifying**: the grid comes from the standings (Cayman) |
  | `hosp` | Sponsor hospitality |
  | `pre` | The pre-race beat, one panel at most |
  | `moto1` | The worth card, the pontoon, moto 1, then the pits (`between`) in the same slot |
  | `between` | The pits after the morning's moto, in its own slot (Havasu, after moto 3) |
  | `press` | The press scrum |
  | `morning` | Race morning and the kiss for luck |
  | `moto2` | Moto 2, the podium, the press conference, the standings card, then the `post` beats |
  | `moto` | The only moto of the weekend (Cayman's Island Run), then as `moto2` |
  | `crown` | Havasu's two `nopts` Crown motos, gridded by the standings, the second in the first's order |
  | `moto3` | Havasu's Saturday-morning moto on the glass (`am`), gridded by Friday's qualifying, with the pre-race panel folded in |
  | `moto4` | Havasu's Sunday moto in the wind (`pm`), gridded in moto 3's order; then the Desert Crown, Plate One, press, standings, and **the post-race hub** (up to three `post` beats: Yoyi's credit, Quinn's last interview, Hap's call) **before `!enddock`** |
  | `depart` | "Who drives you to the airport?" and the flight. A leg's own `depart` moves it (L0 and L2, GDD 4.3) |

  On L0 the opening (`open.js`, GDD 2.2) owns day 1; the `miami` template applies from day 2. `!enddock` is the season's last scene: **nothing is fixed or delivered after it** on R9 (no beat, call, text or `post` on wd7 Night).
- **Roles.** Towns declare the eight in `roles`. **`@shop`** is an engine role that no town declares (S17): `bay7` in Miami, `hauler` on R4 and R9, `box` on every leg abroad.
- **Rules** carry the GDD's numbers (GDD 3, 4.4, 5.1–5.9). They start at the GDD's values. The season bot tunes them (§6.2, `test:season`). `bet` prices a bet from where the book expects you to finish (GDD 5.1, 6.5): the expected place E is the mean of your last three weekend overall places (your standings place before you have three); the odds run linearly from `odds[on][0]` at E = 1 to `odds[on][1]` at E = 12; the stake is at most `stake`; the payout (stake × odds, dirty) never exceeds `cap`. `parts` is the one parts table (S2): its ids are bible 2.10's, which writers use with the `part` effect, and its numbers follow GDD 5.8 (the two tables disagree today, §8.1). `sponsors.vos` carries VOS's terms (GDD 5.7): the chrome wrap replaces your livery on the water while VOS sponsors you and is your hull description; clause 14 is breached by a crime-tagged headline, a posted chase clip that shows the hull, an arrest or a reviewed throw while you are at 2+ bars; the first breach withholds that round's $2,500 and costs sponsor mood −10; the second ends the deal and claws back the $15,000 signing from clean money (what you cannot pay becomes `debt.vos`, which Lionel can fight); from R6, when VOS's payments bounce, it is moot.
- **`budget`** holds the starting per-pack picture budgets from GDD 8.4 (the hand count plus about 15%). They are **replaced by the `packs.mjs --stats` count** on D1's count fixtures before C0 freezes the tags (§5.7).
- **`crimeTags`** are the conduct tags that mark a line, panel or headline pool as about crime; no such line may contain `{me}` or `{mylast}` (§2.10). **`en`** lists English words the checker's word list lacks (racing slang); **`ban.crime`** lists the drug and smuggling words refused in `crime:false` packs.

### 2.3 `city.json` (one per pack; `tr` has `sets.json` instead)

```json
{ "c":"doh", "n":"Doha", "country":"Qatar", "accent":"#c9c2b6", "trophy":"The Pearl Cup",
  "world":"Present-day Doha, Qatar: the Corniche's curve, wooden dhows moored against the glass towers of West Bay, ...",
  "allow":["Doha","Qatar","the Corniche","West Bay","the Gulf"],
  "deny":["Al Thani","Al Nahyan","Al Maktoum","Al Qasimi","Al Sabah"],
  "limit":"restraint", "crime":false, "drink":["hotelbar"],
  "places":{
    "quay":{"n":"The quay paddock","kind":"pits","roles":["pits"],"o":[6,20],"venue":true,
            "p":"Ski trailers and white canopies on a stone quay in front of pastel port blocks, the walled basin flat and bright, cranes far off.",
            "pn":"Work lights on the canopies, the basin black, the old port's lamps reflected in still water.",
            "acts":["doh_a_practice","doh_a_tech"], "map":[310,120]},
    "hotel":{"n":"The Saffron Quay Hotel","kind":"hotel","roles":["stay"],"lodge":"teamhotel","o":[0,24],"p":"...","pn":"...","map":[120,300]},
    "hotelbar":{"n":"The hotel bar","kind":"bar","roles":["bar"],"o":[18,25],"dim":1,"pn":"...","map":[160,330]}
  },
  "ev":{"quay":{"race":"Canopies, flags with no logos, a grandstand far off, the course's buoys on the basin."}},
  "map":{"h":560,"cols":[0,133,267,400],"rows":[150,290,430],"water":[[0,0,400,90]],"land":[]},
  "acts":[{"id":"doh_a_practice","at":"quay","label":"Practice laps","slot":["m","a"],"cost":0,"en":-20,"xp":{"ride":10},"ride":{"mode":"practice","laps":2}},
          {"id":"doh_a_dinner","at":"souq","label":"Dinner in the lanes","slot":["e"],"cost":40,"en":15}],
  "dates":{"doh_souq":{"label":"Dinner in the market lanes","at":"souq","slot":"e","cost":60,"en":-5}},
  "haps":{}, "press":{"win":["..."],"pod":["..."]},
  "lang":{"safe":["as-salamu alaykum","shukran","yalla","inshallah"],"check":true}
}
```

**Rules for `city.json`:**

- Every race town declares every role, and exactly one `venue:true` place carries `pits`.
- Each place has the photo text `p` (day) and `pn` (night), with no people in focus. `dim:1` means one light only.
- `limit` is one of `normal` or `restraint`, plus a `kissOnly` flag for Toba (bible C7). It overrides romance gates for everyone while the player is in town.
- **`crime:false`** (Doha, Pattaya, Toba; GDD 1.5, bible 1.4 and C21) makes the checker refuse, anywhere in the pack: the effects `run`, `heat`, `lheat`, `desc`, `pinch` and `case`; the conditions `bars`, `heat` and `desc`; the words in `ban.crime` (drugs, smuggling); a `runs.json`; and dirty money from runs. **Boyd's book is the one crime allowed, in one form:** a beat with **`k:"teo"`, written in the town's own pack**, may open a `bet` or a throw `band`, and its choices may use `dcost` and `dirty`. Any other beat, chat, date or street line that uses `bet`, `band`, `dcost` or `dirty` is refused, so no local ever offers, takes or places a bet (a local may be in the room, and may disapprove). Flags set in Teo's town beats take the town's code (`doh_bet`). A beat about the envelopes that offers you nothing (Dian's photographs at Toba) is not betting and needs no `k:"teo"`.
- `drink` lists the places where drinks can be served.

**`runs.json`** (Miami, Daytona and Havasu only; GDD 5.3) lists every run a `run` effect or the night offer can start:

```json
[{"id":"mia_r_pickup1","kind":"pickup","site":"lagoon","rev":false,"night":true,"cargo":"a sealed case","pay":[3000,6000],
  "who":"boyd","when":{"debt":true}},
 {"id":"mia_r_flash","kind":"chase","site":"lagoon","night":true,"pay":[0,0],"fixed":{"leg":"L0","wd":5,"slot":"n"}},
 {"id":"mia_r_inlet","kind":"drop","site":"lagoon","night":true,"pay":[6000,12000],"fixed":{"leg":"L4","wd":4,"slot":"n"},"when":{"debt":true}}]
```

(The sites, cargo and pay above are placeholders for C5 to set; the shape is the contract.)

- A row may carry `livery` (the ski the run is ridden on, e.g. the prologue's matte black `{"hull":"#141518","trim":"#1c1e21","slash":"#1c1e21","plate":"#2a2c30","blank":true}`, passed to `HS.open` as that open's livery) and `perleg` (at most this many of this row a leg, inside `rules.runs.leg`).
- A row may carry what each result does, as an fx applied by `law.js` when the run ends that way: `made` (Made it), `lost` (Lost them), `gone` (Cargo gone), `pinched` (Pinched); e.g. `"gone":{"flag":"dab_debt_crate","debt":{"boyd":15000}}`.
- A row has `id` (pack code first), `kind` (`pickup`, `drop` or `chase`), `site` and `rev` (an existing course; a run never needs a course of its own), `night`, `cargo`, `pay` (`[lo, hi]`, scaled by cargo and light bars), `who` (Boyd's crew or a favour owed), `when`, and `fixed` for a run that is a seam or a fixed beat. `law.js` sends the patrols `lawFor` gives (§3.7), less any card or bought edge.
- **Miami's repeatable runs** are the rows without `fixed`: from the first time you take anything from Boyd, a Miami Night may offer one, at most `rules.runs.night` a night and `rules.runs.leg` a leg. Refusing costs nothing but Boyd's mood. The flash-forward's payoff (L0 Thursday) and the boat-show inlet run (L4 Saturday) are fixed rows.
- **Daytona** holds the pier handoff run (the rig run itself is a cutscene sequence, GDD 11.2). **Havasu** holds the bag run, `{"id":"hav_r_bag","kind":"drop","site":"havasu","rev":true,"night":true,"fixed":{"leg":"R9","wd":5,"slot":"n"},"cards":true}`: raced at night on `havasu` reversed, from the bridge end; the bridge and the channel are its pictures, not a separate course (GDD 4.5). `cards:true` lets the Havasu cards remove patrols.

### 2.4 `people.json`

```json
{
  "hamad":{"n":"Hamad","full":"Hamad","age":24,"g":"he","rom":0,"town":"hero","dz":"proud",
    "role":"support-class rider from an old pearling family, Faisal's grandson","v":"Polite, formal English learned from racing videos; deadpan; quotes his grandfather.",
    "know":["...","...","..."],"cold":"...","mood":{"up":"...","flat":"...","down":"...","cold":"..."},
    "look":"Slim and quick, light-brown skin, a neat short beard, dark watchful eyes",
    "wear":{"usual":"a white thobe and a white ghutra","race":"a maroon-and-white race suit with blank panels"},
    "sched":[["quay",7,10,{"wd":[6]}],["yard",6,12,{}],["quay",12,18,{}],["dhows",18,22,{}]],
    "ties":{"faisal":3,"anil":1,"nico":-1},"treat":["Karak tea",3],"moods":["flat","up","down"],
    "guest":{"name":"HAMAD","num":21,"hull":"#7a1e2e","trim":"#f4f1ea","launch":1.02,"corner":1.0,"chopR":1.04}},
  "sacha":{"n":"Sacha","age":29,"rom":1,"town":"heart","cast":{"design":"m","both":true},
    "style":"secure","dz":"proud","tones":{"love":["honest","cool"],"hate":["wild"]},"sp0":0,
    "lock":{"flag":"doh_sacha_recused"},
    "look":{"m":"fair skin, dark curls, wire glasses, a day's stubble","w":"fair skin, a dark bob, wire glasses"},
    "wear":{"usual":"a scrutineer's polo with blank panels, a clipboard, a sound meter clipped to the belt","off":"a white linen shirt and chinos"},
    "v":"Exact, rule-bound, dry; flirts in technical vocabulary.","know":["...","...","..."],"cold":"...","mood":{"...":"..."},
    "sched":[["techbay",8,12,{"wd":[5]}],["quay",7,18,{"wd":[1,2,3,4,5]}],["souq",18,21,{"wd":[2,3]}],["hotelbar",21,24,{"wd":[1,4,6]}]],
    "ties":{"camille":1,"teo":1}}
}
```

(Hamad and his grandfather Faisal have no surname: Gulf family names collide too easily with real families, bible C1. Every row above covers an anchor hour, and each special row sits above the everyday row it overrides.)

**Field rules:**

| Field | Rules |
|---|---|
| `g` | A pronoun, only for people with one casting. |
| `cast` | Only for romanceable roles: `{design:"m"|"w", both:true}`. Lines use tokens for these people. |
| `age` | Required for everyone. 25 or older wherever `rom:1`. |
| `rom` | `1` = romanceable. |
| `town` | One of `hero`, `keeper`, `heart`, `wire`, `helper`, `cameo`. Only for town people. |
| `tour:true` | Shared-pack people only, with `ri` (an index into `RIDERS`) for the two rivals, and `gear` and `ski` prompts. |
| `trav:true` | Always travels with you (Rory). |
| `wait` | `{leg, sp, taken, unless}`. `unless` (optional) is a condition: while it holds, `love.js` skips the wait, and a skipped wait is checked again on arrival at R9; the `taken` epilogue card is gated the same way (Vale, bible 4.16). |
| `refs` | Reference renders for the person's anchor, as paths relative to `src/tour/`: `["refs/<id>-face.jpg", "refs/<id>-34.jpg"]` (face and three-quarter only: the body render is cropped above the waist and in shorts, which would pull pictures toward a sexualised look, and `wear` dresses them; head writer, Dec 1). A plain list is the designed casting's (or the only casting's); `{"m": [...], "w": [...]}` gives each casting its own (Rory `{"m"}`, Yoyi `{"m"}`, Lux `{"w"}`), keys only for castings the person has (1 Dec 2026). That casting's anchor (`<c>-<id>-<m|w>-flat`, or `<c>-<id>-flat`) is made from them (P1, §7). pack-check: files exist under `src/tour/refs/`, at most 3 per casting, .jpg or .png, no `-body` render. |
| `ambition` | Text. |
| `lock` | A condition that must hold before any ♥ choice is offered: the leverage rule, Sacha's recusal, Quinn's `quinn_buried`, or holding `nico_leverage`. A lock **hides ♥ choices only**: the person's loved and hated tones still move spark while it holds (GDD 5.4), so a romance can open late without starting from nothing. |
| `young` | Set automatically for anyone under 25 (S16). Never romanceable, never flirted with, in written lines or live lines. The checker uses it. |
| `shield` | Topics a person is kept out of by name, from `romance`, `nightlife`, `betting` and `crime` (Varga Lili: all four, bible 1.4). The checker refuses a ♥ choice with them, a `drink` scene or a Night scene at a `bar` or `party` place with them, and any `bet`, `band`, `dcost`, `dirty`, `run` or `heat` in a beat they are in; live lines refuse the same topics (§4.15). |
| `guest` | Racing numbers for a town hero's duel ski (§3.4). Ratings sum to 3.16 or less. `name` is the tail name, 8 letters at most. |
| `sched` | Rows `[place | "@role" | "<c>:<place>" | "<set>", from, to, rule]`. A rule takes `wd`, `d:[mod,rem]` (counted from arrival), `dow` (0 = Sunday), `leg` (leg ids, or the groups `home`, `road`, `abroad` and `usroad`, bible 1.11) and `when`. Rows are matched by anchor hour, specific rows first (S7). A rule may also carry `wear` (an outfit name from the person's `wear`): that row's kit is dressed in it, and only that kit's tag changes; `wear` alone does not make a row specific (added 1 Dec 2026). |

### 2.5 Lines files: `lines/<id>.json`

Every key a lines file may hold:

| Key | Shape | Used by |
|---|---|---|
| `greet` | `{"-1"|"0".."3": {"up"|"flat"|"down"|"cold": [line | {x, at, when}]}}`. Each pool has at least 3 lines and keeps one plain line. | The greeting panel |
| `chats` | `[{id, ask, st, stx, when, mood, line | scene:[panels], opts:[choice]}]`. At least 4, one with `st:-1`. | The greeting menu |
| `react` | `{listen:{up:[],flat:[],down:[]}, joke:{...}, flirt:{...}}`. `flirt` only if `rom`. | Listen, joke and flirt panels |
| `race` | `{win:[..], pod:[..], pts:[..], back:[..], dnf:[..], crash:[..], ahead:{camille:{win:[..]..},nico:{..}}, behind:{..}, remote:{win:[..]..}}` | After a weekend (in person or on the Sunday call) |
| `beats` | `[beat]` (§2.6) | Story |
| `dates` | `[{id, plan, when, fx, scene, ch}]`. `plan` is a plan id from `mia/plans.json` or the town's `dates`; `first` for the first date. | Dates |
| `calls` | `[{id, leg, wd, slot, remote:true, vc:true, when, bid:true, scene, ch, due}]` | Phone |
| `texts` | `[{id, when, text, bid:true, risky:true, opts:[choice], need, what, due, photo:"insert id"}]` | Phone |
| `home` | `{ideal:[beat], strangers:[beat], suspicious:[beat]}` | Homecomings |
| `morning` | `[beat]`, after an overnight with this person, `when`-gated by place | The morning after |
| `leak` | `{confront:[beat], confess:[panels], lie:{ok:[panels], fail:[panels]}, blame:[panels], walk:[panels]}` | Confrontations |
| `ult` | `[{id, demand, days, scene, met:{fx,scene}, missed:{fx,scene}}]`. At most 2. | Ultimatums |
| `dock` | `[panels]`. May name a place in its own town as `<c>:<place>` (the memory it carries). Compiled into `epi.json`. | The End of the Dock variant, if waiting |
| `epi` | `[{when, x, card:{pic, lines:[2]}}]`. May name `<c>:<place>`. Compiled into `epi.json`. | The epilogue panel and card |
| `follow` | (a town heart only) `{greet, chats:[2], race, sched}`: what a follower says and where they are on the road. `sched` uses **only `@role` rows and travel sets**, never a place id or `<c>:<place>`, so it plays in any later town. Compiled into `epi.json`. | A heart who follows you (`trav`) |
| `seam` | (tour people only: `tour:true`) `{grid:[{x, when}], scrum:[{x, when}], press:[{id, when, say, ch}], luck:{when, say, ch}}`. `grid` is a caption under the pontoon panel before each moto and `scrum` the Saturday scrum's (first match wins; the last entry has no `when`); `press` is up to 3 questions in the Sunday press conference (may read the weekend result); a question may carry `v`, text variants `[{when, say}]` (the first whose `when` holds replaces `say`, as a panel's `v`; added 1 Dec 2026); `luck` is the race-morning kiss for luck. Ordinary choices (♥ gated as usual). Text over the seam's own picture: no pictures of its own, so a seam choice has no `then` (nor `win.then`, `lose.then`): cue a beat for what follows. Press ids are unique against every other id (DUPID). Added 1 Dec 2026 (Nour). | race.js (K5), inside the race seams |
| `street` | (`street.json` only) `[{id, when, at, slot, gap, scene, ch}]` | Encounters on the move |

**Choice keys:** `t` (label), `heart:true` (♥, gated by `lock`, `limit` and `sober`), `tone` (`bold`, `sweet`, `funny`, `honest`, `cool` or `wild`), `cost`, `dcost` (dirty money), `need`, `odds:{base, lvl:{skill:per level}, b, t}`, `win`/`lose`, `fx`, `r` (a line for the log), `then:[panels]`, `remember:"boyd"` (appends "Boyd will remember that." and the checker requires a later read of a flag this choice sets), `drink:true` (marks the scene and night as drinking).

**Panel keys:**

| Key | Meaning |
|---|---|
| `bg` | A place id, a set id, `@role` (including `@shop`), `<c>:<place>`, or `black` |
| `light` | `day`, `night` or `dim`. Defaults to the slot. |
| `who` | `[[k, mood]]`, at most 3 |
| `shot` | **Required on every `photo` panel** in beats, dates, street, calls and runs: one plain sentence by the panel's writer saying what the picture shows (who is in frame, where, doing what, in what light), at most about 25 words, under the same bans as a Look (`PROMPTBAN`, no brands or readable text). The picture is made from `shot`, never from `cap` or `say`, and `shot` is part of the key (S15). Change it only when the picture itself should change. |
| `cap` | Narration, at most 90 characters (§6.1) |
| `say` | `[[k | "you", text]]`, at most 90 characters a line |
| `tag` | Conduct tags from `tour.json` `crimeTags` (`throw`, `run`, `pinched`...). A tagged line may not contain `{me}` or `{mylast}`. |
| `kind` | `photo` (the default), `phone`, `ring`, `vc`, `black`, `card`, `insert`, `pov`, `morning`, `kiss` |
| `insert` | A library id |
| `night:true` | Marks the detail **insert** of the cut to black: the panel directly before `black` (§6.1) |
| `v` | `[{when, cap?, say?}]` text variants. The first match replaces the text; it never changes the shot. |
| `pic`, `alt`, `of` | Written by the build, never by writers. Each is a key, or, when the panel has a two-casting person, a map `{castKey: key}` so every casting combination has its own picture, establishing shot and chain (S10, §5.3). |

### 2.6 Beats

```json
{"id":"doh_stamp","k":"faisal","leg":"R1","wd":3,"slot":"a","fixed":true,"at":"yard",
 "title":"Held at Customs","label":"The port office",
 "when":{"noflag":"doh_teo_help"},
 "scene":[
   {"bg":"yard","who":[["faisal","flat"]],"shot":"Faisal sets two small cups on a cushion under the yard's awning, the quay and a container behind him, afternoon.",
    "cap":"Faisal sets two cups between you. The container is still on the quay."},
   {"bg":"yard","who":[["faisal","flat"],["anil","up"]],"shot":"Anil leans in beside Faisal under the awning, holding up a pump impeller, eager.",
    "say":[["anil","Thursday tech. I can have your pump by Thursday tech."]]},
   {"bg":"yard","who":[["faisal","flat"]],"shot":"Faisal close, unhurried, one hand toward the port office across the yard.",
    "say":[["faisal","Or we walk to the port office together. It takes the afternoon. And the morning."]]}],
 "ch":[
   {"t":"Faisal's way","fx":{"flag":"doh_faisal_way","b":10,"bk":{"hamad":4},"slots":2},"remember":"faisal"},
   {"t":"Anil's way","fx":{"flag":"doh_anil_way","bk":{"anil":8},"edge":{"turn":-0.01,"until":"R1","unless":{"lvl":{"wrench":3}}}}},
   {"t":"Take Teo's offer","fx":{"flag":"doh_teo_help","debt":{"boyd":"favour"}},"remember":"boyd"}]}
```

| Key | Meaning |
|---|---|
| `leg`, `wd`, `slot` | When it can play. `fixed:true` plays at the start of that slot without being chosen, and fills a `!` seam or a fixed beat in the bible. |
| `at` | Without `fixed`, the beat waits at that place, shown as an action with `label`, and it uses the slot. |
| `ev` | Instead of `at`, the beat comes to you: `am` (morning), `arrive`, `pre` (race morning), `between` (the pits after moto 1), `post` (after the weekend), `travel`, `home` (first day back in Miami), `gap`, `call`. |
| `var`, `pri` | Alternatives. Within a `var` group, the first by `pri` (descending), then file order, whose `when` holds plays, and the rest are marked seen. The last beat in file order must have no `when`. |
| `vgate` | **A var group's gate** (a `when`; added 1 Dec 2026): read before any member's `when`. If it fails, no member plays and the slot is free. Every member that carries it carries the same one (VAR); the catch-all keeps no `when` but may carry the `vgate`. "Skip to …" labels ignore it, as they ignore every condition. |
| `in` | **A part of a host beat** (bible 1.11): `in:"<host id>"` in the guest's own file (the host may be a var group's id or any of its members: the part joins whichever member plays, and the checker counts the group's largest member's choices plus the parts'; 1 Dec 2026). A part never plays on its own and is not a fixed item. Its panels are spliced into the host where its `when` holds (as `var` panels), and its choice (at most one) joins the host's **single choice set**. It keeps its id, so it counts toward its person's minimums. Used where two people's scenes share one fixed slot (GDD 4.1): a rival's Sunday-evening scene inside the resolution, Camille and Nico in one press scrum. **One level of nesting** (added 1 Dec 2026): a part or a hub conversation may itself host parts (`in:"<part id>"`); they play straight after their parent part, inside the same scene, never on their own (cue or `beat:` event) and never when the parent did not play. A part of a nested part is refused (`PART`). A nested part takes its leg, day and slot from its parent (no `wd` or `slot` of its own), and the cap of 3 choices at once applies to the whole scene: host, parts and nested parts (a hub conversation with its nested parts). Its panels join the host's picture chain (a hub conversation's chain for a conversation's). First use: Rafael's `rafael_dealer`/`rafael_dealer_out` inside `nico_dealer` at `mia_lastnight`. |
| `hub` | **A hub** (bible 1.11): `hub:{slots:["e","n"], max:2}` on a fixed beat. Its panels are the opening everyone sees; then a menu of its conversations, which are beats with `in:"<hub id>"` and their own choices. You have at most `max` conversations, one per slot the hub spans; a missed conversation never happens unless its entry sends a text or a single panel instead. The L4 yacht party and the R5 party on the *Lantern* are hubs (Evening and Night, 2), and so is Havasu's bridge party (GDD 4.1); Havasu's post-race hub is the `post` beats after moto 4 (one slot, 3). |
| `once` | Defaults to true. `rep:"leg"` or `rep:"day"` repeats. |
| `need`, `cost` | As on choices. |
| `hot` | The Next-line priority. |
| `limit` | Declares that the beat contains a kiss or an overnight, so the checker can apply town limits. |

**Worked example: Doha's Sunday resolution** (S8). One group with a band per beat. Text variants on rivals.

```json
{"id":"doh_res_win","k":"faisal","leg":"R1","wd":7,"slot":"e","fixed":true,"var":"doh_res","pri":5,"at":"yard",
 "when":{"res":{"band":"win"}},
 "scene":[{"bg":"yard","who":[["faisal","up"],["hamad","up"]],"shot":"Faisal and Hamad laughing in the yard at dusk, the boat crew cheering behind them.",
           "cap":"The yard cheers before you are off the trailer.",
           "v":[{"when":{"ahead":"camille"},"cap":"The yard cheers. Behind the canopies, Camille is not cheering."}]}],
 "ch":[{"t":"Take the nose clip","fx":{"flag":"doh_clip","keep":"A pearl diver's nose clip"}}]},
{"id":"doh_res_pod","...":"when res.band pod, v on ahead/behind nico"},
{"id":"doh_res_pts","...":"..."},{"id":"doh_res_back","...":"..."},
{"id":"doh_res_any","k":"faisal","leg":"R1","wd":7,"slot":"e","fixed":true,"var":"doh_res","at":"yard",
 "scene":[{"bg":"yard","who":[["faisal","flat"]],"shot":"Faisal alone at the yard's edge at dusk, looking out at the dhows.",
           "say":[["faisal","The sea keeps its own score."]]}]}
```

**Worked example: a call from Miami on the road.**

```json
{"id":"ari_call_r2","leg":"R2","wd":[2,3],"slot":"n","remote":true,"vc":true,"bid":true,"when":{"rom":[2,3,5]},
 "scene":[{"kind":"ring","who":[["ari","flat"]]},
          {"kind":"vc","who":[["ari","up"]],"say":[["ari","Honestly? The water there's warmer than it should be. Tell me about it anyway."]]}],
 "ch":[{"t":"Tell {him:ari} about the sunset off the beach","tone":"honest","fx":{"cx":1,"sp":4}},
       {"t":"\"Can't talk. Call you after the moto.\"","fx":{"promise":"call_after_moto"}}]}
```

### 2.7 `when`: the condition vocabulary

`k` is the line's owner, and a beat's `k` for beats. Object forms such as `{"other": n}` refer to other people. Every key is total: a missing person or record is false.

**Kept from folk.js:** `st`, `stx`, `b`, `bx`, `t`, `tx`, `know`, `mood`, `cash`, `pmood` (the player's mood), `flag`, `noflag`, `since` (`{flag: days}`), `met`, `notmet`, `with`, `seen`, `notseen`, `lvl`, `sto`, `stox`, `romo`, `hap`, `chance` (refused in leak, case and fixed beats).

**Dropped:** `day`, `dayx`, `h`, `at`, `heat`, `heatx`, `rep`, `repx`, `q`, `gar`, `car`, `chop`, `piece`, `kowGone`, `dexDead`, `booked`, `nurse`, `dove`, `v`, `pad`, `rounds`, `mwins` and `bribes`. `day`, `at` and `heat` come back below with new meanings.

**New:**

| Group | Key | True when |
|---|---|---|
| Calendar | `leg` | The current leg id is one of these, or in one of the groups `home`, `road`, `abroad`, `usroad` (bible 1.11) |
| | `legx` | The current leg is at or before this leg in calendar order |
| | `rnd` / `rndx` | The current round number is at least / at most n (Miami legs count as the round before them) |
| | `c` | The current pack is one of these |
| | `wd` | The day of the leg is one of these (a number, a list, or `[lo,hi]`) |
| | `slot` | The slot is one of `m`, `a`, `e`, `n` |
| | `dow` | The weekday is one of these (0 = Sunday) |
| | `day` / `dayx` | The game day number is at least / at most n (0 = 1 Nov 2026) |
| | `at` | You are at this place |
| | `ph` | The phase is `home`, `week`, `raceday`, `post`, `gap` or `epi` |
| | `road` | You are on a race leg away from Miami |
| | `home` | You are in Miami |
| | `visited` | You have been to these packs |
| | `sincer` | `{flag: n}`: n or more rounds since the flag was set |
| Person (k) | `sp` / `spx` | Spark is at least / at most n |
| | `jl` / `jlx` | Jealousy is at least / at most n |
| | `wo` / `wox` | Worry is at least / at most n |
| | `rom` | The state is one of these (0 none, 1 flirting, 2 seeing, 3 together, 4 ex, 5 all in, 6 fling, 7 far, 8 on a break) |
| | `claim` | k has a claim on you (true or false) |
| | `excl`, `hid`, `trav`, `taken` | The modifier is set (true or false) |
| | `here` | k is in town now (`inTown`) |
| | `saw` | k watched the last race in person |
| | `sec` | An open secret about k at weight n or more |
| | `secfrom` | An open secret kept from k at weight n or more |
| | `lied` | You lied to k at least n times |
| | `told` | You told k about someone else |
| | `bidr` | You answered at least this share of k's bids this week |
| | `cxa` | At least n days since your last contact with k |
| | `ult` | An ultimatum from k is open (`true`, or its id) |
| | `ultdue` | That ultimatum is due today |
| | `style` | k's style is one of these |
| | `dz` | k's danger stance is one of these |
| | `promise` | k's standing promise is `true` (kept) or `false` (broken) this round |
| | `cast` | k's casting. **Engine-only:** refused in lines. |
| Other people | `spo`, `jlo`, `woo` | `{other: n}` |
| | `tk` | `{rafael: n}`: that person's trust is at least n (the condition twin of the `tk` effect; added 1 Dec 2026) |
| | `leakd` | A love secret has leaked: `true` (any), `false` (none), a person id (a secret involving that person leaked, whoever it reached: "a love secret with Camille leaked"), or `{to: id}` (a leak reached that person). A confession is not a leak (added 1 Dec 2026; meaning settled by the head writer) |
| | `dates` | `{ari: 3}`: at least n dates played with that person (every date played counts, repeats included; added 1 Dec 2026) |
| | `chats` | `{marlo: 2}`: at least n chats had with that person (each chat plays once; the kernel's `S.pp[k].cs`; added 1 Dec 2026) |
| | `romany` | Anyone is in these states |
| | `romn` | At least n people have a claim on you |
| | `romnx` | At most n people have a claim on you (Nour's `nour_pier`, bible 3.8) |
| Player and world | `en` | Energy is at least n |
| | `adr` | Inside the adrenaline window |
| | `sober` | You have not chosen `drink` this scene or tonight |
| | `hung` | You are hungover |
| | `lodge` | The lodging tier is one of these |
| | `dirty` | Dirty money is at least n |
| | `debt` | Boyd's debt is at least n dollars, or `true` for any debt or favour owed |
| | `part` / `nopart` | You have fitted this part (an id from `rules.parts`, or a list: any of them) / none of them (`S.parts`). A shop choice whose `fx.part` gives a part already fitted is hidden (added 1 Dec 2026) |
| | `impound` | Your ski is impounded right now (`true`/`false`; `S.impound`, set by law.js at a pinch and cleared when the leg ends). On impound you race the spare or a demo ski at top −0.01; **K6 still to do:** law.js does not yet read `mia_spare_bought` or `mia_heron_restored`, which mean the engine races the spare (bought, or the restored Heron) without that −0.01 (added 1 Dec 2026) |
| | `pinched` | You are Pinched right now (GDD 5.3: from the arrest until you are out, by Lionel's fee, a favour or the days served); law.js keeps it (added 1 Dec 2026) |
| | `ruined` | You are ruined (GDD 10: the ski sold or Bay 7 lost; money.js judges it when the epilogue leg arrives: owing more than clean money and the bag sells the ski, and rent or credit still unpaid after that loses Bay 7), true or false (added 1 Dec 2026) |
| | `roofp` | Roof money paid is at least $n |
| | `heat` / `heatx` | Heat (Miami, or local heat when it applies) is at least / at most n |
| | `bars` / `barsx` | Light bars are at least / at most n |
| | `desc` | A hull description is active |
| | `case` / `casex` | The case is at least / at most n |
| | `fol` | Followers are at least n |
| | `mrep` | Music rep is at least n |
| | `shows` | You have played at least n shows |
| | `spm` | Sponsor mood is at least n |
| | `spon` / `nospon` | A sponsor is or is not signed |
| | `card` | You hold this Havasu card |
| | `side` | The pick-a-side id is one of these: `brito`, `kerr`, `boyd`, `teo`, `none`, `default` (bible 2.7; `default` is the engine's when R7 ends with no side) |
| | `keep` | You hold this keepsake |
| | `quinnhold` | Quinn holds unburied footage of you |
| Racing (from `S.res`, `S.rv` and cached `HS.info`; **never live racing state**) | `raced` | This leg's weekend is complete |
| | `res` | `{band, p, px, crash, rescue}` on this leg's weekend; `band` is `win`, `pod`, `pts`, `back` or `dnf` |
| | `m1` | `{p, px}` for this weekend's moto 1 (at Havasu, moto 3: the first moto for points) |
| | `rm1` | `{nico: [lo, hi]}`: the rival's moto 1 place is in that range |
| | `rdnf1` | The rival (an id, or a list) did not finish moto 1 |
| | `last` / `lastx` | The previous round's overall place is at least / at most n |
| | `lastdnf` | The previous round's weekend ended in the `dnf` band (true or false); race.js keeps it in `S.tab.lastBand` (head writer's call, Dec 1) |
| | `ahead` / `behind` | You finished ahead of / behind this rival in this weekend's overall |
| | `mahead` / `mbehind` | The same, in the last moto |
| | `contact` | Contact was logged with this rival in the last moto |
| | `holeshot` | You took the holeshot in the last moto |
| | `pos` / `posx` | Series place is at least / at most n. `stand` (bible 1.14) is accepted as another name for `posx` |
| | `gap` / `gapx` | Points behind the leader are at least / at most n |
| | `lead` | You lead the series |
| | `alive` | The title is mathematically alive |
| | `wins`, `pods`, `streak` | Season counts are at least n |
| | `qual` | The qualifying place is at most n |
| | `rpos` / `rposx` | `{camille: n}`: the rival's series place |
| | `crownp` | `{camille: n}`: that rival's Desert Crown place at Havasu is at most n, from Thursday's two Crown motos (R9 wd4 Afternoon) on; race.js keeps it in `res.R9.crown` |
| | `rres` | `{nico: "dnf"}`: the rival's band this weekend |
| | `rr` | `["nico", "camille"]`: this weekend's result has the first ahead of the second (`"you"` is the player). A result condition (§6.1); race.js fills `res[leg].rv` with each rival's weekend place (added 1 Dec 2026) |
| | `grudge` / `respect` | `{camille: n}` |
| | `h2h` | `{nico: [ahead, behind]}` at least |
| | `throw` | `ok`, `obvious`, `outside` or `dx` on the open band |
| | `crown` / `plate` | Havasu outcomes: `win` or `lose` |
| | `champ` | You are season champion (true or false) |
| | `wear` / `wearx` | Story wear is at least / at most n |
| | `luckk` | The person kissed for luck this weekend is one of these (an id, or `null` for nobody); recorded at race morning (Nour's `nour_press`, bible 3.8) |
| | `podk` | The person you brought up for Champagne this weekend is one of these (an id, or `null`); recorded at the podium |

### 2.8 `fx`: the effect vocabulary

**Kept:** `b`, `t`, `scar`, `bk`, `tk`, `cash` (clean), `mood`, `en`, `pmood`, `flag`, `unflag`, `mem`, `memk`, `gossip`, `xp`, `log`, `news` (the radio), `did`, `meet`.

**Dropped:** `food` and `rep`. `heat` stays and is routed through `law.js`.

`hrs`/`sleep` become `slots` (time passes by n slots) and `sleep` (to the next morning).

**New:**

| Group | Key | What it does |
|---|---|---|
| Love | `sp`, `jl`, `wo` | Change k's meter: spark ×1.5 inside the adrenaline window, ×tone; jealousy × style |
| | `spk`, `jlk`, `wok` | `{other: n}` |
| | `rom` | Set k's state |
| | `romk` | `{other: state}` |
| | `excl`, `hid`, `trav` | 1 sets, 0 clears. `trav` is refused while another follower is held. |
| | `secret` | `[o, w, kind]`. `o` is a person id or `"*"`; `kind` is `love` (the default) or `crime`. `secret:["told", n]` adds n to the weight of the love secret that `told` recorded (Nour's riser, bible 3.8). |
| | `reveal` | Confess (romance brief 6.5 costs) |
| | `leak` | A written exposure, now. `leak:"told"` exposes the love secret that `told` recorded (Nour's riser, bible 3.8); `leak:"heaviest"` the heaviest open love secret about anyone (added 1 Dec 2026). A love secret involving Nour getting out sets `nour_benched` (not at R9), cleared after the round that follows |
| | `jlall` | Jealousy +n (× style) for everyone else with a claim on you, as the song rule's "everyone with a claim" (GDD 5.6; Vale's `vale_shoot`, bible 4.16) |
| | `know` | `know:n` marks k's trust reveal n as learned now: its panels play as the choice's `then`, and the reveal chat skips it (Nour, bible 3.8) |
| | `lie` | Adds one to k's count; the matching secret's weight ×1.5 |
| | `told` | Marks that you told k about someone else |
| | `fly` | `"next"` or `"now"`: k flies out (ticket from `rules.costs.flyout`); a promise to meet at wd4 Evening (Thursday) |
| | `call` | `[leg?, wd?, slot, id, vc?]`: queue a call |
| | `text` | Queue a text |
| | `cx` | Counts as contact |
| | `promise` | Set a standing promise |
| | `ult` | `[id, days]` |
| | `adr` | Open the adrenaline window |
| | `pair` | `[a, b]` |
| | `epi` | Pick k's epilogue variant |
| | `keep` | Add a keepsake |
| Time and place | `slots`, `sleep` | Time passes |
| | `go` | Move to a place or `@role` |
| | `cue` | Queue a beat id |
| | `skip` | Forfeit the next round through `HS.skip()` |
| | `forfeit` | Give up the next moto of this weekend without riding it, through `HS.forfeit()` (Rory's hospital in Doha, GDD 4.5) |
| Money | `cash` | Clean money ± |
| | `dirty` | Dirty money ± (from runs: refused in `crime:false` packs; from the book: only in Teo's beats, §2.3) |
| | `debt` | `{boyd: n | "favour" | -n | "clear"}`, or `{vos: n}` (a clawback VOS could not take). `"clear"` sets the dollars and the favours owed to that person to 0 |
| | `roof` | Pay $n toward the roof |
| | `claim` | File or queue a contingency claim |
| Law | `heat` | ± (positive goes through `crime()`, which applies fame exposure and wakes the bars) |
| | `lheat` | Local heat ± |
| | `case` | ± |
| | `desc` | 1 writes the description from the livery, 0 clears it |
| | `pinch` | Start the Pinched chapter |
| | `run` | A run id from the pack, played through `law.js` and `HS.open` |
| Fame | `fol` | Followers ± |
| | `clip` | `[q, caption, heat?, who?]` |
| | `post` | Post the held clip; `who` in shot becomes a leak source |
| | `spm` | Sponsor mood ± |
| | `spon` / `unspon` | Sign or drop a sponsor |
| | `mrep` | Music rep ± |
| | `track` | `{subject, q?}` |
| | `show` | A show id: a key of a town's (or Miami's) `city.json` `shows`, or of `tour.json` `rules.music.shows` (tr's label shows). A show is `{label, at, pay:[lo, hi], window?, wmod?:[{when, ms}], great, ok, miss}`: its id takes the pack's code (`kel_strand_fire`), `at` is a place in that pack (tr: `@role`, a set or `c:place`), `pay` whole dollars with lo ≤ hi, `window` a positive number of ms, `wmod` a condition and a number of ms each, and the three grades are fx (in a `crime:false` pack, held to §2.3). pack-check: SHAPE, ID, DUPID, REF, WHEN, FX, CRIMEFREE, and the label through LEN, LANG and TOKEN |
| | `press` | A headline id |
| Racing | `edge` | `{top?, turn?, launch?, until?, unless?}`: queued for the next moto (or until a leg), clamped at application |
| | `rform` | `{camille: {turn: -0.02}}`: the next race only, clamped |
| | `fear` | `{nico: false}`: cancels the rival's fear for the next moto and adds nothing else (`nico_lesson`, GDD 6.2) |
| | `grudge`, `respect` | `{rival: n}` |
| | `wear` | Story wear ± |
| | `fix` | A fresh service |
| | `part` | A part id from `rules.parts` (S2), or `illegal` or `factory`. A second of the same part does nothing; impound or a swapped ski removes them |
| | `holder` | A person id |
| | `card` | A Havasu card id |
| | `side` | Pick a side: `brito`, `kerr`, `boyd`, `teo` or `none` (sets `S.side` and the flag `tr_side_<id>`; write the short id, never `tr_side_boyd`) |
| | `sold` | `"ski"` or `"bay7"`: the ski sold or Bay 7 lost now (the `ruined` condition reads them; added 1 Dec 2026) |
| | `band` | Open a throw band: `{lo, hi, moto, vs?, fee, ok?, review?, out?, cross?}`, or relative: `{moto, behind:"camille", fee, ...}` (landed by finishing behind that rival in the moto; no `lo`, `hi` or `vs`); `fee` inside `rules.band.fee`; `lo` and `hi` whole places 1–12 with `lo` ≤ `hi`, `moto` a positive whole number, `vs` a rival's id. `lo`–`hi` is your place in that moto, or, with `vs` (`camille` or `nico`), that rival's place ("make sure Camille loses": `{lo:2, hi:12, moto:2, vs:"camille"}`). `ok`, `review`, `out` and `cross` are fx applied when the band is judged (GDD 6.5), e.g. `ok:{debt:{boyd:"clear"}}`. In `crime:false` packs only in Teo's beats (§2.3) |
| | `bet` | `{stake, on: "top3" | "win"}` (dirty). The odds are priced from your expected place, the stake is capped, and the payout never exceeds $40,000 (`rules.bet`, §2.2). Only in Teo's beats in `crime:false` packs |
| | `qualdrop` | Fallback grid |
| | `rental` | true or false |
| | `ride` | A playable ride: `{mode: "practice" | "duel" | "drag", ...}` |

**Clamps applied in code:** meters to 0–100 within the trust cap. `edge` and `rform` (with a rival's fear) summed over all sources and **summed across the three axes**: when \|top\| + \|turn\| + \|launch\| exceeds 0.02, all three are scaled down together (`rules.capMode:"sum"`, §0.2), at the moment `HS.open` is called. Heat to 0–100. `fol` to 0 or more.

### 2.9 Shared tables in `tr`, and Miami's extras

- **`tr/sets.json`:** the 13 travel sets with `p`, `pn` and variants (`hauler.storm`, `box.storm`). `box` is your container opened up as a pit workshop at the paddock's edge, on every leg abroad; the hauler exists only on US legs (GDD 4.4, bible 3.0).
- **`tr/inserts.json`:** the insert library, `{id: {p}}`. About 50 objects, with no people.
- **`tr/press.json`:** headline pools by source (`site`, `town`, `tide`) × band × conduct tags (`calledout`, `kiss`, `crash`, and the crime tags in `crimeTags`: `throw`, `throwreview`, `run`, `desc`, `heat`, `case`, `raid`, `pinched`). They use tokens only. A pool with a crime tag uses `{mynum}` and `{desc}`, never `{me}` or `{mylast}` (GDD 1.5, 5.5). Real riders appear only through `{winner}`, which prints "the winner" when a real rider won.
- **`tr/wakeline.json`:** episodes after R2, R4, R7, R8 and R9, as talking-head panels with `var` on flags.
- **`tr/endings.json`:** the shared ending frames (the dock frame, the Noche Buena frames, next season's first texts), compiled with every person's `dock`, `epi` and `follow` into `packs/epi.json`.
- **`mia/radio.json`:** *The Morning Tide*. Morning lines by heat, description, result and Miami flags. Every line keyed on heat or the description is a crime line: `{mynum}` and `{desc}` only.
- **`mia/plans.json`:** the six Miami date plans (bible 1.12).
- **`mia/runs.json`, `dab/runs.json`, `hav/runs.json`:** the runs (§2.3).

### 2.10 Text tokens

| Token | Meaning |
|---|---|
| `{he:k}`, `{He:k}`, `{him:k}`, `{his:k}`, `{hers:k}`, `{himself:k}`, `{man:k}`, `{son:k}`, `{brother:k}`, `{king:k}`, `{mr:k}`, `{nephew:k}` | Pronoun tokens by casting (bible 1.2). Required for two-casting people. |
| `{me}`, `{mylast}`, `{mynum}`, `{desc}` | Player tokens. `{me}` and `{mylast}` only in press, results, announcer and radio lines, and **never in a line about crime**: not in a line or panel with a crime `tag`, not in a headline pool with a crime tag, and not in a radio line keyed on heat or the description. Those use `{mynum}` ("Number 40") and `{desc}` ("the blue-and-yellow ski"), because the default name is Dustin Charrier's, a real person's (GDD 1.5; Dustin to confirm, GDD 11.3 #7). Never in a ♥ scene. The checker enforces all of it (`CRIMEME`). |
| `{place}` | Your overall place this weekend as an ordinal |
| `{pos}` | Series place |
| `{leader}` | A rival's name, or "the points leader" |
| `{winner}` | A rival's name, "you", or "the winner" |
| `{town}`, `{trophy}` | From `city.json` |
| `{days}` | Days to the start line |

The checker refuses raw `he`, `she`, `him`, `her`, `his`, `hers`, `man`, `woman` and the like in any sentence that refers to a two-casting person. It uses a name-proximity rule and an allowlist of the person's own one-casting family.

---

## 3. The racing changes

### 3.1 Twelve riders (R1)

**Riders** (`core.js`, after `RACERS`):

```js
const RIVALS=[
  {name:'Camille',full:'Camille Roux',num:11,launch:1.00,corner:1.04,chopR:1.12,hull:'#c9ced6',trim:'#0e4d64',craft:1,team:'Northwake',aggr:.3},
  {name:'Nico',full:'Nico Altamar',num:7,launch:1.14,corner:1.06,chopR:.96,hull:'#c8102e',trim:'#eef1f4',craft:2,team:'Altamar Racing',aggr:.75,
   fear:{chop:.6,turn:-.02,chopR:.92}}];
const RIDERS=RACERS.concat(RIVALS);
const RIDER_ID=['vanjae','vaylon','deven','garrett','tory','andre','jj','gj','chris','dustin','camille','nico'];
const RIDER_REAL=[1,1,1,1,1,1,1,1,1,1,0,0];
```

- `makeSki` reads `RIDERS[ri]`. That is the same object for ri 0–9, so the sim is unchanged.
- In a pro field, a rival's craft comes from `r.craft`. The roster keeps `(i*2+1)%CRAFTS.length`.

**`gridUp` gains an optional ninth argument** `o={field, grid12:true, form, fear, aggr}`:

- **Without `o`, it runs today's path, byte for byte.**
- **With `o.field`** (an array of ri, the player included): a slot table of three rows of four, used only when `grid12`. The rows are at `FRONT`, `BACK` and `BACK-4` (the third row is a new constant `BACK2=2`, measured so the field fits on every PRO_TOUR course; R1 confirms it on each with `sim --pro`). The offsets across each row are `[-84,-28,28,84]×k`. `order` places the field in grid order; without `order`, the player starts on the front row's inside and the rest follow the field's order.
- **`o.form`**, `{ri: {top, turn, launch}}`: multiplies the ski's numbers after `makeSki`, under the summed cap (§0.2): when the sizes of the three add up to more than 0.02, all three are scaled down together.
- **`o.fear`**, `{ri: bool}`: when the moto's chop is at least the rider's `fear.chop` (0.6), the rider's fear applies unless `fear[ri]===false`. **Fear is form:** its `turn:-0.02` is added to the rider's form *before* the cap, so in a fear moto nothing else can lower Nico's turning further, and any other form he has that moto is scaled down with it (GDD 6.2). Its `chopR:.92` is the fear's own rough-water rating, not story form. Fear follows the chop, not a list of towns: with the conditions in §3.3 it fires at Doha (chop .6), Olbia in the maestrale, Toba, Daytona's moto 1 if the riders vote to race the break, Győr's moto 2 if they push into the storm, and Havasu's Crown motos and moto 4; never on Saturday's glass at Havasu. `nico_lesson` sends `fear:{nico:false}` and nothing else.
- **`o.aggr`**, `{ri: n}`: copied to `s.aggr`.

**`aggr` in `aiDrive`** (pro-only; `s.aggr` is undefined for every roster ski): when a turn buoy is between 2 and 6 path points ahead and the player is within 60 units alongside, the target lateral offset is biased toward the turn's inside by `aggr × 0.35 × lane`. It ships only if `sim --pro` stays clean. Otherwise `RIVALS[].aggr` is set to 0 and rivals keep ratings and form only (GDD 6.4).

**`W.ev`** (an array, created only by tele.js): pushes `{t, k:'hit', a:ri, b:ri, by:ri(behind), v}` in `collide` (in RA-11's version of it), `{t, k:'buoy', ri, v}` on a buoy hit with `vn<-70`, `{t, k:'bank', ri}` on a glance over 0.3, `{t, k:'land', ri, v}` on a landing whose speed loss is over `HARD_LAND` (a constant R1 sets with `sim --pro --crash` so a hard landing is rare), and `{t, k:'rescue', ri}` in `rescue`. Each push is guarded by `if(W.ev)`.

**Points.** `PRO_PTS=[25,20,16,13,11,9,7,5,4,3,2,1]` (courses.js). Free play's `PTS` and `PURSE` are unchanged.

**Performance** (twelve skis on a phone):

- `collide` goes from 45 to 66 pairs.
- The wake check is about 1.4× today's, and painting is two more 512 px skins.
- `G.skinTex` keeps 16 entries, and the race loads 12 keys, so nothing is evicted mid-race.
- The quality governor (`frame()`) already steps down (and, after RA-15, steps back when a drop did not help).
- Every rigged rider has `frustumCulled=false` (the racing audit's note), so twelve riders are always drawn; R6 measures it and culls riders by their skis' bounds if the phone needs it.
- R6 measures frame time in headless Chrome for regressions only. Dustin's phone is the judge; a screen recording is requested in P4 (§7), from the hidden address.

### 3.2 The player's racer (R2, R6)

- **`ME`** is a display override, never a mutation of `RACERS`: `{name, full, num, hull, trim, slash, plate, gear:[a,b]}`. It is set by `HS.racer(spec)` and saved under `pro.racer`.
- **The player's slot is `ri 9`** (decision 5) and keeps Dustin's placeholder ratings.
- **After `gridUp` in pro mode**, shell.js copies `ME`'s `name`, `full`, `num`, `hull` and `trim` onto `pl`, the same way `sel.paint` works today. Painting reads `s.name`, `s.num`, `s.hull` and `s.trim`, so the livery paints with no further change. R6 adds `s.gear` to the rider recolour (`g3RiderKey`, `g3RiderPaint`). The slash and plate colours go to `skinPaint` through `racer.slash`/`racer.plate`, defaulting to trim and white as now.
- **Names everywhere** go through `who(ri)`: `ME.full` for the pro player, otherwise `RIDERS[ri].full`. That covers results, standings, ceremonies, `craftOf` and `g3CerLabels`.
- **Number rule** (create.js, mirrored in bridge.js): 2 to 199, and none of 116, 3, 27, 114, 88, 31, 45, 96, 46, 11 or 7. The default is Dustin Charrier #40 in blue (`#1f5fd6`) and yellow (`#ffc62a`).
- **A livery for one open:** `HS.open({livery:{hull, trim, slash, plate, num, blank}})` paints over `ME`'s colours for that open only. The story uses it for **VOS's chrome wrap** while VOS sponsors you (`rules.sponsors.vos.wrap`, GDD 5.7) and for **the prologue's matte-black ski with blank plates** (`blank:true` paints no number; GDD 2.2). The hull description (`desc`) reads whatever livery the run was ridden in.
- **`HS.preview(on, spec)`** shows the player's painted ski turning on a turntable behind the creation form, using `g3Preview` (R6). The story layer is laid over the left 60% at most. While the preview is on, `CITYON` is false, `mode` is `'idle'` and the camera orbits.

### 3.3 Pro season, the split weekend and standings (R2)

**The racing save** is `holeshot.pro.ptour1` (prefix `pro.` through `HX.prefix`), and it is separate from `tour13`:

```js
{v:1, stop:0, m:0, r:9, c:0, pts:[12 zeros], wk:[12], mo:[], crown:{pts:[12], mo:[]}, grid:null,
 hist:[{stop, ord, mo:[[ri..]..], wk:[..], skipped, retired, forfeit}], seq:0, rep:[/* last 8 reports */], live:null}
```

**`PRO_TOUR`** (courses.js), one entry per stop. The story passes each moto's conditions as `cond`; the column gives the default and the variants the town's week uses (GDD §3, 4.5).

| stop | id | c | site | laps | motos | Conditions by moto | Grid |
|---|---|---|---|---|---|---|---|
| 0 | R1 | doh | harbour | 4 | 2 | base (chop .6) | qualifying; standings, by lots, if it slips |
| 1 | R2 | pat | jomtien | 3 | 2 | base (chop .55); `surf` only if the story calls it | qualifying |
| 2 | R3 | cay | cayman | 1 | **1** | base, or `norwester` after the forecast turns | **the standings** (no qualifying) |
| 3 | R4 | dab | daytona | 3 | 2 | moto 1: `break` (chop .6, the riders vote to race the break) or `offshore` (under .6, `dab_offshore`); moto 2: base | qualifying |
| 4 | R5 | olb | olbia | 4 | 2 | `maestrale` (chop .8) where the town's week calls it | qualifying |
| 5 | R6 | gyr | quarry | 3 | 2 | base (chop .05); moto 2 `storm` (chop .6) if the riders push into the storm | qualifying |
| 6 | R7 | tob | toba | 3 | 2 | base (chop .75) | qualifying |
| 7 | R8 | mia | basin | 4 | 2 | base; `alt:'stpete'` if the vote fails | qualifying |
| 8 | R9 | hav | havasu | 3 | 2 + `crown:2` | Crown motos `pm` (chop .8); moto 3 `am` (chop .3, Saturday morning); moto 4 `pm` | Crown moto 1: the standings; Crown moto 2: Crown moto 1's order; moto 3: Friday's qualifying; moto 4: moto 3's order |

**Booking a moto:** `proScore(order, out, o)`.

- **Ordinary motos:** add `PRO_PTS[i]` to `wk`. After the last moto of the stop, compute the weekend overall: the sum, with a tie going to the better last moto. Pay `PRO_PTS[overall]` to `pts`, push to `hist`, and advance `stop`.
- **Cayman** (`motos:1`): the moto is the overall.
- **Crown motos** (`o.nopts`): book into `crown` only.
- **The Desert Crown** is the best crown total over all four Havasu motos (the points table applied per moto), with a tie going to moto 4.
- **Points are never doubled**, Havasu included.

**The split weekend** (S4), with `HX.pro && HX.split`:

1. After moto 1's flag, `finish()` books the moto and builds the moto report. `HX.moto(rep)` is called inside try/catch.
2. The result plate shows moto 1's board with the button **"To the pits"**, which calls `hsExit()`.
3. The story's later `HS.open({mode:'tour'})` sees `m===1` and grids moto 2 in moto 1's order.
4. After moto 2, `HX.done(weekendReport)` is called and the plate says **"To the podium"**. The racing-side ceremony and championship ceremony are skipped in pro: the story plays the podium.

**Retire in pro:** in moto 1 it books the player out, and moto 2 is still offered. In moto 2 it books the player out and closes the weekend. Either way the report has `retired:true`.

**`HS.forfeit()`** (a moto given up without riding it: Rory's hospital in Doha, GDD 4.5): books the next unridden moto of the stop with the player as a non-start (no points for that moto) and the rest of the field ordered as `skip()` does; if it was the stop's last moto it closes the weekend, scored from the motos actually ridden. It returns the moto report with `forfeit:true` (and the weekend report, if closed), and calls `HX.done` as a ridden moto would.

**`HS.skip()`** (a missed stop, used for county time, an ultimatum or injury): orders the field by `launch+corner+chopR` plus form plus a hash term, books every moto of the stop with the player out, and returns the record.

**Standings:** `HS.standings()` gives position, rider, points, wins, podiums, last result, gap to the leader, and `alive`. `alive` means the remaining maximum, `PRO_PTS[0] × remaining stops`, is at least the gap. **Ties go on countback** (more wins, then more seconds, and so on), never by roster order (GDD 6.1; the same rule RA-13 gives free play's Tour).

**Auto pace:** in pro, `riv='auto'` is forced and saved as `pro.o8.pace`. It moves once per stop, after the last moto, **by RA-12's seconds-behind rule** (audit P12), and it does not move at all after a weekend with an open throw band, a forfeit or a retirement, so throwing never makes later races easier (GDD 6.1, 6.5). The class tabs and the rival-level buttons are hidden in pro.

### 3.4 Modes reached from the story (R2)

| Mode | Field | What it is | Report |
|---|---|---|---|
| `tour` | the pro twelve | A moto of the current stop | moto, then weekend |
| `quali` | the player alone | Two laps; lap 2 is the flying lap. Every other rider's time is `QREF[site][cond] × (1 − 0.6×(rating−1.03)) × (1 − form) × rivalSpec(pace).top⁻¹ × (1 ± hash·0.004)`. `QREF` comes from `sim --qref` (R4), run after RA-5 (which changes `rivalSpec`) and RA-17 (which moves start lines). | `{grid:[ri×12], pos, time}`, stored as `grid` for moto 1 (moto 3 at Havasu) |
| `practice` | the player alone | n laps on a site and variant (ride the course, one full lap at Cayman, the dawn ride, Hap's lessons, the rock pit, Cayman's practice-only Saturday) | `{best, laps, resc}` |
| `duel` | the player plus one | A one-lap match race: a rival by `ri` (Nico), or a guest ski (a town hero, built from `people.json` `guest`, using a hidden physics slot whose display and ratings are overridden, the way the drag rival is today) | `{win, margin, contact}` |
| `drag` | the player plus one | Today's drag, with `rival` taken from a guest spec (replacing `cityRival`) and `level` 0–2 | `{win, red}` |
| `run` | the player plus patrols | §3.7 | today's run result, using the fence words |
| `garage` | — | **Not available in pro** (S2) | — |

### 3.5 `window.HS` (bridge.js, R2)

```js
HS.city(on, {pro:true, prefix:'pro.', me:9, back:'Back to the tour'})   // pro sets HX.pro and HX.prefix; free play keeps its keys
HS.wallet(get, set)                       // as today: clean money is the story's
HS.racer(spec)                            // ME: name, num, livery; validated; saved under pro.racer
HS.preview(on, spec)                      // the creation turntable
HS.riders()      // [{ri,id,name,full,num,hull,trim,real,rival,team,launch,corner,chopR}] (ME applied to ri 9)
HS.calendar()    // PRO_TOUR with site names, laps, motos, crown, variants
HS.info()        // {stop, m, mid, motos, total, pts, pos, gap, leader:{ri,real}, alive, seq, pace, done, champ, crown, live}
HS.standings()   // [{pos,ri,id,full,num,real,me,pts,wins,pods,last,gap}]
HS.weekends()    // hist, compact
HS.report(since) // reports with seq > since, oldest first (kept: the last 8)
HS.open(c)       // §3.4 modes; keys below
HS.forfeit()     // gives up the next moto of this stop without riding it (§3.3); returns its report(s); calls no callback
HS.skip()        // returns the booked record; calls no callback
HS.newSeason({champ})                     // after the epilogue: new ptour1; the champion's plate is 1
HS.resetAll()    // a new season from creation
```

**`HS.open(c)` keys.** All are optional except `mode`. They are reset on every open, in `cityOff` and `hsOpen`.

| Key | Meaning |
|---|---|
| `done(rep)`, `exit()`, `moto(rep)` | Callbacks, each wrapped in try/catch; the contract is below the table |
| `edge:{top,turn,launch}` | Clamped by `clampEdge` to ±0.02 summed across the three axes (§0.2); becomes `HX.top`, `HX.turn`, `HX.launch` |
| `form:{id:{top,turn,launch}}` | Rivals, clamped the same way, with the rival's fear counted inside (§3.1) |
| `fear:{id:false}` | Cancels a rival's fear, and adds nothing else |
| `livery:{hull,trim,slash,plate,num,blank}` | This open's livery over `ME` (§3.2) |
| `aggr:{id:n}` | Grudge-raised aggression |
| `mark:['camille','nico']` | Marked rivals for the HUD |
| `band:{lo,hi,moto,vs}` | Shows the throw chip, and tele evaluates it |
| `cond:'pm'\|{...}` | A variant name or an override |
| `night:true` | Runs |
| `strip` | Banner text, for example "Pearl Cup · Moto 1" |
| `grid` | Overrides qualifying |
| `site`, `rev`, `laps` | For practice, duel and run |
| `guest`, `rival`, `bet`, `level` | Duel and drag |
| `run:{...}` | §3.7 |
| `nopts` | The Crown motos |

**The callbacks' contract.** `done(rep)` is data at the flag, once: the result plate is still on screen, so the story books the result and must not take the screen back (no `HS.city(true)`, nothing shown). `moto(rep)` is data: a moto's report as it is booked, which with a whole weekend in one open is moto 1's (the weekend's result follows through `done`). `exit()` means the screen is the story's: the player left the plate or the pits, or retired. All three are forgotten at exit, so `HS.forfeit()`, `HS.skip()` and later opens never call a stale one; forfeit and skip only return their reports. The story's adapter (`HSX.open` in money.js) holds the result until `exit`, then shows the story and calls its caller's `done` with it. `HS.open` returns false when it opens nothing, and the adapter then never hides the story. The keys do nothing while `HS.preview` is on, and a key typed into a field is never the racing's. An unknown `run.site`, `site` or `grid` id is logged with `console.warn`.

**`HX` gains:**

- **For the session:** `pro`, `prefix`, `me`, `back`, `split`.
- **Reset on every open:** `launch`, `moto`, `form`, `fear`, `aggr`, `mark`, `band`, `cond`, `strip`, `grid`, `guest`, `nopts`, `livery`, `seqAt`.

### 3.6 Reports (R3, `tele.js`)

`teleBegin(W, o)` sets timing points at each turn buoy and the line, and `W.ev=[]`. `teleStep(W, dt)` runs every update step in `tour`, `duel` and `quali`, and costs O(skis). `teleReport()` builds the report.

**Moto report:**

```js
{seq, kind:'moto', stop, m, site, cond, pace, nopts,
 grid:[ri..], ord:[ri..], rows:[{ri, t, gap, laps:[...], best, fin}],
 holeshot:ri, t1:[ri..first 4 into turn 1], fast:{ri, t, lap}, leaders:[ri per lap], changes:n,
 passes:[{t, lap, at, by, on}] /*≤60, the player's first*/, inc:[{t, k:'hit'|'buoy'|'bank'|'land'|'off'|'rescue', ri, with, by, crash}] /*≤80*/,
 me:{grid, place, gained, ahead:{ri,gap}, behind:{ri,gap}, best, pb, top, clean, passed:[ri], passedBy:[ri], resc, crashResc, crash:bool, retired, forfeit},
 rivals:{camille:{place, dnf, ahead:bool, contact:bool, cleanPass:bool, iStarted:bool}, nico:{...}},
 band:{inBand, lastRatio, lostLast, incLast, verdict:'ok'|'obvious'|'outside'|'dx'}, wk:[weekend points so far]}
```

**Weekend report:** `{seq, kind:'weekend', stop, ord, p1, p2, wk, series:[pts], tie, standings, leader, gap, alive, final, champ, crown:{pts, ord}?, skipped, retired, forfeit, band, motos:[seq, seq]}`.

**Classifications:**

| Term | Rule |
|---|---|
| Crash rescue | A rescue within 2 s after a `hit` involving the ski or a `land` (a hard landing) by it. A rescue for wandering off course, a plain spin or a missed buoy is not a crash (GDD 5.4, bible 1.9). |
| Hard crash | 2 or more crash rescues in a moto, or a DNF or retirement after a crash rescue. `sim --pro --crash` reports the rate for the player's bot at each pace; the target is an occasional event (about one to three a season for a mid-pack player). If it is more than about one weekend in five, `HARD_LAND` and the 2 s window are tightened before the lines are tuned. |
| Clean pass | No `hit` between the pair within 2 s before or after |
| "Contact you started" | A `hit` where `by` is the player (the player was the overtaking ski) |
| The throw verdict | GDD 6.5, computed here |

The story decides what the throw verdict costs.

**Flashes:** "Passed Nico" and "Nico passed you" are called from tele through `flash()`, for marked rivals only, at most one every 3 s.

### 3.7 Runs and the law on the water (R5)

**`run` keys:** `{type:'drop'|'chase', name, site, rev, laps, cops, level, pace, night, cap, shake:true, cutoff:true, boat:n}`.

**Patrol AI:**

| Mechanic | Rule |
|---|---|
| `cap` | The bust gauge stops at `cap` (90 in the prologue). A cap of 100 or more is no cap. |
| `shake` | A `hunt` ski that hops off a wave at more than `HOP*1.4`, clips a turn buoy, or hits land at more than 0.4 goes into `s.spin=3` seconds: throttle 0 and a yaw drift. The bust gauge drains by 25. A clip `{kind:'shake'}` goes into the run result's `shakes`. Gated on `W.run.shake`, so ordinary races cannot reach it. |
| `cutoff` | With 2 patrols, the second targets the player's line 8–14 path points ahead (a cut-off) instead of sitting on the player |
| `boat` | The patrol boat: a `hunt` hull with top ×0.85, turn ×0.6 and a wider collision radius, drawn by `g3BoatGeo2` (in run.js). Its spotlight is a cone in `runOverlay` toward the player; inside the cone the bust fill is ×1.3. |

**Kept departures from the table (R5, as built and tuned):** a shaken patrol stays out for the rest of the run after its 3-second spin, it does not rejoin; in the boat's spotlight the gauge's drain in clear water is slowed to ×0.7, as well as the fill being ×1.3; and a hop only shakes a patrol that is within 260 units of the player with its bars turned (more than 0.25), so a patrol far behind does not throw itself off.

**Nobody loses them by stopping.** The chase's "clear" timer (six seconds with no patrol in sight ends a chase as Lost them) only counts while the player rides at 55% of their top speed or better. A player below 45% of it for a second is sitting: a patrol that has gone past turns and comes back down the course, and any patrol close by steers straight at them and stops on them, where the gauge fills fastest. This applies to every run; `tools/chase.mjs` without flags is unchanged by it.

**Broken water (`RUN_CHOP`, `runSite` in core.js).** On the two flat courses a story run (one that asks for `cap`, `shake`, `cutoff`, `boat` or `hold`) adds rough-water zones at a bend, where a hunting patrol can be thrown off a wave top: two on `lagoon`, one on `river`. They are ordinary zones on the site as loaded, so the water and the map show them; ordinary races and old runs never have them.

**Results:** the run result reports `how:'made'|'lost'|'gone'|'pinched'` with the cards **Made it**, **Lost them**, **Cargo gone** and **Pinched** (S12), plus `shakes`, `seen` (seconds inside the cone) and `cargo`. `site` is the course's id and `siteName` its name.

**Where runs come from:** a row in `<c>/runs.json` (§2.3), started by a `run` effect or by Miami's night offer. The Havasu bag run is the row `hav_r_bag`: `havasu` reversed, at night, from the bridge end, with the Havasu cards able to take patrols off. `law.js` sets `mia_run_any` the first time a Miami night run the player chose ends (not the L0 prologue flash runs) (CODEFLAGS, §6.1).

**`lawFor(bars, cards)`** lives in `law.js` (K6):

| Bars | Patrols | Pace and level |
|---|---|---|
| 1 | 1 patrol ski | 0.35 / L0 |
| 2 | 2 with cutoff | 0.45 / L1 |
| 3 | 2 plus the boat | 0.55 / L2 |
| 4–5 | Consequences, not hunters (GDD 5.3) | — |

Ally cards and bought edges remove patrols or delay their launch (`hold`).

**`tools/chase.mjs`:** with no flags its output is unchanged. `--pro` runs `shake`, `cutoff` and `boat` on lagoon (night), river, havasu and daytona at levels 1–3, and ends with the sitting duck (a rider who brakes after 1, 4 or 8 seconds and stays stopped, in a chase and on a drop), which must be made 0% of the time. **Target:** a bare ski copes with 1–2 bars, 3 bars wants shakes, and skill beats numbers.

### 3.8 New courses and conditions (R4)

**Courses** are appended to `SITES` from `courses.js`:

| Id | Built from | Conditions |
|---|---|---|
| `harbour` | Quay walls as `obj` land blobs, two breakwater gaps | **chop 0.6** (GDD §3: Doha is one of Nico's fear rounds); 4 laps in PRO_TOUR; a night variant for the set piece |
| `olbia` | A `harbour` geometry between two piers | `maestrale` variant chop 0.8 |
| `quarry` | A roughly rectangular lake with `banks` | chop 0.05; `storm` variant chop 0.6 |
| `jomtien` | `pattaya` ctrl with the swell cut | chop 0.55; a `surf` variant restores swell |
| `toba` | A shore-side course after `glacier` | chop 0.75; a short-period swell |
| `basin` | `arena` geometry, one grandstand side (`bowl` on one edge) | |
| `stpete` | `daytona` ctrl without surf, with a pier, its tight slalom widened so it reaches 0 off-course steps | |

**Each course needs** (all new courses carry `pro:true`, so free play's picker never shows them, S1):

- a `PAL3` palette, `flora`, and `g3Extra` scenery (pro3.js);
- a display name for the pro HUD and results (and for free play, if Dustin ever wants them there);
- a start point with a real run to turn 1 (RA-17's `start`);
- `sim --pro` at every pace in both directions: 0 rescues and 0 DNF always, and **0 off-course steps on every new course**. On the existing courses the pro season uses, the gate is GDD §3's: `havasu`, `daytona` and `jomtien` (built from `pattaya`), which already show off-course steps in today's sim, are held to **no worse than the baseline** until RA-4 lands, then 0 on `havasu` and `jomtien`; `daytona` stays at "no worse than the baseline" even after RA-4 (its turn-1 surf break is a physics question outside that fix);
- a map thumbnail that `siteIcon` can draw.

**Variants:** `VARIANTS[site]` = `{am:{chop:.3}, pm:{chop:.8}, break:{chop:.6}, offshore:{chop:<.6, ...}, storm:{chop:.6}, maestrale:{chop:.8}, norwester:{zones:[...]}, surf:{swell:{...}}}`. `daytona`'s `break` is the surf course when the riders vote to race the break (chop .6, so Nico's fear applies); `offshore` is the calmer "moved offshore" course (under .6, no fear). `variant(site, cond)` returns a shallow clone with the same `id`, so palettes still resolve. `loadSite` uses it only when `HX.cond` is set. Free play never sets it.

**Night:** `g3Night(true)` darkens the sky and fog, lights the work lamps and nav lights, and is used by runs. In 2D, the overhead `lightCv` is replaced by a dark wash.

**Rename:** free play's `cayman` display name becomes "Island Run" (GDD 1.2). That is a string only; the id stays.

**Deferred:** the harbour rebound term (a `waveH` and `WAVE_GLSL` change) is out of this build.

### 3.9 Pro screens (R6, R2)

- **Marked rivals:** tags in their hull colours, always shown (2D `tag()`, 3D `g3Tag`). A sub-HUD line `Camille +1.2 · Nico −0.8` (seconds, by path distance) replaces `gapB` when marked rivals are set.
- **The throw chip:** "Band 5–8" or "Behind Nico" under the position, in amber.
- **Results:** 12 rows. The craft column shows the team for rivals, `#num` for real riders, and "You" for the player. Real manufacturer names are hidden in pro. The stat cells are holeshot, fastest lap, and your duel ("vs Nico +0.4").
- **The plate** must fit 12 rows at 390×780 without sideways scroll. The board may scroll inside the plate.
- **Free play's screens are unchanged by the pro work** (the audit's packages change them on purpose): the new courses stay out of the picker (S1), and the only visible change from the pro work is Cayman's name. Checked by smoke screenshots.

### 3.10 What must stay byte-identical, and how it is checked

1. Before any core.js package, run `node tools/sim.mjs > sim0.txt` and `node tools/sim.mjs --grids 0,3,6,9 --contacts > simc0.txt`. After the package, run them again and `diff`; it must be empty.
2. Do the same with `node tools/chase.mjs` and `chase0.txt`.
3. `tests/bridge.mjs` snapshots every free-play key in localStorage, runs a pro weekend and a free race, and compares.
4. The racing audit packages (RA-1 to RA-18, §7) are the only ones allowed to change the baseline. Each publishes the new `sim0.txt`, `simc0.txt` and `chase0.txt` with a written diff summary, and every later package compares against the latest of them. `chase0.txt` stays byte-identical through every RA package except RA-16's step B (the audit's own rule: patrol skis are exempt from every AI and contact change).
5. **Until merge two,** audit packages must not change the shape of a free-play key that the frozen root also reads. A new optional field is fine (RA-13's tour seed); a changed meaning needs a new key (RA-15's `o18.q`), as the house rule already says.

---

## 4. The story kernel

### 4.1 Save `tour1`

```js
S = { v:1, seed, made:dn,
  me:{first, last, num, liv:{hull,trim,slash,plate,gear:[a,b]}, eye:'everyone'|'men'|'women'},
  dn:0, sl:0, li:0, leg:'L0', c:'mia', wd:1, at:'bay7', lodge:'home', ph:'home',
  en:80, mood:60, sk:{ride:0,wrench:0,charm:0,fit:0,flow:0}, hung:0, banged:0, wear:0, spare:0, rental:0,
  cash:6200, dirty:0, debt:{boyd:0, fav:0, since:null, vos:0}, roof:0, wash:{}, claims:[], bay7Due:0, parts:[], c14:0,
  heat:0, lheat:{}, desc:null, case:0, pin:null, impound:0,
  fol:2400, clip:null, clips:[], press:[], ep:[], spm:50, spon:{}, mus:{rep:0, tracks:[], label:'', shows:[]},
  rv:{camille:{g:10,r:20,h2h:[0,0]}, nico:{g:40,r:10,h2h:[0,0]}}, res:{}, seq:0, edge:[], rform:{}, band:null, bets:[],
  pp:{}, cast:{}, f:{}, bt:{}, se:{}, sec:[], ult:[], prom:[], inbox:[], calls:[], keeps:[], cards:[], side:'',
  adr:0, fly:{}, trav:'', hv:[], visited:[], bl:[], log:[], pend:[], cut:null, irq:0, over:0, fin:null, seen1:{} }
```

- **`f`** holds `{flag: {d:dn, r:round}}`, so `since` and `sincer` both work.
- **`parts`** holds the story part ids on the ski (S2); **`c14`** counts VOS clause-14 breaches; **`hv`** lists the people holding a `hv_<id>` promise and **`visited`** the packs you have been to (§4.4); **`seen1`** records which top-bar meters have been introduced (§4.12).
- **`res[leg]`** holds the weekend record (§3.6, reduced) plus the bands the story computed.
- **`pp[k]`** is `mkp()` plus `sp`, `jl`, `wo`, `st` (state 0–8), `excl`, `hid`, `trav`, `taken`, `cx`, `bid:[asked, answered]`, `lied`, `told`, `prom`, `ult`, `wait`, `cs`, `dv`, `gl`, `chat`, `met`, `seen`, `know`, `mood` and `mem`.
- **Size budget:** under 200 KB. 67 people × about 400 B, the log capped at 60, the backlog at 200 lines.
- **Saves happen** at every `slotEnd`, every seam, and every `did1`.
- **On load:** `HS.report(S.seq)`, applied in order and each once (§4.9). If `S.cut` is set, the scene resumes on its panel.

### 4.2 The clock (K1)

- **Days:** `dn` counts days since 2026-11-01, so 0 is Sunday 1 Nov 2026 and `dow = dn % 7`.
- **Slots:** `sl` runs 0–3 for m, a, e and n, at the anchor hours 8, 13, 18 and 22 (S7).
- **`slotStart()`:**
  1. Run `SLOT_HOOKS`: calls ringing, the adrenaline window decay, and local hap rolls.
  2. If the week template or a pack beat has a fixed item for (leg, wd, slot), play it.
  3. Otherwise show the free-slot choice on Here, with **"Skip to …"** naming the next fixed beat (GDD 4.1).
- **"Skip to …"** spends every free slot up to the next fixed item as rest (energy restored as resting does), taking no offers. Texts and calls still wait for you; the slot hooks and daily hooks run for each slot and day passed, exactly as if you had rested, so no clock is cheated. It never skips past a promise due in between: it stops at that slot and says why.
- **`slotEnd()`:**
  1. Charge energy.
  2. Save.
  3. Advance `sl`. After Night comes sleep: energy restored by the lodging tier, `dn++` and `DAY_HOOKS` (§4.3).
  4. Run `legCheck()`.
- **What uses a slot:** talking to someone, a place action, a beat at a place, a date, a ride, a show, resting.
- **What does not:** moving between places, the phone, posting, Bank, looking at tabs.
- **Street encounters** roll on a move: at most one per slot, never in a fixed slot, and never with `crime:false` content in a town that forbids it.
- **Hours** only drive schedules (S7) and photo light.

### 4.3 Daily hooks (in order)

1. Heat decay, and the description fading after 7 days without a witness.
2. The contact clock, nags and endings by roll, weighted by style, for partners out of contact (§4.6).
3. Secret leak rolls, then weekly weight decay on Mondays.
4. The `wait` clocks.
5. Straying by neglect (romance brief 6.7).
6. Betrayal-by-neglect candidates (GDD 5.4).
7. Debt interest on leg change.
8. Streams pay weekly (music).
9. Sponsor checks on round change.
10. Mood drift.
11. The texts queue (`morning()`).
12. `folkDay()` (`ev:'am'` beats, one per morning by `pri`).
13. The morning recap queued.

### 4.4 Legs, travel and packs (K2)

**`legCheck()`:** when `dn` passes a leg's last day, or its `depart` slot, it runs:

1. **Departure:** the `depart` cutscene. On Miami legs this is "Who drives you to the airport?": the person asked gets spark +5 and bond +3, and others with a claim get jealousy +5. The flight goes through the `gate` and `plane` sets.
2. **Choices for a road leg:** freight or rental, and the lodging tier. Each shows its cost.
3. **Charges:** freight, tickets, lodging × nights, entry, and Bay 7 rent per leg.
4. **The gap** (if any): one `gap` panel (the leg's `gap` text), then **"Who did you call most?"** (bond +5 and spark +3).
   - Living costs are charged for the gap's weeks.
   - Heat decays by the gap's days.
   - Arc clocks advance one step.
   - Every contact clock resets at the gap's end, so no partner is lost to a gap (engine survey R11).
5. **`packIn(next.c)`**, then commit the leg change, then the arrival beat (`ev:'arrive'` or the `1m` fixed seam). **Travel only completes once the next pack is in memory.**

**Always loaded:** `tour.json`, `tr`, `mia`, and **`packs/epi.json`**: every person's `dock` and `epi` blocks, every town heart's `follow` block, and `tr/endings.json`, with the record of which pictures they need. So a follower, a heart who meets you at Havasu and every epilogue card still work after their town is gone (GDD 5.4, §10; bible 0.2).

**`packIn(c)`:**

1. Fetch `packs/<c>.json` (the service worker has it). Check `v` against `PACKV[c]`; on a mismatch, reload once, guarded by sessionStorage.
2. Swap the town tables (`L`, `WHO`, `SCHED`, `ACTS`, `DATES`, `HAP`, `STREET`, `TIES`, `KITS`, `LABELS`, `RUNS`) in place.
3. Add the town's people to `P` with `c`. `tr` and `mia` people are always loaded.
4. Rebuild the indexes: `LN`, `BEAT` (with `var` groups, hosts and hubs), `CALLS`, `TEXTS` and `PICNAME`.
5. Set `--accent` and the map, and put `S.at` at the `stay` role place. Add `c` to `S.visited`.

**`packIn(c, {guest:true})`** loads a pack's people, their lines and its places table (for `<c>:<place>` references and the place photographs) **without** swapping the town tables. At R9 (on arrival) and at the epilogue, `road.js` guest-loads **every pack in `S.visited`**, so a heart from Pattaya can stand on the Havasu shore and a card from Győr can play at Noche Buena.

**`packOut(c)`:** drop that town's people from `P`, keeping `S.pp`, **except** a follower (`pp(k).trav`) and anyone holding a `hv_<id>` promise (`S.hv`): they keep their record, their lines and their pictures all season. A follower speaks and keeps hours from their `follow` block, whose schedule uses only `@role` rows and travel sets, so it resolves in any town. Send `{prune:c, keep:[...]}` to the service worker, with `keep` listing the pictures of those people and of `epi.json`.

**`inTown(k)`** is true when any of these holds:

- `P[k].c === S.c`;
- `P[k].tour` and the person's schedule resolves in this leg;
- `pp(k).trav` (a follower, from the next race leg after they joined);
- `k` holds `hv_<k>` and the leg is R9 (they come to the finale if both of you are still free);
- `S.fly[k]` covers today;
- `k` is on this leg's `crew` list.

`where(k)` returns null when k is not in town.

### 4.5 People and castings (K3)

- **Castings.** `S.cast[k]` locks at the first meeting: the player's `eye` setting, or the role's designed casting for "everyone". Before the first meeting, `castOf(k)` follows the current setting. `castOf` feeds tokens, photo keys and live lines. A panel's **`castKey`** is the sorted castings of the two-casting people in it (`camille:w,nico:m`); it picks that combination's own picture, establishing shot and chain (S10).
- **Met.** The first time you speak with anyone (answering their call counts), the engine sets `<pack>_<id>_met` (GDD 5.4), so beats can read who you have met.
- **`stage(k)`:** trust under 20 is −1; otherwise bond under 15 is 0, under 35 is 1, under 60 is 2, and 60+ is 3 (as the city).
- **Ties and gossip:** from `people.json` `ties`, shared across packs. A tie to someone out of town is weighted at 0.1.

### 4.6 The relationship model (K3, `love.js`)

| Mechanic | Rule (numbers from `tour.json` `rules.love`, seeded from GDD 5.4 and romance brief 2–7) |
|---|---|
| Meters | Bond, trust (with a scar cap), spark (shown only as tells at 20, 40, 60, 80 and "Cooling"), jealousy (only with a claim, or spark 50+), worry |
| Spark rises | A tone in `tones.love` +4 to +8, a hated tone −3, a new date plan +6 (repeat +2), shared danger +8 to +15, apart with contact +1 a day up to +7, ×1.5 inside the adrenaline window |
| Spark falls | −1 a day after 3 stale days together, −5 after a fight. The floor is 25 at state 5. Rory's gains are halved until `rory_lit`. |
| Jealousy | × style (secure 0.7, anxious 1.5 and fades at half speed, avoidant 1.0, volatile 1.3). Thresholds 30 (a text), 50 (a call, or a confrontation if volatile), 65 (a confrontation beat), 85 (they act). |
| States and gates | GDD 5.4 table. A gate opens an option, never an outcome. At most three ♥ choices a day. Every ♥ scene also offers a choice without ♥ (checker). |
| Limits | The town `limit`, people's `lock`, `sober`, `young`, `shield`, and the leverage rule. `heart` choices are hidden (not shown disabled) when blocked, so the player sees no ghost options. **A `lock` hides ♥ choices only:** a choice's `tone` still moves the locked person's spark by their loved and hated tones (Quinn while she holds footage, Sacha before the recusal), so a romance can open late without starting from nothing. |
| Secrets | `{k, o, w, kind, day, src}`. Each morning, leak chance = w/100 × (0.05 + sources), capped at 0.4. Sources: a tie in common +0.5 each, a posted clip with k +0.8 for 3 days, a rival who knows +0.5 (doubled on a race day you beat them), a bad-ended fling +0.6, Lux in town +0.3, +0.1 per 100k followers, team hotel +0.2, the nice place ×0.5. Weight falls 2 a week after leaving the town. Quinn never rolls: she decides by bond and trust. |
| Confrontation | Confess, Lie (0.3 + 0.05×Charm + 0.004×trust), Blame the moment (a kiss only), Walk out. Outcomes per GDD 5.4. |
| Contact clock | `cx` is the day of last contact (a call, an answered text, being together, `cx` fx). A nag at 4 days; an end roll from 10 days, weighted by style, never certain, always through a scene. Gaps reset it (§4.4). |
| Bid ledger | Per partner per road leg: ≥80% answered gives bond +4, trust +2, spark +4; under 50% gives bond −6 and jealousy +10; under 30% two legs running means on a break. |
| Homecoming | On the first day of a Miami leg, per partner: idealised (≥80% answered), strangers (under 50%), suspicious (jealousy 50+), or the idealisation gap (spark − bond ≥ 25: day 2 queues a fight). |
| Fly-outs and surprises | A fly-out arrives wd4 Evening, Thursday (S5). A surprise "Look up." rolls at bond 70+, anxious, jealousy 40+, or 15%. |
| Ultimatums | At most 2 per person. Due-date checks happen in the daily hooks. |
| Followers | One at a time (`trav`). They join the paddock from the next race leg and meet the Miami partner at the next homecoming. |

### 4.7 Heat, the description, the case (K6, `law.js`)

| Rule | Detail |
|---|---|
| Heat | 0–100. Bars at 20, 40, 60, 80 and 95. Miami heat persists. Decay: −3 a day in Miami (−1 at 3+ bars), −2 a day away. |
| Local heat | Daytona and Havasu (`leg.heat:'local'`) keep `lheat[c]`, which resets on leaving. Abroad there is no heat: the checker refuses `heat`, `lheat`, `bars` and runs in `crime:false` packs (§2.3). |
| Rises | GDD 5.3 table. At 150k+ followers, every night run adds +3 (exposure). |
| The description | `{hull, trim, num, seen:[k], dn}`, written by a witnessed run or a chase clip that shows the hull. Shown as a card in the top bar. On a Florida race morning with a matching livery, Brito's (or Hollins's) pit scene is queued as `ev:'pre'`. A respray ($1,800 dirty) or the spare breaks the match. |
| Bars 4–5 | Consequences: a raid on Bay 7 (40% of dirty money impounded, a lost slot). A warrant (the airport stop on the next Miami landing starts Pinched). |
| The case | 0–100. Only `case` fx and evidence events move it; never dice. At 40, an inspection or a raid can find something only if **`tr_case_tip`** is set: someone passed the law information about you. A person's beat sets it with `fx.flag` (Ronny reporting while still on Boyd's payroll, Quinn airing raw footage; bible 7.2 lists them), and the engine sets it when a fling that ended badly holds a `crime` secret about you, or when a betrayal-by-neglect candidate acts (GDD 5.3, 5.4). At 60, the indictment flag (Act V). |
| Pinched | A chapter: Lionel ($3,000–12,000), a favour (opens the informant thread), or time (days in county; `HS.skip()` when it crosses a race leg). Impound means the spare, the Heron, or Lourdes's demo ski (top −0.01). Your one call goes to the highest-trust person with money. A bust never ends the season. |

### 4.8 Money, fame, music, sponsors (K6)

All numbers come from `tour.json` `rules`.

**Money:**

| Balance | Rules |
|---|---|
| Clean | `S.cash`, exposed to the racing side through `HS.wallet` |
| Dirty | `S.dirty`, shown in the top bar while above 0. A search seizes anything over $20,000. Dirty spending in sight: heat +10 and a radio line. |
| Bets and bands | A bet is priced from your expected place (`rules.bet`, §2.2): at most $10,000 staked, a payout never over $40,000. A band's fee is $10,000–40,000; landing outside it costs 1.5 × the fee. At most four offers a season. |
| Washing | One route per front, $10,000 per front per leg. Each wash makes a `crime` secret with the front's owner. Using the Vos wash once marks it for `mia_vos_clean` (CODEFLAGS). |
| Boyd's debt | No interest until R2, then 10% a leg. Favours are recorded as `debt.fav`. |
| VOS's debt | `debt.vos`: what a clause-14 clawback could not take from clean money. Lionel can fight it. |
| The roof | `roof` progress shown under the Next line from L4. Due day 304 (1 Sep 2027). |

**Fame** (GDD 5.5): followers, clips from reports, viral chance 5% × quality (+10% in a winning week), ×10 the gain. Thresholds 10k, 50k, 150k, 500k and 1M. Three press headlines a weekend from `tr/press.json` and the town's `press`; a headline about crime conduct uses only `{mynum}` and `{desc}` (§2.10). *Wake Line* episodes. The radio.

**Music** (GDD 5.6):

- Studio sessions (`tap.js`): quality 1–5 from accuracy and Flow.
- A release needs 10k followers. Streams pay $100 × q² a week, decaying over 4 weeks.
- A hit (q4+ and a viral roll) gives +50k followers, +15 music rep and $3,000.
- A song about a person: spark +10 or bond +5 for them; jealousy +15 for everyone else with a claim.
- Shows pay $500–5,000 by rep and cost 30 energy. A show after 1 a.m. on a race eve costs edge. Miami's club is one of the eleven Miami places (from 50k followers; §8.1 on its name).
- **Lux follows you** (`lux_follow`) as a fixed L7 beat if you have played at least one show (`shows`), or the day you pass 150k followers if that comes first. **The label** calls once `lux_follow` is set and music rep is 50+. Nothing in the music arc or Lux's romance waits on 150k. The opening slot.

**Sponsors** (GDD 5.7):

- Four sponsors, with one sponsor mood.
- The review is L7 wd2: at 30 or under, the weakest deal drops; at 70+, every deal pays +25%.
- Clause 14 counts **events, not headlines** (1 Dec 2026): a run seen, an arrest (one from a run is that run's event), a reviewed throw, a posted chase clip, and the papers about any of them carry the event's key, so one event is one breach at 2+ bars, however many papers print it. A first breach booked after the round's $2,500 was paid takes it back. Engine numbers read from `tour.json` rules with defaults in money.js `K6DEF`: `music.window`/`good`/`narrow`/`min` (105/95/20/4 ms), `spm.review.wd`, `heat.descDays`, `case.found`, `fame.clip`, `fame.crash` (a crash clip), `fame.pass` (each marked-rival pass, `res.mpass`), `money.ruin.sale`. Havasu cards (`hav_card_`) count only on `hav_r_bag`, `hav_card_hose` only with the Brito or Kerr side; other packs' cards only on their own pack's `cards:true` runs. With the spare (`mia_spare_bought` or `mia_heron_restored`) an impound costs no top speed. The follow gate has no engine threshold (`gates.follow` is unused): the choice's own `need` and `when` decide.
- Clauses are checked on events. **VOS clause 14** (`rules.sponsors.vos.c14`): a crime-tagged headline, a posted chase clip that shows your hull, an arrest or a reviewed throw while you are at 2+ bars is a breach; the first withholds that round's $2,500 and costs sponsor mood −10; the second ends the deal and claws back the $15,000 signing (any shortfall becomes `debt.vos`); moot from R6, when VOS's payments bounce. While VOS sponsors you, race.js and law.js open every ride with `livery` set to the chrome wrap, which is also your hull description.
- Contingency claims are a Sunday-night choice unless Rory's trust is 60+.
- The Northwake offer is made if you are top 5 after R4. **Marisa's offer to Rory** fires for every player at R6 wd3 (GDD 5.7), whatever you did.

### 4.9 Race week (K5, `race.js`; GDD 4.2, 4.5)

**Engine seams** from the week template:

| Seam | What happens |
|---|---|
| `ride` | Two practice laps in the town's conditions (one full lap at Cayman). Ride XP. |
| `dawn` | The 60-second scouting lap, or skip it. +0.005 edge for the weekend if ridden. |
| `bay7` | Bay 7 on a Miami leg's first afternoon (and R8's): service, parts, Rory. |
| `meeting` | Riders' meeting and tech: one panel, plus the pack's beats. |
| `quali` | `HS.open({mode:'quali'})`. On failure or skip, the grid goes by standings, by lots at round 1. |
| `practice` | Cayman's Saturday: practice laps only; the Island Run's grid is the standings. |
| `hosp` | Sponsor hospitality: beats; Fathom pays for top qualifier. |
| `pre` | One panel at most; sabotage and Brito's pit visit (`ev:'pre'`). |
| `moto1` | The worth card, the pontoon (the holder, a rival beside you), `HS.open({mode:'tour', split:true, ...})`, then `between`: the leaderboard, Rory's wear call, and **one scene**: a pack beat due here (`ev:'between'`: Camille's med tent at Toba, Rory's heat illness in Doha), otherwise one visitor. |
| `between` | The same pits scene in a slot of its own (Havasu, after moto 3). |
| `press` | Two panels, one choice. Camille and Nico share one scrum: one host beat and its parts. |
| `morning` | The kiss for luck: the highest-spark person in the paddock, not when hungover, not in Doha (a hand on the shoulder). |
| `moto2` | As moto 1, then the podium. **Champagne** is for the podium only: you pick who comes up, and the photo posts. Then the press conference (3 questions), the standings card, and at most one `post` beat. |
| `moto` | Cayman's Island Run, the weekend's only moto (Easter Monday afternoon), then as `moto2`. |
| `resolve` | The town's `!resolve` `var` group by band (S8), with any rival's or traveller's Sunday-evening scene as a part of it. After a hard crash, the med tent replaces it. |
| `crown`, `moto3`, `moto4` | Havasu (GDD 4.5, §2.2's seam table). `moto4` ends with **the post-race hub**: up to three `post` beats (Yoyi's credit, Quinn's last interview, Hap's call), all before `!enddock`, so every scene that can change who waits plays before the dock. |
| `depart` | "Who drives you to the airport?", on a Miami leg's last afternoon, or where the leg's `depart` puts it. |

**What the seams between the motos may read** (GDD 4.5, bible 1.9). The pits (`between`), the press scrum, Saturday night and race morning may read **moto 1**: `m1`, `contact`, `mahead`, `mbehind`, `rm1` and `rdnf1`. Only scenes after the weekend's last moto read the weekend result (`res`, `ahead`, `behind`, `rres`, `raced`).

**`HS.forfeit()`** is the one way to give up a moto without riding it: the `forfeit` effect (Rory's hospital in Doha) calls it from the pits, and the weekend is scored from moto 1 alone.

**The worth card** is a `card` panel. It shows:

- the purse;
- sponsor bonuses;
- the title maths ("win and you lead Camille by 3", using `HS.standings`);
- each marked rival's stake;
- open bets or a throw band;
- who is watching;
- the edge sheet.

**The edge sheet** lists every source, each with its sign, and the total after the summed cap (§0.2), with a line saying when the cap scaled it down:

- energy band, Fit, hungover, banged up;
- Ride in rough water (chop 0.5+);
- holder;
- matched setup;
- rental;
- dawn ride;
- sabotage;
- story parts (`S.parts`, from `rules.parts`), and illegal or factory parts;
- wear (over 60: top −0.01; over 85 unfixed: −0.02);
- cards;
- the Havasu wind.

**Applying a report** (`applyReport(rep)`, idempotent by `seq`):

1. Store it in `S.res[leg]`.
2. Update `rv` (GDD 6.4 events from `rep.rivals`).
3. Apply stance effects to everyone with a stake (GDD 5.4 table). Bond, spark and worry changes are applied automatically. The words come from each person's `race` lines.
4. Open the adrenaline window.
5. Queue clips (holeshot, a pass on a marked rival, a win, a crash).
6. Pay the purse and moto wins.
7. Queue claims.
8. Story wear: +8 a moto, +6 in rough water, +5 per rescue (a part that slows wear scales this).
9. Book the throw verdict, and check VOS clause 14.
10. Mark `raced`.
11. Queue `post`, `call` (the Sunday-night call round for `remote` race lines) and press items. On R9, `post` is the post-race hub and nothing is queued after `!enddock`.

**Real riders:** if a real rider won or leads, the story says "the winner" or "the points leader" (`{winner}`, `{leader}`). No real name enters story text except through data-built cards.

### 4.10 Events (`S.pend`)

| Event | What it does |
|---|---|
| `beat:<id>` | Play a beat |
| `ask:<id>` | Show a text |
| `call:<id>` | A call rings |
| `recap` | The morning card |
| `arrive:<leg>` | The arrival |
| `depart:<leg>` | Departure |
| `gap:<leg>` | The gap |
| `home:<k>` | A homecoming |
| `leak:<i>` | A confrontation |
| `ult:<k>` | An ultimatum |
| `nag:<k>`, `end:<k>` | Contact-clock scenes |
| `surprise:<k>` | "Look up." |
| `pinch` | The Pinched chapter |
| `raid` | A raid |
| `brito` | Brito's pit visit |
| `between` | The pits after moto 1 |
| `post` | After the weekend |
| `medtent` | After a hard crash |
| `epi` | The epilogue |

Split at the first `:` only. Dispatched only when no dialog is open, as in city.js L600.

### 4.11 The cutscene player (K4, `cut.js`)

**Calls:** `cut(title, panels, end, o)`. `o` takes:

- `src`, the scene id (persisted in `S.cut={src, i}` so a reload resumes on the panel);
- `lock`;
- `who`;
- `summary`, the backlog line used if the scene is skipped.

**Layout** (GDD 8.3). The text bands are laid out first, at fixed heights, and **the photograph takes whatever height is left**, full width, at most 587 pt (the full 3:4), cropped to fit (`object-fit: cover`) with the faces kept in the upper middle, clear of the top safe area. Top to bottom:

1. The photograph: the height left over, at most 587 pt.
2. The name slate, 32 pt.
3. The caption, 52 pt: two lines at 17 pt, 90 characters at most (§6.1).
4. Choices: up to 3 × 52 pt. On panels without choices the band keeps its height, empty, and a tap anywhere advances, so the photo does not jump between panels.
5. The Skip and backlog row, 44 pt.
6. The safe areas: the top inset and the home indicator (34 pt), read from `env(safe-area-inset-*)`, never covered.

The page's height comes from the visual viewport (`100dvh`), not a fixed 956: installed to the home screen, the photo gets about 575 pt on a 440 × 956 phone; in Safari before installing, the browser's bars leave roughly 800 pt and the photo shrinks to about 500 pt; at 390 × 780 it shrinks further. The text bands never shrink. **Nothing scrolls, and nothing scrolls sideways.** Both sizes are confirmed on Dustin's phone.

**Motion:** a 6 s CSS push-in (`scale(1)` to `scale(1.04)`), 250 ms dissolves between shots, and `prefers-reduced-motion` turns both off.

**Input:**

- A tap advances. Holding fast-forwards at 3 panels a second.
- **Skip** jumps to the last panel and writes `summary` to `S.bl`. Choices are never skipped.
- There are no timers.
- Calls never interrupt a scene. They wait for `slotStart` or the scene's end.

**Panel kinds:**

| Kind | Picture |
|---|---|
| `photo` | In order, **for this panel's `castKey` only** (S10): the panel's own picture (`pic`, or `pic[castKey]`); otherwise this casting's establishing shot (`alt`, or `alt[castKey]`); otherwise **the place photo with face chips**; otherwise the drawn stand-in from kinds.js. A picture made for another casting combination is never shown. |
| `phone` | A drawn thread over the sender's kit, blurred |
| `ring` | The caller's portrait in a drawn ring with Answer, Decline and "Can't talk". No countdown unless a setting asks for one. |
| `vc` | A drawn phone frame; your camera is off. A ♥ role shows their **video-call portrait**; anyone else shows **their anchor portrait in the call's mood**, so no new picture is made for a call (GDD 8.1, bible 1.10) |
| `black` | One line on black |
| `card` | Drawn UI: the worth card, standings, the recap, the gap |
| `insert` | `tr-i-<id>` |
| `pov` | Bare handlebars; drawn if no photo |
| `kiss`, `morning` | Per person and casting, made once (§5.3) |

**The cut to black** (GDD 8.1, bible 1.4) is four panels after the threshold choice, in its `then`: their face close to the lens (`kiss`), the detail insert (`insert`, marked `night:true`), **black** with one line, then `morning`. Nothing else may sit between the choice and black, and morning always follows black (§6.1).

**Every interaction routes through `cut()`:**

| Interaction | Played as |
|---|---|
| Greeting | `cut(name, [greetPanel(k)], menu(k))`. The menu holds chats, listen, joke, flirt (♥ gated), treat, make amends, and "Say something in your own words". |
| Chat | `cut(name, scene || [linePanel], opts)`. Reactions are panels. |
| Listen, joke, flirt | One panel from `react` |
| Text | A `phone` panel, with any `then` panels |
| Call | `ring`, then `vc`/`photo` panels (`vc` for everyone: the video-call portrait for ♥ roles, the anchor in the call's mood for anyone else) |
| Beats, dates, street, runs, race seams, travel, the recap | As above |
| A place action with nobody in it | One `photo` panel of the place plus a toast |

**Late pictures:** `picLate()` (lifted) dissolves a picture in when it arrives while its panel is open.

### 4.12 Screens (K4)

- **Top bar:** "Thu · Evening · Olbia", days to the start line, cash, the bag (while dirty money is held), blue light bars (at 20+, Miami and local heat only), the description card, the energy ring, the mood word, and the phone with a badge. **Every meter appears the first time it matters** (energy at the first slot that spends it, mood after the first race, the bag and the bars when they first fill), with one line saying what it is, recorded in `S.seen1`; the first session shows only the clock, cash and the phone (GDD 9.1).
- **Tabs:** Here, Map, Tour, People, You. Their content is in GDD 9.2. The old Hustles tab is gone. Here always offers **"Skip to …"** the next fixed beat (§4.2).
- **`goals()`** is cached per render. The Next line shows the days to the line and the single most pressing item: a fixed beat today, a due promise, a text or call waiting, the roof, Boyd's debt, a beat waiting elsewhere, a fly-out arrival.
- **Phone apps:** Messages, Calls (missed calls and voicemail), Feed, Radio, Bank, Burner (after anything from Boyd), and Lionel (at 2+ bars).
- **DOM hooks kept for tests:** `#tabs [data-tab]`, `#phone`, `[data-app]`, `#map [data-go]`, `#log p`, `data-who`, `data-ch`, `data-a`, `#sheet`, `#hud`. **New:** `data-slot`, `#next`, `#skipto`, `#bars`, `#bag`, `#desc`.

### 4.13 Opening, creation, endings (K7)

- **Opening:** `open.js` sequences GDD 2.2 using pack beats in `mia` (`ev:'open'`). The flash-forward is `HS.open({mode:'run', run:{type:'chase', site:'lagoon', night:true, cops:1, cap:90, shake:true}, livery:{hull:'#141518', trim:'#1c1e21', slash:'#1c1e21', plate:'#2a2c30', blank:true}})` before creation: **an unmarked matte-black ski with blank plates**, a one-off livery for the prologue, because creation comes after (GDD 2.2). The freeze frame says *Four days earlier*. The ride writes no hull description.
- **Creation:** `create.js` is the clipboard form (GDD 2.1), with live `HS.preview`. "Ride as Dustin Charrier #40" is one tap. "Who catches your eye" sets `S.me.eye`.
- **Endings:** `epi.js` decides the four axes (GDD 10) from `epi.json` and the guest-loaded packs (§4.4). The End of the Dock plays on R9 wd7 Evening, **after moto 4 and the post-race hub**, and it is the season's last scene: the highest bond + trust + spark among people with a claim, after promises kept. Then Noche Buena under the freedom frame, the cards (`epi.card`, for everyone you met), next season's first text, and `HS.newSeason({champ})`.

### 4.14 Pictures in the client (P3; §5)

`photo.js` keeps the lifted machinery and changes:

- **Manifest:** asks `/api/tour-art?c=<c>` (S14).
- **Sizes:** 3:4 at `w=960&h=1280` for panels, kits and places, and 1:1 at 256 or 96 for faces.
- **Faces** come from anchors (`<c>-<id>[-<cast>]-<mood>`); `cast-portraits` is gone.
- **Kits** are found from the pack's `kits` table (one per schedule row, in that row's light, flat plus `up`; §5.3). A mood with no kit shows the flat kit with the mood's face chip. A traveller anywhere but `@pits` and the travel sets is a face chip over the place photograph. Nothing splits a key.
- **Castings:** pictures are looked up by the panel's `castKey`, with the fallback order in §4.11. A missing other-casting picture is asked for (it is lazy) and dissolves in when it arrives.
- **Wanted first:** this town, `tr`, `epi.json`'s pictures for people still in your story, and Miami faces in the phone. From wd5, the next town's places and venue, at low priority.
- **The wall** gains Approve and Reject buttons, visible only when the pin token is stored (`tour.pintoken`), an "Approve all shown" button for a pack, and a count of anchors waiting for approval.

### 4.15 Live lines (S1, K8)

- **Cast and request:** the cast comes from `talkcast.json` (`n`, `role`, `v`, `know`, `cold`, `mood`, `age`, `rom`, `young`, `shield`, castings). The request adds `c`, `cast`, `remote`, `state`, `sparkWord` and `jl`. The endpoint is `/api/tour-talk` (S14).
- **The system prompt adds:**
  - Romance and flirting are welcome; kisses and implication are fine; anything further cuts away.
  - **For a `young` person** (under 25): no flirting, no romance, from either side; the character steers away in their own voice.
  - **For a person with `shield`:** each named topic is refused in the character's voice. Varga Lili (`shield`: romance, nightlife, betting, crime) is described to the model as "a 21-year-old woman, an adult U23 racer", and never flirts, never talks about bars, clubs, parties, bets, the book or crime.
  - Real methods are refused in the character's voice.
  - No slurs, real people or real businesses. The player's name is never used in a line about crime.
  - Violence is threatened or told, never gory.
  - Remote calls are phone calls.
  - The town is real; every person and business in it is invented.
- **The 988 exception:** a small server-side classifier, a keyword and phrase list for self-harm intent, returns a fixed message with the US 988 Suicide & Crisis Lifeline instead of an AI reply. The server logs only that it fired.
- **Moods:** `cold` joins the allowed moods.
- **Unchanged:** the caps, the rate limit and `HS_TALK=off`. A real rider's id is refused as a speaker.

---

## 5. Pictures

### 5.1 Store, version, shape

- **Store and version:** the store is `tour-art` (site-wide, strong consistency), and `VER="t1"`. The old `art` store is left as it is. A picture's address is `/api/tour-art/<tag>/<key>` (S14).
- **Shape:** `Spec.ar` adds `"3:4"`. Places, kits, panels, sets, inserts and race moments are 3:4. Anchors and moods are 1:1.
- **Frozen before the first paid panel:** the `look` texts in `tour.json`, every pack's `world` line, and the 3:4 shape. Every tag hashes them. **Never hashed:** a panel's `cap`, `say` or `v` (S15), so no wording fix ever remakes or re-bills a picture.
- **The guard clause** (GDD 8.5) is sent with every portrait and panel prompt. It is part of the prompt, so it is also in the tag.

### 5.2 Keys

All keys match `^[a-z0-9-]{3,24}$`. The pack code comes first, and nothing splits a key to learn what it is: lookups use the tables in the pack.

| Picture | Key | Made from | References |
|---|---|---|---|
| Anchor | `<c>-<id>-flat`; two castings `<c>-<id>-<m\|w>-flat` | text | — |
| Mood | `…-up`, `…-down`, `…-cold` | an edit of the anchor | — |
| Video-call portrait | `<c>-<id>[-<cast>]-vc`, `…-vcu` | text | the anchor |
| Rival gear and ski | `tr-<id>-<cast>-gear`, `tr-<id>-ski` | text, using `RIVALS` colours and number | the anchor |
| Place | `<c>-<place>-day\|night\|<ev>` | text, using the pack `world` (night and events are edits) | — |
| Travel set | `tr-<set>-day\|night\|<v>` | text, using the tour look | — |
| Insert | `tr-i-<id>` | text | — |
| Race moment | `<c>-rm-<pov\|pits\|pod\|crowd\|press>` | text, using the pack `world` | — |
| Kit | `<c>-g-<hash10>` (person, cast, place, light, mood) | the place shot in the row's light; the `up` kit is an edit of the flat kit | the anchor |
| Story panel, designed casting | `<c>-x-<hash10>` | the establishing panel: the place plus the designed casting's anchors; later panels `of` that establishing panel | named anchors, at most 3 |
| Story panel, other casting | `<c>-y-<hash10>` | **its own chain:** its establishing panel is made from the place plus *that* casting's anchors, and its later panels `of` that `y` establishing panel, never of an `x` picture (S10) | **lazy:** made only when a player asks |
| Kiss, morning, podium rail | `tr-k-<id>-<cast>`, `tr-mo-<id>-<cast>`, `tr-pr-<id>-<cast>` | text and anchor | the anchor |

Blobs are kept at `img/<key>.<tag>`. `store.list({prefix:'img/doh-'})` lists one town.

### 5.3 Catalog layout (D1 writes it, P1 reads it)

**`tools/packs.mjs`** walks every pack and does three things:

1. **Panels.** It stamps `pic`, `alt` and `of` (each a key, or a map by `castKey` when a two-casting person is in the panel), generalising `scenePics` (build.mjs L114–159):
   - **the key hashes** the scene id, the panel's index, its place (`bg`, with `@role` resolved), its light, its people with their castings, and its **`shot`**; **never `cap`, `say` or `v`** (S15). build.mjs's old rule ("changing a panel's words remakes that picture") is gone: a typo fix, a speaker correction or a tuning pass remakes nothing and pays for nothing; only a changed `shot`, place, light or cast makes a new picture, on purpose;
   - **one chain per casting combination** (S10): within a scene, the first panel at a place is that combination's establishing shot (`alt`), made from the place photograph and that combination's anchors; every later panel at that place is made `of` that combination's establishing shot. The designed casting's chain gets `x` keys; every other combination's chain gets `y` keys and is lazy. No `y` panel is ever made from an `x` picture;
   - the pack code goes into every key;
   - hashes are 10 hex digits, and a collision fails the build;
   - `ord` is (leg index × 100 + wd × 10 + slot), which sets the fill order;
   - the "other light" copies are dropped.
2. **Kits** (GDD 8.4, bible 1.10). One kit per schedule row of a person, **in one light**: the light of the row's anchor hours (a row covering 08:00 or 13:00 is day, one covering 18:00 or 22:00 is night; a row covering both takes its first anchor hour's light), as a **flat kit plus one mood edit (`up`)**, in the designed casting (the other casting is lazy). **Travellers** (everyone in `tr`, Teo included, and a town heart's `follow` block) get kits **only at `@pits` (one per venue) and the travel sets in their schedules**, never at a town's own places; elsewhere they are a face chip over the place photograph. Rows that can never be chosen (S7) emit nothing.
3. **Catalog.** It writes `netlify/lib/catalog/<c>.json` as structured specs:

```json
{"doh-x-3f9a0c11d2":{"t":"panel","ar":"3:4","world":"doh","from":"doh-yard-day","refs":[["faisal","flat"],["anil","up"]],
  "shot":"Anil leans in beside Faisal under the awning, holding up a pump impeller, eager.","light":"day","ord":20312},
 "doh-y-77a01b9e3c":{"t":"panel","lazy":true,"ar":"3:4","world":"doh","of":"doh-y-5c2e…","refs":[["sacha","w","up"]],"shot":"…","ord":20530},
 "doh-hamad-flat":{"t":"anchor","ar":"1:1","age":24,"look":"…","wear":"…"},
 "doh-g-0a1b2c3d4e":{"t":"kit","ar":"3:4","world":"doh","from":"doh-yard-day","who":["hamad",null,"flat"],"doing":"…"}}
```

`index.json` lists the packs in calendar order (with `epi` for the endings file's pictures), their budgets, and the lazy counts.

**Count fixtures** (D1, before C0): skeleton packs in `tests/packs-count/**` written to the bible's beat tables (every required beat, date, call, street encounter and resolution band, with GDD 8.1's panel counts: 4 for a story beat, 5 for a date) and its schedules. Their `packs.mjs --stats` count replaces GDD 8.4's hand count, sets `tour.json` `budget`, and is **the figure Dustin is given before C0 freezes the tags** (§5.7).

### 5.4 Prompts (P1, art.mts)

**Composition per kind:**

| Kind | Prompt |
|---|---|
| Place | `look.place` + `world` + `p`/`pn` + the light + the place rules: the town is real, every business, sign, vehicle, uniform and foreground person is invented, and hulls are plain |
| Anchor | `look.portrait` + "{Name}, an invented {age}-year-old {look}, wearing {wear}." + the guard clause. No `world`, so a person is the same picture in every town. |
| Panel | `look.cut` + `world` + each reference named ("The first person, Reese, is the one in picture 2"), dressed by `wear`, + `look.eyes` + **the panel's `shot`** + the light + the guard clause. The caption and the spoken lines are never sent (S15). |
| Kit | `look.cut` + `world` + the person named and dressed by `wear` + `look.eyes` + `doing` + the row's light + the guard clause |
| Edits | "Edit this photograph…" (as today) + the guard clause |

**`PROMPTBAN`** (from `tour.json`) is checked at build time and again at catalog load, on every `shot`, `p`, `pn`, `look`, `wear` and `doing`: a hit throws.

**Real riders:** `RIDER_ID` names and the real riders' full names are refused in any prompt (`REALPEOPLE`).

**The reference limit** is 3 named references plus the base, as today. P0 settles it, with 3:4, before P1's composition is written (GDD 8.5).

### 5.5 Pins

- **`make()` refuses** a spec whose `from` or `refs` include an anchor or anchor edit that is not pinned (`pin/<key>` equals its current tag). Anchors themselves can always be made. A missing pin returns `{ok:false, wait:3600, pin:true}`, and the client shows the stand-in.
- **When:** pins can only be made on the live site, so they are made **between merge one and merge two** (§7 P4): the anchors fill at the hidden address, Dustin approves them on his phone, and only then can the filler make what uses them. The root switches only after Miami's and Doha's pictures exist (S13).
- **Pinning:** `POST /api/tour-art-pin` (S9). `tools/pins.mjs` exports the server's pins to `netlify/lib/catalog/pins.json` for tests and as a record.
- **A rejected anchor** is remade by changing its people.json `look` or `wear`, which changes its tag. Its old pin no longer matches, so everything made from it waits for a new pin. Nothing made earlier is re-billed unless it is remade.

### 5.6 The filler's order and rates (P2)

**`nextPhoto(store, now)`:** the first eligible key, where eligible means its dependencies exist, its references are pinned, it is not lazy, busy or gone, and it is not the last failed key within 5 minutes. Priority order:

| Tier | What |
|---|---|
| 0 | Anchors for `tr`, `mia` and `doh`, then the rivals' gear and skis (these wait for Dustin's approval before anything can use them) |
| 1 | Places and travel sets: the `tr` sets, Miami, then Doha; then everything else that the root switch waits for (kits, race moments and every designed-casting panel through Doha, and the inserts) |
| 2 | Kits and panels by `ord` for packs in `want/*` written in the last 24 hours, most recent first |
| 3 | Everything else by `ord` in calendar order, each later pack's anchors first, so Dustin can approve them a pack at a time while the filler makes places ahead |

Within a pack: places, then the venue and race moments, then anchors, then kits, then panels. An establishing shot always comes before the panels made from it. A key waiting for a pin is skipped, not retried, until the pin exists.

**`HS_ART_DAILY` defaults to 0 (no limit) for the tour**, as decision 11 asks. If it is set it still caps both games' making, so **check the site's environment and remove `HS_ART_DAILY`** (today's functions then fall back to their own default of 150 a day, which only matters until merge two).

**Rates:**

- `HS_ART_FILL` (default 2) requests per minute tick. Read only by `tour-art-fill`; today's `art-fill` is untouched.
- `HS_ART_FILL_BUSY` (default 4): the filler yields to players.
- `HS_ART=off` stops all making.
- Spend is bounded by the catalog, because each picture is made at most once, and by strikes (3 paid failures, then a week's rest).
- **Risk:** if Netlify credits run out, the whole site answers 503, the game included (CLAUDE.md). Dustin should watch the balance in the first days.

### 5.7 The estimate (for Dustin; GDD 8.4)

Version 1 said about 2,310 pictures and $157. That was too low: it assumed about 50 panels a town and kits per town for travellers, and the bible's required beats need about 120 panels a town and about 500 for Miami's arcs. The table below is GDD 8.4's version 2 hand count, made with the kit rule in §5.3:

| | Pictures | Model cost at about $0.068 |
|---|---|---|
| Anchors and moods (season-long people, town locals, supporting faces) | about 286 | |
| Video-call portraits, rival gear and skis | about 50 | |
| Places (Miami, the eight towns), travel sets, inserts, race moments | about 270 | |
| Kits: Miami about 145, travellers about 174, town locals about 315 | about 634 | |
| Story panels, designed casting: Miami arcs and the home round about 612 (Vale about 112), Miami runs and set pieces about 40, the opening about 20, touring about 385 (Nour about 85), towns about 120 each (about 960), endings and the epilogue about 80 | about 2,100 | |
| Kiss, morning and podium-rail panels (18 ♥ roles × 2 castings × 3) | 108 | |
| **Pre-made total** (with Nour, about 127, and Vale, about 150, added 1 Dec 2026) | **about 3,450** | |
| The same, plus 15% for paid failures and prompt fixes | **about 3,960** | **about $270** |
| The other casting's panels and kits, made on demand the first time a player reaches them (about 40% of panels have a ♥ role in them), with 15% | up to about 1,350 more | up to about $92 |
| **Ceiling** if every other casting is reached | **about 5,300** | **about $360** |
| Before the root switches (merge two): the shared anchors, gear, sets, inserts and travellers' kits; Miami's places, faces and kits; every panel through Doha; Doha's pack | about 1,050 | about $72 |

**Time:** at 2 requests a minute and 10–15 s a picture, the 1,050 that merge two waits for take about 9 hours of filling once Dustin has approved the anchors, and the whole pre-made set about 30 hours, if the gateway does not throttle. A player needs about two weeks of real play to reach round 3.

**What the table rests on:** hand counts, provisional until D1's count fixtures give the real figure (§5.3), **which is what Dustin is told before C0 freezes the tags** (GDD 11.3 #4), with Netlify's unmeasured overhead on top. The price per picture is the GDD's figure and is not verified here. `tools/packs.mjs` prints the real count and dollars at every build, and pack-check fails a pack that is over its budget (`tour.json` `budget`: `tr` 1,050 (with Nour), `mia` 1,125 (with Vale), each race town 230, Havasu 260, until the `--stats` count replaces them).

---

## 6. The checker and the tests

### 6.1 `tools/pack-check.mjs` (D1; `npm run test:lines`; run by the build)

It errors, or warns where marked, on everything below. `--stats` prints sizes, picture counts and dollars per pack.

**Shape:**
- Every key is from §2; unknown keys are refused, and so are `when` and `fx` keys outside §2.7–2.8.
- A scene has at most 4 written choices, or up to 8 when their `need`s let at most 3 show together (1 Dec 2026).
- MIN: `nico_dawn` and `rory_sheet` are met by `open_dawn` and `open_bay7` (renamed in `mia/lines/open.json`); Quinn is excused from the morning-panels minimum (no overnight in the season, head writer).
- Every id matches its rule (bible 1.1). Ids are unique, and person ids are unique across packs.
- Reserved and real-rider ids are refused.

**References:**
- Every person, place, `@role`, `<c>:<place>`, set, insert, plan, run, beat (`cue`, `seen`, `in`), sponsor, card, part and side named exists.
- Every schedule row's place resolves in the packs the person appears in.
- Every `refs` path in a `people.json` entry exists under `src/tour/refs/` (§2.4).

**Scope:**
- A pack's lines name only its own places and people, plus `tr` people (so Teo's book beats are written in the town's pack). Miami people only through `remote`, `fly` or `crew`.
- A person on a leg's `crew` list (§2.2) may name `<c>:<place>` of that leg's pack in `at` and `bg`, on that leg only; the beat lookup matches it against `S.at` in that pack (Vale's `olb:cove` and `olb:corso` at R5, bible 4.16).
- A traveller's date may use a town's own plan while that town's pack is loaded (Nour's `nour_aper` on Olbia's `olb_aperitivo`, bible 3.8).
- **`dock` and `epi` panels** may also name `<c>:<place>` in any pack (the memory a panel carries); a **`follow` block** names no place at all: its schedule and panels use only `@role` and travel sets.
- Rivals' `ri` agrees with `RIVALS` in core.js.
- `tour.json` legs agree with `PRO_TOUR` (`c`, order and count).

**Schedules** (S7):
- **Warning:** a row that can never be chosen: it covers no anchor hour (8, 13, 18, 22), or a row above it of the same kind always wins first.
- Every `leg` rule names real legs or the groups `home`, `road`, `abroad`, `usroad`.

**Calendar:**
- Every `!` seam in each race leg's week has exactly one fixed item.
- `fixed` beats sit on real (leg, wd, slot) combinations.
- **One fixed item per (leg, wd, slot)** (GDD 4.1): a fixed beat, one `var` group, or a hub, which holds every slot it spans. Parts (`in`) and hub conversations are not fixed items. A part's host must exist, play in a fixed slot or a seam, and be in the same leg. **Warning:** a host whose own choices plus its parts' choices could exceed the 3 the choice band holds (the player then sees the host's own first).
- **A `!resolve` slot holds only the resolution group:** a rival's or traveller's Sunday-evening scene is a part of it, or moves to Sunday night.
- **Havasu:** nothing on R9 after `!enddock`: no beat, `post`, call or text on wd7 Night. R9's `post` beats are the post-race hub (at most 3) and play before the dock.
- **Result conditions.** Weekend results (`res`, `ahead`, `behind`, `rres`, `raced`) appear only in `post`, `resolve` and `travel` beats, in `home` homecomings, in beats on legs after the race, or in race lines. **Moto 1 conditions** (`m1`, `contact`, `mahead`, `mbehind`, `rm1`, `rdnf1`) are also allowed in `between` beats, in parts of the wd6 press scrum, in wd6 Night beats and in wd7 Morning beats (GDD 4.5).

**Flags:**
- Every flag read is set somewhere at or before the leg that reads it (by calendar order). Engine-set flags are listed in `CODEFLAGS`:

  | Flag | Set by the engine when |
  |---|---|
  | `<pack>_<id>_met` | You first speak with that person (answering their call counts) |
  | `mia_vos_clean` | At R8 wd1: VOS was never signed, or was signed and no Vos wash was ever used (with `mia_vos_cut`, what the Basin vote reads) |
  | `tr_case_tip` | A fling that ended badly holds a `crime` secret about you, or a betrayal-by-neglect candidate acts, **except `nour_cold`**, which is a love leak (beats also set it with `fx.flag`, bible 7.2) |
  | `mia_run_any` | A Miami night run the player chose ends (the L0 prologue flash runs, `mia_r_flash` and `mia_r_flashr`, do not count) |
  | `tr_boyd_fell` | `hav_bag` (R9 wd5 Night) resolves with `tr_side_brito` or `tr_side_kerr` and the sting lands (the outcome that later selects Boyd's ending **Falls**, bible 4.14); set at once, before the End of the Dock, so `nour_dock` and the epilogue read the same value (bible 3.8) |
  | `mia_vale_breach` | While `mia_vale_deal` holds: a race-morning public kiss with anyone else, a Champagne pick of anyone else at Flirting or further or spark 50+, a `post` with another ♥ in shot, or a love secret with another ♥ leaking through a post, a broadcast or a photo. It clears `mia_vale_deal`; whenever `mia_vale_deal` is cleared, by this or any effect, Vale's `hid` returns to 1 unless her state is Together or All in or `mia_vale_out` is set (bible 4.16) |
  | `tr_side_default` | R7 ends with no side picked (the engine also sets `S.side` to `default`; picking a side sets `tr_side_<id>`) |
  | `tr_gone` | `hav_r_bag` ends Made it or Lost them while the side is `none` (you kept the bag) |
  | `tr_pinched_once` | The first time you are Pinched (never cleared) |

- Every flag set is read somewhere, or by an `epi`. Warning only.
- Every `remember` choice sets a flag that is read later.
- `hv_<id>` is set only by that heart's own beats.

**`var` groups:** each ends in a catch-all with no `when`. A race town's `resolve` covers win, pod, pts, back and dnf, each with variants or a catch-all for ahead and behind Camille and Nico.

**Minimums:** bible 0.2. Per person type: greetings for stages −1 to 3 × four moods with 3+ lines each; 4 chats including `st:-1`; `react`; race lines for every band plus crash; `epi`; a `shot` on every `photo` panel.
- **Miami ♥ leads:** 10 beats, a dark moment, a grand gesture, 3 dates on 3 plans, at least one `remote` call per race leg, `home` (3), `morning`, `leak`.
- **Travelling ♥:** every beat id in the bible table, plus `dock`.
- **Town hearts:** all five endings, a `follow` block (greetings, two chats, race reactions, a schedule of `@role` rows and travel sets) and a `dock` panel.
- **Every town:** an arrival, three story beats, the duel, the twist, the set piece, the resolution, a card, and street encounters.

**Content line:**
- `GTANAME` (fence names), `PROMPTBAN` (in prompt fields: `shot`, `p`, `pn`, `look`, `wear`, `doing`, `ev`), `REALAGENCY`, the per-pack `deny` and the shared deny list, "Jet Ski", "pole position", `REALPEOPLE` (roster names and surnames in any text).
- Gendered player endearments (`ban.endear`).
- Raw gendered pronouns or nouns about a two-casting person (tokens are required).
- **`CRIMEME`:** `{me}`/`{mylast}` outside press, result, announcer and radio fields; anywhere inside a ♥ scene; and in any line or panel with a `crimeTags` tag, any headline pool with a crime tag, and any radio line keyed on heat or the description (GDD 1.5).

**Romance and the young:**
- Every person with `rom:1` is 25 or older, and the age is in their anchor prompt.
- No `heart`, `rom`, `sp`, flirt or kiss content touches a `young` person.
- A `shield`ed person (Lili) is in no ♥ choice, no `drink` scene, no Night scene at a `bar` or `party` place, and no beat with `bet`, `band`, `dcost`, `dirty`, `run` or `heat`.
- Every scene with a `heart` choice has a choice without one.
- **The cut to black:** a choice's `then` that contains a `night:true` panel holds, from the choice, at most one `kiss` panel (their face close to the lens), then the `night:true` panel, which is an `insert`, then a `black` panel, then a `morning` panel. Nothing else sits between the choice and black.
- The `limit` is respected: no kiss in Doha, no overnight in Doha or Toba (with anyone, a partner who flew in included), no new romance at Havasu.
- A ♥ choice after a `drink:true` choice in the same scene is refused.
- Leverage-locked people have `lock`.

**`crime:false` packs** (§2.3): no `run`, `heat`, `lheat`, `desc`, `pinch` or `case` effect; no `bars`, `heat` or `desc` condition; no `ban.crime` word; no `runs.json`; and `bet`, `band`, `dcost` and `dirty` only in beats with `k:"teo"`.

**Words:**
- **Captions and `say` lines: at most 90 characters** (warning at 80), about 15 words: two lines in the caption band (GDD 8.1, 8.3). The cast of a panel at most 3.
- **`shot`** is required on every `photo` panel and runs to about 25 words at most.
- **Languages: refused, not warned** (bible 1.7). Every word is checked against a bundled English word list plus `tour.json` `en`, the cast's names, place names and the pack's `allow`; any other word must be in the pack's `lang.safe`, which holds only words a native speaker has checked. There is no `checkme` escape: a writer who wants a new word asks for a speaker's check first, and the head writer adds it to `lang.safe`.

**Pictures:** per-pack counts against `budget`; key collisions; estimated dollars.

### 6.2 Tests

| Test | Status | Owner WP | What it must assert |
|---|---|---|---|
| `tools/sim.mjs` | keep; `--pro`, `--qref`, `--crash` added | R1, R4 | **Default and `--grids/--contacts`:** byte-identical to the latest audit baseline. **`--pro`:** every PRO_TOUR course and every variant, both directions, paces 0, 0.5 and 1, with the twelve-rider field: 0 rescues and 0 DNF always; **off-course steps** 0 on every new course, and on `havasu`, `daytona` and `jomtien` no worse than the baseline until RA-4 lands, then 0 on `havasu` and `jomtien` (`daytona` stays at "no worse", §3.8); **Camille and Nico in the top 4 on average at pace 1**; and **neither rival averages more than one place better than the best-rated real rider** (ratings summing to 3.16, the roster's ceiling). (Version 1's "real and invented riders within about one place" could never be met: two rivals averaging 4th leave the other ten averaging 7th.) **`--qref`:** writes `QREF`, after RA-5 and RA-17. **`--crash`:** the hard-crash rate per moto for the player's bot at each pace (§3.6), handed to T1. |
| `tools/chase.mjs` | keep; `--pro` added | R5 | Default output unchanged. **`--pro`:** a bare ski survives 1–2 bars over 70% of the time; 3 bars without shakes is about 50%; with 2+ shakes it is better. |
| `tests/smoke.mjs` | adapt | R2 | Everything it checks today (RA-1's version), on free play via the "Free play" button, at the tour's address (`/t/` until merge two, then `/`). **Plus:** a pro moto with 12 rows on the board, `#posN` showing `/12`, painting done for 12, no sideways scroll at 440×956 and 390×780, and free play's course picker showing no `pro` course. The audit's checks that called `test:city` (retired) live here and in `tests/bridge.mjs`. |
| `tests/bridge.mjs` | **new** | R2, R3 | On the test build with `HS.city(true,{pro:true})`: (1) a full weekend through `__hs.auto()`/`run()` gives one moto report after moto 1 (shape §3.6), an exit, moto 2 gridded in moto 1's order, then one weekend report; points add up to `PRO_PTS`; the holeshot is in the field; passes agree with order changes. (2) Retire in moto 1, then moto 2 still runs; retire in moto 2 closes the weekend. (3) `skip()` returns a record. (3a) `forfeit()` after moto 1 books the player as a non-start in moto 2 and closes the weekend on moto 1. (4) Cayman books 1 moto gridded by the standings; Havasu books 2 nopts plus 2, with Crown moto 1 by the standings and moto 3 by qualifying. (5) A reload between the flag and `done` makes `report(seq)` return it. (6) **Edge and form are capped at 0.02 summed across top, turn and launch** (0.02 on one axis passes; 0.015 + 0.015 is scaled to 0.01 + 0.01), and Nico's fear counts inside his cap. (7) Free play's localStorage keys are byte-identical before and after. (8) `ME` name, number and livery reach the board and the painted ski key, and `livery` overrides them for one open. (9) Standings ties go on countback. (10) Auto pace does not move after a weekend with a band, a forfeit or a retirement. (11) The audit's own checks, ported from `test:city`. |
| `tests/tour.mjs` | **new** (from city.mjs) | K4, then K5 | Headless at a phone size, at the tour's address: the gate, the opening's first run (stubbed, matte black), creation with the default and a custom racer, the first session's top bar showing only the clock, cash and the phone, the five tabs, "Skip to …" reaching the next fixed beat, a greeting playing as `.sheet.cine.full` 3:4, a chat, a text, a call ringing at a slot start and not during a scene, a date, travel L0→R1 with departure, gap and arrival, a full race week with real racing for moto 1 and stubbed moto 2, the worth card's edge total within the summed cap, the podium, the standings card, the resolution, free play and back, nothing scrolling sideways, and the cut layout with the photo taking the height left at 440×956, at Safari's roughly 800 pt and at 390×780. |
| `tests/season.mjs` | adapt | T1 | Bots play whole seasons with `HS` stubbed by a helper that returns full reports with orders weighted by skill, and hard crashes at the rate `sim --pro --crash` measured. **Asserts:** no crash; no dialog without an exit; no empty free slot (at least one action besides rest); every leg is reached and the epilogue is reached; no partner state drops without a scene; no promise that cannot be kept while away; no bet pays more than $40,000; a weekend with a throw band leaves Auto pace where it was; nothing plays after the End of the Dock. **Reports and target bands (GDD 5.1):** an honest top-five bot with sponsors and shoots ends between −$5,000 and +$10,000; a crooked bot ends at $60,000 or more and is owned; the roof is paid by about 40% of honest bots with podiums; with answer rates of 70%+, a Miami partner is kept through 9 rounds about 60% of the time; a weight-30 secret leaks within 3 rounds about half the time; **the hard-crash rate per season** (target about one to three for a mid-pack player); how often each arc reaches its dark moment and grand gesture (Rory's, Quinn's and Lux's included). |
| `tests/story.mjs` | **new** | T1 | For each race leg × band × Camille ahead or behind × Nico ahead or behind, against a saved state per leg (from season bots), the resolution group plays a beat, no `var` group is empty, the event queues stay bounded, and no beat reads a flag that was never set on that path. **Also** each between-moto scene (pits, press, Saturday night, race morning) × your moto 1 band × each rival's moto 1 place or DNF plays without reading a weekend result. |
| `tests/packs.mjs` | **new** | K2 | `packIn`/`packOut` swap tables, keep `pp`, and keep travelling and Miami people; **a follower and an `hv_` holder survive `packOut`** with their lines and pictures, and the follower's `follow` schedule resolves in the next town; `epi.json` is always loaded; at R9 and the epilogue every visited pack is guest-loaded and a `dock` panel naming `<c>:<place>` resolves; the prune message keeps the listed pictures; a version mismatch reloads once; offline loading works from the cache; `inTown` and `where` for each person in the right packs; `@shop` resolves to `bay7`, `hauler` or `box` by leg. |
| `tests/talk.mjs` | adapt | S1 | Against `tour-talk.mts`: the cast by pack; castings change pronouns; the `cold` mood; `at` up to 12; real riders refused; the 988 path returns the fixed message and makes no model call; the romance rule is in the system prompt; the `young` and `shield` rules are in the prompt for Ronny and Lili; `remote` is in the prompt; `HS_TALK=off`. Today's test runs unchanged as `test:talk:old` until merge two. |
| `tests/art.mjs` | adapt | P1, P2 | Against the tour's configuration: per-pack catalog counts; every place prompt carries its `world` line; no `deny` or `PROMPTBAN` word; anchors state an age of 25+ for `rom` and "invented adult"; the guard clause is in every portrait and panel prompt; **a panel's prompt carries its `shot` and never its caption or speech; changing `cap` or `say` leaves the key unchanged, changing `shot` changes it**; **a `y` panel is made from its own `y` establishing shot, never an `x` picture**; references at most 3, named, with `-flat` anchors; 3:4 for places, kits and panels and 1:1 for anchors; kits one per schedule row in one light, flat plus `up`, travellers only at `@pits` and the travel sets; an unpinned reference is refused; lazy keys are never chosen by `nextPhoto`; the tier order; `dailyCap` is 0 when unset; the pin endpoint refuses a bad token and is constant-time; the machinery as today (lock, strikes, made once). `tests/art-old.mjs` (today's test, `test:art:old`) proves today's functions are unchanged until merge two. |
| `tests/photo.mjs` | adapt | P3 | Against the stand-in server: `?c=` asks; the right kit for a person, place, light, mood and casting; **a two-casting panel never shows another casting's picture**: with its own picture missing it shows its own casting's establishing shot, and with that missing too the place photo with face chips (S10); a non-♥ call shows the anchor in the call's mood; the drawn stand-in by place kind; the Photos/Drawn switch; the cache pruned for a town you have left, keeping a follower's, an `hv_` holder's and `epi.json`'s pictures. |
| `tests/cloud.mjs` | **new**, small | S1 | `/api/tour-life` accepts only `tour1` and `holeshot.pro.*`, returns 409 on a stale revision, and 413 over 600 KB. |
| Retired at E0 | `tests/city.mjs`, `vegas.mjs`, `vegas-save.mjs`, `getaway.mjs`, `nightlife.mjs` | | |
| Retired at merge two | `tests/art-old.mjs`, today's talk test (`test:art:old`, `test:talk:old`) | | |

**The merge gate** (decision 12), for **each** of the two merges:

- `npm run build` (merge one also checks the root is byte-identical to `legacy/`)
- `sim` diff empty against the latest audit baseline
- `sim:pro` with the off-course gate of §3.8
- `chase` default diff empty
- `npm test`
- `test:bridge`, `test:tour`, `test:season`, `test:story`, `test:packs`, `test:lines` (pack-check: ids, scope, ordering, one fixed item per slot, minimums, `GTANAME`, `PROMPTBAN`, `REALPEOPLE`, `REALAGENCY`, `CRIMEME`, allow and deny lists, pronoun tokens, ages, `young` and `shield`, the cut to black, a non-♥ choice in every ♥ scene, flags, dead schedule rows (warning), captions over 90 characters, `shot` on every photo panel, the book only in Teo's beats in crime-free towns, **any non-English word outside `lang.safe` refused**, picture budgets), `test:talk`, `test:art`, `test:photo`
- until merge two: `test:art:old` and `test:talk:old`

**Human checks, outside the tests** (GDD 11.1): `lang.safe` holds only words a native speaker has checked (Thai, Batak, Indonesian, Arabic, Hungarian, Sardinian, Kreyòl), so the checker's refusal is the gate; every invented name stays marked pending until the trademark and real-name search clears it (bible 7.3, which also lists Danny Ocampo and "World Finals"); a sensitivity read of Teo and Aurelio Venturi. **Whether merge two waits for the search and the native-speaker checks is Dustin's call** (GDD 11.3 #5); until he answers, merge two waits.

Browser tests use `CHROME=/opt/pw-browsers/chromium_headless_shell` in the sandbox.

---

## 7. Work packages, in build order

**Legend:**
- **[E]** engine code. **[C]** content writing. **[O]** operations, done on the live site or by Dustin.
- **Owns** lists the files a package may edit; no other package edits them while it runs.
- **∥** marks packages that may run in parallel once their dependencies are met.

### Wave 0: foundation

| WP | Type | Goal | Owns | Inputs | Outputs | Check |
|---|---|---|---|---|---|---|
| **E0** Skeleton, hooks and the frozen root | [E] | Make every later package own whole files, and keep today's game at the root until merge two (S13). | `build.mjs`, `legacy/` (created once from today's live `dist/`), `netlify.toml` (the `/?tour=1` redirect), `src/index.html`, `src/sw.js`, `package.json`, marker lines in `shell.js` (`//@tele`, `//@pro3`), hook lines in `r3.js` (`site.flora`, `g3Extra`, `g3BoatGeo2`), stub `src/game/{courses,tele,pro3}.js`, `src/tour/tour.js` (gate plus "Free play" only), empty `src/tour/packs/tour.json`, and `docs/race-audit/` (a copy of the audit's PLAN.md and P1–P18.md, out of the scratchpad, which a reboot can clear) | §1 | The root serves today's game from `legacy/`; `/t/` loads a story stub; free play works there; the old city and Vegas are no longer built | `npm run build`; the root byte-identical to `legacy/`; sim diff empty; `npm test` (free play part, at `/t/`). `test:photo` and `test:season` stay red until P3 and T1 adapt them. `test:city` and `test:vegas` are retired here; `test:art:old` and `test:talk:old` keep today's server tests running. |
| **D1** Pack compiler and checker | [E] | The data contract, executable. | `tools/packs.mjs`, `tools/pack-check.mjs`, `tests/packs-fixture/**`, `tests/packs-count/**`, the build hook call (one line in `build.mjs`, given to D1 by E0) | §2, §6.1 | `dist/packs`, `epi.json`, `catalog/*.json`, `talkcast.json`, `--stats`, and **the picture count from the count fixtures** (§5.3) | A fixture pack passes; a bad fixture fails every rule with a message; the count fixtures' `--stats` figure goes to Dustin before C0 freezes the tags |
| **P0** Photo spike (required, GDD 8.5) | [O]+[E] | Settle 3:4 and the reference limit before P1's prompt composition is written. | three temporary keys added to today's live catalog in a small deploy Dustin approves (it spends credits), then removed | GDD 8.5 | 3 pictures (2 people plus gear, 3:4) looked at | Dustin and the lead look at them; the numbers are recorded in this spec. If it cannot run in time, P1 uses today's proven setup (3 named references) and P0 runs right after merge one, before any panel is made |
| **RA-1** Regression net (audit P1) | [E] | First of the audit's packages (below). | `tests/smoke.mjs`, `build.mjs` test hooks, `tools/sim.mjs` | the audit | `sim0.txt`, `simc0.txt`, `chase0.txt` | HEAD `c5ec402` ("Make npm test pass and check the racing; widen the sim harness") looks like it: confirm `npm test` passes and `--grids/--contacts/--line` exist, then save the baselines every later package compares against |

### The racing audit (decision 13): RA-1 to RA-18

The audit's plan (`scratchpad/race/pkgs/PLAN.md`, copied to `docs/race-audit/` by E0) has eighteen packages, and all of them are built (GDD 11.1). Each RA package is the audit's package of the same number, built as its own file says, with these changes for the tour:

| RA | Audit package (value) | Files | Order and what changes for the tour |
|---|---|---|---|
| **RA-1** | P1 Tests that can tell: smoke test and sim harness (3) | `tests/smoke.mjs`, `build.mjs` hooks, `tools/sim.mjs` | Wave 0, above. |
| **RA-2** | P2 The holeshot becomes the player's: band at a random moment, tap to go, jumps held (5) | `shell.js`, `r3.js` (one line), `style.css`, `index.html`, `build.mjs`, smoke | **Before R2's twelve-rider grid and `sim --qref`.** The gesture, the window and the jump penalty are Dustin's (§8). |
| **RA-3** | P3 Race sound on by default, kept alive on iPhone (4) | `shell.js`, `bridge.js` | "One switch with the city" becomes **one switch with the tour**: You's sound setting (`tour.snd`) drives race sound in pro; free play keeps `o8.sound`. R2 carries it into the new bridge. |
| **RA-4** | P4 Rivals round the buoys and stay on course; no buoy slingshot (4) | `core.js` | **The first core.js change.** Its three steps were measured one at a time: measure after each. When it lands, the off-course gate on `havasu` and `jomtien` becomes 0 (§3.8). |
| **RA-5** | P5 Rivals win on racecraft, not horsepower (4) | `core.js` | After RA-9. It changes `rivalSpec`, which `QREF` and Auto read, so `--qref` runs after it. `patrolSpec` keeps the chase byte-identical. |
| **RA-6** | P6 Race view: the turn buoy in frame, tags that don't pile up (4) | `r3.js`, `shell.js` (`resize`) | Before R6. |
| **RA-7** | P7 Pack look: spray and wake, skis that heel over (4) | `r3.js` | After RA-6. Read on twelve skis, not ten. |
| **RA-8** | P8 Timing a racer reads (3) | `shell.js`, `style.css` | Before R2. Pro's twelve-row board takes its lap times and intervals. |
| **RA-9** | P9 A missed buoy is a missed buoy (3) | `core.js`, `shell.js` | After RA-11. The missed-buoy penalty is Dustin's (§8). |
| **RA-10** | P10 An engine and impacts a phone speaker can play (3) | `shell.js`, `run.js` | Last in shell.js, after Dustin has heard RA-3. |
| **RA-11** | P11 Contact costs the ski that runs into the other (3) | `core.js` | After RA-4. R1's `W.ev` hit push is written into RA-11's version of `collide`. |
| **RA-12** | P12 Auto by seconds, half steps where the scale is steep (3) | `shell.js`, `tools/auto.mjs` | After RA-4 and RA-5. In pro it is the Auto rule (§3.3), keyed `pro.o8.pace`, and skipped after a weekend with a band, a forfeit or a retirement. |
| **RA-13** | P13 A drawn grid, and series ties on countback (3) | `shell.js` | **Before R2's twelve-rider grid.** R2's pro standings use the same countback (GDD 6.1). |
| **RA-14** | P14 The guide shows a racing line (3) | `core.js` (a pure `guideLine`, not called by the sim), `r3.js`, `draw.js` | After RA-7, and after R5 in core.js's turn. |
| **RA-15** | P15 The quality governor stops locking phones at 1x (3) | `shell.js`, `party.js`, CLAUDE.md | After R2. It moves `o17.q` to `o18.q` and `o18.q2` (§0.2's key list follows; the frozen root keeps its own `o17.q`). |
| **RA-16** | P16 Believable speed numbers (3) | `core.js`, chase constants (step B only) | **Only if Dustin wants it,** with his numbers; after R5. Its step B is the one package allowed to move `chase0.txt`. |
| **RA-17** | P17 Every round gets a real run to turn 1 (3) | `core.js` (`buildCourse` `start`), `shell.js` (free play's TOUR) | After R1, **before R2's twelve-rider grid and `--qref`**. R4 gives every new course a `start` with it. |
| **RA-18** | P18 Setup that depends on the water (2) | `core.js`, `shell.js` | Last in core.js. Free play only: in pro the ski is the class build with no setup (S2). |

**One package per file at a time, in this order:**

- **core.js:** (RA-1's baselines) → RA-4 → RA-11 → RA-9 → RA-5 → **R1** → RA-17 → **R5** (chase region) → RA-14 → RA-16 (if wanted) → RA-18.
- **shell.js:** E0's markers → RA-2 → RA-3 → RA-8 → RA-13 → RA-12 → **R2** → RA-15 → RA-10. RA-6 (`resize`), RA-9 and RA-17 make small shell.js edits when they run and take the file's turn for that time. R2 may be developed alongside and lands in this order.
- **r3.js:** E0's hooks → RA-6 → RA-7 → RA-14 → **R6** (RA-2's one line lands with RA-2).
- **bridge.js:** RA-3's lines, then R2's rewrite.

**The audit's guard rails hold for every RA package:** core.js touched only where the package says; `tools/sim.mjs` 0 rescues and 0 DNF, off-course steps no worse than the baseline (better after RA-4); `tools/chase.mjs` byte-identical except RA-16's step B, with patrol skis (`s.hunt`, `s.cop`) exempt from every AI and contact change; no rider ratings invented; no save key changed in a way that wipes a live season; the r128 pin untouched; any change to `waveH` changes `WAVE_GLSL` with it. Each re-baselines `sim0.txt`, `simc0.txt` and `chase0.txt` with a written diff summary, and must keep `sim --pro`, chase `--pro` and smoke green once those exist. **The audit's checks that call `test:city`** (retired at E0) run instead through `tests/bridge.mjs` and the free-play smoke test. **Until RA-4 lands,** the course gate is "off-course steps no worse than baseline" (§3.8).

**The audit's "not doing" list stands** (PLAN.md): no GRIP 150, no restitution impulse, no rival flow, no fair4 `rivalSpec`, no place-based Auto table, no outward camera orbit, no "larger bell wins" guide, no hip slide without hull lift, no audio suspend at the plate, no `pointerdown` audio wake; hand reshapes, a free-play Reverse toggle and the other "not yet" items only if Dustin asks.

### Wave 1: after E0 (all ∥ with one another, inside the file order above)

| WP | Type | Goal | Owns | Depends | Check |
|---|---|---|---|---|---|
| **R1** Field of twelve | [E] | §3.1 | `core.js` (riders, gridUp, makeSki, `W.ev` including `land` and `HARD_LAND`, aggr, fear), `tools/sim.mjs` (`--pro` and `--crash`, reading `courses.js` if present) | E0, RA-5 (core.js order) | Sim diff empty; `sim --pro` on existing courses with 12 riders clean; aggr gate decided; the hard-crash rate measured |
| **R4** Courses and conditions | [E] | §3.8 | `src/game/courses.js`, `src/game/pro3.js` | E0 (develops ∥ R1; verified after R1 and RA-17) | `sim --pro` all PRO_TOUR courses and variants at §3.8's gate; screenshots of each in 3D and 2D; free play's picker unchanged; `--qref` written |
| **K1** Kernel | [E] | §4.1–4.3, §4.10, the folk vocabulary §2.7–2.8 (with `in`, `hub` and `follow`) | `src/tour/{tour,clock,events,folk}.js` | E0, D1 (formats) | `tests/packs` fixture plays: sleep, a slot, "Skip to …", a greeting cut, a beat, a `var` group, a host with a part, a hub, a text |
| **S1** Server: talk and cloud | [E] | §1.6, §4.15 | `netlify/functions/tour-talk.mts`, `netlify/server/index.ts` (the added route), `db/schema.ts`, the new migration, `tests/talk.mjs`, `tests/cloud.mjs`, `tests/talk-old.mjs` (today's, moved) | D1 (`talkcast.json` format) | `test:talk`, `test:talk:old`, `tests/cloud.mjs` |
| **P1** Picture catalog | [E] | §5.1–5.5. Anchors for people with a refs entry (people.json `"refs": ["refs/<id>-face.jpg", "refs/<id>-34.jpg"]`, or `{"m": [...], "w": [...]}` by casting) are made with those renders as reference pictures, for the casting they belong to (a plain list: the designed or only casting); pack-check requires the files to exist under `src/tour/refs/`. | `netlify/lib/art.mts` (configuration as arguments), `netlify/lib/tourart.mts`, `tests/art.mjs`, `tests/art-old.mjs` (today's, moved) | D1 (catalog format), P0 | `test:art` with the fixture catalog; `test:art:old` unchanged |
| **C0** Shared tables | [C] | `tour.json` (legs, weeks, rules at GDD values, look texts, bans, budgets), `tr/sets.json` (13, with `box`), `tr/inserts.json`, `tr/press.json`, `tr/wakeline.json`, `mia/radio.json`, `mia/plans.json`; R5's `crew:["vale"]` (bible 4.16); the tour broadcast's kit in `look`, and Sydney and Australia in `tr`'s `allow` (Nour, bible 3.8) | those files | D1 | pack-check clean; **Dustin is given the count fixtures' picture count and dollars**, then the look texts are frozen and he is told the tags are fixed |

### Wave 2

| WP | Type | Goal | Owns | Depends | ∥ with | Check |
|---|---|---|---|---|---|---|
| **R2** Pro season, modes, bridge | [E] | §3.2–3.5, §3.9 (shell side) | `shell.js` (not the E0 markers), `bridge.js`, `tests/smoke.mjs`, `tests/bridge.mjs` | R1, RA-2, RA-13, RA-17, RA-12 | R3, R5, R6, K2–K4 | `test:bridge`, smoke, sim diff |
| **R3** Telemetry and reports | [E] | §3.6 | `src/game/tele.js` | R1 (`W.ev`) | R2, R5, R6 | `test:bridge` report shapes; a unit test of the classifications, crash rescues included |
| **R5** Law on the water | [E] | §3.7 | `core.js` (chase region only, after RA-17), `run.js`, `tools/chase.mjs` | R1 | R2, R3, R6 | Chase default unchanged; `--pro` targets; sim diff empty |
| **R6** Pro race screens and livery | [E] | §3.2 (paint, preview, `livery`), §3.9 (draw), the `frustumCulled` note | `draw.js`, `r3.js` (not the E0 hooks), `party.js` | R1, RA-6, RA-7, RA-14 | R2, R3, R5 | Screenshots; smoke; skins painted for 12; 3D preview turntable; frame time in headless for regressions |
| **K2** Road | [E] | §4.4 | `src/tour/road.js`, `tests/packs.mjs` | K1 | K3, K4 | `test:packs`; L0 to R1 to L2 in the fixture; a follower kept through a `packOut` |
| **K3** People and love | [E] | §4.5–4.6, tokens | `src/tour/{people,love,tokens}.js` | K1 | K2, K4 | Unit-style checks in the fixture: gates, locks that hide ♥ only, leaks, contact clock, homecomings |
| **K4** Screens and the cutscene player | [E] | §4.11–4.12 | `src/tour/{cut,ui,phone,map,kinds}.js`, `tour.html`, `tour.css`, `tests/tour.mjs` (UI part) | K1 | K2, K3 | `test:tour` UI flows at 440×956, Safari's roughly 800 pt and 390×780 |
| **P2** Picture functions | [E] | §1.6, §5.6 | `netlify/functions/{tour-art,tour-artmake,tour-art-fill,tour-art-pin}.mts` | P1 | everything in this wave | `test:art` (endpoints with stand-ins) |
| **C1–C6, C14** Content, proof first | [C] | Below | each package's own files | C0, D1 | each other and every engine package | pack-check clean on the pack; minimums met |

**Proof first** (GDD 11). C1 (with Dustin's read of the rivals' first scenes), C2 for the travellers' beats through R1, C3–C5 (Miami in full), C6 (Doha) and C14's opening are written first. Once K1–K7 and T1 can run them, Miami and Doha are **played end to end** by the bots and by a person on a phone (`npm start` over Wi-Fi, or a deploy preview, with drawn stand-ins: pictures exist only on the live site). What that teaches (pace, panel length, what a free slot holds, the real picture count) is written into the bible and `tour.json`, and only then do **C7–C13** and the rest of C2 start, in parallel. (Bible 0.1 scopes the first batch as Miami's L0 and L2 only; this spec follows the GDD's "Miami in full", §8.1.)

### Wave 3

| WP | Type | Goal | Owns | Depends | Check |
|---|---|---|---|---|---|
| **K5** Race week and rivals | [E] | §4.9, rivals | `src/tour/{race,rivals}.js`, `tests/tour.mjs` (race part) | R2, R3, K2, K3, K4 | `test:tour` race week; `test:bridge` with the story |
| **K6** Money, law, fame, music, sponsors | [E] | §4.7–4.8 | `src/tour/{money,law,fame,music,sponsor,tap}.js` | K1, K3; R5 for runs | Fixture checks; a run through `HS`; a bet's payout capped; VOS clause 14 |
| **K7** Opening, creation, endings | [E] | §4.13 | `src/tour/{open,create,epi}.js` | K4, R2/R6 (preview), K5 | `test:tour` opening and an ending |
| **K8** Live lines and cloud clients | [E] | §4.15, the cloud backup | `src/tour/{talk,cloud}.js` | K4, S1 | `test:tour` (talk stubbed) |
| **P3** Photo client | [E] | §4.14 | `src/tour/photo.js`, `tests/photo.mjs` | K4, P2 | `test:photo` |
| **T1** Bots and story test | [E] | §6.2 | `tests/season.mjs`, `tests/story.mjs` | K5, K6, and content C3, C6 at least | `test:season`, `test:story`; numbers handed to tuning |
| **C7–C13** Content, after the proof | [C] | Below | each package's own files | the proof playthrough | pack-check clean on the pack; minimums met |

### Wave 4: integrate, tune, launch in two merges

| WP | Type | Goal | Depends |
|---|---|---|---|
| **TUNE** | [E]+[C] | Edit `tour.json` `rules` until `test:season` hits its bands; the content fixes that `test:story` finds. | T1, all content |
| **M1** Merge one | [E] | Rewrite CLAUDE.md for the new game (the frozen root, the `/t/` preview, the two merges). Run the full merge gate (§6.2). Merge to main (decision 12): Plate One goes live at `/t/`, the root unchanged. | everything above, all 18 RA packages (RA-16 only if wanted) |
| **P4** Picture operations | [O] | After M1. Remove `HS_ART_DAILY` (or confirm it is unset); set `HS_PIN_TOKEN` and `HS_ART_FILL`. Let the tier-0 anchors fill. **Dustin approves** each anchor and both castings on his phone, in You at `/t/` (S9). The filler then makes everything up to and including Doha (about 1,050 pictures, about 9 hours, §5.7). Watch the credit balance and `/api/tour-art` notes. Ask Dustin for a phone screen recording of a 12-rider race at `/t/`. | M1 |
| **M2** Merge two: the launch | [E] | When Miami's and Doha's pictures exist, the anchors are pinned, and Dustin has answered GDD 11.3 #5 (whether this waits for the name search and the native-speaker checks): build Plate One at the root; delete `legacy/`, today's functions and their lib tables, `/api/vegas-life`, `src/city`, `src/vegas`, `scenes.json` and the old tests; redirect `/t/*` and `/?tour=1` to `/`; turn `/t/sw.js` into the stub that clears its caches and unregisters (§1.4). Run the full merge gate again. Merge: the root is Plate One (decision 1). | P4 |

### Content packages (all [C]; each writer owns their files)

| WP | Pack and files | From the bible | Notes |
|---|---|---|---|
| **C1** The rivals | `tr/people.json` (rival entries), `tr/lines/{camille,nico}.json` | 3.1, 3.2 | **Dustin reads both rivals' first scenes before the rest are written** (GDD 11.3). Proof first. |
| **C2** Travellers | `tr/lines/{rory,quinn,lux,marisa,teo,nour}.json`, the rest of `tr/people.json` (Nour's entry with `refs`, §2.4) | 3.3–3.8 | Beats through R1 first (Nour's `nour_hosp` among them); the rest after the proof. Teo's book beats in `crime:false` towns are written in the town's pack by its writer (§2.3). |
| **C3** Miami places and family | `mia/{city,people,street}.json`, `mia/lines/{chela,yanet,hap,ronny,nadege}.json` | 4.1–4.8, 4.19 | Proof first. `mia/people.json` gains `vale` (with `refs`, §2.4; her lines are C4's). Eleven places, the club among them (§8.1 on its name); "the marina in Coconut Grove", never its real name. |
| **C4** Miami ♥ | `mia/lines/{ari,marlo,yoyi,reese,vale}.json` | 4.9–4.12, 4.16 | Proof first. Vale's R5 beats play in Olbia through R5's `crew` (§6.1). |
| **C5** Miami money and law, the home round | `mia/lines/{vos,boyd,brito,lourdes,rafael,lionel,kerr,mallory}.json`, `mia/runs.json`, the R8 beats | 4.13–4.15, 4.17, 4.18, 4.20 | Proof first. Told: Vale's two R8 beats (`vale_plug`, `vale_wake`) and her part in `vos_party`; `boyd_inlet`'s ride choice sets `mia_inlet_rode` (or the engine sets it when `mia_run_inlet` ends); Nour's `nour_cold` (R8 wd6 Evening) and `boyd_sunday`'s text variant on `tr_riser_defied`. |
| **C6** Doha | `doh/**` | 5.1 | Proof first. Restraint week; no crime in the town but Teo's book beat. Nour hosts Friday hospitality (`nour_hosp`, fixed) and is a face chip in `camille_pools` |
| **C7** Pattaya | `pat/**` | 5.2 | No royal references; Thai checked by a speaker; Teo's book beat here |
| **C8** Grand Cayman | `cay/**` | 5.3 | The Easter Monday week; no qualifying; one-lap ride; `sevenmile` stays open to 24:00 on Easter Saturday (Nour's crew barbecue) |
| **C9** Daytona Beach | `dab/**`, `dab/runs.json` | 5.4 | Local heat, the rig run, the pier handoff run |
| **C10** Olbia | `olb/**` | 5.5 | The *Lantern* party is a hub. Nour hosts the press scrum (`nour_riser`, fixed) and `nour_buyers` is a conversation in `olb_party`; Vale's two rows and her wd4 Evening beat (`vale_render`) play here through `crew`; the airport fine becomes a beat, `olb_fine`, ordered before `nour_gate` |
| **C11** Győr | `gyr/**` | 5.6 | Lili's `shield`; the storm hold in the `box` set |
| **C12** Lake Toba | `tob/**` | 5.7 | A kiss at most; no ferry plot; Batak checked |
| **C13** Lake Havasu | `hav/**`, `hav/runs.json` | 5.8 | The four motos; the bag run; the post-race hub before the End of the Dock. Nour hosts the press scrum (`nour_mic`, fixed); `nour_cams` is an ally tile in `hav_bag`'s briefing |
| **C14** Opening and endings | `mia/lines/open.json` (`ev:'open'` beats), `tr/endings.json` (frames, the dock frame, Noche Buena frames, next season's texts) | GDD 2, 10; bible 6 | The opening is proof first. |

**What Nour and Vale need from the engine** (bible 3.8 and 4.16, added from Dustin's 3D models on 1 Dec 2026; each lands in the package that owns the file):
- **K5** (`race.js`): Nour's grid-walk caption on the pontoon panel; her caption in the unhosted Saturday scrums (R2, R4, R6, R8); her voice in the Sunday press conference, with the **Name her** answer; a stand-in host for one round when `nour_benched` is set (the engine clears it after that round); `luckk` recorded at race morning and `podk` at the Champagne pick. `nour_hosp` (R1 5e), `nour_riser` (R5 6e), `nour_mic` (R9 6e) and `nour_cold` (R8 6e) are fixed beats that replace their seam's default content.
- **K3** (`love.js`): `romnx`, `know:n`, `leak:"told"`, `secret:["told", n]` and `jlall` (§2.7–2.8); `wait.unless` (§2.4); Vale's contract hook and `hid` rule (`mia_vale_breach`, §6.1); `vale_nolies` is broken by any `lie` whose `k` is `vale`.
- **K6** (`fame.js`, `money.js`): Nour's airtime (GDD 5.5); `roof` paid from someone else's money (it credits `S.roof` without charging your cash; Vale's `vale_fitting`); the money axis reads `mia_vale_took`, `mia_vale_both` and `mia_vale_line`.
- **The bag run:** `tr_boyd_fell` (§6.1), and a non-card ally tile in the Havasu briefing (`nour_cams`).
- **D1** (pack-check): `refs` (§2.4), the `crew` scope rule and a traveller's date on a town's plan (§6.1).
- **P0 and P1:** the woman castings' anchors are made from `refs` (the P1 row above), so `make()` accepts a committed file as a reference for an anchor, and P0's spike checks a portrait made that way. Vale's entry sends only her two cropped renders (face and three-quarter), not the full-body one (bible 4.16).
- **C3:** Miami's `lang.safe` gains "pana" once a speaker has checked it (Vale).

**Human checks outside the agents** (GDD 11.1; §6.2):
- Every non-English word, by a native speaker, before it enters `lang.safe`: Thai, Batak, Indonesian, Arabic, Hungarian, Sardinian, Kreyòl.
- The trademark and real-name search (bible 7.3, with Danny Ocampo and "World Finals"); every invented name stays pending until it clears.
- A sensitivity read of Teo and Aurelio Venturi.
- Dustin's approvals: the rivals' first scenes, the picture count and dollars before C0 freezes the tags, the anchors, the points table, the purses, the invented names.

**Parallelism, in short:**
- E0 and RA-1 first.
- Then RA-4, RA-11, RA-9 and RA-5 in core.js, with K1, S1, P0, P1, C0 and D1 alongside; the shell.js and r3.js audit packages start in their own order.
- Then R1 (core.js), with R4 developing alongside; then RA-17.
- Then R2, R3, R5, R6, K2, K3, K4 and P2 together, with the proof-first content running from C0 onwards.
- Then K5–K8, P3 and T1; the proof playthrough; then C7–C13.
- Then TUNE, the last RA packages, M1, P4 and M2.
- **core.js is touched by R1, R5 and eight RA packages** (RA-4, 5, 9, 11, 14, 16, 17, 18), one at a time in the order above.

---

## 8. Risks and open calls

| Risk or call | Mitigation, or the default until Dustin says otherwise |
|---|---|
| Content is the critical path: 67 people, 14 packages | The checker's minimums from day one. C1 is read by Dustin first. Proof first: Miami and Doha written and played before C7–C13 (§7). Fixtures let engine work proceed without content. |
| Picture spend and credits | About $270 pre-made, up to about $360 if every other casting is reached (§5.7, with Nour and Vale), plus Netlify's unmeasured overhead; the real figure comes from the count fixtures and goes to Dustin before C0 freezes the tags. The catalog bounds the spend, wording fixes never re-bill (S15), and the filler yields to players. Watch the credit balance, because the whole site 503s when credits run out (both games, during merge one). |
| Pictures missing at launch | Two merges (S13): the root switches only once Miami's and Doha's pictures exist and the anchors are pinned. |
| Two games on one origin during merge one | `/t/` has its own service worker scope and cache names, and its activate never deletes the root's caches; the tour's functions have their own paths (S14); free-play keys keep their shapes (§3.10). |
| Faces drift; a re-pinned anchor re-bills its panels | Pins before panels. Named references. P0 spike. Remake only on purpose. |
| Racing regressions | The sim and chase diffs against the latest audit baseline, `test:bridge`, smoke, free play keys untouched. |
| The audit's packages and the pro season change the same code | One package per file at a time, in §7's order; the audit packages R1 and R2 build on land first. |
| 12 skis on the phone | The quality governor (and RA-15). The `frustumCulled` note in R6. Ask Dustin for a screen recording. R6 profiles in headless for regressions only. |
| The hard crash fires every week, or never | Crash rescues only (§3.6); `sim --pro --crash` and the season bots report the rate; tighten before the lines are tuned. |
| Two saves get out of step | `seq`, `HS.report(since)`, idempotent application. |
| Mid-moto page kill (S6) | **Default:** restart the moto from the grid. **Dustin's call:** whether it should count as a DNF instead. |
| aggr may not pass `sim --pro` | Ship without it (GDD 6.4). |
| Havasu's Thursday Crown weekend slips | Fallback: both titles from motos 3 and 4 (GDD 4.5). |
| Qualifying model feels off | Fallback: grid by standings. Tune `QREF` and the formula with `sim --pro`. |
| `gemini-3.1-flash-image` 3:4 and the reference limit are unverified | P0 spike. Otherwise ship 3:4 with at most 3 named references, the proven setup today. |
| Netlify scheduled functions every minute is unverified | Fall back to `*/3` with `HS_ART_FILL=4`. |
| **Dustin's calls** (GDD 11.3), with the default this spec builds | Two merges (default: yes; and merge two waits for the name search and native-speaker checks until he says otherwise). The ski cap (default: ±0.02 summed across axes; per axis is `rules.capMode`). His name never in a crime line (default: as written). Cayman's one moto (default: one; if two, a Seven Mile sprint moto needs a new course, so R4 would grow). Havasu has no fling (default: none). The new courses hidden from free play (default: hidden). The racing audit's questions: the start gesture and window, the jump penalty, the HUD speed reading and whether to soften acceleration (RA-16), the missed-buoy penalty, which ski each real racer rides. The mid-moto page kill (S6). |

### 8.1 Where GDD v2 and bible 1.1 still disagree (this spec follows the GDD)

These are for the GDD's and the bible's owners to settle; nothing in the build waits on them except where marked.

| Point | GDD v2 | bible 1.1 | This spec |
|---|---|---|---|
| Doha's chop and Nico's fear | Chop .6; Doha is a fear round (§3, 6.2, §12) | Chop .55; "Doha is not a fear round" (5.1, 3.2) | `harbour` chop .6. Bible 5.1's course line and 3.2's fear list must change. |
| Fear at Győr | Fear list omits Győr | Moto 2 if the riders push into the storm | Fear follows the chop, so Győr's `storm` moto (.6) fires it; GDD 6.2's list should add it. |
| The parts table | 5.8: seven parts, the plate on top, the ECU on launch, an engine build; prices $400–7,500 | 2.10: ids, the plate on turn, the ECU on top, a hull kit instead of the engine build; prices $350–1,200 | `rules.parts` uses the bible's ids; the axes and prices must be settled to one table before C0. |
| Miami's club | "the Lowlight" (5.6, §12) | "Floodgate" (C26) | One name before C3 writes `mia/city.json`; both need the name check. |
| The flag for a tip to the law | `case_tip` | `tr_case_tip` (1.14), but 7.2 does not list who sets it | `tr_case_tip` (the id rule wants a pack prefix); bible 7.2 must list the beats that set it. |
| The proof-first batch | Miami in full and Doha (11) | Miami's L0 and L2, Doha, travellers through R1 (0.1) | The GDD's scope. |
| Bible 7.1 and the Cayman card | — | 7.1 still lists Hamad and Faisal Darwish, Nadège 44, Lionel 50, Lili 18 "U21", Jody a "checkpoint marshal"; 5.3's week still has qualifying on wd5 and "a section" on day 1 | 0.3 C1, C12, C22, C23 and GDD 4.5 win; the appendix and the Cayman week must be brought into line. |
| `@shop` | A role (4.4) | Not in 1.11's role list | An engine role (S17); bible 1.11 should name it. |

---

*Basis (version 2): version 1's basis below, plus the design review of 1 December 2026 applied in full; GDD version 2 read in §§1–6 and 8–12; bible version 1.1 read in 0–2, 3.0, 4.19, the course lines and week tables of 5.1–5.8, and 7; the racing audit's PLAN.md and the heads of P1–P18 read for their goals, files and order; the repo's `netlify/functions`, `netlify.toml`, `dist/` listing and `core.js` course chop values looked at to place the two merges and the variants. Weekdays for the moved Doha week and the legs in the `tour.json` example were checked with `date` (Mon 23 – Sun 29 Nov 2026; Easter Sunday 28 Mar 2027). Not checked in version 2: whether Netlify honours a forced redirect on `/` matched on a query parameter (hence `/t/` as the link given out), whether the old root service worker answers `/?tour=1` from its cache, and every number the review and GDD v2 brought in (the picture counts are hand counts until D1's count fixtures exist). Nothing in the repo was edited.*

*Basis (version 1): decisions.md, GDD.md and the research, tone and romance briefs and the engine survey were read in full. bible.md sections 0–4 and 5.1, 5.8, 6 and 7 were read in full; sections 5.2–5.7 were searched for mechanics. Code read at HEAD `c5ec402`: `build.mjs`, `core.js`, `shell.js`, `bridge.js`, `run.js`, `party.js`, parts of `draw.js` and `r3.js`, `city.js`, `folk.js`, `cut.js`, `photo.js`, `talk.js`, `hustle.js` (part), `world.js` `tapGame`, `netlify/lib/art.mts`, all four functions, `netlify/server/index.ts` and its schema and migration, `sw.js`, `index.html`, `tools/sim.mjs`, `tools/chase.mjs`, `tests/season.mjs`, and the heads of `tests/{art,smoke,photo,talk}.mjs` and `tools/lines-check.mjs`. Calendar weekdays and day numbers were checked with `date`. Not checked: the image model's 3:4 and reference limits, Netlify credit pricing and scheduler limits, the picture price, frame rates on a phone, and whether any of it is fun. Nothing in the repo was edited, built or run.*
