# Phase B design: the two critiques

Two critics read the draft design (read-only) and listed problems with evidence. The final design folds in the ones it accepts and lists the ones it rejects.

## Critic: fit (code, data, canon, spec)

1. **Read paths write to the save.** The design's `dGate` and the API's branch read go through `WHEN.grudge`, which calls `rvOf`. `rvOf` creates `S.rv[k]` (folk.js:78). `whenOk` calls `pp(k)`, and `rowRule` runs `when` inside `where` and `present` (people.js:44-45). So just looking up a district, or calling `worldState`, changes the save and can move pinned snapshots in kernel.mjs and api.mjs.
   - Fix: read with side-effect-free lookups (`S.rv[k]||{}`, `S.pp[k]||{}`). Keep `whenOk` out of every API or gate check.

2. **New text bypasses the checker.**
   - `classify` (pack-check.mjs ~1938-1949) sets a parent's `fx.press` to 'skip'.
   - District `why`/`whyNight`/`whyShut` and crowd `m`/`a`/`e` are classed 'walk', and `crowd.n` is classed as a name.
   - The blood press lines in tour.json are never visited.
   - So deny-listed words ("jet ski", "Vice", brands) pass in all of them, and KEYS (pack-check.mjs:86) has no `districts` key on city.
   - Fix: put the press lines in tr/press.json pools (PRESS_POOLS, pack-check.mjs:1018). Add `districts` to KEYS and extend `classify` in the same step.

3. **A "disabled" choice is actually hidden.** `choiceOf` drops a choice whose `need` fails (folk.js:326). The design describes the gate choices as shown with a reason, and branch.mjs asserts a disabled button.
   - Fix: add a locked display to `choiceOf` (this touches Phase A code, so say so), or have the test assert that the choice is absent.

4. **One cooldown for all encounters.** A single COLL entry "enc" means the 3-day `c.col[id]` gate and the once-a-day `colDn` in `rollCollision` (conseq.js) apply to every encounter together. They also block Phase A's five collisions on the same day.
   - Fix: keep a cooldown per encounter id and a separate day counter, not `colDn`.

5. **`forkBook` can book twice.** `weekendBook` returns early when the weekend is already booked (race.js:141), but the design calls `forkBook` after it every time. Reopening the results screen books the grudge, faction and flags again.
   - Fix: guard on `S.cq.fk[round]`, or call `forkBook` inside `weekendBook`'s booking branch.

6. **Two Phase A handoffs are missing.** The Phase A design (phaseA-design.md, lines 226-229) gave Phase B two jobs: remove the leak dice, and write `betray` on the side choices that need it.
   - This design defers the dice, so irreversible Gate 3 still opens on `leakRolls` (love.js:221, a daily roll) and on `outcome()`'s 50% roll. Bots and tests cannot pin it.
   - `betray` on the R6 side choices is left out.
   - Fix: replace `leakRolls` with a fixed exposure count in Step 1, and list the choices that get `fx betray`.

7. **The old-save fix runs before the save exists.** `loadSave` merges into `fresh()` before `S` is assigned (tour.js), and `rumorLog` returns null without `S` (gossip.js). So LOADFIX's "log the rumor" does nothing, and it also contradicts the design's own "no rumors".
   - Fix: run the inference in boot after `S=loadSave()||fresh()`, once, behind a flag. Choose one: a rumor or none.

8. **Canon break.** Culprit rule #4 makes Ronny the leaker, which inverts `mia_flash_ronny` (bible 4.7).
   - Fix: take Ronny out of the culprit pool.

9. **Encounters nobody can reach.**
   - `enc_velvet_stare` and `enc_stage_fight` name people with no Miami row at that place and hour. Quinn has no Miami rows at all; Nico has rows only on L0/L4/R8; Ronny only at bay7 Tue/Thu 18-21.
   - `enc_ocean_floor` sits behind the ocean door's grudge check.
   - `enc_pent_list` is placed outside its district.
   - `enc_g2_sprint_nico` needs `meet`, which may not have happened.
   - Fix: add a reachability check for `enc_` ids in the style of `needsClash` (pack-check.mjs:285), and move each encounter to a slot where its people's schedules resolve.

