# Pack `tr` (C1 rivals, C2 travellers): writer's notes

Branch `plate-one-tr`, from `794b506`.

## Decisions and inventions

- **Nour's `refs`** are `nour-face.jpg` and `nour-34.jpg` only (both already cropped above the collarbone, 768x520). `nour-body.jpg`
  is left out: it shows a cropped top and short shorts, and the build it would give is already in the Look text. Bible 3.8 and
  WRITING.md 4.3 list all three; the head writer's brief says the body render goes in "only where bible 3.8 says". Add it back
  if the head writer reads 3.8 as requiring it.
- **`nico_t1`** is a part with one choice (a part may have only one), so bible 3.2 #2's two choices (A: call him out; B: "See you
  in turn one tomorrow") are merged into one: "Into the cameras: Turn one, tomorrow. Hold yours." (grudge +6, respect +3, spark +4,
  followers +1,000, `nico_war`). Var A/B changes Nico's words only (`v` on `contact`). Host and part offer 3 choices.
- **`nico_dawn`** is written as one choice that starts the duel (`ride:{mode:"duel", rival:"nico", site:"lagoon", laps:1, bet:200}`)
  with `win`/`lose` branches carrying the GDD 2.2 effects and a panel each. The engine must resolve `win`/`lose` from the duel's
  report (`{win}`), not from `odds`. Engine to confirm.
- **`camille_meet`**: Camille's comeback to "Fourth in the world. And you?" is a `then` panel ("First. In the sea. The sea is
  bigger."), invented.
- **`camille_pools`**: Nour is in the first panel's `who` and shot with no line (bible: "a face chip only"). A `v` on `mahead`
  changes Camille's line if you beat Camille in moto 1 (invented).

## Errors that are not mine

(none yet beyond the files still being written)

## Since the first slice (Dustin approved the first scenes, 1 Dec)

- `nico_dawn` and `rory_sheet` belong to the opening (`mia/lines/open.json`, C5/C14). The checker's MIN still demands both in
  tr files; D1 to drop them from the tr minimums.
- `camille_table` is a part of Chela's `chela_rival` (R8 wd3 Evening), with `leg:"R8"` so its `mia:casa` panels pass SCOPE
  while the host is unwritten. One choice, shown at Camille's trust 40+ ("Pass Camille the rice", bond +8, sets
  `mia_chela_camille`); below 40 Camille's line changes and the part adds no choice.
- `nico_t1` is a var pair of parts (`nico_t1_hit` on `contact:nico`, `nico_t1` catch-all) because a part may hold one choice.
  `camille_pools` therefore warns PARTWARN 5, counted statically; on screen it is at most 3. D1 to count one member per part
  var group and the largest need-exclusive set of a host.
- Parts that lost bible choices (one choice per part): `nico_envelope` (keep it as leverage), `nico_cut` (go after Nico),
  `nico_proud` (the second beer), `nico_sound` (ride back, spark 30, not ♥), `camille_home` (bold, not ♥: NOHEART refuses a
  part whose only choice is ♥), `camille_camp` (split into two parts by result), `camille_medtent` (the other choices arrive as
  R7 texts). Head writer may prefer the hosts carry them.
- Missing conditions, written around: "a love secret leaked" (jealousy 65 used), "Nico ahead of Camille", "another person's
  trust" (Rafael's stage used), "Rafael not in town" (the R8 overnight needs Rafael to walk out and fly to Havasu).
- Engine rules needed: Camille's Toba form (+0.01 helped, -0.02 kept but never helped); Nico's aggression +0.2 at R5 if he takes
  Venturi's money; a part's own `fx` applied; need-hidden choices hidden, not disabled; `noflag`/`unflag` taking lists.
- Flags of my own: `camille_obeyed`, `camille_defied` (team-orders card; read by the dock), `nico_war` (read in greetings).

## Hand-in (all eight written and independently reviewed)

- Checker on this branch: the only errors in tr files are PART "host does not exist" (hosts in packs not on this branch) and
  MIN for `nico_dawn` and `rory_sheet` (owned by `mia/lines/open.json`, which needs `k:"nico"` / `k:"rory"` on those beats).
- `--complete` over a scratch tree of every writer's branch: tr's own remaining errors are `olb_corso` and `chela_rival` not
  being fixed or cued (their writers'), and the two MIN above. Pictures: tr 693 of 760 (429 lazy).
- Lux's overnight is `lux_night`, R8 wd7 Night at the tower, a conversation of C5's hub `mia_lastnight` (head writer's call);
  `rory_partner` and `nico_dealer` are conversations of the same hub; Rory's late Northwake yes is the R9 text `rory_t_late`.
- Nour's race-seam text is `seam` (grid, scrum, press, luck). Press allows 3 questions, so the personal question is one entry
  whose answers vary by state; the bible's var 1 ("We'll leave it there") is folded into the plain answer. A public kiss for
  luck at R9 also sets `nour_benched`, which the engine clears after the round.
- Choices cut to keep shared scenes at 3: Nico's confront at `pat_show`, one of Nico's two at `gyr_res`, Camille's "Join them"
  at `olb_corso` (the host has the same plain choice), "Walk Nico to the car" at `nico_dealer`.
- Checked words in `tr/lang.json`: French (Camille), Spanish (Nico, Lux, Teo's one corazón); allow: names and places.
