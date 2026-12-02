# Holeshot: Plate One. Open calls

*Started 1 December 2026 by package C0 (shared tables). Two lists: the calls only Dustin can make, each with the default that is being built until he answers, and the open points found while building, each with who settles it and what the build does meanwhile. Order of authority is unchanged: decisions.md, GDD.md, bible.md, tech.md.*

---

## 1. Dustin's calls (tech §8, GDD 11.3, bible 0.4)

| # | Call | Default being built | Where it lives |
|---|---|---|---|
| 1 | **The picture count before the tags freeze.** `node tools/packs.mjs --skeleton --stats` over D1's count fixtures with C0's tables (1 Dec 2026), every figure with 15% for paid failures and fixes: **3,068 pictures made ahead, about $240**; the other casting's pictures, made only when a player reaches them, up to 1,376 more, about $108; **ceiling if every other casting is reached: 4,444 pictures, about $348**. (Without the 15%: $209 made ahead.) Netlify's own overhead on top is unmeasured. | Budgets set at each pack's count plus about 15%, rounded up to 10: tr 760, mia 1,040, doh 230, pat 220, cay 210, dab 210, olb 210, gyr 200, tob 220, hav 150, epi 130 (3,580 in all; any other town 230). The `look` texts are frozen once he says yes; after that a changed look remakes every picture. | `tour.json` `budget`, `look` |
| 2 | **Two merges** (Plate One at `/t/` first, the root switched once Miami and Doha are filled and the portraits approved), and whether merge two waits for the name and trademark search and the native-speaker checks. | Two merges; merge two waits for both. | tech S13 |
| 3 | **The ski cap:** ±0.02 in total across top, turn and launch, or ±0.02 per axis (up to three times as strong). | Summed. | `rules.edgeCap` 0.02, `rules.capMode` "sum" |
| 4 | **His name never in a crime line:** press, radio and feed lines about a throw, a review, a run, a bust or the hull description use only `{mynum}` and `{desc}`. | As written; the checker enforces it (`CRIMEME`). | `crimeTags`, `tr/press.json`, `mia/radio.json` |
| 5 | **Cayman has one endurance moto** (decision 2 says two). If he wants two, moto 1 is a Seven Mile sprint on Saturday, which needs a new course, so the racing package R4 grows. | One moto; points and purse from it. | `weeks.cayman` |
| 6 | **Havasu has no fling** (decision 8 says one in every town). | None; Havasu is the reunion. | Havasu's pack |
| 7 | **The new courses hidden from free play.** | Hidden (`pro:true`). | courses.js |
| 8 | **A page killed mid-moto** restarts that moto from the grid, or counts as a DNF. | Restart from the grid, counted in `S.irq`. | tech S6 |
| 9 | **The racing audit's questions:** the start gesture and window, the jump penalty, the HUD speed reading and whether to soften acceleration (RA-16), the missed-buoy penalty, which ski each real racer rides. | The audit plan's own proposals until he answers. | RA packages |
| 10 | **Approvals:** both rivals' first scenes before the rest are written; every anchor portrait (both castings of each ♥ role) before it is pinned; the points table 25-20-16-13-11-9-7-5-4-3-2-1; the purses; the invented event and trophy names. | Points and purses at the GDD's values; names marked pending. | `rules.points`, `rules.purse` |
| 11 | **Designed castings:** 10 women and 8 men since Nour and Vale; flip one role (Quinn proposed, Dian the other candidate) for 9 and 9? | No flip. | bible C28 |
| 12 | **Chela's dime book** (a grandmother's small book at the domino table, played as comedy). | In. | bible C10, 0.4 #2 |
| 13 | **Hap's death** between Havasu and Christmas. | In (the ashes at dawn); if out, Hap at the tiller. | bible 0.4 #3 |

---

### Settled by the head writer (Dec 1 2026)

