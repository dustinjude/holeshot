# C7 Pattaya (`pat`), round 2: "Spirit House". Writer's notes

Branch `plate-one-pat`, from `origin/plate-one-engine` (6f70db1). Files: `src/tour/packs/pat/{city,people,street}.json`,
`lines/{mee,ton,nok,ying,tan}.json`.

## The plan every lines file follows

R2 runs Mon 11 to Sun 17 Jan 2027. Seams (`tour.json` weeks.std): 1m `!arrive`, 3a `!turn`, 4a `!duel`, 4n `!twist`,
5n `!set`, 7e `!resolve`. Engine slots, not ours: 1a ride, 2m dawn, 5m meeting, 5a quali, 5e hosp, 6a moto 1, 6e press,
7m race morning, 7a moto 2. Free slots for at-place beats: wd1 e, n; wd2 a, e; wd3 m, e, n; wd4 e; wd6 n; wd7 n.

Places (`city.json`): `paddock` (pits, beach, venue; Mee's workshop gazebo is here), `club` (Sabai Deck: bar, party; Ying's
suite upstairs; the only `drink` place), `rentals` (work, water), `spirit` (the spirit house on the beach road), `pier`
(Nok's dive boat, water), `market` (night market, eat, night only), `condo` (the Sea Glass condo hotel: stay, team hotel;
added, the bible has no place to sleep). Date plans: `pat_dive` (pier, Evening, $60), `pat_market` (market, Evening, $15).

