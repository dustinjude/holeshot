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
| wd2 n | `hav_houseboat` (C5, boyd.json) | — |
| wd3 m | `dutch_line` (offered, guideboat) | dutch |
| wd3 a `!turn` | `hav_vintage` | earl |
| wd4 m `!duel` | `hav_earl` var: `hav_earl_done` / `hav_earl_tow` | earl |
| wd4–5 e | `earl_letter` (trust 60) | earl |
| wd4 n `!twist` | `hav_flag` var: `hav_flag_camille` / `hav_flag_nico` | maribel |
| wd5 e (hosp) | `hav_kip` (offered: Tamsin's party, Kip the cameo) | tamsin |
| wd5 n `!set` | `hav_bag` (host; starts `hav_r_bag`); parts `tamsin_lights` (mine), `nour_cams` (C2) | tamsin |
| wd6 a `between` | `hav_between` var: `hav_between_pod` (moto 3 podium, Earl) / `hav_between_any` (Tamsin) | tamsin |
| wd7 m `pre` | `dutch_hour` (with `hav_wind_known`: edge turn +0.005 for moto 4) | dutch |
| wd7 e `!enddock` | `hav_res` (Dutch's verdict; host, no choices; Camille's `camille_gesture` and Nico's `nico_duel` join it as parts) | dutch |

## Flags
Set and read inside the pack: `hav_wash`, `hav_argued`, `hav_reg`, `hav_hose_told`, `hav_hose_cover`, `hav_wind_known`, `hav_dutch_sea`, `hav_earl_ski`, `hav_earl_lap`, `hav_earl_promise`, `hav_earl_joanie`, `hav_walk`, `hav_slip`, `hav_lights`, `hav_kip_photo`, `hav_bag_left`.
Read from elsewhere: `tr_boyd_fell` (engine), `gyr_card_alex` (card, Győr), `side` brito/kerr/boyd/teo/none (R6).
Cards given here (ally or evidence tiles for the bag run): `hav_card_walk` (Tamsin's walk-through: one fewer patrol at the bridge), `hav_card_lights` (Tamsin kills the bridge lights: one patrol loses you), `hav_card_hose` (evidence: Boyd's man with the hose). Bible 5.8 says "the card at Havasu: none", meaning no town card for the finale; these are bag-run tiles, the only effect in the vocabulary that takes a patrol off. **Engine to confirm** that a `hav_` card works as a tile on `hav_r_bag` (`cards:true`).

## Inventions (in the bible's spirit)
- Earl: retired Duluth machinist, widower (Joanie), the '82 dirt pits and hubcap trophy, '86 win, plate 86 on his guest ski.
- Dutch: of Norwegian descent; the white ring is upriver (Lake Havasu is held near a steady level, so no bathtub ring here: the drafting agent caught it).
- Maribel: her father's bait shop below the dam; her notebook; "Florida numbers" on the envelope man's boat.
- Tamsin: the rental shack and Bilge the dog; the slip by the show barge.
- `hav_flag`: the bible picks Camille's rig "if Camille leads the Crown". No condition reads the Crown standings mid-week, so the proxy is `rposx:{camille:2}` (Camille top two in the series). **Engine:** a `crownlead` condition would make it exact.
- `hav_bag`: a refusal choice ("Leave the bag on the bench": `hav_bag_left`, Boyd debt +$20,000). `hav_r_bag` pay is [0,0]: who keeps what is the side's business (2.7).
- A Havasu date plan `hav_lights` (dusk along the lighthouses, dinner by the bridge) in `city.json` for loves already in the story; no Havasu local is romanceable.

## Not mine, and errors that exist only because of it
- `hav_houseboat` (C5, `mia/lines/boyd.json`) and `hav_shore` (head writer): the checker's MIN asks for both in this town's story table. They are the only two errors on this branch.
- With `--complete` over tr, mia and doh: `side "..." is never picked` (R6, Győr) and `gyr_card_alex` (Győr) remain until Győr lands.
- R9's post-race hub holds at most 3 `post` beats; `hap_call`, `quinn_finale`, `yoyi_credit` and `hav_shore` make four if all are `ev:"post"`.
- `nour_cams` (part of `hav_bag`): please keep it choiceless (a tile), since `hav_bag` has 2 choices and `tamsin_lights` 1.

## Checked / not checked
Checked: `node tools/pack-check.mjs src/tour/packs` (only the two errors above); `--complete` over a scratch folder holding tr, mia and doh from their branches; pictures with `packs.mjs --stats` (with stubs for the two missing beats): 100 of 150.
Not checked: anything on a phone; whether the engine plays a `side` condition, a `card` tile from this pack, or `"say": []` the way these files assume.
