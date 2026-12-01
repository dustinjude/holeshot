# C14b, the endings: notes

`src/tour/packs/tr/endings.json`. Branch `plate-one-end`.

## What the file holds

- `dock`: the End of the Dock frame, two panels before whoever waits: the walk past the faces on the shore, then the dock
  and its one lamp. Variants read the titles (`champ`, `crown`), Boyd's fall and the bag left on the bench; the second
  panel says the bench is empty when nobody has a claim (`romnx: 0`).
- `wait` (proposed key): one panel after the waiting person's own `dock` panels, looking back at the shore, then three
  choices: **Walk out to the end** (`walk`), **Turn back to the shore** (`turn`: the next-highest claim with a dock block,
  whose dock panels then play), **Keep your own company** (`alone`). The engine shows the person's name with the label. No
  ♥ gate on any of them, and no kiss or night in the dock (lesson 47).
- `alone` (proposed key): three beats, the first whose `when` holds plays. Rory went to Northwake (`rory_northwake`): one
  coffee. Rory split from you (`side: "boyd"`, Rory's trust 40 or less, the same gate as Rory's own split card): one coffee,
  the hauler keys. Otherwise Rory on the tailgate at sunrise with two coffees. Every version: the dock at night, a Monday
  sunrise lap on glass, a postcard from a town. All set `tr_alone`, which the Noche Buena frames read (two coffees or one).

## Open points (for the engine and the head writer)

1. **Shape.** `endings` accepts only `dock`, `noche` and `next` today; `wait` and `alone` are my proposal to the engine
   (asked Dec 1). The checker does not read unknown keys there, so they were validated by moving them into `noche` in a
   scratch copy: 0 errors.
2. **The bag run's outcome.** `hav_r_bag` records no made/lost/gone/pinched, and no condition reads a run's result, so
   Gone, Pinched and a Freight that worked cannot be told apart. Asked the engine for a `free` condition from epi.js, or
   code flags at the run's end.
3. **Side spelling (not mine).** Győr and Havasu set and read `side: "boyd"` etc. Miami's boyd, brito, rafael, vos and
   yoyi files read `side: "tr_side_boyd"` and the like, which never matches `S.side`. Reported to the head writer.
4. **Hap's ashes** read `seen: hap_lastride*`, as Hap's own epi cards do.
