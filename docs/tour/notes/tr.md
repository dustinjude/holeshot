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
