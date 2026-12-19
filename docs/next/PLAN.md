# The rehaul: plan for the next Holeshot (5 Dec 2026)

Dustin asked for one game built from two: Plate One (this repo, live at `/t/`) and the open-world version another assistant
built for him (`reference/gemini-v2/`). "Yours is better to play, but theirs is more interactive and better graphics and more
immersive." This is the plan. `DESIGN.md` beside it is the one-page idea; this page is how it gets built, in what order, what
it will cost, and what was checked first. Nothing in it is built yet.

## 1. What was checked before writing this

Three analyses were run on 5 Dec 2026. What they found decides most of the plan.

**Our racing logic moves to a new app as it is.** `src/game/core.js` has no screen code. An unchanged copy, with a list of
exports added by a 13-line script (`tools/next/mkcore.mjs`), ran inside a current Vite, TypeScript and three.js app and gave
finishing times identical to `tools/sim.mjs` to the thousandth of a second. A whole three-minute race with ten skis computes
in half a second on a desktop. Only the drag strip's fallback uses `Math.random`, so a race replays exactly from its inputs.

**The story engine can be driven from outside, with a small new seam.** `src/tour/` already has the functions a world needs:
who is at a place now (`HOOK.present`), what can be done with a person (`talkMenu`, `chatsFor`), what is waiting at a place
(`placeActs`), play it (`talkTo`, `playBeat`), move (`go`). Four things are missing: a public interface (today these are only
exposed to tests), a "scene closed" signal, a way to pick a choice without clicking its button, and a way to hide its Here and
Map tabs while keeping its cutscene sheet. Rewriting the engine as modules would take two weeks or more and is not needed.

**What lives only in `shell.js` has to be ported, and can be.** The start (band, jump, rival reactions), flow and missed-buoy
events, lap timing, scoring, Auto difficulty and the sound are all tangled with the old page but separable. The race camera's
rules and the hull's pitch and roll are in `r3.js` and are re-implemented on the new renderer from the same numbers.

**Gemini's version has good ideas and code that should not be carried over whole.**
- Its ski physics and its drawing are one piece of code, so there is no clean place to plug our simulation in. Its world,
  sky, water, characters and screen are separate enough to borrow from.
- The ski rolling onto its side is a real bug: steering while "airborne" adds roll with no limit, and ordinary waves count
  as airborne. Ramps also sit inside race lanes, the drag strip runs through a bridge pylon, and painting your ski repaints
  rivals.
- It would be slow on a phone as built: about twelve point lights on every surface, hundreds of separate meshes (a palm is
  19), nothing ever freed, and about 70 page lookups every frame for the screen.
- Its "live world" costs **$0.10 a second, about $11.60 a session** by its own code, on Dustin's Google key. Live talk calls a
  Google model on every typed line with no daily cap.
- It says "jet ski" to the player in three places, and names things "Vice" (a bar, a ski, an outfit, a paint), which is too
  close to a certain game's city. It uses real place names (Brickell, Key Biscayne, Stiltsville, Star Island).
- It invented two people our story does not have, Sienna (a freestyle rider) and Mateo (a hull fabricator), and its twelve
  missions and six scenes are a different, much shorter story than the written season.
- It loads models this repo has never been given: Nico, Sienna, Mateo, Quinn, Boyd, Hap, Marlo, Ari, Marisa and Teo, three
  more outfits (`hero-m2`, `hero-f1`, `hero-f2`) and two skis (`ski-apex`, `ski-viper`).

**Blender runs here.** It installs from PyPI as `bpy` (428 MB), builds a scene from a script, renders a 1280x720 still with
Cycles in 16 seconds on this machine's processor, and exports a `.glb` that loads in three.js. So "build the scene, show stills,
then put it in the game" is possible. What it does not prove is that scenes built by script will look good: that needs
Dustin's art direction and, most likely, props and buildings he makes the way he makes his characters.

**The main character fits a phone at 12,000 triangles.** Plain simplifying stalls at 27,000; a small script that protects the
seams of the head and hands (`tools/next/lod.mjs`) gets to 25,000 (clean) and 12,000 (face and hands clean, slight smearing
on one shin). 6,000 falls apart. The skeleton and both animations survive at every level. Files are about 1 MB each.

**The models already in the game load in current three.js** straight from their folders. Colours need handling: the old game
reads textures as linear, the new one should use sRGB properly and retune its lights.

**One correction to `DESIGN.md`.** The written opening is not "Chela first". It is: a night chase on the lagoon, the entry
form, a flashback, dawn at the Basin and a one-lap duel with Nico, then Bay 7 with Rory and Yanet, the three backers' offers,
Chela's house, and a text that night. The slice below follows the written order.

## 2. The shape of the game

