# Holeshot: Plate One. Writing packs

*For the writer sessions who turn bible.md into packs. Short on purpose. Order of authority: decisions.md, GDD.md, bible.md, tech.md; this guide repeats them and settles nothing. Where it seems to disagree with them, they win; tell the head writer.*

**The loop.** Read bible section 1 and your entry. Write your files. Run the checker. Fix every ERROR. Run it again. Hand in only with 0 errors.

---

## 1. Files

### 1.1 Layout of a pack (tech §2.1)

```
src/tour/packs/
  tour.json                 calendar, weeks, rules, look, bans, budgets. Not a pack. Engineers own it.
  tr/   people.json  lines/<id>.json  sets.json  press.json  wakeline.json  inserts.json  endings.json
  mia/  city.json  people.json  lines/<id>.json  street.json  radio.json  plans.json  runs.json
  doh/ pat/ cay/ dab/ olb/ gyr/ tob/ hav/   city.json  people.json  lines/<id>.json  street.json
  dab/ hav/                 runs.json as well (a crime:false pack has none)
src/tour/refs/              reference renders for Nour and Vale (§4.3)
```

- One lines file per person: `lines/<id>.json`, where `<id>` is their key in the pack's `people.json`.
- `people.json` holds who they are (age, look, wear, schedule). `lines/<id>.json` holds what they say and do.
- `city.json` holds the town: places, photo text, `allow` and `deny`, `limit`, `crime`, `drink`, date plans, `lang.safe`.
- `street.json` holds the town's street encounters (1 to 3 panels and a choice each).
- `packs/epi.json` is built from every `dock`, `epi` and `follow` block. Never edit it.
- Never write `pic`, `alt` or `of` on a panel. The build writes them.

### 1.2 Who owns which files (tech §7, content packages)

Each writer owns only their files. To change someone else's file, ask the head writer.

| WP | Files | Bible |
|---|---|---|
| C1 The rivals | `tr/people.json` (rival entries), `tr/lines/{camille,nico}.json` | 3.1, 3.2 |
| C2 Travellers | `tr/lines/{rory,quinn,lux,marisa,teo,nour}.json`, the rest of `tr/people.json` (Nour with `refs`) | 3.3–3.8 |
| C3 Miami places and family | `mia/{city,people,street}.json`, `mia/lines/{chela,yanet,hap,ronny,nadege}.json`; `vale`'s entry in `mia/people.json` (with `refs`) | 4.1–4.8, 4.19 |
| C4 Miami ♥ | `mia/lines/{ari,marlo,yoyi,reese,vale}.json` | 4.9–4.12, 4.16 |
| C5 Miami money, law, home round | `mia/lines/{vos,boyd,brito,lourdes,rafael,lionel,kerr,mallory}.json`, `mia/runs.json`, the R8 beats | 4.13–4.15, 4.17, 4.18, 4.20 |
| C6 Doha | `doh/**` | 5.1 |
| C7 Pattaya | `pat/**` | 5.2 |
| C8 Grand Cayman | `cay/**` | 5.3 |
| C9 Daytona Beach | `dab/**`, `dab/runs.json` | 5.4 |
| C10 Olbia | `olb/**` | 5.5 |
| C11 Győr | `gyr/**` | 5.6 |
| C12 Lake Toba | `tob/**` | 5.7 |
| C13 Lake Havasu | `hav/**`, `hav/runs.json` | 5.8 |
| C14 Opening and endings | `mia/lines/open.json`, `tr/endings.json` | GDD 2, 10; bible 6 |

Things that cross files, and who writes them:

- **Teo's book beat in a `crime:false` town** (Doha, Pattaya, Toba) is written in the town's pack by the town's writer, with `k:"teo"` (§5.4).
- **Nour** hosts fixed beats in other packs' weeks: `nour_hosp` (R1 5e), `nour_riser` (R5 6e), `nour_cold` (R8 6e), `nour_mic` (R9 6e). C2 writes her lines; the town writer leaves that slot free for her.
- **Vale** plays at Olbia through R5's `crew` list: her lines (C4) may name `olb:cove` and `olb:corso` on R5 only.
- **Parts** (`in`) are written by the guest's writer in the guest's own file. The host's writer keeps the host's choices so the total stays at 3 or fewer (§2.5).
- **Miami people** appear in a town's pack only by phone (`remote`, a call, a text), a fly-out (`fly`), or when the leg lists them in `tour.json` `crew`: Marlo at R3; Vale and Marlo at R5; Boyd and Brito at R9.

### 1.3 Ids and flags (bible 1.1)

- Person and place ids: `^[a-z][a-z0-9]{1,9}$`. Person ids are unique across all packs. Refused: the real riders' names and surnames, and `you`, `me`, `player`.
- Line ids (beats, chats, dates, calls, texts): `^[a-z0-9_]+$`, starting with the owner's id or the pack code and `_` (`noa_d_cafe`, `kel_feast`). Unique across all packs.
- Street ids start with the pack code (`doh_st_falcon`).
- Flags start with a pack code or a `tr` person's id and `_` (`doh_bet`, `quinn_buried`). Season-wide flags use `tr_`. The engine also sets `<pack>_<id>_met` and a heart's own beats set `hv_<id>`.
- Every flag you read must be set somewhere at or before that leg. Every flag you set should be read somewhere.

---

## 2. Worked examples

These use the checker's test town: **Kelso Bay** (`kel`), an invented harbour, `crime:false`, with Bram (keeper, 66), Tavi (hero, 24, so `young`), Lise (wire), Omar (helper), Noa (the heart, two castings, designed as a woman), the rival Vela and Teo. Every JSON block in this guide was put into a copy of `tests/packs-fixture/good/` and passes `node tools/pack-check.mjs` with 0 errors (§6). The test town has one rival; a real town has Camille and Nico. Swap in your own people, places and flags; keep the shapes.

### 2.1 A greeting pool

`greet` is `{stage: {mood: [lines]}}`, stages `-1` to `3`, moods `up`, `flat`, `down`, `cold`. Every pool has at least 3 lines (stage 3 up and flat: 5) and at least one plain line. `{x, at}` is said only at that place; `{x, when}` only when the condition holds. One pool, from `kel/lines/bram.json` (a real file has all 20):

```json
{"2": {"flat": [
  "Sit. The kettle's on.",
  "You again. Good. Pass me that rope.",
  "Wind's backing west. You'll feel it on the quay.",
  {"x": "Mind the slipway. It's greasy after the tide.", "at": "yard"},
  {"x": "Teo was here asking for you. I said nothing.", "when": {"flag": "kel_teo_help"}}
]}}
```

### 2.2 A chat

A chat is a question on the greeting menu, the person's answer (`line`), and 2 or 3 replies (`opts`). Each person needs at least 4, one with `st:-1`. `st` is the lowest stage it shows at. In `chats` of `kel/lines/omar.json`:

