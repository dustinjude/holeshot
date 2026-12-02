# C5 and C14 notes: Miami money, law, the home round, and the opening (`mia`)

Writer session on branch `plate-one-mia`. Files: `mia/lines/{open,vos,boyd,brito,lourdes,rafael,lionel,kerr,mallory}.json`,
`mia/runs.json`. Every file was drafted, then reviewed by a second agent against bible section 1, the person's entry
and `docs/tour/reviews/lessons.md` (1–46), then the head writer's review `mia-2.md` was applied.

## Checker

`node tools/pack-check.mjs src/tour/packs`: **0 errors that are mine alone.** Left in my files, all waiting on other
packs or writers:

- `PART` host `gyr_phone` does not exist (boyd_door3, brito_door1, kerr_door2): Győr's storm hold, on `plate-one-gyr`.
- `PART` hosts `nico_floor`, `nico_dealer` (rafael_floor, rafael_dealer, rafael_dealer_out): on `plate-one-tr` (e6e7fa9).
- `SEAM` `mia_r_flashr` has no beat that starts it: `ronny_case` (C3/C4) switches from `mia_r_flash` to it.

`--complete` on a scratch copy with `tr` and `hav` adds only: `tr_side_teo`, `tr_side_kerr` "never picked" (Győr),
`pat_throw_r2_no` (Pattaya), and LANG "Voskuil" (Vos's birth name: asked for in `mia` `allow`).

## The opening (`open.json`), C14

- **Owns all of L0 day 1** (head writer, 1 Dec): flash-forward, freeze card, "Last October", the dawn race
  (`k:"nico"`; the tr writer's lines on "Line up."), Bay 7 (`k:"rory"`, Yanet's clause note), the three offers, Sunday at
  Chela's with Marlo's call, the hook. Dustin approved it ("good").
- Flags it sets for others: `mia_nico_dawn_won`, `mia_nico_owe200`, `mia_vos_signed`, `mia_halyard_signed`,
  `mia_boyd_freight` (remembered by Boyd), `rory_knows_boyd`, `mia_marlo_sunday`, `mia_marlo_buzzed` (Marlo's coward text).
- Dawn duel: `ride:{mode:"duel",rival:"nico",site:"lagoon",laps:1}`, `cost` 200; win pays 400; lose refunds 200
  because Nico waves it off (you owe him).
- Review fixes kept the voice: no player ski in frame (a fitted cover), blurred paper, night light at Chela's (Evening is
  after dark in November), Boyd at midnight answers "How do you know Hap?", Lourdes's offer says you rent a ski in Doha.

## Runs (`runs.json`)

- `mia_r_flash` (Boyd's run) and `mia_r_flashr` (Ronny's case, pay 0), both L0 wd5 Night, both on the prologue's
  matte-black livery with blank plates.
- `mia_r_inlet` (L4 wd4 Night, `debt`), $3,000–12,000.
- Repeatable from L2 (`rnd:1`): `mia_r_crew` / `mia_r_crewdebt` (`perleg:1`), `mia_r_pickup` (until L7), `mia_r_hot`
  (a decoy chase from round 4).

## People

- **Vos:** the chrome wrap and clause 14 follow GDD 5.7 (mirror chrome, black trim, teal; the first breach withholds,
  the second ends it), per the engine. Says `{mynum}` like a product. `vos_party` is the L4 wd3 hub (no choices of its
  own; parts: marlo_party, yoyi_lux, vale_yacht, mallory_yacht, and the tr parts). `vos_review` var group (c14 warning,
  up, flat, Halyard, Halyard low, any). "Then tear it up." sets `mia_vos_cut`. `vos_content` is cued by the city act.
- **Boyd:** calls you "Captain". `boyd_l0run` in var `mia_flash`; `boyd_inlet` split by `mia_boyd_freight`;
  `boyd_hap`; `boyd_sunday` fills `!summons` with band `{lo:2,hi:12,moto:2,vs:"camille",ok:{debt:{boyd:"clear"}}}` and a
  no-debt catch-all; `boyd_houseboat` (R9 Night, `hav:channel`, R9 crew); `boyd_door3` a part of `gyr_phone`;
  `boyd_t_radio` answers Marlo's radio refusal (`mia_boyd_refused`). The book offer needs his trust 60.
- **Brito:** `mia_r8_arrive` (`!arrive`), the `mia_storm` var group (`!storm`), `brito_pit` (R8 race mornings with a
  description), `brito_door1` a part of `gyr_phone`, `brito_havasu` with her side. Reads `mia_delivery_boyd`.
- **Rafael:** the R8 last-night hub `mia_lastnight` (`!depart`; conversations: rory_partner, nico_dealer, lux_night),
  parts in nico_floor, nico_dealer (on his trust 40) and Nadège's mia_res_pod / mia_res_back.
- **Lourdes:** `lourdes_counter` (cued by the parts act; menus by what parts do; GDD 5.8 prices from tour.json),
  `lourdes_credit` (the $3,000 Halyard credit as three kits), `lourdes_spare` ($14,000 spare, $7,500 engine build),
  `lourdes_dealer` (cued by the dealer-day act), `lourdes_stand` (L4 wd3 Morning, skipped if `mia_stand_helped`),
  `lourdes_demo` (on `impound`).
- **Lionel:** `lionel_heat` (heat −20 for $3,000 at 2+ bars), `lionel_pinch` (`ev:"am"`, `pinched`), `lionel_yanet`,
  `lionel_conflict` (R8 at the tower, on `mia_vos_lionel`).
- **Kerr:** `kerr_meet` (L7 wd4 Evening, case 20), `kerr_door2` a part of `gyr_phone`, `kerr_r8` (R8 wd3 Afternoon at
  the stilt house, two versions), `kerr_havasu` (a call: he is not R9 crew).
- **Mallory:** cameo only: `mallory_yacht` (in vos_party), `mallory_lesson` (L4 wd4 Afternoon at the rock pit).

## Flags this slice adds (for bible 7.2)

mia_marlo_buzzed, mia_vos_cut (second setter), mia_vos_lionel, mia_vos_flipped, mia_inlet_terms, mia_inlet_no,
mia_boyd_deal, mia_boyd_fee, mia_sunday_no, mia_sunday_stall, mia_boyd_book, mia_boyd_paper, mia_boyd_hapwarn,
mia_card_asked, mia_lastask_no, mia_brito_truth, mia_halyard_credit, mia_halyard_kit_turn, mia_halyard_kit_go,
mia_halyard_dollar, mia_spare_bought, mia_lourdes_demo, mia_rafael_embrace, mia_rafael_out, mia_lionel_off,
mia_lionel_yanet, mia_kerr_favour, mia_kerr_rollup, mia_pinch_time, mia_mallory_lesson.

## Open points

1. `mia_inlet_terms` ("Then the trailer's mine again"): the Daytona rig run (C9) should leave out Boyd's crate when it holds.
2. people.json (C3/C4): Kerr needs `["stilt",9,20,{"leg":["R8"],"wd":[3]}]`; Vos an R8 night row at the tower; Lionel's
   08:00 tower row sits before the tower opens (10:00) in city.json.
3. `lionel_pinch` has two hire choices split by case 60; only one shows. Confirm the engine counts the visible three.
4. Kerr's R8 briefing sits on R8 wd3 Afternoon (the only free slot before Boyd's summons).
5. Invented beyond the bible (each listed in the person's section of the drafts' reports): the flash-forward's four
   panels; Marisa's "Call me in May"; Mallory's lesson; Boyd's mangoes "out of season, I know a man", stone crab claws,
   the heron on the third piling; Brito's storm calls; Rafael's late wife's orchids and his front-row seat since '85;
   Lourdes's 1998 race photo and the bait shop in the Keys; Lionel's two failing letters framed; Kerr's houseboat lines.
