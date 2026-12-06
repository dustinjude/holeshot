# Phase B: three read-only maps at d4721e4

Written before the design, by readers who changed nothing. Line numbers are at d4721e4.

## Reader: calendar

## Phase B ground map: how the story runs now and where gates, factions, districts and endings plug in

### 1. Legs, days and slots
- **Calendar.** `tour.json` legs run L0, R1, L2, R2, L4, R3, R4, L7, R5, R6, R7, R8, R9, EPI. Each leg has a kind (home, race or epi) and a week template (`weeks`, tour.json:272).
  - A template entry is `"<wd><slot>": seam`. A seam starting with `!` is a story seam that a pack's fixed beat fills.
  - miami week (345): `1m !arrive`, `1a bay7`, `2m !hap`, `5a depart`.
  - homeround, R8 (327): adds `!vote 2a`, `!shutters 4a`, `!storm 4n`, `!feast 5e`, `!summons 5n`, `!resolve 7e`, `!depart 7n`.
  - havasu (308): `7e !enddock`.
- **Clock (clock.js).**
  - `dn` is days since the epoch (16). Four slots m/a/e/n (12). `now()=dn*4+sl` (19). `wdNow` (23), `rnd()` (29), `seamsOf` (31-37), `phase` (41-48).
  - `slotStart` (125-131) runs the slot hooks, then `fixedNow()`, then `playFixed`.
  - `slotEnd` (133-141): energy, slot advance, `night()` with the day hooks, then `HOOK.legCheck`.
  - `afterScene(used)` (152-156) spends the scene's slot plus whatever ADV holds.
- **Skip to.** `nextFixed` (168-179) uses `fixedBeat(...,stat=true)`, which ignores `when`. So a fixed beat whose `when` fails still names the Skip label, and the skip then lands on an empty slot. `skipTo` (181-192) stops for a promise due that day or for `HOOK.skipStop`.
- **Leg changes.** road.js `legCheck` (293-311), `gapRun` (255-268, runs `GAP_HOOKS` from :29), `arrive` (278-288). Per-leg hooks are in `LEG6` (money.js:59-60).
- **Slot hook order:** rivals 0.5, calls 1, race sync 4, k6leg 5, runs 5.1, brito 5.2, weekend 5.3, wake 5.4, sponsors 5.5, epi 5.6, racecall 5.7, conseq 5.9, slottexts 6, world 6.8.

### 2. Fixed beats: declared and fired
- **Declared** in `lines/<k>.json` beats as `fixed:true` plus `leg`/`wd`/`slot` (arrays allowed). Optional: `var`, `pri`, `when`, `vgate`, `hub`.
- **Indexed** by folk.js `index()` (20-34) into `FIXED["leg|wd|slot"]`.
- **Picked:** `fixedBeat` (469) → `beatPick`/`varPick` (453-458). The highest `pri` whose `when` holds plays. If the `vgate` fails, nothing plays. Once one member has played, the whole group is done.
- **`fixedAt`** (clock.js:95-105):
  - a filled `S.bt[slotKey]` means nothing plays;
  - otherwise a hub, or a beat (an engine seam in the same slot runs after it), or the seam alone.
- **`playFixed`** (111-124): a story seam with no beat and no handler shows a stand-in card, "(This story seam has no scene written yet.)" (122-123).
  - Engine fallbacks are possible as `SEAM["!x"]`. Precedent: `SEAM["!arrive"]` (road.js:330-338).
- **`playBeat`** (folk.js:481-500). Its `used()` marks `S.bt[key]`, `S.owed`, `S.bt[id]`, its parts and its var siblings, and applies the fx. Cues chain through `cueChain` (502-510).
- **The opening** (open.js): plays `ev:"open"` beats in file order and owns L0 day 1 (OPENX 19, `openEnd` 72-80).
- **pack-check rules:**
  - ONEFIXED (1304-1308): one fixed item per leg|wd|slot; a var group counts once.
  - VAR (1336-1346): every group ends in a catch-all with no `when`; all members share leg, wd and slot; a `vgate` is the same on every member that carries one.
  - Story-seam coverage is enforced for race legs only (1286-1291).
  - RESOLVE (1319-1334): the `!resolve` group covers every band.
- **Miami fixed beats today:**
  - L0: `hap_lesson1` 2m; var `mia_flash` 5n (`boyd_l0run` when `mia_boyd_freight`, else `ronny_case`).
  - L2: `chela_sunday2`, `yanet_invoices`, `hap_lesson2`, `chela_letter`.
  - L4: `nico_floor`, `chela_quote`, `hap_lesson3`, `vos_party` (hub 3e), `boyd_inlet` 4n (when `debt:true`).
  - L7: var `vos_review` 2a (six members), `marisa_offer`, `hap_dx`, `hap_search`, `marlo_sail`.
  - R8: about 12 var groups (`mia_vote`, `mia_storm`, `chela_*`, `boyd_summons`, `mia_res`) plus the `mia_lastnight` hub.

### 3. Flags and state
- `flagSet` writes `S.f[f]={d,r}` (folk.js:60); `flagOn` reads it (61).
- `FX.flag`/`FX.unflag` (219). **`unflag` deletes, so flags are not irreversible by contract.**
- WHEN `flag`, `noflag`, `since`, `sincer` (109-110, 124).
- Permanent records: `S.bt` (beats seen, slots filled).
- `S.side` via `FX.side` (288), which also sets `tr_side_<x>`.
- `S.faction` changes only from `""` (conseq.js `factionSet` 22-31) or through `betray` (34-43).