**Home is a bay you can cross.** The written Miami has fifteen places spread over a city, which cannot all be one walkable
street. So the world is the water with landings on it:
- **The home waterfront**, walkable, where most days start: the Basin (the pits and the race venue), Bay 7 (the shop, where
  your ski lives) and Café Sereno's window, built as one stretch of dock.
- **Landings you ride to**: the marina in Coconut Grove, the Cutline dock at Haulover, the stilt house, Stiltsville, the
  river yard, the fireboat station, the rock pit. Each is a small walkable set at the water's edge.
- **Places inland**: Chela's house, The Thirty-Ninth, the Lowlight, Altamar Marine. At first these are entered from a marker
  and told in photographs, as they are in Plate One. The ones that earn it become sets later.

**Time moves when you do something, as it does in Plate One.** Talking, a job, a date, a race or resting spends a slot of the
day (morning, afternoon, evening, night). Walking and riding around are free. The light on the bay follows the slot. This
keeps every written scene on the day and hour it was written for.

**People stand where the story says they are.** A marker floats over whoever the story wants next; the phone lists the rest.
Walk up, and:
- **everyday talk** (greetings, chats) plays in the world: the person in 3D, their written line, your written replies. No
  photograph is needed, which also saves picture credit;
- **story scenes and dates** cut to the written photographs, through the player's eyes, as planned;
- someone with no 3D model yet is a photograph for both.

**Racing is Plate One's racing with a new picture.** You see your racer on the ski from behind. The simulation, the rivals,
the start, flow, missed buoys, contact, Auto difficulty and the sound are ours. From Gemini's version come the arch over each
turn and the wide callout before it. A race loads as its own scene (the course, its land and its scenery), entered by riding
to the start arch, so that open-world scenery can never put a ramp or a yacht in a racing lane.

**The phone and the launcher.** A phone slides up: today, the map, people, the ski. A launcher gives one-tap play: a circuit,
the drag strip, crates, a night run. These are free play and never move the story.

**Side things worth keeping from the other version**, all small and all after the slice: cash for big air and wake jumps,
photo passes for a sponsor, the dice game, outfits by occasion (the three outfits Dustin made), the radio.

**Left out:** the other version's ski physics and rivals; its streamed live world (switched off; it can come back if Dustin
asks, with a hard spending cap); its story and missions (the written season replaces them); talk that is only live. Live lines
stay an extra over written choices, capped per day.

## 3. How it is built

- **A new app beside the old ones**, in `app/`: TypeScript, Vite, current three.js. It is served at `/n/` on the same site.
  The front page and `/t/` are not touched until Dustin says the new game wins.
- **`core.js` is not edited.** The build makes a module from it with `tools/next/mkcore.mjs`. `tools/sim.mjs` and
  `tools/chase.mjs` keep comparing against their saved results, so the racing cannot drift without a test saying so.
- **The race layer** (`app/src/race/`) is new code around `core.js`: the start, the events (flow, missed buoy, holeshot, laps),
  scoring, Auto difficulty and sound are ported from `shell.js` as plain modules with no page code; the camera and the hull's
  pose are re-implemented from `r3.js`'s numbers.
- **The story layer** is the existing `tour.js` bundle, loaded as it is, with one new file joined into it (`src/tour/api.js`)
  that gives the world a public interface: who is here, what can I do, play it, choose, move, and "the scene has closed" and
  "the hour has changed". Its own Here and Map tabs are hidden; its cutscene sheet stays as the overlay. Its tests keep
  running because its page code is still there.
