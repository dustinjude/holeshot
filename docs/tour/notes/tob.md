# Lake Toba (`tob`), round 7: writer's notes (C12)

Branch `plate-one-tob`. Bible 5.7 is the source; this file is the plan every lines file follows, and the list of what was invented or changed.

## Files and owners inside the pack

| File | Holds |
|---|---|
| `city.json`, `people.json`, `street.json` | the town, the five locals, five street encounters |
| `lines/ruth.json` | `tob_ulos` (arrival), `tob_loom`, **`tob_tear`** (between-motos host), the resolution `tob_res` (var group), the card texts |
| `lines/dian.json` | `dian_meet`, `dian_shoot`, `tob_photos` (twist), `dian_hendra` (part of `tob_hosp`), `tob_press`, `dian_kiss`, two dates, five endings, `follow`, `dock`, `dian_t_prints` |
| `lines/togar.json` | `tob_togar` (duel), `tob_sing` (set piece), **`tob_teo`** (Teo's book beat, `k:"teo"`), `togar_t_freight` |
| `lines/hendra.json` | `tob_cages` (the turn), `tob_hosp` (hospitality host), `hendra_after` |
| `lines/poltak.json` | `tob_marga`, `poltak_sorry` |

## The week as built

| Day | Morning | Afternoon | Evening | Night |
|---|---|---|---|---|
| 1 Mon | **`tob_ulos`** (fixed, `balige`) | ride (engine) | `tob_marga` (`palmwine`); `dian_meet` (`shore`) | **`tob_teo`** (`palmwine`, offered, `k:"teo"`); Boyd's last ask arrives by text (Miami's) |
| 2 Tue | dawn (engine) | `tob_loom` (`ruthhouse`) | free | the raid on Vos's tower (Miami's, by phone) |
| 3 Wed | free | **`tob_cages`** (fixed, `cages`) | free (Ari's call) | free (Quinn's villain) |
| 4 Thu | `dian_shoot` (`cages`, if `tob_witness`) | **`tob_togar`** (fixed, `balige`) | free (Vale's call) | **`tob_photos`** (fixed, `shore`) |
| 5 Fri | meeting (engine) | quali (engine) | **`tob_hosp`** (fixed, `balige`; part `dian_hendra`) | **`tob_sing`** (fixed, `palmwine`) |
| 6 Sat | pre (engine) | moto 1, then **`tob_tear`** (fixed; part `camille_medtent` / `camille_medtent_sold`) | **`tob_press`** (fixed) | `dian_kiss`, `hendra_after`, `nico_lake`, `rory_canopy` (offered) |
| 7 Sun | morning (engine) | moto 2 (engine) | **`tob_res`** (fixed var group, `ruthhouse`) | `dian_kiss`, `poltak_sorry`, `hendra_after` (offered); card texts; `togar_t_freight` |

## Flags (pack `tob`)

| Flag | Set by | Read by |
|---|---|---|
| `tob_ulos_given` | `tob_ulos`: receive it with both hands | Ruth's greetings, `tob_res` win band (marga shouted), epi |
| `tob_ulos_asked` | `tob_ulos`: ask Togar what to do | Togar's greetings |
| `tob_marga_map` | `tob_marga`: play along | Poltak's greetings and race lines, `tob_res` pts band |
| `tob_marga_none` | `tob_marga`: "I don't have one." | Poltak's greetings ("Not yet.") |
| `tob_bet` / `tob_band` / `tob_teo_no` | `tob_teo` (Teo's book) | Togar's cold greetings, `tob_res` variants, Dian (photographs) |
| `tob_fee` | `tob_cages`: Hendra's lunch and the fee (with `tob_lunch`); or `tob_press`: back Hendra (with `tob_hendra_side`) | Dian (heartbreak ending), Ruth (cold), Hendra, `tob_res` |
| `tob_witness` | `tob_cages`: Dian's dawn shoot | `dian_shoot`, Dian's greetings |
| `tob_photos_copy` | `tob_photos`: ask for copies (Dian's trust 55+) | the card texts |
| `tob_photos_hold` | `tob_photos`: ask Dian to hold them | Dian's greetings, endings |
| `tob_photos_lie` | `tob_photos`: "It's nothing." (`lie`) | Dian's heartbreak ending |
| `tob_con` | `tob_hosp`: pose with Hendra "for balance" | Dian's con ending, marga card texts (`noflag`) |
| `tob_asked` | `dian_hendra` (part) or `dian_c_assign`: "Whose assignment is this?" (also `unflag: tob_con`) | Dian's endings |
| `tob_drank` / `tob_sober` | `tob_sing` | `dian_kiss` (needs `tob_sober` or not `tob_drank`), Togar |
| `tob_togar_won` / `tob_togar_lost` | `tob_togar` | `tob_sing`, Togar's greetings |
| `tob_ulos_folded` | `tob_tear`: fold it yourself | `tob_res` (Ruth sees it folded right) |
| `tob_spoke` | `tob_press`: back the village | Hendra (`hendra_after`), Dian's endings, `tob_res` |
| `tob_hendra_side` | `tob_press`: back Hendra | Dian, Ruth, `tob_res` |
| `tob_kissed` | `dian_kiss` | Dian's clean-fling ending |
| `tob_mended` | `tob_res`: ask Ruth to show you how to mend it | epi, Togar |
| `tob_marga_ok` | `tob_res`: the same, with Ruth's bond 30+ (head writer, tob-1 #3: a week can't reach 50) | the card texts |
| `tob_returned` / `tob_bought` | `tob_res` | Ruth's epi |
| `tob_togar_freight` | `togar_freight` ($1,500) | Togar's epi (he comes to Havasu and shouts the name) |
| `tob_poltak_told` | `poltak_sorry` | Dian's endings, Poltak's epi |
| `tob_dian_memory`, `tob_dian_con` | Dian's endings (epi conditions) | epilogue |

Read from other packs: `nico_lesson` (tr, `nico_lake`), `camille_back_kept`, `camille_back_helped` (tr), `quinn_buried` (tr). Teo, Camille, Nico, Rory, Quinn, Nour appear only as the bible places them.

## The card for Havasu: one card, chosen once

- `tob_photos` sets `tob_photos_copy` (no card yet).
- `tob_res`'s mend choice sets `tob_mended`, and with Ruth's bond 30+ also `tob_marga_ok`.
- Sunday night, after the resolution, one text decides: `ruth_t_cards` (both earned, and not `tob_con`): carry the marga or the photographs; `ruth_t_marga` (marga only); `dian_t_prints` (photographs only, or the marga lost to `tob_con`). Each gives the card with `card`.

## Invented (bible 5.7 is thin here)

- **A place to sleep**: `inn`, the guesthouse on the hill (`stay`, lodge `teamhotel`), as Doha's hotel does.
- **`terraces`**, the rice terraces above Balige: the bible's date `tob_terraces` had no place to be photographed.
- **`water` role moved from `cages` to `shore`.** The cages are day-only (05:00–17:00), and `nico_lake` (tr) is written at `@water` on Saturday night, which the bible places on the shore.
- **Teo's book beat `tob_teo`** (wd1 Night, the palm-wine stall): the night Boyd's last ask arrives by text, Teo is at the stall with the price for Sunday. A bet on yourself for the Caldera Cup, or a moto-2 band in the worst water of the year ("Nobody wonders why a rider fades out there"), which would also cost you the top three that Northwake's lead-ride offer needs. Togar is at the stall and stops singing; no local offers, takes or approves a bet.
- **`dian_meet`** (wd1 Evening, the shore): the heart's meeting.
- **`dian_shoot`** (wd4 Morning, `cages`, after `tob_witness`).
- **`tob_hosp`** (Hendra hosts Friday's hospitality) with Dian's "for balance" request as its part. **The con:** Dian took a day-rate from Hendra's PR people to pay for the real story. Asked, Dian pulls the frame; never asked, your photo runs in his advertisement.
- **`tob_tear`'s own choices** (two, so Camille's one part makes three): how you carry the torn ulos.
- **The marga name is never printed.** Bible care note: an honorary marga is given by a family and its name is checked by a Batak reader. Lines say "the name Ruth's family gave you".
- Togar's guest ski (`#33`, ratings 1.0 / 1.0 / chop 1.05) for the duel: invented, he is an invented local.

## Words

`lang.safe`: Horas, mauliate, terima kasih (the bible's three), Ompung, marga, ulos, Pak (names and institutions the bible itself uses). All need a Batak reader's check before shipping (bible 0.4 #4).

## Open points for the head writer

- Bible 5.7 says Rory's writer hosts `tob_tear`; my brief says it is mine. Built as mine, in `ruth.json` (it is the ulos's scene).
- The count fixture placed Teo's beat on wd6 Night; built on wd1 Night (Saturday night is already four offered beats).
- `poltak_sorry` and `togar_freight` sat on wd7 Afternoon in the fixture, which is moto 2. Built as a wd7 Night beat and a text.

## Hand-in (all five people written, each reviewed by a second agent)

- `node tools/pack-check.mjs src/tour/packs`: 0 errors. With `--complete` over a scratch tree holding `tr`, `mia` and `doh` from their branches: 0 errors in `tob/`.
- Pictures: 188 of 220 made ahead (38 lazy, the other casting).
- Settled by the head writer (1 Dec): the inventions above; endings by Sunday-night texts with full payload; heartbreak and con touch romance only when it was live (spark 30+, else trust and a scar on trust); sober covers Friday night only; Hendra notices fee-and-speech; Dian's win spark +10 sits on `tob_res_win`.
- `tob_lunch` (local to the pack): set with `tob_fee` at Hendra's lunch, so lines about the lunch don't play for someone who only backed Hendra at the press.

## Still open

- Friday's drink costs energy that night; the bible wants it on Saturday. No effect sets a hangover from a choice (engine?).
- Race reactions can't read flags, so Hendra's win/podium "photo at my tent" plays even after `tob_spoke`.
- "Horas!" is said by Ruth, Dian and Poltak as well as Togar: it's the everyday greeting, but the bible makes it Togar's signature.
- Two faint plants of Poltak's trust-60 reveal remain in his greetings ("Some of us only tell the lake."). Cut if no hint is wanted.
- Poltak's review added small trust gains (+1 to +3) on some choices so his trust 60 is reachable in a week.
- Hendra's shots say "dark batik shirt" where people.json says "dark long-sleeved batik shirt".
- Batak reader: every Batak word, the ulos and marga lines, the Christmas card in Batak script.

## Head writer's review tob-1 (applied)

All 31 findings applied or already fixed, with these calls: `tob_tear` is not `fixed` (ev between, after moto 1); Ruth's marga gate is bond 30; the Sunday-night texts stay as written (the engine now delivers slot-named texts at the start of that slot). Also: Dian's shore row runs to 23:00; Ruth has a `given` outfit for the panels after she lays the ulos on you; one colourway, "red, black and white"; Togar has a `church` outfit; the Sunday-service act is gone (race morning is a seam); Friday's hospitality panels are in day light.

Left for the head writer: bible 5.7 and 2.8 still say Ruth's bond 50; Dian's `follow` choice keeps bond 50 (the bible's own figure for following), which may be hard to reach in one week.
