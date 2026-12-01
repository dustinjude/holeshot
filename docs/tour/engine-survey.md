# Holeshot Tour: reuse map and technical starting point

Repo `/home/user/holeshot`, HEAD `1f1a19f`, 2026-12-01. This document combines five read-only reports (city.js core, the screens, the story system, the photo pipeline, the racing bridge) with my own spot checks of the code (§14). Nothing was edited, built or run.

## 0. The game in one paragraph, and the calls this plan makes

The player is a pro jet ski racer based in Miami. A season is a calendar of legs:

- **A Miami leg** is home life.
- **A race leg** is a week in a real town with its own invented locals and storylines. It ends in a two-moto race weekend on the existing engine.

Invented rival pros travel with the player, and their arcs react to results. Every interaction with a person plays as a full-screen cutscene, and every panel is a photograph made by the existing pipeline.

Where the reports disagree, this plan settles the question as follows. Dustin's calls are listed in §12.

| # | Question | Settled as | Why |
|---|---|---|---|
| D1 | Where the code lives | A new closure, `src/tour/`, built to `dist/js/tour.js`. `src/game` stays the one racing engine. `src/city` and `src/vegas` are frozen as a quarry and leave the root build. | About 60% of the city code is one city's stories written as code. The reusable parts are better copied and cleaned than shared behind flags like `inVegas`. |
| D2 | Ids | Person ids match `^[a-z][a-z0-9]{1,9}$` and are unique across all packs. Place ids match the same pattern and are unique within a pack. Pack codes match `[a-z]{2,3}`. Person and place ids contain no `-`, `_` or `:`. The person's city is a field (`c`), not part of the id. | The story report's `hav_rita` fails the art key rule `^[a-z0-9-]{3,24}$` (photo.js L23, L36). The screens report's `dy-mae` breaks code that splits keys on `-` (`artLabel`). |
| D3 | Week shape | A race leg is 7 days. Day 1 is arrival, days 1–5 are town life, day 6 is practice, and day 7 is the race weekend (moto 1, pits, moto 2, podium). Travel happens overnight. A Miami leg is data (`days`, no race). | This fits the existing weekly rent cadence (`rentDay`), and the two motos already run inside one `HS.open`. |
| D4 | Field | Ten riders per round: the player, five other fully named real riders, three invented regulars and one invented wildcard per town (racing report §2). The engine can also run an invented-only field from data. | This keeps the real roster on the water (CLAUDE.md) without giving real people storylines. Dustin decides (§12). |
| D5 | Talking | Every interaction runs through `cut()`. Everyday conversation pictures come from per-person "coverage kits" (§8.2), not a picture per line. | Story report §2.7–2.8. This keeps the picture bill bounded. |
| D6 | Picture shape | 3:4 portrait for places, kits and panels; 1:1 for portraits. Decided before the first paid picture. | A 3:4 picture at 440 px wide is 587 px tall, which leaves about 370 px of a 956 px screen for the slate, the words and the choices. Today `Spec.ar` allows only `"16:9" \| "1:1"` (art.mts L27), and changing the ratio later re-tags every picture. |
| D7 | Picture store | A new Blobs store `tour-art`, a new `VER`, and no `LEGACY_SCENE_SUFFIX` or `vegasText`. | Tags start clean, and the manifest stops listing the old city's blobs. |
| D8 | Faces | One generated `-flat` anchor portrait per person, approved and pinned. The same picture is the face in the UI and the reference in every picture. No static `cast-portraits`. | Today the face badge (`photoFace`, photo.js L192–196) and the face in a cutscene are different images. |
| D9 | Content delivery | One JSON pack per town plus a shared pack. A pack is fetched on arrival, and the service worker precaches them all. | One city's lines are already 1.7 MB inlined; ten towns can't all be inlined. |
| D10 | Crime and heat | Left out of the first build. The racing side's `run` mode stays available for a story beat later. | The first build stays about racing and people. street.js and getaway.js are the most city-bound code. |
| D11 | Save | A new key, `tour1`. The racing side saves under the prefix `pro.` (`pro.ptour1`, `pro.garage1`). The cloud backup adapts `netlify/server/index.ts` to `/api/tour-life`. | Project convention: change the key instead of migrating. |

## 1. How the pieces fit

```
 index.html   #tour host (a shadow root filled from tour.html and tour.css)
 dist/js/game.js   the racing engine (src/game/*); exposes window.HS  <-----------+
 dist/js/tour.js   the story kernel (src/tour/*.js joined at //@ lines)           |  HS.open, reports,
 dist/packs/tr.json, mia.json, dab.json, ...   fetched by road.js                 |  standings
                                                                                   |
 tour.js: kernel - clock - people - texts - events - folk (when/fx) - cut - photo - ui - map
          + road (calendar, packs, travel, away rules) - race (weekend, results) - rivals - clout - aims - talk
 netlify: lib/art.mts (catalog from lib/catalog/*.json) - artmake - art-fill (picks by city) - talk (cast per pack)
          - server (cloud save)
```

## 2. Module list

### 2.1 Story side: `src/tour/` (one closure, built to `dist/js/tour.js`)

Verdicts: **Lift** means copy as is; **Adapt** means copy and change; **Write** means new code.

