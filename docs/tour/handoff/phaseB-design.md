# Phase B design (final): Miami districts, three lanes, five gates, race forks, four endings

- **Blueprint:** docs/tour/STORY_REHAUL_V2.md (4.1–4.3, 5.1, 5.3, 7 Phase B, 8 bullet one).
- **Built on:** Phase A at d4721e4 (conseq.js, gossip.js, api.js).
- **Canon for facts:** docs/tour/bible.md. Blueprint structure, bible facts. Conflicts are listed at the end.
- **This replaces the draft.** Both critics' points are folded in; the ones not taken are in "Decisions".

## Usage (the owner asked whether this fits in this week's usage)

- I cannot see the usage meter, so I cannot promise it.
- The plan is five steps, one builder at a time, each ending green and committed. The game is whole after every step.
- The heavy steps are Step 1 (engine) and Steps 3–5 (about 37 short scenes and 12 headline pools, roughly 4,500 words).
- If usage runs short, stop after Step 3: districts, lanes, Gates 1–2 and the Act I acceptance test are then done, and Steps 4–5 (Gates 3–5, forks content, endings) can follow next week with nothing left broken.

## 0. In one page

- **New file `src/tour/branch.js`**, joined at a new `//@branch` line in tour.js after `//@conseq`, before `//@hub`. build.mjs needs no change (it joins any `//@name`).
  - Holds: the gate framework, district doors, engine scenes (`enc`), race forks, Gate 2–5 logic, the ending resolver, old-save inference, the new vocabulary.
  - No `Math.random`, no `r()`, no `pick()`. Ties break by priority, then id.
  - Every getter it adds is pure: it never calls `whenOk`, `pp`, `rvOf` or anything that creates a record. It reads `S` directly.
- **Save** grows by two top-level fields: `gates:{}` and `br:{}`. Old saves get them from the `fresh()` merge; `branchInfer` fills their state once, at boot, after `S` exists.
- **Districts:** seven ids (basin, velvet, stage, sandbar, penthouse, river, ocean) over 13 of Miami's 15 places. No place added, renamed or deleted. The two trip places outside Miami's water (rockpit, stpier) have no district.
- **Lanes:** Gate 1 commits `S.faction` at open_offers (Vos, Boyd, Lourdes). Switching only through four betrayal scenes.
- **Gates:** g1 Opening blood (L0), g2 The cut line (R4–L7), g3 Caught (L4–R7), g4 The book's offer (R5–R8), g5 How it ends (EPI). Each writes a write-once record and a mirror flag `br_<g>_<route>` that cannot be unset.
- **Race forks:** won, lost or dnf against Nico and Camille, booked once a weekend.
- **Four endings:** Crown of Biscayne, Phantom of the Cut, The Fall (Indicted / Bay 7 Lost / Sold Off), Burn the Boats. They mirror the existing verdict, so they never contradict it.
- **pack-check:** 15 new error codes, a graph and branching check, checked text everywhere new text lives.
- **Pictures: 0 new.** Every new scene draws on existing place photographs and portraits; new schedule rows reuse existing kits. Measured at every step.

## 1. Shared machinery (Step 1)

### 1.1 Save fields

In tour.js `fresh()`, after `rumors:[],faction:"",bans:{}`, add `gates:{},br:{}`. Never change the save key.

| record | fields |
|---|---|
| `S.gates.g1` | `{r:"vos"\|"boyd"\|"indie"\|"none", blood:"won"\|"lost"\|"none", dn, leg, inf?}` |
| `S.gates.g2` | `{st:"open"\|"done", c:"nico"\|"boyd", fid, ev?:1, r?, dn, leg, inf?}` (or `{r:"none",dn,leg,inf?}`) |
| `S.gates.g3` | `{r:"leak"\|"ult"\|"honest"\|"none", holder, with, dn, leg, inf?}` (holder: the person who confronted you; with: the person the secret is about) |
| `S.gates.g4` | `{r:"fix"\|"cross"\|"miss"\|"clean"\|"none", v:<band verdict>, li, dn, leg, inf?}` |
| `S.gates.g5` | `{r:"crown"\|"phantom"\|"fall"\|"burn", sub, dn, leg}` |
| `S.br.v` | 1 once the save has been inferred or started under Phase B |
| `S.br.inv[d]` | the last leg index (`S.li`) on which an invite to district d holds |
| `S.br.fk[legId]` | 1 once that weekend's forks are booked |
| `S.br.rv[k]` | `{last:"won"\|"lost"\|"dnf", leg, w, l, d, rev?}` |
| `S.br.ec[id]` | the day a walk encounter last opened (its cooldown) |
| `S.br.encDn` | the day the last walk encounter played (one a day) |
| `S.br.as[key]` | 1 once a gate scene's aside choice was taken |
| `S.br.lc` | 1 once the lane card has been shown |
| `S.br.g3w` | `{k, li, done?}`: an unanswered ultimatum hangs over race leg li |
| `S.br.epiPinch` | 1 when the warrant was served on landing for the epilogue |
| `S.br.sh[legId]` | 1 once the "lost" sponsor cut has applied this leg |

Readers: `BRR()` and `GR(g)` (route or "") are pure. `BR()` creates `S.br` lazily and is used only inside writes.

### 1.2 `tour.json` `rules.branch`

Step 2 adds `{"on": true, "gates": {}, "fork": {...}}`. Each later step adds its own gates, so pack-check never sees a gate whose content is missing.

```json
"branch": {
  "on": true,
  "gates": {
    "g1": {"from": "L0", "to": "L0", "routes": ["vos","boyd","indie"], "def": "indie", "scale": 0.5,
           "blood": {"invite": "stage", "until": "L2"}},
    "g2": {"from": "R4", "to": "L7", "routes": ["expose","leverage","water","swallow"], "def": "swallow",
           "open": {"leg": "R4", "wd": 6}, "decide": {"leg": "L7", "wd": 1, "slot": "n", "at": "bay7"},
           "witness": "mateo", "debtDays": 7, "grudge": 80},
    "g3": {"from": "L4", "to": "R7", "routes": ["leak","ult","honest"]},
    "g4": {"from": "R5", "to": "R8", "routes": ["fix","cross","miss","clean"],
           "clean": ["olb_refused","tob_teo_no","mia_sunday_no"], "crossPay": 5000},
    "g5": {"from": "EPI", "to": "EPI", "routes": ["crown","phantom","fall","burn"]}
  },
  "fork": {"won": {"nico": {"grudge": 8}, "camille": {"grudge": 4, "respect": 2}},
           "invite": {"nico": "penthouse", "camille": "sandbar"},
           "thrill": 6, "spm": -5, "mood": -5, "bill": 800, "wo": 20, "woUlt": 70}
}
```

- Every gate also has the implicit route `none`: the window closed and nothing happened.
- `def` is written at window close when the gate opened but nobody chose.
- `on:false` turns the whole file off. The fixture has no `rules.branch`, so every fixture suite is untouched.

### 1.3 Vocabulary

