# Holeshot: notes for Claude Code

Jet ski closed-course racing seen from low behind your ski, built for phones, inside a life sim, **Side Hustle City**,
which is the main game: the app opens in the city and the racing is reached from it. A static web app (three.js r128, no
framework) that installs to a home screen and plays offline. Owner: Dustin Charrier (Dean Strong Watercraft
Performance), who plays on an iPhone 18 Pro Max and judges the game there.

## Replies to Dustin

Keep replies short and mobile-friendly: he reads them on his phone. Lead with the answer. Always say what you
checked and what you couldn't check.

## Where the project is going (27 Dec 2026)

Dustin asked for **a complete rebuild**: "I'm not feeling the game right now." What put him off was the riding and how it looks. The new game is open-world Miami first
(free roam on the water and on foot, where races, money and trouble come to you), with the real crew as racers, the garage and tuning, the race season, and new
fictional people with more depth. It is being built in **`miami/`**, a folder of its own that shares nothing with the old game: read `miami/docs/BUILD.md` before
touching it. Everything else in this repo is the old game, still live and parked unless he asks for it. `miami/` is not part of `npm run build` and nothing in it is live;
he tries it on a private page first, and only he decides when it replaces anything.

Before that (5 Dec 2026) the plan was to merge Plate One with a third-person open-world version another assistant had built (`reference/gemini-v2/`, `docs/next/`); the
3D Miami at `/n/` came out of it.

## Commands

- `npm run build`: assemble `src/` into `dist/` (`node build.mjs`, no dependencies). Always rebuild after editing `src/`.
- `npm start`: build, then serve `dist/` at http://localhost:8000 and print a Wi-Fi address for a phone.
- `npm run sim` (or `node tools/sim.mjs arena`): whole races in Node, no browser.
- `npm test`: build a test copy and race it in headless Chrome at iPhone Pro Max size. First run:
  `npm install && npx playwright install chromium`.
- `npm run test:city`: plays the city in headless Chrome and goes through it into the garage, an open race, a drag run, a
  whole race weekend, a retirement, a missed weekend, and free play. It drives time with the test hooks, so it is not
  slowed by software rendering.
- `npm run test:season`: bots play whole seasons of the city (racing stubbed) and report crashes, dead ends, and how the money
  and the heat ran. `node tests/season.mjs 40 --list` plays more and lists every dialog seen.
- `npm run test:talk`: checks the function that writes the characters' live lines, without the network.
- `npm run test:lines`: checks what the city's people say and do (`src/city/lines/*.json`): shape, every condition and effect,
  people, places and pictures named, and sizes. Run it after editing any of those files.
- `npm run test:art`: checks the photographs on the server side without Netlify or the network: the list of pictures and what
  their prompts must and must not say, made-once-and-kept, the lock, giving up after failures, and the call to the image model.
- `npm run test:photo`: plays the city with photographs in headless Chrome against a stand-in server with placeholder
  pictures: which picture each place, hour and mood shows, the fallbacks, the Photos/Drawn switch, the offline cache.
- `node tools/chase.mjs [site]`: runs from the law in Node, for tuning the `CHASE_` constants in core.js.
- `node tools/auto.mjs`: plays city seasons over real sim races to measure Auto difficulty (`AUTO_AIM` in shell.js): wins,
  blowouts and where the pace settles, against the rule it replaced. `--table tests/scratch/auto-table.json` keeps the slow part.
- `npm run test:town`: steps from a season into 3D Miami and back in headless Chrome, and checks both sides show the same
  place, people, day and money (see One story, two views). About 90 s; `TOWN_BUILD=0` uses the copy already in `dist-test/`.
- `npm run model -- <file.glb> <name>`: shrink a 3D model into `models/<name>/` (see Models).

## Layout

- `src/game/*.js`: the game. `build.mjs` joins them into one strict-mode IIFE, `dist/js/game.js`: `core.js` first,
  then `shell.js`, which has one marker line each (`//@arcade`, `//@draw`, `//@r3`, `//@party`, `//@run`, `//@bridge`) where those files
  are inserted. Everything shares one scope, so a function in one file calls one in another directly, and top-level
  `const`s are initialised in that order.
  - `core.js`: game logic, no DOM. Racers, crafts, garage parts, the 11 courses in `SITES` plus the drag strip,
    course building (closed Catmull-Rom path, points every `DS`=16 units, per-point lane width `p.w`, turns at
    curvature peaks, land, marks, rough-water zones), the wave field `waveH`, ski physics (fixed 120 Hz step, grip and
    slide, hops off wave tops: `GRAV`, `HOP`, `KICK`), rival AI, `rivalSpec(pace)`, `gridUp`, `simStep`, drag racing.
  - `shell.js`: DOM, saved settings, `loadSite`/`reset`, garage and money, tour weekends, drag ladder, `finish()`
    and results, input, `update(dt)`, HUD, the frame loop and the automatic quality steps.
  - `draw.js`: the flat overhead renderer, used only when WebGL is unavailable, plus `hudOverlay` (map, name tags,
    turn arrows), which also draws over the 3D view.
  - `r3.js`: the 3D view. `G` holds renderer state. `Bld` builds meshes from code. Water and sky shaders
    (`WAVE_GLSL` must stay in step with `waveH` in core). `g3Site` builds each course's scenery from `PAL3`
    palettes; `g3Skis` builds hulls (`g3SkiGeo`) and jointed riders (`g3RiderGeo`, `RIG`, `g3IK`, `g3Pose`);
    `g3Emit` spray; `render3` camera and frame; fireworks and podium (`g3Fw*`, `g3Cer*`); racers' own models
    (`MODELS`, `g3Models`, `g3UseModels`); painted ski models (`BASES`, `g3Bases`, `g3UseBases`, `skinPrep`, `skinPaint`).
  - `arcade.js`: the item race and the crate run. `party.js`: the win celebration and the award ceremony.
  - `run.js`: runs from the law, reached only from the city: what the player sees and hears and what the city is told.
    The logic is in core.js (`runGrid`, `chaseStep`, and `aiDrive` for a ski marked `hunt`).
  - `bridge.js`: everything the city needs from the racing, as `window.HS`, and the switch between the city's garage and
    tour and free play's (`cityOn`, `cityOff`, `PKEY`). See Side Hustle City below.