10. **Gate 2's evidence doesn't point anywhere.** The rumor line names nobody; `rumPick` excludes the actor and target. Quinn can only be met on race day.
    - Fix: name the subject explicitly through `HOOK.rumorSay`, and give Quinn a Miami row on home legs.

11. **Ids and the picture budget.** `g2_found_*` and `g2_line_*` lack the `enc_` prefix the design's own ENC check requires. If they are not encounters, they cost pictures. The budget is mia 1246/1260 and tr 798/810, so 14 and 12 are left.
    - Fix: rename them `enc_`, reuse existing inserts (all 70 named inserts exist in tr/inserts.json), and give a picture count against each budget.

12. **Gate 4's mapping is wrong.** `throwVerdict` never returns `dx` for a `vs` band (money.js:163), so "outside → fix" cannot fire, including for `tr_throw_r5_dx`. On the clean lane, `boyd_sunday` (`vs:"camille"`) can still fix.
    - Fix: map from what `bandJudge` (money.js:174) actually produces, and add a `need` on `boyd_sunday` for the clean lane.

13. **The `nico_leverage` claim does nothing new.** Only the heart choices and Nico's lockout read it, and `nico_rip` already sets it.
    - Fix: drop the claim or name a new reader.

14. **The gate flags fail the checker.** `tr_g*` flags are not in CODEFLAGS (pack-check.mjs:32), so any data `when` that reads them fails FLAGREAD. They also share the `tr_` data-flag namespace (`tr_boyd_cross`).
    - Fix: use a code-only prefix and add the flags to CODEFLAGS.

15. **The endings contradict each other.**
    - The arrival warrant is served by `pq("pinch")` (law.js:61, EV.pinch at law.js:196) and `ruinJudge` runs at k6leg slot 5. Both run before epi at 5.6, so a clean-path player can be served the warrant and then read "Indicted" beside a clean verdict.
    - "Foreclosed" is wrong for a rented shop.
    - `api.branch()` does not exist; `activeGate` reads `S.cq.gate`.
    - The endings keys are fixed to dock/noche/next/wait/alone (pack-check.mjs:86, tr/endings.json). k7.mjs pins the epilogue order (~373) and the end-card labels.
    - Fix: gate the warrant on the lane, rename "Foreclosed", define `branch` in api.js, and list the KEYS and k7.mjs edits in the plan.

16. **Geography.** `stpier` (St. Pete) and `fireboat` (Haulover) are placed in the basin district.
    - Fix: give them their own districts or leave them out.

17. **The acceptance test is too narrow.** It checks only L0 wd2 (no Vale or Camille romance, no throw, no fight), but Act I runs to R3.
    - Fix: run lane bots through R1-R3.

18. **Gate 3 cannot happen as written.** Its `ult` needs people absent from the pits, but the rivals (`rivalIds`: camille, nico) race every round and Rory always travels.
    - Fix: base Gate 3 on something other than their absence.

19. **Sizing.**
    - Step 1 carries districts, gates, fork booking, LOADFIX and the checker changes. That is too much for one builder.
    - Fix: split the checker work and LOADFIX into a step of their own.
    - Memory (feedback_lean_usage.md) says one builder at a time unless Dustin asks. The plan assumes four, so state that assumption.

20. **Minor.**
    - The vos-lane respray is blocked at night.
    - The vos lane always makes Nico the culprit; the boyd lane mostly gets none.
    - `open_dawn`'s grudge is +8 or +10, not what the design states.
    - `rory_sabotage_dx` does not name the paint the design relies on.

All file and line references come from reading the code, the data and the test pins. `pack-check --stats` ran clean (0 errors, 49 warnings). I did not run the new test suites, because the design's code does not exist yet. The one-builder note is from memory, not the code.
## Critic: harm (soft-locks, old saves, fairness, pictures, hard lines)

**Critique of the Phase B design (Plate One): problems found, with evidence and fixes**

**Soft-locks and content that can never play**

