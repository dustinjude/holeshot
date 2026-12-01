# C14b, the endings: notes

`src/tour/packs/tr/endings.json`. Branch `plate-one-end`. Each frame was reviewed by a separate agent against bible 6,
GDD 10, lessons 1–47 and the hard lines, and the findings were fixed.

## The End of the Dock

- `dock`: two frame panels before whoever waits. The walk past the faces on the shore (variants: both titles, Plate One,
  the Crown with `crown: "win"`, Boyd fell, the bag left on the bench), then the dock and its lamp (`romnx: 0`: the bench
  is empty, and that's allowed).
- `wait`: after the waiting person's own dock panels, a look back at the shore, then three choices: **Walk out to the
  end** (`walk`), **Turn back to someone on the shore** (`turn`, shown only with a second claim, `need: {romn: 2}`), **Keep
  your own company** (`alone`). No ♥ gate, no kiss or night (lesson 47).
- `alone`: three versions, first passing wins: Rory went to Northwake (one coffee); Rory split (`side: boyd`, Rory's trust
  40 or less, the gate on Rory's own split card); otherwise Rory on the tailgate at sunrise with two coffees. Each: the dock
  at night (a variant if someone had waited and you walked them back), a Monday sunrise lap, coffee, a postcard. Sets
  `tr_alone`. The coffee at Havasu is a lake shot of my own, because the `onecoffee` insert shows the bay.

## Noche Buena (`noche`), in play order

The engine plays entries in file order; a `var` group plays its first passing member by `pri`; everyone's `epi` cards come
after the opening group (recorded by the engine as K7's spec).

1. `tr_noche_open`: Pinched (`hav_bag_pinched`: visiting day, card panels) · Gone (`tr_gone`: a far beach, the ticket and
   the postcard, never a couple) · Witness through the task force (`side: kerr`: a video call to Chela's table) · Owned
   (`side: boyd`, Boyd not fallen: the stilt house, a place set) · the cousin's in Kendall (`mia_roof_flood`) · the new
   roof (`mia_roof_paid`) · Chela's as ever. Lines avoid repeating Chela's and Yanet's own cards (the empty chair is
   Yanet's).
2. Everyone's epilogue cards (the engine).
3. Hap's ashes at dawn: one entry per last-ride beat (`hap_lastride`, `_hand`, `_burn`; a `seen` list needs all of them),
   not if he was betrayed or you can't be on the boat. Chela on the stern of the old trawler, the Heron alongside.
4. `tr_noche_plate`: the plate on Bay 7's wall, worded for Pinched, Gone, Kerr, the champion, and who hung it.
5. `tr_noche_last`: Pinched · Gone · Freight (a rookie at Bay 7 who can't afford to ship) · Kerr · two coffees with
   someone (`romn: 1`) · two with Rory after Alone · one coffee.

## Next season's first text (`next`, first passing)

Boyd (Owned) · Marisa (`tr_northwake`, not dropped after `camille_defied`) · Lourdes (Halyard still sponsors) · Nadège
(`mia_vote_pass`) · a number you don't know (a Pinched version, then the catch-all).

## Settled with the engine (Dec 1)

- The `wait` and `alone` shape; no ♥ gates in the dock.
- `endings` may name people of any pack; flags set in `alone` count for reads in `noche`.
- `tr_side_default` sets the side to `boyd`, so `side: "boyd"` covers both.
- The bag run's outcome: Havasu adds `hav_bag_made`, `hav_bag_lost`, `hav_bag_gone`, `hav_bag_pinched` to `hav_r_bag`'s
  fx (the head writer passes it on).

## Open

1. `tr_gone`, a code flag for Gone (side none, the bag kept), asked of the engine: until it is in, `--complete` reports
   FLAGREAD on it, and on the `hav_bag_*` flags until Havasu writes them.
2. **Side spelling (not mine).** Miami's boyd, brito, rafael, vos and yoyi files read `side: "tr_side_boyd"` and the like;
   `S.side` holds `boyd`, `brito`, `kerr`, `teo` or `none`. Those conditions never match.
3. **Others' cards that crowd the frame (not mine):** Chela's visiting-day card reads `case: 40` and can play when you're
   not Pinched; Boyd's Owned card quotes a first text that `tr_next_boyd` now sends; Teo's card has a rookie who can't
   afford freight, which the bible gives to the last panel.
4. The money axis (rich, getting by, ruined: the ski sold, Bay 7 gone) has no condition; the plate on Bay 7's wall
   assumes Bay 7 is still yours.
5. Hap's ashes would be one picture instead of three if Hap's three last-ride beats set one flag.