- `src/city/`: Side Hustle City. `city.js` is one closure of its own, built to `dist/js/city.js` and loaded after the
  game. `build.mjs` joins `art.js`, `photo.js`, `ui.js`, `hustle.js`, `life.js`, `street.js`, `world.js`, `talk.js`, `cut.js` and `folk.js` into it at
  their `//@name` lines, `cast.json` at `/*@cast*/` and every `lines/*.json` at `/*@lines*/` (in folk.js), so they all share its scope. **Do not join it into the game's scope**: it has its own `stage`, `reset`, `render`, `tick`, `log`, `S`, `P`, `L`.
  `city.css` and `city.html` are put into a `<template id="cityT">` in the page (`/*@citycss*/`, `<!--@city-->`), which
  the script copies into a shadow root on `<div id="city">`, so the city's styles and the race's cannot meet.
- `netlify/functions/`: `talk.mts` (live lines), `art.mts` (serves the photographs) and `artmake.mts` (makes them, in the
  background). `netlify/lib/art.mts` is shared by the last two and is not a function: the list of pictures, their prompts, and
  the making and keeping. Functions need Node 22 (`NODE_VERSION` in netlify.toml), because `@netlify/blobs` does.
- `src/index.html` (markup, `/*@css*/` placeholder), `src/style.css`, `src/sw.js` (offline cache; the build fills
  in its file list and a version hash, so never bump it by hand; photographs go in a cache of their own that outlives
  builds), `src/manifest.webmanifest`, `src/icons/`.
- `vendor/`: three.js r128 and its r128 `GLTFLoader` (non-module, `THREE.GLTFLoader`). Pinned on purpose: the code
  relies on r128 APIs (`texture.encoding`, linear output). Don't upgrade casually.
- `models/`: racers' models as the game loads them. `models-source/`: the original files they came from.
- `tools/`, `tests/`: see Commands. `dist/` is the built app, committed so it can be hosted as is.

Coordinates: the race runs on a flat map (x, y); in 3D that is (x, z) with y up. A ski points along local +x and
+z is the rider's right. Model files point their bow along +z with the keel at y=0; the loader turns and scales them
to the built hull they replace.

## One story, two views (Dec 22 2026)

Plate One (`src/tour/`, the page at `/`) is the only story and holds the only save. The walkable 3D Miami (`app/`, served at
`/n/`) is a way of looking at it. It used to carry a script, money, days and phone of its own (`app/src/story/bridge.ts`,
8,195 lines); those are gone, and nothing in `app/` may keep story state again.

- **The seam** is `src/tour/town.js`. In Miami, "Step into 3D Miami" puts `/n/?city=1` in a same-origin frame (`#town3`) under the
  story's own top bar, tabs and scenes. The app reads `parent.CITY.town.scene()` (place, day, slot, who is there, who walks
  with you) and asks for things through it: `talk`, `walk`, `ride`, `follow`, `ski`, `rest`, `panel`, `map`. The story calls
  `window.__town.sync()` in the frame after everything it draws. The choice is kept per device (`tour.view3d`).
- **Places with a 3D set** are in `TOWNSET`: the Basin (with Bay 7, Café Sereno and the Lowlight as its decks, `DECKS` in
  bridge.ts), the sandbar and Stiltsville. Everywhere else is its photograph. Standing on another deck for a moment is going there.