1. **Teo's Pattaya flags:** `pat_throw_r2`, `pat_throw_r2_no`, `pat_throw_r2_dx` (the town's code, as tech 2.3 says).
2. **Choices per scene:** 3, parts included (GDD wins). Writers leave no `PARTWARN`; the checker stays as it is.
3. **`camille_pump`** is fixed at R2 wd2 Night; `pat_pump` stays its part.
4. **The opening** (`mia/lines/open.json`, `ev:"open"`) may name `hav:` places for its flash-forward, reusing Havasu's place photographs. The checker allows it for opening beats only.
5. **"wet"** stays banned in prompts. GDD 8.2 now reads "rain-dark concrete".
6. **R5's three dark moments** (Vale, Marlo, Nour) stay; each needs its own romance live.
7. **`{mynum}`** prints "Number 40". Writers write "{mynum}, talk to me."
8. **Parts:** GDD 5.8's seven with `engine`; `hullkit` is dropped. The head writer updates bible 2.10.
9. **`lastdnf`:** added (engine `WHEN.lastdnf` reading `S.tab.lastBand`, which race.js fills; pack-check accepts it; tech 2.7 lists it).
10. **Wake Line's finale** on `EPI`: agreed.
11. **Stay places:** town writers add one where the bible has none. Teo at Toba goes to C12, Cayman's `!forecast` to C8, `hav_houseboat` to C5 in `boyd.json`.
12. **`/t/`'s model copies and the old root service worker:** the 13 MB copy is accepted until merge two. Renaming `/t/`'s caches would not help: the frozen root's worker deletes every cache except its own two on activate, whatever their names. A phone that opens `/` after `/t/` re-downloads `/t/` once, online. Accepted until merge two, when the root's worker is replaced.
13. **The picture figure** (about $239 made ahead, ceiling about $348) is below the estimate Dustin accepted; treated as approved. The `look` texts in `tour.json` are frozen from here: changing one remakes every picture that uses it.
14. **Dustin approved both rivals' first scenes** on 1 Dec 2026 (`camille_meet`, `camille_pools`, Nico's dawn duel as `open_dawn`, `nico_t1`): call 10's first item is settled.
15. **Reference renders: face and three-quarter only** for both Nour and Vale. The body render is cropped above the waist and in shorts, which would pull pictures toward a sexualised look; `wear` dresses them. Tech 2.4 says two refs; bible 3.8 should too (head writer).
16. **Dustin approved the proof-first reads** on 1 Dec 2026, all as written: the opening (`mia/lines/open.json`), both rivals' first scenes, and the End of the Dock frame with Alone (`tr/endings.json`). Still his to do later: pin the anchor portraits on the live site, and the Lumen name.
17. **Camille rides craft 0**, not tech 3.1's 350: on the 350 she averaged 4.07 at pace 1 and missed the top four (coordinator: keep it; she has to be a top-four threat). **Daytona's turn 1 with twelve riders** (493 off-course steps over 5 episodes at the surf break in `sim --pro`) goes into RA part 2 as its own item, and **havasu:pm** (78 steps in 1 episode) is accepted for now and revisited with RA part 2; neither blocks.

## 2. Open points found in this build

### Found by D1 (the checker and the count fixtures)

| Point | The two sides | Meanwhile |
|---|---|---|
| **Teo's Pattaya flags** | tech 2.3 and bible 1.4: flags set in Teo's beats in a town take the town's code (`pat_…`). Bible 5.2 and 7.2 name them `tr_throw_r2`, `tr_throw_r2_no`, `tr_throw_r2_dx`. | The count fixtures use `pat_throw_r2*`. The head writer picks one before C2 and C7 write them; every reader (Rory, Quinn, the stewards, Boyd) uses the same. |
| **Choices per scene** | GDD 8.3: the choice band holds 3. Bible 1.11: a host and its parts may show up to 4. | The checker warns over 3 (`PARTWARN`) and refuses over 4. |
| **A part on an offered host** | `pat_pump` is written as a part of `camille_pump`, which is an offered beat, not a fixed slot or seam; the checker wants a part's host in a fixed slot or seam. | Make `camille_pump` fixed, or make `pat_pump` its own beat. Head writer. |
| **The opening names Havasu places** | Opening beats (C14) name `hav:` places, outside the scope rule for a Miami-leg scene. | Head writer: rewrite the panels, or add a scope exception for the flash-forward. |
| **"wet" in prompts** | Bible 1.10 and GDD 8.5 ban "wet" in every prompt; GDD 8.2's shot grammar says "blue lights on wet concrete". | Banned (`ban.prompt`). Write "rain-dark concrete" (bible 1.4 already does). GDD 8.2's wording should change. |
| **Vale's reference renders** | Bible 4.16: two files are sent (face, three-quarter). tech 2.4: `refs` lists three. | Two, as the bible says; tech 2.4 should say "two or three". |
| **R5 holds three dark moments** | Vale (Thursday evening, the cove), Marlo (Friday night, the log), Nour (Saturday evening, the riser). Nour's entry asks for Vale's to move; Vale's asks the head writer to confirm. | Built as written until the head writer decides. |
| **`/t/` copies the models** | `/t/` ships its own copy of `models/` instead of loading them from the root, so the site carries them twice during merge one. | Works; costs space and a second download. Engine (L1) to decide. |
| **The root's old service worker** | The frozen root's service worker deletes caches it does not know on activate, so a first visit to `/` can wipe `/t/`'s offline cache. | Engine: change the `/t/` cache names so the old worker leaves them, or accept a re-download. |

