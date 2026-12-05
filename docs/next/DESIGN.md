# The next Holeshot: one game from two (design, 5 Dec 2026)

Dustin's call on 5 Dec 2026, after playing Plate One (this repo, live at `/t/`) and the version another assistant built
(`reference/gemini-v2/`): "I want a mix of both. Yours is better to play, but theirs is more interactive and better graphics
and more immersive." Build a new game up from both. This page says what comes from each and what gets built first.
Nothing here is built yet. The build plan, with what was checked first, is `PLAN.md`.

## The game in one paragraph
You are a pro racer whose home is a Miami bayfront you can walk around. Your racer is on screen: on the dock, on the ski, on
the podium. The people of the story stand in that world and you walk up to them. Talking to one plays the scene that is
written for that person, day and hour. The ski at the end of the dock takes you onto the bay, and a race there is the racing
this repo already has. The season still leaves Miami for eight race towns; on the road the story is told in photographs and
the race weekends are raced, as in Plate One.

## What comes from where
| From Plate One (kept as it is) | From Gemini's version (rebuilt, its ideas) | New |
|---|---|---|
| The racing's logic: `src/game/core.js` (physics, courses, rivals, the start, flow, the chase) with the sim and its tests | A walkable 3D Miami with the player seen from behind, time of day and weather | A report button: the last 30 seconds, a note pinned to the spot, a short code to send |
| The written season: every pack in `src/tour/packs/`, the checker, the story's state (meters, flags, the calendar) | People standing in the world, a marker over the one the story wants, walk up and talk | Scenes built and approved as stills before they go into the game |
| The photograph pipeline and the pictures already planned | A phone that slides up: today, the map, the people, the ski | |
| Dustin's models: the main character in three outfits, the Miami ski, the cast with models | One tap to any way of playing: a circuit, a drag, crates, a night run | |
| The hard lines: no explicit content, nights cut to black, nobody real, no borrowed names, never "jet ski" | Readable gates on the water (an arch over each turn), a wide callout before each | |

## What is left out, and why
- **Gemini's ski physics and rivals.** Plate One's are the part Dustin says plays better, and they have 264 tested races
  behind them. In the walkthrough of 5 Dec the other version's ski rolled onto its side twice.
- **The streamed "live world".** It calls a paid Google model for every second of play and adds nothing the game needs.
  Dustin can ask for it back.
- **Talk that is only live.** Every conversation has written choices first. Typing or speaking your own line is an extra on
  top, with daily caps, because each line costs money.
- **The top of the other version's screen.** Five banners cover the top third of a phone. One line says what to do next.

## The first hour (this is the slice to build first)
The written opening, in its written order (`mia/lines/open.json`), played in the world. `PLAN.md` has the steps before it.
1. Night on the lagoon: you are already on the ski, and the law is behind you. A short chase.
2. The entry form: your name, your number, your ski.
3. A flashback, in photographs.
4. Dawn at the Basin. Your racer stands on the dock. Nico is by the ramp: walk up to him.
5. "Line up." A one-lap duel with Nico, drawn by the new renderer, raced by Plate One's racing.
6. Bay 7: Rory and Yanet, then the three backers and their offers.
7. Chela's house, in photographs. That night, one text on the phone.
8. The report button works from the first build.

## How it is built
- **A new shell, old engines.** A new app: TypeScript, Vite, current three.js, because the world, the people and the lighting
  of the other version are written for it. `core.js` has no screen code and already runs in Node, so it moves across
  whole. The story's brain (`src/tour/`, the kernel and the scene player) keeps running as the layer over the world that it
  already is; the world replaces its Here and Map tabs. The old `r3.js` race view is not carried over: the race is drawn by
  the new renderer from `core.js`'s state, with the camera rules and cues the racing audit settled.
- **The report button.** The game keeps the last 30 seconds of inputs and where everything was. Pause, tap the spot, type a
  note; it is stored on the site and a short code is shown. The code replays the same 30 seconds in a test browser here,
  because the racing already runs in fixed steps.
- **Art first.** For each scene Dustin gives the mood; the scene is built and rendered as stills; he approves or redirects;
  only then is it matched in the game. Whether Blender runs well in the cloud sessions is not yet proven: the first scene
  is the test.
- **One builder at a time.** Tests are the check; one independent review before each release.

## Order
1. **The slice above**, on Dustin's phone. Nothing else until he has played it.
2. The rest of Miami: every person with a model placed, the phone, the launcher, the calendar moving with what you do.
3. The road: travel, the eight towns as photographs and race weekends, the endings.
4. Then what was parked: acceleration matched to his logs (`docs/race-audit/P16.md`), the rocker and the rapper, the second
   ski, the trophy, live lines and cloud saves.

## Open calls for Dustin
1. The player is seen from behind in the world and in races, but the written scenes stay through the player's eyes, because
   3,600 pictures are planned that way. Fine, or should talks in Miami use the 3D people instead of photographs?
2. Drop the streamed live world?
3. The name. "Plate One" was the story game's.
4. The other version loads models this repo does not have (`hero-m2`, `hero-f1`, `hero-f2`, `ski-apex`, `ski-viper`). Send
   them if they should be used.