- **When someone talks they are a photograph, not the 3D person** (Dustin's call, Dec 26 2026; see People in photographs below).
  A scene is played in front of the 3D person (`townSees`) only when there is no picture to show: with Drawn chosen, or offline
  with nothing kept. Who has a body, and which, is `BODIES` in bridge.ts, by casting; the 8 people who were only in the 3D script
  are unnamed crowd now.
- **Races** take the frame off the page while they run, so two 3D scenes are never kept at once. The bay and the practice
  race inside the app cost no time and pay nothing. `/n/` opened by itself goes to the story; `?mode=race` and `?solo=1` do not.
- Parked with the old script: loft upgrades, dinners, poker, group hangouts, duels, cash for stunts.
- Not yet felt on a phone: speed and memory with the frame open, and walking with the story's bars on screen.

## People in photographs (Dec 26 2026)

The 3D people do not look real and will not (Dustin was told so plainly), so they are for walking around, and conversations show
photographs. `HOOK.stage` in `src/tour/photo.js` makes the picture for any panel with people in it and no photograph of its own,
which is nearly all of them.

- **What it shows.** Whoever is speaking, cut out of their portrait, large, in front of the photograph of the place at that hour,
  with one more person behind them (`.stg` in tour.css). Anyone else keeps a small face on the name line. Where the place has no
  photograph, their whole portrait fills the picture. Kisses, mornings and video calls go the same way. A panel's own photograph,
  a kit or a real establishing shot still comes first, and with Drawn chosen everything is drawn as before.
- **The files** are in `photos/` and ship with the app, so they cost no credits and need no server: `cut/<portrait key>.webp`
  (cut out, cropped so every face is about as large), `face/<portrait key>.jpg` (whole portraits, for people the live site has no
  picture of), `tall.json` (heads that meet the top edge). `build.mjs` lists them with their hashes in `LOC` in photo.js. They are
  not in the offline list; each is kept offline once seen, with the other photographs.
- **Making more**: `tools/photos/`: `cut.py` cuts people out, `faces.py` finds each face, `pack.py` crops and writes `photos/`.
  A cut-out has to be made again if the portrait it came from is remade, or the two will show different people.
- **One expression each.** Only the calm portrait of each person exists, so somebody can smile through bad news. The coloured dot by
  the name still shows their mood. The host cities' places have no
  photographs, so there the whole portrait fills the picture, dimmed at night (`.pic.dusk`), and the second person is a small face.
- **The host cities' portraits** (`photos/face/`) are made on this machine by a local picture model, not by the site, so they cost no
  credits. Look at every one before packing it: ask for a top by name (a prompt with only a hat or shorts comes back shirtless), give
  an age that cannot read as under 18, and paint out the small made-up logos the model prints on shirts and caps.

## Side Hustle City

The main game. A season in a city: $200, a studio apartment, a bare ski, rent every week, jobs, hustles, heat and
cops, and twenty-eight people (Rosa, Nia, Dex, Marcus, Sal, June, Tommy, Kowalski; since the third pass Lena, Fitz, Carol,
Reyes, Pike, Theo, Benny and Hale; since the fourth Winnie, Ozzie, Wren, Mama Lu, Hutch, Ines, Crane, Cass, Seraphine, Remy,
Dell and Amos, all invented) who each hold a bond with you
and a trust in you that move separately, remember what you did, text you for help, and talk to each other. It is
written for adults: crime, drinking, fights, dating that fades to black. The racers on the water are the real roster;
none of them is a character in the city.

- **The city is modeled on New Orleans** (Dustin's call, Nov 29 2026) and never named: heat, storms, the levee, the river
  and the lake, brass bands, second lines, bounce, streetcars, red beans on Monday. No real street, neighborhood, business,
  band or krewe name, and not the words New Orleans, Louisiana or Mississippi (`REALPLACE` in the lines checker). Seraphine,
  Remy, Dell and Amos were asked for "in the spirit of" a 1996 film about outlaws and a bar open dusk till dawn: they are
  original characters, share no name, line or scene with it, and the rumor that the Tide Room's staff are vampires stays a rumor.
- **Fifteen places** (`L` in city.js): the first nine, and since the fourth pass the Spin Cycle laundromat under your studio
  (`wash`), Hutch's Yard (`scrap`), the Night Market (`market`), the Tide Room dance club (`club`, open dusk to dawn), the
  Boardwalk (`walk`) and Crown Point yacht club (`marina`). What there is to do at them is `src/city/world.js` (`worldActs`,
  state in `S.w`): laundry and odd jobs; fishing, the arcade and working the crowd; noodles, a stall and Mama Lu's circle;
  picking the stacks and stripping wrecks; yacht work, a charter and an exhibition ride; and at the club dancing (a level of
  its own, `dlvl`), dancing with someone, dance-offs, lessons from Seraphine, the door with Remy, promoting a night. Three
  more happenings (a second line past the court, a crawfish boil at the Yard, bounce night) and a seventh date plan, dancing.
  The dance floor and the dance-off are played: `tapGame` in world.js puts a tap-on-the-beat game in the dialog (a ring
  closes on a pad once a beat), with an ordinary button to skip it, after which the result is rolled as it used to be. Bots
  and tests take the button. Not yet felt on a phone: the timing windows (105 ms perfect, 200 ms good) are a guess. What a
  game costs is held in `S.w.owed` until it ends and given back at load if the page was lost mid-song. The club and the
  market run past midnight, so their once-a-night things count by `nite()` (the night a small hour belongs to), not the date.
  The map (`mapBase`, `MXY`, `MH` in art.js) is three columns by five rows, 400 by 710.
- The city is a full-screen layer over the race page. While it shows, `window.CITYON` is true and `frame()` and `key()`
  do nothing. The city never touches the game's internals: it calls `window.HS` (bridge.js) and nothing else.
- **One wallet.** In the city `gar.cash` is a getter and setter over the city's money (`HS.wallet`), so rent, parts,
  shifts, hustles and prize money are the same money. The city starts with $200, not $3,500.
- **Its own garage and tour**, saved under `city.` (`PKEY`): `city.garage1`, `city.tour13`, `city.racer`, `city.craft`,
  `city.paint`, `city.o8.pace`. Free play keeps its own. The city's own save is the localStorage key `shc` (not under
  `holeshot.`). Rivals are on Auto in the city; the Pro default is for free play.
- **The calendar.** A race weekend every five days (`motoDay` in city.js), so the nine weekends make a 45-day season
  (`S.life`). At the Lake on race day the city opens the pits (`HS.open({mode:'tour'})`); both motos, the ceremony and
  the standings run as in Tour, and then the result goes back (`done(res)`). Miss the day and `HS.skip()` gives the field
  the points for the whole weekend.
- **Other ways in.** `open`: one race for a small purse (0.3), once a day. `drag`: one run against Marcus for a side bet
  made in the city, or pink slips; he is not on the roster, the rival ski is renamed and repainted (`MARCUS`), and
  `level` 0 to 2 sets his drag parts. `garage`: Tommy's Garage, the only place parts can be bought in the city, at
  `disc` (15% off as his friend, 25% once you own the place); `svc` cuts service by wrenching skill.
- **No restarts in the city.** The pause plate offers "Retire: counts as a DNF" (`hsRetire`), which in a tour ends the
  weekend. Racer and craft lock once the city's tour is live, so the parts stay on one ski.
- `tourScore(order, out)` in shell.js books one moto; `finish()`, `hsSkip` and `hsRetire` all go through it.
- Free play (Race, Tour, Drag ladder, Items, Crates) is the "Free play" button at the top of the city, and "Back to
  the city" on the setup plate returns. Check after any change to shell.js that free play behaves as it did.
- **The screen** (rebuilt for phones in the second pass): a top bar that stays put (clock, cash, wanted stars, the phone,
  five meters) and five tabs at the foot. **Here** (`hereView` in ui.js): a lit picture of the place (`scene` in art.js),
  the faces of whoever is there (tap one to talk: `talkTo`), the newest log line, the most pressing thing elsewhere, and
  the place's actions. **Map** (`mapView`, `mapBase`): the city by the hour, faces where people are, a marker where something
  is waiting, a patrol car after dark at two stars and a boat at three; tapping a place walks the marker there (`travel`)
  and switches to Here. **Hustles** (`hustleView` in hustle.js): every way to make money. **People** (`peopleView`): faces,
  bond and trust, where each one is now. **You** (`youView`): the aim, money, skills, your life, the street log, Free play
  and New life. The **phone** (`phoneView`, `PH`): Messages, Clout, Runner, Bank, News, Map, and Pike the lawyer once the
  heat is on. Dialogs come up from the bottom and show the face of whoever they're about (`whoOf`).
- **Faces** (`FACE`, `face(k, mood, size)` in art.js): every person, plus Vance, the IA woman and a generic crew, drawn from a spec, with four expressions (up, flat, down, cold). All original.
- **Who is where** (`SCHED`, `where(k)` in ui.js): each person keeps hours across the city. Talk buttons per place are gone;
  you talk to whoever is there. Marcus has to be at the ramp for a drag run.
- **Pop-ups** (`snap`, `deltas`, `toast`, `did1`): every tap that does something is wrapped in a before and after snapshot;
  money, heat, rep, followers, skill levels and each person's bond and trust pop up when they change. Overnight changes go
  to the **morning recap** (`EV.recap`, queued from `newDay`): yesterday's money, heat, people, the radio, today's happening
  and the top of the list. Quiet synth sounds go with them; the speaker button in You turns them off (`shc.snd`).
- **Next up** (`goals()` in ui.js, `GL` once per render): race day, promises, texts, rent, Sal, a clip to post, today's
  happening, story beats waiting elsewhere (actions added with `hot` 2 in `A()`), up to two beats that are ready but not
  on this hour with where and when they will be (`beatsSoon`), the aim, and a nudge when nothing is pressing. It drives the "Next" line on Here, the list under the map and the map's markers.
- **Side hustles** (hustle.js): **Clout** (`S.cl`): races, drag wins, fights, getaways, the court and stunt sessions at the
  Lake make clips (`clip`); posting one (`post`) brings followers (bigger the better the clip, sometimes viral; a getaway
  clip brings heat), and invented sponsors (`SPON`) sign you at follower thresholds and pay every rent day while you keep
  their terms (`sponsorWeek`). **Runner** (`S.gig`): delivery shifts from anywhere, about diner pay by the hour in the
  truck, a rating to keep up, things that happen on a shift (`GIG`). **Tuning** (`S.tn`): once a day at Tommy's with
  Wrenching 1: mild, hot or race maps, the hotter the riskier.
- **Aims and happenings** (life.js): the aim (`S.asp`, `ASP`) is picked on day 1 and changeable from You; if you make it,
  the season ends on it (`aimVerdict`). Happenings (`S.hap`, `HAP`) are rolled overnight: a block party at the court, a boat
  show at the Lake, a double-purse fight night, checkpoints after dark, Sal paying top dollar.
- Inside city.js: `S` is the save; `P` the characters' text and `S.pp` their state; `stage(k)` the relationship;
  `tick`, `newDay`, `dawn`, `morning` the clock; `ASK` the texts and `S.proms` the promises; `EV` the queued events;
  `A()` the actions for the place you are in; `motoCheck`, `dragMarcus`, `enterRace`, `raceDone`, `dragDone`, `cityBack`
  where it meets the racing.
- Not proven: no person has played a whole season. The bots finish seasons without crashes or dead ends, and a bot that
  works and races ends a season with a few thousand dollars, but they cannot say whether it is fun, whether the chase is
  fair in the hand, or how the phone layout feels. The live lines have never been called for real from here: the function's
  logic is tested with a fake client, and the first real call will be on the deployed site.

### The street, runs from the law, and live lines

- **Runs from the law** (`HS.open({mode:'run', run:{type, name, site, rev, laps, cops, level, pace}})`). `type` is `drop` (a
  load on the ski: every ram and crooked landing costs some of it) or `chase` (nothing to lose but the law). It skips the
  pits and goes straight to the line. Patrol skis (`cop`, `hunt`) launch behind at intervals, steer at the player, ram, drop
  back and come again. `wd.run.bust` is the gauge: it fills while one is within `CHASE_R`, fastest when the player is slow,
  jumps on a ram, drains in clear water; at 100 they have you. The city is told `{kind:'run', ok, how:'made'|'lost'|'bust'|
  'quit', cargo, hits}`. `lawFor()` in street.js turns the wanted level into how many patrol skis and how good (1 at level 0
  up to 4 at level 3). Tuned with the Node bot only: a bare ski should cope with one or two stars, three wants parts, five
  wants a built ski. Not yet felt by a person on a phone.
- **`src/city/street.js`** (joined into city.js at `//@street`, state in `S.z`): Dex's package and night runs by water, a
  getaway from a stop at the docks or the Lake, product to buy from Dex and sell around town (`GOODS`, `SPOTS`, prices move
  daily), using it (habit, crash), a lawyer on the phone, detectives at three stars, a respray when Harbor Patrol knows the
  ski, somewhere better to live (`PAD`), work from Sal (collections, the marina job), blackjack and a stranger at the Low
  End after 9, a gun (`piece`) that changes how being cornered ends, morning radio (`news()`), and Vance (`S.z.v`, see the
  comment above `noDex`): he wants the docks, Dex can die, and it ends by the book (Kowalski), in fire (allies), or with you
  holding the docks for him. One big score late on, the Second Wind (`bigScore`): a crew that takes a cut, then a run with
  the bag. If Fitz drew the decoy on a napkin with you first (flag `fitz_score`), his decoy takes two patrols off, not one.
  The first raid costs a week and half the money; the second is the end.
- **Live lines** (`src/city/talk.js` at `//@talk`, `netlify/functions/talk.mts`, served at `/api/talk`): "Say something in your
  own words" in any conversation. Claude writes the reply in character, through Netlify's AI Gateway, so there is no key in
  the repo or the browser. The prompt follows Anthropic's Usage Policy and keeps fictional events separate from assistance
  with real-world harm or illegal acts. The browser sends short fields only; the characters (`cast.json`,
  shared with the city through `/*@cast*/`) and the sentences for world facts (`FLAGS`) live on the server. Replies are forced
  into `{say, bond, trust, mood, note}`, clamped on both sides, escaped before they reach `innerHTML`, capped per visit, per
  day and per person, and rate-limited per visitor. Written choices remain available offline and if live dialogue fails. `HS_TALK=off` disables the endpoint.
  **It spends the site's Netlify credits**: a small model, a few hundred tokens a line. `HS_TALK_MODEL` overrides the model.
- **18 or older**: the city asks once (`shc.adult`); saying no leaves free play.

### Photographs

The city's places and people are photographs where one exists, and the drawings in art.js everywhere else.

- **What they are.** 1,262 pictures at the last count (`CATALOG` in `netlify/lib/art.mts`): 165 of places and faces, 112 of
  everyday conversations and 985 story panels, one for every panel of every story (tests/art.mjs prints the numbers). Each place by day and by
  night, four homes (bare studio, furnished studio, one-bedroom, lake house), a block party, fight night, race day and the
  boat show, ten backdrops for dates and missions (pier, Marisol's, the taco truck, a rooftop, the river, county, Hale's boat,
  the precinct, an alley, an apartment), and a portrait of each of the twenty-eight people in each of four moods plus Vance, the
  IA woman and a generic crew. Night pictures, events
  and moods are made by editing the first picture (`from`), so a place stays the same place and a face the same person.
- **How they are made.** By OpenAI's image generation tool through Netlify's AI Gateway, so
  there is no key anywhere. `POST /api/art-make {key}` (artmake.mts, a background function, because a picture can take longer
  than the 60 seconds an ordinary function gets) makes one picture if nobody has, and keeps it in the site-wide Blobs store
  `art`, which deploy previews and the live site share. **This spends the site's Netlify credits.** If the whole site
  answers 503 "Usage exceeded", check the site's credit balance. The guard rails are in the lib: only listed pictures,
  each once, a lock, three paid-for answers
  with no picture in them and a picture is left alone for a week, no more than `HS_ART_DAILY` new pictures a day (150 unless
  set, 0 for no limit; the city is told through `today` in the list and stops asking), and `HS_ART=off` stops all making
  (kept pictures are still served). A request the gateway refuses or cannot take is retried later.
- **How they are served.** `GET /api/art` (art.mts) says which exist, which are still to make, are being made, or have been
  given up on, and carries the latest failure (`note`) for an hour: open that address to see why pictures are not coming. A picture's
  address is `/api/art/<tag>/<name>`; the tag is a hash of its prompt, so changing a prompt makes a new picture with a new
  address and nothing has to be purged. The city never shows that address directly: it asks the Image CDN for a small WebP
  (`/.netlify/images?url=...`), and falls back to the original, then to the drawing.
- **The city's side** (`src/city/photo.js`, state in `ART`): `face()` and the scene box in `hereView` use a photograph when
  there is one (`photoFace`, `photoScene`, `sceneKeys` picks the picture for the place, hour and what is going on). Pictures
  on screen are asked for first, two at a time, then the everyday ones quietly (`artFrame`); nothing is asked for before the
  18+ answer, while racing, or with drawings chosen, and four tries in a row that bring nothing stop the asking for a while.
  The scene box (`#scene`, `sceneSync`) stays on the page while the rest of Here is rebuilt, so one photograph dissolves into
  the next; a face that has still to load fades in over the drawing. You has the Photos/Drawn switch (`shc.photo`), a count,
  the latest failure, "Make the rest now" (every picture, four at a time, about 45 minutes with the game open) and a sheet of
  every picture made (`photoWall`). The map and the icons stay drawn.
- **Story panels** (third pass, Dustin's call on Nov 28 2026 to drop "no recognizable people in place photos" for them, and
  later that day to give every panel its own): a photograph for every panel of every story beat, date, street encounter and
  what follows a choice, of the people of the city in the place. In each scene the first panel in a place is the
  establishing shot, made from the place's photograph plus the portraits of who is in it as reference pictures (`refs`), so
  they look like themselves; every later panel in that place is made from that shot (`of` in scenes.json), so the room, the
  light and the clothes hold still. build.mjs (`scenePics`) puts each panel's key (`x-` and a hash of the scene and the
  panel's words) on it as `pic`, the establishing shot as `alt` (shown until the panel's own picture exists), and writes
  `netlify/lib/scenes.json`, which art.mts turns into catalog entries. `make` makes whatever a picture is made from first.
  The player is never in shot: the camera is their eyes. A scene's panels are asked for as it opens (`cut`), and a picture
  that arrives while its dialog is open fades in there (`picLate`). Panels at home keep the home's own photograph.