### Found by C0 (the shared tables)

| Point | What | Meanwhile |
|---|---|---|
| **C0 cannot land alone** | With the real calendar in `src/tour/packs/tour.json`, the checker refuses what the other packages have not written yet: legs naming packs with no folder (doh, pat, cay, dab, olb, gyr, tob, hav), crew who are not people yet (`marlo`, `vale`, `boyd`, `brito`), every `!` seam with no fixed beat, Wake Line's people (`camille`, `nico`, `rory`, `quinn`) and flags, Miami words from `mia/city.json`'s `allow`. `build.mjs` stops on any checker error, so the build fails. Checked against D1's count fixtures instead (C0's files over the fixtures): 0 errors, and nothing in C0's own files warns. | C0's files are staged outside `src/` until the other packs exist, or D1 adds a partial mode (skip cross-pack references to packs that have no folder yet). Orchestrator's call. |
| **Sydney and Australia for Nour** | The C0 row asks for them in `tr`'s `allow`, but `tr` has no `city.json` and so no `allow`. | Added to `tour.json` `en` (with "Australian"), which the language check reads for every pack. |
| **What `{mynum}` prints** | tech 2.10 and GDD 1.5: "Number 40". Bible 1.2's examples ("Number {mynum}, talk to me.", Ronny's "{mynum}!") read as if it prints "40". | C0's lines are written to read with "Number 40" ("{mynum} fades late in moto 2"). Writers following the bible's examples would print "Number Number 40". Engine and head writer to confirm. |
| **The parts table** (for Dustin and the GDD's owner) | tech §8.1 asked for bible 2.10's ids with GDD 5.8's numbers. GDD outranks the bible, so GDD 5.8's seven parts are the table: pump launch $2,800, grate wear −25% $400, plate top $900, sponsons turn $1,200, ecu launch $1,500, exhaust top $2,200, and the **engine build** (`engine`, a new id) wear −25% $7,500. The bible's hull service (`hullkit`, $700 at Bay 7) has no slot in the GDD's seven and is dropped; Northwake's factory ski is top +0.01 and wear −30% (GDD 5.7), not the bible's 25%. | `rules.parts` as above, with `factory` and `illegal` in the same table, marked `special`. Bible 2.10 must change (plate on top, ECU on launch, the GDD's prices, `engine` for `hullkit`); if Dustin wants the hull service back, it needs a GDD slot first. |
| **Lodging at the home round** | GDD 4.4 lists the hauler for Daytona, the home round and Havasu; S17 makes `@shop` Bay 7 in Miami, and you sleep in the loft. | R8 `lodge: ["home"]`; R4 and R9 the hauler. |
| **No text in places** | GDD 8.2: no text, logos or insignia in any photograph. Tech 5.4 sends the guard clause with portraits and panels, not places. | `look.place` says it itself. P1 should send `look.place` with travel sets and inserts too (tech 5.4 leaves their look unnamed). |
| **Aspect ratio in the look** | GDD 8.5's template opens "3:4 photograph"; tech 5.1 makes anchors 1:1. | The look texts carry no ratio; `Spec.ar` sets it, so one look serves both. |
| **The broadcast's kit** | The C0 row asks for the tour broadcast's kit in `look`. | Added as `look.broadcast` (black, green and yellow side panels, blank). P1 decides which prompts send it; it is hashed only where it is sent. |
| **"Havasu City"** | The real town is Lake Havasu City; the fence refuses any "___ City" title. Denying it would refuse the real town in Havasu's `world` line. | Not denied. Lines say "Lake Havasu" or "Havasu". |
| **"World Finals"** | GDD 1.2: never the real event's name. Bible 1.1's table and 2.10's heading still say "the World Finals". | Denied (`ban.deny`). The bible's wording should change. |
| **Wake Line's finale** | Episodes after R2, R4, R7, R8 and R9, but nothing plays after R9's `!enddock`, and R9's post hub is full. | The fifth episode is on leg `EPI` (the finale at Noche Buena). |
| **Wake Line's variants** | Its variants read `nico_envelope_seen`, `camille_back_sold`, `camille_back_helped`, `nico_exposed`, `nico_covered`, `nico_lesson`, `nico_broke`, `nico_cut`, `nico_free`, `quinn_buried`, `rory_partner`, `mia_inv_camille`, `mia_vote_fail`, `dab_walt_film` and the engine's `tr_boyd_fell`, as bible 7.2 registers them. | C1, C2, C5, C9 and the Miami writers must set them under those names. |
| **The radio's results** | A Miami morning has no weekend of its own, so `res` would be empty, and there is no condition for "the previous round was a DNF". | Places read `last`/`lastx` (the previous round's place); the DNF lines read `res` band `dnf` and play only while that weekend is the current leg's. A `lastdnf` condition (engine and checker) would let them play at home too. |
| **Fence names that are common words** | Bible 1.6 bans Vance, Lance, Diaz, Mercedes, Avery, Lucia and Cal outright. The checker matches whole words, ignoring case, so "lance" and "Mercedes" (the car) are refused too. "The Vault" is left out (it would refuse "the vault" anywhere); "Tommy" is left out (banned only as a Miami crime figure). | As listed in `ban.gta`. The fence's patterns ("Vice ___", "___ City") are not in the list: the checker matches literal phrases only, so a pattern needs a checker change (D1). |
| **Drug words in crime-free towns** | `ban.crime` also refuses "coke", "stash", "cartel" and "bales" in Doha, Pattaya and Toba, even in innocent senses. | Writers there avoid them. |
| **Press lines that name where you are** | "Visiting rider" and "hometown win abroad" were wrong at the home round and on US legs, and "{leader} still leads" had no reading when you lead. Press pools are plain lists with no `when`. | Reworded to read at any leg. If pools are ever keyed by leg, D1 and the engine add the shape. |
| **Numbers added to `rules`** | GDD numbers the engine needs that tech 2.2's example leaves out. | `rules.protest` (Altamar's $1,000 bond; a DQ costs sponsor mood −25; a legal teardown moves Nico's grudge and respect), `rules.banged` (turning −0.01, the $600 physio and a free slot, double chance at Daytona and Toba), plus `money`, `case`, `mood`, `fame`, `spm`, `music`, `rivals`, `edges`. Key names are C0's; the engine packages read them. |

## 3. Settled with the writers, for the engine packages that will build them

| For | What was settled (Dec 1 2026) |
|---|---|
| K5 `race.js` | `ev:"pre"` is race morning (tech 2.6): a `pre` beat with `wd:7` plays at the wd7 `morning` seam before moto 2; with `wd:6` (or no `wd`) at the wd6 `pre` seam. Ronny's `ronny_sold` on R8 uses `ev:"pre"`, `wd:7`. |
| K6 `law.js` | Case reports: `rules.case.reports` (+10 per US leg) is applied by the engine unless `mia_ronny_paid` or `mia_ronny_false` is set (bible 4.7). Ronny's silent R4/R9 beats are dropped. |
| K6 `money.js` | `mia_ronny_paid` costs $500 per leg (clean money) for as long as the flag holds; the choice that sets it charges the first $500. `debt:{k:"clear"}` zeroes both the dollar debt and any favour owed to k. |
| K3 / K6 | No romance meter (spark, state, jealousy) moves for a `young` person, from any source, Ronny's thrill stance included. |
| K6 `law.js` | A `runs.json` row's `made`, `lost`, `gone` and `pinched` fx are applied when the run ends that way (the Daytona handoff: `gone` sets `dab_debt_crate` and Boyd's $15,000). Cards held (`fx.card`) take one patrol off a `cards:true` run each, or delay its launch. |
| K5 `race.js` | `crownp` reads `res.R9.crown` (each rival's Desert Crown place), filled after Thursday's two Crown motos. |
| K6 `money.js` / K5 | A throw band's `vs` makes `lo`–`hi` that rival's place in that moto. Its `ok`, `review`, `out` and `cross` fx are applied when the band is judged (e.g. `ok:{debt:{boyd:"clear"}}` for boyd_sunday). |
| C5 / head writer | VOS's wrap and clause 14 follow GDD 5.7, which outranks the bible: a mirror-chrome hull with black trim and teal slashes (tour.json), and a first breach withholds the round's $2,500 (mood −10), the second ends the deal. Bible 4.13's pink-and-chrome and "a breach ends the deal" must change; lines say "the chrome ski". |
| K5 / K6 | A relative throw band `{moto, behind: "camille", fee}` is landed by finishing behind that rival in that moto (the lap and places tests as usual). |

### Picture budgets raised (for the totals at the gate)

The coordinator's standing rule (Dec 1): any town may go up to 230 on request. Raised so far: olb 210 → 230, gyr 200 → 220, dab 210 → 230 (tr's Daytona panels and kits counted in).

