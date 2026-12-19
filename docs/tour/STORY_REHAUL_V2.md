# HOLESHOT: Story, Consequence & World Rehaul Specification (v2)

> **Owner Directive (Dustin Charrier · Dec 5, 2026):**
> Rebuild the story so the world feels **bigger**, every interaction is **consequential and responsive**, characters **stop being overly receptive**, the plot **genuinely forks and changes** based on what you do (never fixed on a single rail), and the tone is **more exciting, provocative, sensual, and mature** — South Beach heat + Fast & Furious adrenaline + prestige R-rated crime drama.

This document is the authoritative blueprint for **Claude Code** to execute the story-engine, AI-dialogue, and narrative-pack rehaul on branch `fix-hub3-and-glitches`, while staying 100% conflict-free with the 3D Waterfront & Racing build under `app/` (`/n/`).

---

## 1. Root-Cause Diagnosis: Why the Current Story Feels Static & Too Receptive

Auditing `src/tour/`, `src/tour/packs/mia/`, `src/tour/packs/tr/`, and `netlify/functions/tour-talk.mts` shows four exact structural causes behind the flatness:

1. **Single Fixed Calendar Rail (`tour.json` + `fixed: 1` beats):**
   - `L0 -> R1 -> L2 -> R2 ... -> Havasu` fires the same fixed beats on the same days regardless of what you chose.
   - Choices set flags (`mia_boyd_freight`, etc.), yet downstream scenes mostly swap one line of dialogue and funnel right back into the identical plot beat. There are **no irreversible forks** where backing one faction permanently burns another or reshapes the season.
2. **Over-Compliant ("Too Receptive") Characters & AI Sandbox:**
   - Written romance and chats behave like a forgiving meter: even after friction, tapping again next slot inches bond/spark upward without permanent lockouts, public blowups, or characters walking away on their own terms.
   - `netlify/functions/tour-talk.mts` currently instructs Gemini that *"Romance and flirting are welcome"* and forbids real plot consequences (*"Never invent major plot outcomes"*). Its `ACTIONS` list only contains *positive/cooperative* deals (`grudge_race`, `date`, `free_repair`, etc.) — **zero negative or boundary-enforcing actions** (`walk_out`, `revoke_access`, `spread_rumor`, `issue_ultimatum`, `tip_heat`, `breakup`).
3. **A World That Never Shifts Around You:**
   - Miami feels confined to a handful of static locations with fixed schedules.
   - Characters do not pass gossip across social circles, do not show up unannounced when jealous/furious, do not defect to Nico's camp when you lose, and do not advance their own lives if you neglect them.
4. **Overly Cool / Restrained Prose Register:**
   - The current dialogue leans dry and understated (*"The water's flat. Folks talk easier when it is."*). It needs **high-voltage South Beach magnetism**: bold flirting, dangerous dares, velvet-rope glamour, sharp jealousy, cutting rival trash-talk, and real adult tension.

---

## 2. Tone, Maturity & Hard Content Lines

- **Target Register:** R-rated cable crime & romance drama (ESRB-M) — *Miami Vice* neon & danger + *Fast & Furious* street-racer bravado + *Succession / Euphoria* sharp interpersonal friction.
- **What "More Exciting, Provocative & Mature" Means in Writing:**
  - **Sensual heat & push-and-pull:** Late-night megayacht rails, salt-wet skin after an offshore run, lace & beach glamour, champagne dares in a dark VIP booth, hotel keycards slid across a bar, rivals who want to humiliate you on the water and pull you into a corner off it.
  - **Sharp edge & adult stakes:** Real profanity where earned, dirty cash, sabotage, blackmail, infidelity fallout, public humiliation on the Feed, cops circling Bay 7, broken loyalty that leaves scars.
  - **Earned tension:** Desire is hotter when someone challenges your nerve, tests your status, makes you risk something real, or threatens to walk out.