- **Everyday conversations** (`TALK` in art.mts, `talkPic` in photo.js): a wide photograph of each of the twenty-eight where they
  usually are (`t-<person>-<mood>`, the moods edited from the flat one), shown when you talk to them there at the time of
  day it was taken. Anywhere else a conversation shows the place and the face, as before.
- **The old places are not in the New Orleans look.** The first 38 place pictures and the scenes made from them were paid
  for before the city was re-set there, and `WORLD` in art.mts still says "an invented waterfront city in a warm climate":
  changing it would change every tag and remake them all. The six new places' prompts carry the look themselves. Remaking the
  old ones in the new look is Dustin's call, because it spends his credits twice.
- **Photo prompts.** Scene photos follow the panel and its references, with the usual framing and character continuity.
  OpenAI moderates prompts and images with its default settings. Saved photos keep their tags after changes to the common
  scene framing suffix, so they are not generated again just because the local content rules changed.
- **Proven and not.** Making works on the live site: the first pictures were made there on Nov 28 2026 (the diner by day
  and night, Rosa, Nia, Dex), about 10 to 15 seconds each, and they are served through the Image CDN as planned. Only the
  diner by day and Rosa's small portrait have been looked at. The rest are made as people play, or all at once from You,
  "Make the rest now", which Dustin presses himself because it spends his credits. On Nov 29 2026, with 253 made, seventeen
  were looked at from the sandbox (two places, Rosa in two moods, four conversation pictures, nine story panels): portraits
  keep the same face across moods, conversation pictures put the right person in the right place, and a later panel holds
  its scene's room and person. One date panel had drawn the player as a second person at the table, so the scene prompt
  (`EYES`) now says more firmly that nobody stands where the camera is; that changed every scene's tag, so the 84 scenes made
  before it are made again. Once all exist, review every one
  (You, "See all") and fix a bad one by changing its prompt. The sandbox still cannot reach the gateway, and deploy previews
  sit behind the Netlify login, so pictures can only be made on the live site. The `holeshot` cloud environment allows
  holeshotgame.netlify.app, so a session in it can fetch `/api/art` and the pictures and look at them.