| For | Settled (Dec 1, Toba writer's ask) |
|---|---|
| K5 / K6 | **Hangover from drinking.** A choice with `drink:true` in an Evening or Night scene sets a hangover for the next day: energy −10 at the next morning, and if that day races (a moto, quali or a duel), turning −0.01 inside the one cap and no kiss for luck (GDD 5.1's Saturday-night rule, extended to any night). Writers only mark the choice `drink:true`; no effect key is needed. |

| For | Settled (Dec 1, the Havasu review, docs/tour/reviews/hav-1.md) |
|---|---|
| K6 `law.js` (fix round) | **Havasu's cards are bag-run helpers, not town cards** (bible 5.8: Havasu gives none). Cards with the `hav_card_` prefix: `hav_card_walk` and `hav_card_lights` are tiles on `hav_r_bag` only and are not shown on the cards shown before the final; `hav_card_hose` counts only for the Brito and Kerr sting and pays no evidence money on the boyd or teo sides. |
| K1 / K6 | **Effect order in one choice:** `card` is applied before `run`, whatever order the keys are written in, so a card given by the same choice is in hand when the run's tiles are built (tamsin_lights). |
| K5 `race.js` | **The Havasu wind:** `hav_wind_known` gives +0.005 for moto 4 on the edge sheet, inside the one cap; `dutch_hour` drops its own edge. The R9 wd7 morning seam (before moto 4) plays beats with `ev:"pre"`, `wd:7`. |
| K5 `race.js` | **A ride's win/lose branches** (Pattaya review): a choice with `fx.ride` and `win`/`lose` (no `odds`) takes its branch, `then` panels included, from the ride's report: a duel's `win`. A quit or forfeited duel takes the lose branch. Today FX.ride calls HOOK.ride with no callback, so K5 must supply it. |
| K6 `law.js` / R2 | A `runs.json` row's `livery` is passed to `HS.open` as that run's livery (the flash-forward payoff on the matte-black prologue ski); `perleg` caps that row per leg inside `rules.runs.leg`. |
| K7 `epi.js` | **Noche Buena plays as written by C14b:** `endings.noche` entries in file order; a `var` group plays its first passing member by `pri` (the last has no `when`); an entry without `var` plays if its `when` holds; everyone's epi cards come after the opening group `tr_noche_open` and before Hap's ashes, plate and last panel. `endings.next`: the first text whose `when` holds is sent. `endings.wait` choices walk/turn/alone and `endings.alone` as agreed (WRITING.md). When `tr_side_default` is set the engine sets the side to `boyd`. |

## 4. Defaults the K5 builder chose (Dec 2 2026), until Dustin or the writers say otherwise

1. A queued story edge with no `until` lasts one moto; an impound lasts the leg.
2. Edge axes: tiredness on top speed; the holder on the launch; hangover, banged up, a rental, a matched setup, a dawn ride, rough-water skill and the Havasu wind on turning.
3. Rough water is judged by the condition's name (break, maestrale, storm, norwester, pm, surf), otherwise by the course's own chop.
4. The DNF band means out of the last points moto (retired or crashed) or never started. A forfeited moto 2 is scored by place.
5. Purse: nothing for a DNF; Cayman's island table for a top three; $500 for each moto won; the season and Desert Crown prizes are added at R9.
6. The kiss for luck is from the person in town with the highest spark who passes the kiss gate. `luckk` is recorded only on a ♥ choice. In a restraint town (Doha) it is a hand on the shoulder and records nothing.
7. Champagne is offered to up to two people (someone with a claim, or spark 30 or more; never a rival or anyone under 25). Everyone else with a claim gets jealousy +8.
8. The press scrum's built-in choices: keep it about racing, call out a rival (grudge +10, followers +800), or walk.
9. Rival aggression: +0.2 at grudge 60, none at respect 60. Starting records are the GDD's.
10. Conditions: `dab_offshore` makes R4's moto 1 offshore; `gyr_push` makes R6's moto 2 the storm; `mia_vote_fail` moves R8 to St. Pete. Pattaya's surf and Cayman's norwester are not wired: no pack sets a flag for them.
11. After a hard crash the med tent plays at the end of Sunday afternoon, and the evening resolution slot is left free.
12. Post beats: one plays at once on a standard weekend and the rest are queued; Havasu plays up to three, all before the End of the Dock.
13. Ride, dawn and Cayman practice laps are optional, with "ride" as the first button.
14. `WHEN.crown` now reads `res.crownw`; `res.R9.crown` is the Crown table that `crownp` reads.

Not built in K5: the Sunday-night call round for remote race lines, protests and tech teardowns, Northwake team orders.
K7's builder was cut off by the usage limit before reporting its defaults; they are still to be read out of create.js, open.js and epi.js.