| Id | Owner (file) | When | Notes |
|---|---|---|---|
| `pat_claim` | tan | R2 1m fixed, `rentals` | Host. Rory's part `rory_claim` (tr, 0 choices, fx b+3 Rory). 3 choices: Pay (cash −1200, flag `pat_claim_paid`) · Back Tan up (`pat_tan_vouch`, remember) · Bring Mee (bk mee +4, cash −60, flag `pat_claim_mee`). Non-pay choices tk rory +5. |
| `nok_meet` | nok | R2 1e, `pier` | |
| `ying_book` | ying | R2 1e, `club` | Books the show. |
| `tan_hold` | tan | R2 2a, `paddock` | Holds your stern in practice; choice `holder:"tan"`, flag `pat_tan_held`. |
| `pat_pump` | mee | part of `camille_pump` (tr, R2 2n fixed `@pits`) | **No choice**: `camille_pump` already has 3. fx b+2. |
| `pat_market` | ton | R2 [2,3] e, `market` | Ton's father's 1998 crash. A choice sets `pat_ton_ski`. |
| `ton_ski` | ton | R2 3m, `paddock`, when `pat_ton_ski` | His father's ski in Mee's gazebo. |
| `nok_photo` | nok | R2 [2,3] a, `pier` | "For the boat's page". "Who sees these?" sets `pat_nok_asked`; letting it go sets `pat_nok_photo`. |
| `nok_d_dive`, `nok_d_market` | nok | dates, plans `pat_dive`, `pat_market` | Kiss at most on a date (`limit:"kiss"`). |
| `pat_blessing` | mee | R2 3a fixed `!turn`, `paddock` | Blessing (`pat_blessed`, b+10, t+8) or sound check (`pat_soundcheck`, bk ying +6, b−4). Mee: "The monk has other boats." Nico passing: "Flowers. Very aerodynamic." |
| `mee_dawn` | mee | R2 4m, `ev:"am"`, when `pat_blessed` | The blessing itself. Nobody touches the monk. |
| `ying_check` | ying | R2 4m, `ev:"am"`, when `pat_soundcheck` | Ying's sound check at dawn. |
| `pat_ton` | ton | R2 4a fixed `!duel`, `paddock` | Ride `{mode:"duel", vs:"ton"}`. Win flag `pat_ton_won`, b+4; lose b+8 (you buy the paddock's dinner). |
| `pat_suite` | ying (`k:"teo"`) | R2 4n fixed `!twist`, `club` | Teo's first throw offer. Take (`pat_throw_r2`, band moto 2) · Refuse (`pat_throw_r2_no`) · Double-cross (`pat_throw_r2_dx`, band). A panel variant on `doh_sacha_con`: Teo quotes your launch map back. Ying in the doorway: offers nothing, takes nothing. |
| `pat_show` | ying | R2 5n fixed `!set`, `club` | Host. Always: show, cash +800, fol +3000. Parts: Nico's `nico_envelope` (1 choice, sets `nico_envelope_seen`) and Quinn's `quinn_envelope` (1 choice). **Host has 1 choice** (confront Nico). |
| `ton_final` | ton | R2 6m fixed (pre), `paddock` | Hold his stern: b+10, `pat_ton_held`. |
| `ton_cup` | ton | var group, `ev:"between"`, R2 wd6 | `ton_cup_held` (pri 2, `flag:pat_ton_held` + chance), `ton_cup_luck` (pri 1, chance), catch-all `ton_cup_any`. A win sets `pat_ton_cup`. |
| `nok_big` | nok | R2 6n, `pier`, `limit:"night"` | The kiss on the boat; ♥ overnight at spark 55+, cut to black; morning: Nok untying the lines. |
| `pat_res` | mee | R2 7e fixed `!resolve`, `paddock` | var group, every band, Camille and Nico variants. Ton, Nok and Ying a line each per band. Garland on your mirror (`pat_garland`, keep) at trust 57+ on a win/pod, or to Ton. |
| `tan_bed` | tan | R2 wd7, `ev:"post"`, when `pat_tan_vouch` | Mee offers Tan the workshop cot (`pat_tan_cot`). Card: `pat_card_tan` when b 40. |
| `ying_lease` | ying | R2 [6,7] n, `club`, t 57 | Lionel's number (`pat_ying_lawyer`). |
| `nok_last` | nok | R2 7n, `pier` | var group `nok_last`: the five endings. |

Flags set in pat and who reads them: `pat_tan_vouch` (tan_bed, card), `pat_claim_paid`, `pat_claim_mee` (Mee greetings
and res), `pat_ton_ski`, `pat_blessed`/`pat_soundcheck` (res, engine: tap window), `pat_ton_won`, `pat_ton_held`,
`pat_ton_cup` (res, epi), `pat_tan_held`, `pat_nok_photo`/`pat_nok_asked` → `pat_nok_con`, `pat_nok_lied`,
`pat_nok_memory`, `hv_nok`, `pat_nok_follow`, `pat_garland`, `pat_ying_lawyer`, `pat_tan_cot`, `pat_card_tan`,
`pat_throw_r2`, `pat_throw_r2_no`, `pat_throw_r2_dx` (Rory, Quinn, the stewards, Boyd read them elsewhere).

Read from other packs: `doh_sacha_con` (Doha, in `pat_suite`), `nico_envelope_seen` (tr).

## Open points and inventions

- `pat_pump` has no choice of its own: `camille_pump` (plate-one-tr) already offers 3.
- The tap window (±10 ms on the show, bible 5.2) has no effect key; `pat_blessed` and `pat_soundcheck` are flags the engine
  can read. Engine question.
- `nok_big` is wd6 Night only: wd5 Night is the show, which ends after 1 a.m.
- `ying_lease` moved from wd7 Evening (the resolution's slot) to wd6 or wd7 Night.
- The show is `fx.show:"pat_deck"`; nothing defines show ids yet. Engine question.
- One card per town: only Tan's card is given in pat. Quinn's envelope copy (`pat_card_envelope`) is a Quinn chat on tr.
- Tan's card (`pat_card_tan`) needs bond 35, not the bible's 40: town people start at bond 5 (tour.js `mkp`), and Tan's
  week gives about +8 (vouch), +6 (hold) and a chat a day, so 40 is out of reach on most routes.
- The rentals place photo has no hammock (two bare posts): after `pat_tan_vouch` Tan has lost his bed, and a place photo
  can't change with a flag.
- Parts are spliced after the host's panels (src/tour/folk.js), so `pat_pump` is written as the end of Camille's scene.
- The show (engine, agreed 1 Dec): `city.json` `shows.pat_deck` = {label, at:"club", pay:[800,5000], window:10,
  wmod:[{when:{flag:"pat_soundcheck"},ms:10},{when:{flag:"pat_blessed"},ms:-10}], great:{fol:2000,pmood:5}, ok:{},
  miss:{pmood:-3}}; `pat_show` carries fx {show:"pat_deck", fol:3000}. Added once pack-check accepts `shows`.
- Nok's last two scenes (`nok_big` wd6 Night, `nok_last` wd7 Night) are at the pier, so the pier is open 06-24 and Nok's
  schedule has `["pier",20,24,{wd:[6,7]}]` first: the bible's Saturday-night club row is given up for them.
- Nok follows you with `need:{b:40, sp:60}` (bible bond 50): bond starts at 5, and 50 isn't reachable in a week without a date.
- Nok's clean fling keeps the dive slate: insert `slate`, added by the engine on plate-one-engine.

## Checker at hand-in

- `node tools/pack-check.mjs src/tour/packs` on this branch: 1 error in pat, `mee.json` `pat_pump` → host `camille_pump`,
  which is on plate-one-tr.
- Scratch tree with tr, mia and doh from their branches, `--complete`: the errors in pat are all others' files not yet
  written or merged: `nok.json` dock `hav:enddock` (Havasu pending), `nok.json` epi `slate` (on plate-one-engine, not yet
  in plate-one-tr's inserts), `tan.json` `pat_card_envelope` read (set by Quinn's chat on tr, not written yet).
- Pictures: 213 of 220 with tr present (197 on this branch alone).
- Every lines file was drafted by one agent and reviewed and fixed by another.

## Open for the head writer

- Throw flags are `pat_throw_r2*` (settled call 1); bible 5.2 and 7.2 still say `tr_throw_r2*`.
- Nok's heartbreak comes only from a lie (`pat_nok_lied`, a chat that needs another claim on you); the bible's "Nok chose
  the boat" route is not written.
- `ying_lease` gated at trust 57 (bible "trust 50").
- Quinn's part `quinn_envelope` isn't on plate-one-tr yet, so `pat_show` (1 host choice) has not been read with it.
- Nok's second heartbreak, "Nok chose the boat" (`nok_last_boat`, pri 3): telling Nok the truth that someone is waiting
  (`nok_c_waiting`, flag `pat_nok_someone`) ends it with no lie: rom 4, a lighter scar, a 2 a.m. text, its own epi card.
- With tr at e6e7fa9: `pat_show` shows 3 choices (host 1, Nico 1, Quinn's two mutually exclusive by `need`). Tan's card no
  longer reads `pat_card_envelope`: Quinn's copy is a chat from round 3 (after `tan_bed`) and already needs noflag
  `pat_card_tan`, so the one-card rule holds from Quinn's side, and Quinn's chat gives the card without setting a flag.
