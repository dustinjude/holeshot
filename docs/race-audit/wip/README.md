# Racing part 2: work saved on Dec 2 2026 when the weekly usage limit stopped the builders

These patches are safety copies of work that lived only on local branches in a cloud container. They leave out `dist/`,
which is rebuilt with `node build.mjs`.

- `lane-a-P17-P18.patch`: P17 and P18, built and independently checked (race-lane-a, c210fea to a7286c1). Applies on c210fea,
  which is part of city-v3-a99k5y since the part 1 merge.
- `lane-b-P13-P15.patch`: P13 and P15, built and independently checked (race-lane-b, 3a2deb8 to 5253e37).
- `lane-b-P10-draft.patch`: P10 (engine and water sound), an unfinished draft on top of 5253e37. Not checked.
- `lane-d-P12-draft.patch`: P12 (Auto difficulty by seconds, tools/auto.mjs), an unfinished draft on top of city-v3-a99k5y
  at 72252b7. Not checked.

Delete this folder once part 2 is merged.