| New file | Taken from | Verdict | What changes |
|---|---|---|---|
| `tour.js` (kernel) | city.js L6–10, 12, 51, 65–72, 89–108, 599–651 | Adapt | **Drop:** `inVegas`/`lifeKey` (L11), the `//@residency` join (L36–37), `#free`, `data-drive` and the getaway keys (L609–638), and the `S.w.owed` refund (L642). New save key `tour1`. **`draw()` (L94–102):** takes `who` and `bg` explicitly; `cineOf`/`whoOf` no longer guess them from the title. **`render()` (L599–606):** splits each `S.pend` entry at the first `:` only. L600 splits on every `:` today. |
| `clock.js` | city.js L116–169 | Adapt | **Keep:** `tick`, `dawn`, `morning`, the per-person loop (L130–137), the finale (L148) and the recap (L150). **Replace:** L118–129 and L138–147 (dated quests, income, Sal's loan, the eviction couch) with `DAY_HOOKS` and `MORNING_HOOKS` registries; `streetMorning` becomes one such hook. **Change:** the per-person loop runs only for people in town (§5.5). |
| `people.js` | city.js L52 (`mkp`), L75–86, L214–246 | Lift and adapt | **Keep:** `mkp` whole. **Change:** `gone(k)` (L85) becomes `S.gone[k]`; `STRAIGHT`/`STREETP` (L47) become a `side` field on each person; `TIES` (L38–46) comes from the packs; `hang()` (L214–223) becomes a cutscene (§5.4). **Drop:** the Kowalski case in `talk` (L237). |
| `texts.js` | city.js L152–160, L199–212; folk.js L235–240 | Lift | **Change:** `ASK` comes from data only, so the 14 coded texts (L171–198) go. Each `need` carries its place (`at`), replacing `NEEDAT` (ui.js L93). `morning()` skips texts whose `need` can't be met in this town. |
| `events.js` | city.js L516–523 (`ask`, `nag`, `dump`), `EV.finale`; folk.js L191 (`EV.beat`) | Lift | **Drop:** the story events at L524–551. **New:** `arrive`, `leave`, `raceday`, `between`, `post`, `rivals`, `call`. |
| `folk.js` | folk.js L10–255 | Lift and extend | **Indexes:** `packIn(c)` rebuilds `LN`, `BEAT`, `PICNAME` and the pack's `ASK` entries. **Trim** the `when` keys that only mean something in the old city: `gar car chop piece kowGone dexDead nurse dove v pad mwins bribes q`. **Add:** the tour conditions (§5.2) and effects (§5.3), `var`/`pri` groups, `ev` kinds, `acts`, `calls`, `react`, `{x,at,when}` greetings, chat `scene`, and branch `m`. **`choiceOf` (L109):** reactions always play through `cut()`. **`streetPick` (L245):** reads `LN["street/"+S.c]`; the five coded `STREET` events (city.js L487–515) go. |
| `cut.js` | cut.js L10–155 (`artMay`, `picHTML`, `picLate`, `cineHead`, `panelText`, `cut`) | Adapt | **Drop:** `CINE` (L159–168). **Data:** `SETS` (L9) comes from the travel sets plus the pack's own; `@role` is resolved before lookup. **Pictures:** requested at 3:4 (L109 and L124 ask for 960×540 today), and the establishing shot `alt` also shows in full-screen mode (L107 hides it). **Speed:** `artMay` uses a Set instead of `ART.rest.includes`. |
| `photo.js` | photo.js nearly whole | Adapt | **`SITTERS` (L18):** from the loaded packs. **Key rules (L23, L36):** unchanged, `^[a-z0-9-]{3,24}$`. **`sceneKeys`/`photoPick` (L143–166):** read each place's `dim` and event variants from data. **`photoFace` (L192–196):** serves the pinned anchor in the right mood, never `cast-portraits`. **`artLabel`/`photoWall` (L224–240):** read a label table from the pack instead of splitting keys. **`artFrame` (L211–218):** asks only for this town, the shared pack and Miami faces in the phone, plus the next town's places from day 5. **`photoCard` (L241–250):** counts per pack. |
| `ui.js` | ui.js L44–92 (`present`, `moodOf`, `snap`, `deltas`, `toast`, `sfx`), L99–160 (`beatsSoon`, `goals`), L164–329 (views, phone, recap, `tab`) | Adapt | **Schedules:** `SCHED` (L8–42) and its JS rules go; schedules become data (§3.4). **Guards:** `where`, `present` and `usual` (L43–47) check `inTown`; `usual` no longer throws when someone has no schedule here. **Drop:** the nudges (L137–151), the Kowalski and Dex rows (L246–247), `WHOT` (L328) and Bank's duplicate income formula (L292). **Tabs:** Here, Map, Tour, People, You. **Here:** the scene box becomes a 3:4 picture. **People:** grouped as this town, on tour, Miami, earlier stops. **`goals()`:** reads a per-render cache instead of calling `A()` for every place (L129–132). |
| `map.js` | the idea of art.js L406–465; ui.js L203–240 | Write | **Town level:** drawn from the `map` spec in `city.json`. The viewBox stays 400 wide so the overlay maths holds, and `travel()` takes its rows and columns from the spec instead of literal arrays (ui.js L230). **Tour level:** a vertical route of legs with results. |
| `faces.js` | art.js `face()` (L100) and `FACE` | Adapt | Drawn faces are only the stand-in while a photo is missing. Each person's drawing spec is in their cast entry. An unknown person gets a neutral silhouette, never `FACE.you`. |
| `kinds.js` | art.js `scene()` L197–409, as a pattern | Write | One drawn stand-in per place kind: `hotel`, `bar`, `diner`, `pits`, `beach`, `marina`, `street`, `home`, `office`, plus the travel sets. No hand-drawn place per town. |
| `road.js` | — | Write | The calendar from `tour.json`. Calendar state `S.c`, `S.leg`, `S.wd`. `packIn(c)`/`packOut(c)` (§4). Departure and arrival cutscenes, lodging per town, `inTown(k)`, `@role` resolution, and `legCheck()` at midnight. Miami legs. About 300 lines. |
| `race.js` | city.js L422–459 (`enterRace`, `raceDone`), L481–486 (`PRE`, `cityBack`) | Adapt and write | **Race day:** opens `HS.open({mode:'tour', pits:true, …})`. The `moto` callback queues `EV.between`. `done` books `S.res`, `S.rv`, prize money, sponsors and clips, then queues `post` beats. **Also:** open races and exhibitions in Miami, and drag duels against a rival through `HS.open({mode:'drag', rival})`. **Drop:** Tommy, hot parts, Lucky's and Marcus (L424–447, L460–480). |
| `rivals.js` | — | Write | **Ledger:** `S.rv` holds each rival's rivalry meter and head-to-head record. **Reactions:** `EV.rivals` picks the rival with the biggest swing. **Tour tab:** standings from `HS.standings()`, rival cards, schedule and results, season stakes. **Race options:** `mark` and `form` (§7.3). |
| `clout.js` | hustle.js L6–58 (`clip`, `post`, `SPON`, `sponsorWeek`, `cloutCard`, `cloutDay`) | Adapt | **Sponsors:** paid after each round, not on rent day (L39). **Stunts:** `stunt()` works at any place with the `water` role (L121). **Clips:** from race reports (holeshot, a pass on a rival, a win). **Optional:** Runner (L61–91), and tuning (L94–122) as pit jobs for rival teams. **Drop:** the Hustles tab (L125–139). |
| `aims.js` | life.js L8–66 | Adapt | **Keep:** the mechanism (`aimPick`, `aimCard`, `aimVerdict`, `hap`, `hapOn`, `hapRoll`). **Aims:** Champion, Nemesis, Famous, Home, Paid. **Happenings:** `HAP` comes from each pack. |
| `talk.js` | talk.js whole | Lift | **Request:** the body adds `c` (the pack) and `remote` (a call). **Flags:** `sayFlags` (L11–18) comes from pack data plus tour flags (`leader`, `won_last`, `rival_<id>`). |
| `tap.js` | world.js `tapGame` | Optional lift | Only if a mini-game is wanted, such as a dance floor or a reaction drill at practice. |
| `tour.html`, `tour.css` | city.html, city.css | Adapt | **Add:** `pane-tour`. **Accent:** the literal `#ff3d7f…` colours (css L6, 28, 36, 61, 75, 79, 96, 115, 127, 134, 161) become `var(--accent)`, set from the pack. **Cutscenes:** the cutscene CSS (L214–271) is kept and reshaped to put a 3:4 picture above the words. **Drop:** `.drive-*`, `.cast-frame` and `.tg*` unless those features are lifted. |

About 1,200 lines are lifted: city.js ~250, folk.js ~240, cut.js ~150, ui.js ~250, photo.js ~230, talk.js 54, hustle.js ~40. New code (road.js, race.js, rivals.js, map.js, kinds.js) is roughly 900–1,200 lines.

### 2.2 Racing side: `src/game/`

| File | Change | Rule |
|---|---|---|
| `core.js` | **New after `RACERS` (L19):** `RIVALS` (invented pros, append only), `RIDERS=RACERS.concat(RIVALS)`, `RID` by id, a `real` flag and `rivalCraft(ri)`. **New with them:** `PRO_TOUR`, each stop with its pack code `c`, its `site`, `rev` and `wild`, and `PRO_HOME` for Miami's water. **`makeSki` (L307):** reads `RIDERS`. **`gridUp` (L321):** takes an optional `field`, and an optional `form` clamped to ±0.02 on top speed and skill. **Event hooks:** push to `W.ev` when it exists, in `collide` (L577), on a hard buoy hit (L591), on a bank glance (L602) and in `rescue` (L480). | With `field`, `form` and `W.ev` absent, `node tools/sim.mjs` prints byte-identical output. The field stays exactly 10: `gridUp`'s slots (L322–326) and `PTS` assume it. |
| `shell.js` | **Season:** an `SZ()` object (free play's `tour13` or the pro tour's `ptour1`) replaces `TOUR`/`MOTOS` (L16) everywhere they are used; `zeros()` replaces `RACERS.map(()=>0)`. **Names:** come from `RIDERS[i].full`. **Order:** `tourOrder` (L384) runs over the entrants, with the pro tie-break. **Race:** `reset()` (L199) passes the field; `finish()` (L330) calls `teleReport` after `tourScore` (L246) and fires `HX.moto`. **Pro mode:** Auto pace moves once a weekend (L355); the class tabs (L143) and rival-level buttons (L1098) are locked; `tour.won` replaces `HX.won`. **Names on screen:** `loadSite(i,rv,over)` (L191) takes a display name. | Free play's tour, garage and save keys are unchanged. |
| `bridge.js` | **Add:** the `HS` additions in §7.3. **Remove:** `vegasEdition` (L7) and `cityRival` (L11). **`PKEY` (L8):** uses `HX.prefix`. **`weekendRes` (L63–67):** returns the whole result. **`hsSkip` (L69–76):** weights the order by rating and returns the record it booked. **`hsRetire` (L78–88):** also fires `moto`. | Existing calls keep their shapes. |
| `tele.js` (new) | **Wiring:** inserted at a `//@tele` line in shell.js before `//@run`, with `'tele'` added to build.mjs L20. **What it does:** `teleBegin`, `teleStep` and `teleReport` set timing points at every turn buoy and the line, and record lap times for everyone, the holeshot, passes, lead changes, the fastest lap, the duel and incidents. O(skis) per step. | Runs only when `HX.on`. |
| `r3.js`, `party.js`, `draw.js` | **Lookups:** `RACERS[...]` becomes `RIDERS` (r3.js L1142 and L1275, party.js L87). **Tags:** name tags for marked rivals (draw.js L510–520). | — |
| `run.js` | "Back to the city" (L43) becomes `HX.back`. | — |

### 2.3 Server: `netlify/`

| File | Change |
|---|---|
| `lib/art.mts` | **Keep the machinery (L277–477):** `tagOf`, `make`, locks, strikes, `changeSpent`, `dailyCap`, `makeAll`, `manifest`, `fetchImg`, `imageGenerator`. **Replace the literal tables with a catalog built from `netlify/lib/catalog/*.json` (§8):** `WORLD` (L31), `PLOOK` (L33), `PLACES` (L41–117), `PEOPLE` (L124–161), `CUTLOOK` (L174), `TALK` (L187–219), `vegasLocations` (L221–235) and the show shots (L249–254). **Remove:** `vegasText` (L275) and its import (L23), and `LEGACY_SCENE_SUFFIX` (L177). **Change:** `Spec.ar` adds `"3:4"`; `person()` (L255) names each reference and dresses them by `wear`; the cap of 3 references (L259) rises only to what the spike in §10 R2 shows works. New store name, new `VER`. |
| `functions/art.mts` | `GET /api/art?c=<pack>` lists only `img/<pack>-`, `img/tr-` and `img/mia-` and returns those keys. It writes `want/<pack>` at most every 10 minutes. |
| `functions/art-fill.mts` | **`nextPhoto` (lib L386–399) order:** recent `want/*` first, then the calendar, then the tier (§8.5). **Pins:** never makes a picture whose references aren't pinned. **Own share:** `HS_ART_FILL` (for example 100 of the 150 a day), so players' on-screen requests always have room. **Drop:** the hard-coded Vesper list (L392). |
| `functions/artmake.mts` | Unchanged except for the key check. |
| `functions/talk.mts` | **Cast and setting:** the cast, `WHERE` and the setting come from a generated `netlify/lib/talkcast.json` per pack. **Request:** accepts `c` and `remote`; the `at` limit rises from 8 characters (L75) to 12; `cold` joins the moods (L54). **Prompt:** rivals know the tour and are visiting this town; the town is real, but every person and business in it is invented. **Drop:** the Vegas branch (L59–60). |
| `server/index.ts`, `database/migrations` | **Copy to:** `/api/tour-life`, with a table `tour_lives` and a cookie `__Host-tour`. **Saved keys:** `tour1` and `holeshot.pro.*`. Its 600 KB limit is enough (§6). |

### 2.4 Build, tools, page

- **`build.mjs`:**
  - Keep the game join (L19–33) and add `tele`.
  - Replace the city join (L37–55) and the Vegas page (L67–78) with a tour join: `src/tour/tour.js` and its `//@` parts, with `tour.css` and `tour.html` going into the page template.
  - Stop copying `cast-references` and `cast-portraits` (L84–85).
  - The service worker's file list (L89–101) then includes the packs, so they are precached.
- **`tools/packs.mjs` (new, imported by the build):**
  - Checks each pack and stamps its pictures, using a generalised `scenePics` (L114–159).
  - Writes `dist/packs/<c>.json` with a content hash `v`, `netlify/lib/catalog/<c>.json` and `netlify/lib/talkcast.json`.
- **`scenePics` changes:**
  - The pack code goes into every key and every entry.
  - `DIM` (L117) and `fromOf` (L118) come from place data.
  - Hashes are 10 hex digits, and a collision fails the build. Today L134–135 overwrite silently.
  - Each entry gets `ord`, the week day its beat opens, which sets fill order.
  - `@role` is resolved before hashing.
  - The "other light" copies (`anytime`, L139–143) are dropped unless a pack asks for them.
- **`tools/pack-check.mjs`** replaces `tools/lines-check.mjs` (§9).
- **`src/index.html`:** the `#city` host becomes `#tour`. Free play stays reachable from You.
- **`src/sw.js`:**
  - The art cache is renamed `tour-art-1`.
  - When a race leg ends, cached pictures whose key starts with that pack's code are deleted, except Miami's and `tr-`.
  - The address pattern at L20 still matches `/api/art/<tag>/<key>`.
- **`package.json`:** the scripts in §9.

### 2.5 Leaves the root build

- `src/city/{city,street,getaway,world,cast-room,art}.js` (the story code), `src/city/lines`, `cast.json`, `portraits` and `references`.
- `src/vegas/*`.
- `build.mjs` L8, L38–42, L67–78 and L84–85.
- `tests/{city,vegas,vegas-save,getaway,nightlife}.mjs`.

Whether The Velvet Mile stays playable at a subpath is Dustin's call (§12). `netlify.toml` currently sends `/classic` to `/` with a 301.

## 3. Data layout

### 3.1 Folders

```
src/tour/packs/
  tour.json        legs, roles, travel sets, skills, sponsors, picture look and rules
  tr/              shared pack: invented rivals and crew who travel
    people.json    cast entries (story side); their racing numbers live in core.js RIVALS
    lines/<id>.json
    sets.json      travel sets: paddock, rig, hotelroom, podium, presser, tech, gate, road
  mia/             Miami, home base (bigger: about 14 places, about 18 locals)
    city.json  people.json  lines/<id>.json  street.json
  dab/ cay/ hou/ chi/ pag/ tah/ scz/ pat/ hav/   one per race town, same shape (about 6 places, about 6 locals)
```

### 3.2 `tour.json`

```js
{ v: 1,
  legs: [
    {c:"mia", days:7},
    {c:"dab", days:7, round:1, purse:1, payout:[2500,1500,1000,800,600,500,400,300,200,100]},
    {c:"cay", days:7, round:2},
    {c:"hou", days:7, round:3},
    {c:"mia", days:4},
    // rounds 4-9: chi, pag, tah, scz, pat, hav, with Miami legs wherever Dustin wants them
    {c:"mia", days:3, epilogue:true}],
  roles: ["stay","pits","eat","bar","beach","water","work","party"],
  skills: ["ride","wrench","charm","fit"],
  look: {place:"…", portrait:"…", cut:"…", eyes:"…", rules:"…"},
  sponsors: {glare:{n:"Glare Optics", terms:{res:5}, pay:300}} }
```

**One source for the racing facts.** The course, direction and wildcard live in core.js `PRO_TOUR`. The checker asserts `PRO_TOUR[round-1].c === leg.c`, and the story reads course names from `HS.calendar()`.

**Courses.** Every town maps to an existing `SITES` course (racing report §3), so the first build needs no new course:

| Pack | Town | Course |
|---|---|---|
| dab | Daytona Beach | daytona |
| cay | Grand Cayman | cayman |
| hou | Houma | bayou |
| chi | Chicago | river |
| pag | Page | redrock |
| tah | South Lake Tahoe | glacier |
| scz | Santa Cruz | stormhead |
| pat | Pattaya | pattaya |
| hav | Lake Havasu City | havasu |

Miami's home water is arena and lagoon (`PRO_HOME`).

### 3.3 `city.json`

```js
{ c:"hav", n:"Lake Havasu City", st:"Arizona", tz:-7, accent:"#e8833a",
  world:"Present-day Lake Havasu City, Arizona, United States: a desert lake town on the Colorado River, …",
  allow:["Lake Havasu","Colorado River"],            // real names that may be said and drawn
  deny:["…real businesses, venues, events…"],        // real names that may not
  places:{
    motel:{n:"(invented name)", s:"motel on the channel", kind:"hotel", roles:["stay"], o:[0,24],
           d:"…", dx:[{when:{raced:true}, d:"…"}], dim:0, owner:"dot", map:[120,300],
           p:"what the photo shows, no people", ev:{party:"what changes for the party picture"}},
    pits:{kind:"pits", roles:["pits"], o:[7,19], venue:true /* … */}},
  sets:{ /* optional backdrops for this town only */ },
  map:{h:710, cols:[0,133,267,400], rows:[150,290,430,570], water:[/*…*/], parks:[/*…*/]},
  haps:{fest:{n:"Boat parade", days:[3], h:[18,23], at:"beach", pull:["dot","rita"], acts:[/*…*/]}},
  nudges:[{when:{wd:1, notmet:"dot"}, x:"Dot runs the motel desk.", go:"motel"}],
  jobs:[{at:"marina", n:"Detail boats", h:[8,12], pay:60, en:-25}] }
```

Rules for every race town:

- It declares every role listed in `tour.json` `roles`, so a rival's schedule and tour-wide beats resolve anywhere.
- Exactly one place has `venue:true`. That is the pits, and it carries the `pits` role.

### 3.4 `people.json`

```js
{ dot:{n:"Dot", g:"she", role:"runs the motel desk", v:"how she talks, for live lines",
       mood:{up:"…", flat:"…", down:"…"}, cold:"…", know:["…","…","…"], treat:["…"], rom:0,
       side:"straight", goneTxt:"",
       sit:{who:"portrait prompt", face:"…", wear:"…"},
       sched:[["motel",6,14,{}], ["bar",20,24,{d:[2,0]}], ["@pits",9,17,{wd:[6,7]}]],
       ties:{rita:2},
       face:{/* drawing spec for the stand-in */}} }
```

- **Schedules.** Each `sched` row is `[place or @role, from, to, rule]`. The rule keys are:
  - `d:[mod,rem]`, counted from the day you arrived (`S.wd`);
  - `wd:[days]`, the days of the leg;
  - `when:{…}`, in the folk vocabulary.

  This replaces the JS rules in ui.js L8–42.
- **Shared-pack people** (`tr/people.json`) add:
  - `tour:true`;
  - `ri`, their index into `RIDERS`;
  - `team`;
  - `gear`, the prompt for their race gear.

  Their schedules use only `@roles` and travel sets.
- **Miami people** may carry `travel:true` (a mechanic, a partner), so the `crew` effect can bring them along on a leg.

### 3.5 Lines: `lines/<id>.json`

These shapes are kept as they are (story report §1.2): `greet`, `chats`, `beats`, `dates`, `texts`, `street` and `epi`. Added:

| Key | Shape | Runs in |
|---|---|---|
| `greet` entries | `"…"` or `{x, at, when}` | `greetOf` (folk.js L131). Each pool keeps at least one plain line. |
| `react` | `{listen:{up:[],flat:[],down:[]}, joke:…, flirt:…}` | `talk(k,how)`, as a reaction panel |
| `calls` | like `chats`, plus `remote:true` | the phone: a Miami person calling while you're on the road |
| `acts` | `{id, at, h, label, cost, rep:"day"\|"leg", when, scene?, fx}` | repeatable place actions: jobs, training, practice laps |
| beat `ev` | `am`, `arrive`, `pre`, `post`, `travel`, `home` | §5.1 |
| beat `var`, `pri` | variant group, priority | one variant per group plays; the group's last variant is the catch-all |
| chat `scene` | 1–3 panels, used instead of `line` | important chats |
| branch `m` | `up`, `flat`, `down` or `cold` | the mood of the reaction panel |

### 3.6 Id and naming rules (the checker enforces all of these)

| Thing | Rule | Why |
|---|---|---|
| Pack code | `^[a-z]{2,3}$`. `tr` is the shared pack, `mia` is home. | It is the first part of every picture key. |
| Person | `^[a-z][a-z0-9]{1,9}$`, unique across all packs. A real rider's id (`vanjae`, `dustin`, …) is never used for a story person. | talk.mts cuts `who` at 12 characters (L50); picture keys are at most 24. |
| Place | `^[a-z][a-z0-9]{1,9}$`, unique within its pack, and not the name of a travel set | It is the `at` sent to talk.mts, and part of picture keys. |
| Line id | `^[a-z0-9_]+$`, starts with the person's id, unique across all packs | Same rule as today. |
| Flag | Starts with the pack code (`hav_`), a rival's id, or `mia_` | Packs can't collide. |
| Event in `S.pend` | `name:arg`, split at the first `:` | city.js L600 splits on every `:` today. |
| Real names | The town and its natural landmarks may be named (`allow`). Real businesses, venues, events and organisations may not (`deny`, plus a list for all packs). The real riders' names never appear in lines. | Real places, invented people. |

### 3.7 Size

| Pack | Approximate size |
|---|---|
| A race town (6 locals, about 20 panels each, about 25 rival panels) | 150–250 KB of JSON |
| Miami | 600–800 KB |
| The shared pack | about 200 KB |
| All packs together | about 3 MB |

About 3 MB is small enough for the service worker to precache everything. Only the current town's pack, Miami's and the shared pack are held in memory.

## 4. What changes when you arrive in a town

`packIn(c)` does six things, in order:

1. **Fetches** `packs/<c>.json`, normally from the service worker's cache. It checks the pack's `v` against the hash the kernel was built with, and reloads the page once if they differ.
2. **Swaps the town's tables:** `L`, `WHO` (built from each place's `owner`), `SCHED`, `HAP`, `TIES`, `SETS`, `NUDGE` and `JOBS`. All of them become `let` and are swapped in place, so every `for (k in L)` keeps working.
3. **Adds the town's people** to `P`, with `c` set. The shared and Miami people stay in `P` all the time.
4. **Rebuilds the indexes:** `LN`, `BEAT`, `PICNAME`, the pack's `ASK` entries, the kit table and the label table.
5. **Sets the presentation:** `--accent`, the map spec, and `S.at` to the place with the `stay` role.
6. **Commits the leg change.** Travel only completes once the next pack is in memory.

