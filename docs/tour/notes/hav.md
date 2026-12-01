# Havasu (`hav`, C13): writer's notes

Branch `plate-one-hav`. Files: `src/tour/packs/hav/{city,people,street,runs}.json`, `lines/{earl,dutch,maribel,tamsin}.json`.

## Backstory note
Dustin finished fourth here last October in the story's backstory. The opening's October flashback uses `coppercove` (Havasu pits at dusk), so that id stays.

## Structure (what plays where)
| Slot | Beat | File |
|---|---|---|
| wd1 m `!arrive` | `hav_decon` | maribel |
| wd1–3 e | `tamsin_slip`, `maribel_envelope`, `earl_joanie` (wd1–2) | tamsin, maribel, earl |
| wd2 a | `hav_wind` (offered, guideboat) | dutch |
| wd2 n | `boyd_houseboat` (C5, boyd.json; the bible's table still says `hav_houseboat`) | — |
| wd3 m | `dutch_line` (offered, guideboat) | dutch |
| wd3 a `!turn` | `hav_vintage` | earl |
| wd4 m `!duel` | `hav_earl` var: `hav_earl_done` / `hav_earl_tow` | earl |
| wd4–5 e | `earl_letter` (trust 60) | earl |
| wd4 n `!twist` | `hav_flag` var: `hav_flag_camille` / `hav_flag_nico` | maribel |
| wd5 e (hosp) | `hav_kip` (offered: Tamsin's party, Kip the cameo) | tamsin |
| wd5 n `!set` | `hav_bag` (host; starts `hav_r_bag`); parts `tamsin_lights` (mine), `nour_cams` (C2) | tamsin |
| wd6 a `between` | `hav_between` var: `hav_between_pod` (moto 3 podium, Earl) / `hav_between_any` (Tamsin) | tamsin |
| wd7 m `pre` | `dutch_hour` (with `hav_wind_known`: edge turn +0.005 for moto 4) | dutch |
| wd7 e `!enddock` | `hav_res` (Dutch's verdict; host, no choices; parts `camille_gesture`, `nico_duel`) cues `hav_shore` (the walk; parts `hap_call`, `quinn_finale`, `yoyi_credit`), which cues `enddock` (C14, tr/endings.json) | dutch |

## Flags
Set and read inside the pack: `hav_wash`, `hav_argued`, `hav_reg`, `hav_hose_told`, `hav_hose_cover`, `hav_wind_known`, `hav_dutch_sea`, `hav_earl_ski`, `hav_earl_lap`, `hav_earl_promise`, `hav_earl_joanie`, `hav_walk`, `hav_slip`, `hav_lights`, `hav_kip_photo`, `hav_bag_left`.
Read from elsewhere: `tr_boyd_fell` (engine), `gyr_card_alex` (card, Győr), `side` brito/kerr/boyd/teo/none (R6).
Cards given here (ally or evidence tiles for the bag run): `hav_card_walk` (Tamsin's walk-through: one fewer patrol at the bridge), `hav_card_lights` (Tamsin kills the bridge lights: one patrol loses you), `hav_card_hose` (evidence: Boyd's man with the hose). Bible 5.8 says "the card at Havasu: none", meaning no town card for the finale; these are bag-run tiles, the only effect in the vocabulary that takes a patrol off. The engine confirmed: each card held takes one patrol off `hav_r_bag` or delays its launch.

## Inventions (in the bible's spirit)
- Earl: retired Duluth machinist, widower (Joanie), the '82 dirt pits and hubcap trophy, '86 win, plate 86 on his guest ski.
- Dutch: of Norwegian descent; the white ring is upriver (Lake Havasu is held near a steady level, so no bathtub ring here: the drafting agent caught it).
- Maribel: her father's bait shop below the dam; her notebook; "Florida numbers" on the envelope man's boat.
- Tamsin: the rental shack and Bilge the dog; the slip by the show barge.
- `hav_flag`: Camille's rig if `crownp:{camille:1}` (she leads the Crown after Thursday's motos; condition added by the engine), otherwise Nico's.
- `hav_bag`: a refusal choice ("Leave the bag on the bench": `hav_bag_left`, Boyd debt +$20,000). `hav_r_bag` pay is [0,0]: who keeps what is the side's business (2.7).
- A Havasu date plan `hav_lights` (dusk along the lighthouses, dinner by the bridge) in `city.json` for loves already in the story; no Havasu local is romanceable.

## Not mine, and errors that exist only because of it
- `hav_houseboat`: the bible's story table names it; it is now `boyd_houseboat` in C5's boyd.json. The checker's MIN error stays until the bible's table changes.
- `enddock` (C14, tr/endings.json): `hav_shore` cues it; `--complete` reports it missing until C14 lands.
- Győr: `side "..." is never picked` and `gyr_card_alex` under `--complete`.
- `nour_cams` stays choiceless (agreed with the head writer).

## Checked / not checked
Checked: `node tools/pack-check.mjs src/tour/packs` (only the two errors above); `--complete` over a scratch folder holding tr, mia and doh from their branches; pictures with `packs.mjs --stats` (with a stub for `hav_houseboat`): 102 of 150.
Not checked: anything on a phone; whether the engine plays a `side` condition, a `card` tile from this pack, or `"say": []` the way these files assume.