```json
{"id": "omar_c_ships", "ask": "Ask who ships with whom", "st": 1,
 "line": "Everyone ships with Teo. The question is who pays him, and in what.",
 "opts": [
   {"t": "Who pays him?", "tone": "honest", "fx": {"t": 3}, "r": "Omar told you more than he meant to."},
   {"t": "Not my business", "tone": "cool", "fx": {"b": 1}},
   {"t": "Buy the next coffee", "cost": 4, "fx": {"b": 3}}]}
```

`b` is bond and `t` is trust with the line's owner. `bk` and `tk` (`{"bram": 2}`) move someone else's.

### 2.3 A beat with a `var` group

A `var` group is one beat in several versions. The first whose `when` holds plays (highest `pri` first, then file order); the rest are marked seen. The last one has no `when`. Every member plays at the same leg, day and slot. In `beats` of `kel/lines/omar.json`:

```json
[
 {"id": "omar_ledger_teo", "leg": "R1", "wd": 3, "slot": "m", "at": "yard", "label": "Omar at the yard",
  "var": "omar_ledger", "pri": 2, "when": {"flag": "kel_teo_help"},
  "scene": [
   {"bg": "yard", "who": [["omar", "down"]],
    "shot": "Omar at a folding table in the boatyard, morning, a parts ledger open, tapping one line with a pen.",
    "say": [["omar", "Teo freed your container. Look whose freight is on the same page."]]}],
  "ch": [{"t": "Ask Omar to keep it quiet", "fx": {"t": 4}}, {"t": "Shrug it off", "fx": {"b": -2}}]},
 {"id": "omar_ledger_bram", "leg": "R1", "wd": 3, "slot": "m", "at": "yard", "label": "Omar at the yard",
  "var": "omar_ledger", "pri": 1, "when": {"flag": "kel_bram_way"},
  "scene": [
   {"bg": "yard", "who": [["omar", "up"]],
    "shot": "Omar laughing at a folding table in the boatyard, morning, a stack of stamped port forms beside him.",
    "say": [["omar", "Bram walked you through the port office? Two days of stamps. I'd do it in one."]]}],
  "ch": [{"t": "Next time, your way", "fx": {"b": 4}}, {"t": "Bram's way worked", "fx": {"bk": {"bram": 2}}}]},
 {"id": "omar_ledger_any", "leg": "R1", "wd": 3, "slot": "m", "at": "yard", "label": "Omar at the yard",
  "var": "omar_ledger",
  "scene": [
   {"bg": "yard", "who": [["omar", "flat"]],
    "shot": "Omar closes a parts ledger at a folding table in the boatyard, morning, and looks up.",
    "cap": "Omar shuts the ledger when you walk in. Habit, he says."}],
  "ch": [{"t": "Ask about the ledger", "fx": {"t": 2}}, {"t": "Talk parts instead", "fx": {"b": 2}}]}
]
```

`kel_held` (R1 wd1 Morning) is the beat that sets `kel_teo_help` and `kel_bram_way`.