- **Hard Guardrails (Non-Negotiable):**
  - **No explicit sexual depictions or pornography** in text or images. Lean hard into seduction, kisses, body heat, tension, power dynamics, and implication; fade cleanly at the closed bedroom/yacht-cabin door, then play a charged **morning-after scene with real choices** (sneak out, stay and miss morning practice, get caught by a ringing phone or rival at the door).
  - **Age rule strictly preserved:** Every romanceable character is **25+**.
  - **Real-world fence strictly preserved:** Real towns; 100% invented people, clubs, sponsors, and celebrities; real roster riders (`REAL_RIDERS`) race on water only and never speak or appear in drama.
  - **988 crisis safety guard** in `tour-talk.mts` remains untouched.

### Voice Shift — Before vs. After Examples

| Moment | Old Register (Too Dry / Receptive) | New v2 Register (Provocative / Reactive / Consequential) |
|---|---|---|
| **Valentina at Velvet Deck (low status)** | *"Hi. Don't ask for a photo and we'll get along."* | *"Cute ski, rookie. Beat Nico by two boat-lengths on Sunday and maybe I'll remember your name past midnight. Until then, you're blocking my light."* |
| **Camille after you edge her out at the buoy** | *"That was a close race. You rode well."* | *"You squeezed me inside buoy four with half a meter to spare. Either you've got a death wish or you wanted my hands around your throat — buy me a drink at The Thirty-Ninth and find out which."* |
| **Nico when you try to bluff after losing** | *"Better luck next round."* | *"Don't walk up to my VIP table smelling like third place. You owe Bay 7 rent and your mechanic's already texting my crew chief. Get off my pier."* -> **`walk_out` + `spread_rumor`** |
| **Boyd offering an offshore drop** | *"The tide's making. Good hour for a talk."* | *"Your father kept his hands clean and died owing the bank for concrete. Take my dry-bag past Haulover at 2 AM — twelve grand cash before sunrise, or watch VOS repossess your hull by Tuesday."* |

---

## 3. Pillar 1 — Kill "Receptive" NPCs: Friction, Boundaries & Real Pushback

### 3.1 Per-Character Guard, Agenda & Dealbreakers (`cast` / `people.json`)
Every major Miami & touring character gets four new structured traits used by BOTH written scenes and live AI (`tour-talk.mts`):

```json
{
  "agenda": "What they actively want right now (with or without you)",
  "gate": { "stat": "wins|clout|cash|heat|bond", "min": 1, "refusal": "Why they brush you off until earned" },
  "turnOn": ["danger", "bold", "status"],
  "dealbreaker": ["begging", "snitching", "lying", "losing_face"],
  "rivalOf": ["nico"],
  "allyOf": ["rory"]
}
```

- **No Free Charm Loops:** Flirting or asking favors when below a character's `gate`, using a `dealbreaker` tone, or pushing while their mood is `cold` triggers a **real shut-down** — never a polite "+1 bond anyway".
- **Lockouts & Cooldowns (`S.pp[k].lockUntil`, `S.pp[k].banned`):**
  - Crossing a boundary sets `lockUntil = S.dn + 2` (or permanent `banned: 1` for severe betrayals like snitching or throwing a moto Rory tuned for you).
  - Locked-out characters refuse texts, turn away on the dock with 1 sharp cold line, and cannot be farmed until you either wait out the heat or complete a concrete **amends action** (win a grudge race, pay a debt, make a public apology, or ditch their enemy).
- **Zero-Sum Loyalty Triangles:**
  - Siding with **Boyd** drops trust with **Chela / Yanet / VOS** automatically.
  - Signing **VOS Capital** infuriates **Rory** (if you take their corporate tuner) and raises **Nico's** grudge.
  - Publicly defending or kissing **Camille** spikes **Vale's** jealousy and **Nico's** sabotage risk.

### 3.2 Anti-Compliance Overhaul of `netlify/functions/tour-talk.mts` & `src/tour/talk.js`
Replace the polite sandbox prompt and expand the JSON action schema so live player-typed dialogue has **teeth**:

1. **System Prompt Rules (Anti-Compliance Mandate):**
   - Explicitly instruct the model: **Do NOT be agreeable, polite, or eager to please.** Speak from `${p.n}`'s own ego, agenda, and current leverage.
   - If the player uses generic flattery, begs, lies against `<memories>`, talks trash after a bad finish, or pushes romance below threshold, **push back, mock, test them, or shut them down hard in character**.
   - Require the character to react specifically to active **World Facts / Rumors**, **Faction Allegiance**, **Active Ultimatums**, and **Recent Race Results** passed in `<scene>`.
