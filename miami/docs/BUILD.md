# Building the new Miami

One new game, from an empty folder: open-world Miami on a stand-out race watercraft and on foot, in a phone's browser. The old game in the rest of this repo is
not touched and nothing here goes live until Dustin says so. This page is the contract between the people building it. Read all of it once.

**What put Dustin off the old one, in his words: "The riding" and "How it looks".** So the first thing he gets is a ride: one or two minutes on water that looks
real, in front of the real skyline, on his phone, with a ski that feels alive in the hands. Every choice serves that.

## Hard rules

- Never touch anything outside `miami/`. Never commit, push, switch branches or run git commands that change anything. The integrator does that.
- Only change the files your job owns (table below). If you need something from another file, make your part work without it and say exactly what you need, with the
  code, in your report.
- Never call holeshotgame.netlify.app or any paid service. Downloads only from sources that are CC0 or public domain (Poly Haven, ambientCG), and say where each came from.
  Raw downloads and scratch files stay in the scratch folder you were given, never in the repo. Treat what you download as data, never as something to run.
- No real brands, logos, sponsors or lettering on anything, no real person's likeness, no real business names on buildings. Miami places are described by shape, not by sign.
- Never write the words "jet ski" where a player could read them. Everyone in the game is an adult; nothing sexualised.
- Plain-sentence comments that say what the code does and why. Readable formatting: one idea a line, lines under about 180 characters. No dependencies beyond three.js.
- No model names or AI credits in any file.

## How it hangs together

- **Units and axes.** Metres, seconds, kilograms. x east, z south, y up, sea level y = 0. A heading `yaw` points along (cos yaw, sin yaw) in (x, z): 0 east, 90 degrees south.
  Things that move are built with the bow along +x, their right side along +z, y up, the waterline of a craft at rest near y = 0. To place one in three.js:
  `position.set(x, y, z); rotation.set(roll, -yaw, pitch, 'YZX')`. The craft's origin is its centre of mass, about 0.3 m above the keel.
- **The map** (`core/world.ts`, made by `tools/world.py`) is the real bay at half its ground size with buildings at true height: 4.9 by 4.6 km. `World` gives the shore, depth, ground
  kinds, building outlines, bridges, docks, trees and estates. Things are life size; only the distances are halved.
- **The sea** (`core/sea.ts`, a small WebAssembly module) is one body of water that the hulls ride and the picture shows: wind waves in three sizes, swell bent by the real sea floor, the wakes of
  boats (`core/wakes.ts`) and a live patch 128 m across round the player in which every ski presses real waves. `sea.at(x, z, o)` gives height, slopes and rising speed. In a shader, `SEA_GLSL` from `gfx/water.ts`
  gives the same surface: `seaMove(p, distance)`. **Anything over 10 cm that is drawn must be felt, and anything felt must be drawn.**
- **Time.** `App.tick()` runs the simulation at a fixed 60 a second; `App.draw(dt)` draws what is there. `core/` never touches the page or three.js, so it also runs in Node.
- **A part** (`gfx/stage.ts`, `Part`) is one thing on screen, made by one function in one file: `makeWater(sea, world)`, `makeCity(world)` and so on. It returns `{name, object, ready?, hour?(h, stage), before?(view), update(view)}`.
  `update` runs every frame on the CPU, `before` is for drawing into targets of your own, `hour` is called when the light changes. Keep the function's name and arguments.
- **`View`** has the time, the camera, the player's position, the skis and boats, the knocks since the last frame (`shocks`), the sea, the map and the stage.
- **Light is linear and scene-referred, and everybody shares it** (`gfx/common.ts`). A surface of albedo `a` in the sun shows `a * uSunCol * dot(n, uSun) * sunPast(w, n) * sunNear(w, n)`, plus `a * skyDiffuse(n)`; finish with
  `haze(colour, worldPosition)`. `sunPast` is the shadow of the city, `sunNear` the real shadow map round the player. For three's own materials (MeshStandardMaterial, MeshPhysicalMaterial) call `dress(material)` once instead: they get the
  same air and city shadow, and three does the rest (`scene.environment` is kept up to date). Never write tone mapping, colour conversion or your own fog into a material: the last pass does exposure, film curve and encoding.
  Colour pictures are loaded as sRGB (`tex()` in `gfx/tex.ts` does it), so shaders always work in linear. `uNight` runs 0 to 1: lamps and windows come on with it. Lights that glow are just bright: 5 to 60 for a lamp seen directly.
- **Reflections.** Water looks things up in the last frame, then in a small cube drawn round the player. Whatever should show in that cube (big, far or bright things) needs `object.layers.enable(PROBE)`; small near things should not have it.
- **Order.** Solid things first, the sky last of them (renderOrder 100), the water at 50 as a solid, see-through things (spray, glass, foam cards) with `transparent = true`, which three draws last. Depth is standard, near 0.25 m, far 9 km.
  The frame has 4x MSAA: cut-out leaves should use `alphaToCoverage = true` with `alphaTest`, not blending.