### People, conversations and cutaways (third and fourth passes)

- **What people say and do is data**: `src/city/lines/<person>.json` (plus `street.json`), read by `folk.js`, checked by
  `tools/lines-check.mjs` (`npm run test:lines`). Each file has `greet` (opening lines per stage 0-3 and mood; a line that
  only makes sense in one place is `{x, at}` and is said only there), `chats`
  (conversations: `ask`, their `line`, 2-3 replies with reactions and effects; two unused ones show as things to say, one
  counts a day per person, `st -1` ones help you back from "done with you"), `beats` (a personal story arc, each beat a
  cutaway waiting at a place and hour, or `ev` beats that come to you, rolled each morning by `folkDay`), `dates` (people
  with `rom` in cast.json: a first date and two of each plan in `PLANS`), `texts` (joined into `ASK`) and `epi` (epilogue).
  Conditions (`when`) and effects (`fx`) are a fixed vocabulary: `whenOk` and `fxDo` in folk.js are the whole of it, and the
  checker refuses anything else. `mwins` (drag wins over Marcus) and `bribes` (envelopes to Kowalski) are conditions, and
  Sal's collection on Tommy sets `col_tommy`, `col_paid` or `col_warned` from code (`CODEFLAGS` in the checker). Story flags live in `S.f` (name: day set), finished beats in `S.bt`, written street
  encounters' last day in `S.se`; per person `cs` (chats had), `dv` (date scenes seen), `gl` (last greeting), `chat` (day).