1. **Gate 2's evidence is gone before the decision.**
   - A rumor dies after 21 days (gossip.js:23, :124, :207). R4 wd6 is 24 Apr 2027 and L7 wd1 is 17 May (tour.json legs), 23 days apart, so the sabotage fact is dead when the player decides.
   - `rumPick` skips dead facts (gossip.js:239), so Mateo at Bay 7 on L7 can never tell you. Once the list passes 40 entries the dead fact is deleted (gossip.js:125) and `fid` points at nothing.
   - The fact also leaks on its own two slots after it is logged unless the witness likes you (gossip.js:198–200). A hostile witness hands you evidence for free; a friendly one means you can never get it.
   - Quinn, the witness in the Nico case, never comes to Miami (tr/people.json:564).
   - Fix: set `S.gates.g2.ev=1` the moment evidence arrives (a greeting, a leak, a clue) and read only that at L7. Make Mateo the witness in the Nico case too, or have Quinn tell you in a phone panel.

2. **The `water` route can be chosen and never pay off.**
   - `enc_g2_sprint_*` and `enc_g2_stilt` are walk scenes at the sandbar at Night. That door is shut to vos and indie players without Boyd debt or an invite, and `dYield` ignores walk scenes.
   - Rule 1's Boyd culprit (crossed the R2 book) usually has no debt: the double-cross only sets a flag (money.js:185).
   - Walk scenes also lose the day to Phase A's collisions, which run first (conseq.js:537–541).
   - Fix: play the ride inside the decision's choice (`then` plus `win`/`lose`, as `open_dawn` does).

3. **The Gate 2 decision can be slept or passed through.**
   - `pass()` and `sleepNow()` stop only at fixed items (clock.js:158, :160). Only Skip consults `skipStop`.
   - The scene is marked seen when it opens and plays once, so a reload mid-scene loses it.
   - Either way, `swallow` is written for a decision the player never saw.
   - Fix: open the window to every L7 evening and night at bay7, queue it again while the gate is undecided, mark it seen only on a choice, and make sleep and `pass` stop for a due gate scene.

4. **Some district encounters can never fire.**
   - Nico has no schedule row at the window, the marina or the Lowlight (tr/people.json:223), and Camille has none in velvet. `enc_velvet_stare` and `enc_stage_fight` are dead.
   - `enc_sandbar_console` needs Boyd at the dock, but his only Miami row is the stilt house, 0–24.
   - Fix: add `meet:true`, or move them to where these people actually are.

5. **The ocean door shuts on almost every good racer.**
   - Nico starts at grudge 40 (rivals.js:10). He gains +2 for every moto you finish ahead, +8 for contact, +6 when you beat him to the win, +8 or +10 for the dawn duel, and the design adds +8 for every weekend you beat him. That reaches 60 by about L2.
   - Altamar Marine is then shut for most of the season, and `enc_ocean_floor`, which needs a win over Nico, sits behind the door that winning closed.
   - The same "grudge 60 or more" clause makes rule 2 name Nico as culprit nearly always, so rules 3 and 4 rarely fire.
   - Fix: let `dYield` count any encounter due at the destination. Key the door to exposing Nico at Gate 2, or to grudge 80. Drop the grudge clause from the culprit rule.

6. **Two betrayal scenes are hard or impossible to reach.**
   - `enc_betray_vos` is at the tower, which is invite-only for the boyd lane: a second gate nobody is told about.
   - `enc_betray_indie_b` is at Bay 7 over R5–R8, but only R8 is in Miami.
   - Fix: place them at the road's shop or pits.

**Gate 4**

7. **Refusals are set in more places than the design patches.**
   - `olb_refused` is also set by `aurelio_stern` (olb/lines/aurelio.json:677), both Aurelio texts (:766 and :828) and `marlo_log_love` (mia/lines/marlo.json:1493).
   - `mia_sunday_no` is also set by `boyd_sunday_fee` (mia/lines/boyd.json:1194).
   - Fix: record `clean` in the engine from those flags from R5 on, instead of editing each choice.

8. **A `clean` record can hide a fix.** After `clean`, `boyd_sunday`'s "Consider it done" still opens a band (boyd.json:1021). It is judged, but Gate 4 stays `clean`. Fix: give it the same `need`, or let a fix replace `clean`.

