# C9 Daytona Beach (`dab`): writer's notes

Round 4, "Red Flag", Mon 19 – Sun 25 Apr 2027 (bible 5.4). Branch `plate-one-dab`.

## The week, slot by slot

| Day | Morning | Afternoon | Evening | Night |
|---|---|---|---|---|
| 1 | `dab_rig` (fixed, Hollins, `!arrive`, diner) | `dab_redflag` (fixed, Dee, paddock, the course ride) | free: Jordan at the fish camp, Walt at the motel | free |
| 2 | `walt_shore` (offered, seawall) | `dab_cody` (offered, paddock) | free: Walt at the fish camp | free |
| 3 | `camille_back` (tr, `ev:"am"`): **left free** | `dab_wall` (fixed, Walt, `!turn`), Dee's part `dab_safety` | free (a date) | `nour_pier` (tr) |
| 4 | free | `dab_drag` (fixed, Cody, `!duel`) | free: Walt at the fish camp | `dab_flashlight` (fixed, Hollins, `!twist`) |
| 5 | `dab_vote` (fixed, Dee, `meeting`) | `nico_rip` (tr host, fixed) with Jordan's part `jordan_rip` | hospitality (tr/engine) | `dab_handoff` (fixed, Hollins, `!set`) |
| 6 | `hollins_pit` (`ev:"pre"`) | moto 1 (cond `break` unless `dab_offshore`) | press scrum (tr) | `jordan_big` (offered, pier) · `nico_rip_sat` (tr, @party) |
| 7 | race morning | moto 2 | `dab_res` (fixed var group, Walt, `!resolve`) | `jordan_last` |

## Flags (this pack's own)

| Flag | Set by | Read by |
|---|---|---|
| `dab_hollins_met` | the engine (`meet:"hollins"` in `dab_rig`: talk to him) | Hollins greetings, `hollins_pit` |
| `dab_hollins_number` | `dab_rig`: talk to him, lost the odds | `hollins_pit` |
| `dab_rf_jordan`, `dab_rf_dee` | `dab_redflag` | Jordan, Dee greetings |
| `dab_rode_break` | `dab_redflag`: ride the course anyway (a clip) | Jordan's heartbreak, Dee |
| `dab_walt_film` | `dab_wall`: the lot with Quinn and Walt | `tr_wake_r4` (Wake Line), `dab_res`, Walt's ending |
| `dab_safety` | `dab_safety` (Dee's part of `dab_wall`): the safety meeting | `dab_vote` (your vote carries), Dee |
| `dab_cody_crate` | `dab_cody`: Cody tells you about the crate (trust gate) | Cody's chats, `dab_drag`, Cody's ending |
| `dab_cody_warned` | `dab_cody`: warn him | Cody's ending (said no to Boyd's crew) |
| `dab_drag_won` | `dab_drag` | Cody's greetings, `dab_res` |
| `dab_hauler_moved` | `dab_flashlight`: move the hauler | `hollins_pit` (the search finds an empty spot) |
| `dab_offshore` | `dab_vote`: move it (carries) | moto 1's course (engine: `offshore`), `dab_res`, Jordan, Dee |
| `dab_break` | `dab_vote`: race the break, or abstain | `dab_res`, Jordan, Dee's ending |
| `dab_told_hollins` | `dab_handoff` var B: tell Hollins | `hollins_pit`, Hollins's ending |
| `dab_card_lading` | `dab_handoff`: photograph the bill of lading | Havasu (card) |
| `dab_debt_crate` | `dab_handoff` var A: leave the crate (and Cargo gone: see open points) | Havasu (debt) |
| `dab_jordan_con` | `jordan_where`: tell Jordan where the hauler sleeps, never ask why | `hollins_pit` (the search), Jordan's ending "It was a con" |
| `dab_jordan_asked` | `jordan_where`: "Why?" | Jordan |
| `dab_jordan_memory`, `hv_jordan` | `jordan_last` | the epilogue, the End of the Dock |

Cross-pack flags this pack **sets**: `dab_walt_film` (Wake Line), `dab_card_lading`, `dab_debt_crate`, `hv_jordan`.
Cross-pack flags this pack **reads**: `mia_boyd_freight`, `mia_roof_promise`, `mia_roof_paid`, `mia_roof_flood` (Walt), `nico_covered`, `nico_exposed` (Walt's resolution), `camille_back_kept` and friends only through tr's own parts.

## Choices kept for guests

- `dab_wall`: Walt's host keeps two choices; Dee's part `dab_safety` carries the third.
- `nico_rip` (tr): Nico's host has two choices; Jordan's part `jordan_rip` has none.

## Invented here (not in the bible)

- Walt's late wife is **Peg**; the coral paint was hers. Walt calls everyone "chief".
- Cody's ski is yellow, number 61, painted by hand; he works the counter at a tire shop in Ormond.
- Dee raced runabouts out of Tampa; the scar on her chin is from a buoy in '97.
- The diner's name is the Exit 261 Diner (the bible's); the fish camp is Gator's Rest (the bible's).

## Flags added while writing

`dab_crate_sand` (Hollins: you left the crate on the sand), `dab_handoff_made`, `_lost`, `_pinched` (runs.json outcomes), `dab_walt_slab` (Walt), `dab_jordan_rip`, `dab_jordan_broke`, `dab_jordan_follow`, `dab_jordan_owned` (Jordan): each set and read inside the pack. `dab_hollins_met` is the engine's (`meet:"hollins"`).

## Checker at hand-in

- This branch alone: 1 error, `jordan_rip`'s host `nico_rip`, which is on plate-one-tr.
- With plate-one-tr and plate-one-mia: 0 errors and 0 warnings in dab. Pictures 216 of 230.
- `--complete` on the same: one dab error, `jordan.dock[0].bg` names `hav:enddock`, which waits for Havasu's pack (C13): the place id must match theirs.

## Open points

1. `hav:enddock` in Jordan's dock panel: C13 to confirm the id of the dock place.
2. The engine's follow gate is bond 50 (`LDEF.gates.follow`); a town week reaches about 30-35 (lesson 46). Jordan's choice reads bond 30, but the engine's gate may still hide it.
3. Saturday's ♥ count: the pier night (2 ♥) plus a tower date that morning could make 4; the race-morning seam likely blocks the date. Engine to confirm.
4. A follower Jordan has no Miami schedule before Olbia (L7).
5. "Tell Hollins" does not grow Rafael's debt to Boyd (no effect exists).
6. Bible race reactions with conditions (Hollins writing something down when a description is active) can't be written: race lines take no `when`.
