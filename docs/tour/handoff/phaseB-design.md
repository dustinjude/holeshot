> DRAFT. This is the design before the two critiques in phaseB-critiques.md were folded in. Decide each critique point on its evidence before building.

# Phase B design: Miami districts, three lanes, five gates, race forks, four endings

Saved copy: docs/tour/handoff/phaseB-design.md

- **Blueprint:** /home/user/holeshot/docs/tour/STORY_REHAUL_V2.md, sections 4.1–4.3, 5.1, 5.3 and 7 (Phase B), plus the first acceptance bullet in 8.
- **Built on:** Phase A (d4721e4), which provides conseq.js, gossip.js and api.js.
- **Canon for facts:** /home/user/holeshot/docs/tour/bible.md. Where the blueprint disagrees with the bible, keep the blueprint's structure and use the bible's facts. Section 10 lists every such case.

## 0. In one page

- **New engine file `src/tour/branch.js`.**
  - It is joined at a new `//@branch` line in tour.js, after `//@conseq` and before `//@hub`.
  - It holds:
    - the gate framework;
    - the district doors;
    - engine scenes (`enc`);
    - race forks;
    - the ending resolver;
    - the old-save inference;
    - the new vocabulary.
  - Everything in it is deterministic. It has no `Math.random` of its own. Every tie breaks by priority, then by id.
- **Save.** `fresh()` gets two new top-level fields:
  - `gates:{}` holds one write-once record per gate.
  - `br:{}` holds forks, invites and small branch state.
  - Old saves get both fields through the existing merge. A loader fix-up works out the branch state of a save made before Phase B (section 1.6).
- **Districts.**
  - There are seven ids: basin, velvet, stage, sandbar, penthouse, river, ocean.
  - They group the 15 existing Miami places. No place is added, renamed or deleted.
  - Each district has:
    - a door (`gate`);
    - a crowd line for each slot;
    - a risk value.
  - Three things read the door: a `go` wrapper, the map, and `CITY.api`.
- **Lanes.**
  - Gate 1 commits the lane at the opening's existing three-way choice (open_offers): Vos gives `vos`, Boyd gives `boyd`, Lourdes gives `indie`.
  - The commit goes through Phase A's `factionSet`, at half strength on day one.
  - The only way to switch lanes is a betrayal scene: the `betray` effect calls `factionBetray`.
- **Gates.** Each gate grows from beats the bible already has.
  - g1, Opening blood (L0).
  - g2, The cut line (R4 to L7).
  - g3, Caught (L4 to R7). It is driven by gossip-bus evidence, and its outcomes roll no dice.
  - g4, The book's offer (R5 to R8). It covers only the player's own moto and is judged by the existing band machinery.
  - g5, How it ends (EPI).
  - Each route is written once. It is mirrored in a flag that cannot be unset. It changes which scenes, district doors and rivals exist afterwards.
- **Race forks.**
  - For each story rival (Camille and Nico only), every race weekend records won, lost or dnf against them.
  - That record drives:
    - grudge;
    - invites;
    - a Feed headline;
    - a revenge encounter;
    - worry, and an ultimatum after a DNF.
- **Four endings.** Crown of Biscayne, Phantom of the Cut, Indicted / Foreclosed, Burn the Boats.
  - All four names pass the lists.
  - The resolver reads the existing verdict inputs (pinch, gone, side, book, ruin), plus the lane and Gate 4.
  - The ending plays as one card scene before the existing verdict card. The existing frames (Plate One and the rest) stay as the subtitle.
- **pack-check.** A graph check of districts, gates and routes, with 14 new codes.
- **Tests.**
  - New `tests/branch.mjs` (`npm run test:branch`) covers two Act I runs, the four endings, old saves and each gate.
  - `tests/api.mjs` and the fixture run get additions.
- **Pictures: +2 in total.**
  - Both are in mia: Nadège at Bay 7 by day, a new kit for the vos lane's Bay 7 morning. That takes mia from 1246 to 1248 of 1260.
  - Everything else costs nothing:
    - engine scenes are drawn on existing place photographs and portraits;
    - insert, card and phone panels reuse tr/inserts.json;
    - `fx`, `when` and `need` additions on existing beats re-bill nothing.
  - Each step re-measures with `node tools/packs.mjs --lib <scratch libcopy>`.

## 1. Shared machinery (Step 1 builds all of it)

### 1.1 Save fields

These go in tour.js `fresh()`, after `rumors:[],faction:"",bans:{}`.

```
gates:{},      // g1..g5 → {r, dn, leg, inf?, ...gate-specific}; written once by gateSet
br:{rv:{}, inv:{}}   // rv: race forks per rival; inv: district invites; plus g3w, epiPinch
```

| record | fields |
|---|---|
| `S.gates.g1` | `{r:"vos"\|"boyd"\|"indie", blood:"won"\|"lost"\|"none", dn, leg:"L0", inf?:1}` |
| `S.gates.g2` | `{st:"open"\|"done", c:"nico"\|"boyd"\|"ronny"\|"", w:<witness id>, fid:<rumor id>, ev?:1, r?:route, dn, leg, inf?}` |
| `S.gates.g3` | `{r:"leak"\|"ult"\|"honest"\|"none", k:<partner>, o:<the other>, dn, leg, inf?}` |
| `S.gates.g4` | `{r:"fix"\|"cross"\|"clean"\|"none", v:<band verdict>, leg, dn, inf?}` |
| `S.gates.g5` | `{r:"crown"\|"phantom"\|"fall"\|"burn", t:<title>, dn}` |
| `S.br.rv[k]` | `{last:"won"\|"lost"\|"dnf", leg, w, l, d, rev?:1}` |
| `S.br.inv[d]` | the last leg index (S.li) on which the invite holds |
| `S.br.g3w` | `{k, leg}`: the partner who stays away from that race leg |
| `S.br.epiPinch` | 1 when a pinch chapter played on the EPI landing (the warrant served at Miami arrival) |

Read helpers:
- `BRR()` and `GR(g)` are read-only. They never create fields.
- `BR()` creates `S.br` lazily. Use it only inside writes.
- Getters must never write. Phase A's `J(S)===before` pins depend on that.

### 1.2 `tour.json` `rules.branch`

Step 1 adds the block with `gates:{}`. Each later step adds its own gates, so pack-check never sees a declared gate whose content is missing.

```json
"branch": {
  "on": true, "enc": true,
  "gates": {
    "g1": {"n": "Who you owe first", "from": "L0", "to": "L0", "routes": ["vos","boyd","indie"], "def": "indie", "scale": 0.5,
           "blood": {"invite": "stage", "legs": 2, "press": {"won": "…", "lost": "…"}}},
    "g2": {"n": "The cut line", "from": "R4", "to": "L7", "routes": ["expose","leverage","water","swallow"], "def": "swallow"},
    "g3": {"n": "Caught", "from": "L4", "to": "R7", "routes": ["leak","ult","honest"]},
    "g4": {"n": "The book's offer", "from": "R5", "to": "R8", "routes": ["fix","cross","clean"], "crossDebt": 10000},
    "g5": {"n": "How it ends", "from": "EPI", "to": "EPI", "routes": ["crown","phantom","fall","burn"]}
  },
  "fork": {"grudge": 8, "sp": 6, "bill": 800, "wo": 20, "woUlt": 70, "spm": -5}
}
```

- Every gate has an implicit extra route, `none`: the window closed and the gate never happened.
- `def` is the route written at window close when the gate opened but nobody chose.
- `rules.branch.on:false` turns the whole file off. `enc:false` turns engine scenes off.
- The fixture has no `rules.branch`, so nothing in it changes.

### 1.3 Vocabulary added

This vocabulary goes into branch.js, into pack-check's WHEN and FX tables, and into `needsClash`.

**WHEN**

| key | shape | holds when |
|---|---|---|
| `route` | `"g2:expose"`, or a list (any of them) | that gate's record matches. Special values: `"g2:-"` means undecided (not yet opened, or open); `"g2:*"` means decided with a real route (not none); `"g2:none"` means the window closed with nothing. |
| `culprit` | `"nico"` or a list | `S.gates.g2.c` |
| `evidence` | `"g2"` | evidence for that gate is in hand (Gate 2) |
| `fork` | `{nico:"won"}` or `{nico:["won","lost"]}` | `S.br.rv[k].last`. Unlike `res`, `ahead` and `behind`, it can be read on home legs. |
| `invite` | `"stage"` or a list | you hold a live invite to that district |
| `shut` | `"penthouse"` or a list | that district's door is shut to you now (ignoring opening hours) |
| `ending` | `"crown"` or a list | `S.gates.g5.r`, or `endingOf()` on the EPI leg before it is recorded |

`needsClash` changes:
- Add `faction`, `district`, `culprit` and `ending` to the exclusive-value list.
- Two `route` values that name the same gate with different specific routes clash.

**FX**

| key | shape | does |
|---|---|---|
| `route` | `{g2:"expose"}` (one key) | calls `gateSet("g2","expose")`; ignored once the gate is decided |
| `clue` | `"g2"` | puts evidence in hand for that gate (`S.gates.g2.ev=1`) |
| `invite` | `"penthouse"` or `{d:"penthouse", legs:1}` | an invite that lasts to the end of the next Miami leg (this one, if you are in Miami) |
| `uninvite` | district id | drops an invite |

- `FX.unflag` is wrapped so it refuses any flag matching `^tr_g[1-5]_`. pack-check refuses such an `unflag` too (code GATEFLAG).
- Factions use Phase A's `faction` and `betray` unchanged, with one addition in conseq.js: an optional second argument, `factionSet(t,{scale})`.
  - It multiplies the trust deltas and rounds them.
  - The default is 1, so the conseq.mjs pins hold.

### 1.4 Engine scenes (`enc`): a format that costs no pictures

Phase A's collisions (COLL) and `cqCard` draw on the current place's existing photograph, with portraits. Phase B does the same from data, so pack-check can check every word.

**Where they live**
- `enc:[...]` in any lines file. These are owned by a person `k`.
- `districts.<id>.enc:[...]` in mia/city.json. These are owned by a district, and `k` is optional.

**Shape**