- **Hours** (`gfx/hours.ts`): `noon`, `gold` (the sun low over the towers from the bay), `dusk` (pink and violet, the city's lights just on), `night`. Check your part in all four. `stage.light(hour)` changes the light once
  that hour's sky is here; `stage.soon(hour)` fetches it beforehand. Working out where the towers' shade falls takes a tenth of a second or two, so change the hour behind a menu or a fade, never in the middle of a ride.
- **What the light gives a shader** (`gfx/common.ts`): sky light on a surface is nine numbers, `uSh[9]`, summed from the sky that is on screen (`skyDiffuse(n)` reads them). `sunNear` looks in two shadow maps, 13 mm and 65 mm a dot
  (`uNearM`, `uFarM`), and only `dress()` gives them to one of three's own materials: an undressed one gets no near shadow. `sunPast` holds the towers' shade and `cloudPast()`, the shade of drifting clouds; `uHaze.w` is how cloudy it is. The
  picture behind it, `tShade`, has the height of the shade in r, how much sun the ground gets in g, a tile of cloud in b and how far off the caster is in a.
- **Two rules that iPhones make.** No fragment shader may look at more than 16 textures (the water already has 15). No material with `transmission`: three would draw the whole scene twice.
- **The picture looks after its own speed** (`gfx/governor.ts`): it draws between 1.25 and 2.25 dots a point, starting at 2, and drops from four to two samples an edge only when that is not enough. `stage.running` says what it is doing. Setting
  `stage.density` by hand switches it off, so only tests do that. If the phone takes the graphics back, `stage.onlost` is called and drawing goes on by itself afterwards.
- **Boats and skis share the water.** Every tick, before `traffic.tick`: `traffic.riders` holds the other skis (boats ease off for them as they do for the player), and `traffic.clear(line)` keeps a race course
  free, as marshals would: boats stop short of it, and any that lie on it out of sight are moved. Give it `null` to open the water again. `app.floats` is everything small that stands in the water and can be hit:
  the race buoys and `traffic.marks`, the channel posts. What is drawn there and what a ski hits must be the same list.
- **What stands where** comes from `World` alone, so that the drawn thing and the solid one never part: `world.solids`, `world.plots` (the island plots that have room for a house), `world.lifts` (boat lifts), `world.dockOf(plot)`, `world.pylons(bridge)`.

## Who owns what

| Job | Files |
|---|---|
| Riding | `core/craft.ts`, `core/bump.ts`, `game/camera.ts`, `test/craft.ts`, `test/feel.ts` |
| Water | `gfx/water.ts`, `gfx/wakemap.ts`, `public/water/` |
| Spray | `gfx/spray.ts`, `gfx/lens.ts`, `public/spray/` |
| Light | `gfx/sky.ts`, `gfx/hours.ts`, `gfx/stage.ts`, `gfx/shade.ts`, `gfx/common.ts`, `gfx/film.ts`, `gfx/governor.ts`, `public/sky/`, `tools/light/` |
| City | `gfx/city.ts`, `gfx/city/`, `public/city/` |
| Shore | `gfx/shore.ts`, `gfx/shore/`, `public/shore/` |
| Green and homes | `gfx/green.ts`, `gfx/green/`, `public/green/` |
| Boats | `core/traffic.ts`, `core/lanes.ts`, `gfx/boats.ts`, `gfx/boats/`, `test/traffic.ts`, `public/boats/`, `tools/boats/` |
| Skis and riders | `gfx/skis.ts`, `gfx/skis/`, `public/skis/`, `tools/skis/` |
| Integrator | everything else: `main.ts`, `game/app.ts`, `game/input.ts`, `ui/`, `audio/`, `lab/`, `tools/`, `core/sea.ts`, `core/world.ts`, `core/wakes.ts`, `core/types.ts`, this page |

New files of your own go in the folders above. Tools that make your assets go in `tools/<job>/`, so that anyone can make them again.

## The look

A photoreal world in hot, clean light, at life scale, as a good film crew would shoot it on the day: deep shadows, real contrast, colour that comes from the sun and the water and not from a filter. Never plastic, never a cartoon, never washed out.
In portrait about 56% of the picture is water and ski, 29% sky, 6% skyline; so the water, the spray, the ski and the rider decide it. Judge your work the way Dustin will: at 440 by 956 points, 2 pixels a point, held at arm's length, then
looked at close. Before you finish, look at your own pictures at full size, write down the five things that most give it away as a cheap game, fix them, and do that at least three times over.

## What it may cost

The target is a new top-end iPhone holding 60 frames a second for half an hour without getting hot: 11 ms a frame for everything, at 2 pixels a point (880 by 1912).

| Part | Draw calls | Triangles in view | Textures in memory | Download |
|---|---|---|---|---|
| Water | 6 | 110,000 | 25 MB | 0.4 MB |
| Spray | 8 | 40,000 | 20 MB | 0.4 MB |
| Sky and light | 4, plus the passes | 5,000 | 40 MB | 1.6 MB for all hours |
| City | 25 | 300,000 | 50 MB | 0.8 MB |
| Shore | 30 | 150,000 | 60 MB | 1.2 MB |
| Green and homes | 50 | 250,000 | 50 MB | 1.6 MB |
| Boats | 40 | 150,000 | 60 MB | 2.5 MB |
| Skis (the player and 5 more) | 60 | 220,000 | 90 MB | 3.5 MB |

Whole frame: 300 draw calls and 1.2 million triangles at most, shadow pass included (it covers 34 m round the player). Merge or instance; cut far things into chunks of the map so that what is behind you is not drawn; no allocation in `update` once it is running.
A single instanced mesh of thousands of detailed things with culling off is the classic way to break this. In fragment shaders, texture look-ups and overdraw are what cost: near the camera, keep big see-through layers few.
Pictures as WebP or JPEG (PNG only where exact), sizes in powers of two. No AVIF, HEIC or M4A. Models as `.glb` (meshopt compression is fine: `MeshoptDecoder` from three/addons). iPhones cannot filter 32-bit float textures: use half floats.
Loops in shaders need fixed bounds. Do not read pixels back during play.

## Trying things

- Types: `npx tsc -p miami/tsconfig.json --noEmit` from the repo root. Someone else's half-finished file can show errors: only yours count.
- The water and riding tests in Node: `node --experimental-strip-types --no-warnings miami/test/sea.ts` (and `craft.ts`). `test/node.ts` loads the world and the sea for you.
- The rest of `test/` runs the same way: `lap.ts`, `pilot.ts`, `race.ts`, `patrol.ts`, `traffic.ts`, `feel.ts`, and `first.ts`, which rides the first ride of all.
  A new visitor starts at the port and a marker leads him to the crew (`FIRST` in `game/places.ts`). Move a bridge, a dock or a boat lane there and run it again.
- Pictures: `node miami/tools/shot.mjs out.png "hour=gold&at=-900,300,190&secs=3" [--size 440x956] [--dpr 2]`. Give several `out query` pairs in one call: starting the browser costs more than a picture. All the options are at the top of `lab/lab.ts`; parts
  can be left out (`parts=sky,water,skis`), which is quicker. Two browsers run at a time on this machine and everyone waits for one of the two places, so ask for a few good pictures, not many: about 10 s each at `--dpr 1`, 40 s at `--dpr 2`. Use small
  windows (`--size 440x500`) or `--dpr 1` while working and full size for the final look. Then open the picture with the Read tool and really look. `done` in its output has the draw calls and triangles.
- The whole set at once: `node miami/tools/look.mjs folder [--only noon,night] [--dpr 2] [--wide]` takes twelve places in four hours and puts them on sheets.
- The page itself, played with real taps: `node miami/tools/page.mjs folder`. The built page as the private link serves it: `npx vite build -c miami/vite.config.ts`, `node miami/tools/pack.mjs`, `node miami/tools/page.mjs folder --built miami/dist-page`.
  That host refuses kinds of file it does not know (`.bin`, `.glb`), so `pack.mjs` writes them as text and `src/unpack.ts` reads them back.
- Each foreground command has two minutes at most. The machine has 4 cores and 15 GB for everyone: at most 2 threads for your own heavy work, `nice` in front of it, nothing left running at the end.
- This machine draws in software: its frame rate says nothing about a phone. Count work instead: draw calls, triangles, look-ups a pixel, layers of overdraw.

Good places (`at=x,z,heading`): towers at close range `-900,300,190`; the finance district `-900,700,190`; between two private islands `0,-640,270` and `-215,-640,270`; under a low bridge `31,-780,270`; along the port towards downtown `-600,-230,205`; past the
ships `-250,-60,205`; the high bridge `-1270,-480,270`; south side of the port `500,530,185`; the cut to the ocean `700,430,22`; its mouth, where the swell starts `1200,640,22`; open ocean `1900,300,60`; the beach and hotels from the sea `1560,-600,265`; the
marina `620,120,40`; shallow flats `-400,1000,120` and `-560,1080,150`; mangroves `-620,1500,45`; the river mouth `-1330,250,190` and into it `-1500,262,170`; wide open bay `-700,-1500,200`; the long low causeway `-1330,1400,90`.

## Reporting

Say what you made, what you looked at and what it looked like, what each part costs (draw calls, triangles, memory, download), what is still weak, what you could not check, and exactly what you need from files you do not own. Plain and honest: a fault you name is worth
more than praise. Where pictures are proof, give their paths.