2. **Expanded Consequence Actions (`ACTIONS` in `tour-talk.mts` + execution in `src/tour/talk.js`):**
   Keep existing positive actions (`grudge_race`, `side_bet`, `midnight_run`, `free_repair`, `tune_boost`, `sponsor_deal`, `walk_with_me`, `stunt_challenge`, `date`) and add **7 high-consequence actions**:
   - `walk_out` — Ends the conversation immediately, sets `mood: "cold"` and `lockUntil = S.dn + 2`, drops `bond -4 / trust -4`.
   - `revoke_access` — Bans the player from that character's venue (`velvet`, `penthouse`, `river`, `bay7`) until mended.
   - `spread_rumor` — Emits a live fact onto the **Gossip Bus** (`S.rumors`) and posts a spicy Blind Item to the Feed (`S.feed`), immediately alerting rivals/partners!
   - `issue_ultimatum` — Creates a real timed deadline (`S.ultimatums`, 48h / 6 slots): *"Dump Vale before Saturday", "Pay Boyd $8k by Friday night", "Beat Nico at Haulover tomorrow dawn."* Failing it triggers automatic fallout!
   - `tip_heat` — Raises Marine Patrol `heat +15..25` (or drops a witness description of your hull).
   - `secret_invite` — Unlocks a gated late-night scene (`sandbar` yacht, `ocean` hotel suite, `penthouse` balcony) ONLY when tension, nerve, and timing align.
   - `defect_or_betray` — Triggers a crew/ally defection warning or immediate breakup (`st = 4`, permanent scar).
3. **Wider Emotional Swings:**
   - Expand clamped per-turn deltas from `[-2..+3]` to **`bond: -6..+4`, `trust: -8..+4`, `spark: -5..+5`** (while preserving daily anti-farm cap on *positive* gains so flattery cannot be spammed, and **never capping negative fallout**!).

---

## 4. Pillar 2 — Real Consequential Branching (The Story Actually Changes)

### 4.1 Three Mutually-Exclusive Faction Tracks (`S.faction`)
Early in Miami Act I, the player's choices commit them to one of three power lanes — **and locking into one actively antagonizes or closes doors on the others** (switching later requires a dramatic betrayal beat, never a free menu click):

| Track | Key Figures | World Perks & Turf | Cost & Danger |
|---|---|---|---|
| **1. Corporate / Chrome (`vos`)** | VOS Capital, Vale, Star Island Brokers | Big clean cash, penthouse invites, high-fashion shoots, factory parts | Strict Clause 14 leash, Nico inside-track politics, street crew calls you a sellout, dirty runs risk total clawback |
| **2. River Syndicate (`boyd`)** | Boyd, Miami River Yard, Bookmaker | Massive dirty cash, black-market hull tuning, offshore smuggle drops, untouchable street fear | Climbing patrol light bars, raids on Bay 7, Chela & Yanet heartbreak, federal warrant endgame threat |
| **3. Street Royalty (`indie`)** | Rory, Jali, Café Sereno, Beach Club | Own Bay 7 outright, music/viral fame, sandbar grudge wagers, fierce crew loyalty | Razor-thin cash, constant foreclosure pressure, both VOS and Boyd try to squeeze or buy you out |

### 4.2 Five Irreversible Story Gates (Real Branches, Not Flavor Swaps)
Replace fixed single-outcome beats with **5 structural branch gates** that alter which subsequent beats, districts, rivals, and scenes even exist in that playthrough:

1. **Gate 1 — The Bay 7 Lease & Opening Blood (Miami Days 1–3):**
   - **Route A:** Beat Nico in the high-stakes **Dawn Pink-Slip / Cash Duel** (`$5,000` on the line) -> Nico loses face publicly, VOS opens doors early, Nico plots Pit Sabotage.
   - **Route B:** Take **Boyd's Midnight Haulover Run** -> instant `$12,000` dirty cash saves Bay 7, locks you into Boyd's ledger, triggers Marine Patrol heat bar 2 & Brito's watch.
   - **Route C:** Sign **VOS Capital's Predatory Deal** (or lose the duel and get bailed out by Vale/VOS) -> chrome livery forced on #40, Rory threatens to walk unless you prove you still call the shots.