Who is in town:

- `inTown(k) = P[k].c===S.c || P[k].tour || S.f["crew_"+k]`. The last case is a Miami person brought along by `crew`.
- `where(k)` returns `null` when `!inTown(k)`.
- `present`, `folkActs`, `beatsSoon` and `artFrame` all filter on `inTown`.

## 5. Content runtime

### 5.1 When things play

| `ev` | Queued when | Limits |
|---|---|---|
| `am` (today's `ev:1`) | Each morning, by `folkDay` | Sorted by `pri`, one per morning. Today it is first in file order (folk.js L192–194). |
| `arrive` | The first morning in a town | Every pack has at least one. |
| `pre` | Race morning, before the pits open | No result conditions; `hrs` at most 1. |
| `post` | In `raceDone`, after `S.res` is written | At most 3 per weekend, one per `var` group and one per person, highest `pri` first. |
| `travel` | The overnight change of leg | Travel sets only. May read `last`. |
| `home` | The first day back in Miami | Miami packs only. |

Place beats (`at` plus `h`) work as now (`folkActs`, folk.js L175–181). Their `at` may also be an `@role`.

### 5.2 New `when` keys

| Group | Keys |
|---|---|
| Calendar | `c` (pack), `rnd`/`rndx`, `wd`/`wdx`, `ph` (`home`, `week`, `raceday`, `post`, `travel`), `visited`, `sincer` |
| This weekend | `raced`, `res`/`resx`, `m1`, `m2`, `dnf` |
| The season | `last`/`lastx`, `pos`/`posx`, `gap`/`gapx`, `wins`, `pods`, `streak`, `alive`, `clinch` |
| Rivals | `ahead`, `behind`, `wahead`, `wbehind`, `rpos`/`rposx`, `rres`, `rdnf`, `riv`/`rivx` |
| Career | `spon`/`nospon`, `fol`, `cls`, `wear`/`wearx` |
| Company | `crew` |

All of them read `S.tour`, `S.res`, `S.rv`, `S.cl` and a cached copy of `HS.info()`, never live racing state, so the season bot can drive them. `rounds` (folk.js L62) stays.

### 5.3 New effects

| Effect | What it does |
|---|---|
| `riv` | Rivalry meter, ±25 |
| `spon` / `unspon` | Sign or drop a sponsor |
| `fol` | Followers ± |
| `edge` | Next race only: top speed ±0.02, turning ±0.02, grid ±2 |
| `rform` | A rival's form for the next race, ±0.02 |
| `wear` | Ski wear ± |
| `part` | Grant a part (`HS.grant`) |
| `fix` | A fresh service (`HS.fresh`) |
| `cue` | Queue a named beat |
| `clip` | A clip for Clout: [quality 1–5, caption] |
| `crew` | `{person: true\|false}`: a Miami person travels on the next leg |
| `go` | Move the player to a place or `@role` |
| `pen` | A penalty. Only if Dustin wants it; needs `HS.penalty`. |

### 5.4 Every interaction as a full-screen cutscene

| Today | In the tour game |
|---|---|
| `hang(k)` (city.js L214–223): a half sheet with `talkOpts` (photo.js L208) | `cut(P[k].n, [greetPanel(k)], menu)`. Panel 1 is `{bg:S.at, who:[[k,mood]], say:[[k,greetOf(k)]], pic:kit(k,S.at,light,mood,"g")}`. Its choices are the chats, listen, joke, flirt, treat and make amends. |
| `runChat` (folk.js L149–153): the chat's `line` in a picture dialog | `cut(name, scene \|\| [linePanel], opts)` |
| `r` reactions in `choiceOf` (folk.js L121): a picture dialog or a plain one | Always a panel: `{bg:S.at, who:[[k, br.m \|\| a mood from the sign of fx.b+fx.t]], cap:br.r, pic:kit(…)}`, followed by `br.then` |
| `talk(k, listen\|joke\|flirt)` (city.js L224–240): log lines only | One panel from the person's `react` pools |
| `sayOpen` / `saySend` (talk.js L23, L30): no picture | The conversation's kit picture, with `full:1` |
| `showAsk` (city.js L200–207) | A phone-screen panel. Texts stay messages; their `then` panels play as now. |
| Calls | One panel of the caller at their usual Miami place at Miami's hour, from their kit |
| Beats, dates, street scenes | Already `cut()`. They gain `@role` and the travel sets. |
| Race day | `pre` beats; `EV.between` after moto 1 (the pits, the leaderboard, a rival); the podium; `post` beats; `EV.rivals` |

A cutscene's choices are never skipped: `cut()` (L146–155) already makes Skip jump to the last panel.

### 5.5 Away rules (the bugs a week on the road would hit today)

- **`newDay` (city.js L130–137).**
  - Bond decay, the partner's nag (day 3) and the dump (day 6) run only for people in town.
  - Someone out of town counts from `p.call`, the last call or text answered.
  - A partner left at home nags after 4 days without a call and dumps after 10. Both limits are data, per person.
- **`morning()` (L156–160).** Skips a text whose `need` names a place that isn't in this town. While you're away, Miami texts use `call`, `send`, `post` or `home` needs.
- **`dawn()` (L152–155).** A promise that falls due while you're away is extended to your first day back.
- **`usual(k)` (ui.js L46).** Returns `""` for someone with no schedule here instead of throwing.

## 6. The save

The story saves under `tour1`. The racing side saves through `PKEY` with the prefix `pro.`: `holeshot.pro.ptour1`, `holeshot.pro.garage1`, `holeshot.pro.racer` and so on.

```js
S = { v:1, seed, day, h, cash, en, food, mood, rep, at, sk:{ride,wrench,charm,fit},
      c:"hav", leg:7, wd:3, ph:"week",                 // where we are in the calendar
      pp:{<person>: mkp()},                            // everyone met, in every pack, kept all season
      f:{flag: {d, r}}, bt:{beat: day}, se:{street: day}, gone:{},
      inbox:[], proms:[], done:{}, pend:[], log:[], over:0, fin:null,
      seq:0,                                           // the last racing report applied
      res:[{r, c, p, m:[a,b], ord:[ri], mo:[[ri],[ri]], dnf, prize, pay, pos, pts, tbl:{ri:[pts,pos]}}],
      rv:{<rival>: {riv:0, h2h:[ahead, behind]}},
      edge:{top,turn,grid}, form:{<rival>:n},          // next race only; cleared at the flag
      cl:{f, clips:[], spon:{}}, asp:"champ", hap:null,
      home:{tier:0, rent:…, paidTo:day},               // Miami only; rent is paid automatically while away
      call:{<person>: day} }
```

- **Flags change shape:** `S.f` holds `{d, r}` instead of a day, so `sincer` can count rounds. That is one reason for the new key.
- **Racing reports** are applied in `seq` order, each only once. On load, `HS.report(S.seq)` returns anything the story missed, such as a page killed between the flag and `done`.
- **Size:** about 110 people at about 300 bytes each, plus a log capped at 60 lines, is well under the cloud save's 600 KB limit (netlify/server/index.ts).
- **Loading:** `fresh()` and the merge work as in city.js L53–59. The old migrations (L60–64) go.

## 7. The racing contract

### 7.1 Riders and the field

- **`RIVALS`** go in core.js after L30. Their contents are the racing report's table (§1.2):
  - Three regulars: Teague #1, Nadia #12, Bastien #19.
  - Nine wildcards: Boone, Desmond, Jules, Mara, Cody, Sierra, Kai, Krit and Hayes.

  Their ratings stay in the roster's band (launch + corner + rough at most 3.16). Names are at most 8 characters, because the name is painted on the tail. Before shipping, check that no real racer has any of these names.
- **`proField(stop)`** (racing report §2.1) returns exactly ten:
  - the player first;
  - `PRO_REAL=[0,1,3,6,8,9]` minus the player;
  - the three regulars;
  - the town's wildcard.
- **The player** rides as Dustin #40 (ri 9) by default, set by `HS.city(true,{pro:true, me:9})`. The player never rides as another real rider, and story text never names the player.
- **Real riders** appear only in results, standings and neutral recap lines built from data. They get no dialogue, scenes, photographs or invented events. Their `real:true` lets the catalog and the checker refuse them.

### 7.2 Season and Auto pace

- **Season object:** `SZ()` (racing report §4.1) carries the `PRO_TOUR` stops, the key `ptour1`, `motos()` and `curStop()`. On load, short arrays are padded to the length of `RIDERS`, which is append only.
- **Auto pace** moves once a weekend, on the overall place (shell.js L355).
- **Class** is locked for the season.
- **Prize money:** `tour.won` survives a trip to the pits, and each stop can carry a `payout` table.
- **A missed weekend:** `hsSkip` orders the field by ratings and form instead of by hash.

### 7.3 `window.HS` additions (all additive)

```js
HS.city(on, {pro:true, prefix:'pro.', me:9, back:'Back to Miami', shop:'<garage name>'})
HS.riders()      // [{ri,id,name,full,num,hull,trim,real,launch,corner,chopR,craft}]
HS.calendar()    // [{round,c,id,name,where,site,course,rev,laps,wild}], plus home:[…]
HS.field(round)  // the ten ri, player first
HS.standings()   // [{pos,ri,id,full,num,real,me,pts,wins,pods,holes,fast,form:[…],last,gap}]
HS.weekends()    // a compact record per weekend
HS.report(since) // {moto, weekend}, only those newer than since
HS.season(o)     // before round 1 only: {band:[lo,hi], cls, payout}
HS.open(c)       // new keys: moto(rep), pits:true, site/rev/name/laps (open races), field:[ri], form:{id:±.02},
                 //           mark:[id], rival:ri (drag), strip:'…', payout:[$], cls
HS.skip()        // now returns the record it booked
HS.newTour({champ:true})
HS.info()        // adds stop, field, me, leader, gap, left, done, champ, seq, pace, cls
```

`HX` gains two sets of fields:

- **Kept for the session:** `pro`, `prefix`, `me`, `back`, `shopName`.
- **Reset on every opening**, in `cityOff` (L31) and `hsOpen` (L41): `pits`, `moto`, `field`, `form`, `mark`, `rival`, `strip`, `payout`, `site`.

Callbacks are wrapped in try/catch, because they run inside `finish()` in the frame loop and a story bug must not freeze a race.

### 7.4 Reports

**Moto report**, sent at each flag:

- The stop, class and pace.
- The grid order and the finishing order.
- Rows with gaps and lap times.
- The holeshot and the order into turn 1.
- The fastest lap, the leader on each lap and the number of lead changes.
- Passes as `{t,lap,at,by,on}`: at most 60, the player's kept first.
- Incidents (`hit`, `buoy`, `bank`, `landing`, `off`, `rescue`): at most 80.
- The player's block: grid slot and places gained; who is ahead and behind, with gaps; best lap and personal best; top speed; clean turns; who they passed and who passed them; the duel rival.
- Weekend points so far.

**Weekend report:**

- The existing fields stay: `kind`, `p`, `m`, `prize`, `site`, `round`, `total`, `tpos`, `dnf`.
- Added: `ord`, `p1`, `p2`, `wk`, `series`, `tie`, `payout`, `standings`, `leader`, `gap`, `final`, `champ`, `motos:[…]`, `skipped` and `retired`.

A `rescue` is the nearest thing the engine has to a crash. A real fall would be a new mechanic and is out of scope.

### 7.5 Racing that makes results matter

All of these are gated on `HX.pro`, so free play is unchanged:

- **Marked rivals:** tags in their hull colour, "Passed Teague" flashes, and their gap on the HUD.
- **Results screen:** the holeshot, fastest lap and duel in the results cells (shell.js L349).
- **Standings:** points to the leader and "mathematically out" (L409–427).
- **Weekend screen:** the payout.
- **Champion:** wears #1 next season.
- **Optional:** double points at the finale.

### 7.6 Must not change

- **core.js:** physics, AI and constants, and `gridUp`'s default path.
- **`RACERS`:** order, ids, numbers, colours and ratings.
- **`SITES`:** append only. **`TOUR`, `PTS`, `DRAG_SITE`:** unchanged.
- **Free play's save keys:** `tour13`, `garage1`, `racer`, `craft`, `paint`, `site`, `mode`, `o8.*`, `o10.riv`, `o17.q`, `v12.best.*`.
- **The contract with the story layer:** `window.CITYON` (frame L1005, key L1033) and `CITY.enter()` (`toCity` L1087). Rename the host element, but keep this contract.
- **Painted skis:** the job queue and `G.skinBusy`.

## 8. Picture catalog

### 8.1 Packs and keys

Every key matches `^[a-z0-9-]{3,24}$`.

| Picture | Key | Made from | References |
|---|---|---|---|
| Place, by light | `<c>-<place>-day` / `-night` | Text with the pack's `world`. Night is an edit of day. | — |
| Place, during an event | `<c>-<place>-<ev>` | An edit of the place | — |
| Travel set | `tr-<set>-day` / `-night` | Text, in the tour-wide look | — |
| Anchor portrait | `<c>-<id>-flat`; shared people `tr-<id>-flat` | Text, with no `world` | — |
| Mood portrait (full plan only) | `<c>-<id>-up`, `-down`, `-cold` | An edit of `-flat` | — |
| Rival in race gear | `tr-<id>-gear` | Text, with colours and number from `RIVALS` | `-flat` |
| Rival's ski | `tr-<id>-ski` | Text, with the livery from `RIVALS` | — |
| Venue | `<c>-pits-day`, `<c>-start`, `<c>-podium`, `<c>-press`, `<c>-trophy` | Text | — |
| Result | `<c>-pod-you`, `<c>-pod-<rival>`, `<c>-prs-you`, `<c>-prs-<rival>` | `podium` or `press` | The rival's `-flat` and `-gear` |
| Season end | `tr-champ-you`, `tr-champ-<rival>` | The last venue's podium | The rival's |
| Coverage kit | `<c>-g-<hash10>` (greet); `<c>-r-<hash10>` (react, full plan only) | The place, by light | The person's `-flat`, plus `-gear` at the pits |
| Story panel | `<c>-x-<hash10>` | First panel in a place: the place plus references. Later panels: made from (`of`) that first shot. | As today, but each one named in the prompt |

- **Lookups.** Keys are found through tables the build writes into each pack (`kits`, `labels`). Nothing splits a key to learn what it is; today `artLabel` (L229), `photoWall` (L235) and tests/art.mjs (L61) all do.
- **Storage.** Blob names stay `img/<key>.<tag>`. Because the pack code comes first, `store.list({prefix:"img/hav-"})` lists one town.

### 8.2 Kits

A kit is the conversation picture for one person at one place on their schedule here, in one light. A place that is always dim (`dim`) needs only one light.

- **Lean:** the greet still in `flat`, plus three mood edits. That is 4 pictures per kit.
- **Full:** greet and react, 4 moods each. That is 8 pictures per kit.

Rivals get kits only in two places:

- at their pits stand in each town (`flat` plus the mood edits);
- at the shared travel sets, made once for the whole tour.

When you meet a rival anywhere else in a town, the panel shows the place photo with their anchor face over it, as `talkOpts` looks today. This is the one compromise that stops rivals' pictures multiplying by ten towns.

### 8.3 Prompts

- **Places:** `look.place` + the pack's `world` + the place's `p` + the light + `rules`. A new rule joins `rules`:
  - The town is real, so its landscape, light and architecture are right.
  - Every business, sign, vehicle, uniform and person in the foreground is invented.
  - No real event, sanctioning body, manufacturer or sponsor names or logos.
  - Hulls are plain and unbranded.
- **Portraits:** `look.portrait` + `sit`, with no `world`, so a rival is the same picture in every town.
- **Panels and kits:**
  - `look.cut` + the pack's `world`.
  - One line per reference, naming the person: "The first person, Dot, is the one in picture 2." Each is dressed by `wear`, which defaults to their travel clothes.
  - `look.eyes`: the camera is the player's eyes. The player's ski appears only as handlebars in point-of-view shots.
  - The panel's words.
- **Look:** `PLOOK` and `CUTLOOK` become tour-wide (a sports drama on a pro tour) instead of "lakeside neo-noir".

### 8.4 Anchors are approved before anything uses them

A panel's tag includes its references' tags (art.mts L283). So remaking a rival's portrait later re-bills every panel with that rival in every town, and three strikes on a portrait mark every one of them `gone` (L376).

The fix:

- A `pin` map (`netlify/lib/catalog/pins.json`, `{key: tag}`), committed after Dustin approves the anchors.
- `make()` and `nextPhoto` refuse any picture whose references are not pinned.

### 8.5 Fill order

| Tier | What |
|---|---|
| 0 | Shared anchors, race gear and skis, held for approval |
| 1 | Miami places, Miami anchors, then Miami kits and panels in story order (`ord`) |
| 2 | The towns players are in now (by `want/<c>`), then the next town |
| 3 | The remaining towns, in calendar order |

Within a pack: places, then the venue, then anchors, kits and panels, with each establishing shot before the panels made from it. On days 5–7 of a race leg, the client asks for the next town's places and venue at low priority.

### 8.6 Budget (for Dustin)

These figures come from the photo report. They use a model price of about $0.068 a picture at 1K and the 150-a-day cap (`HS_ART_DAILY`).

| | Lean | Full |
|---|---|---|
| Shared pack | ~27 | ~60 |
| Miami | ~690 | ~800 |
| Each race town | ~226 | ~301 |
| Nine towns | ~2,030 | ~2,710 |
| Total, plus 15% for paid failures and prompt fixes | ~3,160 | ~4,100 |
| Model spend | ~$215 | ~$280 |
| Days at 150 a day | ~21 | ~27 |

- **Before launch:** the shared pack, Miami and round 1, about 900 pictures. That is about $60 and about 6 days at 150 a day.
- **Checking the bill:** the pack checker prints each pack's picture count and how many tags are new since the last build. It fails the build when a pack goes over its budget.

## 9. Tests

| Test | Fate | What it checks in the tour game |
|---|---|---|
| `tools/sim.mjs` | Keep; add `--pro` | **Unchanged:** output is byte-identical before and after the core.js changes (save both outputs and diff them). **`--pro`:** at every stop with `proField`, at paces 0, 0.5 and 1: 0 rescues, 0 DNF, 0 off-course steps, and real and invented riders' average finishes within about 1 place of each other. |
| `tools/chase.mjs` | Keep | Output unchanged. |
| `tests/smoke.mjs` | Keep | A free play race works as before. |
| `tests/talk.mjs` | Adapt | **Cast:** per pack, including rivals. **Request:** the `cold` mood and the `at` length. **Refuses:** a real rider as a speaker. |
| `tests/art.mjs` | Adapt | **Catalog:** counts per pack from the catalog files (not 62, 127, 124); every `world` names a real town and country; no `deny` name in any prompt; every person in a panel has a pinned anchor; references within the tested limit; 3:4 specs; collisions impossible. **Machinery, as today:** make, lock, strikes and the daily cap. **Filler:** `nextPhoto` orders by `want` and tier, and respects its share. |
| `tests/photo.mjs` | Adapt | Against the stand-in server: **Pictures:** the kit chosen for each person, place, light and mood; the drawn stand-in by place kind when a photo is missing. **Server and cache:** the `?c=` manifest; the art cache pruned for a town you've left. **UI:** the Photos/Drawn switch. |
| `tools/lines-check.mjs`, rewritten as `tools/pack-check.mjs` | Rewrite | Story report §2.12: **Shape:** lengths and shapes as today; the id rules in §3.6. **Scope:** a pack's lines name only its own places, sets, `@roles` and people, plus `tr` people, and Miami people only with `crew`. **Results and order:** result conditions only in `post`, `travel` and `home` beats or with `raced`; a flag is set at or before the round that reads it; `seen` names a real beat; every `var` group ends in a catch-all; every round covers win, podium, midfield, back and DNF. **Per town:** at least an `arrive` beat, all 12 greeting pools, chats and react pools; every role declared. **Consistency:** `tour.json` matches `PRO_TOUR`. **Names and pictures:** the `allow`/`deny` lists and the real riders' names; the picture budget. |
| `tests/tour.mjs` (new, from `tests/city.mjs`) | Write | Headless, phone sized. **Plays:** the five tabs; travel from Miami to round 1 and the arrival cutscene; talking opens `.sheet.cine.full`; a call from the road. **Racing:** a race weekend through the real racing (`HS.open` with `pits:true`, the between-motos cutscene, `done`); a retirement; a missed weekend; free play and back. **DOM hooks kept:** `#tabs [data-tab]`, `#phone`, `[data-app]`, `#map [data-go]`, `#log p`, `data-who`, `data-ch`, `data-a`, `#sheet`, `#hud`. |
| `tests/bridge.mjs` (new) | Write | On the test build, with `HS.city(true,{pro:true,…})`, a weekend run with `__hs.auto()` and `run()`. **Reports:** two `moto` reports, then one `done`, in the §7.4 shapes; the holeshot is in the field; passes agree with order changes; points add up. **Pits and retiring:** a round trip to the pits keeps `tour.won`, and moto 2's grid equals moto 1's order; retire in each moto; `skip()` returns a record. **Reload:** mid-weekend, then `report(seq)`. **Free play:** `holeshot.tour13` is byte-identical before and after. **New test hooks** at build.mjs L28–30: `tele` and `book(order,out)`. |
| `tests/season.mjs` | Adapt | Bots play whole tours with `HS` stubbed by a helper that returns full reports with random orders. **Checks:** no crashes, dead ends or empty days; no promise that can't be kept while away; no Miami partner lost to a week on the road. **Reports:** the money and rivalry curves. |
| `tests/story.mjs` (new) | Write | For every round, feeds every result bucket, and both ahead and behind for each rival, into `whenOk` against recorded saves. **Checks:** a `post` scene plays, no `var` group is empty, and no `ev` queue grows without bound. |
| `tests/packs.mjs` (new) | Write | `packIn` and `packOut`. **State:** ids swap; `pp` is kept; the decay rules hold. **Loading:** a version mismatch reloads; a pack loads offline from the cache. |
| `tests/city.mjs`, `vegas.mjs`, `vegas-save.mjs`, `getaway.mjs`, `nightlife.mjs` | Retire with the old builds | Or keep, if the old city stays at a subpath. |

`package.json` scripts: `sim`, `sim:pro`, `test` (smoke), `test:bridge`, `test:tour`, `test:season`, `test:story`, `test:packs`, `test:lines` (pack-check), `test:talk`, `test:art`, `test:photo`.

## 10. Main technical risks

| # | Risk | Mitigation |
|---|---|---|
| R1 | **Picture spending and throughput.** About 3,000–4,000 pictures at about $0.07 each. The filler already uses all 150 a day early in the UTC day (the live `/api/art` showed 150 of 150 on 2026-12-01), so players' on-screen requests get nothing new. The whole site answers 503 when credits run out. | **Caps:** the filler's own share (`HS_ART_FILL`) and a per-pack budget in the checker. **Making:** pre-bake each town before its round is reachable; lean kits. **Waste:** stop paying for pictures nobody sees. Today the 93 mood portraits and 124 conversation pictures are never shown in play. |
| R2 | **Faces and liveries drift across ten towns.** Today at most 3 references are sent (art.mts L259) and none is named. A portrait remade later re-bills everything made from it. The image model's real reference limit is unverified. | **Pin** anchors before any panels. **Name** each reference in the prompt. **Spike:** make 3 test panels at 3:4, each with 2 people plus race gear and ski references, and look at them before writing the catalog code. |
| R3 | **The picture shape can't be changed later.** Every tag includes the prompt and the ratio. | **Settle** 3:4 (or Dustin's choice) in the spike, after checking `gemini-3.1-flash-image` accepts it at 1K. **Freeze** the `look` text and the `world` lines before the first paid panel. |
| R4 | **Racing regressions.** `gridUp`, `tourScore`, `reset` and `finish` all change. The field is fixed at 10: with 11 riders `gridUp` reads `back[5]`, which is undefined, and produces NaN. | The byte-identical `sim.mjs` diff; `chase.mjs` unchanged; `tests/bridge.mjs`; the check that `tour13` is untouched; the free play smoke test. |
| R5 | **The two saves get out of step.** The story's `tour1` and the racing side's `pro.ptour1` can disagree if the page dies between the flag and `done`. | **Numbering:** a `seq` on every report, and `HS.report(since)` on load. **Order:** the racing side books the result before calling back. **Applying:** the story applies each report once. |
| R6 | **Real people and real towns.** Real riders in an invented story world, real towns with invented locals, and real event names that may be trademarks. | **Riders:** only in results built from data; the `real` flag is refused by the catalog and the checker. **Towns:** an `allow`/`deny` list per pack; no real businesses or events. **Review before publication:** against Anthropic's policy for live lines and Google's terms for the image model (CLAUDE.md still says OpenAI). |
| R7 | **Writing the content is the critical path.** The one city is 1.7 MB of lines for 34 people. Ten packs at a quarter of that density is still the largest piece of work, and thin packs feel empty. | **Checker:** minimums per town, and a calendar simulator (no empty days, at most K beats competing for one slot). **Proof first:** one finished Miami and one finished town before writing the rest. |
| R8 | **Story dead ends across rounds.** A flag read in round 3 but set only in round 5; a result with no `post` scene. | The checker's ordering rule; catch-all variants in every `var` group; `tests/story.mjs`. |
| R9 | **Pack loading.** A fetch failing during travel, or an old pack with a new kernel. | **Precache:** the service worker holds every pack. **Version:** the `v` hash check. **Travel:** completes only once the next pack is in memory. |
| R10 | **Phone performance.** `render()` redraws every pane (city.js L604); `goals()` runs `A()` for every place (ui.js L129–132); `beatsSoon` steps 48 hours ahead across every beat; `artMay` scans `ART.rest`. | **Scope:** indexes limited to the current town. **Speed:** `A()` cached per render; Set lookups; People groups drawn only when opened. **Test** on Dustin's phone. |
| R11 | **Romance and texts across distance.** Today a 7-day absence ends every partnership and punishes promises that can't be kept. | The rules in §5.5, checked by the season bot. |
| R12 | **Live lines.** The server needs a cast per pack, and each line costs credits. | `talkcast.json` generated by the build; the caps as today; `HS_TALK=off` still works. |

