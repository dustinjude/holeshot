## Your package: C14b, the endings. File `src/tour/packs/tr/endings.json`. Branch `plate-one-end`.

**What it is** (tech.md §2, line "tr/endings.json"; GDD 10; bible 6):
- **The End of the Dock frame** (`enddock`, R9 wd7 Evening).
  - The person waiting at the end of the dock is whoever with a claim on you has the highest bond + trust + spark after promises kept and broken.
  - The others are along the shore, and you see their faces.
  - The choice: walk to them, or turn back to someone else, your last chance to change your answer.
  - **Alone** is a real ending, written warm.
- **The Noche Buena frames** (the epilogue, Fri 24 Dec 2027, leg `EPI`, Miami).
- **Next season's first texts.**

The compiler builds `packs/epi.json` from your file and from every person's own `dock`, `epi` and `follow` blocks. Those blocks are written by each person's writer; you write the frames that hold them. Read bible 6.1 (the four axes), 6.2 and 6.3 closely.

**How the finale reaches you:**
1. **hav_res** (Havasu's fixed var group filling `!enddock`; parts camille_gesture, nico_duel) cues **hav_shore**.
2. **hav_shore** (Havasu, in dutch.json; parts yoyi_credit, hap_call, quinn_finale) cues **enddock**.
3. **enddock** is yours. Only that chain may cue it, and nothing plays after it on R9 (tech, ENDDOCK).

Read WRITING.md §"Cue chains".

**The axes and their inputs, as built so far.** Read the other branches for the real flag ids; my notes from the reviews:
- **Freedom.**
  - The Havasu bag run `hav_r_bag` and its outcomes, `tr_boyd_fell`, the side chosen at Győr (`side`, `tr_side_*`).
  - `hav_bag_left`: refused the bag, which reads as "free and clean, in debt" ($20,000 to Boyd).
  - The case and heat by the end.
- **Love.** Who has a claim (states, spark), promises kept or broken (`hv_<id>`), followers (`trav`).
  - Lux's overnight is `lux_night` at R8 wd7 Night.
  - Each waiting person's dock look is in bible 6.2's table. Their `dock` panel is written in their own file.
- **Racing.** Plate One won or not, the standings, the Desert Crown.
- **Home.** Miami's vote (Basin or St. Pete, the `mia_vote` and `mia_res` groups), the roof (`mia_roof_paid` / `mia_roof_flood`), Chela, Hap (open call 13: Hap's death between Havasu and Christmas is in by default, with the ashes at dawn).
- **Cards held:**
  - doh_card_hamad / doh_card_anil;
  - pat_card_tan / pat_card_envelope;
  - cay's card;
  - olb_card_marta / olb_card_log;
  - gyr_card_alex;
  - tob_card_marga;
  - mia_card_ledger (worth two) and mia_card_shoebox;
  - Havasu's run-only hav_card_walk, hav_card_lights and hav_card_hose.
- Wake Line's finale episode is on EPI too (`tr/wakeline.json`, the engine's file). Don't duplicate it; read it.

**Other sessions:**
- The engine: "Plate One: engine build", session `session_014XCMHYqv4Cbf8VaJT6Fhtx`, branch `plate-one-engine`. Ask it engine and checker questions directly, and copy me.
- Me: the orchestrator and head writer, in session `session_014XCMHWgLnT2oNeb9kGR3MV`. Message me with the claude-code-remote `send_message` tool.
- The writer branches, every one readable:
  - `plate-one-tr` (done);
  - `plate-one-mia` (Miami, nearly done: hearts Yoyi/Reese/Vale and C5's Lionel/Kerr still in progress);
  - `plate-one-doh`, `-hav`, `-tob` (done);
  - `plate-one-pat`, `-cay`, `-dab`, `-olb`, `-gyr` (in progress).

  Fetch them all near the start and again before you hand in, and use their actual ids.

**Git.**
- Start from the touring pack: `git fetch origin plate-one-tr plate-one-engine && git checkout -b plate-one-end origin/plate-one-tr && git merge --no-edit origin/plate-one-engine`.
- Commit **only** `src/tour/packs/tr/endings.json` and your notes `docs/tour/notes/end.md`. Push only to `plate-one-end`, retried up to 4 times with backoff.
- Never commit dist/ or netlify/lib/. No PRs, no other branches, no force pushes. Commit often. No model names in commits.

**Working.**
- Read docs/tour/WRITING.md whole, docs/tour/reviews/lessons.md (43 known mistake classes) and docs/tour/open-calls.md.
- Draft with the Agent tool, at most two agents at a time; do not use the Workflow tool.
- Have a different agent review each frame against bible 6, GDD 10, lessons.md and the hard lines, then fix what it finds.
- Run `node tools/pack-check.mjs src/tour/packs`.
- Also run `--complete` over a scratch tree holding every writer branch, and fix every error that is yours.

**Quality.**
- This is the end of a season someone played for hours. Every ending must land: earned, specific to what they did, warm or bitter as they made it, never generic.
- No ending may contradict the water (the races as run) or a choice the player made.
- Alone is a good ending, not a punishment.
- Satire aims up. The crime endings pay off with consequences, never with a lecture.

**Hard lines (no exceptions):**
- Romance and heat as high as the season's, but **no explicit sexual content**. Nights cut to black.
- Everyone romanceable is 25 or older.
- Every love interest works whoever the player is into.
- Photographs (`shot`) are glamorous, never sexualised, never nude, never in bed.
- No text or logos in pictures, and never "wet".
- The player is never in shot. No hand of the player's, no second diner, never the player's own ski.
- No real people. The nine real racers appear only in results, never in a line or scene.
- Nothing from GTA or any other game. Never "jet ski".
- The player has no mother or father in their life; their grandmother Chela raised them.
- `{mynum}` prints "Number 40".
- A scene shows at most 3 choices.

**Hand-in.**
- First slice: the dock frame (enddock) with "Alone". Push it and message me the hash with the panel text pasted in, so I can show Dustin.
- Then the Noche Buena frames and next season's texts.
- At the end, message me "done" with the final hash and open points.