### 4. What already behaves like a branch
1. **First choice**, `open_offers` (mia/lines/open.json:421):
   - Vos: `spon:vos`, `mia_vos_signed`.
   - Lourdes: `spon:halyard`, `mia_halyard_signed`.
   - Boyd: `mia_boyd_freight`, `rory_knows_boyd`, `debt{boyd:"favour"}`, Rory trust −5.
2. **Dawn duel**, `open_dawn` (157): win or lose through `HOOK.ride`'s branches (race.js:795-803). Sets `mia_nico_dawn_won` or `mia_nico_owe200`. This is Gate 1 route A almost as is.
3. **Bets and throw bands:**
   - `doh_dhow` R1 (bet); `pat_suite` R2 (band 5–8, $15k); `olb_tender` R5 (behind Camille, **$40k**, which is Gate 4's sum); `tob_teo` R7.
   - `boyd_sunday`/`boyd_sunday_fee` R8 5n (Boyd's "make sure Camille loses": band vs Camille 2–12 in moto 2, `ok` clears the debt; choices deal, refuse or stall).
   - Verdict: `motoBook` (race.js:129-133) → `bandJudge`/`bandMoney` (money.js:174-186). Outcomes ok, obvious, outside, dx; dx sets `tr_boyd_cross`. Bets are settled in fame.js:90.
4. **Side pick at R6**, `gyr_phone` (gyr/bence.json:827, cued by `gyr_storm`): parts `brito_door1`, `kerr_door2`, `boyd_door3`, plus `gyr_door` (teo) and `gyr_want` (none). With no side by the end of R7 the engine sets `default` (law.js:53).
5. **The vote**, R8 2a `mia_vote`: chosen by state, the player picks nothing.
   - dirty (`mia_vos_signed` without `mia_vos_clean`/`mia_vos_cut`) → fail;
   - `ari`/`room` members → pass;
   - catch-all → fail.
6. **The raid:** at bar 4, in Miami, once a leg (law.js:36, `EV.raid` 216-221). The warrant at bar 5 (37) is served at the airport (61, `EV.pinch` 196-214). Being pinched never ends a season.
7. **Brito:** pit visits on Florida race mornings (law.js:234-240). Her sting is side brito plus the `hav_bag` run (hav/tamsin.json:499; `hav_r_bag` outcomes `made`/`lost`/`gone`/`pinched` as flags).
8. **Others:** Northwake team orders (race.js:360-396); `vos_review` and `mia_res` by band and by ahead/behind Nico.
9. **Per-person endings:** `epi` and `dock` blocks (`folkEpi` folk.js:727-733).

### 5. How the season ends
- **Chain:** R9 `hav_res` (cues `hav_shore`) → cues `enddock` → `endDock` (epi.js:30-52) → `legCheck` sends you to EPI (road.js:300-301) → `epilogue` (139-157): noche groups, cards, wake, verdict, next text, end.
- The end step sets `fin.done` and `S.over="season"` (153). With no next leg, `S.over` is also set at clock.js:204 and road.js:308.
- **An ending in code** is `verdict()` (67-81). It reads `hav_bag_pinched`, `tr_gone`, `S.side`, `tr_boyd_fell`, `tab.champ` and the Crown.
  - `FRAMES` holds 7 (58-66): Plate One, Bought and Paid, Witness, Pinched, Gone, Desert Crown, The Long Way.
  - The card shows four axes: Titles, Love, Money, Freedom.
- **In data:** tr/endings.json `dock`/`wait`/`alone`/`noche` (19)/`next` (6), compiled into epi.json (packs.mjs:218-226, 729). The noche and next var groups read the same flags.
- **Blueprint's four endings against these frames:**

| Blueprint ending | Existing frames |
|---|---|
| Crown of Biscayne | Plate One, The Long Way, Desert Crown |
| Phantom of the Cut | Bought and Paid, Owned, Freight |
| Indicted/Foreclosed | Pinched, plus money Ruined (`ruinJudge`, money.js:235) |
| Burn the Boats | Gone |

- **Canon conflict:** Burn the Boats leaves with a lover, but bible 2.7 says Gone is "never framed as a couple on the run".

### 6. How race results reach the story
- **`weekendBook`** (race.js:141-172) writes `S.res[leg]` with `done`, `p`, `band`, `rv`, `rres`, `ahead`, `behind`, `winner`. `motoBook` (110-135) adds `m1`, `mahead`, `contact`, `holeshot`, `crash`.
- `tabUp` (189-201) builds `S.tab`, including `last` and `lastBand`. Then: mood, a clip, `nwOrdersResolve`, `stance` (400-405).
- Rivals: `rvMoto`/`rvWeekend` (rivals.js:26-39) move grudge, respect and head-to-head.
- Hooks after the race: `weekend6` (fame.js:82-104: purse, bets, followers, sponsor mood, press); `rumRace` (gossip.js:282-287: one fact a leg, and settles "beat them" demands).
- **`postFlow`** (race.js:677-692): result, protest, podium, press, standings, race lines, med tent, then `ev:"post"` beats. `!resolve` plays at 7e.
- **WHEN readers:** folk.js:171-197.
- **Pitfall:** `res`, `rr`, `ahead`, `behind` and `m1` read `resNow()=S.res[S.leg]`, which is empty on Miami home legs. A race-result fork on L2/L4/L7 must read `tab()` (`last`, `lastBand`, `pos`, `wins`), `S.rv`, or a new key on the previous race leg.

### 7. What a gate needs from the engine
- **An irreversible record.** None exists beyond `S.bt` and `S.faction`.
  - `S.cq.gate` (gossip.js:20) is a single `null` that `worldState` reads (api.js:63). A map such as `S.cq.gates{id:{route,dn,leg}}` with `activeGate` derived from it fits the grow-only save.
- **Name collision:** `WHEN.gate` is already the person's gate check (conseq.js:577; pack-check WHEN `gate:'b'`, line 155). Gate conditions need a different key.
- **Which beats exist after a gate:**
  - A var group by `pri` and `when` (with a catch-all) at a fixed slot.
  - A single non-seam fixed beat with a `when` leaves its slot free when it fails.
  - Beats waiting at a place (`at`) and beats that come to you (`ev`) filter by `when`.
  - A story seam left empty shows the stand-in card unless there is a `SEAM["!x"]` fallback.
  - pack-check needs a new graph check: every faction path must reach an `!enddock` and an ending.
- **Old saves:**
  - `loadSave` shallow-merges onto `fresh()` (tour.js:94-97, 76-92); `CQ()` is made lazily.
  - Infer branch state there, or at the first `conseqTick`, from `open_offers` flags, `S.spon`, `S.debt`, `S.side` and `S.bt`.
  - `factionAuto` commits only on events. Its `FX.debt` wrapper checks `S.debt.boyd>0` (gossip.js:266-267), and the Boyd choice's `"favour"` only raises `S.debt.fav`. **So taking Boyd's freight never commits a lane even with `factionAuto` on.**
- **Taps:** every tap goes through `did1` (tour.js:253) and `pickNow` (257); hooks run untapped (clock.js:67).
- **Determinism:** `when.chance` and the stub rolls use `r()`, as does the daily mood roll (clock.js:74).

### 8. What Phase A left as placeholders
- **`worldState`:**
  - `activeGate` is always `null`.
  - `lockedDistricts` is true only when every place in a district is banned. Bans are per place, at most two per town, and never on bay7, home, pits or the venue (conseq.js:259-260, 271-275), so a multi-place district can almost never lock.
  - `endingReady` is `S.over` or an epi leg.
- **`districts()`:**
  - `districtOf` uses `place.district`, else the place id (conseq.js:573). Names come from `CITY0.districts` (api.js:97).
  - pack-check accepts `place.district` (93, 746) but has no `districts` key for city.json (89-90).
  - No place has a district today.
- **Plug points for district access gates:** `HOOK.closed` (295), the `placeActs` filter (297), the `go` wrapper (300-311) and `banYield` (288-292). State-driven encounters go in `COLL` (499-533) and `rollCollision` (534-544).
- **`factionAuto`** is off (gossip.js:14). tour.json has no `rules.conseq`. Tests pin it off: conseq.mjs:468, 499, 648-651.
- **Ready but unused:** FAC0 (19) lists `jali`, who exists (27, rom). No pack uses `faction`, `betray` or `district`. `WHEN.district` (580) and `FX.faction`/`FX.betray` (586-587) are ready.
- **Tests:** api.mjs and conseq.mjs run on tests/packs-fixture/good, not on the real packs.

### 9. Picture budget (from `pack-check --stats` now)

| Pack | Pictures | Budget | Left |
|---|---|---|---|
| mia | 1246 | 1260 | 14 |
| tr | 798 | 810 | 12 |
| epi | 108 | 130 | 22 |
| hav | 130 | 150 | 20 |

- **Panels that cost nothing:**
  - no `bg`, `bg:"black"`, or kind card, phone or ring (packs.mjs:29, 579, 143);
  - vc, kiss and morning panels reuse existing portraits (581-588);
  - panels the engine builds at run time (conseq `cqCard`, `COLL`) fall back to the place photograph and person kits (photo.js:94-113).
- Any other `bg` panel in a pack is at least one new picture, two for a two-casting person.

### Canon conflicts seen
- "Burn the Boats" as a couple on the run conflicts with bible 2.7.
- Live place names: `floodgate` is "the Lowlight" and `tower` is "The Thirty-Ninth" (city.json), while bible 4.2 says Floodgate.
- The blueprint's "Velvet Deck" is not a place; the café is `window` (Café Sereno).
- "Star Island" and "Ocean Drive" are not on the Miami allow list.

### What I read and did not read
- **Not read:** hub.js, love.js (grep only), people.js, ui.js, map.js, talk.js, cut.js, photo.js (grep only), most of world.js, road.js, law.js, money.js and sponsor.js; WRITING.md, tone-brief.md, romance-brief.md; the bible outside 2.1–2.9, 4.2, 4.20 and 6; most pack content; the tests (grep only).
- **Run:** only `node tools/pack-check.mjs --stats` (0 errors, 49 warnings). No test suites were run, and no files were changed.
- **Memory:** the only note (lean usage) did not bear on this read. Nothing new to save.
## Reader: packs

Read-only map, in the scratch area only. The full beat list (id, leg/wd/slot, FIXED, at, var, flags read/set) is at docs/tour/handoff/phaseB-beats-map.txt (374 lines).

**Picture budget (pack-check --stats at d4721e4)**
- mia 1246/1260 (14 left). tr 798/810 (12 left). epi 108/130 (22 left). hav 130/150 (20 left).
- Panels that cost no picture (tools/packs.mjs:29, 579-590): `card`, `phone`, `ring`, `black`.
- `insert` reuses one of the 70 pictures in tr/inserts.json (seal, caseseal, cash, bag, envelope, ledger, ticket, postcard, keys, rollup, plywood, cutline, chromecard, contract, radio, phonebuzz, baylights, champagne, billboard...).
- `vc`, `kiss` and `morning` reuse the person's own pictures.
- Every photo or pov panel costs one new picture, plus lazy copies for the second casting.
- A new place costs 2 (day and night).
- Consequence: Miami gate scenes have to be almost all card, phone and insert panels.

**Miami places (city.json; map x,y; open hours)**
- bay7: Bay 7, Hialeah; shop; stay/work; lodge home; 0-24; [60,70]
- casa: Chela's house, Westchester; eat; 6-22; [60,560]
- window: Café Sereno, Calle Ocho; eat; 6-20; [170,330]
- dock: the Cutline dock at Haulover; water/beach/work; 8-19; has the `sandbar` event picture; [360,50]
- basin: the Basin (Virginia Key); pits/water; venue; 6-20; [350,590]
- showroom: Altamar Marine; work; 9-19; [330,110]
- tower: The Thirty-Ninth (VOS Capital office and rooftop bar); bar; 10-26; [270,380]
- marina: the marina in Coconut Grove (the *Lantern*, Halyard's counter); water/work; 7-23; [200,520]
- stilt: Boyd's stilt house; no roles; [390,690]
- riveryard: the river yard; work/eat; 0-24; [260,290]
- floodgate: named "the Lowlight" in the data; club; party/bar; 22-29; [220,250]
- Trip sets: stilts (Stiltsville), rockpit, fireboat, stpier.
- Event pictures: casa storm/noche/flood, basin race/storm, marina boatshow, tower raid, dock sandbar.

**People**
- Romanceable (all 25 or older): ari 32, marlo 31, yoyi 31, reese 31, vale 29, sunny 28, jali 27, dalia (shown as "Renata Serrano") 33, camille 29, nico 27, rory 34, quinn 36, lux 31, nour 32, sienna 28, mateo 33.
- Not romanceable: chela 81, yanet 34, hap 76, ronny 22, nadege 50, vos 38, boyd 67, brito 45, lourdes 52, rafael 61, lionel 64, kerr 41, mallory 52, kiko 26, marisa 47, teo 44.
- Sienna, Mateo, Kiko, Sunny, Jali and Renata have no bible entry.
- Phase A's faction table `FAC0` (conseq.js:19): vos {vos; vale, nadege}, boyd {boyd; hap, teo}, indie {rory; jali, yanet, chela}.

**The seven districts mapped to existing places**
- basin (home): bay7, basin, rockpit (dawn drills). Bay 7 and the Basin sit at opposite corners of the map. casa fits no district: put it here as "home" or leave it as its own.
  - Who is there: Rory, Ronny Tue/Thu, Yanet Fri, Kiko, Mateo, Jali at L2/L7 nights; at the Basin, Nadège evenings, Ari Mon/Wed, Renata, Jali, Vale's shoots, Brito at R8.
- velvet: window. **There is no "Velvet Deck" place.** marina (sunset, the yacht, Vos's party) is the only existing waterfront social spot that could host it. talk.js:539 already offers a "Velvet Tide" chip for a place no pack has.
  - Who is there: at the window Chela, Rory, Reese, Brito Wed, Sunny, Jali, Renata, Kiko, Mateo, Yoyi Sun; at the marina Marlo, Lourdes, Boyd Tue, Vos L4, Mateo nights.
- stage: floodgate. **There is no "East Jetty Beach Club" place**; the dock's `sandbar` picture is the beach party. Floodgate is on the river, just upstream of the yard.
  - Who is there: Sunny Tue/Fri/Sat, Kiko, Sienna, Lux and Yoyi at R8 wd6.
- sandbar: dock (sandbar on weekend afternoons), stilts, and stilt (or stilt goes in river as Boyd's turf).
  - Who is there: Ronny, Brito afternoons, Hap wd2 at L0/L2/L4, Ari Tue/Thu, Reese weekends, Sienna, Nico on Sundays, Sunny on Sundays.
- penthouse: tower, and arguably showroom.
  - Who is there: Vos, Sunny Mon/Wed/Thu, Jali (her residency is here), Nico Fri/Sat, Marlo Fri/Sat, Nadège Tue/Thu mornings, Lux at R8, Nour at L4.
- river: riveryard, plus floodgate by geography, plus stilt by faction.
  - Who is there: Hap, Yoyi 13-04. Boyd's crew acts here at Night (illegal parts, respray, mia_run_crew).
- ocean: **no place.** The only pictures that already exist are the tr travel sets teamhotel, hallway and niceplace (Camille is at teamhotel 18-24 at R8; Nour shelters there at R8 wd4). Sets are not in `L`, so a district made of sets needs engine support, or a new place at 2 pictures.
- Unplaced: fireboat (Reese), showroom (if not penthouse), stpier (the fallback venue; leave as its own).

**Engine seams to change**
- `districtOf` reads `L[id].district`, and pack-check already accepts `district` on a place.
- api.js reads `CITY0.districts[d].n`, but `districts` is **not** in pack-check's list of city keys (pack-check.mjs:89). It must be added.

**Gate 1 grows from the opening (open.json events)**
- `open_dawn`: L0 wd1 Morning, drawn at the basin, on the lagoon course, one lap against Nico for **$200**. Sets `mia_nico_dawn_won` / `mia_nico_owe200`.
- `open_bay7`: Rory's sheet, "Fifty-eight grand. We have six." The Bay 7 caption says "Rent's due".
- `open_offers` (the first choice), three options:
  - Vos: `spon vos`, `mia_vos_signed`, $15k, clause 14. Then `vos_wrap` at L0 wd3 forces the chrome wrap.
  - Lourdes: `spon halyard`, `mia_halyard_signed`. This is the natural indie lane, and the blueprint drops it.
  - Boyd: `mia_boyd_freight`, `rory_knows_boyd`, `debt {boyd:"favour"}`, Rory trust -5.
- The Boyd path continues at L0 wd5 Night, FIXED, var `mia_flash`: `boyd_l0run` (run `mia_r_flash`, $2,000 dirty, river yard to a boat off the causeway), or `ronny_case` if freight was not taken.
- `factionAuto` (gossip.js:264/267) commits vos when VOS is signed and boyd on the first Boyd debt. Not checked: whether a "favour" debt makes `S.debt.boyd` greater than 0.

**Gate 2 grows from the sabotage beats (rory.json, all `ev:"pre"`, one choice: "Hold the lamp")**
- `rory_sabotage`: R8/R9, needs `mia_boyd_refused` (set by `marlo_radio`), trust 60, and not `rory_left`.
- `rory_sabotage_side`: R9, side is brito, kerr, teo or none.
- `rory_sabotage_dx`: R4, after `pat_throw_r2_dx`.
- `rory_sabotage_nico`: R4, after `nico_exposed`. Its clue is crimson paint on the bench.
- Ronny: `ronny_confess` → `mia_ronny_false` (lowers the sabotage chance); `ronny_sold` at R8 wd7 if neglected. Bible 1178 says neglect brings sabotage at R8.
- Refusing at Pattaya brings a Bay 7 break-in (bible 1880).
- Nothing in the data offers expose, blackmail or retaliate. Of the towns, R1, R2 and R7 are crime:false; R3, R5 and R6 are not set up for sabotage. Only R4 and R8/R9 can host it.

**Gate 3 grows from love.js**
- Secrets: `FX.secret`.
- Leaks: `leakChance` / `leakRolls` roll dice. `r()` is `Math.random` (tour.js:30), so Phase B must not add to it.
- Confrontation: `EV.leak` → `confront` (Confess / Lie / Blame / Walk) → `outcome`, which can set st 4 or 8.
- Jealousy: `jlx` thresholds [30,50,65,85], and 85 brings an ultimatum or the end (`ultStart`).
- Vale's couple deal: `valeLeak` / `breach` (`mia_vale_breach`).
- Rival nights already written: `camille_412` (R5 wd6 Night, @hallway, secret ["*",35,"love"]) and `lux_olbia`. Nour's `nour_pier` and `nour_crew` also make love secrets. There is no Nico night and no Sienna secret.
- There is no "open" trait per person. Romance brief line 104 has Together "by agreement (`open`)", and the engine has only `p.excl`.

**Gate 4 grows from the existing bets and throws**
- `doh_dhow`: R1, Teo, a $10k bet on a podium.
- `pat_suite`: R2 wd4, band 5-8 in moto 2, $15k; `_no` and `_dx` variants.
- `olb_tender` / `aurelio_stern`: R5, **$40k**, moto 2, finish behind Camille; `_dx` variant.
- `tob_teo`: R7, band 6-9 for $15k, or a $5k bet.
- `boyd_sunday` / `_fee`: R8 wd5 Night, FIXED, var `boyd_summons`; band 2-12 in moto 2 against Camille; clears the debt or pays $20k; also `mia_sunday_no` and `mia_sunday_stall`.
- `rory_throw` / `_told` (post-race): sets `rory_read_throw`; bible 649 puts it at trust -15 (-5 if you told him).
- Every band in the data is in moto 2. Bible 472: no bet pays over $40,000, and a throw never feeds Auto pace.

**Gate 5 grows from epi.js `verdict()` (lines 67-81)**
- Frames: Plate One, Bought and Paid, Witness, Pinched, Gone, Desert Crown, The Long Way.
- Freedom: Free and clean, Witness, Freight, Owned, Gone (`tr_gone`, law.js:162), Pinched.
- Money: Ruined, Rich, Getting by.
- endings.json has dock, wait, alone ×3, noche ×19, next ×6. `boyd_houseboat` → `mia_boyd_book` makes you Boyd's successor.
- Suggested mapping onto the blueprint's four endings:
  - Crown ← Plate One, Witness (Brito), Desert Crown, The Long Way, when money is not Ruined.
  - Phantom ← Owned, Bought and Paid, Freight, `mia_boyd_book`.
  - Indicted ← Pinched, plus Ruined.
  - Burn the Boats ← Gone.
  - Witness (task force) fits none cleanly.

**Blueprint vs bible (or the owner's rules)**
1. Boyd's line "Your father ... died owing the bank" breaks the no-parents rule (bible 1058: Chela raised you "when there was nobody else").
2. Yanet in Gate 3: rom 0; drop her (owner's rule).
3. "Dalia" as a lover: the id `dalia` displays as Renata Serrano. On screen, "Dalia" is Sgt. Dalia Brito, who is never romanceable (1.4 leverage rule, bible 1460).
4. "Valentina": no such person; it is Vale (4.16).
5. Vale in the vos lane, "bailed out by Vale/VOS": Vale is Lumen's face, her tie to Vos is 1, and "she refused to post his token" (1536). FAC0 already lists her in vos.
6. Hap as a key person in Boyd's lane (FAC0): Hap holds Boyd's ledger as insurance, his tie to Brito is 2, and Boyd's men search his boat (302, 324).
7. "Star Island", "Ocean Drive": not on the allow list (959, 111). They are dictionary words, so **the checker will not catch them**. "South Beach" is not allowed either, yet sunny.json already uses it four times.
8. "Boyd's slip" at the river yard: Boyd lives at the stilt house on the flats (980, 1449).
9. "Bookmaker + Boyd": Boyd is the book (1448). Abroad, only Teo carries offers (C21).
10. Gate 1 numbers: the duel is $200, not $5,000 (370). The L0 run pays $2,000 and goes river yard to causeway, not $12,000 at Haulover (1023). The $3-12k inlet run is at L4 (1024).
11. "VOS repossess your hull", "Bay 7 seized", Boyd's crew blocking Bay 7: Boyd holds "no lease, no property, no paper on Bay 7" (1448). VOS's lever is the $15k clawback as a debt (1431). The only raid is on Vos's tower, and a raid at case 40 finds something only with `tr_case_tip` (468).
12. Gate 2 blackmail leading to romance with Camille or Nico's insider breaks the leverage rule (176).
13. Gate 4 "Rory walks out permanently": Rory "never moves on" (437) and leaves only through Northwake (`rory_left`).
14. Burn the Boats "with your ride-or-die love interest": Gone is "never framed as a couple on the run" (458); fence 1.6 (190); tone-brief 288/306.
15. "World Finals" is a banned name (3157); say "the finals".
16. Factions "early in Act I" vs the bible's side pick at R6 (448-459). `S.faction` and `S.side` stay separate.
17. "Marine Patrol" and "federal warrant": say "the county marine unit" and "the task force" (960).
18. Jali's shows placed in stage: her residency is the rooftop at The Thirty-Ninth (penthouse).
19. Café Sereno as a "waterfront champagne lounge": it is a colada window on Calle Ocho (974).
20. Sandbar "bikini & lace": lingerie and sexualised framing are out (176).
21. Night riding is illegal (961), so any midnight sandbar sprint is a crime run with heat.
22. Existing drift, not from the blueprint: the bible names the club "Floodgate" (982, C26), but city.json says "the Lowlight".

**What I did not read**
- The greet, chats, texts, dates, react and race blocks.
- The town packs apart from their bet and throw beats, and Teo's side door (presumably in gyr).
- WRITING.md, tone-brief.md and romance-brief.md in full (grepped only).
- race.js, law.js and the pack-check graph code.
- Phase A's design.md (grepped only), and the tests.

Nothing new for memory.
## Reader: tools

Phase B prep: tools, tests and picture costs for Plate One (read-only, at d4721e4)

**1. Picture budget (tools/packs.mjs `plan` and `countPlan`; the BUDGET check is in tools/pack-check.mjs near the end of the file)**
- What is counted: every non-lazy catalog key, grouped by its home pack. Lazy pictures (the casting not designed for a two-casting person) do not count.
- Home pack rules:
  - Story panels count to the pack of the item that holds them. A Miami person's beat played abroad still counts to mia.
  - Items of type end, endp, dock and epi (tr/endings.json, dock blocks, epilogue cards) count to **epi**.
- `node tools/pack-check.mjs --stats` today (0 errors, 49 warnings, all LENWARN or FLAGUNUSED):

| pack | used / budget | room |
|---|---|---|
| **mia** | 1246 / 1260 | **14** |
| **tr** | 798 / 810 | **12** |
| **epi** | 108 / 130 | **22** |
| hav | 130 / 150 | 20 |
| doh | 213 / 245 | 32 |
| pat | 228 / 245 | 17 |
| cay | 214 / 235 | 21 |
| dab | 233 / 250 | 17 |
| olb | 215 / 245 | 30 |
| gyr | 223 / 240 | 17 |
| tob | 221 / 240 | 19 |

  Total: 3829 pictures, about $299 with 15%; 1695 lazy on top. mia is the binding limit.
- What costs a picture:
  - Each photo or pov panel whose `bg` (or the beat's `at`) resolves to a place or set: 1 picture, plus a lazy copy per other casting combination. Every panel is its own key, even when it is an edit of the scene's first shot (`of`).
  - A new place: 2 pictures (day and night), or 1 if `dim:1`. Each `city.ev` entry: 1 more.
  - A schedule row at a new place, or at a known place in a new light: 2 pictures per person (flat and up kit).
  - The venue: 5 race-moment pictures.
- What costs nothing:
  - Panel kinds black, phone, ring and card.
  - `insert` panels: 70 existing in tr/inserts.json, for example door, burner, bag, contract, chromecard, ledger, envelope, cash, champagne, keys, phonebuzz, baylights, billboard, caseseal, bailslip.
  - `vc`, `kiss` and `morning` panels of rom:1 people, which reuse their portraits.
  - Texts, city.json acts, runs, seam.press and seam.luck, radio, `fx.press`, `fx.rumor`.
  - A place's `district` field: it is not in the picture spec, so it adds no picture and changes no tag.
- What re-bills existing pictures. A panel's key hashes the scene id, the part (`scene`, `ch0`, `ch1win` and so on), the panel index, the place, the light, who is in it and the shot. These all make new keys:
  - reordering or inserting choices or panels;
  - changing a beat's `at` or `slot` (the slot sets the light);
  - inserting a new first panel at a place, which becomes the establishing shot and changes `of` for every later panel there;
  - editing a place's `p`, a person's `look` or `wear`, or the world line, which cascades to everything made from it.
  
  Captions, `say`, `when`, `vgate` and `v` text variants are free.
- How to measure new pictures:
  1. `cp -r netlify/lib/catalog <scratch>/libcopy/`
  2. `node tools/packs.mjs --lib <scratch>/libcopy`, which prints "N new tags".
  
  Baseline is **0 new tags**; I ran it into (a scratch file, not kept) Never pass `--lib netlify/lib` directly, because the build writes the committed catalog there.

**2. The vocabulary in pack-check.mjs**
- Shapes (`KEYS`):
  - `place` already allows `district`, checked only against `^[a-z][a-z0-9]{1,9}$`.
  - **`city` does not allow `districts`.** api.js reads `CITY0.districts[d].n` for names, so a city.json `districts` block is a SHAPE error until it is added to `KEYS.city`, with its own checks.
  - Person fields agenda, gate, turnOn, dealbreaker, rivalOf, allyOf, venue and acts are already accepted.
- Phase A conditions (WHEN):
  - `faction` (vos, boyd, indie or none)
  - `locked`, `banned`, `heard`, `gate`
  - `ban`: a place
  - `rumor`, `ultopen`
  - `district`: checked by shape only, not against districts that are declared
  - `clock`: drift, collect or poach
- Phase A effects (FX):
  - `faction` and `betray`: vos, boyd or indie
  - `lock`: 1 to 5 days, or ban, with an amend of pay, race or ditch
  - `unlock`, `ban`, `unban`
  - `ov`: [place, 0 to 8 slots]
  - `offend`
  - `ult` as a demand object: tpl pay, drop or beat; slots 1 to 16; stake lock, ban, heat, rumor or break
  - `rumor`, `hush`, `spread`
- `needsClash` (used by maxVisible and PART) knows nothing about `faction` or `district`. Add both to its list of mutually exclusive keys, or choices gated by faction will be counted as showing together.

**3. Is there a graph check? No.** What exists is close to one:
- FLAGREAD: a flag's setters must come no later in the calendar than its readers. This is time order, not reachability.
- SEAM (story seams on race legs only; story seams on home legs are not checked), ONEFIXED, RESOLVE (every result band covered), VAR (each var group ends in a catch-all; one shared vgate), ENDDOCK, REMEMBER, PART.

What a new check inside `check()` can use (all locals):
- `list` (from `items(M)`), `byId`, `varGroups`, `parts`, `fixedAt` (keyed leg|wd|slot), and `chained` (cue chains from fixed beats);
- `flagSets` and `flagReads`, each with ctx.it;
- `cueRefs`, `sideSets` and `sideReads`, `cardSets`, `keepSets`;
- `fxOf(it)` returns each choice's fx with its `ch`, so choices of one beat can be treated as exclusive. Members of one var group are exclusive too;
- `M.legs`, `M.seams(g)`, `itemLegs`, `itemTime`, `P.tr.endings` (noche, alone, wait, next, each with a when).

A workable design:
1. For each lane in {vos, boyd, indie, none}, drop items whose when, need or vgate has a faction clash.
2. Assert that every story seam (home and race) and every var group still has a live member.
3. Assert that each lane can set its lane (some fx.faction or fx.betray), and that each lane reaches at least one ending.

Constraints on the new check:
- The fixture `tests/packs-fixture/good` must stay at 0 errors **and 0 warnings**, so the check must do nothing when no districts or factions are declared.
- Add each new code to `ALL` in tests/packs-fixture/run.mjs, with a failing case in tests/packs-fixture/bad.mjs. The suite count of 330 will rise.

**4. How the tests drive play**
- kernel.mjs, packs.mjs and tour.mjs (fixture; tour.mjs serves the fixture to Chrome):
  - The page is assembled by expanding `//@name` lines and setting `/*@packv*/`, then run in JSDOM.
  - `w.Math.random = () => 0.42` (street encounters roll under 0.3, so none fire).
  - The UI driver: `U.choose(re)` (pages through to the last panel, then clicks), `U.tap(/Skip to/)`, `U.tap(/^Rest$/)`, in a guarded loop.
  - A race result is faked: `t.S.res.R1 = {done:1, band:'pod', p:3, ahead:['vela'], behind:[]}`.
- conseq.mjs (fixture, through the api):
  - `api.scene()`, `api.next()`, `api.pickChoice(i)`;
  - `A.tap(fn)` is `t.did1(fn)`; `t.rest()`, `t.skipTo()`, `t.nextFixed()`, `t.conseqTick()`;
  - the old-save case: delete keys from the saved `tour1`, then `start([], {tour1, 'tour.adult':'1'})`.
- k5 and k6: fixture with the real `tour.json` rules laid over it (`Object.assign(t.T().rules, real.rules)`), so new `rules.conseq` values reach them.
  - k5 has a stand-in bridge (moto, done, exit), `at(leg, wd, slot)`, `seam(v, wd, slot)` and `k5.apply` or `weekendBook`.
- k7, k8 and world.mjs: **real packs**, from `compile({dir:'src/tour/packs', out, lib})`, which takes about 1 s.
  - The opening: `while(!t.S.made){ if(k7.createUp()) #mk-go.click(); else U.choose(); }` then `U.drain`.
- Rides: with no `HS.open`, `HOOK.ride` rolls `win: Math.random() < .5`. 0.42 always wins; set `w.Math.random = () => .9` just before a duel choice to lose.

**5. Recipe for the two-run Miami Act I test (new file, real packs)**
1. Copy k7's `page()` and `start()`.
2. For each run, write a script `pick(title, labels) → regexp`. "Who you owe first" offers Vos, Lourdes or Boyd. "Glass" is the Nico duel; flip Math.random for its result.
3. Loop: if `api.scene()`, pick; else `t.did1(() => t.skipTo())` (or `t.rest()`, or `api.go` plus `api.doAct`). Stop when `S.leg === 'R1'`.
   - L0 departs at **wd6 m** (the leg's own `depart`), and the doh pack must be fetchable.
4. At each slot start, snapshot:
   - `Object.keys(S.bt)` (scenes seen);
   - `api.districts().filter(d => !d.locked)` and `api.worldState().lockedDistricts`;
   - `t.present('bay7')`;
   - Feed: `S.press.map(p => p.x)`. The phone Feed shows only clips and `S.press`. `api.rumors()` is not shown in the Feed, so a Feed difference must come from `fx.press` (a literal line, free) or from blind items.
   - also `S.faction`, `S.f`, `S.news`.
5. Assert each category differs between the runs, and that no page errors occurred.

**6. Existing pins a gate could break**
- k7, the opening:
  - scene order Lights off > card > Last October > Glass > Bay 7 > Who you owe first > Sunday at Chela's > Lights off (with a `>=7` fallback);
  - Bay 7 at sl 1; "Who you owe first" has **exactly 3 labels**, one matching /Lourdes/, which leads to `mia_halyard_signed`;
  - Chela's at sl 2 with /Hand the phone/, which sets `mia_marlo_sunday`; Lights off at sl 3 with /Turn the phone/;
  - then made 1, dn 1, sl 0, wd 2; `#L0|1|m` and `#L0|1|a` are booked; at least 20 panels; no stand-in card.
- k7, endings:
  - `force()` throws on any when key outside flag, noflag, side, romn, romnx, tk, t, tx, spon, champ, claim. **An ending that reads `faction` breaks k7** until `force()` and `reset()` handle it; `reset()` does not clear `S.faction`.
  - Counts: at least 15 dock people, at least 15 noche entries with catch-alls, at least 2 alone beats (the last with no when), at least 3 next texts, at least 100 cards.
  - `verdict()` frame names are pinned: Plate One, Bought and Paid, Witness, Pinched, Gone, Desert Crown, The Long Way, Ruined, Freight.
  - The epilogue order, and `fin.next === 'tr_next_unknown'` for its setup.
- api.mjs:
  - exact key order of `worldState()`: faction, heatBars, wantedDesc, activeGate, lockedDistricts, endingReady;
  - exact key order of `districts()`: id, name, locked, lockReason, heatRisk, present, places. **Adding a field (gate, clientele) fails it.**
  - On the fixture, one district per place, all open.
- conseq.mjs: on an old fixture save, `districts().length === 4` and `lockedDistricts` is `[]`.
- world.mjs (real packs, fresh L0):
  - at least 2 people at bay7 in the afternoon;
  - a grudge opponent at bay7 in the evening;
  - at least one empty place;
  - 9 town decks.
- tour.mjs:
  - tabs "Here,Map,Tour,People,You";
  - phone apps messages, calls, feed, radio and bank, with no burner and no lionel at the start;
  - every map label inside the map, at most two lines; buttons at least 44×44;
  - the first top bar shows only clock, cash and phone.
- packs.mjs and kernel.mjs: fixture calendar only.

**What I did not read**
- tests/love.mjs, k5, k6, k8, api.mjs and talk.mjs: headers and grepped pins only.
- tests/tour.mjs: lines 90 to 418 skimmed through its checks only.
- pack-check.mjs lines 1447 to 2050 (scope, romance, crime and words, including LANG and DENY on place names); `plan`'s two-casting chain details beyond the key rules.
- docs/tour/bible.md, WRITING.md and the Phase A design.md; most of src/tour/*.js.

I ran no test suites. I ran only `pack-check --stats` and the scratch compile.

**Memory**: none was used, and I found no new fact worth saving.