## 11. Order of work

1. **Spikes, before any game code.** Three paid test pictures to settle the shape and the reference limit (R2, R3). One hand-written mini pack to settle the JSON shapes.
2. **Racing side.**
   - `RIVALS`/`RIDERS`, and `gridUp` taking a field and form, with the sim byte-identical.
   - The `SZ()` season, `tele.js`, the full reports and the `HS` additions.
   - `tests/bridge.mjs` and `sim --pro`.
3. **Kernel.**
   - Copy §2.1 into `src/tour/`, with its build target and the `tour1` save.
   - A Miami pack of three places and three people that plays sleep, eat, talk (as cutscenes) and one beat.
4. **Road.** `road.js`, a second small pack (Daytona), travel, the away rules, and `tests/packs.mjs`.
5. **Race week.** `race.js`, `rivals.js`, the Tour tab, the between-motos and post-race scenes, and sponsors paid from results.
6. **Pictures.**
   - Build: the catalog from the packs, the new store, pins and kits.
   - Server: the `?c=` manifest, and a filler that picks by city with its own share.
   - Client and tests: the 3:4 cutscene layout; `test:art` and `test:photo`.
   - Then make the shared anchors and Miami's places, have Dustin approve them, and pin them.
7. **Checker and bots.** `pack-check`, `tests/story.mjs` and the season bot.
8. **Content.** Miami in full, then the rounds in calendar order, each pre-baked before it can be reached.
9. **Launch.**
   - The tour game at the site root, and the old builds retired or moved.
   - The art cache renamed.
   - CLAUDE.md rewritten.

