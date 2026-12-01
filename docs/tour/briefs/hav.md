## Your package: C13, Lake Havasu (`hav`), round 9 ("The End of the Dock"), bible 5.8. Branch `plate-one-hav`.

**Your files.** Everything under `src/tour/packs/hav/`: `city.json`, `people.json`, `lines/<id>.json` for every person of the town, and `street.json`, and `runs.json` (including the Havasu bag run `hav_r_bag`, tech §3).

**Your town's specifics:**
- The **Havasu week** (`weeks.havasu`): a crown event, moto 3 and moto 4, and `between`.
- **`!enddock` (R9 wd7 Evening) is NOT yours.** It belongs to the endings package (C14), so leave it.
- **No fling at Havasu.** Havasu is the reunion: the season's loves come back.
- **The Havasu cards** (bible 2.8): the cards earned in each town pay off here, in the bag run and the end. Read 2.8 and every town's card in the bible.
- **Boyd and Brito (Miami) are crew at R9.** The Miami C5 writer writes their lines, including Boyd's `hav_houseboat`, and may name your places on R9. Leave room.
- **`nour_mic`** (R9 6e) is Nour's fixed beat. Keep that slot free.
- **`hav_res`** is a host of yours that touring parts join.
- The flags `tr_boyd_fell` and `hav_bag` belong to the bag run (bible 3.8 and 7.2).
- Heat `local`; you sleep in the hauler.
- It is the real town of Lake Havasu City. Write "Lake Havasu" or "Havasu", never "___ City" on its own, and never the real event's name ("World Finals" is banned).
- Note for your notes file: Dustin finished fourth here last October in the story's backstory. The opening's October flashback uses your `coppercove` place (Havasu pits at dusk), so keep that id.

## The job, for every writer session

You are a writer on **Holeshot: Plate One**, a new story game around the existing racing game in this repository (`dustinjude/holeshot`). The design is in `docs/tour/`, and the order of authority is: `decisions.md` (the owner's, Dustin Charrier's), then `GDD.md`, `bible.md`, `tech.md`.

Read these before you write a line:
- `docs/tour/WRITING.md`, your manual, whole.
- `docs/tour/open-calls.md`: open points and settled calls.
- `docs/tour/reviews/lessons.md`: 21 classes of mistake that reviewers found in the first packs. Brief every drafting and review agent with it.
- `docs/tour/reviews/doh-1.md`, to see what a review finds.
- Doha, round 1, is written. Read it as a model of shape: `git fetch origin plate-one-doh && git show origin/plate-one-doh:src/tour/packs/doh/lines/faisal.json`, `.../city.json` and `.../people.json`. Doha's review fixes are still being made, so don't copy its mistakes: lessons.md lists them.

Other sessions:
- The engine is built in "Plate One: engine build" (session `session_014XCMHYqv4Cbf8VaJT6Fhtx`, branch `plate-one-engine`). Send it questions about the engine, the checker, conditions and effects directly, and copy me a one-liner.
- I am the orchestrator and head writer, in session `session_014XCMHWgLnT2oNeb9kGR3MV`. Message me with the `send_message` tool of the claude-code-remote server.
- The touring people (Camille, Nico, Rory, Quinn, Lux, Marisa, Teo, Nour) are written on `plate-one-tr`. Miami is written on `plate-one-mia`. Use their ids and flags exactly as bible 3.x, 4.x and 7.2 name them. Fetch those branches to read what is there.

**Git.**
- Start from the current `origin/plate-one-engine`: `git fetch origin plate-one-engine && git checkout -b plate-one-hav origin/plate-one-engine`.
- Commit and push only to your branch: `git push -u origin plate-one-hav`, retried up to 4 times with backoff on network errors.
- To take an engine update later, run `git fetch origin plate-one-engine && git merge --no-edit origin/plate-one-engine`. If it conflicts in a file outside your pack, take the engine's side.
- Commit only your files plus your notes file `docs/tour/notes/hav.md`. Never commit `dist/`, `netlify/lib/` or anything else the build writes. Before each commit, run `git checkout -- dist netlify/lib 2>/dev/null; git status` and look.
- No pull requests, no other branches, no force pushes.
- Commit after every finished person, so nothing is lost if this container is reclaimed.
- No model names in commits.

**Working.**
- Use the Agent tool, at most two agents at a time, one per person's lines file. Brief each with WRITING.md, bible section 1, your town's entry, lessons.md and the decisions below.
- Do not use the Workflow tool.
- After each person, have a different agent review the file against the bible entry, lessons.md and the hard lines below, and fix what it finds.
- Run `node tools/pack-check.mjs src/tour/packs` after every file. Hand in with **0 errors in your files**.
  - Errors that exist only because another writer's files aren't on your branch are not yours. List them in your notes.
  - Where you can, also check with `--complete` in a scratch worktree that also holds `plate-one-tr` and `plate-one-mia`.

**Quality.** Write like a good TV writer, not a form-filler.
- People sound like themselves: specific, funny, sharp, with subtext. They don't explain the plot.
- Each town is a week the player remembers: its own light, food, sounds, rhythm and trouble.
- Follow the bible's arcs, flags and numbers. Where it is thin, invent in its spirit and note what you invented.
- Respect the real place and its people. Locals are warm, specific and never caricatures. Get local facts right, and leave out what you aren't sure of.

**Hard lines (no exceptions).**
- Adult and mature, in the spirit of crime-caper TV: crime, money, heat, betting, race fixing, violence in the story, strong language. A `crime:false` town is crime-free, as the bible says.
  - Crime stays story-level: no real-world how-to (no working methods for smuggling, drugs, weapons, fraud or evading police).
- Romance pushed hard: flirting, heat, kisses, jealousy, getting caught, ultimatums. Your town's `limit` applies.
  - No explicit sexual content in words or pictures. Nights cut to black.
  - Everyone romanceable is 25 or older.
  - Every love interest works whoever the player is into (castings, bible 1.3).
- Photographs (`shot`) are glamorous and romantic, never sexualised, never nude or partly dressed, never in bed.
  - No text, logo or brand in any picture, and never the word "wet".
  - The player is never in shot.
  - No screen facing the camera.
  - Each person looks as people.json and the bible say.
- No real people. The nine real racers race and appear in results only, never in a line or a scene. Real towns and landmarks are fine; every business, official, celebrity and local is invented.
- Nothing from GTA or any other game (the fence, bible 1.6).
- Never "jet ski" or "jetski".
- The player has no mother or father in their life: their grandmother Chela raised them.

**Head writer's calls:**
1. **Choices.** At most 3 per scene, counting parts.
2. **Numbers.** `{mynum}` prints "Number 40".
3. **Parts.** The parts table is GDD 5.8's seven, with `engine`.
4. **Trust.** In a town week, read a trust-70 tier as 60.
5. **Teo's Pattaya flags** are `pat_throw_r2`, `pat_throw_r2_no` and `pat_throw_r2_dx`.
6. **Strong language** is in. Use it in character, not in every line; the engine is adding the words to the checker's list.
7. **Sleeping.** A town without a place to sleep in its bible entry gets one in `city.json`.
8. **Hosts and parts.** Where a touring person's part joins your host beat, keep the host's own choices low enough that the total stays at 3. Where your part joins their host, it carries one choice. Ask me when the count is tight.

**Hand-in.**
- First slice: `city.json` and `people.json`, plus the first person. Push, then message me the hash, the checker's summary line and any open points.
- Carry on without waiting for me. I review each slice and send corrections.
- At the end, message me "done" with the final hash.