```
{ "id": "enc_rory_shots",               // unique across packs, prefix enc_ (pack-check ID/DUPID)
  "k": "rory",                           // owner; faces default to [[k, mood]]; `t`/`tx`/`b` in when read k
  "on": "walk" | "slot" | "pre" | "post",// default walk
  "leg": "L0"|[..], "wd": [..], "slot": "e"|[..], "dow": [..],    // optional filters
  "at": "bay7"|[..], "district": "basin"|[..],                    // walk: where you walked in; slot: where it plays
  "meet": true,                          // k need not be scheduled there (the scene brings them); default false: k must be present
  "gate": "g2",                          // marks a gate's decision scene (pack-check ROUTE/GATESLOT)
  "when": {...}, "pri": 0, "cd": 3, "once": true,
  "title": "…",
  "panels": [ {"who": [["rory","cold"]], "cap": "…", "say": [["rory","…"]]},
              {"insert": "cutline", "cap": "…"}, {"phone": true, "who": [["nico","flat"]], "say": [["nico","…"]]} ],
  "ch": [ {"t": "…", "fx": {...}, "need": {...}, "then": [panels], "win": {...}, "lose": {...}} ] }
```

**Panels**
- A `who`/`cap`/`say` panel is drawn as `{bg:<place>, who, cap, say}` on the existing photograph for that place and light.
- `insert` becomes `{kind:"insert", insert}`, using one of the 70 inserts in tr/inserts.json.
- `phone` becomes `{kind:"phone"}`.
- Not allowed (pack-check ENCPIC): `bg`, `shot`, `kind:"photo"|"pov"`, or a new insert id.
- tools/packs.mjs ignores `enc`, so no catalog entry is made.