- **The world layer** (`app/src/world/`) is written fresh, borrowing from the other version: the sky and time of day, the
  water (matched to `core.js`'s waves so a ski sits on the water it is simulated on), the character loading and walk and run
  blending, the on-foot stick and camera. It is built for a phone from the start: one sun and baked light instead of twelve
  lamps, merged and instanced scenery, everything freed when a scene is left, the screen updated only when a value changes.
- **Characters**: each model goes through one script to two sizes, 12,000 triangles for the world and 25,000 for close talk,
  with printed brand names painted out. At most six people are drawn at once.
- **Scenes are approved as stills first.** For each place Dustin gives the mood (time of day, colours, what it should feel
  like, pictures he likes). It is built in Blender by script, with any props he supplies, rendered as stills, and changed
  until he says yes. Then it is exported and matched in the game. The first place, the home waterfront, is the test of
  whether this gives good enough pictures. If it does not, the fallback is the other version's way (built in code), with the
  phone fixes.
- **The report button** (from the workflow Dustin sent). The game always holds the last 30 seconds: every input step, and a
  snapshot of the race or the walk every few seconds. Pause, tap the spot, type a note. The clip, the note, the spot, a
  screenshot and the build's version go to the site's store and a short code comes back (`R-7KQ2`). Here, `node
  tools/next/replay.mjs R-7KQ2` loads that build, restores the snapshot and replays the same inputs in a test browser. It works
  because the racing runs in fixed steps and every random number comes from a seed that is saved with the clip.
- **Tests.** The sim and chase results stay identical. A new browser test plays the slice end to end with the test hooks.
  The story engine's own tests stay. One independent review before each release, not after every piece.

## 4. Order of work

Each step ends with something on Dustin's phone and a stop. Costs are rough guesses of usage, not quotes; the only hard
number behind them is that Plate One's engine cost about $373 to build.

| Step | What Dustin gets | What proves it | Rough cost |
|---|---|---|---|
| **0. The race, redrawn** | One race on the bay at `/n/`: his racer on the Miami ski seen from behind, the full field, our start, rivals and sound, arches over the turns. The report button works. | Sim and chase unchanged; the same inputs replayed give the same finish; it runs on his phone. | $40 to $70 |
| **1. The slice: the opening hour** | The written opening in the world: the night chase, the entry form, the flashback, dawn at the Basin, walk up to Nico, the duel, Bay 7 with Rory and Yanet, the offers, Chela, the text. The home waterfront is approved as stills first. | A browser test plays it start to end; he plays it and reports with codes. | $80 to $150 |
| **2. Miami** | The first Miami week playable: every landing, the phone, the launcher, the garage at Bay 7, people keeping their hours, texts, jobs and dates, time moving. | The story engine's tests; a bot plays the week; his phone. | $150 to $250 |
| **3. The road** | Travel and the eight towns as photographs and race weekends, standings, podiums with his racer and the trophy, the endings. | A bot plays a season; one independent review. | $100 to $200 |
| **4. Finish** | The look of every scene, phone speed, sound by ear, the checks owed since Plate One (native readers, the two name checks, brand marks off the models), then the front page switches. | His sign-off on each scene; a second independent review. | $100 to $200, plus pictures |

Roughly $470 to $870 of usage in all, over several weeks, with one builder at a time. Pictures are separate and unchanged:
about $285 for those made ahead, less if everyday talk in Miami moves to 3D as proposed.

Step 0 comes before the slice because it carries the biggest unknowns at the smallest size: our racing drawn by a new
renderer, on his phone, with replays. If step 0 feels worse to play than Plate One, the plan changes before more is spent.

## 5. What could go wrong

- **Phone speed.** A walkable world with skinned people is heavier than anything this project has run on his phone. Budgets
  from the start, a frame-rate reading in every report, and step 0 on his phone first.
- **The look.** Scenes built by script may come out plain. The first scene is the test, and props from Dustin would help
  most.
- **The story seam.** The story engine was written to own the screen. Driving it from a world is expected to take days,
  not weeks, but it is the least proven part after the look.
- **Two ways of seeing.** The world shows the player; the photographs do not. If that jars in the slice, the answer is more
  3D scenes for Miami and fewer photographs, which costs building time and saves picture credit.
- **Scope.** Two games' worth of ideas. The order above is the guard: nothing from a later step starts early.
- **Spending on live features.** Off unless capped. Nothing calls a paid model without a daily limit Dustin has seen.

## 6. Calls for Dustin

1. **Talk in the world.** Everyday talk in 3D with written lines, story scenes and dates as photographs. Proposed: yes.
2. **The live world.** Switched off. Proposed: yes; it is the one feature whose cost per minute is larger than everything
   else here put together.
3. **The world's shape.** A home waterfront and landings across one bay, inland places as photographs at first. Proposed: yes.
4. **Models to send.** The other version uses models this repo does not have: Nico, Quinn, Boyd, Hap, Marlo, Ari, Marisa, Teo,
   Sienna, Mateo, three outfits (`hero-m2`, `hero-f1`, `hero-f2`) and two skis (`ski-apex`, `ski-viper`). Nico is needed for
   the slice. Still without a model after those: Chela, Yanet, Reese, Ronny, Nadège, Vos, Brito, Lourdes, Rafael, Lionel,
   Kerr and Camille's and Nico's other castings.
5. **Sienna and Mateo.** They are not in the written story. Drop them, or give them small written parts later.
6. **The name.**
7. **Props.** Buildings, boats, palms, signs for the waterfront, made the way the characters were, would lift the look more
   than anything done here.

## 7. Where things are

- `docs/next/DESIGN.md`: the one-page idea. `reference/gemini-v2/`: the other version's source, for reference only.
- `tools/next/mkcore.mjs`: makes a module of `core.js`. `tools/next/lod.mjs`: cuts a character down while protecting the head
  and hands. `tools/next/blender-scene-example.py`: the Blender test scene.
- Blender here: `python3.13 -m venv venv && venv/bin/pip install bpy` (5.3.0). EEVEE also needs `libegl1`, `libegl-mesa0`,
  `libgl1-mesa-dri` and `libgbm1` and is slower than Cycles on this machine.
- Plate One's own build is paused at `plate-one-engine` b109462; the working branch `city-v3-a99k5y` has it merged with live
  lines and cloud saves switched off.