## 12. Calls for Dustin

1. **The field:** real riders on the water (in results only) plus invented pros, or invented pros only.
2. **Who you ride as:** yourself (#40), or a custom rookie.
3. **The calendar:**
   - which towns, and in what order;
   - how many Miami weeks there are, and how long each is;
   - whether Miami hosts a points round (Sundown Stadium suits the Marine Stadium basin).
4. **Scoring and difficulty:**
   - Do wildcards score points?
   - Double points at the finale?
   - A payout table, or a purse per moto?
   - Auto pace once a weekend, or a fixed level?
5. **Tone:** whether crime and heat are in the new game, and how adult the dates are (fade to black, as now?).
6. **The picture plan:**
   - lean or full;
   - whether to pre-bake before release;
   - the daily cap and the filler's share;
   - the 3:4 shape.
7. **The old games:** retire The Velvet Mile and the old city, or keep them at a subpath.
8. **Event names:** generic, or licensed.

## 13. Where CLAUDE.md no longer matches the code (for the main session)

- **The site root** is The Velvet Mile, a Las Vegas reskin (build.mjs L68–78, `src/vegas/*`), not Side Hustle City. `WORLD` in art.mts (L31) is Las Vegas. The cast is 34 people and there are 16 places, adding `vesper`.
- **The image model** is `gemini-3.1-flash-image` through `@google/genai` (art.mts L298), not OpenAI. `NODE_VERSION` in netlify.toml is 24, not 22.
- **Pictures not shown:** `talkPic` is gone, and `photoFace` serves a static `cast-portraits/<k>.webp` for everyone (photo.js L192–196). So the 93 mood portraits and 124 conversation pictures are paid for but never shown in play.
- **The catalog** is 1,387 pictures, not 1,262. A scheduled filler, `netlify/functions/art-fill.mts`, runs every 3 minutes; CLAUDE.md doesn't mention it.
- **A cloud save** exists (`netlify/server/index.ts`, `/api/vegas-life`, Netlify Database table `vegas_lives`); CLAUDE.md doesn't mention it.

## 14. What this document rests on

**Checked by me in this step:**

- The file lists and line counts of `src/city`, `src/game`, `src/vegas`, `tests`, `tools` and `netlify`.
- Read in full: `build.mjs`, `src/game/bridge.js` and `src/sw.js`.
- `netlify/functions/talk.mts` L44–80: the 12-character `who`, the list of moods, the 8-character `at`, the Vegas setting.
- `Spec` in `netlify/lib/art.mts` (L27); the key rules in photo.js (L23, L36); `SETS` in cut.js (L9).
- The first lines of the folk.js, city.js, shell.js and core.js functions cited; the course ids in `SITES`.
- `netlify/server/index.ts` and its migration; `package.json`.

Everything else comes from the five reports, which read the code at the same HEAD.

**Not checked:**

- The racing report's line numbers inside shell.js and r3.js, beyond where the functions start.
- The image model's limits on references and aspect ratios.
- Netlify's credit pricing (docs.netlify.com was blocked for the photo report).

Nothing was built, run or edited.