**Choices**
- Choices go through folk.js `choices(k, ch, title, done, null)`, exactly like a beat's.
- `need`, `fx`, `then`, and a ride with `win`/`lose` (as in open_dawn's duel) all work as written.
- `then` panels follow the same panel rules.
- A failed `need` shows the choice disabled, labelled with the reason ("you can't prove it"), so the player can see that evidence matters.

**Modes**
- `walk`:
  - One COLL entry is appended after Phase A's: `COLL.push(["enc", encFind, encPlay])`.
  - It follows the same rules: one collision a day, a 3-day cooldown per id (`cd`), and never while a dialog is open or a fixed item is due.
  - Candidates are sorted by `pri` (highest first), then by id.
- `slot`:
  - The branch slot hook (`slotHook(5.95,"branch",…)`) queues `pq("enc:"+id)` at the start of the slot.
  - `EV.enc` first moves the player to `at`, the way `playBeat` does for a fixed beat's place, with no collision roll. Then it plays the scene. It does not use up the slot.
  - `HOOK.skipStop` is wrapped so "Skip to …" stops at a due slot scene.
  - pack-check refuses a slot scene on a slot that already holds a fixed beat, a hub or a story seam (GATESLOT).
- `pre`: `SEAM.pre` is wrapped. Matching pre scenes play on race morning, before the existing pre beats, drawn on the pits photograph.
- `post`: race.js `postFlow` gets one step just before the `ev:"post"` beats: `st.push(nx=>HOOK.encPost?HOOK.encPost(nx):nx())`.

**Seen.** `S.bt["enc:"+id]={d,l}` is set when the scene opens, the same "seen" convention beats use. `once` defaults to true.

**Safety**
- Romance effects inside `enc` go through the same `heartOk`/`romOk`/`young` guards as beats, because they use `choices()`.
- pack-check refuses `heart` choices in an `enc` whose `k` is not `rom`. That rule already exists for beats; reuse it.

### 1.5 Gate framework (branch.js)

**`gateSet(g, r, o)`**
- It does nothing when:
  - `rules.branch.gates[g]` is missing;
  - `r` is not in the gate's `routes` and is not `none`;
  - `S.gates[g].r` is already set.
- Otherwise it:
  - writes `{r, dn:S.dn, leg:S.leg, ...o}`;
  - sets the flag `"tr_"+g+"_"+r`;
  - logs one line;
  - runs `GATE_ON[g](r)` (the per-gate consequences in section 4).
- It is called only from inside `did1`/`afterScene` flows: FX `route`, slot hooks, band judging, the confront wrapper and the epilogue.

**Windows**
- `gateWin(g)` covers the legs from `from` to `to`, by `legIdx`.
- The branch slot hook closes a window at the first slot of the leg after `to`:
  - if the gate is open and undecided, it writes `def`;
  - if the gate never opened, it writes `none`;
  - either way the record gets `inf:1`.

**`gateActive()`** returns the first of g1 to g5 whose window holds `S.li` and that is in play:
- g1 from L0 wd1 until it is decided;
- g2 once it is `st:"open"`;
- g3 while a love secret is being kept from a claim holder (`S.sec` not done, kind love);
- g4 while an S.band set at leg index R5 or later is unjudged, or an offer beat from section 4.4 is waiting;
- g5 on the EPI leg until it is recorded.

`worldState().activeGate` returns `gateActive()`, and the key order is kept. `S.cq.gate` stays as Phase A left it.

**Irreversibility**
- The record is write-once.
- The mirrored flag cannot be unset (the FX wrapper plus GATEFLAG).
- Later `route` effects for a decided gate do nothing.
- pack-check (UNREACH) flags data that would contradict a decided route.

### 1.6 Old saves

tour.js `loadSave` gets a `LOADFIX` list, and branch.js pushes `branchInfer` onto it.

`branchInfer(o)` runs after the merge with `fresh()`.
- It acts only when `T.rules.branch.gates` declares the gate in question. That means it never fires on the fixture, so conseq.mjs:126 still loads an old fixture save with `faction===""`.
- It changes the loaded object directly, with no trust deltas and no rumors.
- Each record it writes carries `inf:1`.

| item | inference |
|---|---|
| lane | If `o.made` and `o.faction==""`, set `o.faction` from the first flag present: `mia_vos_signed` gives vos, `mia_boyd_freight` gives boyd, `mia_halyard_signed` gives indie. Otherwise indie. |
| g1 | `{r:<lane>, blood: mia_nico_dawn_won?"won": mia_nico_owe200?"lost":"none"}` |
| g2 | Before R4 wd6: nothing. Past L7: `{r:"none"}`. Inside the window: run the culprit rule from 4.2 now. If it finds a culprit, set `st:"open"` and log the rumor with `witness:false`, so no false evidence appears; evidence comes only from the existing flags. |
| g3 | Past R7: `none`. Otherwise undecided. |
| g4 | Past R8: `fix` if any of `tr_throw_r5`, `tob_band`, `mia_boyd_deal`; `cross` if `tr_boyd_cross`; `clean` if any of `olb_refused`, `tob_teo_no`, `mia_sunday_no`; otherwise `none`. |
| g5 | Never inferred at load. It is recorded at the first epilogue step on the EPI leg (section 4.5). |

## 2. Districts (item 1)

### 2.1 The seven

| id | name the player sees | existing places it holds | risk | character |
|---|---|---|---|---|
| `basin` | Bay 7 & the Basin | bay7, basin, casa, fireboat, rockpit, stpier | 0 | Home turf: the shop, the race venue, Chela's, the fireboat station, and the trip sets that stand for home. **Never gated.** |
| `velvet` | Calle Ocho & the Grove | window (Café Sereno), marina | 0 | Public waterfront: the colada window and the marina in Coconut Grove. Open to all. |
| `stage` | The Lowlight | floodgate | 1 | The club (open 22–29): Sunny's rope, Kiko's taco truck outside, club fights. |
| `sandbar` | Haulover & Stiltsville | dock, stilts, stilt | 1 | Ronny's rental dock, the raft-up, the stilt houses. After dark it is Boyd's water. |
| `penthouse` | Brickell | tower (The Thirty-Ninth) | 0 | The rooftop: Jali's residency, VOS money, a list at the elevator. |
| `river` | The Miami River | riveryard | 2 | Hap's yard and Yoyi's studio by day. After dark the yard works for Boyd. |
| `ocean` | The Speedboat Strip | showroom (Altamar Marine) | 0 | Rival HQ: Rafael's floor, Nico's crimson ski on the turntable. |

- Every name uses words on the mia allow list, or common words. Brickell, Haulover, Stiltsville, Calle Ocho, the Grove and the Miami River are allowed.
- Not used: Star Island, Ocean Drive, South Beach, Velvet Deck, East Jetty.
- The ids stay as the blueprint gives them, for the 3D side.

### 2.2 Doors: gate matrix

The data format is in section 2.3. Two rules sit above the matrix:
- An **invite** opens any door except one shut for `bars`.
- A Phase A **ban** is separate and always wins.

| district | vos | boyd | indie | no lane (opening only) | shut whatever the lane | why (shown to the player) |
|---|---|---|---|---|---|---|
| basin, velvet | open | open | open | open | – | – |
| stage | 10k followers or invite | 10k followers or invite | open | 10k or invite | 3 or more light bars | "Sunny's rope. Ten thousand followers, or somebody's word." For bars: "Not with the patrol reading hulls tonight. Sunny won't let the heat in." |
| sandbar | open by day; at **Night** only with Boyd debt or an invite | open | open by day; at Night only with an invite | as indie | – | Night: "After dark the raft-up is Boyd's water, and you're not his." |
| penthouse | open | invite only | 25k followers or invite | 25k or invite | – | "The Thirty-Ninth has a list at the elevator. You're not on it." |
| river | open by day; at **Night** only with Boyd debt or an invite | open | open | open | Night after `g4:cross` (protection off) | Night: "After dark the yard works for Boyd. You don't, tonight." For cross: "Boyd's men are on the gate. Not for you, not anymore." |
| ocean | open | open | open | open | Nico's grudge 60 or more, except in the boyd lane (Rafael owes Boyd for the floor) | "Rafael's floor won't have you while his son wants your head." |

What `lockedDistricts` shows on L0 day 2, with no invites and 2,400 followers:

| lane | locked |
|---|---|
| vos | `["stage"]`; sandbar and river are also locked at Night |
| boyd | `["penthouse","stage"]`; after a dawn win, `["penthouse"]`, because the win brings a stage invite |
| indie | `["penthouse"]`; sandbar is also locked at Night |

### 2.3 Data (mia/city.json)

- Set `places.<id>.district` on all 15 places. The `district` key already exists in KEYS.place.
- Add a new top-level `districts` block. KEYS.city gains `districts`.

```json
"districts": {
  "stage": {"n": "The Lowlight", "risk": 1,
    "gate": {"open": [{"faction": "indie"}, {"fol": 10000}], "shut": [{"bars": 3}],
             "why": "Sunny's rope. Ten thousand followers, or somebody's word.", "whyShut": "…"},
    "crowd": {"m": "…", "a": "…", "e": "…", "n": "…"},
    "enc": [ … ]},
  "sandbar": {"n": "Haulover & Stiltsville", "risk": 1,
    "gate": {"night": [{"faction": "boyd"}, {"debt": true}], "whyNight": "…"}, … },
  "river": {"n": "The Miami River", "risk": 2,
    "gate": {"night": [{"faction": ["boyd","indie","none"]}, {"debt": true}], "shut": [{"route": "g4:cross", "slot": "n"}], "whyNight": "…", "whyShut": "…"}, … },
  "penthouse": {"n": "Brickell", "gate": {"open": [{"faction": "vos"}, {"faction": ["indie","none"], "fol": 25000}], "why": "…"}, … },
  "ocean": {"n": "The Speedboat Strip", "gate": {"shut": [{"grudge": {"nico": 60}, "faction": ["vos","indie","none"]}], "whyShut": "…"}, … },
  "basin": {"n": "Bay 7 & the Basin", "crowd": {…}, "enc": [ … ]},
  "velvet": {"n": "Calle Ocho & the Grove", "crowd": {…}, "enc": [ … ]}
}
```

How the door conditions read:
- Each condition is an ordinary WHEN object with no owner.
- `open` is any-of. Without it, the door is open to everyone.
- `night` replaces `open` in slot n.
- `shut` is any-of and wins over `open` and `night`.
- An invite overrides everything except a `shut` item that contains `bars`.

**Crowd lines.** Step 1 writes these, as plain sentences in the house register.

| district | m | a | e | n |
|---|---|---|---|---|
| basin | Rory's coffee, the strip's roll-ups going up one by one, a radio on low. | Riders hosing down at the Basin ramp. Nadège's crew walks the barge line. | Grills on the Basin seawall. At Bay 7, whoever's around brings ice. | One sodium light over the strip. Bay 7 is the only door still lit. |
| velvet | A queue at Café Sereno's window: coladas and the day's first rumor. | Brokers and dock hands at the marina in the Grove, everyone selling something. | Sunset at the marina rail. People who want to be seen stand where the light is. | The window's shutter is down. The last boats creak on their lines. |
| stage | Shuttered. A taco truck generator hums in the lot. | Shuttered. Somebody hoses the sidewalk. | The lot fills early. Kiko's truck has a line. | A rope, a line, bass through the wall. Sunny decides who's inside. |
| sandbar | Ronny's rental dock opening up. The inlet is flat and pale. | Boats rafted up on the sandbar, forty phones, music from every stern. | Rental skis come in. The flats go copper. Stiltsville stands on its legs. | Dark water and running lights. Out here, after dark, it's Boyd's bay. |
| penthouse | Glass towers, valet stands, people on phones. | The Thirty-Ninth's pool deck: sunglasses, contracts, nobody in the water. | Jali's set warming up on the roof. A list at the elevator. | The roof at full volume. The doormen sell photos, and everyone knows it. |
| river | Hap's coffee on the yard's bench, a hull on stands under a tarp. | Grinders and resin. Yoyi's studio door is open a crack above the yard. | Tugs on the river, freight going out. Somebody is always watching the gate. | Sodium light on wet concrete. The yard works late, and not for itself. |
| ocean | Altamar Marine's floor polished to a mirror before the doors open. | Nico's crimson ski on a turntable. Buyers, a photographer, Rafael's handshake. | The strip's showrooms closing. Rafael counts the day on the floor. | Dark showrooms, alarm lights blinking. Nothing to see but your own reflection. |

### 2.4 How the engine reads them

**`dGate(at)`** (branch.js)
- Returns `{d, why}` when the door of `districtOf(at)` is shut to you now, and null otherwise.
- It reads `CITY0.districts`. A town with no `districts` block always gets null. That covers every road town and the fixture.

**`go`.** branch.js wraps the current `go`, which is conseq.js's wrapper around world.js's wrapper around folk.js's `go`:

```js
const goBr0=go;
go=function(x){const to=HOOK.resolve(x)||x,g=L[to]&&to!==S.at?dGate(to):null;
  if(g&&!dYield(to)){const c=CQ();if(c.bp["d:"+to]===now())return;c.bp["d:"+to]=now();
    cut(dName(g.d),[{bg:to,who:[],cap:g.why}],[["Go on",0]],{src:"door:"+to});return}
  return goBr0(x)};
```

- `dYield(to)` lets you in anyway when any of these holds:
  - a waiting beat with an `id` is at `to` (`placeActs(to).some(a=>a.id)`);
  - a promise is due there today;
  - a date plan is set there;
  - an unshown demand comes from someone at `to`;
  - a slot scene's `at` is `to`.
- Fixed beats, seams, `FX.go`, arrivals, calls and slot scenes never pass through this wrapper, so no fixed content can be blocked.

**Map** (map.js)
- A pin whose place has a shut door, or a Phase A ban, gets `class="closed"` and `aria-label="<name>, closed: <why>"`.
- Tapping it still calls `go`, which shows the door card.

**`HOOK.dShut(at)`**
- `HOOK.closed` is not widened, so date plans and talk.js stay open.
- Add `&&!HOOK.dShut(where)` to talk.js line 95 only, so live lines never walk you through a shut door.

**placeActs**
- The internal `placeActs` is not filtered; the walk is refused instead.
- `CITY.api.placeActs(at)` and `doAct(i,at)` return only entries with an `id` when `at` is not `S.at` and sits in a shut district. That matches Phase A's ban rule.
- world.mjs calls the internal function, so it is unaffected.

**Here** (ui.js `hereView`). Show one line under the place name: its district's `crowd[slotId(S.sl)]`, when there is one.

**`apiDistricts()`** (api.js) keeps the pinned key order `id,name,locked,lockReason,heatRisk,present,places`. It changes in three places:
- `locked = !!dGate(firstPlace) || bans.every(Boolean)`.
- `lockReason` is the door's `why` when the door shuts the district, and Phase A's ban reason otherwise.
- `heatRisk = min(3, Phase A value + (bars>=1 ? district.risk : 0))`.

With no districts block nothing changes, so api.mjs:110/120 and conseq.mjs:669 hold.

**`worldState().lockedDistricts`** keeps its code: `apiDistricts().filter(d=>d.locked)`.

**New getter `CITY.api.district(id)`**
- Returns `{id, name, locked, lockReason, heatRisk, present, places, door:{shut, why, invite}, crowd, risk}`.
- On the fixture it returns `door:null, crowd:null, risk:0`.

### 2.5 Clientele by time of day

The real clientele are the `sched` rows. Step 2's lane rows use only existing (person, place, light) kits, except Nadège's.

| district | morning | afternoon | evening | night |
|---|---|---|---|---|
| basin | Rory (bay7 from 7); Nadège at bay7 Mon/Wed 8–11, **vos lane only (new kit, 2 pictures)**; Hap at the Basin R8 wd3 | Mateo and Kiko at bay7 (**Kiko's row gets `when:{faction:["boyd","indie","none"]}`**: the strip's crew stays away from a chrome ski); Jali at the Basin Mon–Wed 12–17; Vale L0 wd4 | Nadège at the Basin 15–20; Yanet at casa 17–22; **Ronny at bay7 18–21 every day in the boyd lane** (`when:{faction:"boyd"}`; the kit exists) | Rory; **Jali at bay7 21–25 Mon–Wed in the indie lane** (`when:{faction:"indie"}`; the night kit exists); Vale L7 wd4 |
| velvet | at the window: Kiko, Sunny, Rory (Mon/Wed/Fri), Reese, Mateo, Jali (Sun/Thu), Yoyi (Sun) | Boyd at the marina on Tuesdays; Nadège (L4) | Mateo at the marina 18–24 | – |
| stage | – | – | Kiko 18–26 | Sunny Tue/Fri/Sat; Kiko; Yoyi (R8) |
| sandbar | Ronny at the dock 8–18; Hap L0/L2/L4 wd2 | Nico on Sundays 13–18; Sunny on Sundays; Reese at weekends | – | Boyd (the stilt house, any hour) |
| penthouse | Nadège Tue/Thu 8–12 | – | Jali Sun/Thu/Fri/Sat 17–26 | Sunny Mon/Wed/Thu; Nico Fri/Sat 22–26 |
| river | Hap 5–21 | Yoyi 13–28 | Hap and Yoyi | Yoyi |
| ocean | – | Nico 10–18 (L0, L4, R8) | – | – |

### 2.6 District encounters driven by state

Step 2 and Step 4 write these.
- Every encounter fires from a stated condition, never as filler.
- Phase A's five collisions keep first claim on the day.
- Every scene below is an `enc` in mode `walk` unless marked otherwise.

| district | id | fires when | what happens |
|---|---|---|---|
| basin | `enc_basin_shots` (Step 2) | vos lane, L0–L2, at bay7 in the afternoon or evening, Rory's trust 49 or less | Gate 1 route C's threat: Rory and the chrome decal sheet. "Whose shop is this?" |
| basin | `enc_basin_mangoes` (Step 2) | boyd lane with `mia_boyd_freight`, L2–L4, at casa in the evening, Yanet present | A crate of mangoes on Chela's carport with no card. Yanet asks who sends mangoes. |
| basin | `enc_basin_loft` (Step 2) | indie lane, at bay7 at Night, Jali present | Jali has the loft speakers out. |
| basin | `enc_basin_worry` (Step 3) | a claim holder with worry 70 or more is present (after a DNF fork) and has no written `ult` left | Their worry, said to your face. "Walk away" sets `lock` on them for 2 days. "I'll ride clean" makes a `promise` (no DNF next race). |
| velvet | `enc_velvet_rope` (Step 2) | Sunny present, Sunny's bond 30 or more, `shut:"stage"` | Sunny puts you on the Lowlight's list (`invite:"stage"`). |
| velvet | `enc_velvet_stare` (Step 3) | `fork:{nico:"lost"}` with Nico present, or `fork:{camille:"lost"}` with Camille present (R8) | A stare-down at the window. "Take it to the water" is a ride duel, with grudge or respect after. |
| stage | `enc_stage_rope` (Step 4) | you walked in on an invite, Kiko present | Kiko at the rope: "Who let chrome in?" (vos) or "Boyd's rider in my lot" (boyd). |
| stage | `enc_stage_fight` (Step 4) | Nico present (R8 wd6 at the Lowlight, or L4 Fri/Sat after the tower) and Nico's grudge 40 or more | A shove at the bar. Take it outside (a ride duel, heat +4) or walk. |
| sandbar | `enc_sandbar_console` (Step 4) | boyd lane, at the dock at Night, with Boyd debt above 0 or `mia_boyd_freight` | Boyd's center-console idles in. A word on the next run (a pointer to the yard's Night runs) and a gift. |
| sandbar | `enc_g2_sprint_nico`, `enc_g2_sprint_ronny`, `enc_g2_stilt` (Step 2) | Gate 2 route `water`, L7 Night | The midnight answer (section 4.2). |
| penthouse | `enc_pent_c14` (Step 4) | vos lane, at the tower, bars 2 or more | Vos's assistant on clause 14 (no public scandal at 2 or more bars). Lie low (heat −4, mood −5), or "My nights are mine" (`spm:-8`). |
| penthouse | `enc_pent_list` (Jali's, in mia/lines/jali.json, Step 2) | Jali present, Jali's bond 40 or more, `shut:"penthouse"` | `invite:"penthouse"` |
| river | `enc_river_crew` (Step 4) | vos or indie lane, at the yard in the evening, with Boyd debt above 0 or `route:"g4:cross"` | Boyd's men at the gate: "The man says hello." |
| river | `enc_river_respray` (Step 4) | boyd lane, at the yard, wanted description live (`desc:true`) | Hap points at the booth: a pointer to world.js's existing respray act. |
| ocean | `enc_ocean_floor` (Step 3) | `fork:{nico:"won"}`, at the showroom, Rafael present or `meet` | Rafael: "My son says the water was lucky." Respect or grudge. |
| ocean | `enc_ocean_mock` (Step 3) | `fork:{nico:"lost"}`, at the showroom, Nico present | Nico on his own floor offers revenge (a ride duel). |

## 3. Factions (item 2)

### 3.1 The commit

open_offers ("Who you owe first", L0 wd1, inside the opening; k7 pins its three labels) keeps its three choices. Only `fx` keys are added, so no picture is re-billed.

| choice | added fx |
|---|---|
| Vos | `route:{g1:"vos"}, press:"VOS Capital signs a privateer out of Hialeah. The agency promises chrome by Wednesday."` |
| Lourdes | `route:{g1:"indie"}, press:"Halyard Marine puts one sticker on a Bay 7 ski. No money to speak of, and no strings."` |
| Boyd | `route:{g1:"boyd"}, press:"A Hialeah shop pays its rent early. Nobody on the strip asks how.", rumor:{tag:"boyd_deal", secret:true, witness:"rory", about:"boyd"}` |

`GATE_ON.g1(r)` does three things.

1. **Lane.** It calls `factionSet(r,{scale:rules.branch.gates.g1.scale})`.
   - At 0.5 that gives: own lane +2, other heads −5, other key people −3.
   - Boyd's existing `tk:{rory:-5}` stays.
2. **Blood.** It reads the duel just played (open_dawn runs before the offers): `blood = mia_nico_dawn_won ? "won" : mia_nico_owe200 ? "lost" : "none"`.
   - Won: an invite to `stage` for 2 legs, L0 and L2 (the club wants whoever beat Altamar's son). Plus the `blood.press.won` headline: "Nico Altamar loses a dawn match race on the lagoon to a ski with no sponsor."
   - Lost: the `blood.press.lost` headline: "Nico Altamar takes a dawn match race on the lagoon, and two hundred dollars."
   - Grudge is not added again: open_dawn's win already gives Nico grudge +8 and respect +4.
3. **Gate 2 motive.** A won duel makes Nico the Gate 2 culprit (section 4.2).

`factionAuto` stays false. gossip.js's sign wrapper and debt wrapper never commit a lane, because `S.faction` is already set at the opening.

### 3.2 What each lane opens and closes

Two things follow different sources, on purpose:
- Lane-specific *beats* follow the Gate 1 flags (`mia_vos_signed`, `mia_boyd_freight`, `mia_halyard_signed`), which never change.
- *Doors, Bay 7's clientele and encounters* follow `S.faction`, which a betrayal can change.

History stays history, and the turf follows the lane.

| | vos | boyd | indie |
|---|---|---|---|
| doors | penthouse open; stage needs 10k or an invite; sandbar and river shut at Night without debt or an invite | sandbar and river open at Night; ocean open even when Nico is hot; penthouse by invite only; stage needs 10k or an invite | stage open; penthouse needs 25k or an invite (Jali's list); sandbar at Night by invite |
| Bay 7 | Nadège on Mon/Wed mornings; Kiko gone | Ronny every evening | Jali on Mon–Wed nights |
| beats only this lane has (existing content) | vos_wrap, nadege_walk, vos_content, chela_billboard, vos_review (c14/up/flat), ari_grant, ari_clip_vos, marlo_party, nadege_raid_signed, nadege_neglect, nadege_vote_dirty, vos_bail | boyd_l0run (L0 wd5 Night), boyd_inlet (freight), rory_rig, the collector collision, the yard's Night runs | ronny_case (L0 wd5 Night), vos_review_halyard (and _low), Lourdes's arc, tr_next_lourdes |
| encounters | enc_basin_shots, enc_pent_c14 | enc_basin_mangoes, enc_sandbar_console, enc_river_respray | enc_basin_loft |
| pressure | clause 14; the street calls it selling out | heat, Chela's and Yanet's trust, collectors | money; both VOS and Boyd lean on you (Gate 2's "squeeze" culprit) |
| endings it leans toward | Crown, or Fall if Vos falls and you are ruined | Phantom, or Fall | Crown or Burn |

### 3.3 Switching lanes: betrayal scenes only

Each betrayal is an `enc` with a choice carrying `betray:"<lane>"` and a flag. `factionBetray` does the rest: the old head is banned and scarred, the old key people lose 15 trust, and the rumor goes out.

| id (file, step) | from → to | where and when | fires when |
|---|---|---|---|
| `enc_betray_boyd` (mia/lines/boyd.json, Step 2) | vos or indie → boyd | stilt or marina, L4–L7, walk | `faction:["vos","indie"], debt:true` |
| `enc_betray_vos` (mia/lines/vos.json, Step 2) | boyd or indie → vos | tower, L4–R8, walk | `faction:["boyd","indie"], fol:25000` |
| `enc_betray_indie_v` (tr/lines/rory.json, Step 2) | vos → indie | bay7, L7–R8 | `faction:"vos", flag:"mia_vos_cut"` (the review cut you) |
| `enc_betray_indie_b` (tr/lines/rory.json, Step 3) | boyd → indie | bay7, R5–R8 | `faction:"boyd", route:"g4:cross"` |

Each has two choices:
- Switch: `betray`, plus a flag such as `tr_betray_vos`.
- Stay: a small trust move.

There is no other way to switch, and no menu for it.

### 3.4 Old saves with no lane

See section 1.6. Flags decide the lane, and indie is the default for a made season. The faction is set directly, without `factionSet`'s deltas or rumor, so loading changes no relationship.

## 4. The five gates (item 3)

### 4.1 Gate 1: Opening blood (L0)

- **Opens** at the opening (L0 wd1).
- **Closes** at the end of L0. The default, indie, applies only to old saves.
- **Grows from:**
  - open_dawn (the $200 duel);
  - open_offers;
  - boyd_l0run and ronny_case (the L0 wd5 Night var group `mia_flash`);
  - vos_wrap.

| route | record | exists afterwards | gone afterwards |
|---|---|---|---|
| vos (Vos's card) | `tr_g1_vos` | the vos lane (3.2); enc_basin_shots; Nico becomes the default Gate 2 suspect (VOS's inside-track politics) | Kiko at Bay 7; sandbar and river at Night |
| boyd (Boyd's favour) | `tr_g1_boyd` | the boyd lane; boyd_l0run plays L0 wd5 Night (existing var); Boyd's debt clock; the mangoes | the penthouse (invite only); Lourdes's arc |
| indie (Lourdes) | `tr_g1_indie` | the indie lane; ronny_case; Jali at Bay 7 | the penthouse, until 25k or Jali's list |
| blood "won" (independent of the lane) | `g1.blood` | stage invite for L0–L2; Nico is the Gate 2 culprit; the won headline | – |

### 4.2 Gate 2: The cut line (R4 to L7)

**Grows from**
- rory_sabotage_dx and rory_sabotage_nico (R4 `pre`);
- nico_rip (R4 wd5 a: covered or exposed);
- pat_suite's double-cross (R2);
- ronny_case, and Ronny as holder.

**Opens.** At the first slot of R4 wd6 (before the pre seam), the branch slot hook runs `g2Culprit()`. The first rule that holds wins:

| # | culprit | rule | witness (the gossip bus's evidence) |
|---|---|---|---|
| 1 | boyd | `pat_throw_r2_dx` (you crossed the R2 book) | mateo |
| 2 | nico | `nico_exposed`, or `g1.blood==="won"`, or Nico's grudge 60 or more, or the vos lane | quinn |
| 3 | boyd | the indie lane and `S.debt.boyd>0` (the squeeze) | mateo |
| 4 | ronny | `mia_ronny_holder` and `mia_flash_ronny` and not `mia_ronny_paid` (he took your fall and was never paid) | mateo |
| – | none | otherwise | `S.gates.g2={r:"none"}`; nothing is cut this season |

With a culprit, the hook:
- writes `{st:"open", c, w}`;
- logs `rumorLog({tag:"sabotage", actor:c, target:c, secret:1, witness:w, x:"Somebody cut the fuel line on your ski."})`;
- keeps the fact's id as `fid`.

Mateo and Quinn are at the R4 pits (their rows), and Mateo is also at Bay 7 by day on L7. In every case the witness is reachable before the decision.

**Evidence, never dice.** `WHEN.evidence:"g2"` holds when any of these is true:
- `g2.ev` is set (FX `clue`).
  - The existing rory_sabotage_dx and rory_sabotage_nico get `clue:"g2"` on their single choice, because Rory names the paint.
  - The new `_b` discovery scenes below also give it.
- The fact's `read` is not empty: the witness told you, through their greeting's `rumorSay`. If `rumTalks` withholds secret facts, Gate 2 adds one exception: a fact with `g:"g2"` can always be told to you by its witness.
- The fact is leaked or public (a clip, a spread).

**Discovery.** These are `pre` scenes at R4 wd6, in tr/lines/rory.json, written in Step 2. Their conditions exclude the two existing beats, so exactly one scene plays per culprit.

| id | when (owner rory) | gives |
|---|---|---|
| rory_sabotage_dx (existing) | `t:60, flag:pat_throw_r2_dx` | + `clue:"g2"` |
| rory_sabotage_nico (existing) | `t:60, flag:nico_exposed, noflag:dx` | + `clue:"g2"` |
| `g2_found_boyd_a` | `culprit:"boyd", tx:59` | no clue: Rory found the cut and keeps his guess |
| `g2_found_boyd_b` | `culprit:"boyd", t:60, noflag:"pat_throw_r2_dx"` | clue |
| `g2_found_nico_a` | `culprit:"nico", tx:59` | no clue |
| `g2_found_nico_b` | `culprit:"nico", t:60, noflag:"nico_exposed"` | clue |
| `g2_found_ronny` | `culprit:"ronny"` | no clue |

**Decision**
- The scene is `g2_line_<c>`, a `slot` scene at **L7 wd1 Night at bay7**. That slot is free in the L7 table in bible 1.3, and Rory's night kit exists.
- It carries `gate:"g2"` and `when:{route:"g2:-", culprit:c}`.
- Window close: at the first slot of R5, a gate still open gets `swallow` (inferred).

| route | need | nico | boyd | ronny | exists afterwards | gone afterwards |
|---|---|---|---|---|---|---|
| expose | evidence | a Feed line naming Altamar Racing's crew; `grudge:{nico:20}`; `rform:{nico:{launch:-0.01}}` for R5 (the shape camille.json uses); `fol:3000` (Quinn airs it) | a blind item about "a bookmaker's man in the pits"; `tk:{boyd:-15}`; a Boyd demand `pay 2000, stake heat` | Ronny named: `flag:tr_g2_ronny_out`, and his road row gets `noflag:"tr_g2_ronny_out"` | `enc_g2_target_nico` (R5–R8: Nico comes after you; take it to the water); you are a target | Ronny on the road crew (ronny route) |
| leverage | evidence | `flag:nico_leverage` (existing) and `respect:{nico:-10}` | `debt:{boyd:"clear"}` (the favour comes off the books), `tk:{boyd:-10}` | `tk:{ronny:-10}`, `flag:tr_g2_ronny_owes` | nico route: nico_intent (R8) opens its owned path | nico route: nico_venturi, nico_lake, nico_cut and nico_dealer all need `!nico_leverage`, so they vanish |
| water | – | `enc_g2_sprint_nico`: sandbar at Night on L7, `meet:true`; a ride duel (`{mode:"duel", rival:"nico", laps:1, night:true}`, as in open_dawn), `heat:6`; win: respect +10, grudge −10; loss: grudge +10 | `enc_g2_stilt`: cut his skiff loose off the stilt house; `heat:6, fol:3000, tk:{boyd:-10}` | `enc_g2_sprint_ronny`: the same ride, against Ronny | street clout, heat | – |
| swallow | – | `tk:{rory:-4}, mood:-5` | same | same | – | – |

- `GATE_ON.g2` sets `g2.st="done"`.
- Left out on purpose:
  - a blackmail-into-romance option (the bible's leverage rule);
  - a stewards' penalty on the water (race tuning is out of scope).
- `rform` is the existing light form effect.

### 4.3 Gate 3: Caught (L4 to R7)

**Grows from**
- love secrets (`S.sec`);
- Phase A's jealous collision (evidence: a witness walks in);
- the bus's confrontation when a kept secret reaches a claim holder (`rumLearn`);
- each person's written leak scenes (`LN[o].leak`);
- the existing beats that make secrets: camille_412, lux_olbia, nour_crew, nour_pier, valeLeak, and the paparazzi collision.

**Opens** on the first call to `confront(i,o)` inside the window where `i>=0` and `S.sec[i].kind==="love"`.
- That only happens on evidence, because Phase A put every path to it behind a witness, a clip or a spread.
- branch.js wraps `confront`. Outside the window, once g3 is decided, or when there is no secret, the wrapper calls love.js's `confront` untouched.

**The scene** is the person's written `leak.confront` scene if one holds, else Phase A's engine card. Its choices are deterministic. They replace the lie odds and the 50% roll, for this one confrontation only.

| route | choice | effects | exists afterwards | gone afterwards |
|---|---|---|---|---|
| honest | "Tell the truth" (or "Blame the moment" for a kiss) | Truth: `scar(o,10,5)`, jealousy +30. Together (3) or All in (5) becomes a break (8); Seeing (6) costs bond −3. Blame: `scar(o,5,5)`, jealousy +15. | the break, and the way back through existing chats and amends | – |
| leak | "Lie" (it fails, because they hold the evidence) | `scar(o,30,20)`; `setSt(o,4)` (ex); `lockSet(o,{days:5,why:"lied"})`; `FX.spread` on that fact (now public); a headline from the `kiss` pool; in the vos lane, a clause 14 breach if bars are 2 or more (existing `sponsorBreach`) | o as an ex in the dock and epilogue cards | `heartOk(o)` refuses every heart move with o for the rest of the season (the wrapper reads `g3.r==="leak" && k===g3.k`) |
| ult | "Walk out" | If the other person is a partner, `demandAdd(o,{tpl:"drop",o:w})`; else `ultStart(o)` if o has a written ultimatum left; else `lockSet(o,{days:3})`. Also `S.br.g3w={k:o, leg:<next race leg>}`: o is not at that leg's pits (a `HOOK.where` wrapper returns null), and race morning costs mood −10. | Phase A's demand clock | o at that race weekend |
| none | the window closes at R8 | – | – | – |

The blueprint's "agreement, if open" route is left out.
- Nobody has `open` set, and the romance brief makes agreements "if Dustin wants them".
- The engine checks `P[o].open===true` and then offers "Say what we are out loud", which gives route `open`.
- `open` is not declared in the routes until a Phase C data change sets the trait. That keeps ROUTELEAD honest.

### 4.4 Gate 4: The book's offer (R5 to R8), the player's own moto only

**Grows from**
- olb_tender (R5 wd3 a: $40,000 to finish behind Camille in moto 2);
- tob_teo (R7 wd1 Night: a band);
- boyd_sunday (R8 wd5 Night: "Make sure Camille loses Sunday");
- money.js's band machinery: `FX.band`, then `throwVerdict` (ok, obvious, outside, dx), then `bandJudge`, then `bandMoney`.

The machinery judges only *your* place, against a story rival: `vs`/`behind` are Camille. REAL_RIDERS never enter it.

**Decided by** the first of these, at leg index R5 or later:
- `HOOK.bandJudge`, wrapped:
  - verdict `ok` or `obvious` gives `fix`;
  - `outside` gives `fix` with `v:"outside"`;
  - `dx` gives `cross`.
- A refusal effect added to the data: each of these choices gets `route:{g4:"clean"}`:
  - olb_tender choice 3 (`olb_refused`);
  - tob_teo choice 3 (`tob_teo_no`);
  - boyd_sunday choice 2 (`mia_sunday_no`).
- A stall decides nothing.
- Window close at R9's first slot gives `none`.

| route | effects (money.js's existing effects are kept) | exists afterwards | gone afterwards |
|---|---|---|---|
| fix | Existing: the envelope goes into dirty money; the stewards' fine on `obvious`; debt on `outside`. New: `enc_g4_telemetry`, a `post` scene that weekend (k rory, `when:{route:"g4:fix", tx:69}`): own it (`t:-8`) or lie (`t:-15`). That makes Rory's existing split epilogue (`side:boyd, tx:40`) reachable without a mid-season walkout. | tob_teo's band and boyd_sunday still come: you are in the book | – |
| cross | Existing: `tr_boyd_cross`, read by nothing until now. New: `debt:{boyd:crossDebt}`, 10,000 (Boyd puts a number on the insult). That brings Phase A's collector to you at home, and boyd_sunday (which needs debt) plays at R8. The river door shuts at Night. `enc_g4_cut` is a `pre` scene at the next race leg (k rory): a nicked steering cable (insert `cutline`), wear +10. `enc_betray_indie_b` opens. | collectors, sabotage, Rory's way back to indie | tob_teo's band choice (it gets `need:{route:["g4:-","g4:fix"]}`); river protection |
| clean | `tk:{rory:4}`. The squeeze is the money you don't get. | – | tob_teo's band choice (same `need`); later offers never ask again, though boyd_sunday still plays if you owe him: the debt is not the offer |
| none | – | – | – |

### 4.5 Gate 5: How it ends (EPI)

**Grows from**
- hav_bag (R9: run it or leave it);
- the R6 side pick (gyr_phone, doors 1–4, which sets `S.side`);
- boyd_houseboat (`mia_boyd_book`);
- law.js's warrant (`tr_warrant`, served at a Miami landing);
- money.js `ruined()` (the ski sold, or Bay 7 lost for unpaid rent);
- epi.js's `verdict()`.

**Recorded** on the first `epilogue()` call on the EPI leg, as `gateSet("g5", endingOf().id, {t})`. An old save that is already mid-epilogue records it on its next `epilogue()` call.

```js
function endingOf(){ // read-only: no sideFix() here (it writes); side "default" is read as Boyd's below
  const pin=flagOn("hav_bag_pinched")||!!BRR().epiPinch, ruin=typeof ruined==="function"&&ruined(), side=S.side||"";
  if(pin||ruin)return {id:"fall",t:pin?"Indicted":"Foreclosed"};
  if(flagOn("tr_gone"))return {id:"burn",t:"Burn the Boats"};
  const owned=(side==="boyd"||side==="default")&&!flagOn("tr_boyd_fell");
  if(owned||side==="teo"||flagOn("mia_boyd_book")||(S.faction==="boyd"&&GR("g4")==="fix"))return {id:"phantom",t:"Phantom of the Cut"};
  return {id:"crown",t:"Crown of Biscayne"};}
```

`S.br.epiPinch` is set by a branch wrapper on `EV.pinch` when `leg().kind==="epi"`. That case is the warrant served at Miami arrival.

| ending | verdict frames under it | lanes that reach it (proved in tests) |
|---|---|---|
| Crown of Biscayne (clean legend) | Plate One, Desert Crown, The Long Way, Witness (side brito or kerr) | vos and indie; boyd after `tr_boyd_fell` or a betrayal |
| Phantom of the Cut (underground) | Bought and Paid, Owned, Freight, the book | boyd; also vos or indie through side boyd or teo at R6 |
| Indicted / Foreclosed (fall) | Pinched, or any frame with the money Ruined | every lane |
| Burn the Boats (runaway) | Gone: alone, with a ticket left for whoever loves you; never a couple on the run | every lane (side none at R6, then the bag) |

**Where it plays**
- `epiSteps()` gets `{id:"ending"}` between the last noche step and `{id:"verdict"}`.
- The step plays `tr/endings.json` `ends[<id>]`: the first entry whose `when` holds, or else the last entry, which has no `when`.
- It uses card and insert panels only, with the title `t`.

**Pins kept**
- The verdict card does not change: its title is the frame, with 4 rows (k7:348).
- `verdict()` returns one extra field, `ending:{id,t}`.
- The end card's rows become `[...v.rows, ["Ending", <family name>], ["Credits", CREDITS]]`. k7:381 checks only `/Credits/` and the labels.
- The k7:373 order pins hold: the new step's title comes after "Next season" and before the verdict's "Plate One".

**Relation to other endings**
- Per-person endings are untouched and play as before: the dock, the wait, the cards, Wake Line, the noche groups and the next-season text.
- The four endings are the season's family over them.
- `S.over="season"`, `fin.done` and "New season" do not change.

**Indicted / Foreclosed is a survival epilogue, not a reset.**
- Noche Buena still plays (tr_noche_pinched exists).
- `tr_next_unknown_out` is the next season's first text.
- "New season" carries the racer over.

## 5. Race forks (item 4)

branch.js wraps `weekendBook(g,rep)`:

```js
const wb0=weekendBook; weekendBook=function(g,rep){const r=wb0(g,rep); forkBook(g); return r}
```

- This runs before `postFlow`, so `post` scenes can read the result.
- `forkBook` does nothing for a skipped weekend, a forfeited weekend or a DNS.
- Otherwise it handles each `k` of `rivalIds()` that has a place in `x.rv`.

| result vs k | test (from `S.res[leg]`) | effects (numbers from `rules.branch.fork`) |
|---|---|---|
| won | `x.ahead.includes(k)` and you finished | `rv.last="won"`, `w++`. Grudge +8, unless rivals.js's `rvEvent(k,"win")` already fired this weekend (you 1st, k 2nd). A headline from tide pool `won_<k>`. An invite until the end of the next Miami leg: `penthouse` for Nico (his table at the Thirty-Ninth is yours) or `sandbar` for Camille (the raft-up wants whoever beat the champion). Claim holders with `dz:"thrill"` get spark +6, only where the stance table gave them nothing for this band. |
| lost | `x.behind.includes(k)` and you finished | `rv.last="lost"`, `l++`, `rev=1`. A headline from tide pool `lost_<k>`. `FX.spm(-5)` once a leg (the poached shoot). The revenge encounters offer a ride duel: `enc_velvet_stare`, `enc_ocean_mock`, and `enc_<k>_revenge` on road legs, where Nico and Camille have bar and party rows. Once one is used, `rev=0`. |
| dnf | `x.band==="dnf"` or `x.crash` | `rv.last="dnf"` and `d++` for every rival in the field. `pay(800,"repairs")` (money.js). Worry +20 for each claim holder the stance table gave no `wo` this weekend, so a fear partner's +25 is not stacked. Any claim holder now at worry 70 or more gets `ultStart(k)` if they have a written ultimatum left; otherwise `enc_basin_worry` waits for them. Sponsor mood is not cut again: weekend6 already cuts it by band. |

- The gossip spine needs no second fact: `rumRace` already sends one fact a leg, and "beat" demands settle from it.
- Forks feed:
  - Gate 2's culprit rule (Nico's grudge);
  - the ocean door (Nico's grudge 60 or more);
  - invites to the penthouse and the sandbar;
  - the revenge and stare-down encounters;
  - Gate 3, indirectly (a thrill lover's spark);
  - `WHEN.fork`, for any writer.

## 6. Content to write (item 5)

Writing rules:
- All of it is in the WRITING.md register: plain sentences, specific details, adult stakes, tension and implication. Nights fade at the door.
- No player name and no parents of the player.
- Never "jet ski": say ski or hull.
- No real people or businesses, no "Vice", nothing from GTA.
- pack-check's word, deny and crime lists check every scene's text.

| step | file | what | size | pictures |
|---|---|---|---|---|
| 1 | mia/city.json | `districts` block (names, doors, why lines, 28 crowd lines); `district` on 15 places | about 45 short lines | 0 |
| 1 | tour.json | `rules.branch` (on, enc, fork, `gates:{}`) | numbers | 0 |
| 2 | tour.json | gates g1 (with the blood press lines) and g2 | 2 lines | 0 |
| 2 | mia/lines/open.json | open_offers: `route` and `press` on its 3 choices; a secret `rumor` on Boyd's | 3 headlines | 0 (fx only) |
| 2 | mia/people.json | kiko (`when`), ronny (boyd row), jali (indie row), **nadege at bay7 Mon/Wed 8–11 (vos)** | 4 rows | **+2 (Nadège's day kit at Bay 7)** |
| 2 | mia/city.json | enc_basin_shots, enc_basin_mangoes, enc_basin_loft, enc_velvet_rope | 4 scenes, about 2 panels and 2–3 choices each | 0 |
| 2 | mia/lines/jali.json | enc_pent_list | 1 scene | 0 |
| 2 | mia/lines/boyd.json, vos.json | enc_betray_boyd, enc_betray_vos; enc_g2_stilt | 3 scenes | 0 |
| 2 | tr/lines/rory.json | `clue:"g2"` on rory_sabotage_dx and rory_sabotage_nico; g2_found_boyd_a/_b, g2_found_nico_a/_b, g2_found_ronny (`pre`); g2_line_nico, g2_line_boyd, g2_line_ronny (`slot`, 4 choices); enc_betray_indie_v | 9 scenes | 0 |
| 2 | tr/lines/nico.json | enc_g2_sprint_nico, enc_g2_target_nico | 2 scenes | 0 |
| 2 | mia/lines/ronny.json | enc_g2_sprint_ronny | 1 scene | 0 |
| 2 | people.json (ronny) | road row gets `noflag:"tr_g2_ronny_out"` | 1 row edit | 0 |
| 3 | tour.json | gates g3 and g4 (with crossDebt) | – | 0 |
| 3 | tr/press.json | tide pools `won_nico`, `lost_nico`, `won_camille`, `lost_camille`, 3 headlines each | 12 headlines | 0 |
| 3 | olb/lines/aurelio.json | olb_tender choice 3: `route:{g4:"clean"}` | fx | 0 |
| 3 | tob/lines/togar.json | tob_teo choice 3: `route:{g4:"clean"}`; the band choice: `need:{route:["g4:-","g4:fix"]}` | fx and need | 0 |
| 3 | mia/lines/boyd.json | boyd_sunday choice 2: `route:{g4:"clean"}` | fx | 0 |
| 3 | tr/lines/rory.json | enc_g4_telemetry (`post`), enc_g4_cut (`pre`), enc_betray_indie_b | 3 scenes | 0 |
| 3 | tr/lines/nico.json, camille.json | enc_nico_revenge, enc_camille_revenge (road legs, walk) | 2 scenes | 0 |
| 3 | mia/city.json | enc_velvet_stare, enc_ocean_floor, enc_ocean_mock, enc_basin_worry | 4 scenes | 0 |
| 4 | tour.json | gate g5 | – | 0 |
| 4 | tr/endings.json | `ends`: crown (champ / witness / default), phantom (book / owned / freight), fall (Indicted / Foreclosed), burn (one entry). Inserts used: plate, twocoffees, wheelplate, trophy, goldchain, ledger, keys, cash, bailslip, rollup, billboard, ticket, postcard, sternlight. | 9 entries, 2–3 panels each | 0 |
| 4 | mia/city.json | enc_stage_rope, enc_stage_fight, enc_sandbar_console, enc_pent_c14, enc_river_crew, enc_river_respray | 6 scenes | 0 |

- **Size.** About 47 scenes and cards plus 17 headlines: roughly 4,000 words of new text.
  - Engine strings in branch.js are labels only, such as "Go on"; door refusal titles come from district names.
  - Every line the player reads is in a checked data file.
- **Pictures: +2.** mia goes from 1246 to 1248 of 1260. tr, epi and every town are unchanged.
- **Re-billing.**
  - Existing beats get only `fx`, `when` and `need` additions. Never edit their `at`, `slot` or `scene`, and never insert panels or choices into them.
  - Each step runs `cp -r netlify/lib/catalog <scratch>/libcopy && node tools/packs.mjs --lib <scratch>/libcopy`. It must report exactly the new tags listed here: 0 for Steps 1, 3 and 4, and 2 for Step 2.
- **Register sample** (enc_basin_shots, Rory, cold):
  - Caption: "Rory has the chrome decal sheet flat on the bench, a utility knife beside it."
  - Rory says: "Their logo goes where Chela's prayer card can see it. Tell me whose shop this is."
  - Choices:
    - "Ours. VOS rents the hull, not the door." (`t:6, flag:"mia_rory_shots"`)
    - "VOS pays the rent, Rory." (`t:-6, b:-3`)
    - "Put Bay 7 back on the nose." (`need:{noflag:"mia_vos_cut"}, t:8, spm:-5, press:"Bay 7's name goes back on a chrome nose."`)

## 7. The pack-check graph and branching check (item 6)

The new codes are all errors.
- Each gets a failing case in `tests/packs-fixture/bad.mjs` and an entry in `ALL` in `tests/packs-fixture/run.mjs`.
- One positive case is added: a fixture copy with a valid districts block and gates must give 0 errors.
- The good fixture is not touched, so its 0 errors and 0 warnings hold, and so does every api.mjs and conseq.mjs pin.

| code | checks |
|---|---|
| DISTRICT | The `districts` shape: `n`; `risk` 0–3; `crowd` slots m/a/e/n; `gate` keys open/night/shut/why/whyNight/whyShut; `enc`. When a pack declares districts, every place has a declared `district` and every district holds at least one place. For mia, ids come from the blueprint's seven. |
| DGATE | A gate on a district that holds a `stay`, `home`, `pits`, `venue` or `lodge` place; a gate condition outside the WHEN vocabulary; a missing `why` for a list that can shut. |
| DREACH | For each lane (vos, boyd, indie), a district whose door is shut at every slot with no way in: no `invite` FX naming it anywhere, no `fol` threshold, no `debt` alternative. |
| GATES | The `rules.branch.gates` shape: g1–g5 only; `from` and `to` legs exist and `from <= to`; `routes` is not empty; `def` is among the routes; gate names pass the word lists. |
| ROUTE | Every `route` read or written, and every `culprit`, `evidence`, `fork` (rival ids from `ri`), `ending`, `invite` and `shut` value, names a declared gate, route, rival or district. |
| ROUTESET | A declared route that nothing can set: no FX `route` in the data, and not in the engine's `ENGINE_SETS`. (g1's routes come from data. g2 swallow, all of g3, g4 fix and cross, and all of g5 come from the engine.) |
| ROUTELEAD | A declared route that nothing reads: no `route` WHEN in the data, no district gate, and not in `ENGINE_READS`. (All of g1: the lane. g4 cross: the river door and the debt. All of g5: `ends`.) This is the "every gate route leads somewhere" check. |
| STRAND | Covers every story seam slot (`!x`) and every fixed-beat var group. For each lane, and each route of every gate whose window closed before that leg, at least one member's `when` must not be refuted. Refuted means its `faction` excludes the lane, its `route` names a different specific route of a decided gate, or its `culprit` is impossible after `g2:none`. A branch can never make the stand-in card play. |
| UNREACH | A beat or `enc` whose `when` is refuted on every path: two specific routes of one gate; a `route` of a gate whose window opens after the item's last leg; a `culprit` before R4; an `ending` outside EPI or `tr/endings.json`; a `fork` with a non-rival id; `faction:[]`. |
| GATESLOT | A `slot` scene on a slot that holds a fixed beat, a hub or a story seam; a slot scene without `leg`/`wd`/`slot`/`at`; a `gate` decision scene whose choices do not set that gate's routes. |
| ENC | The `enc` shape (KEYS.enc); the `on` value; the `enc_` id prefix and uniqueness across packs; 2–4 choices; `heart` only for `rom` owners; crime FX only in crime towns (the existing rule, reused). |
| ENCPIC | `bg`, `shot`, `kind` photo or pov, or an unknown insert id inside `enc` panels or `ends` panels (any of these would cost pictures). |
| ENDS | `ends` has exactly crown, phantom, fall and burn; each ends with an entry that has no `when`; panels are drawn only; titles pass the word lists. |
| GATEFLAG | An `unflag` of a `tr_g[1-5]_*` flag. |

Other pack-check changes:
- **Vocabulary.** WHEN gains `route:'x', culprit:'s', evidence:'s', fork:'o', invite:'s', shut:'s', ending:'s'`. FX gains `route, clue, invite, uninvite`.
- **KEYS:**
  - `city` gains `districts`;
  - the lines-file keys gain `enc`;
  - `endings` gains `ends`;
  - a new `KEYS.enc`;
  - `rules` gains `branch`, if pack-check lists rules keys.
- **PRESS_POOLS** gains `won_<id>` and `lost_<id>` for each rival with `ri`.
- **"Every faction path reaches an ending"** is proved two ways:
  - Statically, by ENDS (each family has a fallback entry) and the existing ENDDOCK check (the EPI leg and `!enddock` exist).
  - At runtime, by tests/branch.mjs reaching each ending from each lane listed in section 4.5.
- **`--stats`** prints, after the budgets: districts per pack, gates, routes set and read, and the enc count, with 0 pictures.

## 8. Tests (item 7)

### 8.1 New `tests/branch.mjs`

Add `"test:branch": "node tests/branch.mjs"` to package.json.

The setup is the same as k7.mjs and k8.mjs: real packs compiled with `compile({dir:'src/tour/packs', …})`, jsdom, and the `CITY.t` test hooks. Expect about 80 checks.

1. **Act I, two runs** (acceptance bullet one)
   - Run A: lose the duel (the ride stub reports 2nd), then pick Vos.
   - Run B: win the duel, then pick Boyd.
   - After the opening, check at L0 wd2, in the slots each check names:
     - `worldState().faction` is "vos" in A and "boyd" in B.
     - `lockedDistricts` at m is `["stage"]` in A and `["penthouse"]` in B, because B holds the stage invite.
     - `present("bay7")`:
       - at m, A includes nadege and B does not;
       - at a, B includes kiko and A does not;
       - at e, B includes ronny and A does not.
     - `S.press[0..2]` differ: A has the VOS line; B has the dawn and rent lines.
     - `fixedBeat("L0",5,"n")` is boyd_l0run in B and ronny_case in A.
     - `beatLive(vos_wrap)` at L0 wd3 a is true in A and false in B.
     - Each run's `S.gates.g1.r` makes the other run's `route:"g1:*"` reads false, so the two storylines cannot both happen.
     - In A, walking to the tower works. In B, walking to the tower shows the door card and leaves `S.at` unchanged. In B's lane at Night, the river is open.
2. **Gate 2**
   - Culprit cases, one setup per rule:
     - a won duel gives nico;
     - dx gives boyd;
     - indie with debt gives boyd;
     - an unpaid holder gives ronny;
     - otherwise none.
   - The nico case, played through:
     - the `pre` scene plays at R4 wd6 m, and exactly one discovery scene plays;
     - with no evidence, the expose and leverage choices are disabled;
     - after Quinn's greeting has told you, they are enabled;
     - choosing expose records it, and a later `route:{g2:"leverage"}` effect does nothing;
     - the `tr_g2_expose` flag survives `unflag`;
     - `activeGate` is "g2" from R4 wd6 until the choice, and null after.
   - Window close: an undecided gate becomes `swallow` with `inf:1` at R5.
3. **Gate 3**
   - A love secret with a witness, then the jealous collision, then the gate scene.
   - "Lie" gives `leak`, with the same result on two identical saves (determinism).
   - `heartOk` is refused for that person afterwards.
   - "Walk out" gives `ult`: a demand exists, and the person is absent from the next race leg's pits.
4. **Gate 4**
   - `bandJudge("dx")` at R5 gives `cross`:
     - debt goes up by 10,000;
     - the river door is shut at Night for a boyd lane;
     - tob_teo's band choice is hidden.
   - `ok` gives `fix`, and the telemetry scene plays in that leg's post.
   - The refusal effect gives `clean`.
5. **Forks**
   - A booked weekend with Nico behind you gives `won`, a `won_nico` headline, and a penthouse invite that opens Brickell to a boyd lane on the next Miami leg.
   - Nico ahead of you gives `lost`, and the revenge scene fires when you walk in where he is.
   - A DNF gives `dnf`, the repair bill, and worry +20 on a non-fear claim holder. At 70 or more, an ultimatum.
6. **Endings.** For each ending, force the state on a made season, move to EPI, and run `epilogue()` to the end.
   - Cases:
     - fall (pinched), from the vos lane;
     - burn (`tr_gone`), from the indie lane;
     - phantom (side boyd), from the boyd lane;
     - crown (champ, clean), from the vos lane;
     - indie with Witness gives crown;
     - boyd with `tr_boyd_fell` gives crown.
   - Checks for each:
     - `S.gates.g5.r`;
     - the ending scene's title comes before the verdict;
     - the verdict keeps 4 rows;
     - the end card has the "Ending" row and the same three labels;
     - `S.over==="season"`.
7. **Old saves**
   - (a) A save from before Phase A, mid-season at L4, with `mia_vos_signed`:
     - it loads with no errors;
     - the faction is inferred as vos, with no trust change;
     - `g1.inf` is set;
     - the getters write nothing;
     - one slot plays.
   - (b) A save from after Phase A, at L0, with `mia_boyd_freight`: boyd.
   - (c) A save at R6: g2 is none or inferred; g3 is undecided.
   - (d) A save mid-epilogue with `did` holding "verdict": the ending plays once, then the end card.
8. **Rules**
   - The `branch.js` source contains no `Math.random`.
   - `rules.branch.on:false` leaves the opening as it was before. Compare its scene titles with run A's titles from check 1.
   - pack-check on the real packs gives 0 errors with the new codes.

### 8.2 Additions to `tests/api.mjs`, on the fixture (38 checks become about 44)

- `api.branch()` on a fresh season gives `{faction:null, gates:{}, ending:null, invites:[], forks:{}}`.
- It is read-only: changing the result changes nothing, and `J(S())` stays the same.
- `api.district('dock')` gives the base keys plus `door:null, crowd:null, risk:0`.
- `worldState().activeGate===null` holds.
- `districts()` keeps the exact pinned shape.

branch.mjs checks the same getters on the real packs:
- `districts().length===7`;
- the ids and names come from city.json;
- `locked` and `lockReason` follow the door;
- `branch().gates.g1.route` matches the choice.

### 8.3 Count changes to report

- api.mjs: +6.
- packs-fixture/run.mjs: +15 (14 codes and the positive case).
- branch.mjs: new.
- These should keep their counts: conseq.mjs, k7, k8, kernel, love, packs, world, k5, k6, test:talk and tour.mjs. Section 10 lists what to watch.

## 9. Build order: four steps, one builder each, in sequence

Every step does all of this:
- builds with `node build.mjs`;
- restores package-lock.json with git checkout if it is the only file that changed;
- runs every suite in the task list, plus `node tests/branch.mjs` from Step 1 on;
- re-measures pictures;
- commits locally on fix-hub3-and-glitches, with a plain-sentence message ending in the two attribution lines.

Never touch the fenced paths: src/game/core.js, models/, netlify/functions/tour-art.mts, app/, tools/next/.

**Step 1: engine and framework**
- Files it owns:
  - src/tour/branch.js (new).
  - tour.js:
    - the `//@branch` line;
    - `gates` and `br` in `fresh()`;
    - `LOADFIX` in `loadSave`;
    - `CITY.t` hooks: gateSet, gateOf, endingOf, dGate, forkBook, encFind, encPlay, branchInfer, BRR.
  - build.mjs, only if the join needs the new name registered.
  - conseq.js, for the `factionSet` `scale` argument only.
  - api.js and map.js.
  - ui.js (the crowd line).
  - talk.js (line 95).
  - race.js (one `postFlow` step).
  - epi.js: the `ending` step, `verdict().ending`, and the end-card row.
  - mia/city.json: the `districts` block and `district` on places.
  - tour.json: `rules.branch` with `gates:{}`.
  - tools/pack-check.mjs: vocabulary, KEYS, and all 14 codes.
  - tools/packs.mjs, only if compile drops unknown keys.
  - tests/branch.mjs, as a scaffold covering:
    - doors, and `go` with its yield rules;
    - the enc modes, with an injected test scene;
    - forks;
    - endingOf over forced states;
    - the old-save loader;
    - gateSet being write-once;
    - the Math.random check.
  - tests/api.mjs.
  - tests/packs-fixture/run.mjs and bad.mjs.
  - package.json (test:branch).
- Delivers: sections 1.1–1.6 and 2.1–2.4, the engine side of section 5, the resolver in 4.5, section 7 and section 8.2.
- Done when: all suites are green, pack-check `--stats` is clean, and there are 0 new picture tags.

**Step 2: Gates 1 and 2, and each lane's Act I**
- Files it owns:
  - tour.json (g1, g2).
  - mia/lines/open.json.
  - mia/people.json.
  - mia/city.json (the basin and velvet enc).
  - mia/lines/jali.json, boyd.json, vos.json and ronny.json.
  - tr/lines/rory.json and nico.json.
  - branch.js: `GATE_ON.g1`, `g2Culprit`, and the evidence exception in `rumTalks` if needed.
- Delivers: section 3, sections 4.1 and 4.2, and the Act I part of 2.6.
- Done when: branch.mjs runs 1 and 2 pass, with exactly +2 picture tags.

**Step 3: Gates 3 and 4, and the race-outcome content**
- Files it owns:
  - tour.json (g3, g4).
  - branch.js: the `confront` wrapper, the `bandJudge` wrapper, and the `heartOk` and `where` wrappers for g3.
  - tr/press.json.
  - olb/lines/aurelio.json.
  - tob/lines/togar.json.
  - mia/lines/boyd.json.
  - tr/lines/rory.json, nico.json and camille.json.
  - mia/city.json (the velvet, ocean and basin_worry enc).
  - tools/pack-check.mjs (PRESS_POOLS).
- Delivers: sections 4.3 and 4.4, and the content side of section 5.
- Done when: branch.mjs runs 3–5 pass, with 0 new tags.

**Step 4: Gate 5, the endings, the district text and the full tests**
- Files it owns:
  - tour.json (g5).
  - tr/endings.json (`ends`).
  - epi.js and branch.js, for any ending wiring left over.
  - mia/city.json (the stage, sandbar, penthouse and river enc).
  - tests/branch.mjs: runs 6–8, the full old-save matrix, and pack-check on the real packs.
- Delivers: section 4.5, the rest of 2.6, and section 8.1 complete.
- Done when: all suites are green, including `CHROME=/opt/pw-browsers/chromium_headless_shell node tests/tour.mjs`, with 0 new tags.

The one memory note, read but not written, is "lean usage: one builder at a time, no agent teams unless he asks." Four steps in sequence, one builder each, follows it.

## 10. Conflicts, risks, Phase C (item 9)

### 10.1 Blueprint and bible conflicts, and how each was decided

In each case the bible's fact and the blueprint's structure are both kept.

| # | blueprint says | bible / owner rule | decided |
|---|---|---|---|
| 1 | A dawn duel for $5,000 or pink slips | open_dawn is a $200 side bet on the lagoon | $200; blood is the result |
| 2 | Boyd's Midnight Haulover Run pays $12,000 and saves Bay 7 | Boyd's L0 offer is freight ("pay me when you're famous"); the L0 run is Thursday night; $3,000–12,000 is the L4 inlet run | Route B is the freight favour at open_offers; the runs stay where they are |
| 3 | Route C: lose the duel and Vale/VOS bail you out | losing means you owe Nico $200; there is no bailout | dropped; route C is Vos's card |
| 4 | Boyd's voice example: "Your father … died owing the bank"; "VOS repossesses" Bay 7 | the player has no mother or father in their life; nobody holds paper on Bay 7 | not used; Bay 7 can only be lost to unpaid rent and credit (money.js), which is "Foreclosed" |
| 5 | Gate 3's home lovers include Yanet | Yanet is 34, rom 0, Chela's family | dropped (owner's standing rule) |
| 6 | "Dalia" as a home lover | the data id `dalia` shows as Renata Serrano (rom); "Dalia" on screen is Sgt Brito, never romanceable | refer by id only; never put "Dalia" on screen as a lover |
| 7 | "Valentina at Velvet Deck" | she is Vale, Lumen's face; there is no Velvet Deck | Vale; velvet is Calle Ocho & the Grove |
| 8 | Vale and Hap as faction figures | Vale is tied to Vos loosely (she refused his token); Hap holds the ledger against Boyd | Phase A's FAC0 is kept as built; flagged for review in Phase C |
| 9 | Star Island, Ocean Drive, South Beach, East Jetty, Velvet Deck, "Rooftop & Boutique Hotel" | not on the mia allow list; Miami has no hotel place | Brickell (The Thirty-Ninth), The Speedboat Strip (Altamar Marine, the bible's own "old speedboat strip"), The Lowlight; no place added |
| 10 | Miami River Hull Yard & Boyd's Slip | Boyd lives at the stilt house; the river yard is Hap's | river is the yard; the stilt house is in sandbar |
| 11 | Boyd plus a Bookmaker | Boyd is the book; Teo carries the offers abroad | Boyd and Teo, as in the bible |
| 12 | Gate 4: $40,000 to finish off the podium in moto 1 | olb_tender: $40,000 to finish behind Camille in moto 2; boyd_sunday: Camille loses on Sunday | the bible's beats; the band judges your own place against Camille |
| 13 | Gate 4: Rory walks out for good mid-season | Rory leaves only through Northwake, or the split epilogue (side boyd, trust 40 or less) | the telemetry scene lowers trust; the split stays an ending |
| 14 | Gate 2 blackmail opens enemies-to-lovers | the leverage rule: no heart choice while you hold leverage | no romance on the leverage route |
| 15 | Burn the Boats: vanish with your ride-or-die lover | never framed as a couple on the run (bible 2.7 and the fence) | alone, with a ticket left (the existing Gone) |
| 16 | "World Finals" | banned | "the finals" |
| 17 | Marine Patrol; a federal warrant | an invented county unit; the task force | "the patrol" and "the task force" in new text |
| 18 | Jali's live shows at the stage | Jali's residency is at The Thirty-Ninth | Jali gives the penthouse list; Sunny runs the stage rope |
| 19 | Café Sereno as a champagne lounge with bottle dares | a colada window | the crowd lines keep the window |
| 20 | "bikini & lace after-parties" | the register and the hard lines | not used |
| 21 | $5,000 grudge sprints | runGrudgeRace stakes are $150 and $400; night riding is illegal | existing stakes; the midnight sprint carries heat |
| 22 | A win over a rival: grudge +20, spark +12; a DNF: sponsor mood −12 | rivals.js and the stance table already move these | +8, and +6 only where nothing else applies; no second sponsor cut |
| 23 | Factions chosen early, alongside the R6 side pick | both exist | `S.faction` (the lane) and `S.side` (R6) stay separate; the endings read both |
| 24 | "the Lowlight" | the bible calls the club Floodgate | existing drift; the district is named as the place is shown |
| 25 | "Indicted/Foreclosed: Bay 7 seized" | nobody can seize Bay 7 | Indicted means pinched (hav_bag, or the warrant at the EPI landing); Foreclosed means ruined |

Existing drift outside Phase B's files, reported for the owner and not changed here: "South Beach" appears 4 times in mia/lines/sunny.json and in Sunny's role text in mia/people.json. It is not on the mia allow list.

### 10.2 Risks

- **k7 pins**
  - The three open_offers labels hold, because only `fx` changes.
  - The epilogue order (`at('Plate One') > at('Next season')`) and the end-card labels hold.
  - `force()` throws on unknown keys in noche and next `when`. The new endings live in `ends`, which k7 does not iterate, so they never reach it.
  - k7's default vos path now applies scaled trust deltas. Nothing pins them, but watch k7's counts.
- **Real-pack suites (k7, k8, world)**
  - District doors only refuse `go`.
  - world.mjs sets `S.at` directly and calls the internal `placeActs`, which is not filtered.
  - New encounters roll only on `go`.
- **The fixture (api, conseq, kernel, love, packs, k5, k6, tour.mjs)**
  - It has no districts, no `rules.branch` and no `enc`, so every change is a no-op there.
  - conseq.mjs:126 (old save, faction `''`) holds, because inference needs a declared g1.
- **Picture re-billing** if a builder edits an existing beat's `at`, `slot` or panels. That is forbidden, and the `--lib` measurement catches it.
- **One collision a day.** District encounters compete with Phase A's collisions. The acceptance runs force their state, but in normal play some will not be seen on a given day. That is by design.
- **Gate 2 decision timing.** The L7 wd1 Night decision shares the night with a possible Vale date. The scene does not use up the slot, so the date is still possible after it.
- **Wrapper stacking.**
  - Wrapped functions: `go`, `HOOK.where`, `confront`, `bandJudge`, `SEAM.pre`, `weekendBook`, `FX.unflag`, `HOOK.skipStop` and `EV.pinch`.
  - Each wrapper calls the one before it.
  - The join order fixes the order (branch after conseq). Document it at the top of branch.js.
- **Budget headroom.** mia drops to 12 after the +2. tr keeps 12 and epi keeps 22.

### 10.3 Left for Phase C

- `agenda`, `gate`, `turnOn`, `dealbreaker`, `rivalOf` and `allyOf` on every person, plus the talkcast compile.
- Rewriting the existing arcs and greetings in the new register, including written greetings for each gate route.
- The `open` trait. Agreements stay out of the game until the owner says otherwise; then add route `g3:open`.
- Removing love.js's dice (the lie odds and the 50% roll) outside Gate 3.
- Reviewing FAC0 membership (Vale in vos, Hap in boyd).
- Fixing the South Beach drift.
- Remaking the old Miami pictures in the new look. That is the owner's call, because it spends credits.
- The 3D app's district landings, under app/, which is fenced.

---

**Files read for this design**
- /home/user/holeshot/docs/tour/STORY_REHAUL_V2.md.
- The Phase A design (scratchpad phaseA).
- In full: /home/user/holeshot/src/tour/conseq.js, gossip.js, api.js, tour.js, clock.js and epi.js.
- The relevant parts: folk.js, world.js, race.js, rivals.js, fame.js, love.js, law.js, money.js, map.js and events.js.
- /home/user/holeshot/docs/tour/bible.md: the cast; the Miami map and places; the calendar rows; the Boyd, Vos, Brito, Vale and Rory entries; section 2.7.
- /home/user/holeshot/src/tour/packs:
  - tour.json;
  - mia/city.json and people.json;
  - tr/people.json, endings.json, press.json and inserts.json;
  - the beats that could become gates, in mia, tr, olb, tob, pat, doh and hav.
- /home/user/holeshot/tools/pack-check.mjs: KEYS, WHEN, FX, needsClash, press pools, BUDGET.
- /home/user/holeshot/tools/packs.mjs: PACK_FILES and the catalog pushes.
- /home/user/holeshot/tests/k7.mjs, api.mjs, conseq.mjs and world.mjs: the pins named above.

**Not checked**
- Whether `rumTalks` lets a witness tell a secret fact. Step 2 checks, and adds the exception if needed.
- Exactly how `playBeat` moves the player to a fixed beat's place. Step 1 copies it for slot scenes.
- Whether tools/packs.mjs compile keeps unknown top-level keys such as `enc` and `ends`. Step 1 checks.
- Whether pack-check validates `rules` keys.

No code was changed and no test was run for this design. **New pictures: 2**, both in mia (1246 to 1248 of 1260).

**Memory.** The only note is "lean usage: one builder at a time, no agent teams unless he asks", and the four-step plan follows it. Nothing new needs saving.