9. **Old-save inference contradicts live play.**
   - `tr_throw_r5` is also set by "Take it, and ride to win anyway", which live play records as a cross.
   - Fix: check `tr_boyd_cross` and `tr_throw_r5_dx` first, and infer inside the window as well, not only after R8.

10. **`outside` is recorded as a fix.** It then plays `enc_g4_telemetry` about a throw that never landed. Fix: give `outside` its own record.

11. **The cross debt can turn a title season into "Foreclosed".**
    - Boyd's debt earns 10% a leg (money.js:219) and counts as money owed (money.js:261). If you are in the red at the epilogue, the ski is sold (money.js:228–233), and `endingOf` checks ruin before anything else.
    - A choice the R5 offer itself suggests can therefore end a title season as "Foreclosed".
    - Fix: keep the cross debt out of interest and the ruin check, and show the number on a card before the moto.

**Endings**

12. **`endingOf` contradicts the design's own table.**
    - A vos or indie player who threw a moto gets "Crown of Biscayne (clean legend)".
    - A boyd player who testified (Witness) and either threw a moto or holds `mia_boyd_book` gets Phantom.
    - A player who ran with the bag but is ruined gets "Foreclosed" under the "Gone" frame.
    - Fix the order: pinched, gone, witness, then Phantom (any thrown moto, side boyd or teo, `mia_boyd_book`), then ruin, then Crown.
    - Side "default" (law.js:53) makes a clean vos or indie player who skipped the R6 pick a kingpin. Resolve it by lane, or warn the player with a card at R7.

**Gate 3**

13. **The confrontation punishes without warning, and two parts are ambiguous.**
    - "Lie" now always fails, with the worst outcome and a heart lock for the rest of the season, under the same label that elsewhere has odds (love.js:260–264). Show the evidence on the first panel and relabel the choice.
    - The record's `k`/`o` fields are named the other way round from `confront(i,o)`, where `o` is the person confronting you. Name them `holder` and `with`, so the heart lock lands on the right person.
    - Nulling `HOOK.where` (`g3w`) for racers breaks the checks that read `inTown` (conseq.js:407). Limit it to people who don't race, and to the pits.

**Old saves and determinism**

14. **The old-save fix-up writes to the wrong save.**
    - `branchInfer` runs inside `loadSave` before `S` is assigned (tour.js:282), yet the Gate 2 case logs a rumor, which writes to the global `S`.
    - Fix: infer Gate 2 at the first branch slot hook instead, and open it only if a discovery beat was seen. Otherwise the player decides about a cut they never saw.

15. **Race forks can double-book and are not fully deterministic.**
    - `weekendBook` returns early once a weekend is booked (race.js:142), but the wrapper still runs `forkBook`, repeating the $800 bill, worry, grudge and the count. Make it run once per leg.
    - `x.crash` is set by any crash, even in a weekend you won (race.js:126). Use `band==="dnf"` only.
    - Fork headlines go through `pick`, which is `Math.random` (tour.js:30). Pick by index instead.

**Other**

16. **Gate 2 side effects on Nico and Ronny.**
    - The leverage route sets `nico_leverage`, which takes away every ♥ choice with Nico for good. The design says his beats "vanish"; they stay, only the ♥ choices go. Say so in the choice.
    - After exposing Ronny, `ronny_holder` and `ronny_sold` still play at R8, and the holder stays set to Ronny. Add `noflag:"tr_g2_ronny_out"` to both and clear the holder.

17. **Pictures: the design's +2 can be 0.** A row putting Nadège at the Basin 8–11 reuses her existing Basin day kit (the kit's key is person, place, light and mood: tools/packs.mjs:515). Kiko and Ronny already make Bay 7 differ between the two runs.

18. **Ronny is 22.** Keep his sprint off the raft-up's party framing: put it at the dock, in the evening.

19. **Gate 1 is not signposted.** The three offer labels, pinned by k7, say nothing about the doors and Bay 7 regulars the choice changes. Add a card after the choice, costing no pictures, saying what the lane opens and closes.