- **Cutaways** (`cut.js`): any dialog can carry a picture (`modal(t, x, ch, lock, o)`, `o = {bg, h, who, o, full}`): one of the
  fifteen places drawn by `scene()`, or a set drawn by `setArt()` (pier, Marisol's, the taco truck, a rooftop, the river, county,
  Hale's boat, the precinct, an alley, an apartment, black for the cut away), with faces along the bottom and the place's
  photograph over the drawing when there is one. `cut(title, panels, end)` plays panels full screen, one dialog each, with
  Skip and Next; the last panel carries the choices. Older story dialogs get a picture from their title (`CINE`). A black
  panel is optional and does not send text to the photo generator.
- **Romance is for anyone with `rom`** (Nia, June, Lena, Reyes, Theo, Benny): asked out and taken out where they are
  (`romActs`, `dating()`); being caught with two, the stranger at the bar and jail apply to all of them. The Low End plan
  uses `plan: "bar"`. Dates can end with `ch` choices using the same effects and follow-up panels as story beats.
- **Content review.** The checker validates structure, not legality or policy. Review authored content before publication
  for applicable law and, for content sent to the photo generator, the [OpenAI Usage Policies](https://openai.com/policies/usage-policies/).
  These policies cover more than illegal activity, including child exploitation and non-consensual intimate content.

## Modes

These are free play, and what the city's race weekends, open race and drag runs are built on.

- Race: one race, 10 riders, 3 laps (4 at Sundown Stadium, 1 at Jet Around Cayman), on any course, forward. Reverse is used
  only by the tour and the city's night runs: on some courses (Sundown Stadium, Red Rock) the reverse grid sits on a corner.
- The start (shell.js, "the start", state in `ST`): in a race or a tour, and so in the city's open races and weekends, the
  band drops at a random moment 0.8 to 2.0 s after the 1 card (`BAND_WIN`, never later than 3.8 s from Start, because tests
  use `run(4)`), and the ski goes on the first fresh tap or up arrow. A tap after the 1 card is a jump (held `START_JUMP`
  from the band); no tap leaves at `START_LATE`. Rivals get `RIV_REACT` ± `RIV_JIT` on their holds, shell-side only, so
  core.js, the sim and the chase are untouched. The first ski round the first turn buoy is called ('Holeshot'), and the
  results show Start and the place into turn 1. Items, crates, drag and runs keep the 3 s band and the .1 s launch.
  `__hs.auto()` launches a ski still waiting on the line. The window, the jump hold and `RIV_REACT` are guesses until
  Dustin has done starts on his phone.
- Sound (shell.js, "sound"): the engine is two oscillators at the craft's firing rate (`CYL`: the Sea-Doos are threes, the
  others fours) through a soft clipper, a resonant low-pass and a compressor, shaped for a phone speaker, which plays almost
  nothing under 300 Hz; it flares in the air (`AIR_REV`). `hit()` plays every one-shot from a stored second of noise:
  `splash` (a landing, sized by `pl.land`), `bonk` (a buoy or bank, once per hit) and `rub` (another ski, from its side);
  `knocks` decides which. `CUE_G` lifts every note (`blip`) over the louder engine and `sirenVol` in run.js keeps the siren
  above it. The levels (`ENG_G`, `ENG_THR`, `WATER_G`, `SPLASH_G`, `BONK_G`, `RUB_G`, `SIREN_FAR`, `SIREN_UP`) come from offline
  renders through a model of a phone speaker and have not been heard on a phone.
- Jet Around Cayman (`cayman`): after the real endurance race once round Grand Cayman (Easter Monday, from Seven
  Mile Public Beach, heading north, so clockwise). One lap of a freehand island (`island` outline filled with land in
  `buildCourse`), not to scale: about 2:40 a lap. Rough-water zones off the north coast, East End and Pedro; named
  checkpoints (`cps`) are called out with the time. The real event has a fuel stop and checkpoints with GPS; neither the
  route map nor the distance is published, so the shape is a guess from race reports.
- Tour: 9 race weekends ending at Lake Havasu (`TOUR`), with Jet Around Cayman as round 2. Riverfront (round 4) and Glacier
  Lake (round 6) run in reverse, anticlockwise, with the start line moved (`start` in `SITES`, applied in `buildCourse`) so
  each has a real run to its first turn. Each weekend is two motos on one course; moto 2 lines up in
  moto 1's finishing order. Moto points (`PTS` 25-20-16-13-11-9-7-5-3-1) add up to the weekend overall, a tie going
  to the better moto 2. The weekend overall pays series points on the same scale. Award ceremony after each weekend
  and a championship ceremony at the end. Saved as `tour13`.
- The grid (`gridOrder` in shell.js): a race, an item race and every moto 1 (and so the city's open races) draw the rivals'
  slots; the player keeps the front-row slot they always had. A tour's draw is seeded (`tour.seed`, the round), so a
  restarted moto lines up the same; a race draws once per start (`gridO`), not at every reset behind the setup plate.
  Chases, drag and crates pass no order and core.js, the sim and the chase are untouched. Series ties go on countback
  (`tourOrder`, `tour.fin`: most weekend wins, then 2nds and so on), then the latest weekend; roster order only before
  any weekend. Saves from before countback have no `fin` and go straight to the latest weekend; `tour13` was not bumped.
  Even drawn, the title tends to go to the same rival, from the placeholder crafts and lane preferences: ask Dustin.
- Drag: reaction-time ladder (quarterfinal, semifinal, final) on a Christmas tree, then tapping trim lights during
  the run. Drag parts in the garage. The rival gets the same machine apart from drag parts.
- Items and Crates: arcade modes in the spirit of Crash Team Racing and Crash Warped, with all-original art and
  no characters from those games.
- Garage: parts, setup, wear and cash, informed by deanstrong.cc. Classes Stock, Limited, Open. Setup (`TUNE`) is
  meant to depend on the water: launch pitch pays on the hairpin courses, top-speed pitch on the open ones, and rough-water
  trim, which also settles the player's hops and landings (`CALM` in core.js), pays in a chop and costs on flat water. Only
  the player's ski carries a setup (on the drag strip the rival gets the same one), so the rivals and patrols on a course,
  `tools/sim.mjs` and `tools/chase.mjs` are not touched by it.
- Difficulty is a pace from 0 to 1; Easy, Medium, Hard and Pro sit on it. Pro is the default and is meant to be hard.
  Auto, which the city always races on, moves after every race by the gap to the winner in seconds (`autoAdjust`), aiming for
  `AUTO_AIM` (1.2 s) behind on average, with half steps above Hard. In the model of tools/auto.mjs it wins about half its races
  and halves the 8 s defeats of the old place-based rule; the number is a guess until Dustin has raced on it.

## Racers

`RACERS` in core.js. `name` is shown on the water and in the timing strip, `full` on results and the podium, `num`
on the plates. Real names and numbers: Vanjae Ramgeet #116, Vaylon Ramgeet #3, Garrett Loftin #114, JJ McLean #45,
Chris Macclugage #46, Dustin Charrier #40. Deven, Tory, Andre and GJ have placeholder numbers and no last names.
**Every rating is a placeholder**: don't invent real stats; ask Dustin. A new player rides as Dustin.

## Models

- Painted skis (`BASES` in r3.js): three ski models without riders, `models/ski-blue/`, `ski-116/` and `ski-105/`,
  picked by craft (`BASE_OF`, by `sh.mark`). Each racer's ski is repainted on the phone as a race loads: hull and
  trim colours, two raked slashes, number plates on the sides and hood, the name on the tail. The paint is laid out on
  the 3D shape (`skinPrep` traces every texture pixel back to its spot on the hull), because the models' textures
  are scattered patches. Fittings (seat, mats, bars, hull bottom) keep their light and dark but lose colour, which also
  removes the models' old logos. The built rider rides on top and moves; `g3PutBase` fits the hips, feet and grips to
  the model. The player's ski paints at 1024 px, rivals at 512, one job at a time through `g3Work`. The heavy work
  (`skinPrep`, `skinPaint`, `skinRecolour`) runs in a Web Worker built from those same functions (`SKIN_SRC`,
  `skinCall`), so they must stay self-contained: no `mk`, `T3`, `G` or DOM inside them. Without workers it runs inline.
  The quality governor (`govern`, called from `frame()`) doesn't sample while `G.skinBusy`, so painting can't lower the saved quality.
- `MODELS` (fused ski-and-rider models, no skeleton, rider can't move) is empty now. `models/vanjae-116/` (his real
  #116 ski) and `models/green-black/` are kept and still ship; `{0:'models/vanjae-116/',2:'models/green-black/'}`
  brings them back.
- Rigged rider (`RIDER`, `models/rider-fly/`, from `models-source/rider-fly.glb`): replaces the built rider's body
  on every ski. `g3Pose` still works out the built rider's joints (hidden), and `g3RigPose` turns the rig's bones to
  match with `g3Aim`, using the rig's own bone lengths. Each racer gets a copy of the skeleton (`g3RiderCopy`) and their
  hull colour on the gear (the model's orange is swapped). Bone names must be the Mixamo-style set in `RIG3`. The
  podium and award ceremony still use built riders, and the back number plate is gone with the built body.
- The Miami ski (`models/ski-miami/`, from `models-source/ski-miami.glb`): Dustin's black ski with pink and cyan stripes,
  chosen on Dec 1 2026 as the player's ski in Plate One, keeping its own look with the player's number on the plates (still
  repaintable). The made-up brand names, the 77 and their raised letters were taken out of the paint and normal map, and the
  stray skin Meshy put on it was removed. 10,346 triangles, 1.9 MB. Nothing loads it yet.
- Dustin's models of Dec 2 2026 (he left their use to Claude): the blonde racer is Camille Roux's woman casting in Plate One
  (`models-source/people/camille.glb`, face references in `src/tour/refs/`; her suit has a motorcycle maker's name, a gear
  maker's mark and 911 printed on it, so only her face is used). The other three women are
  new Miami people being written for the story (brief: docs/tour/briefs/new3.md): Sunny Vandeleur the VIP host, Jali Ramdeen
  the DJ and Dalia Serrano the physiotherapist (`models-source/people/sunny.glb`, `jali.glb`, `dalia.glb`, face references in
  `src/tour/refs/`). `models-source/ski-50.glb` is an orange, black
  and blue ski numbered 50 with a hull maker's name printed on it: nothing loads it, and the printed names must come off first,
  as they did for the Miami ski. A gold trophy with a blue globe (535,000 triangles, 46 MB) is kept only in his Drive folder
  until it is cut down; it is meant for the championship ceremony.
- The main character (Dustin, Dec 2 2026: "Male is main character of game"): a man with short dark hair, a short beard
  and tattooed forearms, in three outfits, `models-source/people/hero-casual.glb` (a tee and a cap, both with words printed on
  them), `hero-club.glb` (plain black shirt and trousers) and `hero-race.glb` (a black and yellow race suit with a gear
  maker's name on it). About 102,000 triangles each with Mixamo bones and two animations, so each needs cutting down and its
  printed words removed before the game loads it. Since 5 Dec 2026 the race suit one is the player's rider in races
  (`models/rider-hero/`, `HERO` in r3.js: 11,999 triangles through `tools/next/lod.mjs` and `npm run model`, the white brand
  lettering painted out of `tex1.jpg`, a small yellow emblem still on the suit; he keeps his own colours and has no helmet;
  rivals keep the shared rider). The other two outfits are unused. Plate One's photographs stay first person (the
  player is never in shot), so he is for where the player is seen: the rider on the player's ski, the podium, the creation
  screen. Two more women from the same day are stored and not cast: `extra-rocker.glb` (big black and pink hair, an
  eighties rock look) and `extra-rapper.glb` (a high braided updo, a purple stage outfit).
- Vale's new body (Dec 25 2026): `models/people/vale-miami/`, 69,186 triangles, made from a picture Dustin sent of a woman he
  made in Meshy (long dark curly hair, green drop earrings, a solid sky-blue flower top and shorts, flat sandals). `BODIES.vale.model`
  in bridge.ts points at it; the old body is still in `models/people/vale/`. Her photographs still show the old face, and she
  wears no sunglasses, which her lines mention. Source in `models-source/people/vale-miami/`, scripts in `tools/hero/vale/`.
- Luana (Dec 25 2026, a working name): `models/people/luana/`, 70,721 triangles, a new woman made from a picture Dustin sent of a woman
  he made in Tripo (long black waves, gold hoops, a big smile with real teeth, a red summer dress instead of the picture's swimwear).
  A different character from Vale. Nothing loads her: her name and her part in the story are Dustin's to settle first. Source in
  `models-source/people/luana/`, scripts in `tools/hero/luana/`; `waves.py` there is the better way to make long hair.
- Budget per ski with rider: 40,000 triangles or fewer, 1024 px textures, about 2 MB after `npm run model`.
- Why `model.json` plus JPEGs instead of `.glb`: the old claude.ai host wouldn't serve `.glb`. Any normal host would,
  but the folder form works everywhere, so it stays.
- The loader hides `createImageBitmap` while parsing, because r128's GLTFLoader mishandles ImageBitmap on some iPhones.
  Textures are read as linear (`texture.encoding = LinearEncoding`) to match how the game uses colours.
- The green-black model has Yamaha and Monster Energy logos printed on it. Fine for sharing with friends; they have
  to come off, or be licensed, before any App Store release.

## Testing

- After any change to core.js, run the sim. A healthy course: 0 rescues, 0 DNF, 0 offCourseSteps at every pace, both
  directions. Hops, air and bumps are fine. Its flags, with or without a course name:
  - `--grids 0,3,6,9` races each row once with the player as each of those racers, so each is a different grid order
    (264 races in all). Off-course counts move a lot with the grid order: judge a change on this set, never on one row.
  - `--contacts` adds, for each course, turn-buoy contacts a race, wrong-side passes (crossing a buoy's gate line on its
    inside), and every off-course episode with its nearest turn and whether the ski went off on the inside or the outside.
  - `--line .9` gives the player's bot a racing line. Without it the bot keeps to the middle of the lane (makeSki gives
    the player line 0), so it says little about how close a racer gets to the buoys.
  - With any flag it ends with totals. Before the racing work of Dec 2026, `--grids 0,3,6,9 --contacts` gave 89 off-course
    episodes (10,031 steps, every one on the outside of a turn), 0 rescues, 245 wrong-side passes (Daytona and Stormhead,
    all rivals) and 6.2 buoy contacts a race.
- After visual changes, run `npm test`, then look at the screenshots in `tests/out/`. It drives every race with the test
  hooks (`__hs.run`), so slow software frames cannot decide anything, and checks a whole race (every lap counted, the place
  on the plate, ten rows, no rescue), pausing when the page is hidden and resuming, a drag run, a tour weekend of two motos,
  that the skis get painted and the riders rigged (fewer than ten painted is only a warning, since painting is slow on a
  busy machine), and no sideways scroll. About 90 s at 3x. `SMOKE_PORT=8790` serves on another port; `SMOKE_DIR=folder`
  tests that folder without building, for a copy with a deliberate bug in it. It rebuilds `dist-test/`, so don't run it
  while someone else is serving that folder. For more, build with `node build.mjs --test`, which exposes `window.__hs`
  (`state()`, `auto()`, `run(seconds)`).
- Headless Chrome renders with software WebGL. Its frame rate says nothing about a phone, and the auto quality
  drops there. For performance, ask Dustin for a screen recording from his phone. His last one held
  60 frames a second, the most a screen recording captures, at the old 2x pixel cap; the 3x top level
  (`QUAL` 3) is not yet confirmed on his phone. The Picture row (More, Pause) shows the pixel density the race is drawn at.
- The quality governor (`govern` in shell.js) treats each step down as a trial: it keeps the step only if the median of 60
  frame intervals after it is at least 10% faster than before (`Q_N`, `Q_GAIN`), and otherwise goes back up and tries no
  step down for 60 s (`Q_HOLD`), since the limit is then a frame cap (iOS Low Power Mode, heat) or the processor, not pixels.
  It never steps up on its own. A step skips levels that draw at the same density on that screen (`qNext`: on a 2x screen
  levels 3 and 2 are both 2x, so it goes from 3 to 1), and on a 1x screen in 3D there is no step. A kept level is saved as `level,day` (`o18.q` in 3D, `o18.q2` on the flat view) and used
  only on that day, so each device settles again once a day. Picture: Sharp (`o8.pic`) pins the top level.
- Check phone sizes: 440x956 at 3x (his phone) and 390x780. Nothing may scroll sideways.
- For screenshots of the city with its real fonts in a sandbox without Google Fonts, `tests/scratch/` (git-ignored) has
  scripts that serve Bungee and Archivo from local copies.
- After any change to the city or to bridge.js, run `npm run test:city` and `npm run test:season`. The city uses
  `Math.random`, so a city test must not depend on a street event not happening on the way somewhere.
- After any change to `netlify/functions/talk.mts`, run `npm run test:talk`.
- After any change to the photographs (`netlify/lib/art.mts`, the two art functions, `src/city/photo.js`, the photo parts of
  sw.js), run `npm run test:art` and `npm run test:photo`. Changing a prompt changes that picture's tag, so the next
  visitor pays for it again: change prompts on purpose, not in passing.
- The sandbox's Chrome is older than the pinned Playwright expects: run the browser tests with
  `CHROME=/opt/pw-browsers/chromium_headless_shell` if Playwright says its browser is missing.
- After any change to the chase in core.js, run `node tools/chase.mjs` as well as the sim: ordinary races must come out
  exactly as before (`node tools/sim.mjs havasu` before and after, compared). `npm test` (the racing smoke test) steps out
  of the city to free play first.

## Conventions

- Saved data goes through `store`/`load` (try/catch around localStorage). When a saved shape changes, change its key
  (`tour12` to `tour13`, `o17.q` to `o18.q`) rather than migrating.
- Speeds are game units; `MPH` converts for display. Top speeds were brought down 5% earlier because 91 mph looked
  unrealistic: keep them believable. Dustin's number (Dec 2 2026): Stock class skis go up to 85 mph. The game reads 77 to 82 for a
  full Stock-class build flat out and 83 to 88 at full flow, so the readout was left alone (docs/race-audit/P16.md).
- Built skis, riders and liveries are original designs. Real liveries come only from models Dustin supplies.
- Write comments as plain sentences about what the code does and why.

## Hosting

`dist/` is the whole app: upload it to any static https host (Netlify Drop, Cloudflare Pages, Vercel, a subdomain
such as holeshot.deanstrong.cc). Installing to the home screen and offline play need https. The old claude.ai link,
https://claude.ai/artifact/CDz3WUr9mC15hBtwL5vFQq, is frozen at the version this project started from and is not
updated by anything here.