**WHEN** (branch.js, pack-check's WHEN table, `needsClash`):

| key | shape | holds when |
|---|---|---|
| `route` | `"g2:expose"` or a list (any) | that gate's record matches. `"g2:-"` undecided (not opened, or open); `"g2:*"` decided with a real route; `"g2:none"` closed with nothing |
| `culprit` | `"nico"` or a list | `S.gates.g2.c` |
| `evidence` | `{g2: true\|false}` | `!!S.gates.g2.ev` matches |
| `fork` | `{nico:"won"}` or `{nico:["won","lost"]}` | `S.br.rv[k].last`; readable on home legs |
| `invite` | `"stage"` or a list | a live invite to that district |
| `shut` | `"penthouse"` or a list | that district's door is shut to you now |
| `ending` | `"crown"` or a list | `S.gates.g5.r`, or `endingOf().id` on the EPI leg before it is recorded |

`needsClash`: add `faction`, `district`, `culprit`, `ending` to the exclusive-value keys; two `route` values naming the same gate with different specific routes clash.

**FX:**

| key | shape | does |
|---|---|---|
| `route` | `{g2:"expose"}` (one key) | `gateSet("g2","expose")`; nothing once decided |
| `clue` | `"g2"` or `"g2:boyd"` | sets `S.gates.g2.ev=1` (with `:c`, only when the culprit is c) |
| `invite` | `"penthouse"` or `{d, until}` | an invite to the end of the next Miami leg (this one if in Miami), or to leg `until` |
| `uninvite` | district id | drops it |

- `FX.unflag` is wrapped to refuse `^br_g[1-5]_`; pack-check refuses such an unflag (GATEFLAG).
- conseq.js: `factionSet(t, o={})` gains `o.scale` (multiplies and rounds the trust deltas; default 1) and `o.secret` (the faction fact is logged `secret:1, witness:"rory"` instead of `feed:1`). Defaults keep every conseq.mjs pin.
- **Choice `why`** (folk.js `choiceOf`, opt-in): a choice whose `need` fails is hidden as today, unless it carries `why`: then it is shown disabled as `t + " (" + why + ")"`. No existing choice has `why`, so nothing that exists changes. KEYS.choice gains `why`; classify treats it as `len`.
- **Schedule row key `faction`** (people.js `rowRule`, and folk.js `rowOk` if it is still reached): `(x.faction==null||inr(S.faction||"none",x.faction))`. Pure: it never goes through `whenOk`. pack-check's row-key list (line 468) gains `faction`. packs.mjs needs nothing (unknown rule keys already count as specific and `broader` compares them).

### 1.4 Engine scenes (`enc`): a format that costs no pictures

**Where:** `enc:[...]` in any lines file (owned by person `k`), or `districts.<id>.enc:[...]` in mia/city.json (owned by the district; `k` optional). tools/packs.mjs `items()` does not read `enc`, so no catalog entry is made. Step 1 confirms compile keeps the key.

**Shape (KEYS.enc):**

```
{ "id": "enc_…",                    // prefix enc_, unique across packs and beats
  "k": "rory",                      // owner; default faces [[k, mood]]; when-conditions read k
  "on": "walk"|"slot"|"pre"|"post"|"queue",   // default walk
  "leg": …, "wd": …, "slot": …, "dow": …,     // filters
  "at": "bay7"|[…], "district": "basin"|[…],  // walk: where you walked in; slot: where it plays
  "meet": false,                    // true: the scene brings k (no need to be scheduled there)
  "gate": "g2",                     // a gate's decision scene
  "after": "g4",                    // only on a leg after the one where that gate was decided
  "when": {…}, "pri": 0, "cd": 3, "once": true,
  "title": "…",
  "panels": [ {"who": [["rory","cold"]], "cap": "…", "say": [["rory","…"]]},
              {"insert": "cutline", "cap": "…"}, {"phone": true, "who": [["nico","flat"]], "say": [["nico","…"]]},
              {"card": true, "cap": "…"}, {"bg": "stilt", "light": "night", "cap": "…"} ],
  "ch": [ {"t": "…", "fx": {…}, "need": {…}, "why": "…", "then": [panels], "win": {…}, "lose": {…}} ] }
```

**Panels:**
- No `bg`: drawn on the current place's existing photograph with portraits, as Phase A's collisions are.
- `bg` may name an existing place of the current town's pack (with `light`): drawn on that place's existing photograph.
- `insert` must be one of the 70 inserts in tr/inserts.json. `phone` and `card` are drawn.
- Refused (ENCPIC): `shot`, `kind` photo, pov, kiss or morning, an unknown insert, a `bg` that is not an existing place.

**Choices:** through folk.js `choices(k, ch, title, after, used)`, exactly like a beat: `need`, `why`, `fx`, `then`, rides with `win`/`lose` (as open_dawn), `heartOk`/`romOk`/`young` guards. 0 choices means one "Go on". Otherwise 2–4.

**Seen:** `S.bt["enc:"+id]={d,l}` is set by `used` (the first choice tapped), as playBeat does. `once` defaults to true.

**Modes:**
- **walk:** branch.js's `go` wrapper (1.6) calls `encRoll(from)` after a move that landed with no dialog open. Its own rules, separate from Phase A's collisions: at most one walk encounter a day (`S.br.encDn`), a per-id cooldown `cd` (default 3 days, `S.br.ec[id]`), never while a dialog is open or a fixed item is due, never on the move where a collision played (that left a dialog open). Candidates: `at`/`district` match the new place, `k` present there unless `meet`, filters and `when` hold, not seen. Sorted by `pri` desc, then id.
- **slot:** a fixed item. branch.js wraps `fixedAt` (a function declaration in clock.js): when the base returns null and an unseen slot scene matches the current leg, wd and slot and its `when` holds, it returns `{kind:"enc", key:"enc:"+id, e, b:{title}}`. So `slotStart` plays it, and `pass`, `sleepNow` and Skip stop at it, the way they stop at any fixed item. `playFixed` is wrapped: for kind enc it sets `PLAY`, moves you to `at` by direct assignment (as `FX.go` does), plays it, and its done sets `S.owed=null; PLAY=""; afterScene(0)`: the slot is not used. Check `nextFixed` sees it (it may use `fixedBeat`/`seamAt` directly; if so, wrap it too).
- **pre:** `SEAM.pre` is wrapped: matching pre scenes play first on race morning, then the existing pre beats.
- **post:** race.js `postFlow` gets one step just before the `ev:"post"` beats: `st.push(nx=>HOOK.encPost?HOOK.encPost(g,nx):nx())`.
- **queue:** played only when the engine queues it (`pq("enc:"+id)`). pack-check refuses a queue scene not named in `BRANCH_ENGINE.queues` (UNREACH).

**Gate decision scenes (`gate:"g2"`):** a choice that sets the gate's route ends the scene. A choice that does not (an "aside", such as asking a witness) applies its fx and `then` panels and reopens the scene on its last panel; each aside can be taken once (`S.br.as[id+":"+i]`). The scene is marked seen only by a route choice, so a reload replays it.

### 1.5 Gate framework (branch.js)

**`gateSet(g, r, o)`** does nothing when `rules.branch.gates[g]` is missing, `r` is not in its routes and not `none`, or `S.gates[g].r` is set. Otherwise it writes `{...existing, r, dn:S.dn, leg:S.leg, ...o}`, sets flag `br_<g>_<r>`, logs one line, and runs `GATE_ON[g](r)`. It is called only inside tap or `afterScene` flows: FX `route`, the branch slot hook, the band judge, the outcome wrapper, the epilogue.

**Branch slot hook** (`slotHook(5.95,"branch",brTick)`), in order:
1. `if(S.made&&!BR().v)BR().v=1`.
2. Close windows: at the first slot of the leg after a gate's `to`, an undecided gate gets `def` (if it opened) or `none`, with `inf:1`.
3. Gate 2 opening at the first slot of R4 wd6 (4.2).
4. Gate 4 clean from refusal flags (4.4).
5. Queue the lane card once (`S.br.lc`) at the first slot after the opening with `S.gates.g1` set.
6. `CQ().gate=gateActive()` (Phase A's mirror field stays in step).

**`gateActive()`** (pure) returns the first of:
- g1 while `S.li===0`, the season is made and g1 is undecided;
- g2 while `st==="open"`;
- g3 while inside its window and a love secret not done is kept from someone with a claim;
- g4 while `S.band` is open and unjudged at leg index ≥ R5;
- g5 on the EPI leg until recorded.

`worldState().activeGate` returns `gateActive()` (key order kept).

**Irreversibility:** write-once record; mirror flag cannot be unset; later `route` effects do nothing; pack-check UNREACH flags data that contradicts a decided route.

### 1.6 Districts in the engine

**`dGate(at)`** (pure): `{d, why}` when the door of `districtOf(at)` is shut to you now, else null.
- No `CITY0.districts`, no `gate`, or `at` outside `gate.at` (when given): null. Road towns and the fixture always get null.
- Door conditions use a pure evaluator `dCond(c)`, all keys in an object must hold: `faction` (`S.faction||"none"`), `fol` (≥), `bars` (`lightBars()`≥), `debt` (`S.debt.boyd>0||S.debt.fav>0`), `flag`, `noflag`, `route`, `culprit`, `slot` (current slot id in list).
- Order: a `shut` item that holds shuts the door, unless you hold an invite and the item has no `bars`. Else an invite opens it. Else at Night `night` replaces `open`. A list is any-of; no list means open.
- Invite holds when `S.br.inv[d] >= S.li`.

**`go` wrapper** (outermost; wraps conseq's, which wraps world's, which wraps folk's):

```js
const goBr0=go;
go=function(x){
  const to=HOOK.resolve(x)||x,g=BRON()&&L[to]&&to!==S.at?dGate(to):null;
  if(g&&!dYield(to)){const c=CQ();if(c.bp["d:"+to]===now())return;c.bp["d:"+to]=now();
    cut(dName(g.d),[{bg:to,who:[],cap:g.why}],[["Go on",0]],{src:"door:"+to});return}
  const was=S.at;goBr0(x);
  if(S.at!==was&&!open())encRoll(was);
};
```

`dYield(to)` lets you in when: a waiting beat with an id is at `to` (`placeActs(to).some(a=>a.id)`); a promise is due there today; a date plan is set there; an unshown demand comes from someone at `to`; or a walk encounter is due there now (its `at`/`district` names `to`, its `when` holds, not seen, not cooling down). Fixed beats, seams, `FX.go`, arrivals, calls and slot scenes never pass through `go`.

**Map** (map.js): a pin whose place has a shut door (or a Phase A ban) gets `class="closed"` and `aria-label="<name>, closed: <why>"`; tapping still calls `go`, which shows the door card.

**talk.js line 95:** add `&&!HOOK.dShut(where)` (`HOOK.dShut=at=>!!dGate(HOOK.resolve(at)||at)`). `HOOK.closed` is not widened (dates stay open).

**Here** (ui.js `hereView`): one line under the place name: `crowd[slotId(S.sl)]` of its district, when there is one.

**API** (api.js; all pure):
- `apiDistricts()` keeps the pinned key order `id,name,locked,lockReason,heatRisk,present,places`. When the town declares `districts`: one entry per declared district in data order; places without a district are left out; `locked = !!dShutD(d) || bans.every(Boolean)` (`dShutD`: the door is shut, ignoring places outside `gate.at`); `lockReason` the door's why, else Phase A's ban reason; `heatRisk = min(3, Phase A value + (bars>=1 ? district.risk : 0))`. Without a districts block nothing changes (api.mjs:110/120, conseq.mjs:669 hold).
- `CITY.api.district(id)` → `{id,name,locked,lockReason,heatRisk,present,places, door:{shut,why,invite,at}, crowd, risk}`; on the fixture `door:null, crowd:null, risk:0`.
- `CITY.api.branch()` → `{faction, gates:{g1:{route,...}}, ending:{id,sub,n}|null, invites:[d], forks:{k:{last,w,l,d}}}`; a fresh copy each call; on a fresh fixture season `{faction:null,gates:{},ending:null,invites:[],forks:{}}`.
- `CITY.api.placeActs(at)` and `doAct(i,at)` return only entries with an id when `at!==S.at` and the door is shut. The internal `placeActs` is not filtered.
- Pre-existing, not changed here: `HOOK.present` runs schedule-row `when`s through `whenOk`, which creates `S.pp[k]` on first read. Phase B adds no such row (it uses the pure row key `faction`). Listed for Phase C.

### 1.7 Old saves (`branchInfer`)

- tour.js: `const LOADFIX=[]`, and in `boot()` after `await HOOK.packIn(S.c)`: `if(S.made)for(const f of LOADFIX)f(S)`. branch.js pushes `branchInfer`. It runs with `S` assigned, once (`!S.br.v`), then sets `S.br.v=1`.
- It writes `S` directly (a load fix-up), with no trust deltas, no rumors, no headlines. Every record it writes has `inf:1`. It acts only for gates `rules.branch.gates` declares, so it never fires on the fixture (conseq.mjs:126 still loads an old save with `faction===""`).

| item | inference |
|---|---|
| lane | if `S.faction==""`: first of `mia_vos_signed`→vos, `mia_boyd_freight`→boyd, `mia_halyard_signed`→indie, else indie |
| g1 | `{r:<lane>, blood: mia_nico_dawn_won?"won": mia_nico_owe200?"lost":"none"}` (blood gives no invite at load) |
| g2 | before R4 wd6: nothing. Past the decision slot (L7 wd1 n or later): `{r:"none"}`. Inside: only if a discovery beat was seen (`S.bt` holds `rory_sabotage_nico`, `rory_sabotage_dx` or an `enc_g2_found_*`): `{st:"open", c: nico_exposed?"nico":"boyd", ev: (a t-60 discovery was seen)?1:0}`; otherwise `{r:"none"}` |
| g3 | past R7: `none`; otherwise undecided |
| g4 | if `S.band` is open and unjudged: undecided. Else `cross` if `tr_boyd_cross`; `fix` if `tr_throw_r5` without `tr_throw_r5_dx`, or `tob_band`, or `mia_boyd_deal`; `clean` if a `clean` flag was set on or after R5's first day; else `none` past R8; else undecided |
| g5 | never inferred; recorded at the ending step |
| lane card | shown on the next slot (signposts the lane to a returning player) |

## 2. Districts

### 2.1 The seven

| id | name shown | places | risk | door |
|---|---|---|---|---|
| `basin` | Bay 7 & the Basin | bay7, basin, casa | 0 | never gated (home, the shop, the race venue) |
| `velvet` | Calle Ocho & the Grove | window, marina | 0 | open |
| `stage` | The Lowlight | floodgate | 1 | indie, or 10k followers, or an invite; shut at 3 bars |
| `sandbar` | Haulover & Stiltsville | dock, stilt, stilts, fireboat | 1 | Night only, on dock, stilt and stilts: boyd lane, or Boyd debt, or an invite. The fireboat station is never gated |
| `penthouse` | Brickell | tower | 0 | vos; or indie/no lane with 25k; or an invite (the boyd lane is invite only) |
| `river` | The Miami River | riveryard | 2 | Night: boyd, indie or no lane, or debt, or invite. Shut at Night after a cross (`tr_boyd_cross` or `g4:cross`) |
| `ocean` | The Speedboat Strip | showroom | 0 | shut after Gate 2 expose on Nico, except in the boyd lane |

- rockpit and stpier are trip places away from Miami's water: no district, no door, left out of `districts()`.
- Names use allowed words only. Not used: Star Island, Ocean Drive, South Beach, East Jetty, Velvet Deck.

Locked at L0 wd2 morning, no invites, starting followers:

| lane | locked (m) | also at Night |
|---|---|---|
| vos | `["stage"]` | sandbar, river |
| boyd | `["penthouse","stage"]`; with a dawn win `["penthouse"]` (stage invite) | – |
| indie | `["penthouse"]` | sandbar |

### 2.2 Data (mia/city.json)

- `places.<id>.district` on the 13 places (key exists in KEYS.place).
- New top-level `districts` (KEYS.city gains it):

```json
"districts": {
  "basin":   {"n": "Bay 7 & the Basin", "risk": 0, "crowd": {"m":"…","a":"…","e":"…","n":"…"}, "enc": […]},
  "velvet":  {"n": "Calle Ocho & the Grove", "risk": 0, "crowd": {…}, "enc": […]},
  "stage":   {"n": "The Lowlight", "risk": 1, "crowd": {…},
              "gate": {"open": [{"faction":"indie"},{"fol":10000}], "shut": [{"bars":3}],
                       "why": "Sunny's rope. Ten thousand followers, or somebody's word.",
                       "whyShut": "Not with the patrol reading hulls tonight. Sunny won't let the heat in."}, "enc": […]},
  "sandbar": {"n": "Haulover & Stiltsville", "risk": 1, "crowd": {…},
              "gate": {"at": ["dock","stilt","stilts"], "night": [{"faction":"boyd"},{"debt":true}],
                       "whyNight": "After dark the raft-up is Boyd's water, and you're not his."}, "enc": […]},
  "penthouse": {"n": "Brickell", "risk": 0, "crowd": {…},
              "gate": {"open": [{"faction":"vos"},{"faction":["indie","none"],"fol":25000}],
                       "why": "The Thirty-Ninth has a list at the elevator. You're not on it."}, "enc": […]},
  "river":   {"n": "The Miami River", "risk": 2, "crowd": {…},
              "gate": {"night": [{"faction":["boyd","indie","none"]},{"debt":true}],
                       "shut": [{"flag":"tr_boyd_cross","slot":"n"},{"route":"g4:cross","slot":"n"}],
                       "whyNight": "After dark the yard works for Boyd. You don't, tonight.",
                       "whyShut": "Boyd's men are on the gate. Not for you, not anymore."}, "enc": […]},
  "ocean":   {"n": "The Speedboat Strip", "risk": 0, "crowd": {…},
              "gate": {"shut": [{"route":"g2:expose","culprit":"nico","faction":["vos","indie","none"]}],
                       "whyShut": "Rafael's floor won't have the rider who named his son's crew."}, "enc": […]}
}
```

**Crowd lines** (plain sentences; Step 2 writes them):

| district | m | a | e | n |
|---|---|---|---|---|
| basin | Rory's coffee, the strip's roll-ups going up one by one, a radio on low. | Riders hosing down at the Basin ramp. Nadège's crew walks the barge line. | Grills on the Basin seawall. At Bay 7, whoever's around brings ice. | One sodium light over the strip. Bay 7 is the only door still lit. |
| velvet | A queue at Café Sereno's window: coladas and the day's first rumor. | Brokers and dock hands at the marina in the Grove, everyone selling something. | Sunset at the marina rail. People who want to be seen stand where the light is. | The window's shutter is down. The last boats creak on their lines. |
| stage | Shuttered. A taco truck generator hums in the lot. | Shuttered. Somebody hoses the sidewalk. | The lot fills early. Kiko's truck has a line. | A rope, a line, bass through the wall. Sunny decides who's inside. |
| sandbar | Ronny's rental dock opening up. The inlet is flat and pale. | Boats rafted up on the sandbar, forty phones, music from every stern. | Rental skis come in. The flats go copper. Stiltsville stands on its legs. | Dark water and running lights. Out here, after dark, it's Boyd's bay. |
| penthouse | Glass towers, valet stands, people on phones. | The Thirty-Ninth's pool deck: sunglasses, contracts, nobody in the water. | Jali's set warming up on the roof. A list at the elevator. | The roof at full volume. The doormen sell photos, and everyone knows it. |
| river | Hap's coffee on the yard's bench, a hull on stands under a tarp. | Grinders and resin. Yoyi's studio door is open a crack above the yard. | Tugs on the river, freight going out. Somebody is always watching the gate. | Sodium light on wet concrete. The yard works late, and not for itself. |
| ocean | Altamar Marine's floor polished to a mirror before the doors open. | Nico's crimson ski on a turntable. Buyers, a photographer, Rafael's handshake. | The strip's showrooms closing. Rafael counts the day on the floor. | Dark showrooms, alarm lights blinking. Nothing to see but your own reflection. |

### 2.3 Clientele by lane (schedule rows, all reusing existing kits)

| person | row change (mia/people.json) | effect |
|---|---|---|
| kiko | `["bay7",12,18,{"leg":"home"}]` gains `"faction":["boyd","indie","none"]` | the strip's crew stays away from a chrome ski: no Kiko at Bay 7 afternoons in the vos lane (his only beat is at the Lowlight) |
| ronny | new row before his Tue/Thu bay7 row: `["bay7",18,21,{"leg":"home","faction":"boyd"}]` | Ronny at Bay 7 every evening in the boyd lane |
| jali | new row after her L2/L7 bay7 rows: `["bay7",21,25,{"leg":"home","dow":[1,2,3],"faction":"indie"}]` | Jali at Bay 7 Mon–Wed nights in the indie lane |
| nadege | new row: `["basin",8,12,{"leg":"home","dow":[1,3],"faction":"vos"}]` | Nadège at the Basin Mon/Wed mornings in the vos lane |

- Kit keys are (person, place, day/night light, mood, outfit): bay7-night for Ronny and Jali and basin-day for Nadège already exist, so these add 0 pictures.
- If the measurement shows any new tag from the Nadège row (her R8 basin kit may be dressed by leg), drop that row; the acceptance test does not depend on it.

### 2.4 District encounters (state-driven; Steps 3–5 write them)

Every encounter fires from a stated condition. Phase A's collisions run first on a move; an encounter waits for the next move or day.

| id (owner file) | mode, where | fires when | what happens |
|---|---|---|---|
| `enc_lane_vos/_boyd/_indie` (city.json basin) | queue | the branch hook, once after the opening | one card: what the lane opens and closes (doors, Bay 7's regulars, who leans on you) |
| `enc_basin_shots` (basin, k rory) | walk, bay7, slot a/e, L0–L2 | `faction:"vos", tx:49` | Rory and the chrome decal sheet: "Whose shop is this?" (register sample below) |
| `enc_basin_mangoes` (basin, k yanet) | walk, casa, slot e, L2–L4 | `faction:"boyd", flag:"mia_boyd_freight"`, Yanet present | a crate of mangoes on Chela's carport, no card. Yanet asks who sends mangoes |
| `enc_basin_loft` (basin, k jali) | walk, bay7, slot n | `faction:"indie"`, Jali present | Jali has the loft speakers out |
| `enc_velvet_rope` (velvet, k sunny) | walk, window, slot m | `b:30, shut:"stage"`, Sunny present | Sunny puts you on the Lowlight's list (`invite:"stage"`) |
| `enc_stage_rope` (stage, k kiko) | walk, floodgate, slot e/n | `invite:"stage", faction:["vos","boyd","none"]`, Kiko present | Kiko at the rope: "Look who got somebody's word." |
| `enc_sandbar_console` (sandbar, k boyd) | walk, dock, slot n, `meet` | `faction:"boyd"` and (`debt:true` or `flag:"mia_boyd_freight"`) | Boyd's center-console idles in: a word on the yard's next run, a gift |
| `enc_pent_c14` (penthouse, k vos) | walk, tower | `faction:"vos", bars:2` | clause 14: lie low (heat −4, mood −5) or "My nights are mine" (`spm:-8`) |
| `enc_pent_list` (mia/lines/jali.json) | walk, basin or window | `b:40, shut:"penthouse"`, Jali present | `invite:"penthouse"` |
| `enc_pent_shove` (penthouse, k nico) | walk, tower, slot n | `fork:{nico:"won"}, invite:"penthouse"`, Nico present (Fri/Sat 22–26 on L4, R8) | his table, your invite. A shove at the bar: take it outside (ride duel, `heat:4`) or walk |
| `enc_river_crew` (river) | walk, riveryard, slot e | `faction:["vos","indie"]` and (`debt:true` or `route:"g4:cross"`) | Boyd's men at the gate: "The man says hello." |
| `enc_river_tune` (river) | walk, riveryard, slot n | `faction:"boyd"` | an off-books tune: `dcost:2000`, a one-leg `edge` (shape copied from existing data) |
| `enc_ocean_floor` (ocean, k rafael) | walk, showroom | `fork:{nico:"won"}`, Rafael present (Mon–Sat 9–19) | "My son says the water was lucky." Respect or grudge |
| `enc_ocean_mock` (ocean, k nico) | walk, showroom | `fork:{nico:"lost"}`, Nico present (10–18, L0/L4/R8) | Nico on his own floor offers revenge: a ride duel |

`dYield` admits each of these through a shut door when it is due, so no encounter sits behind its own door.

## 3. Lanes

### 3.1 The commit (Gate 1)

open_offers keeps its three labels (k7 pins them). Only `fx` keys are added; no panel changes, so no picture is re-billed.

| choice | added fx |
|---|---|
| Vos | `route:{g1:"vos"}` |
| Lourdes | `route:{g1:"indie"}` |
| Boyd | `route:{g1:"boyd"}` |

`GATE_ON.g1(r)`:
1. `factionSet(r,{scale:0.5, secret:r==="boyd"})`: own lane +2, other heads −5, other key people −3. Boyd's existing `tk:{rory:-5}` stays. The Boyd deal is a secret fact witnessed by Rory: it reaches the street only if Rory does not cover for you.
2. Blood: `mia_nico_dawn_won` → "won", `mia_nico_owe200` → "lost", else "none". Won: `S.br.inv.stage = legIdx("L2")` (the club wants whoever beat Altamar's son). No extra grudge (open_dawn already gave +8 or +10).
3. Headlines, deterministic: `brHead("lane_"+r)` and `brHead("blood_"+blood)` when blood is won or lost.
4. The lane card queues at the next slot.

`brHead(pool)`: pushes `tr/press.json` `tide[pool][S.li % len]` onto `S.press` the way `headline()` does, without `pick`.

`factionAuto` stays false; gossip.js's sign and debt wrappers never commit, because the lane is set at the opening.

### 3.2 What each lane opens and closes

Lane beats follow the Gate 1 flags (history); doors, Bay 7's regulars and encounters follow `S.faction` (a betrayal moves them).

| | vos | boyd | indie |
|---|---|---|---|
| doors | penthouse; stage by 10k/invite; sandbar and river shut at Night without debt/invite | sandbar and river at Night; ocean even after an expose; penthouse by invite only; stage by 10k/invite | stage; penthouse by 25k or Jali's list; sandbar at Night by invite |
| regulars | Nadège at the Basin Mon/Wed mornings; no Kiko at Bay 7 | Ronny at Bay 7 every evening | Jali at Bay 7 Mon–Wed nights |
| lane beats (existing) | vos_wrap, nadege_walk, vos_content, chela_billboard, vos_review (c14/up/flat), ari_grant, ari_clip_vos, marlo_party, nadege_raid_signed, nadege_neglect, nadege_vote_dirty, vos_bail | boyd_l0run, boyd_inlet, rory_rig, the collector, the yard's Night runs | ronny_case, vos_review_halyard (and _low), Lourdes's arc, tr_next_lourdes |
| encounters | enc_basin_shots, enc_pent_c14 | enc_basin_mangoes, enc_sandbar_console, enc_river_tune | enc_basin_loft |
| pressure | clause 14; the street calls it selling out | heat, Chela's and Yanet's trust, collectors | money; Boyd's squeeze if you borrow |

### 3.3 Switching lanes: betrayal scenes only

| id (file) | from → to | where, when | fires when |
|---|---|---|---|
| `enc_betray_boyd` (mia/lines/boyd.json) | vos/indie → boyd | stilt or marina, L4–L7, walk | `faction:["vos","indie"], debt:true` |
| `enc_betray_vos` (mia/lines/vos.json) | boyd/indie → vos | tower, L4–R8, walk (the door yields to it) | `faction:["boyd","indie"], fol:25000` |
| `enc_betray_indie_v` (tr/lines/rory.json) | vos → indie | bay7, L7–R8, walk | `faction:"vos", flag:"mia_vos_cut"` |
| `enc_betray_indie_b` (tr/lines/rory.json) | boyd → indie | any road leg R5–R7 or R8, walk, wherever Rory is | `faction:"boyd"` and (`route:"g4:cross"` or `flag:"tr_boyd_cross"`) |

Two choices each: switch (`betray:"<lane>"`, a `tr_betray_<lane>` flag) or stay (a small trust move). No menu.

## 4. The five gates

### 4.1 Gate 1: Opening blood (L0)

Opens and closes on L0. `def` indie applies only to old saves.

| route | exists afterwards | gone afterwards |
|---|---|---|
| vos | the vos lane; enc_basin_shots | Kiko at Bay 7 afternoons; sandbar and river at Night |
| boyd | the boyd lane; boyd_l0run (L0 wd5 Night, existing var); Boyd's debt clock; the mangoes | the penthouse (invite only); Lourdes's arc |
| indie | the indie lane; ronny_case; Jali at Bay 7 | the penthouse until 25k or Jali's list |
| blood won | stage invite through L2; the won headline; a motive for Gate 2 (rule 4) | – |

### 4.2 Gate 2: The cut line (R4 to L7)

**Opens** at the first slot of R4 wd6 (before the pre seam). `g2Culprit()`, first rule that holds:

| # | culprit | rule (motive) |
|---|---|---|
| 1 | nico | `nico_exposed` (you exposed his rip at R4 wd5) |
| 2 | boyd | `pat_throw_r2_dx` (you crossed the R2 book) |
| 3 | boyd | `S.debt.boyd>0` and the debt is `debtDays` (7) days old (a reminder) |
| 4 | nico | `S.gates.g1.blood==="won"` and Nico's grudge ≥ `grudge` (80), read as `(S.rv.nico||{}).g` |
| – | none | `S.gates.g2={r:"none"}`: nothing is cut this season |

With a culprit the hook writes `{st:"open", c}` and logs `rumorLog({tag:"sabotage", actor:c, target:null, secret:1, x:"Somebody cut the fuel line on your ski."})` with **no witness**, keeping its id as `fid`. The fact never leaks by itself; it goes public only when you expose it. gossip.js gains the tag `sabotage` in `RUM_W` (4), `RUM_SAY` and `RUM_TEXT`.

**Evidence is a field, never dice, never a dying rumor.** `S.gates.g2.ev=1` is set the moment evidence arrives, and the decision reads only that:
1. Rory names it on race morning (trust ≥ 60): `clue:"g2"` added to the single choice of the existing rory_sabotage_dx and rory_sabotage_nico (fx only), and on the new `_b` scenes.
2. Mateo saw it (the witness for every culprit; he is at the R4 pits and at Bay 7 on L7): an aside in the decision scene, "Ask Mateo what he saw" (`need:{tk:{mateo:40}}`, `why:"Mateo won't say it to someone he doesn't trust"`), or "Pay Mateo for it" (`cost:500`), each giving `clue:"g2"`.
3. Ronny tells you (boyd only): the existing ronny_confess (L7, trust 60) gets `clue:"g2:boyd"` on its choices (fx only).

**Discovery** (`pre`, R4 wd6, tr/lines/rory.json; exactly one plays for every culprit):

| scene | when | gives |
|---|---|---|
| rory_sabotage_dx (existing) | `t:60, flag:pat_throw_r2_dx` (its `v` names the crimson paint when exposed) | + `clue:"g2"` |
| rory_sabotage_nico (existing) | `t:60, flag:nico_exposed, noflag:dx` | + `clue:"g2"` |
| `enc_g2_found_boyd_a` | `culprit:"boyd", tx:59` | Rory found the cut and keeps his guess; no clue |
| `enc_g2_found_boyd_b` | `culprit:"boyd", t:60, noflag:"pat_throw_r2_dx"` | Rory reads the cut as Boyd's warning; clue |
| `enc_g2_found_nico_a` | `culprit:"nico", tx:59` | no clue |
| `enc_g2_found_nico_b` | `culprit:"nico", t:60, noflag:"nico_exposed"` | crimson paint on the bench; clue |

All use insert `cutline`.

**Decision:** `enc_g2_line_nico` and `enc_g2_line_boyd` (tr/lines/rory.json), `on:"slot"`, `gate:"g2"`, `leg:"L7", wd:1, slot:"n", at:"bay7"`, `when:{route:"g2:-", culprit:c}`. Rory is at Bay 7 at night (his home row). It is a fixed item, so sleeping, passing and Skip stop at it; it does not use the slot (Vale's rooftop date that night stays possible). Window close at R5's first slot writes `swallow` (`inf:1`) only if the scene could not play (time served across L7).

| route | need | nico | boyd |
|---|---|---|---|
| expose | `evidence:{g2:true}`, `why:"You can't prove it yet"` | the fact goes public (`rumLeak`); `brHead("g2_expose_nico")`; `grudge:{nico:20}`, `rform:{nico:{launch:-0.01}}` for R5 (shape as camille.json), `fol:3000`. After: `enc_g2_target_nico` (pre, R5: Altamar's hauler parked across your pit lane); the ocean door shuts outside the boyd lane; Phase A's rival collision (grudge ≥ 60) now finds you | the fact goes public; `brHead("g2_expose_boyd")` (a blind item about a bookmaker's man in the pits); `tk:{boyd:-15}`; engine `demandAdd("boyd",{tpl:"pay",n:2000,stake:"heat"})`. After: `enc_g2_target_boyd` (walk, R8, `meet`: Boyd's man says the blind item cost him a crew) |
| leverage | same need | label says what it costs: "Keep the proof. Make him pay. (No way back to him.)": `flag:nico_leverage` (the existing flag: every ♥ choice with Nico is gone for good), `dirty:5000`, `grudge:{nico:-15}`, `respect:{nico:-10}`. After: `enc_g2_hold_nico` (pre, R5: he wants the proof back; sell it, `dirty:10000`, or keep it, `grudge:{nico:10}`) | `debt:{boyd:"clear"}`, `tk:{boyd:-10}`. After: `enc_g2_hold_boyd` (walk, R8, `meet`: "We're square. Don't make me regret square.") |
| water | – | a ride inside the choice (`fx.ride:{mode:"duel",rival:"nico",site:"lagoon",laps:1}`, `heat:6`), `then` panels at the dock by night; win: `respect:{nico:10}, grudge:{nico:-10}, fol:3000`; lose: `grudge:{nico:10}` | "Cut his skiff loose off the stilt house": `heat:6, fol:3000, tk:{boyd:-10}`, `then` panel `bg:"stilt", light:"night"` |
| swallow | – | `tk:{rory:-4}, mood:-5`, a `then` panel of Rory | same |

Asides (once each, do not end the scene): "Ask Mateo what he saw", "Pay Mateo for it". `GATE_ON.g2` sets `st:"done"`.

### 4.3 Gate 3: Caught (L4 to R7)

**Dice removed for love, under `rules.branch.on` only** (the fixture keeps them). Four one-line hooks in love.js, each defaulting to today's behaviour when unset (add them to tour.js's HOOK defaults as null):
- `leakRolls`: `if(HOOK.noDice&&HOOK.noDice(s))continue;` (branch: `s.kind==="love"`). Love secrets get out only through evidence: the bus (a witness, a posted clip, a spread) and Phase A's jealous walk-in. (`leakRolls` is registered by reference in `dayHook`, so it cannot be wrapped by reassignment.)
- `confront`, the lie: `okd = HOOK.lieOk ? HOOK.lieOk(o,s,found) : r()<odds` (branch: `!found && pp(o).t>=50`).
- `confront`, the lie's label: `lab(isL, HOOK.lieLab ? HOOK.lieLab(o,s,found) : "Lie")` (branch: "Lie to their face" when found).
- `outcome`, Together and confessing: `HOOK.coin ? HOOK.coin(o) : r()>=.5` decides the break (branch: `pp(o).t<60`).

**Evidence:** `found = !!s.out || !!(fact && fact.cf.includes(o))` (the walk-in and every bus delivery put `o` in `cf`).

**The confront wrapper** (branch.js; `confront` is called by name, so reassignment works): for a love secret it sets `CONF={o, with:s.k, found, inGate, dn}` where `inGate` = inside L4–R7, g3 undecided, and `found`. When found it first shows one evidence card (engine string by how it got out: "{n} has the clip up on a phone." / "{w} told {n} what they saw." / "{n} walked in on it."), then the existing confrontation. Jealousy with nothing to find is unchanged.

**The outcome wrapper** records the gate when `CONF.inGate` and `CONF.o===o`:

| love.js outcome mode | route | extra effects (`GATE_ON.g3`) | exists afterwards | gone afterwards |
|---|---|---|---|---|
| `conf`, `blame` | honest | `trust(holder,3)`, a memory line | the break or the bruise; the existing ways back | – |
| `worse` (a lie against evidence) | leak | `lockSet(holder,{days:5,why:"lied"})`; the fact goes public; `brHead("g3_leak")` | holder as an ex in the dock and epilogue cards | every ♥ choice with holder (the `heartOk` wrapper reads `g3.r==="leak" && k===g3.holder`) |
| `found` (walked out with evidence) | ult | `ultStart(holder)`; else if `with` holds a claim, `demandAdd(holder,{tpl:"drop",o:with})`; else `lockSet(holder,{days:3})`. `S.br.g3w={k:holder, li:<next race leg>}` | race morning of that leg: mood −10 and one card ("{n}'s ultimatum sits unanswered on your phone. You ride with it.") | – |
| window closes at R8 | none | – | – | – |

No one is removed from the pits (rivals race every round and Rory always travels).

The blueprint's "agreement, if open" is not a route: nobody has an `open` trait yet. Phase C adds `g3:open` if the owner wants agreements.

### 4.4 Gate 4: The book's offer (R5 to R8), your own moto only

Grows from olb_tender (R5: finish behind Camille in moto 2, $40,000), tob_teo (R7: a 6th–9th band in moto 2), boyd_sunday and boyd_sunday_fee (R8: Camille 2nd–12th). The band machinery judges only your own place against Camille; REAL_RIDERS never enter it.

**Decided by the first of:**
- The band judge. branch.js wraps `throwVerdict` (records `BRV={p:m.p, rv:m.rv}` in memory, unsaved) and `bandJudge` (both function declarations, called by name). In the window, with g4 undecided:
  - `ok`, `obvious` → fix.
  - `dx` → cross.
  - `outside` → cross when you finished better than the band asked (ahead of `behind`, or above `lo`); otherwise miss (you threw too far, or Camille won a `vs` band anyway).
- A refusal: the branch hook records `clean` when any flag in `gates.g4.clean` was set on or after R5's first day (`S.f[f].d >= legStart(R5)`). This covers every place those flags are set (olb_tender, aurelio_stern, Aurelio's texts, marlo_log_love, boyd_sunday, boyd_sunday_fee).
- A stall decides nothing. Window close at R9's first slot gives `none`.

**Later offers respect the record:** tob_teo's band choice, boyd_sunday's and boyd_sunday_fee's "Consider it done." get `need:{route:["g4:-","g4:fix","g4:miss"]}` and `why:"The book doesn't deal with you anymore."` (need and why only; no panel change). After clean or cross they show disabled with the reason; the refusals stay.

**Signposts before the moto** (`pre`, tr/lines/rory.json, `meet`): `enc_g4_book_r5` (`flag:"tr_throw_r5"`), `enc_g4_book_r7` (`flag:"tob_band"`), `enc_g4_book_r8` (`flag:"mia_boyd_deal"`): one card and one Rory line each naming the band and what a cross costs.

| route | effects | exists afterwards | gone afterwards |
|---|---|---|---|
| fix | existing (the envelope, the stewards' fine on `obvious`) | `enc_g4_telemetry` (post, that weekend, `when:{route:"g4:fix", tx:69}`): own it (`t:-8`) or lie (`t:-15`), which makes Rory's split epilogue reachable; later bands still come | – |
| cross | existing (`tr_boyd_cross`, doubled followers); engine `demandAdd("boyd",{tpl:"pay",n:crossPay,stake:"heat"})` (a demand: missing it costs heat, never debt, so it cannot cause ruin) | the river door shut at Night; `enc_g4_cut` (pre, `after:"g4"`: a nicked steering cable, insert `cutline`, `wear:10`); `enc_betray_indie_b`; Boyd's collector | later band choices |
| miss | existing (Boyd's debt for a missed band) | you are still in the book: later bands come; counts as a fix for the endings | – |
| clean | engine `trust("rory",4)` | – | later band choices |

### 4.5 Gate 5: How it ends (EPI)

`endingOf()` mirrors `verdict()`'s inputs exactly and is pure (no `sideFix()`; a missing side past R7 reads as "default", which the verdict calls "Free and clean"):

```js
function endingOf(){
  const pin=flagOn("hav_bag_pinched")||!!BRR().epiPinch, side=S.side||(S.li>legIdx("R7")?"default":"");
  if(pin)return {id:"fall",sub:"indicted"};
  if(flagOn("tr_gone"))return {id:"burn",sub:"gone"};
  if(side==="brito"||side==="kerr")return {id:"crown",sub:"witness"};
  if(flagOn("mia_boyd_book"))return {id:"phantom",sub:"book"};
  if(side==="teo")return {id:"phantom",sub:"freight"};
  if(side==="boyd"&&!flagOn("tr_boyd_fell"))return {id:"phantom",sub:"owned"};
  if(["fix","miss"].includes(GR("g4")))return {id:"phantom",sub:"envelope"};
  if(typeof ruined==="function"&&ruined())return {id:"fall",sub:S.bay7Lost?"baylost":"sold"};
  return {id:"crown",sub:(S.tab&&S.tab.champ)?"champ":"long"};
}
```

- **The warrant on landing:** branch wraps `EV.pinch`; when `leg().kind==="epi"` it sets `S.br.epiPinch=1`. epi.js `verdict()` reads `pinched=flagOn("hav_bag_pinched")||!!(S.br&&S.br.epiPinch)`, so the verdict frame ("Pinched") and the ending ("Indicted") always agree. This is the blueprint's "warrant served at Miami arrival".
- **Where it plays:** `epiSteps()` pushes `{id:"ending"}` right before `{id:"verdict"}`. The step records `gateSet("g5", e.id, {sub:e.sub})` (by then the landing pinch has played), then plays `tr/endings.json` `ends[id][sub]` as one scene titled `ends[id].n`: card and insert panels only.
- **Pins kept:** the verdict card is unchanged (frame title, four rows). `verdict()` returns one more field, `ending:{id,sub,n}`. The end card's rows become `[...v.rows, ["Ending", n+" · "+subTitle], ["Credits", …]]`. k7:372 holds (the ending's title sits after "Next season" and before "Plate One"); k7:381 checks only the title, `/Credits/` and the labels; k7:389's mid-epilogue reload keeps "ending" in `did`, so it resumes at the last noche panel as before.
- Per-person endings, the dock, the cards, Wake Line, Noche Buena, the next-season texts, `S.over="season"` and "New season" are unchanged.

| family (`ends[id].n`) | subs (`ends[id][sub].t`) | lanes that reach it (tested) |
|---|---|---|
| Crown of Biscayne | champ "Champion", witness "Witness", long "The Long Way" | vos, indie; boyd after `tr_boyd_fell` or a betrayal |
| Phantom of the Cut | owned "Owned", freight "Freight", book "The Book", envelope "One Envelope" | boyd; vos and indie through side boyd/teo at R6 or a fix |
| The Fall | indicted "Indicted", baylost "Bay 7 Lost", sold "Sold Off" | every lane |
| Burn the Boats | gone "Gone" | every lane (side none at R6, then the bag) |

The Fall is a survival epilogue, not a reset: Noche Buena still plays (tr_noche_pinched exists), `tr_next_unknown_out` is next season's first text, and "New season" carries the racer over. Burn the Boats is alone, with a ticket left for whoever loves you; never a couple on the run.

If pack-check refuses "Biscayne" standing alone (the allow list has "Biscayne Bay" and "Key Biscayne"), use "Crown of Biscayne Bay".

## 5. Race forks

branch.js wraps `weekendBook(g,rep)`: `const r=wb0(g,rep); forkBook(g); return r`. `forkBook` books once a weekend (`S.br.fk[g.id]`), so reopening results never repeats it; it skips a skipped, forfeited or DNS weekend. It runs before `postFlow`, so post scenes read it.

| result vs k (each of `rivalIds()` with a place in `x.rv`) | test | effects (`rules.branch.fork`) |
|---|---|---|
| won | `x.ahead.includes(k)` and `x.band!=="dnf"` | `last="won"`, `w++`. `fork.won[k]` (nico grudge +8; camille grudge +4, respect +2), skipped when `x.winner==="you"` (rivals.js already moved them). Invite `fork.invite[k]` to the end of the next Miami leg (Nico's table at the Thirty-Ninth; the raft-up wants whoever beat the champion). Claim holders with `dz:"thrill"` get spark +6 only where the stance table gave them nothing for this band (and never anyone under 25). |
| lost | `x.behind.includes(k)` and `x.band!=="dnf"` | `last="lost"`, `l++`, `rev=1`. `FX.spm(-5)` and mood −5 once a leg (`S.br.sh`). Revenge: `enc_ocean_mock` (Miami), `enc_nico_revenge` and `enc_camille_revenge` (road, walk where they are: Nico's @bar/@party rows, Camille's @bar/@beach rows): a ride duel; taking one clears `rev`. |
| dnf | `x.band==="dnf"` only (a crash in a weekend you finished is not a DNF) | `last="dnf"`, `d++` for each rival. `pay(800,"repairs")`. Worry +20 for each claim holder (25 or older) the stance table gave no worry this weekend. A claim holder now at worry ≥ 70: `ultStart(k)`, else `lockSet(k,{days:2,why:"worry"})`. No second sponsor cut (weekend6 already cuts by band). |

One fork headline a weekend at most, first that applies of: `won_nico`, `won_camille`, `lost_nico`, `lost_camille` (`brHead`). `rumRace` already sends the weekend's fact. Forks feed Gate 2's rule 4, the invites, the revenge encounters, Gate 3 (a thrill lover's spark) and `WHEN.fork`.

## 6. Content to write

Rules: the WRITING.md register (plain sentences, specific details, adult stakes, tension and implication; nights fade at the door). No player name, no player's mother or father. Never "jet ski". No real people, businesses, brands or venues; no "Vice"; nothing from GTA. Real roster riders never appear. Ronny (22) is never flirted with or put in party framing. Every player-visible line lives in a checked data file, except branch.js's few engine strings: "Go on", the three evidence captions, the ultimatum card, the "Lie to their face" label.

**Pools in tr/press.json `tide`** (2–3 headlines each; `brHead` picks by `S.li`): `lane_vos`, `lane_boyd`, `lane_indie`, `blood_won`, `blood_lost`, `won_nico`, `lost_nico`, `won_camille`, `lost_camille`, `g2_expose_nico`, `g2_expose_boyd`, `g3_leak`. Seeds:
- lane_vos: "VOS Capital signs a privateer out of Hialeah. The agency promises chrome by Wednesday."
- lane_indie: "Halyard Marine puts one sticker on a Bay 7 ski. No money to speak of, and no strings."
- lane_boyd: "A Hialeah shop pays its rent early. Nobody on the strip asks how."
- blood_won: "Nico Altamar loses a dawn match race on the lagoon to a ski with no sponsor."
- blood_lost: "Nico Altamar takes a dawn match race on the lagoon, and two hundred dollars."

**`tr/endings.json` `ends`:** `{crown:{n, champ:{t,panels}, witness:{…}, long:{…}}, phantom:{n, owned, freight, book, envelope}, fall:{n, indicted, baylost, sold}, burn:{n, gone}}`, 2–3 card or insert panels each, using existing inserts (plate, twocoffees, wheelplate, trophy, goldchain, ledger, keys, cash, bailslip, rollup, billboard, ticket, postcard, sternlight).

**Register sample** (enc_basin_shots, Rory, cold):
- Caption: "Rory has the chrome decal sheet flat on the bench, a utility knife beside it."
- Rory: "Their logo goes where Chela's prayer card can see it. Tell me whose shop this is."
- "Ours. VOS rents the hull, not the door." (`t:6, flag:"mia_rory_shots"`) · "VOS pays the rent, Rory." (`t:-6, b:-3`) · "Put Bay 7 back on the nose." (`need:{noflag:"mia_vos_cut"}, t:8, spm:-5`)

| step | file | what |
|---|---|---|
| 2 | mia/city.json | `districts` (names, doors, why lines, 28 crowd lines); `district` on 13 places |
| 2 | tour.json | `rules.branch` with `on`, `fork`, `gates:{}` |
| 3 | tour.json | gates g1, g2 |
| 3 | mia/lines/open.json | `route` on open_offers' 3 choices (fx only) |
| 3 | mia/people.json | the four rows in 2.3 |
| 3 | tr/press.json | lane_*, blood_*, g2_expose_* pools |
| 3 | mia/city.json | enc_lane_*, enc_basin_shots, enc_basin_mangoes, enc_basin_loft, enc_velvet_rope, enc_stage_rope |
| 3 | mia/lines/jali.json, boyd.json, vos.json, ronny.json | enc_pent_list; enc_betray_boyd, enc_g2_target_boyd, enc_g2_hold_boyd; enc_betray_vos; `clue:"g2:boyd"` on ronny_confess |
| 3 | tr/lines/rory.json | `clue:"g2"` on rory_sabotage_dx and rory_sabotage_nico; enc_g2_found_* (4); enc_g2_line_nico, enc_g2_line_boyd; enc_betray_indie_v |
| 3 | tr/lines/nico.json | enc_g2_target_nico, enc_g2_hold_nico |
| 4 | tour.json | gates g3, g4 |
| 4 | tr/press.json | won_*, lost_*, g3_leak pools |
| 4 | tob/lines/togar.json, mia/lines/boyd.json | `need`+`why` on the three band choices |
| 4 | tr/lines/rory.json | enc_g4_book_r5/_r7/_r8, enc_g4_telemetry, enc_g4_cut, enc_betray_indie_b |
| 4 | tr/lines/nico.json, camille.json | enc_nico_revenge, enc_camille_revenge |
| 4 | mia/city.json | enc_ocean_floor, enc_ocean_mock, enc_pent_shove |
| 5 | tour.json | gate g5 |
| 5 | tr/endings.json | `ends` (11 entries) |
| 5 | mia/city.json | enc_sandbar_console, enc_pent_c14, enc_river_crew, enc_river_tune |

About 37 scenes, 12 pools, 11 ending entries, 28 crowd lines: roughly 4,500 words. Existing beats get only `fx`, `need` and `why` additions; never edit their `at`, `slot`, `scene` or panels.

## 7. pack-check: the graph and branching check

**Vocabulary and keys:**
- WHEN gains `route:'x', culprit:'s', evidence:'o', fork:'o', invite:'s', shut:'s', ending:'s'`. FX gains `route, clue, invite, uninvite`.
- KEYS: `city` + `districts`; `lines` + `enc`; `endings` + `ends`; `choice` + `why`; new `KEYS.enc`, `KEYS.district` (`n, risk, crowd, gate, enc`), `KEYS.door` (`open, night, shut, at, why, whyNight, whyShut`); the schedule row rule keys + `faction`.
- **classify:** under `districts` paths, `why*` and `crowd.*` are `len`, `n` is `name`; a choice's `why` is `len`; `ends.*.n` is `name`, `.t` is `text`. Every new line is then held to the word, deny, JETSKI, GTANAME, REALPEOPLE and length rules.
- **CODEFLAGS** gains `br_<g>_<route>` for every declared gate and route (plus `none`), generated from `rules.branch.gates`; data reads routes with `route`, not with these flags.
- **PRESS_POOLS** gains the branch pools: `lane_<lane>` for the FAC lanes, `blood_won`, `blood_lost`, `won_<k>`/`lost_<k>` for each rival with `ri`, `g2_expose_<culprit>`, `g3_leak`.
- **`BRANCH_ENGINE`** (exported from tools/packs.mjs): `{sets, reads, queues, subs}`, the engine's own lists (which routes the engine sets, which it reads, which scenes it queues, which ending subs it produces). branch.js keeps the same object as `BR_ENGINE`; tests/branch.mjs asserts they are equal.

**New codes (all errors):**

| code | checks |
|---|---|
| DISTRICT | `districts` shape (KEYS.district, `risk` 0–3, crowd m/a/e/n); every non-trip place of a pack that declares districts has one; every district holds a place; mia's ids are the blueprint's seven |
| DGATE | a door on a district holding a `stay`, `home`, `pits`, `venue` or `lodge` place; door keys outside KEYS.door; condition keys outside the door vocabulary (faction, fol, bars, debt, flag, noflag, route, culprit, slot); `gate.at` naming a place outside the district; a missing why for a list that can shut |
| DREACH | for each lane (vos, boyd, indie, none), a door shut at every slot with no way in: no `invite` fx naming it, no `fol` item, no `debt` item |
| GATES | `rules.branch.gates` shape: g1–g5 only; `from`/`to` legs exist and `from<=to`; routes non-empty; `def` in routes; g2's `decide` slot exists; g4's `clean` flags are set somewhere in data |
| ROUTE | every `route`, `culprit`, `evidence`, `fork`, `ending`, `invite`, `shut` value names a declared gate, route, rival or district |
| ROUTESET | a declared route nothing sets (no `route` fx in data, not in `BRANCH_ENGINE.sets`) |
| ROUTELEAD | a declared route nothing reads: no data `route` read, no door, not in `BRANCH_ENGINE.reads`, and no decision choice setting it that carries `then` panels |
| STRAND | for every story seam slot and fixed-beat var group, for each lane and each single route of every gate whose window closed before that leg, at least one member's `when` is not refuted (refuted: `faction` excludes the lane, `route` names another specific route of that gate, `culprit` after `g2:none`). Also: every beat with a `route` need on a choice keeps at least one choice with no route need |
| UNREACH | a beat or enc refuted on every path (two specific routes of one gate; a route of a gate whose window opens after the item's last leg; `culprit` before R4; `ending` outside EPI; `fork` with a non-rival; `faction:[]`); a `queue` enc not in `BRANCH_ENGINE.queues` |
| GATESLOT | a `slot` enc on a slot that holds a fixed beat, hub or story seam on any path; a slot enc without `leg`, `wd`, `slot`, `at`; a `gate` scene with no route choice free of `need` |
| ENC | KEYS.enc; `on` value; `enc_` prefix; ids unique across packs and beat ids; 0 or 2–4 choices; `heart` only for `rom` owners; crime fx only in crime towns |
| ENCPIC | in `enc` or `ends` panels: `shot`, a photo/pov/kiss/morning kind, an unknown insert, or a `bg` that is not an existing place |
| ENCREACH | a walk enc with `k` and no `meet` whose `k` has no schedule row that can place them at its `at`/`district` on one of its legs and slots (rowCovers, legsOf) |
| ENDS | `ends` has exactly crown, phantom, fall, burn, each with `n` and every sub in `BRANCH_ENGINE.subs` |
| GATEFLAG | an `unflag` of a `br_g[1-5]_*` flag |

Each code gets one failing case in tests/packs-fixture/bad.mjs and an entry in `ALL` in run.mjs; plus one positive case (a fixture copy with a valid districts block, gates and an enc) that must give 0 errors. The good fixture is not touched.

`--stats` prints after the budgets: districts per pack, gates, routes set and read, enc count, and confirms 0 pictures from them.

## 8. Tests

### 8.1 New `tests/branch.mjs` (`npm run test:branch`)

Same set-up as k7/k8: real packs compiled with `compile({dir:'src/tour/packs', …})`, jsdom, `CITY.t` hooks (add: gateSet, GR, endingOf, dGate, dYield, forkBook, encFind, encPlay, encRoll, branchInfer, brTick, BR_ENGINE). About 110 checks.

1. **Acceptance, two runs of Miami Act I (L0 through L4, with R1 and R2 booked).** Gate-relevant choices are made through scenes (`did1`), never by setting state.
   - Run A, clean VOS and pursuing Vale: lose the dawn duel (ride stub 2nd), pick Vos; take Vale's ♥ choices where she is (L0 wd4 Basin shoot, L2, L4); R1 booked with Nico ahead of you, R2 with you ahead of Nico.
   - Run B, Boyd and flirting with Camille and fighting Nico: win the duel, pick Boyd; flirt with Camille on R1/R2 (her @bar rows); take Teo's R2 book and cross it; take Phase A's rival collision ride with Nico in Miami.
   - Assert: `faction` vos vs boyd; different lane cards; `lockedDistricts` differ at L0 wd2 m (A `["stage"]`, B `["penthouse"]`) and at Night (A adds sandbar and river); Bay 7 differs (a: Kiko in B only; e: Ronny in B only; and Nadège at the Basin m in A only if her row was kept); `S.press` lane and blood headlines differ, and the R1/R2 fork headlines differ; A saw vos_wrap and ronny_case, B saw boyd_l0run, and neither saw the other's; `route:"g1:vos"` is false in B and `"g1:boyd"` false in A; Vale's spark rose in A and Camille's in B; `S.br.rv.nico.last` after R1 is "lost" in A and "won" in B; B holds the penthouse invite through L2 and can walk into the tower on L2; in A the tower opens, in B on L0 it shows the door card and leaves `S.at` unchanged.
2. **Doors and encounters:** each door rule; `dYield` for a waiting beat, a promise, a demand and a due encounter; one walk encounter a day and per-id cooldown independent of Phase A's collisions; a slot scene stops `sleepNow`, `pass` and Skip, does not use the slot, and replays after a reload until a route choice; asides reopen the scene once each.
3. **Gate 2:** each culprit rule (exposed, dx, aged debt, blood plus grudge 80, none); exactly one discovery scene per culprit; without evidence expose and leverage show disabled with the reason; the Mateo aside gives evidence; expose records it and a later `route:{g2:"leverage"}` does nothing; `br_g2_expose` survives `unflag`; `activeGate` is "g2" from R4 wd6 to the choice and null after; the ocean door shuts after expose on Nico outside the boyd lane.
4. **Gate 3:** a love secret, a witness, the jealous walk-in: the evidence card, then "Lie to their face" gives leak, identically on two identical saves; `heartOk` refused for the holder after; "Walk out" with evidence gives ult and a demand or ultimatum, and the next race morning costs mood −10; no dice: run with `Math.random` stubbed to 0 and to 0.99, same result.
5. **Gate 4:** `ok` gives fix and the telemetry scene plays in that weekend's post; `dx` gives cross, a Boyd demand (no debt), the river door shut at Night, tob_teo's band shown disabled; `outside` ahead of the band gives cross, behind it miss; a refusal flag set at R5 gives clean; one set before R5 does not.
6. **Forks:** won gives the headline and invite once even if `weekendBook` runs twice; lost opens the revenge; DNF by band only gives the bill and worry once; a crash in a finished weekend is not a DNF.
7. **Endings:** `endingOf` for each lane × each ending over forced states (12 cases), including side "default" giving crown, witness before phantom, phantom before ruin, gone before ruin. Four full epilogues (fall from vos, burn from indie, phantom from boyd, crown from vos): the ending scene comes before the verdict, the verdict keeps 4 rows and frame, the end card has the "Ending" row and the same three labels, `S.over==="season"`; the landing warrant gives frame Pinched and ending Indicted together.
8. **Old saves:** (a) before Phase A, mid-season at L4 with `mia_vos_signed`: loads, lane vos, no trust change, `g1.inf`, no rumor added, one slot plays; (b) after Phase A at L0 with `mia_boyd_freight`: boyd, lane card queued; (c) at R4 wd7 having seen rory_sabotage_nico: g2 open with culprit nico and evidence; at R6: g2 none, g3 undecided; (d) mid-epilogue with "verdict" in `did`: the ending plays once, then the end card.
9. **Purity and rules:** branch.js contains no `Math.random`, `r()` or `pick(`; after warming `pp` for every person, `api.branch()`, `api.district(id)`, `districts()` and `worldState()` leave `J(S)` unchanged; `rules.branch.on:false` leaves the opening's scene titles exactly as before Phase B; `BR_ENGINE` equals tools/packs.mjs `BRANCH_ENGINE`; pack-check on the real packs gives 0 errors.

### 8.2 `tests/api.mjs` (fixture; 38 → 44)

`api.branch()` on a fresh season gives the empty shape; changing its result changes nothing and `J(S())` holds; `api.district('dock')` gives the base keys plus `door:null, crowd:null, risk:0`; `worldState().activeGate===null`; `districts()` keeps the pinned shape.

### 8.3 Counts to report

- api.mjs +6 (44). packs-fixture/run.mjs +16 (346). branch.mjs new.
- Unchanged expected: conseq (442), kernel (120), love (141), packs (79), world (68), k5 (49), k6 (72), k7 (79), k8 (60), test:talk, test:next, tour.mjs. If a real-pack check moves, do not edit the check: tighten the trigger, or report it.

## 9. Build order: five steps, one builder at a time, in sequence

Dustin asked for one builder at a time, no teams of agents unless he asks. This plan is one builder per step, each after the last.

Every step: `node build.mjs`; `git checkout package-lock.json` if only it changed; every suite in the task list plus `node tests/branch.mjs` once it exists (the browser `tour.mjs` at Steps 1 and 5, never two at once); pictures re-measured (`node tools/pack-check.mjs --stats` shows mia 1246, tr 798, epi 108 and every town unchanged, and `git status netlify/lib` shows no new catalog entries); commit locally on fix-hub3-and-glitches with `dist/`, a plain-sentence message ending in the two attribution lines. Never touch src/game/core.js, models/, netlify/functions/tour-art.mts, app/, tools/next/. Keep scratch files out of the repository.

1. **Engine** (no pack content). branch.js (all of sections 1, 2.4's runner, 4's engine parts, 4.5's resolver, 5); tour.js (`//@branch`, `gates`/`br` in `fresh()`, `LOADFIX` in boot, HOOK defaults, CITY.t hooks); conseq.js (`factionSet` options); love.js (four hooks); folk.js (`choiceOf` `why`; `rowOk` `faction` if reached); people.js (`rowRule` `faction`); gossip.js (`sabotage` tag); race.js (one `postFlow` step); epi.js (the ending step, `verdict().ending`, `epiPinch`, the end-card row); api.js, map.js, ui.js, talk.js. tests/branch.mjs scaffold with injected test packs for doors, enc modes, forks, `endingOf`, old saves, write-once, purity; tests/api.mjs (+6). Done: all suites green, 0 new pictures.
2. **Checker and districts data.** tools/pack-check.mjs (vocabulary, KEYS, classify, CODEFLAGS, PRESS_POOLS, all 15 codes, `--stats`); tools/packs.mjs (`BRANCH_ENGINE`; compile keeps `enc`, `ends`, `districts`); tests/packs-fixture (bad cases, the positive case, run.mjs); mia/city.json (`districts` without `enc`, `district` on places); tour.json (`rules.branch` with `gates:{}`). Done: pack-check 0 errors, fixture +16, branch.mjs door checks on the real packs.
3. **Gates 1 and 2, lanes, Act I.** Section 6's Step 3 rows. Done: branch.mjs 1–3 pass.
4. **Gates 3 and 4, forks content.** Section 6's Step 4 rows. Done: branch.mjs 4–6 pass.
5. **Gate 5, endings, remaining encounters, full tests.** Section 6's Step 5 rows; branch.mjs 7–9 and the full old-save matrix. Done: everything green, including `CHROME=/opt/pw-browsers/chromium_headless_shell node tests/tour.mjs`.

## 10. Risks and what is left for Phase C

**Risks:**
- Wrapper stacking. Wrapped by reassignment, each calling the one before: `go`, `fixedAt`, `playFixed`, `nextFixed` (if needed), `confront`, `outcome`, `throwVerdict`, `bandJudge`, `weekendBook`, `SEAM.pre`, `FX.unflag`, `EV.pinch`, `HOOK.heartOk`. Not wrappable, so edited with hooks: `leakRolls` (registered by reference). Document the order at the top of branch.js.
- k7: open_offers labels unchanged; the epilogue order and end card hold (4.5); the default k7 path now applies scaled trust deltas at the opening (nothing pins them; watch the count).
- Real-pack suites: doors refuse only `go`; world.mjs sets `S.at` directly and calls the internal `placeActs`; no real-pack suite pins a confrontation's dice outcome (checked: none of k5–k8 or world calls confront).
- The fixture has no districts, no `rules.branch`, no `enc`: every change there is a no-op.
- A missed band (`miss`) still creates Boyd's existing debt with interest; that is today's behaviour and can still lead to ruin. Only the new cross consequence was kept away from debt.
- Budget headroom stays mia 14, tr 12, epi 22.

**Phase C:** people fields (`agenda`, `gate`, `turnOn`, `dealbreaker`, `rivalOf`, `allyOf`) and the talkcast; rewriting the existing arcs and greetings in the new register (including greetings per gate route); the `open` trait and `g3:open`; making `whenOk` side-effect-free for schedule rows; FAC0 membership (Vale in vos, Hap in boyd); the "South Beach" drift in sunny.json and Sunny's role; remaking old Miami pictures (the owner's call, it spends credits); the 3D district landings under app/ (fenced).

**New pictures: 0.**

## Decisions (critics' points not taken as written)

- **fit 1, keep `whenOk` out of every check:** half. Phase B's getters and doors are pure and never call `whenOk`/`pp`/`rvOf`; new schedule rows use a pure `faction` row key. `whenOk` itself is not changed: `HOOK.present` already creates `pp` records through existing `when` rows, and changing that is a Phase C cleanup with its own risk to kernel snapshots.
- **fit 3, assert the choice is absent:** not taken. A visible, disabled gate choice is what makes evidence matter; it is opt-in through `why`, so no existing choice changes.
- **fit 6, `betray` on the R6 side choices:** not taken. The R6 side (who you stand with at Havasu) is a separate axis the endings already read; a lane switch there would ban a head mid-tour without a scene the player chose as a betrayal. The four betrayal encounters are the only switch. The other half (no leak dice) is taken, for love secrets under `rules.branch`.
- **fit 15, gate the warrant on the lane:** not taken. Instead the verdict and the ending read the same inputs, the landing warrant included, so they cannot contradict each other.
- **fit 19, four builders:** the plan was always one builder at a time; Step 1 is split (engine, then checker), making five sequential steps.
- **fit 20, the vos lane's respray blocked at night:** not an issue. The respray is a ski-menu action anywhere in Miami (world.js 1321), not a walk to the yard.
- **harm 6, put enc_betray_vos on the road:** half. It stays at the tower (Vos is a Miami person); the door yields to a due encounter, so it is reachable. enc_betray_indie_b moved to the road.
- **harm 12, warn with a card at R7 about side "default":** not needed. "default" reads as "Free and clean" in the verdict and as Crown in `endingOf`, so nobody becomes a kingpin by skipping the pick.
- **harm 16 and 18 (Ronny exposed, Ronny's sprint):** moot. Ronny is out of the culprit pool; he is evidence for Boyd through ronny_confess.
- **harm 1, Quinn tells you by phone:** replaced by Mateo, who is at the R4 pits and at Bay 7 on L7, as the witness for every culprit.

## Conflicts with the bible (bible fact kept, blueprint structure kept)

1. Dawn duel for $5,000 or pink slips → open_dawn's $200 side bet; blood is its result.
2. Boyd's Midnight Haulover Run, $12,000, saves Bay 7 → Boyd's L0 offer is freight; the L0 run stays Thursday night; Route B is the freight favour.
3. Route C, lose the duel and get bailed out by VOS → no bailout exists; Route C is Vos's card.
4. "VOS repossesses Bay 7", "foreclosure", "Bay 7 seized" → Bay 7 is rented; it can only be lost for unpaid rent and credit. The fall's subtitles are Indicted, Bay 7 Lost, Sold Off.
5. Gate 3's home lovers include Yanet → Yanet (34, rom 0, Chela's family) is never a lover.
6. "Dalia" as a home lover → the data id `dalia` shows as Renata Serrano; "Dalia" on screen is Sgt Brito, never romanceable. Refer by id only.
7. "Valentina at Velvet Deck" → Vale; no Velvet Deck. velvet is Calle Ocho & the Grove.
8. Vale and Hap as faction figures → Vale only loosely tied to Vos; Hap holds the ledger against Boyd. Phase A's FAC0 kept; Phase C review.
9. Star Island, Ocean Drive, South Beach, East Jetty, Velvet Deck, a boutique hotel → not on the mia allow list; Brickell, The Speedboat Strip, The Lowlight; no place added.
10. River yard as Boyd's slip → the yard is Hap's; Boyd's stilt house is in sandbar.
11. Boyd plus a separate bookmaker → Boyd is the book; Teo carries the offers abroad.
12. Gate 4: $40,000 to finish off the podium in moto 1 → olb_tender: $40,000 to finish behind Camille in moto 2; tob_teo and boyd_sunday as written.
13. Rory walks out for good mid-season → he leaves only through Northwake or the split epilogue; telemetry lowers his trust toward that ending.
14. Gate 2 blackmail opens enemies-to-lovers → the leverage rule: no ♥ choice while you hold leverage.
15. Burn the Boats with a ride-or-die lover → alone, with a ticket left; never a couple on the run.
16. "World Finals" → "the finals".
17. Marine Patrol and a federal warrant → "the patrol" and "the task force".
18. Jali's live shows at the stage → her residency is at The Thirty-Ninth; she gives the penthouse list; Sunny runs the Lowlight's rope.
19. Café Sereno as a champagne lounge → a colada window.
20. "Bikini & lace after-parties" → not used (register and hard lines).
21. $5,000 grudge sprints → existing stakes; the midnight ride carries heat.
22. Win: grudge +20, spark +12; DNF: sponsor mood −12 → rivals.js and the stance table already move these; +8 (and +4/+2 for Camille) and +6 only where nothing else applies; no second sponsor cut.
23. Factions alongside the R6 side → `S.faction` and `S.side` stay separate; the endings read both.
24. The club named "the Lowlight" in data, "Floodgate" in the bible → existing drift; the district is named as the place is shown.
25. Gate 2 culprit pool including Ronny → bible 4.7: Ronny reports to Boyd's crew and you saved him from the case (`mia_flash_ronny`); he is evidence (ronny_confess), never the cutter.
26. VOS and Boyd as opposed factions → bible: VOS Capital is Boyd's laundromat. The lanes stay mutually exclusive in your commitments; the tie surfaces through existing content (raids, Vos's fall).
27. Quinn as a Miami witness → Quinn never comes to Miami; Mateo is the witness.
28. The fireboat station and Stiltsville placed in basin (draft) → both are at Haulover; they are in sandbar, and the fireboat station is never gated.
- Existing drift outside Phase B's files, reported only: "South Beach" in mia/lines/sunny.json (4 times) and in Sunny's role in mia/people.json; it is not on the mia allow list.

## Files read for this version

STORY_REHAUL_V2.md (4–8); the Phase A design; src/tour/conseq.js (factions, bans, go wrapper, collisions, slot hook, vocabulary), api.js (all), gossip.js (life, leaks, pick, say), love.js (leaks, confront, outcome, ultStart), folk.js (rvOf, whenOk, choiceOf, choices, FX flag/go, go, rowOk), people.js (rowRule, where, present), clock.js (fixedAt, playFixed, pass, sleepNow, nextFixed), race.js (weekendBook, stance, SEAM.pre, postFlow), money.js (throwVerdict, bandJudge, debt, ruin), law.js (side default, landing warrant, EV.pinch), fame.js (headline, FX.press), epi.js (verdict, epiSteps), tour.js (loadSave, boot, CITY.t), world.js (go wrapper, respray), talk.js (line 95), map.js; tools/pack-check.mjs (KEYS, WHEN, FX, CODEFLAGS, classify, PRESS_POOLS, budgets), tools/packs.mjs (rowCovers, deadRows, kit keys); tests/k7.mjs (epilogue pins), api.mjs (purity pins); the packs: tour.json legs, mia/city.json, mia/people.json and tr/people.json schedules, open.json, rory.json sabotage beats, olb_tender, tob_teo, boyd_sunday(_fee), boyd_houseboat, L7 beats; bible.md (Ronny 4.7, L0/L7 tables, places, VOS, tr_boyd_fell). `pack-check --stats` run: 0 errors, 49 warnings; mia 1246/1260, tr 798/810, epi 108/130.

**Not checked:** whether `nextFixed` goes through `fixedAt` (Step 1 wraps it if not); whether compile keeps `enc`, `ends`, `districts` (Step 1/2 checks); `sponsorBreach`'s signature (no longer used); whether "Biscayne" alone passes the word rules (fallback given). No code was changed and no test was run for this design.