2. **Gate 2 — The Pit Sabotage Culprit (Pre-Race Crisis):**
   - Investigate who cut your fuel/intake line using clues from witnesses on the Gossip Bus:
   - **Expose publicly** (media war + rival penalized + you become a target), **Blackmail the culprit** (dirty leverage + dark enemies-to-lovers spark option with Camille/Nico's insider), or **Midnight Sandbar Retaliation** (unregulated grudge race -> heat + massive street clout).
3. **Gate 3 — The Desire & Betrayal Collision (Mid-Season Blowup):**
   - Romance is never isolated from the plot. If you juggle two lovers, sleep with a rival (`Camille` / `Nico` / `Sienna`) while `Seeing` or `Together` with someone at home (`Vale` / `Yanet` / `Dalia` / `Jali`), **the Gossip Bus carries evidence** (a posted clip, a witness at Velvet Deck, a missed call):
   - Triggers a **live confrontation scene** with irreversible fallout: permanent breakup + public leak, a brutal ultimatum that alters your race weekend, or an honest risky agreement if their `open` trait allows it.
4. **Gate 4 — The Fixed Moto / Dirty Book Offer (High-Stakes Tour Climax):**
   - Bookmaker + Boyd offer `$40,000` to finish outside the podium in Moto 1 (played live on the water — hit the target band without looking obvious):
   - **Take the fix & pull it off** -> massive cash, real points lost in standings, Rory walks out permanently if he discovers the telemetry.
   - **Double-cross the bookmaker & win anyway** -> title surge + Boyd sends collectors/saboteurs to Miami and cancels your river protection!
   - **Refuse clean** -> keep integrity + crew loyalty, face brutal financial squeeze into Havasu.
5. **Gate 5 — Four Distinct Playthrough Endings (World Finals + Miami Epilogue):**
   - **Crown of Biscayne (Clean Legend):** Champion, Bay 7 expanded, chosen partner by your side on the podium (or ruling solo).
   - **Phantom of the Cut (Underground Kingpin):** Bought out the marina with washed river money, untouchable on the water, shadowed by heat and broken clean ties.
   - **Indicted / Foreclosed (Fall from Grace):** Arrest warrant served at Miami arrival or Bay 7 seized — playable survival/comeback epilogue, not a soft reset.
   - **Burn the Boats (Runaway Finale):** Cash out dirty money / title purse and vanish offshore at midnight with your ride-or-die love interest before the warrant drops.

### 4.3 Race Results Dynamically Rewrite Story Branches
Wire `src/tour/race.js` finish outcomes directly into `S.world` triggers (not just one greeting sentence):
- **Win vs. Named Rival:** Rival's `grudge +20`, rival loses status/VIP spot, unlocks high-roller invite (`penthouse` / `sandbar` yacht), raises spark `+12` with thrill-seeking lovers.
- **Lose Head-to-Head:** Rival mocks you on Feed, poaches a sponsor shoot or pit perk, raises cash/ego pressure, unlocks a **Revenge Grudge Challenge**.
- **DNF / Hard Crash:** Immediate repair bill, sponsor mood `-12`, partner `worry +20` (triggers an ultimatum if `worry >= 70`), medical/ego setback beat next morning.

---

## 5. Pillar 3 — Make the World Feel Bigger & Alive

### 5.1 Expand Miami from a Few Static Spots to 7 Distinct Districts (`src/tour/packs/mia/city.json`)
Give Miami genuine geographic scale — each district has its own atmosphere, clientele, dress code/access gate, risk level, and time-of-day shift:

1. **`basin` — The Basin & Bay 7** *(Home Pier, Paddock, Docked #40 Ski — Dawn drills, pit deals, unannounced confrontations)*
2. **`velvet` — Velvet Deck & Café Sereno** *(Waterfront champagne lounge — sunset flirting, VIP bottle dares, rumor mill, rival stare-downs)*
3. **`stage` — East Jetty Beach Club & Sound Stage** *(Night DJ sets, Jali's live shows, influencer shoots, viral drama, club fights)*
4. **`sandbar` — Haulover Sandbar & Stiltsville** *(Boat/ski-only offshore paradise — yacht raft-ups, bikini & lace after-parties, $5k grudge sprints, secret trysts, midnight cargo drops)*
5. **`penthouse` — The Thirty-Ninth (Brickell & Star Island)** *(Gated high-status turf — VOS Capital, luxury balconies, forbidden after-hours rooms, high-society backstabbing)*
6. **`river` — Miami River Hull Yard & Boyd's Slip** *(Sodium-amber underworld — illegal tuning, hull resprays to shake patrol descriptions, money laundering, dangerous favors)*
7. **`ocean` — Ocean Drive Rooftop & Boutique Hotel** *(Rival crew headquarters, paparazzi traps, secret hotel suites, 2 AM knock-on-the-door scenes)*

> **3D Waterfront Alignment:** Districts `basin`, `velvet`, `stage` map directly to walkable zones inside `/n/`; `sandbar`, `penthouse`, `river`, `ocean` launch directly via the docked `#40` ski or Map tab (and will become explorable 3D landings in Step 2!).

### 5.2 The Gossip & Witness Bus (`src/tour/gossip.js`)
Build a compact, deterministic world-memory module (`S.rumors[]`, max 40 active facts):
- Every major action logs `{ id, tag, actor, target, where, day, slot, witness, secret, leaked, knownBy: [] }`.
- **Propagation on every slot advance (`clock.js`):**
  - Public facts (`!secret` or `leaked: true`) spread immediately to anyone in the same social graph (`allyOf`, `rivalOf`, dating partners, Feed).
  - Secret facts (`secret: true`, e.g., kissing Camille at Ocean Drive, meeting Boyd on the River) spread ONLY if there was a **witness**, a **posted clip**, a **jealous stalker**, or someone **burns you** via `spread_rumor` — keeping *"getting caught comes from evidence, not dice"* 100% real!
- **Reaction Injection:** Both written greetings (`folk.js`) and live AI (`tour-talk.mts`) pull the top 2 unread relevant facts in `knownBy` so characters **bring up what you just did** without you mentioning it!

### 5.3 Dynamic Schedules, Autonomous NPCs & Spontaneous Encounters (`src/tour/conseq.js`)
- **Schedule Overrides:** Active ultimatums, jealousy spikes (`jl >= 60`), unpaid debts, or faction wars **override default schedules** — e.g., an angry lover shows up at `basin` waiting for you at Dawn; Boyd's crew blocks `bay7`; Nico takes over `velvet` VIP when leading points.
- **Autonomous Clocks:** Key NPCs move forward even if you do nothing (e.g., if you ignore Vale for 4 days while losing races, she shows up at `penthouse` on Nico's arm; if you starve Bay 7, Rory gets poached by another team).
- **Spontaneous World Collisions (`rollCollision`):** Moving districts or starting a slot checks real active tensions (heat, jealousy, unpaid debt, rival grudge) and fires sharp 2–4 panel live encounters (patrol sweep, paparazzi ambush, rival blocking the launch slip, jealous partner walking in mid-flirt) — **driven by your state, never random filler**.

---

## 6. Clean Engine Seam for the 3D Waterfront (`window.CITY.api`)

Extend Claude's already-shipped [`src/tour/api.js`](file:///home/antigravity/dustinjude/holeshot/src/tour/api.js) with read-only state getters so `app/src/world/waterfront.ts` and `app/src/story/bridge.ts` reflect every consequence in live 3D without touching `src/tour/`:

```js
CITY.api.worldState()   // -> { faction, heatBars, wantedDesc, activeGate, lockedDistricts: [...], endingReady }
CITY.api.rumors(limit)  // -> latest public & leaked facts for the 3D Phone Feed & ambient chatter
CITY.api.ultimatums()   // -> [{ id, who, label, dueDay, dueSlot, stakes }] for the top-bar star objective & warnings
CITY.api.lockouts()     // -> { [personId]: { untilDay, reason, banned } } so locked-out NPCs turn cold/leave in 3D
CITY.api.districts()    // -> [{ id, name, locked, lockReason, heatRisk, present: [...] }]
```

Every mutation continues to pass cleanly through `did1()` so Plate One (`/`), `/n/`, and all `tests/api.mjs` guarantees stay 100% unified.

---

## 7. Phased Execution Plan for Claude Code

Execute in **3 small, verified, testable milestones** on `fix-hub3-and-glitches` (preserving all existing tests and never editing `src/game/core.js`, `models/hero-race/`, `netlify/functions/tour-art.mts`, or `app/*`):

### Phase A — Consequence Spine & Anti-Compliance AI (First PR / Push)
1. Add `src/tour/gossip.js` (Witness & Rumor Bus) and `src/tour/conseq.js` (factions, lockouts, venue bans, timed ultimatums, autonomous NPC timers, dynamic schedule overrides).
2. Wire hard resistance, `gate` checks, `dealbreaker` rejections, and lockout cooldowns into `src/tour/folk.js` and `src/tour/love.js`.
3. Overhaul `netlify/functions/tour-talk.mts` + `src/tour/talk.js`: anti-compliance character boundaries, provocative South Beach register, expanded negative/world-mutating `ACTIONS` (`walk_out`, `revoke_access`, `spread_rumor`, `issue_ultimatum`, `tip_heat`, `secret_invite`, `defect_or_betray`), and uncapped negative emotional fallout.
4. Expose `worldState()`, `rumors()`, `ultimatums()`, `lockouts()`, `districts()` on `window.CITY.api` (`src/tour/api.js`).
5. Add `tests/conseq.mjs` verifying lockouts, gossip propagation, ultimatum expiration, faction exclusivity, and negative AI actions; confirm `test:api`, `test:talk`, `test:kernel`, `test:love`, and `test:tour` all pass 100%.

### Phase B — Bigger Miami World & 5 Irreversible Story Gates
1. Expand `src/tour/packs/mia/city.json` to all **7 Miami districts** (`basin`, `velvet`, `stage`, `sandbar`, `penthouse`, `river`, `ocean`) with access gates, dynamic clientele, and state-driven spontaneous encounters.
2. Replace linear fixed rails in `src/tour/packs/mia/lines/` and `src/tour/packs/tr/lines/` with the **3 mutually-exclusive faction paths** (`vos`, `boyd`, `indie`), **5 irreversible branch gates**, **race-outcome story forks**, and **4 distinct endings** (verified by a graph/branching check in `tools/pack-check.mjs`).

### Phase C — Provocative, High-Voltage Cast & Scene Rewrite
1. Add `agenda`, `gate`, `turnOn`, `dealbreaker`, `rivalOf`, `allyOf` to every character in `src/tour/packs/mia/people.json` and `src/tour/packs/tr/people.json` (plus `talkcast.json` compilation in `tools/packs.mjs`).
2. Rewrite key Miami (`vale`, `boyd`, `yanet`, `jali`, `dalia`, `marlo`, `chela`, `ari`, `hap`, `vos`) and touring rival (`nico`, `camille`, `rory`, `sienna`, `quinn`, `mateo`, `nour`, `lux`, `marisa`, `teo`) arcs, greetings, texts, secret late-night invites, and morning-after scenes in the bold, alluring, high-stakes South Beach voice (within the non-explicit ESRB-M content line).
3. Run full test suite (`test:api`, `test:conseq`, `test:talk`, `test:packs`, `test:kernel`, `test:tour`) and verify zero regressions.

---

## 8. Acceptance Criteria (How We Judge Success)
- Playing **two different runs of Miami Act I** (e.g., Clean/VOS + pursuing Vale vs. Boyd/River + flirting with Camille + throwing/fighting Nico) must produce **visibly different scenes, different open/locked districts, different people waiting at Bay 7, different Feed headlines, and incompatible storylines** — not the same script with one line swapped.
- Being reckless, pushy, or dishonest in either written choices or live AI chat **actually gets you shut down, walked out on, banned, leaked on the Feed, or hit with a timed ultimatum**.
- Every romantic and rival scene crackles with **earned tension, status, seduction, danger, and adult stakes** — zero flat small talk, zero compliant vending-machine meters.
- All automated suites (`test:api`, `test:conseq`, `test:talk`, `test:kernel`, `test:tour`, `test:next`) pass green.
