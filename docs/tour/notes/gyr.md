# C11 Győr (`gyr`), round 6 "Thunderhead": writer's notes

Branch `plate-one-gyr`, from `plate-one-engine`. Files: `src/tour/packs/gyr/{city,people,street}.json`,
`lines/{erzsi,alex,gergo,lili,bence}.json`.

## The plan every file follows (beats, slots, flags)

R6 is Mon 12 – Sun 18 Jul 2027. Week `std`. Seams: 1m `!arrive`, 3a `!turn`, 4a `!duel`, 4n `!twist`, 5n `!set`, 7e `!resolve`.

| Slot | Beat | File | Notes |
|---|---|---|---|
| 1m fixed | `gyr_shift` | gergo | Arrival at `zamoly`. Choices: Promise to help (`gyr_gergo_help`, b+4) · Laugh (b-2, flag `gyr_gergo_laughed`). |
| 1e free | `alex_sky` | alex | Alex measuring the sky at the paddock (zamoly 17–21 wd1). Meeting beat; optional. |
| 1n free | `gyr_clink` | erzsi | At `paddockbar`, Erzsi present (her wd1 row 22–23), Kozma behind the bar. You raise a glass to clink; the bar goes quiet; 1849 at Arad. Apologise (b+4, pmood+3) · Ask for the whole story (b+6, flag `gyr_clink_story`). |
| 2a free | `gyr_lili` | lili | At `zamoly`. Agree to Thursday dawn (`gyr_lili_help`, b+3) · A tip now (b+4). |
| 2a free | (Camille's `camille_flat`, tr, at `@eat`) | — | leave free |
| 2e free | `gyr_oldtown` | alex | Story 3 at `oldtown`: Alex walks you through the old town explaining the clouds. Unlocks dates. |
| 2n | (Vale's call group, mia) | — | leave free |
| 3a fixed | `gyr_choice` | erzsi | At `langos`: two obligations, Thursday morning. Lili (`gyr_lili_coach`, bk lili +10) · Gergő (`gyr_gergo_foreman`, bk gergo +4). Both remember. 2 choices. |
| 3e | (Rory's `rory_offer`, tr, ev) | — | leave free |
| 4m fixed | var `gyr_thu`: `gyr_foreman` (when flag `gyr_gergo_foreman`), `gyr_lilidawn` (when flag `gyr_lili_coach`), catch-all `gyr_thu_any` | gergo | Foreman: a Charm `odds` choice; win sets `gyr_foreman_ok` (Gergő off the Thursday night shift and Friday: rested for the duel, rides Friday practice; b+10); lose: you pay his lost shift (cash -300, flag `gyr_foreman_paid`, b+6). Lili dawn: start drills at the lake at dawn (b lili +4 via bk, flag `gyr_lili_drilled`). |
| 4a fixed | `gyr_gergo` | gergo | The duel, one lap on glass, `ride:{mode:"duel", vs:"gergo"}`. Stake: loser buys lángos for the paddock. Win b+4 (`gyr_duel_won`); lose b+8. Var text on `gyr_foreman_ok` (rested) vs not (straight off a night shift). |
| 4e | (Nour's `nour_truck`, tr) | — | leave free |
| 4n fixed | `gyr_bounce` | bence | At `paddockbar`. Phone panel: VOS bounced (when `spon:"vos"` or via a `v`), Nadège's message. Kozma slides a slip with your number on it. Choices: Buy the slips (`dcost` 2000, need `dirty:2000`, flag `gyr_slips`) · Ask as a friend (need `t:57`, flag `gyr_slips`) · Leave. |
| 5n fixed | `gyr_storm` | bence | The storm hold in `box` (storm). Hail, Rory on the cooler, the phone ringing (Brito, Kerr, Boyd), Teo at the ramp soaked, Rory: "What do you actually want?" 3 choices, each with `cue`: Answer the phone → `gyr_phone` · Open the door to Teo → `gyr_door` · Answer Rory → `gyr_want`. A cued beat plays straight after its cuer in the same slot (engine, 1 Dec). |
| 5n cued | `gyr_phone` | bence | A host with no choices of its own: one framing panel. The three doors are parts written by C5 in `mia` (`brito_door1`, `kerr_door2`, `boyd_door3`, `in:"gyr_phone"`, one choice each: `tr_side_brito`, `tr_side_kerr`, `tr_side_boyd`). Head writer, 1 Dec. |
| 5n cued | `gyr_door` | bence | Teo in, dripping, pale-blue guayabera, folder. Teo (`side:"teo"`, `tr_side_teo`) · Shut the door ("Not tonight", flag `gyr_side_later`). |
| 5n cued | `gyr_want` | bence | Rory. "Nobody. Just the bag." (`side:"none"`, `tr_side_none`) · "I don't know yet." (flag `gyr_side_later`, Rory b+). |
| 6m fixed | `lili_race` | lili | Her U23 race. Your hand on her stern. Odds choice, two versions with `need`: with `gyr_lili_coach` (or `gyr_lili_drilled`) base .65; without, .45. Win: flag `gyr_lili_won`. |
| 6e | press scrum (Nour's `nour_scrum`) | — | leave free |
| 6n free | `erzsi_party` | erzsi | The lakeside party and show at `langos` (Erzsi hosts; no Lili). |
| 6n free | `alex_big` | alex | After the storm: kiss in the rain; overnight at spark 55+. Competes with Rory's `rory_storm` (box). |
| 7m fixed | `gyr_call` | bence | Riders' meeting (`meeting` set). Alex gives the forecast (Alex in shot is fine: Alex is the weather desk). Push (`gyr_push`, spm+3) · Safety (`gyr_safe`, respect camille+2 nico+2, `bk`... Rory is tr: use `bk:{rory:4}`). |
| post | `lili_after` | lili | `ev:"post"`: "Should I tell him?" Tell her to (b+6, `gyr_lili_told`) · Wait (b+2). Bible put it at wd7 Afternoon, which is moto 2, so it comes to you after the weekend. |
| 7e fixed | var `gyr_res`: `gyr_res_win`, `_pod`, `_pts`, `_back`, `_dnf`, `_any` | erzsi | At `langos`. Nico's `nico_proud` (tr, 1 choice) is a part: each band beat has **at most 2 choices of its own**. |
| 7e/7n texts | `alex_t_card`, `bence_t_slips` | alex, bence | The one card (below). |
| 7n free | `alex_last` (var: endings) | alex | `oldtown` at night. Nour's `nour_wrap` competes. |

### The card for Havasu (one per town)
- `gyr_bounce` only gives the slips as a flag, `gyr_slips`.
- `alex_t_card` (Alex's text, R6 wd7 slot e): `when:{leg:"R6", wd:7, slot:"e", b:40, noflag:"gyr_alex_con"}`. Opts: "Take the forecast" (`card:"gyr_card_alex"`, flag `gyr_card_alex`, flag `gyr_cards_asked`) · "Keep Kozma's slips instead" (need `flag:"gyr_slips"`; `card:"gyr_card_slips"`, flags `gyr_card_slips`, `gyr_cards_asked`). If you hold no slips, the second opt is hidden; add a plain "Thank Alex" opt that sets only `gyr_cards_asked`? No: then the forecast is refused. Two opts only.
- `bence_t_slips` (Kozma's text, wd7 slot n): `when:{leg:"R6", wd:7, slot:"n", flag:"gyr_slips", noflag:"gyr_cards_asked"}`. Opts: "Keep them for Havasu" (`card:"gyr_card_slips"`, flag `gyr_card_slips`) · "Burn them" (nothing).

### Alex's endings (romance brief 4.2, lessons 38–42)
- **Con**: `alex_rain` (free beat, wd [3,4] e at `zamoly`? no: Alex's evenings are oldtown wd2–3; use `oldtown` wd 3 e, or a date's choice). Alex asks which setup you'd run if it rained. Answer freely → flag `gyr_alex_con` (the ignored clue) · "Who's it for?" → flag `gyr_alex_asked`, Alex flustered, admits Kozma asked · Change the subject → nothing. The con is revealed in `alex_last`'s con variant: rom 4, `scar`, the card is lost.
- **Clean fling**: rom 0, `keep:"Alex's printed forecast"`, flag `gyr_alex_memory`.
- **Heartbreak**: on a lie (`gyr_alex_lied`, set where you lie to Alex) or Alex chooses the next storm: rom 4 with `scar`.
- **Follows**: b 50+, sp 60+, you asked: `trav:1`, flag `gyr_alex_follow`.
- **Havasu**: flag `hv_alex`.

### Flags (set → read)
`gyr_gergo_help`, `gyr_gergo_laughed`, `gyr_clink_story`, `gyr_lili_help`, `gyr_lili_coach`, `gyr_gergo_foreman`, `gyr_foreman_ok`, `gyr_foreman_paid`, `gyr_lili_drilled`, `gyr_duel_won`, `gyr_slips`, `gyr_side_later`, `gyr_lili_won`, `gyr_lili_told`, `gyr_push`, `gyr_safe`, `gyr_alex_con`, `gyr_alex_asked`, `gyr_alex_lied`, `gyr_alex_memory`, `gyr_alex_follow`, `hv_alex`, `gyr_card_alex`, `gyr_card_slips`, `gyr_cards_asked`. Season flags set here: `tr_side_brito`, `tr_side_kerr`, `tr_side_boyd`, `tr_side_teo`, `tr_side_none`.

## Deviations and inventions (so far)
- **Places:** the bible's six plus `plains` (the plains road through the sunflowers: the storm date, the fling ending, the sunflower street encounter) and `guesthouse` (a village guesthouse in Győrzámoly, `stay`, lodge `crewmotel`: head writer's call 7, a town without a place to sleep gets one).
- **Kozma Bence** is `n:"Kozma"`: the paddock calls him by his surname, like a footballer, which matches the bible's prose.
- **`lili_after`** is `ev:"post"`: the bible's wd7 Afternoon is moto 2.
- **The storm hold** is one fixed beat and three cued follow-ups, to keep 3 choices a scene.
- **`gyr_call`, `gyr_storm`** live in `bence.json` (the book's file); they have no local owner in the bible.

- **Bond gates read down** (lessons 46): Alex's card text at bond 30 (bible 40), following you at bond 35 (bible 50). Spark gates stay as the engine's `rules.love.gates`.
- **Camille sheltering in the box** is tr's optional no-choice part of `gyr_storm` (head writer, 1 Dec).
- `gyr_side_later` ("not yet") is read by Boyd's houseboat (C5): keep the id.

- **Love gates (lesson 47):** a date's ♥ choice sets Flirting (rom 1); the kiss in the rain (`alex_big`) sets Seeing (rom 2) and cues `alex_big2`, where the overnight is offered (`when:{seen:"alex_big", rom:[2]}`, spark 55, trust 40, sober). A player who never dated Alex reaches the kiss only through flirting in conversation.

## Words for a speaker's check
`lang.safe`: szia, sziasztok (hi), köszönöm, kösz (thank you, thanks), egészségedre (cheers; bible 5.6), lángos, pálinka, fröccs (wine spritzer), tejföl (sour cream), drágám (my dear: Erzsi's word for everyone), néni (auntie, after a name), basszus, francba (Gergő's mild curses; "a francba" is "damn it"), igen, nem. None has had a native speaker's check.

## Hand-in (1 Dec 2026)

- Every file was drafted by one agent and reviewed and fixed by a different one: Erzsi, Alex, Kozma, Gergő and Lili. I wrote city, people and street.
- `node tools/pack-check.mjs src/tour/packs`: 0 errors. Warnings in gyr are length warnings only (three lines between 81 and 82 characters).
- Pictures: 188 of 220 (the engine raised gyr's budget from 200, with the head writer's approval).
- `--complete` was run on a scratch tree with `plate-one-tr` and `plate-one-mia`. Every remaining gyr error points at work not written yet:
  - `tr_side_brito`, `tr_side_kerr`, `tr_side_boyd` (and `side` brito/kerr) are read in Kozma's greetings and epilogue. They are set by C5's door parts in `gyr_phone`, which are not on plate-one-mia yet.
  - `hav:enddock` (Alex's dock panel) is in the Havasu pack, which isn't written yet.
- Gergő's schedule gained a Thursday night shift, `["factory",22,30,{wd:[4], when:{noflag:"gyr_foreman_ok"}}]`, so that the foreman's "tonight off" means something.
- Added flags beyond the plan, each read inside gyr: `gyr_erzsi_stage`, `gyr_erzsi_life`, `gyr_alex_gone`, `gyr_alex_night`, `gyr_lili_tip`.
- The Sunday resolution is lit as night under the string lights, matching Nico's part. Alex's evening scenes before Sunday are lit as day (July, 18:00).
