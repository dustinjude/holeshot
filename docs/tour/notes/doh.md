# C6 Doha (`doh`), round 1: writer's notes

Branch `plate-one-doh`, from `794b506`. Files: `src/tour/packs/doh/{city,people,street}.json`, `lines/{faisal,hamad,sacha,joy,anil}.json`.

## Checker

- `node tools/pack-check.mjs src/tour/packs`: the only errors in doh are `PART host "camille_meet" does not exist` (anil.json, sacha.json ×2). The host is Camille's riders' meeting in `tr`, not on this branch.
- Against a scratch tree holding this branch's packs plus `tr` from `origin/plate-one-tr` (43919a2, which has `camille_meet` and `camille_pools`): 0 errors in doh. `camille_meet` has 3 choices; the two Doha parts on it (`sacha_recuse`/`sacha_tech`, `anil_tech`) have none, so the slot shows 3.
- Pictures (`--stats` on the scratch tree): about 193 of 230.

## Deviations and settlements

1. **Havasu cards.** The bible lets you choose Hamad's or Anil's card on Sunday night. Texts and choices can read the weekend result only with timing, and the checker has no OR, so:
   - Hamad's card on the drag route: `hamad_t_card`, a text on Saturday night (wd6 n) after `doh_drag_won`, at Hamad stage 2.
   - Hamad's card on the result route: a choice in each `doh_res` band beat, `need:{sto:{hamad:2}, ahead:"nico", noflag:"doh_card_hamad"}` (win and pod-ahead without `ahead`).
   - Anil's card: `anil_t_card` / `anil_t_card2`, Sunday-night texts, on `doh_anil_way` or Anil stage 2, each with `noflag:doh_card_hamad`, so only one card is taken.
   - "Bond 40+" is read as stage 2 (bond 35+), because `sto` is the only test of another person's bond.
   - The card ids are also set as flags (`flag: doh_card_*`) so `noflag` can gate them.
2. **The pod resolution is two beats:** `doh_res_podx` (ahead of Nico: the nose clip, given as the beat's `fx`) and `doh_res_pod` (behind: the clip stays in Faisal's pocket). Win gives the clip as beat `fx` too, so the choices stay free for the card.
3. **Teo's container number** in `doh_held` is spoken as digits ("Four-four-eight, two-one-three, seven"): letter prefixes would fail LANG and look like a real owner code.
4. **`doh_held` "Take Faisal's coffee and his yard"** uses `rental:true` for the borrowed club ski on the course ride.
5. **`doh_stamp`** is a `var` group (`doh_stamp_g`): the bible's two-obligation scene when the box is still held, and a catch-all at the yard when Teo already cleared it (so the `!turn` seam is always filled).
6. **`doh_dhow`** (k:"teo"): Take the bet is top 3 at the full stake cap ($10,000; the engine prices odds). Faisal's "Good." to a refusal is the choice's log line and a stage-3 greeting.
7. **Resolution contributions:** Hamad's lines are panels in each band; Sacha's "Clean ride." lands as a variant in the points band (`doh_sacha_recused`); Joy's lines are her own race reactions and her podium text.
8. **Sacha's con** (`doh_sacha_con`) is set in `sacha_drive` when `doh_sacha_map` holds without `doh_sacha_asked`. The reveal is Pattaya's (C7): Teo quotes your setup back.
9. **New flags** beyond the brief: `doh_sacha_euro` (Sacha follows you), `doh_joy_go` (Joy takes Singapore). Both are read inside doh.
10. **Hamad's dhow walk** is `doh_dhowwalk` (the checker reads the bible's beat list by that id). His reveal-3 beat is `hamad_offer` (wd3 e, dhows, trust 50), read by Faisal's `doh_tellhamad` (wd7 n).

## Words for a speaker's check

`lang.safe` holds: as-salamu alaykum, shukran, yalla, inshallah (bible 5.1's care notes), plus mabrook, gahwa, karak, souq, thobe, ghutra (bible 5.1's own text) and voilà, exactement (Sacha's voice, bible 5.1). None has had a native speaker's check yet. `allow` carries the real places the locals' lives name: Kerala, Kochi, Batangas, Manila, Singapore, Mumbai, Zanzibar, Mombasa, Marseille, Lyon, Toulon, Paris, and the language names Malayalam and Tagalog.

## Invented beyond the bible (all small)

- Faisal: his wife (off screen) wants to feed you; three dates (one is rude, two greedy); the trading runs to Zanzibar, Mombasa and Mumbai.
- Hamad: "My grandfather's knees have retired"; the factory ride "with a salary"; the yard drank eleven karak on a lost drag.
- Sacha: from Toulon; a small white car on the Corniche at night; the sketchbook hull is a twelve-metre wooden single-master; the recusal form "travels" every round; the con's clue is a folder moved off the passenger seat.
- Joy: hotel details (400 rooms, 90 staff, a coin-eating fountain); the Singapore letter is due Monday; Nico's visit logged at four past midnight.
- Anil: the failed tech part is an impeller; the shop is shown in photos on his phone.

## Waived on this branch (other writers' files)

- `camille_meet` (host of Friday's meeting and tech), Nour's `nour_hosp` (5e, left free), Camille's `camille_pools` (6e), Rory's `rory_heat` (6a): all `tr`.
- References to `teo`, `rory`, `quinn`, `nico`, `camille` as people and to `rory_doha_hosp` as a flag.

## After review (both files reviewed by a second agent and fixed)

- With `tr` from plate-one-tr in a scratch tree: 0 errors, 0 warnings in doh; 194 of 230 pictures.
- Sacha: the ending drive needs `doh_sacha_recused`; a plain friendly goodbye (`sacha_drive_plain`) is the catch-all. Heartbreak and the con set state ex (`rom 4`). The follow block's rows are limited to R5–R9 ("from Olbia"); if `trav` should place Sacha from R2, drop those `leg` rules (engine question). Heartbreak comes only from the lie (`doh_sacha_lied`): no Doha file plants a part from Boyd's man, which would sit too close to Doha's crime-free rule.
- Open for the head writer: `hamad_offer` and `joy_singapore` are gated at trust 50 (bible: Hamad's reveal is 70). If trust starts at 50, they are open at once; raising Hamad's to 70 makes Faisal's `doh_tellhamad` near unreachable in one week. New flag `doh_sacha_napkin` (inside sacha.json).

## Head writer's review doh-1 (applied)

- Cards now come only by text: Hamad's at wd7 Evening (both earned: one text from Hamad offering his pump or Anil's part; Hamad only: his pump), Anil's at wd7 Night unless a card was taken or offered (`doh_cards_asked`). Hamad's bond is read as `b:40`; Anil's inside Hamad's text as `sto:{anil:2}` (no other-person bond test), in Anil's own texts as `b:40`.
- `rental` dropped; `slots:2` dropped, and `doh_portoffice` (R1 wd4 Morning, fixed, on `doh_faisal_way`) takes Thursday morning.
- Reveal gates moved above the starting trust of 50: tier 1 → 54, tier 2 → 57, tier 3 (bible 70) → 60. `hamad_offer` t 60 on wd [3,4]; `doh_tellhamad` t 57.
- Every resolution band ends on a phone panel: Joy's pillow note, with Sacha's text as the variant once recused.
- The player's family is the grandmother; Faisal asks after her. Bombay added to `allow`.