**A gate on the whole group** (`vgate`): when the slot should stay free unless something holds (Ari's date beats only once you have been out with her three times), give the members `"vgate": {"dates": {"ari": 3}}`, the same on every member that has it. The catch-all keeps no `when` but may carry the `vgate`. If the gate fails, no member plays and the slot is free.

### 2.4 The Sunday resolution (S8)

The town's `!resolve` slot (wd7 Evening) holds one `var` group and nothing else. One beat per band: `win`, `pod`, `pts`, `back`, `dnf`, each with `when:{"res":{"band":...}}`, then a catch-all with no `when`. Rivals change the **words**, not the picture: put `v` variants on the panel, keyed on `ahead` and `behind`. In a real town key them on `camille` and `nico` (the test town has one rival, `vela`). `v` also takes flags, so the town's choices land here. The keeper's writer owns it. In `beats` of `kel/lines/bram.json`:

```json
[
 {"id": "kel_res_win", "leg": "R1", "wd": 7, "slot": "e", "fixed": true, "var": "kel_res", "pri": 5, "at": "yard",
  "when": {"res": {"band": "win"}},
  "scene": [
   {"bg": "yard", "who": [["bram", "up"], ["tavi", "up"]],
    "shot": "Bram and Tavi laughing in the boatyard at dusk, Tavi holding a coiled tow rope over his head like a trophy.",
    "cap": "The yard cheers before you are off the trailer.",
    "v": [{"when": {"flag": "kel_bet"}, "cap": "The yard cheers. At the back, Teo is already counting."},
          {"when": {"ahead": "vela"}, "cap": "The yard cheers. Down on the quay, Vela is not cheering."}]}],
  "ch": [{"t": "Take Bram's compass", "fx": {"keep": "Bram's brass compass", "b": 3}},
         {"t": "Give it to Tavi", "fx": {"bk": {"tavi": 3}}}]},
 {"id": "kel_res_pod", "leg": "R1", "wd": 7, "slot": "e", "fixed": true, "var": "kel_res", "pri": 5, "at": "yard",
  "when": {"res": {"band": "pod"}},
  "scene": [
   {"bg": "yard", "who": [["bram", "up"]],
    "shot": "Bram on a cradle ladder in the boatyard at dusk, nodding down at the camera, a hull beside him.",
    "cap": "A podium. Bram nods once, which from Bram is a speech.",
    "v": [{"when": {"ahead": "vela"}, "cap": "A podium, and ahead of Vela. Bram nods twice."},
          {"when": {"behind": "vela"}, "cap": "A podium. Vela took more. Bram shrugs: next year."}]}]},
 {"id": "kel_res_pts", "leg": "R1", "wd": 7, "slot": "e", "fixed": true, "var": "kel_res", "pri": 5, "at": "yard",
  "when": {"res": {"band": "pts"}},
  "scene": [
   {"bg": "yard", "who": [["bram", "flat"]],
    "shot": "Bram pours tea from a dented pot on an upturned crate in the boatyard at dusk.",
    "cap": "Points. Bram pours tea and says nothing about the race.",
    "v": [{"when": {"flag": "kel_bet"}, "cap": "Points. Teo's money missed. Bram pours tea and says nothing."}]}]},
 {"id": "kel_res_back", "leg": "R1", "wd": 7, "slot": "e", "fixed": true, "var": "kel_res", "pri": 5, "at": "yard",
  "when": {"res": {"band": "back"}},
  "scene": [
   {"bg": "yard", "who": [["bram", "down"], ["tavi", "flat"]],
    "shot": "Bram coiling a rope on the slipway at dusk, Tavi sitting on the rail beside him, the water flat behind.",
    "cap": "The sea humbles everyone. Bram says it twice, kindly.",
    "v": [{"when": {"flag": "kel_drag"}, "say": [["tavi", "Rematch on the quay, any time. Loser buys tea."]]}]}]},
 {"id": "kel_res_dnf", "leg": "R1", "wd": 7, "slot": "e", "fixed": true, "var": "kel_res", "pri": 5, "at": "yard",
  "when": {"res": {"band": "dnf"}},
  "scene": [
   {"bg": "yard", "who": [["bram", "down"]],
    "shot": "Bram holds out a paper bag of bread at the boatyard gate at dusk.",
    "cap": "Bram sends bread. The bread says what Bram won't.",
    "v": [{"when": {"flag": "kel_lise_log"}, "cap": "Bram sends bread. Lise sends the hotel's doctor."}]}]},
 {"id": "kel_res_any", "leg": "R1", "wd": 7, "slot": "e", "fixed": true, "var": "kel_res", "at": "yard",
  "scene": [
   {"bg": "yard", "who": [["bram", "flat"]],
    "shot": "Bram alone at the edge of the boatyard at dusk, looking out at the fishing boats.",
    "say": [["bram", "The sea keeps its own score."]]}]}
]
```

Real resolution beats run 3 to 6 panels. A rival's or traveller's Sunday-evening scene is a part of this group (`"in": "kel_res"`), or moves to wd7 Night.

### 2.5 A host beat and a part

One slot holds one fixed item and one choice set (GDD 4.1). When two people belong in one fixed scene, one beat is the **host** and the other is a **part**: `in:"<host id>"`, written in the guest's own file. A part has at most two choices, and the host and its parts show 3 at most together, parts included (a part with two that makes 4 is refused, `PART`; otherwise more than 3 is a warning, `PARTWARN`). Choices whose `need`s cannot hold together count once: a choice whose `need` fails is hidden, not greyed. A `need` about the person (`b`, `bx`, `mood`, `rom`…) is read against that choice's own beat's person, so `b` 50 on the host's choice and `bx` 49 on a part about someone else can both show. Its panels are spliced in where its `when` holds, and its choices join the host's. A part's own `fx` (beside `scene`) apply when it plays. The host, the twist (R1 wd4 Night), in `kel/lines/lise.json`:

```json
{"id": "kel_log", "leg": "R1", "wd": 4, "slot": "n", "fixed": true, "at": "hotel", "title": "The visitor log",
 "scene": [
  {"bg": "hotel", "who": [["lise", "flat"]],
   "shot": "Lise closes the hotel's front desk at night, one lamp on, a leather visitor log under her hand.",
   "cap": "Lise waits until the lobby is empty."},
  {"bg": "hotel", "who": [["lise", "cold"]],
   "shot": "Lise turns the open visitor log toward the camera on the front desk at night, one finger on a line.",
   "say": [["lise", "Your container number. In a guest's handwriting. Room 12."]]}],
 "ch": [{"t": "Thank Lise", "tone": "sweet", "fx": {"t": 6, "flag": "kel_lise_log"}},
        {"t": "Ask who is in room 12", "tone": "bold", "fx": {"t": -3}}]}
```

The part, in `beats` of `kel/lines/omar.json`:

```json
{"id": "omar_log", "in": "kel_log", "when": {"flag": "kel_teo_help"},
 "scene": [
  {"bg": "hotel", "who": [["omar", "flat"], ["lise", "flat"]],
   "shot": "Omar leans on the hotel's front desk beside Lise at night, a folded parts invoice in one hand.",
   "say": [["omar", "Room 12 ordered a pump from me. Paid cash. Teo's cash."]]}],
 "ch": [{"t": "Ask Omar for the invoice", "fx": {"b": 2}}]}
```

A part needs no `leg`, `wd` or `slot`: it plays in its host's. It is never `fixed`. It counts toward its owner's minimums.

**Cue chains.** A beat's `fx` `cue` plays the named beat straight after it, in the same slot, before the slot passes: no recap, call or text comes between. A beat cued by a fixed beat (or by a beat so cued) may host parts like a fixed one. The season finale on R9 wd7 Evening is one chain: `hav_res` (the Havasu writer's fixed var group filling `!enddock`; parts `camille_gesture`, `nico_duel`) has `"fx": {"cue": "hav_shore"}` on every member; `hav_shore` (not fixed: `leg:"R9"`, `wd:7`, `slot:"e"`, no `ev`; parts `yoyi_credit`, `hap_call`, `quinn_finale`, each with `"in": "hav_shore"`) has `"fx": {"cue": "enddock"}`; `enddock` is the End of the Dock (`tr/endings.json` `dock` and the waiting person's `dock`). Only that chain may cue `enddock`, and nothing is cued beside it (`ENDDOCK`).

### 2.6 A hub

A big night with many people is a **hub**: a fixed beat with `hub:{"slots":["e","n"],"max":2}`. Its panels are the opening everyone sees, with no choices. Its conversations are parts (`in`) with their own choices; the player picks one per slot, so at most two. A missed conversation never happens unless its entry sends a text. The host, in `kel/lines/omar.json`:

```json
{"id": "kel_feast", "leg": "R1", "wd": 2, "slot": "e", "fixed": true, "at": "strand",
 "hub": {"slots": ["e", "n"], "max": 2}, "title": "The beach feast",
 "scene": [
  {"bg": "strand", "who": [["omar", "up"]],
   "shot": "Omar waves the camera toward cooking fires on the sand at dusk, fishing boats pulled up behind.",
   "cap": "The whole harbour eats on the sand on the first calm night."},
  {"bg": "strand", "who": [["omar", "up"], ["bram", "flat"]],
   "shot": "Omar and Bram by a grill of sardines on the sand at dusk, smoke rising between them.",
   "say": [["omar", "Eat first. Then pick who you talk to. You won't get to everyone."]]}]}
```

Two conversations. In `kel/lines/tavi.json`:

```json
{"id": "tavi_feast", "in": "kel_feast",
 "scene": [
  {"bg": "strand", "who": [["tavi", "up"]],
   "shot": "Tavi sits on an upturned boat by a fire at night, grinning, a paper plate on one knee.",
   "cap": "Tavi wants to know how you hold the inside line in chop.",
   "v": [{"when": {"seen": "tavi_rebound"}, "cap": "Tavi wants to show you the harbour wall again. From the water."}]}],
 "ch": [{"t": "Tell Tavi the trick", "tone": "honest", "fx": {"b": 4}},
        {"t": "Make Tavi earn it", "tone": "funny", "fx": {"b": 2}}]}
```

In `kel/lines/lise.json`:

```json
{"id": "lise_feast", "in": "kel_feast",
 "scene": [
  {"bg": "strand", "who": [["lise", "flat"]],
   "shot": "Lise stands apart from the fires at night with a cup of tea, her shoes in one hand.",
   "say": [["lise", "Off duty. Almost. Obrigado for asking."]]}],
 "ch": [{"t": "Keep Lise company", "fx": {"b": 3}}, {"t": "Leave her to the quiet", "fx": {}}]}
```

("Obrigado" passes because it is on `kel`'s `lang.safe` list. See §5.6.)

**A part inside a part** (one level only). A part or a hub conversation may host parts of its own: `"in": "<that part's id>"`, written in the guest's file, with no `wd` or `slot`. It plays straight after its parent, inside the same scene, and only if the parent plays; never on its own. Its own parts may not host any (`PART`). The cap of 3 choices counts the whole scene: host, parts and nested parts. At Mia's last night (`mia_lastnight`, a hub), `nico_dealer` is a conversation, and Rafael's `rafael_dealer` and `rafael_dealer_out` are `"in": "nico_dealer"`.

### 2.7 A date, with the cut to black

A date names a `plan` (Miami's from `mia/plans.json`, a town's from its `city.json` `dates`; `first` for a first date). 4 to 6 panels; the choices sit on the last. A ♥ choice (`heart:true`) always has a plain choice beside it. The night goes in the ♥ choice's `then`, in exactly this order: at most one `kiss` panel, the `insert` marked `night:true`, a `black` panel with one line, a `morning` panel. Nothing else between the choice and black. Kiss, insert, black and morning panels take no `shot` (kiss and morning pictures are made once per person and casting). A scene with a kiss or a night declares `limit` (`"kiss"` or `"night"`). In `kel/lines/noa.json`:

```json
{"id": "noa_d_cafe", "plan": "kel_cafe", "limit": "night",
 "scene": [
  {"bg": "cafe", "who": [["noa", "flat"]],
   "shot": "Noa at a cafe table under lanterns by the water, evening, glasses pushed up, a menu face down.",
   "cap": "Noa picked the table nearest the water. Of course."},
  {"bg": "cafe", "who": [["noa", "up"]],
   "shot": "Noa laughing across the cafe table in the evening, a pencil sketch of a hull on a napkin.",
   "say": [["noa", "I draw hulls when I'm nervous. This is a lot of hulls."]]},
  {"bg": "cafe", "who": [["noa", "flat"]],
   "shot": "Noa points across the dark harbour toward a lit freighter, evening, lanterns overhead.",
   "say": [["noa", "That one's mine at four in the morning. I'll bring it in blind."]]},
  {"bg": "cafe", "who": [["noa", "up"]],
   "shot": "Noa slides a folded napkin sketch across the cafe table in the evening, smiling.",
   "cap": "Noa folds the sketch and slides it over. Keep it, {he:noa} says."},
  {"bg": "strand", "light": "night", "who": [["noa", "up"]],
   "shot": "Noa stops at the edge of the dark beach at night, shoes in one hand, waiting.",
   "say": [["noa", "My place is up the hill. The hotel's that way. Your call."]]}],
 "ch": [
  {"t": "Walk up the hill with Noa", "heart": true, "tone": "honest", "fx": {"sp": 6},
   "then": [
    {"kind": "kiss", "who": [["noa", "up"]], "cap": "Noa leans in first."},
    {"kind": "insert", "insert": "door", "night": true, "cap": "A door on the hill. The harbour lights go out."},
    {"kind": "black", "cap": "The tide turns without anyone watching."},
    {"kind": "morning", "who": [["noa", "flat"]], "cap": "Two coffees on a balcony. Noa is dressed for the quay."}]},
  {"t": "Walk Noa to the hill, then say good night", "tone": "sweet", "fx": {"sp": 2}}]}
```

The `insert` id must exist in `tr/inserts.json`. In Doha no kiss and no night; at Toba a kiss and no night (§5.5).

### 2.8 A text

A text takes no slot and has no picture of its own (it plays over the sender's kit). `photo` attaches an insert as a photo text. `bid:true` marks it as a bid for attention that the love meters count. In `texts` of `kel/lines/noa.json`:

```json
{"id": "noa_t_tide", "when": {"seen": "noa_d_cafe"}, "bid": true, "photo": "coffees",
 "text": "High water at 6:40. The quay's yours till then. Don't be late.",
 "opts": [{"t": "\"I'll be there.\"", "fx": {"cx": 1, "sp": 2}}, {"t": "Leave it on read", "fx": {"sp": -2}}]}
```

---

## 3. `shot` (S15)

- **What it is:** one plain sentence saying what the picture shows: who is in frame, where, doing what, in what light. The picture is made from `shot`, the place, the people and the light. The image model never sees `cap` or `say`.
- **Where:** required on every `photo` and `pov` panel (`photo` is the default `kind`) in beats, dates, street encounters, calls, runs, `dock` and `leak`. Not on `kiss`, `insert`, `black`, `morning`, `ring`, `vc`, `phone` or `card` panels.
- **Length:** about 25 words at most. The checker refuses more than 30.
- **Same bans as a Look:** nothing from `PROMPTBAN` (sexy, sultry, seductive, lingerie, nude, wet, curves, bikini close-up, blood, gore, corpse, wound, dead body, "in the style of"), no real person or business, no brand, logo or readable text (say "a race suit with blank panels", "an unmarked van"). No tokens: write the person's name, never `{he:noa}`.
- **The player is never in shot**, not even hands. The camera is the player's eyes: write "toward the camera", "across the table", never "you". The ski appears only as bare handlebars in a `pov` panel.
- **Never changes with wording.** The picture's key hashes the scene, the panel's index, its place, its light, its people and their castings, and `shot`; never `cap`, `say` or `v`. Fix a typo in a caption freely: nothing is remade or paid for.
- **Change `shot` only to change the picture.** Every changed `shot` is a new picture that is paid for again. Do not polish shots after C0 freezes the tags.
- **Fit the caption.** If the caption says Bram is at the slipway, the shot puts him there. Variants (`v`) must fit the same picture.
- Two-casting people are written by name in `shot`; the build makes one chain of pictures per casting (S10).

---

## 4. Tokens and castings

### 4.1 Tokens (tech §2.10)

| Token | Prints | Where |
|---|---|---|
| `{he:k}` `{He:k}` `{him:k}` `{his:k}` `{hers:k}` `{himself:k}` `{man:k}` `{son:k}` `{brother:k}` `{king:k}` `{mr:k}` `{nephew:k}` | the pronoun or noun for k's casting | lines about a two-casting person; refused for a one-casting person |
| `{me}` `{mylast}` | the racing name, the surname (Dustin Charrier by default) | press, results, announcer and radio lines only; never about crime, never in a ♥ scene |
| `{mynum}` `{desc}` | "Number 40", the hull description | anywhere; the only way a crime line names the player |
| `{place}` `{pos}` `{leader}` `{winner}` | weekend place, series place, a rival or "the points leader", the winner | results and press |
| `{town}` `{trophy}` `{days}` | from `city.json`; days to the start line | anywhere |

Any other `{...}` is refused. The player has no pronouns: every line says "you".

### 4.2 Two-casting people

Every ♥ role has two castings, a man and a woman, with one name, one history and the same lines: Camille, Nico, Rory, Quinn, Lux, Nour, Ari, Marlo, Yoyi, Reese, Vale, Sacha, Nok, Jody, Jordan, Andrea, Alex, Dian (bible 1.3).

- **In any line by anyone**, a sentence that names one of them may not hold a raw `he`, `she`, `him`, `her`, `his`, `hers`, `man`, `woman`, `boy`, `girl`, `son`, `daughter`, `brother`, `sister`, `guy`, `lady`, `wife`, `husband` and the like. Use the tokens: `"Keep it, {he:noa} says."` Only `{He:k}` has a capital form; to open a sentence with any other token, start the sentence another way.
- The check works by sentence. A raw pronoun in a sentence that also names a one-casting person (Bram, Omar) is let through, so keep sentences short and clear about who is meant.
- Nothing may depend on the body: no height, no clothes that fit one casting, no line about being a man or a woman.
- One-casting people use ordinary pronouns and have `g` in `people.json`. A pronoun token on them is refused.
- Endearments for the player never gender them: no mijo, mija, papi, mami, chico, chica, bro, sis. Use corazón, mi vida, cariño, "kid" (Hap and Chela only), "boss", the plate number.

### 4.3 `refs` (renders from Dustin's 3D models)

Two woman castings are made from Dustin's 3D models. Their `people.json` entries carry `refs`: paths relative to `src/tour/`, used for the **woman casting's anchor portrait only**. Every file must exist under `src/tour/refs/` (`REFS`). Both list the face and three-quarter renders only: Nour (C2) `"refs": ["refs/nour-face.jpg", "refs/nour-34.jpg"]`, Vale (C3) `"refs": ["refs/vale-face.jpg", "refs/vale-34.jpg"]`. The full-body render stays in the folder unsent (tech §2.4); a `-body.` render in `refs` is refused (`REFS`). `wear` dresses them. Their man castings are made from text. Added 1 Dec 2026: a plain list is the **designed** casting's (or the only casting's); key it by casting to say which: `"refs": {"m": ["refs/rory-face.jpg", "refs/rory-34.jpg"]}` (Rory, Yoyi), `{"w": [...]}` (Lux, even though her design is a man). Keys are only `m` or `w`, only for castings the person has, at most 3 files each.

---

### 4.4 Wardrobe by leg (`wear.byLeg`)

`wear` is one string, or outfits by name: `usual` (the portrait and every picture by default), `race` (kits in the pits for a rival), `off`, and any others you need. `byLeg` maps leg ids to an outfit name; on those legs the person's kits and panels are dressed from that outfit. Nour (bible 3.8): `"wear": {"usual": "…", "off": "…", "cover": "the kit's trousers and its black zip jacket, closed over the vest", "rain": "a black rain shell over the kit", "byLeg": {"R1": "cover", "R7": "cover", "R6": "rain"}}`. A panel may dress someone itself: `"wear": {"nour": "off"}` on the panel (the person must be in its `who`); that wins over `byLeg`. Keys must be leg ids and values outfits in that person's `wear` (`WEAR`). Only the pictures dressed differently change; a kit shown on several legs (a travel set) is dressed only when every one of its legs names the same outfit.

### 4.5 Postcards (a town person's text on a later leg)

A town person's `texts` entry with a `leg` after their town's legs is a **postcard**: the build carries it into `epi.json` with the sender's name, casting and portraits, and it arrives on that leg like any text, after their pack has gone (a fling's card from Olbia two rounds later: `{"id": "sacha_t_olbia", "leg": "R5", "when": {"flag": "doh_sacha_fling"}, "text": "…", "opts": [...]}` in `doh/lines/sacha.json`). Its `when` reads only flags, the calendar and the season (`flag`, `noflag`, `since`, `seen`, `leg`, `wd`, `slot`, `c`, `visited`, `card`, `pos`, `wins`, `champ`…), never the person's meters (`b`, `t`, `sp`, `st`…), and it takes no `need` (`LATER`). It is never on a leg before its town. Its choices' `fx` name only its own pack's people and places.

### 4.6 Race-seam text (`seam`, tour people only)

A tour person (`tour:true`; Nour first) may have `seam` in their lines file: text that race.js plays over the race seams' own pictures, so it has no `shot` and makes no picture. `"seam": {"grid": [{"x": "caption", "when": {…}}, …, {"x": "fallback"}], "scrum": [same], "press": [{"id": "nour_press_1", "when": {…}, "say": [["nour", "…"]], "ch": [choices]}], "luck": {"when": {…}, "say": [["nour", "…"]], "ch": [choices]}}`. `grid` is the caption under the pontoon panel before each moto, `scrum` the Saturday scrum's (give the rounds with `when.leg`); the first that matches wins and the last has no `when`. `press` is up to 3 questions in the Sunday press conference (these may read the weekend result); `luck` is the race-morning kiss for luck. Choices are ordinary choices: ♥ gated as usual, `fx` may set flags (`nour_benched`). Every word rule applies (`LEN`, tokens, `CRIMEME`, `PRONOUN`: a bare pronoun in a caption is about the owner). A seam choice has no `then`: there are no pictures for it, so cue a beat (`fx` `cue`) for what follows. A press `id` is unique among all ids (`DUPID`).

### 4.7 Added 1 Dec 2026: conditions, effects and ids

- `tk: {"rafael": 40}`: that person's trust is at least 40. `leakd: true | false | "camille" | {"to":"marlo"}`: a love secret has leaked (any; none; one involving Camille, whoever it reached; one that reached Marlo); a confession is not a leak. `rr: ["nico", "camille"]`: this weekend's result has Nico ahead of Camille (`"you"` for the player); a result condition, so only where results may be read.
- `dates: {"ari": 3}`: at least 3 dates played with Ari (repeats count). A date once played is seen, so `seen: "ari_d_colada"` reads it.
- `chats: {"marlo": 2}`: at least 2 chats had with Marlo (whole numbers from 1).
- `part: "pump"` (or a list: any of them): you have fitted that part; `nopart: "pump"`: you have not. Ids from `rules.parts`. A shop choice whose `fx` gives a part you already have is hidden for you, so write no `need` for it.
- `impound: true`: your ski is impounded right now (after a pinch, until the leg ends); `false`: it is not.
- A throw `band` has `lo` and `hi` as whole places 1–12 (`lo` ≤ `hi`), `moto` a positive whole number, and `vs` (if any) `"camille"` or `"nico"`.
- `debt: {"boyd": "clear"}` sets the dollars and the favours owed to Boyd to 0; numbers and `"favour"` work as before.
- `rform: {"camille": {"top": 0.01}}` or `{"camille": {"turn": -0.02}}`: the rival's form for the next race only, one axis per key (`top`, `turn`, `launch`), clamped with the rest at 0.02 summed. Two choices, two `rform`s (helped: +0.01; kept secret: -0.02).
- An opening beat about one person (`mia/lines/open.json`, `ev:"open"`, `k:"nico"`) may take that person's id (`nico_dawn`, `rory_sheet`) and counts as their bible beat.
- Shows: a town's `city.json` (and `mia/city.json`) may carry `"shows": {"kel_strand_fire": {"label": "Play by the fires on the strand", "at": "strand", "pay": [200, 900], "window": 180, "wmod": [{"when": {"mrep": 20}, "ms": 40}], "great": {...}, "ok": {...}, "miss": {...}}}`. The id takes your pack's code, `at` is one of your places, `pay` is whole dollars (low, high), `window` and `wmod` are optional, and the three grades are fx (no `heat`, `bet` and the like in a `crime:false` town). The label is a line: 90 characters at most, English or your checked list. `{"show": "kel_strand_fire"}` in any fx plays it.
- Added 1 Dec 2026 (the fix round): `leak: "heaviest"` exposes the heaviest open love secret about anyone. `ruined: true` reads the money ending (ski sold or Bay 7 lost); `sold: "ski" | "bay7"` sets it. `side` takes the short ids `brito`, `kerr`, `boyd`, `teo`, `none` (and, as a condition, `default`: R7 ended with none picked); picking one also sets `tr_side_<id>`; `tr_gone`, `tr_pinched_once` and `tr_side_default` are engine flags you read, never set. A throw band may be relative: `{"moto": 2, "behind": "camille", "fee": 20000}`.
- More than 4 written choices are allowed (up to 8) when their `need`s mean at most 3 can show together (e.g. pairs on `flag`/`noflag`).
- A seam `press` question may carry `"v": [{"when": {...}, "say": [["nour", "…"]]}]`: the first whose `when` holds replaces `say`.
- A schedule row's rule may carry `"wear": "night"` (an outfit in that person's `wear`): only that row's kit is dressed in it.
- `tr/endings.json` `wait` (`{scene, ch}`, each choice exactly one of `"walk": true`, `"turn": true`, `"alone": true`) and `alone` (beats, first passing `when` wins, the last has none): no ♥, kiss or night there. `noche`, `next`, `wait` and `alone` may name anyone.
- Tour shows for the tr writer: `{"show": "tr_lux_show"}` (opening for Lux) and `{"show": "tr_lux_stage"}` (Lux's stage) are in `tour.json` `rules.music.shows`.
- Strong language (decisions 7) is on `tour.json` `en`: shit, fuck, asshole and their forms, bastard, goddamn, damn, hell, piss.

## 5. The content line

The checker refuses most of this. What it cannot see, you keep.

### 5.1 Names

- **The fence (`GTANAME`).** Never Grand Theft Auto, GTA, Vice City, Leonida, Rockstar, Liberty City, San Andreas, Los Santos, any "Vice ___" or "___ City" title, Miami Vice, Scarface, Hotline Miami, or any name in bible 1.6. Never "WASTED", "BUSTED", "Mission Passed". Result cards are **Made it, Lost them, Cargo gone, Pinched**.
- **`JETSKI`.** Say "ski" or "PWC", never "Jet Ski". Say "qualifying" and "top qualifier", never "pole position".
- **Real people (`REALPEOPLE`).** The nine real riders and Dustin never appear in a line, a scene, a shot or a live line: only in data-built results, standings and tickers. If a real rider won, write "the winner" or "the points leader" and talk about Camille and Nico. Bands and bets name only you, Camille or Nico.
- **Real places and businesses (`DENY`, `REALAGENCY`).** The town, its country and natural landmarks may be named (`allow`). No real business, venue, hotel, event, agency, manufacturer or sanctioning body. Miami: "the marina in Coconut Grove", never "Dinner Key"; never "Little Havana", "Little Haiti", "Ocean Beach", "Starfish Island". The law is "an invented county marine unit", "Marine patrol".

### 5.2 The player's name and crime (`CRIMEME`)

`{me}` and `{mylast}` print Dustin Charrier, a real person. They are allowed only in press, results, announcer and radio lines, and never in a line about crime: a throw, a review, a run, heat, the description, the case, a raid, being Pinched. Tag such panels with their conduct (`"tag": ["run"]`) and use `{mynum}` or `{desc}`. Never `{me}` in a ♥ scene: nobody who loves you uses your racing name.

### 5.3 Crime, violence, sex

- **Crime is who and why, never how.** No method for weapons, drugs, laundering, routes or immobilisers. The crate, the case, the bag: never named, never opened, never people.
- **Violence:** the moment before, then the aftermath. Nobody is killed on screen. A weapon is holstered or on a table, never pointed at the lens.
- **Romance fades to black.** No explicit sex, nudity, lingerie or a bed as the subject. Use the cut to black (§2.7), exactly in that order (`BLACK`).
- **No romance while impaired.** A ♥ choice after a `drink:true` choice in the same scene is refused (`DRINK`). Drinks are served only at the town's `drink` places. The line is "Not tonight. Not like this."
- **The leverage rule.** Boyd, Teo, Marisa, every law officer and every official with power over your result are never romanceable. Anyone else with power over you has a `lock` (`LOCK`): Sacha's recusal, Quinn's `quinn_buried`.

### 5.4 `crime:false` packs and Teo's book beat

Doha, Pattaya and Toba are `crime:false`. Anywhere in those packs the checker refuses (`CRIMEFREE`): the effects `run`, `heat`, `lheat`, `desc`, `pinch`, `case`; the conditions `bars`, `heat`, `desc`; drug and smuggling words (`ban.crime`); a `runs.json`. No plot there touches drugs or smuggling.

The one crime allowed is Boyd's book, in one form: **a beat with `k:"teo"`, written in the town's pack**. Only it may use `bet`, `band`, `dirty` or a `dcost` choice. Its flags take the town's code. A local may be in the room and may disapprove; no local offers, takes or places a bet. With `k:"teo"`, `b` and `t` move Teo's bond and trust, so move a local's with `bk` and `tk`. Kelso Bay's set piece (R1 wd5 Night), in `kel/lines/bram.json`:

```json
{"id": "kel_dinner", "k": "teo", "leg": "R1", "wd": 5, "slot": "n", "fixed": true, "at": "strand", "title": "Teo's table",
 "scene": [
  {"bg": "strand", "who": [["teo", "up"]],
   "shot": "Teo at the head of a long table on the sand at night, lanterns overhead, raising a glass of tea toward the camera.",
   "say": [["teo", "Sit, sit. Your practice times are very good. Someone should be paid for them."]]},
  {"bg": "strand", "who": [["teo", "flat"], ["bram", "cold"]],
   "shot": "Bram stands behind Teo's chair at night with his arms folded, not sitting, the table lit by lanterns.",
   "cap": "Bram doesn't sit. Bram doesn't leave either."}],
 "ch": [
  {"t": "Back yourself for the podium", "fx": {"flag": "kel_bet", "bet": {"stake": 5000, "on": "top3"}}},
  {"t": "Hear the other offer", "fx": {"flag": "kel_bet", "band": {"lo": 6, "hi": 9, "moto": 2, "fee": 15000}}},
  {"t": "Tell Teo no", "fx": {"bk": {"bram": 4}}}]}
```

A beat about the envelopes that offers you nothing (Dian's photographs at Toba) is not betting and needs no `k:"teo"`.

### 5.5 Ages, the young, shields and town limits

- **Everyone is an adult.** `age` is required for everyone. Anyone with `rom:1` is 25 or older (`AGE`).
- **`young`** is anyone under 25 (Ronny 22, Tan 23, Hamad 24, Lili 21). Never romanceable, never flirted with, never in a scene with a ♥ choice, a kiss or a romance effect (`YOUNG`). No "kid", "girl" or "boy" for them; nothing reads young.
- **`shield`** keeps a person out of topics by name. Varga Lili has `["romance","nightlife","betting","crime"]`: no ♥ choice, no drinking scene, no Night scene at a bar or party, no beat with `bet`, `band`, `dcost`, `dirty`, `run` or `heat` (`SHIELD`).
- **Who is in town (`PRESENCE`).** A `tr` person is somewhere only through `tour:true` (on the circuit: their `sched` places them) or `trav:true` (always with you, Rory). One with neither is never in any town and is refused, unless the bible makes them a cameo.
- **Pronouns in `people.json`.** `role`, `v`, each `mood`, each `know`, `cold` and `ambition` go to the live-lines model, so `PRONOUN` reads them too: in a two-casting person's own entry a bare "his" or "her" is about them. Name them again ("Vale's own line") or leave the pronoun out.
- **Town limits (`LIMIT`).** Doha is `restraint`: no kiss and no overnight, with anyone, a partner who flew in included: talk, dinner, a hand held in a car. Toba: a kiss by the lake at most, no overnight. Havasu: no new romance; the season's last choice is among people you already love.
- **Every scene with a ♥ choice has a choice without one** (`NOHEART`). At most three ♥ choices are offered in a day.

### 5.6 Language and length

- **English, plus checked words only (`LANG`).** Every word is checked against an English word list, `tour.json` `en`, the cast's names, place names and the pack's `allow`. Any other word must be on the pack's `lang.safe`, which holds only words a native speaker has checked. There is no way around it: ask the head writer for a speaker's check, and the word is added. Never a whole line in another language; never an accent spelled out.
- **90 characters (`LEN`).** Every `cap`, `say` line, `line`, `text` and greeting: at most 90 characters, with tokens counted at their printed length. Over 80 is a warning (`LENWARN`). About 15 words: two lines on the phone. One speaker per panel. A longer thought takes two panels.
- **At most 3 people in a panel.** Aim for 2 or 3 choices: the phone's choice band holds 3 (GDD 8.3). The checker refuses more than 4.

---

## 6. The checker

### 6.1 Commands

Run from the repo root.

| Command | What it does |
|---|---|
| `node tools/pack-check.mjs src/tour/packs` | Checks every pack. Prints `ERROR` and `WARN` lines and a count. Exits 1 on any error. |
| `node tools/pack-check.mjs src/tour/packs --complete` | The same, with every pending pack's waiver made an error (§6.2). The merge gate. |
| `node tools/pack-check.mjs src/tour/packs --stats` | The same, plus pictures, lazy pictures and budget per pack. |
| `npm run test:lines` | The same as `--stats` on `src/tour/packs`. |
| `node tools/packs.mjs src/tour/packs --stats` | The compiler's picture count per pack, by kind, with dollars. Writes nothing. |

Each line reads `ERROR [CODE] <file> <json path>: <what is wrong>`. The path points into your file (`beats[3].scene[1].shot`). Fix ERRORs; read WARNs. Until the engine defines `PRO_TOUR` and `RIVALS`, two warnings may show: `WARN [LEGS] tour.json legs: not checked: PRO_TOUR not defined yet` and `WARN [RIVALRI] tr/people.json <rival>.ri: not checked: RIVALS not defined yet`. They are not yours.

`--stats` matters: every pack has a picture budget in `tour.json` (`BUDGET`). Every photographed panel is a picture. A pack over budget fails.

### 6.2 Packs not written yet: PENDING and `--complete`

- A pack the calendar names whose folder (or its `people.json`, or a town's `city.json`) does not exist yet is **pending**. Everything that points into it is summed up in one line, `WARN [PENDING] <pack>/`, not an error each. It is not yours.
- Once your folder exists, your pack is checked in full: what points from it into a pending pack is waived, nothing else.
- A card id with a pending pack's code (`pat_card_envelope` before `pat/` exists) is counted there too, like a flag.
- While any roster is pending, a person id that matches nobody is only counted in a `WARN [PENDING]` line for the file that names it, so a typo'd id (`brmn` for `bram`) slips through as a warning. A capitalised word may slip through `LANG` the same way.
- `--complete` makes every one of those an error again. The merge gate runs it. Run `node tools/pack-check.mjs <dir> --complete` on a folder holding your packs and the packs they point to when you can, and fix every error that is yours.

### 6.3 Common errors and the fix

Each line below is the checker's real output on a copy of the examples above, broken one way at a time. The path tells you where; the code tells you which rule.

**The picture**

| Output | Fix |
|---|---|
| `ERROR [SHOT] kel/lines/noa.json dates[0].scene[1].shot: every photo panel needs a shot` | Add a `shot`. Only `kiss`, `insert`, `black`, `morning`, `ring`, `vc` and `phone` panels go without. |
| `ERROR [SHOTLEN] kel/lines/omar.json beats[4].scene[0].shot: shot is 35 words: about 25 at most` | One sentence, about 25 words: who, where, doing what, what light. (Refused over 30.) |
| `ERROR [PROMPTBAN] kel/lines/noa.json dates[0].scene[0].shot: "sultry" is never in a prompt` | Say what the camera sees in plain words. Glamour is light, faces and style. |
| `ERROR [TOKEN] kel/lines/noa.json dates[0].scene[0].shot: tokens are never in a prompt` | Write the person's name in a shot, never a token. |
| `ERROR [SHAPE] kel/lines/lise.json beats[0].scene[0].pic: pic is written by the build, never by writers` | Delete `pic`, `alt` and `of`. The build writes them. |

**Words**

| Output | Fix |
|---|---|
| `ERROR [LEN] kel/lines/lise.json beats[0].scene[0].cap: 98 characters: at most 90` | Cut it, or split it across two panels. Tokens count at their printed length. |
| `WARN [LENWARN] kel/lines/lise.json beats[0].scene[0].cap: 84 characters: keep it under 80` | Allowed, but tighten it if you can. |
| `ERROR [PRONOUN] kel/lines/noa.json dates[0].scene[3].cap: "she" near Noa: use pronoun tokens for a two-casting person` | `{he:noa}`, `{him:noa}`, `{his:noa}`, or name the person again. |
| `ERROR [TOKEN] kel/lines/omar.json beats[4].scene[0].cap: {his:omar}: pronoun tokens are for two-casting people; omar has one casting` | Use the plain pronoun for a one-casting person. |
| `ERROR [LANG] kel/lines/lise.json beats[1].scene[0].say[0][1]: not English or not on kel's checked list: Saudade` | Use an English word, or ask the head writer for a native speaker's check and a place on `lang.safe`. |
| `ERROR [CRIMEME] kel/lines/omar.json beats[4].scene[0].cap: {me} only in press, results, announcer and radio lines` | Say "you". The player's name is for press, results, announcer and radio only. |
| `ERROR [CRIMEME] tr/press.json site.throw[1]: {me} is never in a line about crime: use {mynum} or {desc}` | A crime line names the player only as `{mynum}` or `{desc}`. |
| `ERROR [REALPEOPLE] kel/lines/omar.json beats[4].scene[0].cap: "Garrett" is a real rider: real riders appear only in data-built lines` | Never name a real rider. Write "the winner" or "the points leader", or use Camille and Nico. (The same line also gives a `LANG` error for the name.) |
| `ERROR [JETSKI] kel/lines/omar.json beats[4].scene[0].cap: say "ski" or "PWC" and "top qualifier", never "Jet Ski"` | "ski" or "PWC"; "qualifying", "top qualifier". |

**Romance and the line**

| Output | Fix |
|---|---|
| `ERROR [BLACK] kel/lines/noa.json dates[0].ch[0].then[1]: the night insert is followed directly by a black panel` | In a ♥ choice's `then`: at most one `kiss`, the `insert` with `night:true`, `black`, `morning`. In that order, nothing else. |
| `ERROR [LIMIT] kel/lines/noa.json dates[0]: a scene with a kiss or an overnight declares limit ("kiss" or "night")` | Add `"limit": "kiss"` or `"limit": "night"` to the beat or date. |
| `ERROR [LIMIT] kel/lines/noa.json dates[0]: no kiss on R1 (restraint week)` and `... no overnight on R1` | The town's `limit` forbids it (Doha: no kiss, no night; Toba: no night). Rewrite as talk, dinner, a hand held. |
| `ERROR [NOHEART] kel/lines/noa.json dates[0]: a scene with a ♥ choice also has a choice without one` | Add a plain choice beside the ♥ choice. |
| `ERROR [DRINK] kel/lines/noa.json dates[0].ch[1]: a ♥ choice after a drink:true choice in the same scene` | No ♥ after a drink in the same scene. The drinker says "Not tonight. Not like this." |
| `ERROR [DRINK] kel/lines/noa.json dates[0]: drinks are served only at bar` | Drinks only at the places in the town's `drink` list. |
| `ERROR [YOUNG] kel/lines/noa.json dates[0]: tavi is young: no ♥ choice, flirt, kiss or romance effect touches them` | Take the young person out of the scene, or take out the ♥ choice. |
| `ERROR [SHIELD] kel/lines/bram.json beats[2]: bram is shielded from betting and crime` | Take the shielded person out of the scene. |
| `ERROR [CRIMEFREE] kel/lines/bram.json beats[2].ch[0].fx.bet: "bet" is allowed only in a beat with k:"teo"` | In Doha, Pattaya and Toba only Teo's book beat (`k:"teo"`) may bet. Move it there, or drop it. |

**Structure**

| Output | Fix |
|---|---|
| `ERROR [VAR] kel/lines/omar.json beats[4]: var group omar_ledger must end in a catch-all with no when` | End every `var` group with a beat that has no `when`. |
| `ERROR [RESOLVE] kel/lines/bram.json beats[3]: resolution kel_res has no beat for band dnf` | The resolution has a beat for each of `win`, `pod`, `pts`, `back`, `dnf`, and a catch-all. |
| `ERROR [PART] kel/lines/omar.json beats[5].ch: a part has at most two choices` | Two at most. Put the rest in the host, or drop them. |
| `ERROR [PART] kel/lines/omar.json beats[5].ch: host kel_log and its parts can show 4 choices at once: a part may hold two only while the scene shows 3 at most` | Cut a choice, or give twins opposite `need`s (`{"b": 50}` and `{"bx": 49}`) so only one shows. |
| `ERROR [PRESENCE] tr/people.json quinn: quinn has neither tour:true nor trav:true, so is never in any town` | Add `"tour": true` (on the circuit, placed by `sched`) or `"trav": true` (always with you). |
| `ERROR [WEAR] tr/people.json nour.wear.byLeg.R6: "rain" is not an outfit in nour's wear` | Add the outfit (`"rain": "…"`) to `wear`, or fix the name or the leg id. |
| `ERROR [REFS] tr/people.json nour.refs: "refs/nour-body.jpg" is a body render` | List the face and three-quarter renders only. |
| `ERROR [LATER] kel/lines/noa.json texts[1].when.b: a postcard … its when reads flags, the calendar and the season, not "b"` | Gate the postcard on a flag your town's beats set (`kel_noa_fling`). |
| `ERROR [ENDDOCK] hav/lines/x.json beats[2].fx.cue: only the beat that fills !enddock (or a beat it cues) may cue the End of the Dock` | Cue `enddock` only at the end of the finale chain. |
| `WARN [PARTWARN] kel/lines/lise.json beats[0]: host kel_log and its parts offer 4 choices; the band holds 3, and the host's own come first` | Agree with the host's writer on 3 choices in all. |
| `ERROR [ONEFIXED] kel/lines/tavi.json beats[1]: R1 4 a holds 2 fixed items (beat kel_duel, beat tavi_rebound): one per leg, day and slot` | Make one a part of the other (`in`), or take `fixed` off it and give it a free slot. |
| `ERROR [FLAGREAD] kel/lines/omar.json beats[2].when.flag: flag "kel_teo_helps" is read but never set` | Usually a typo. Read a flag that is set, at or before this leg. |
| `WARN [FLAGUNUSED] kel/lines/lise.json beats[1].ch[0].fx.flag: flag "kel_lise_tea" is set but never read` | Read it somewhere (a `when`, a `v`, an `epi`), or do not set it. |
| `ERROR [REMEMBER] kel/lines/tavi.json beats[2].ch[0].remember: a remembered choice sets a flag that is read later` | A choice that says "Tavi will remember that." sets a flag, and a later scene reads it. |
| `ERROR [ID] kel/lines/omar.json chats[0].id: id "ships_chat" must start with omar_ or kel_` | Start the id with the owner's id or the pack code and `_`. |
| `ERROR [DUPID] kel/lines/omar.json beats[5].id: id "omar_log" is already used in kel/lines/omar.json` | Ids are unique across all packs. Rename one. |
| `ERROR [REF] kel/lines/noa.json dates[0].ch[0].then[1].insert: insert "doors" does not exist` | A misspelled id, or a thing nobody has written yet. Check the spelling; ask its owner. |
| `ERROR [SCOPE] kel/lines/omar.json beats[0].scene[0].bg: kel names a place in pack mia` | A pack names only its own places (and `tr` sets and `@role`s). Only `dock`, `epi` and the opening may name `<c>:<place>` in another pack. People are scoped the same way: Miami people come in by phone, a fly-out or the leg's `crew`. |
| `ERROR [MIN] kel/lines/omar.json greet.2.down: 2 greetings: at least 3` | The minimums are bible 0.2. Fill the pool. |

If the checker refuses something the bible or the spec plainly allows, do not bend the content to get past it. Report it to the head writer with the exact line.
