# Holeshot: Plate One. The cast and story bible

*Version 1.2, 1 December 2026: version 1 with the design review's findings applied (1.1). Two people added from Dustin's 3D models on 1 Dec 2026. Written by the head writer from decisions.md, the GDD, the research, tone and romance briefs and the engine survey, all read in full. Order of authority: **decisions.md, then the GDD, then this bible, then the briefs**, with one exception: every change listed in 0.3 is to be copied back into the GDD, and until it has been, 0.3 wins over the GDD on those points only. Where this bible changes or settles something the GDD left open, it says so in 0.3. Every person, business, boat, trophy, brand, station and series here is invented. Every number is a starting value for the season bots.*

---

## 0. How to use this bible

### 0.1 What a writer gets

Each writer is handed **one character** (or **one town's street encounters**) plus the GDD. Read, in this order:

1. **Section 1** (the rules every line obeys). It is short and it is not optional.
2. **Section 2** (the season timeline), so you know what is happening in the rest of the world on the days your person appears.
3. **Your person's entry** (sections 3 to 5), and **your town's card** if they are a local (the places, the week grid, the cultural care notes).
4. The entries of everyone listed under your person's **Ties**.

Everything you need to write the whole lines file is in the entry: who they are, where they are by the hour, how they look and talk, what they reveal as trust grows, every beat they own with its day, its choices and what each choice changes, how they react to every race result, and how they end. If something is missing, do not invent a fact that touches another character's file (a flag, a place, a date, a relationship); ask the head writer. Inside your own person's voice and texture, invent freely.

**Writing order (proof first).** Miami's L0 and L2, Doha (R1), and every traveller's beats up to the end of R1 are written first, built, played through on a phone and tuned. The other towns and legs are written after that playthrough, not alongside it, so that what it teaches (pace, panel length, how much a free slot can hold) reaches them.

### 0.2 What a lines file must contain (the GDD 11.1 minimums)

| Who | Must have |
|---|---|
| **Everyone** | `greet` pools for stages 0, 1, 2, 3 (and -1, "done with you") in each of the moods up, flat, down, cold; **four chats** (one of them `st:-1` to help the player back); `react` pools (listen, joke, and flirt if ♥); race `react` lines for win, podium, points, back, DNF and hard crash (section 1.9); an `epi` card for each ending listed. **Every panel** has a `shot` line (1.10). |
| **A Miami ♥ lead** (Ari, Marlo, Yoyi, Reese, Vale) | All of the above, plus **10 beats**, the **dark moment**, the **grand gesture**, **three dates** (Miami date plans, 1.12), **calls** (at least one per road round, `remote:true`), a **homecoming** beat set (idealised, strangers, suspicious), a **morning** panel set, a **leak** (confrontation) set and an **epilogue card** per ending. |
| **A travelling ♥** (Camille, Nico, Rory, Quinn, Lux, Nour) | Everyone's minimum, plus every beat in their arc table, the dark moment, the grand gesture, kiss and morning panels, the leak set, and their **End of the Dock** variant. |
| **A town's five locals** (one file each) | Everyone's minimum, plus the beats their entry assigns. **The hero** owns the duel. **The heart** owns the meeting, the flirt, the date, the big night (within the town's limit), **all five endings**, a **`follow` block** (used only if they follow you: greetings, two chats and race reactions for the road, and a schedule that uses only `@role` rows and travel sets) and a **`dock` panel** (used only if they meet you at Havasu). **The keeper, wire and helper** own the story beats named in their entry. The town's **resolution** (all five bands × each rival ahead or behind, every `var` group ending in a catch-all) is written by the **keeper's** writer unless the entry says otherwise. |
| **A town's street file** (`street.json` in the pack) | The street encounters listed in the town's card, each 1 to 3 panels with a choice. |

**Lines that outlive their town.** A town's files are unloaded when you leave it. The `follow` and `dock` blocks and every `epi` card are compiled into the always-loaded `epi.json`, with the people's anchors and kits they need, so a follower, a heart who meets you at Havasu and every epilogue card still work later. A `dock` or `epi` panel may name a place in another pack as `<c>:<place>`; a `follow` block may not (it uses `@role` rows and travel sets only).

### 0.3 What this bible settles or changes (read before anything else)

| # | Change or settlement | Why |
|---|---|---|
| C1 | **Hamad Jassim** becomes **Hamad**, with no surname, grandson of **Faisal** (the keeper), also with no surname. | "Hamad bin Jassim" is a famous real Qatari statesman, and "Darwish", tried in version 1, is a prominent real Qatari merchant family. Gulf family names are too easy to collide with, so neither man has one. Making the keeper the hero's grandfather also tightens Doha's story ("Hamad's grandfather's story"). |
| C2 | **Joy Bautista** becomes **Joy Lacsamana**. | Raul Bautista is a GTA VI character (the fence, GDD 1.4). |
| C3 | **Reese Batista** becomes **Reese Amador**. | Batista is the surname of the Cuban dictator, a loaded name in a Cuban-American family's Miami; it is also one letter from the fenced Bautista. |
| C4 | **Mee Thongdee** is a woman. | The GDD gave no gender; an Isan woman mechanic writes against type, and she arranges the blessing without touching the monk. |
| C5 | Győr's sixth place is **Gergő's factory gate**. The storm hold plays in the **`box` travel set** (your container workshop abroad, C18) with a storm variant. | The GDD listed "the hauler" as a Győr place, but the hauler is a travel set, and it exists only on US legs. |
| C6 | **Nico at Daytona.** The engine cannot make Nico skip moto 1. The surf scare plays in **Friday practice** (he falls in the shore break; Jordan pulls him from a rip), and moto 1's scene has variants keyed to where Nico actually finished. Never write that he did not start. | Never contradict the water. |
| C7 | **No overnight beats at all in Doha or Toba**, with anyone (locals, travellers, Miami partners who fly in). Doha: talk, dinner, a hand held in a car. Toba: a kiss by the lake at most. | The GDD barred overnights with locals; the laws (research 6) apply to everyone, and one rule is easier to keep. |
| C8 | **Hap's hidden thing** is **Boyd's 1987 ledger**, sealed in the foam of *the Heron*, a **runabout race hull** (a sit-down GP hull, the kind you race) that Hap built in 1994. Restoring the Heron as your spare is how you find it. It becomes a Havasu evidence card. Hap's arc is called **The Heron**. | The arc needed a payload that is evidence, not product, and that ties to the restored spare. A stand-up hull could not be a spare for GP racing. Version 1's arc name, "Square Grouper", is a real documentary title and slang for marijuana bales. |
| C9 | **Lux and Yoyi** grew up three blocks apart in Hialeah; Lux's first hit used a hook Yoyi made at seventeen, uncredited. | Ties the music arc's two leads and gives Yoyi's grand gesture ("Yoyi's name first on the record") its wound. |
| C10 | **Chela runs a dime book** on your motos at the coffee window. | The comic mirror of Boyd's book, and the GDD's "the elders run a book on your motos" needed a face. |
| C11 | **Sacha** (Doha's heart) is a scrutineer: the week includes a **recusal** beat in which Sacha hands your tech to a colleague. Romance never advances while Sacha could judge your ski. | The leverage rule. |
| C12 | **Cayman's week** is laid out in 5.3 (race on Easter Monday, no moto 1, the set piece on Easter Sunday night; **the Easter camp is Sunday morning**, not Saturday). The course ride is one full lap, and there is no qualifying: the standings set the start order. | The GDD said only "shifts a day". Easter Sunday 2027 is 28 March. Two laps of a 2:40 course is too long for one slot. One moto is a departure from decision 2 (0.4 #5). |
| C13 | The **home round's storm**: Quilla forms Monday, brushes Miami on Thursday night, and racing runs Saturday and Sunday. Full grid in 4.20. | The GDD named the beats but not the days. |
| C14 | **Departure scenes** ("Who drives you to the airport?") play on a Miami leg's last afternoon, as the GDD says, with two exceptions: **L0**, whose departure plays the morning after the Thursday-night run (Fri 6 Nov), and **L2**, whose last evening is Noche Buena: its departure plays after the gap panel, on the morning of Sun 10 Jan. | L0 ends on the run; L2 ends on Christmas Eve. |
| C15 | **Designed castings** for the "everyone" setting are fixed in 1.3: 8 women and 8 men (10 women and 8 men since C27 and C28). | GDD 5.4 asks for half and half. |
| C16 | New rule keys and effect keys this bible uses beyond the GDD are listed in 1.14 for the engineers. | So writers and engineers use the same words. |
| C17 | **Round 1 moves a week: Doha is Mon 23 – Sun 29 Nov 2026.** The gap after L0 becomes seventeen days and the gap after Doha three weeks. | The real Doha round was listed for 19–21 Nov 2026 and cancelled; the old dates sat on it. |
| C18 | **A new travel set, `box`:** your shipping container opened up as a workshop at the paddock's edge, used on every race leg abroad (R1, R2, R3, R5, R6, R7). **The hauler exists only on US legs** (R4, R9). Rory sleeps in whichever you have. | The GDD gives the hauler to the US only, but version 1 put Rory, the storm hold and other scenes in it abroad. |
| C19 | **Schedules match on anchor hours,** and specific rows beat general ones (1.11). Every schedule in this bible is written to that rule. | Under "first overlapping row wins", broad rows hid Rory, Yanet, Ronny, Nadège, Vos, Boyd, Rafael and others from their own scenes. |
| C20 | **Shared slots.** Where two entries placed a scene in the same fixed slot, one beat now hosts it and the other person's part plays inside it, with one choice set; the two big parties (L4 and R5) are **hubs** (1.11). Several beats moved; each entry gives its new slot. | One slot is one choice (GDD 4.1). |
| C21 | **`crime:false` towns** (Doha, Pattaya, Toba) allow Boyd's book in one form only: Teo's beats, written in the town's pack (1.4). | Version 1's betting scenes could be placed in no pack. |
| C22 | **Ages:** Nadège is 50, Lionel 64, Varga Lili 21 (the U23 class). | Their backstories did not fit their ages, and Lili read young. |
| C23 | **Names and looks:** the marina is "the marina in Coconut Grove" (Dinner Key Marina is a real city marina); Teo is from Valparaíso, Chile (not Colón); Jody is the East End safety diver (not a marshal); Lionel loses the public-defender past and the two phones; Boyd dresses Old Florida (a fishing shirt), not linen and a blazer; Jordan, Nico and Ruth's wardrobe lines change (3.2, 5.4, 5.7). | Real places in crime roles, stereotypes, fenced echoes, and the photo rules. |
| C24 | **Arcs retimed:** Rory's dark moment always fires and his grand gesture moves to the home round; Quinn waits until R9 and burns the drive on R9 Thursday evening; Lux follows you at L7 if you have played a show; the Havasu grand gestures and calls play on the walk along the shore, before the dock; Saturday's Havasu moto runs on the morning glass; Nico's fear rounds match the water. | Each was unreachable, too late, or contradicted the numbers in version 1. |
| C25 | **Story parts** have one table (2.10): each part gives +0.005 on one axis or cuts wear by 25%, inside the one cap. | Parts did nothing in pro mode. |
| C26 | **Miami gets a club, Floodgate,** for Lux's home show and your club shows. | Decision 9 asks for club shows, and the home show had no venue. |
| C27 | **Nour Wassef** (`nour`, 3.8) joins the touring pack: a ♥ lead, the tour broadcast's trackside host (the grid walk, the scrums, the press conference). Her woman casting's anchor is made from Dustin's 3D model's renders. Dark moment R5 (Olbia's riser), grand gesture R9 (Havasu's riser: the mic). The castings balance is in C28. | Dustin asked for his 3D models to be used in the game (1 Dec 2026). |
| C28 | **Vale Sabbagh** (`vale`, 4.16) joins Miami: a ♥ lead with the showmance arc, Lumen Eyewear's campaign face. Her woman casting's anchor is made from Dustin's 3D model's renders. Dark moment R5 (the double, at Olbia's cove), grand gesture R8 (pulling the plug at Lumen's launch). With C27 the designed castings become **10 women and 8 men** (1.3). **Proposed for Dustin:** flip one existing role's designed casting from woman to man, which gives 9 and 9: Quinn is proposed (it also keeps the two media leads apart in "everyone" mode); Dian, whose man casting is already written, is the other candidate. | The same. |

### 0.4 Open questions for Dustin (none of them block writing)

1. Is "Holeshot: Plate One" the title, and are the invented trophy and series names fine? (GDD 11.3.)
2. Chela's dime book: fine to have the grandmother run a small, legal-in-spirit domino-table book? (We play it as comedy; no real money law is described.)
3. Hap's death between Havasu and Christmas: in or out? (If out, the epilogue's dawn panel becomes Hap at the tiller.)
4. Every invented name needs a real-name and trademark search before it ships (list in 7.3). **Does the launch wait for that search, and for the speakers' checks of every non-English word (Thai, Batak, Indonesian, Arabic, Hungarian, Sardinian, Kreyòl)?** Until Dustin answers, every name in 7.3 is marked pending, and the checker refuses any non-English word that is not on its town's checked list (1.7).
5. **Cayman has one moto** (the real Jet Around Cayman is one endurance lap), but decision 2 says every weekend has two. Default as written: one moto, points and purse from it. If Dustin wants two: moto 1 becomes a short **Seven Mile sprint** on Saturday afternoon (a closed course off the beach, which the racing side would have to build), moto 2 is the Island Run on Monday, and Saturday evening's hospitality becomes the press scrum. Writers: write nothing that says "the only moto" or depends on there being no Saturday race.
6. **Havasu has no fling**, but decision 8 says a fling in every town. The reason: Havasu is the reunion, where everyone you already love is in one paddock and the season's last choice is made among them (6.2). A new fling there has no week to play out, and it would compete with the End of the Dock instead of feeding it. Dustin to confirm.
7. **The default racing name is Dustin's own.** No line about a throw, a run, a review, the case or being Pinched may carry `{me}` or `{mylast}` (1.2); they use `{mynum}` or `{desc}`. Dustin to confirm he is happy with his name in the clean press and results lines.
8. **The one cap.** The GDD caps story effects on the ski at ±0.02 **in total** per moto; the tech spec reads it as ±0.02 per axis (top, turn, launch), which allows three times as much. This bible assumes **±0.02 in total across the axes** until Dustin decides.

---

## 1. Rules every line obeys

### 1.1 Packs, ids and names

| Pack code | What | People | Places |
|---|---|---|---|
| `tr` | The touring pack: who travels | Camille, Nico, Rory, Quinn, Marisa, Lux, Teo, Nour | The 13 travel sets (1.11) |
| `mia` | Miami, home base (also the home round, R8) | 18 (13 with arcs, 4 supporting, 1 cameo) | 11 places, 3 trip sets, 1 fallback venue |
| `doh` | Doha, round 1 | 5 | 6 |
| `pat` | Pattaya (Jomtien), round 2 | 5 | 6 |
| `cay` | Grand Cayman, round 3 | 5 | 6 |
| `dab` | Daytona Beach, round 4 | 5 | 6 |
| `olb` | Olbia, round 5 | 5 + 1 cameo | 6 |
| `gyr` | Győr, round 6 | 5 | 6 |
| `tob` | Lake Toba (Balige), round 7 | 5 | 6 |
| `hav` | Lake Havasu, round 9 (the finals) | 4 + 1 cameo | 6 |

`tour.json` is not a pack; it holds the calendar, roles, sets, sponsors and the picture look.

**Id rules** (the checker enforces all of them; from engine survey 3.6):

| Thing | Rule |
|---|---|
| Pack code | `^[a-z]{2,3}$` |
| Person id | `^[a-z][a-z0-9]{1,9}$`, unique across **all** packs. Never a real rider's name or id. **Reserved and refused:** `vanjae`, `vaylon`, `deven`, `garrett`, `tory`, `andre`, `jj`, `gj`, `chris`, `dustin`, `ramgeet`, `loftin`, `mclean`, `macclugage`, `charrier`, and `you`, `me`, `player`. |
| Place id | `^[a-z][a-z0-9]{1,9}$`, unique within its pack, never a travel-set id (1.11) and never a person id. |
| Line id | `^[a-z0-9_]+$`, starts with the person's id (`ari_c_seagrass`), unique across all packs. A town's street lines start with the pack code (`doh_st_falcon`). |
| Flag | Starts with a pack code and `_` (`mia_roof_paid`, `doh_card_hamad`), or with a `tr` person's id and `_` (`camille_back_kept`, `quinn_buried`). Season-wide flags use `tr_` (`tr_side_brito`). The registry is 7.2. |
| Picture key | `^[a-z0-9-]{3,24}$`, pack code first (`mia-reese-w-flat`). Writers never write keys; the build makes them. |
| Event in `S.pend` | `name:arg`, split at the first `:` only. |

**Names said aloud.** The town, its country and its natural landmarks may be named (each pack's `allow`). Real businesses, venues, hotels, events, organisations, sanctioning bodies, manufacturers, agencies and people may not (`deny`, plus the shared list). Neighbourhoods may be named for Miami: Hialeah, Westchester, Calle Ocho, Brickell, Virginia Key, Coconut Grove, Haulover, Homestead, Key Largo. **Do not write "Dinner Key"**: its marina is a real city-run marina, and ours is a scene of crime; say "the marina in Coconut Grove". **Do not write "Little Havana", "Little Haiti", "Ocean Beach" or "Starfish Island"** (real or not, they collide with the fence's district list); say "Calle Ocho" and name streets instead.

### 1.2 Tokens

**Pronoun tokens for anyone with two castings** (every ♥ role: Camille, Nico, Rory, Quinn, Lux, Nour, Ari, Marlo, Yoyi, Reese, Vale, Sacha, Nok, Jody, Jordan, Andrea, Alex, Dian). The checker refuses a raw gendered pronoun or noun about a two-casting person **in any line by anyone**. Write:

| Token | Becomes |
|---|---|
| `{he:k}` / `{He:k}` | he / she |
| `{him:k}` | him / her |
| `{his:k}` | his / her |
| `{hers:k}` | his / hers |
| `{himself:k}` | himself / herself |
| `{man:k}` | man / woman |
| `{son:k}` | son / daughter |
| `{brother:k}` | brother / sister |
| `{king:k}` | king / queen |
| `{mr:k}` | Mr / Ms (rare: hotel staff, officials) |
| `{nephew:k}` | nephew / niece (Andrea is Aurelio's; Jordan is Hollins's) |

Avoid "boy", "girl", "kid" and "lady" for any romanceable adult (they read young or dated). "Kid" is fine for the player from Hap and Chela, who are both over 75. **Endearments for the player must not gender them** in any language: no mijo/mija, niño/niña, papi/mami, chico/chica, bro/sis, man/girl. Use corazón, mi vida, mi cielo, cariño, mon cœur, "kid", "boss", the plate number. People with one casting use ordinary pronouns.

**Player tokens.** The player has **no pronouns**: every line says "you". The name appears **only** in press, results, announcer and radio lines:

| Token | Becomes | Example |
|---|---|---|
| `{me}` | the racing name, "Dustin Charrier" by default | "{me} takes the Pearl Cup." |
| `{mylast}` | the surname | "Charrier's done." |
| `{mynum}` | the plate number | Ronny calls you "{mynum}!" |
| `{desc}` | the hull description, from the livery | "a {desc}" reads "blue-and-yellow ski, 40 on the hood" |

**Crime lines never contain `{me}` or `{mylast}`.** The default racing name is Dustin Charrier, a real person, so no line about a throw, a stewards' review, a run, a description, heat, the case, a raid or being Pinched may print it: those lines say `{mynum}` ("Number 40") or `{desc}` ("the blue-and-yellow ski"). Tag such lines with their conduct (`throwreview`, `run`, `pinched`, `case`) and the checker refuses `{me}` and `{mylast}` in any tagged line, in any headline pool with a crime tag, and in every radio line keyed on heat or the description.

**Romance lines never contain `{me}` or `{mylast}`.** Nobody who loves you calls you by your racing name in a love scene. (Rory and Ronny may call you by `{mynum}` in the pits; Nico calls you "privateer", later "Plate"; Camille calls you "the American" until respect 40, then nothing at all, which is the compliment.)

### 1.3 Castings (who catches your eye)

Every romanceable role has **two castings**, a man and a woman, sharing one name, one history, one arc and the same lines; each has its own anchor portrait (`-m-` and `-w-` keys). "Men" casts every role as a man, "women" as a woman, "everyone" uses the **designed casting** below. A role's casting **locks the first time you meet them**. Every romanceable person is written as attracted to "you", whoever you are.

| Pack | Role | Designed casting | | Pack | Role | Designed casting |
|---|---|---|---|---|---|---|
| mia | Ari | man | | doh | Sacha | man |
| mia | Marlo | woman | | pat | Nok | woman |
| mia | Yoyi | man | | cay | Jody | man |
| mia | Reese | woman | | dab | Jordan | woman |
| mia | Vale | woman (designed from Dustin's model) | | olb | Andrea | man |
| tr | Camille | woman | | gyr | Alex | man |
| tr | Nico | man | | tob | Dian | woman |
| tr | Rory | man | | | | |
| tr | Quinn | woman | | | | |
| tr | Lux | woman | | | | |
| tr | Nour | woman (designed from Dustin's model) | | | **Total** | **10 women, 8 men** |

Nour and Vale (C27, C28) make it 10 women and 8 men until Dustin decides C28's proposal (one existing role flipped from woman to man, Quinn proposed, for 9 and 9).

**In this bible's prose**, a two-casting person is described with their designed casting's pronouns, for readability. **In lines, always tokens.**

**Writing two castings.** Nothing in a scene may depend on the body: no "she's taller than you", no clothing that only fits one casting, no line about being a man or a woman. Wardrobe given as "Both:" is shared; "Woman:" and "Man:" lines are body and hair only. Family relations go through tokens (`{son:nico}`).

**Castings in pictures.** Every panel with a two-casting person is pictured once per casting. A casting's chain of panels starts from **its own establishing shot**, made from that casting's anchor; it is never an edit of the designed casting's picture, which would keep the wrong face. Until the picture for the casting in play exists, the panel shows the place photograph with face chips, never the other casting's picture (tech S10).

### 1.4 Ages and the content line

- **Everyone is an adult.** Anyone romanceable is **25 or older**, with the age in `people.json` and in every portrait prompt. The youngest people in the game: Ronny (22), Tan (23), Hamad (24), Varga Lili (21, Győr, an adult U23 racer, kept out of romance, nightlife, betting and crime anyway). None of them is romanceable, and none of them is ever written as flirted with. Nothing about anyone may read young: no "kid", "girl" or "boy" for them, no schoolwork, no parent deciding for them on screen.
- **In:** crime as stakes and consequence (**who and why, never how**); violence threatened, then a cut, then the aftermath; profanity; drinking and "product" as an economy (US legs only); gambling with game money; kisses, heat, tension, implication; nights that cut to black and resume the next morning; satire of invented types, aimed up.
- **Out:** explicit sex in words or pictures; nudity, lingerie, sexualised framing, a bed as the subject; anything that reads young; romance while either person is impaired ("Not tonight. Not like this." is the line); romance while either holds leverage over the other (**the leverage rule**: Boyd, Teo, Brito, Kerr, Hollins, every law officer, and every race official with power over your result are never romanceable unless they have recused themselves from your result first; Quinn's romance is locked while she holds unburied footage of you; Sacha, a scrutineer, recuses before anything moves; Jody is a safety diver, not an official, and has no say over your result); sexual violence, even off screen; gore; torture; killing police or bystanders as play; **people as cargo**; real-world methods (weapons, drugs, laundering steps, routes, defeating immobilisers, police tactics); slurs; a villain defined by ethnicity, religion or nation; real people; real agencies, businesses, hotels, venues or logos; **drugs or smuggling in any plot set in Qatar, Thailand or Indonesia**; royal characters or references in Thailand; ruling-family surnames in the Gulf; any ferry-in-danger plot at Toba; recent real disasters as plot.
- **Crime in the `crime:false` towns** (Doha, Pattaya, Toba). The checker refuses runs, heat, light bars, patrols, any drugs or smuggling wording, and dirty money earned from runs. Boyd's book is the one crime here, and it appears in one form only: **a beat with `k:"teo"`, written in the town's own pack** (by the writer the town card names), which alone may open a `bet`, a throw `band`, or a choice that costs or pays dirty money (`dcost`, `dirty`). Its flags take the town's pack code (`doh_bet`). No local ever offers, takes, places or approves of a bet; a local may be in the room, and may disapprove. A beat about the envelopes that offers you nothing (Dian's photographs at Toba) is not betting and needs no `k:"teo"`.
- **Drink and romance:** in any scene where drinks are offered, a ♥ choice later in that scene or that night is offered only if the player chose not to drink (a per-scene `sober` flag), and a character who has been drinking says "Not tonight. Not like this." and means it warmly.
- **The cut to black** has four panels: the threshold choice (lean in, stop, or say the true thing first; they can say no), their face close to the lens, a detail insert (a hand on a door frame, a phone face down and buzzing, the bay lights going out), **black with one line**, then the morning (two coffees, both people dressed, a kitchen, balcony or dock). The **insert** is the panel marked `night:true`: it is the one directly before the black panel, so the checker's rule (a `night` panel, then black, then morning) holds. The threshold and the face come before it and carry no `night` mark.
- **Crime, written:** "Boyd doesn't say what's in the crate. You don't ask." "Rory has it fixed before you finish the sentence." Insert shots of the bag, the seal, the cut line; never the method.
- **Violence, written:** the moment before and the aftermath. A muzzle flash on a wall, a holed hull, blue light on rain-dark concrete. Nobody in this season is killed on screen, and the player kills no one.
- **The 988 line.** Live lines keep the crisis-line exception (GDD 11.1). Writers never write self-harm.

### 1.5 The real roster

The nine real riders (and Dustin's own name when the player keeps the default) race and appear **only** in the timing strip, results, standings, the weekend card and ticker lines **built from data**. No line in any pack names them, quotes them, describes them, gives them an opinion, a mood, an injury, a bet or a rumour. If a real rider wins a weekend or leads the standings, write **"the points leader"**, **"the winner"** or **"whoever's on top"** and carry on with your rivals. A podium with a real rider on it is shot as trophy, crowd and champagne with no faces. Bands and bets name only you, Camille or Nico.

### 1.6 The fence

Never write, name, echo or describe the game as "like" any of: Grand Theft Auto, GTA, Vice City, Leonida, Rockstar, Liberty City, San Andreas, Los Santos, any "Vice ___" or "___ City" title, Miami Vice, Scarface, Hotline Miami. No character, place, business, brand, station, mission or plot from tone-brief 5, including **Vance, Lance, Vercetti, Tommy (as a Miami crime figure), Rosenberg, Forelli, Diaz, Umberto, Mercedes, Avery, Kent Paul, Phil Cassidy, Jason Duval, Lucia, Cal, Boobie, Dre'Quan, Real Dimez, Raul Bautista, Brian Heder**; Malibu Club, Pole Position (so qualifying is never "pole position"; it is **qualifying** and the fastest is **"top qualifier"**; "pole" alone is fine as the start slot), Jack of Hearts, The Vault, Seashark, Sprunk, Lifeinvader, Bleeter, Weazel, Pay 'n' Spray, and every GTA radio station. No "WASTED", "BUSTED", "Mission Passed", rows of stars, or a couple on the run as a frame. Ours: **blue light bars**, the **bust gauge**, result cards **Made it, Lost them, Cargo gone, Pinched**. Say **"ski"** or **"PWC"**, never "Jet Ski". Nobody says "Bonnie and Clyde".

### 1.7 How people talk

- **Pros talk like pros:** short, dry, specific. Slang that reads as real: holeshot, moto, the overall, rail it, stuff the nose, chine walk, porpoising, hooked, blew out, cavitating, turtled, hydrolocked, pinned, WFO, dialed, loose, arm pump, holder, sandbagger, privateer, factory ride, contingency, decals, claim, protest, teardown, impound, sponsons, ride plate, grate, trim. "Buoy" is "BOO-ee" to Americans and "boy" to everyone else; nobody explains it.
- **Fear at the first turn is real.** No fearless heroes, no "everyone loves you", no podium girls, no millions in prize money.
- **Captions and spoken lines:** at most **90 characters** (about 15 words; the checker warns at 80), which is two lines in the caption band on the phone. One speaker per panel. If a thought needs more, it needs another panel. Open cold, in the middle of the moment.
- **Languages:** a word of the person's language where it is natural and checked (each town card's care notes list what is safe). The checker **refuses** any non-English word that is not on its town's `lang.safe` list; a writer who wants another word asks for a speaker's check first, and the head writer adds it to the list. Never a whole line in a language we haven't had checked; never an accent spelled phonetically.
- **Choices that will be remembered say so:** "Boyd will remember that." Then the game keeps the promise.
- **Every scene with a ♥ choice has a choice without one.** At most three heart choices are offered in a day.

### 1.8 Stages, moods, greetings

- **Stage** (from city.js `stage`): trust under 20 is **-1** ("done with you"); otherwise bond under 15 is **0**, under 35 is **1**, under 60 is **2**, 60+ is **3**.
- **Moods:** up, flat, down, **cold** (new: contempt, anger, shut). Each person's portrait exists in all four.
- **Greeting pools:** `greet[stage][mood]`, at least 3 lines each (stage 3 up and flat: 5), plus `{x, at, when}` lines that only fit one place or condition. Every pool keeps at least one plain line. A greeting is one panel with the menu on it: chats, listen, joke, flirt (♥ only, gated), treat, make amends.
- **The four chats** per person: one about their work, one about their past (opens a trust reveal), one about you or the season, and one `st:-1` chat to come back from "done with you". Two unused chats show as things to say; one chat a day per person.

### 1.9 Race results and how they land

Every person has `react` lines for the weekend result, chosen in this order: **hard crash** (two or more rescues that each followed contact or a hard landing, or a DNF from such a rescue; a rescue after a plain spin or a missed buoy does not count, so the med tent and the worry calls do not fire just because the ski was reset), **DNF**, **win**, **podium** (2nd-3rd), **points** (4th-8th), **back** (9th-12th). Within a band, a person with a stake in a rival also has `ahead:{camille|nico}` and `behind:{...}` variants. The season bots report how often a hard crash happens; if it is more than about one weekend in five, the definition is tightened before the lines are tuned.

**Scenes between the motos.** A scene that plays after moto 1 and before moto 2 may read moto 1, and only moto 1: the `between` beat in the pits, Saturday's press scrum, and Saturday-night beats. Their conditions are `m1` (your moto 1 place), `contact` (contact logged with a rival in moto 1), `mahead` / `mbehind` (ahead of or behind a rival in moto 1), `rm1` (a rival's moto 1 place in a range: `{nico:[7,12]}`) and `rdnf1` (a rival did not finish moto 1). Weekend results (`res`, `ahead`, `behind`) stay in Sunday's scenes and later. Effects come from the **danger stance** table (GDD 5.4), applied automatically; write the words to match the person's `dz`:

| dz | Win | Podium | Points | DNF | Hard crash |
|---|---|---|---|---|---|
| **fear** | relief, bond +2 | relief | nothing to say | comfort, bond +3 | worry +25 and **a call** |
| **thrill** | spark +10, wants to celebrate | spark +6 | flat | nothing | spark +8 if you're all right |
| **proud** | bond +5, tells people | bond +4 | bond +1, "next week" | comfort, bond +3 | bond +6, **comes to the med tent** |
| **cold** | spark +12, possessive pride | spark +6 | spark -4, disappointed | spark -8 | spark -10, absent |

**The adrenaline window:** for 6 hours after a race or a chase, spark gains are ×1.5 and some beats are offered only then (`adr`).

**Miami hears about a road result** by phone: the Sunday-night call round. Each Miami person with a phone line writes at least one `remote:true` reaction per band.

### 1.10 Photographs

- **Portrait prompt template** (GDD 8.5): *"3:4 photograph, [tour look]. [Name], an invented [age]-year-old [description], [look], wearing [wardrobe]."* Then the guard clause, which is sent on every portrait and panel: *"Everyone in the picture is an invented adult (romance characters 25 or older), fully clothed, and nothing in it is sexual or suggestive. Not a real person and not a lookalike of anyone. No brand names, logos, licence plates, police insignia or readable text. Nobody stands where the camera is."*
- **The Look lines in this bible are written to be pasted into that template.** "Hot" in decisions.md means **glamorous**: good light, strong faces, style, confidence. Never: sexy, sultry, seductive, lingerie, nude, wet, curves, bikini close-up, blood, gore, corpse, wound, a real person's or business's name, "in the style of". Swimwear is always a rash guard, wetsuit, or a shirt over it.
- **Ethnicity and skin** are stated plainly in Look so the face holds across pictures; they are description, never character.
- **No text, logos or insignia** in any picture: race suits and uniforms have **blank panels**.
- **The player never appears**, not even hands; the ski appears only as bare handlebars in point-of-view shots.
- **Places:** the town is real, so its landscape, light and architecture are right; every business, sign, vehicle, uniform and foreground person is invented; hulls plain and unbranded. **Place descriptions in this bible have no people in focus.**
- **Every panel has a `shot`:** one plain sentence, written by the panel's writer, saying what the picture shows: who is in frame, where, doing what, in what light ("Faisal pours gahwa under the yard's awning, Anil beside him, late afternoon"). **The picture is made from `shot`** (with the place, the people and the light), never from the caption or the spoken line, and its key is made from the panel's id, its place, its people, its `shot` and its light. So a typo fix, a reworded caption or a corrected speaker never remakes or re-bills a picture. Change `shot` only when the picture itself should change. A `shot` follows the same rules as a portrait's Look: no brand, no readable text, nothing from the "Never" list above.
- **Kits:** a person's conversation picture, **one per schedule row** (rows at the same place in the same light share one), in **one light** (the light of that row's hours: a row that covers 08:00 or 13:00 is day, one that covers 18:00 or 22:00 is night; a row covering both takes the light of its first anchor hour), as a **flat kit plus one mood edit** (`up`); other moods show the flat kit with the mood's face chip. **Travellers** (everyone in `tr`, and a town heart while following you) have kits only at `@pits` and the travel sets, never per town; elsewhere they appear as a face chip over the place photo.
- **Phone calls** from anyone without a video-call portrait (everyone except the ♥ roles) play as the ring panel and then the caller's anchor portrait in the call's mood. No new picture is made for a call.

### 1.11 Schedules, slots and roles

- **Slots:** Morning (08:00), Afternoon (13:00), Evening (18:00), Night (22:00). Schedules are written in hours underneath.
- **A schedule row** is `[place, from, to, rule]`. The place is one of the pack's places, an `@role`, a travel set, or `<c>:<place>` for a place in another pack (`mia:casa`). Hours run 0 to 24 (`22, 26` means 22:00 to 02:00) and a row runs from its first hour up to, **not including**, its last. Rule keys: `wd:[days of the leg]`; `d:[mod, rem]` counted from arrival; **`dow:[0-6]`** (0 is Sunday, new); `leg` (new): leg ids (`L0 R1 L2 R2 L4 R3 R4 L7 R5 R6 R7 R8 R9`) and/or the groups **`home`** (every leg in Miami: L0 L2 L4 L7 R8), **`road`** (every race leg away from Miami: R1–R7 and R9), **`abroad`** (R1 R2 R3 R5 R6 R7) and **`usroad`** (R4 R9); `when:{...}` (folk vocabulary).
- **How a row matches (the anchor rule).** A row puts the person at its place in a slot when its hours **cover the slot's anchor hour**: 08:00 for Morning, 13:00 for Afternoon, 18:00 for Evening, 22:00 for Night. If several rows match, a row with any rule key (`leg`, `wd`, `d`, `dow`, `when`) beats a row with none; among rows of the same kind, the first listed wins. So list a person's special rows (race days, one leg, one weekday) **above** their everyday rows. A row that can never match (it covers no anchor hour, or a row above always wins first) is a mistake, and the checker warns about it. Hours inside a slot (a 06:00 swim) are texture for the lines, not schedule rows. A person with no matching row is unavailable (at work, asleep, on the phone).
- **Roles** (every town declares all of them; `@role` resolves in any town): `stay` (where you sleep: the lodging set you chose; on US road legs it may be the hauler), `pits` (the venue), `eat`, `bar`, `beach`, `water`, `work`, `party`.
- **Travel sets** (pack `tr`, made once for the whole tour; ids reserved): `gate` (an airport gate), `plane` (a plane window), `crewmotel`, `teamhotel`, `niceplace`, `hallway` (a hotel hallway), `hauler` (the race hauler, **US legs only**, with storm and night variants), **`box`** (your shipping container opened up as a workshop at the paddock's edge, **every race leg abroad**, with storm and night variants), `truckcab`, `meeting` (the riders' meeting tent), `techbay`, `pontoon` (the start pontoon), `medtent`.
- **Race-week slots** are fixed by GDD 4.2: a person's beats that sit on a fixed slot must say which one (for example "R4 wd5 Afternoon, practice").
- **Shared slots: hosts and parts.** One slot is one session and one choice (GDD 4.1), so **no two beats with choices sit in the same fixed slot**. Where two people belong in the same scene, one beat is the **host** and the other person's beat is a **part** of it (`in:"<host id>"` in the guest's file): the guest's writer writes their panels (as `var` panels on the guest's flags) and their choices, and the host's writer merges them into the host's **single choice set** (at most four choices on screen; where the host has no choices of its own, the guest's choices are the set). A part keeps its id, so it counts toward its person's minimums, and it never plays on its own. The entries below say "part of `<host>`" wherever this applies.
- **Hubs.** A big night with many people (the L4 yacht party, the R5 party on the *Lantern*) is a **hub** that spans the **Evening and Night** slots: an opening of one to three panels that everyone sees, then a short menu of conversations, and you have **one conversation in each slot**, so at most two, and never two choices in one slot. Each conversation is its owner's beat with its own choice. A conversation you miss either never happens or, where the entry says so, reaches you later as a text (texts take no slot).

### 1.12 Date plans

**Miami (six plans; each one used for the first time with someone gives spark +6, a repeat +2):**

| Plan id | What | Where | Slot | Cost | Energy |
|---|---|---|---|---|---|
| `stilts` | Stiltsville at sunset, by boat, engines off among the stilt houses | trip set `stilts` | Evening | $80 fuel | -10 |
| `colada` | Colada and pastelitos at the coffee window, then a walk down Calle Ocho | `window` | Morning | $12 | -5 |
| `sandbar` | The Sunday sandbar raft-up inside Haulover (daylight, legal, witnesses) | `dock` | Afternoon | $40 | -15 |
| `fishhouse` | Dinner at the fish house by the river yard gate, freighters loading across the water | `riveryard` | Evening | $70 | -5 |
| `rooftop` | A drink on a Brickell rooftop above the bay (the bar in Vos's tower; Vos may be there) | `tower` | Night | $140 | -10 |
| `rockpit` | Dawn laps at the rock pit, two skis, legal water, nobody else up | trip set `rockpit` | Morning | $0 | -20 |

Each Miami ♥ lead writes **three** dates on three different plans, chosen in their entry. Each town's heart has the one or two plans in the town card.

### 1.13 Jealousy and confrontations, by style

Every ♥ person's `leak` set follows their `style` (GDD 5.4; romance brief 6.2):

| Style | Who | Jealousy | At a leak or jealousy 65 |
|---|---|---|---|
| **secure** (×0.7) | Rory, Quinn, Ari, Reese, Sacha, Jody | slow | A calm question first ("Okay. Then tell me."); forgives a confession more often than not |
| **anxious** (×1.5, fades at half speed) | Nico, Yoyi, Andrea | fast | Needs more contact; may fly out unannounced ("Look up."); asks to see your phone |
| **avoidant** (×1.0) | Marlo, Nok, Alex, Nour | steady | Withdraws: bond drops instead of a fight; an ultimatum pushes them further away |
| **volatile** (×1.3) | Camille, Lux, Jordan, Dian, Vale | spiky | Confronts you at once; making up adds spark +8 |

The four choices are always **Confess** (cheapest), **Lie** (odds 0.3 + 0.05 × Charm + 0.004 × trust), **Blame the moment** (a kiss only) and **Walk out**. Checking a phone is written as a failure of trust, never as cute.

### 1.14 Vocabulary for engineers (beyond folk.js and the GDD)

New **rule keys** in schedules: `dow`, `leg` (with the groups `home`, `road`, `abroad`, `usroad`), and the anchor rule (1.11). New **conditions** this bible uses: `leg`, `dow`, `card` (holds a Havasu card), `side`, `bars` (light bars at least n), `case`, `fol` (followers at least n), `mrep` (music rep at least n), `roofp` (roof money paid at least $n), `stand` (standings place at most n), `quinnhold` (Quinn holds footage of you), `shows` (you have played at least n shows), and for scenes between the motos `m1`, `contact`, `mahead`, `mbehind`, **`rm1`** (`{nico:[lo,hi]}`, a rival's moto 1 place) and **`rdnf1`** (a rival's moto 1 DNF) (1.9), plus the romance brief 11.1 list. New **beat and panel keys:** `shot` (what the picture shows, 1.10), `in` (a part of a host beat, 1.11), `hub` (a hub beat, 1.11), and the `follow` and `dock` blocks (0.2). **Engine-set flags** (`CODEFLAGS`): `mia_vos_clean` (set at R8 wd1 if VOS was never signed, or was signed and no Vos wash was ever used), `tr_case_tip` (set by the beats listed in 7.2), **`mia_vale_breach`** (Vale's contract hook, 4.16: a breach of the Lumen couple deal while `mia_vale_deal` holds) and **`tr_boyd_fell`** (set when `hav_bag` resolves with Brito's or Kerr's side and the sting lands, 3.8). New **conditions** for Nour (3.8): **`luckk`** (who was kissed for luck this weekend: an id, or `null`), **`podk`** (who came up for Champagne this weekend: an id, or `null`) and **`romnx`** (at most n people have a claim on you). New **people.json key:** **`wait.unless`** (a condition under which the person's `wait` is skipped, checked again on arrival at R9; Vale, 4.16). Nour's and Vale's new **effects**: **`jlall`** (jealousy +n, × style, for everyone else with a claim on you), **`know:n`** (k's trust reveal n is learned now; its panels play as the choice's `then`), **`leak:"told"`** and **`secret:["told", n]`** (expose, or add n to the weight of, the love secret `told` recorded). The other new **effects:** `dirty` (dirty money ±), `case` (±), `spm` (sponsor mood ±), `fol`, `mrep`, `grudge:{rival:n}`, `respect:{rival:n}`, `card:"<id>"` (adds a Havasu card), `roof` (pay $n toward the roof), `holder:"<id>"`, `part:"<id>"` (a story part from 2.10), `forfeit` (the next moto is forfeited without being ridden and counts as retired; Rory's hospital choice at Doha), `fear:{nico:false}` (cancels Nico's fear for the next moto, adds nothing), plus the romance brief 11.2 list (`sp`, `jl`, `wo`, `secret`, `reveal`, `lie`, `fly`, `call`, `post`, `keep`, `promise`, `ult`, `adr`, `skip`, `pair`, `cx`, `epi`, `trav`, `hid`, `excl`). Every number in a beat below is a starting value.

---

## 2. The season: one timeline

### 2.1 The spine

**Every cheque you cash comes from one man's book.** Boyd Kittredge, 67, runs a book on the Nine Waters World Tour from a stilt house on the flats of Biscayne Bay. He wants three things this season: a winner he owns, a clean way to move the money from the biggest night of the year (the Havasu book, $250,000 in a bag on the Friday night of the finals), and a successor so he can stop. The season is Boyd recruiting you, one favour at a time, while the law and the people you love decide whether you help bring him down.

**Who touches Boyd's money** (everyone below is invented; the web is what a writer needs to keep straight):

| Person | Pack | How Boyd's money touches them | Who knows, and when |
|---|---|---|---|
| **Teo Barragán** | tr | His freight forwarder at every port; carries Boyd's offers abroad; pays the envelopes | You meet him through Boyd's offer (L0) or at the Doha quay (R1) |
| **Sterling Vos** | mia | VOS Capital is Boyd's laundromat. VOS sponsors you (if you sign), backs the Basin, funds Slack Tide Records and Ari's "blue fund" grant, charters the *Lantern* | Yanet finds the invoices (L2); Clive's envelope (R3); bounced payments (R6); the raid (R7) |
| **Clive Abernathy** | cay | Vos's banker; a trust company in George Town | R3 |
| **Aurelio Venturi** | olb | Boyd's European partner; bets on Camille | R5 |
| **Ying Kasem** | pat | Lends Teo her suite for the first throw offer | R2 |
| **Kozma Bence** | gyr | Takes bets in his paddock bar for Teo | R6 |
| **Rafael Altamar** | mia | Owes Boyd for the dealership's floor plan | L4 (seen with Boyd), R8 |
| **Nico Altamar** | tr | Takes Teo's envelopes (throws bands) to pay his father's debt without his father knowing | R2 (Quinn films it), R7 (Dian photographs it) |
| **Yoyi Lazo** | mia | Owes Boyd $30,000 for the container studio | Yoyi tells you at trust 50 |
| **Ronny Pierre** | mia | Paid $500 a leg by Boyd's crew to report where your trailer sleeps on US legs | Ronny tells you at trust 60+ |
| **Hap Boykin** | mia | Boyd's old running partner; did five years (1988 to 1993) and kept Boyd's 1987 ledger as insurance, sealed in the Heron's foam | Boyd's men search Hap's boat in L7; you find the ledger when you restore the Heron |
| **Nadège Célestin** | mia | VOS is the Basin revival's main backer; her house is on the event bond | She admits it at trust 70 |
| **Ari Lozano** | mia | The bay lab's seagrass grant comes from VOS's "blue fund" | Ari learns it in L7 |
| **Marlo Jaramillo** | mia | First officer of the *Lantern*, which Vos charters; keeps the charter log (who came aboard, where, when) | R5, the dark moment |
| **Nour Wassef** | tr | The broadcast's flight cases and uplink ride free with Teo on Boyd's favour; at Olbia Teo buys a question through her producer for Venturi's moto-2 bet | You learn it at her trust 50 (not in Doha, Pattaya or Toba), or at the R5 gate |
| **Slack Tide Records** | (no face) | Runs on VOS money | You learn it if you sign (R7 raid) |

**The law.** **Sgt. Dalia Brito** (an invented county marine unit, Miami; straight, tired, decent; wants Boyd). **Agent Kerr** (an invented federal task force; wants an informant and the credit). **Deputy Ray Hollins** (an invented Daytona-area county deputy; a pressure, not an ally). Abroad there is no heat: the law is customs, harbour authorities and race stewards, and the crime abroad is only the book, the paddock and the money. **No drugs or smuggling are in any plot in Qatar, Thailand or Indonesia.** What moves on the US legs is "Boyd's crate", "the case", "the bag": never named, never opened on screen, never people.

**The cleaner road exists at every step:** Halyard instead of VOS, Yoyi's own label ($5,000 clean) instead of Slack Tide, saying no to Boyd and paying for it in money, the shop, and the people he leans on.

### 2.2 The drip: one thing the player can learn per leg

| Leg | What surfaces | Through whom |
|---|---|---|
| L0 | Boyd pays freight for half the paddock, through a forwarder called Teo | Boyd's offer; Rory ("Everybody's freight is somebody's favour") |
| R1 | Teo knows your container number by heart | Teo at the quay; Joy's visitor log |
| L2 | Teo's invoices route through VOS Capital | Yanet |
| R2 | Boyd buys motos. Nico takes his envelopes | Teo's offer in Ying's suite; Quinn's camera |
| L4 | Rafael Altamar and Boyd are close; Altamar Marine's floor plan is Boyd's money | Seen together at Vos's yacht party |
| R3 | VOS money passes through a trust company in George Town | Clive's envelope |
| R4 | Boyd's crate rides in race trailers; someone tells him where yours sleeps | The rig run; Ronny |
| L7 | Boyd wants something of Hap's from 1987 | The search of Hap's boat; Hap |
| R5 | Boyd has a European partner; the *Lantern*'s log puts them all on one boat | Venturi; Marlo |
| R6 | VOS is broke. Pick a side | Bounced payments; the storm hold |
| R7 | The feds raid Vos's tower; Teo pays Nico | The phone; Dian |
| R8 | Boyd's price for the debt: Camille loses Sunday | Boyd, in person |
| R9 | The bag | Everyone |

### 2.3 The calendar at a glance

| Leg | Dates | Days | Where | Course, laps | Fixed beats a writer must know |
|---|---|---|---|---|---|
| L0 | Sun 1 – Thu 5 Nov 2026 | 5 | Miami, preseason | `lagoon` (bay), `basin` (walk) | 2.4 |
| (gap) | 6 – 22 Nov | | "Seventeen days." | | Who did you call most? |
| R1 | Mon 23 – Sun 29 Nov | 7 | Doha | `harbour`, 4 | 5.1 (moved a week, C17) |
| (gap) | 30 Nov – 19 Dec | | "Three weeks." | | |
| L2 | Sun 20 – Thu 24 Dec | 5 | Miami | | 2.4; Noche Buena on 24 Dec |
| (gap) | 25 Dec – 10 Jan | | "Two weeks." | | Departure on 10 Jan (C14) |
| R2 | Mon 11 – Sun 17 Jan 2027 | 7 | Pattaya (Jomtien) | `jomtien`, 3 | 5.2 |
| (gap) | 18 Jan – 9 Feb | | "Three weeks." | | |
| L4 | Wed 10 – Sun 14 Feb | 5 | Miami, boat show | | 2.4; Valentine's Day is the departure day |
| (gap) | 15 Feb – 22 Mar | | "Five weeks." | | |
| R3 | Tue 23 – Mon 29 Mar | 7 | Grand Cayman | `cayman`, 1 (endurance) | 5.3; Easter Monday race |
| (gap) | 30 Mar – 18 Apr | | "Three weeks." | | |
| R4 | Mon 19 – Sun 25 Apr | 7 | Daytona Beach | `daytona`, 3 | 5.4; the rig run |
| (gap) | 26 Apr – 16 May | | "Three weeks." | | Top 5 after Daytona brings Marisa |
| L7 | Mon 17 – Fri 21 May | 5 | Miami | | 2.4 |
| (gap) | 22 May – 13 Jun | | "Three weeks." | | |
| R5 | Mon 14 – Sun 20 Jun | 7 | Olbia | `olbia`, 4 | 5.5 |
| (gap) | 21 Jun – 11 Jul | | "Three weeks in Europe." | | |
| R6 | Mon 12 – Sun 18 Jul | 7 | Győr | `quarry`, 3 | 5.6; pick a side |
| (gap) | 19 Jul – 8 Aug | | "Three weeks." | | |
| R7 | Mon 9 – Sun 15 Aug | 7 | Lake Toba (Balige) | `toba`, 3 | 5.7 |
| (gap) | 16 Aug – 12 Sep | | "Four weeks." | | The roof money is due 1 Sep |
| R8 | Mon 13 – Sun 19 Sep | 7 | Miami home round | `basin`, 4 (or `stpete`) | 4.20; Quilla |
| (gap) | 20 Sep – 3 Oct | | "Two weeks, and 2,400 miles." | | |
| R9 | Mon 4 – Sun 10 Oct | 7 | Lake Havasu | `havasu`, 3 per moto, four motos | 5.8 |
| Epi | Fri 24 Dec 2027 | 1 | Wherever you ended up | | Section 6 |

### 2.4 Miami legs, day by day

Bold is fixed. Everything else is offered in free slots; there are always more offers than slots.

**L0, preseason (Sun 1 – Thu 5 Nov 2026)**

| Day | Morning | Afternoon | Evening | Night |
|---|---|---|---|---|
| 1 Sun | (The opening: 18+ gate, **the flash-forward**, creation, **"Last October"**.) **Dawn match race vs Nico** on `lagoon`, $200 side bet | **Bay 7**: Rory's sheet ("Fifty-eight grand. We have six."), Yanet's voice note, **the first choice** (Vos, Lourdes or Boyd) | **Sunday at Chela's**: Marlo's call | **Hook**: Yanet's text, Boyd's text |
| 2 Mon | **Hap's dawn lesson 1** at Haulover (playable) | Reese at the fireboat dock (Haulover) | Nadège walks you through the Basin's graffiti at golden hour | Yoyi at the studio (river yard) |
| 3 Tue | Ari's sandbar survey (low tide) | Vos's content day (if signed) or Lourdes's dealer day | Free | Free |
| 4 Wed | Ronny at the rental dock | Free (Vale's shoot on the Basin's grandstand) | Marlo at the *Lantern* (the marina in Coconut Grove) | Free |
| 5 Thu | Free | Free | Free | **The run** (the flash-forward played for real): Boyd's run if you took his freight; otherwise Ronny's stuck case |
| (6 Fri) | **Departure** (C14) | | | |

**L2, homecoming and Noche Buena (Sun 20 – Thu 24 Dec)**

| Day | Morning | Afternoon | Evening | Night |
|---|---|---|---|---|
| 1 Sun | **Arrivals**: homecoming beats | **Bay 7**: service, Rory | **Sunday at Chela's** | Free |
| 2 Mon | **Hap's dawn lesson 2** (wind against tide) | **Yanet: "Teo's invoices go through VOS."** | Free | Free |
| 3 Tue | Free (Ari's dawn count) | Free (Yoyi: the first track, if a line went viral in Doha) | Free | Free |
| 4 Wed | Free | Free (Reese's station toy drive) | Free (the *Lantern*'s Christmas charter) | Free |
| 5 Thu 24 Dec | Free (Vale at the coffee window) | Free | **Noche Buena** at Chela's: the insurer's letter read at the table; who sits beside you (Vale at the table, if invited) | Free |

**L4, the boat show (Wed 10 – Sun 14 Feb)**

| Day | Morning | Afternoon | Evening | Night |
|---|---|---|---|---|
| 1 Wed | **Arrivals** | **Bay 7** | Free | Free (the rooftop with Nour; Vale's rooftop, a date) |
| 2 Thu | **Hap's dawn lesson 3** (the inlet at ebb: the rough-water lesson) | **The show floor**: Altamar humiliates Halyard (`nico_floor`) | **The roof quote** at Chela's: $18,000 by 1 September | Free (a show at Floodgate; the rooftop with Nour; Vale's rooftop, a date) |
| 3 Fri | Free (the Lumen shoot with Vale, `vale_shoot`: 10k followers not needed; Ari's protest outside the show) | Free (Nadège pitches the Basin on the show floor; Nour's interview stage) | **Vos's yacht party on the *Lantern***, a hub (1.11) across Evening and Night: the opening (Vos hosts, Lux sings, Rafael with Boyd on the stern), then up to two conversations: Lux, Nico, Yoyi, Marlo, Vale, the film star | (the party, continued) |
| 4 Sat | Free (Vale's rock pit, a date) | Free (Nour's interview stage; Vale's sandbar, a date) | Free | **The inlet run under a spotlight** (offered if you owe Boyd or took his freight); otherwise free (the rooftop with Nour) |
| 5 Sun 14 Feb | Free (Valentine's Day: Vale's staged shoot, if signed; otherwise Vale's rock pit) | **Departure** ("Who drives you to the airport?" on Valentine's Day) | | |

**L7, before summer (Mon 17 – Fri 21 May)**

| Day | Morning | Afternoon | Evening | Night |
|---|---|---|---|---|
| 1 Mon | **Arrivals** | **Bay 7** | Free | Free (Vale's rooftop, a date) |
| 2 Tue | **Hap's diagnosis** (Hap is not at Haulover; you find him at the river yard) | **The sponsor review** | **Marisa's offer** at Bay 7, if you were top 5 after Daytona | Free (Nadège calls about the review; Vale's rooftop, a date) |
| 3 Wed | **Boyd's men searched Hap's boat in the night** | Free (restore the Heron, 1 of 2) | Free (Rory overheard Marisa, if she came; Vale's fitting at Chela's) | Free (Vale's rooftop, a date) |
| 4 Thu | Free (Vale's rock pit, a date) | Free (restore the Heron, 2 of 2) | Free (Reese's dark moment, if triggered) | Free (Vale's talk at Bay 7) |
| 5 Fri | **The *Lantern* sails for the Med** (Marlo) | **Departure** | | |

**R8, the home round:** see 4.20.

### 2.5 The whole season, leg by leg

| Leg | The money and the law | Love and family | Rivals | Music and fame | The result that decides |
|---|---|---|---|---|---|
| **L0** | The three offers; Boyd's text; **the run** (Thu night) | Sunday at Chela's and Marlo's call; meet Reese, Ari, Yoyi | Dawn match race vs Nico | 2,400 followers | — |
| **R1 Doha** | The held container; Teo knows the number; **first bet offer** on the dhow (bet on yourself) | Sacha; meet Nour at hospitality; the first Sunday-night call round | Meet the field; Nico tries to stuff you in turn one; Camille's "swimming pools" | The podium line that goes viral (or the press line, if no podium) | Pattaya's freight comes from a sponsor, Yanet's savings, or Boyd |
| **L2** | Yanet: Teo through VOS | Homecomings; Noche Buena; **the insurer's letter**; Vale at Noche Buena | — | **First track** with Yoyi | — |
| **R2 Pattaya** | **First throw offer** (a moto-2 band) in Ying's suite: take it, refuse (Bay 7 is broken into that week), or double-cross | Nok; "Look up." becomes possible | Quinn films Nico taking Teo's envelope; Camille sees you rebuild a pump at 2 a.m. | **First show** at Ying's beach club | Boyd's debt charges 10% a leg from here |
| **L4** | Altamar humiliates Halyard; **the inlet run** | Dates; Valentine's Day; **the roof quote** | Rafael with Boyd | **Lux's cameo** at Vos's yacht party; a Lumen shoot; a club show at Floodgate; Lumen's couple: Vale's showmance | — |
| **R3 Cayman** | **Clive's envelope** to the *Lantern* | Jody; Marlo at anchor | North Sound sprint vs Nico; Camille's water | — | One endurance moto, on no sleep if you ran the envelope |
| **R4 Daytona** | **The rig run**; the pier handoff; Ronny's reports (case +10 unless turned) | Jordan; the first fly-out possible | **Camille's back; Nico's surf fear** | *Wake Line* episode 2 | **Top 5 after Daytona** brings Marisa |
| **L7** | The sponsor review; Boyd's men search Hap's boat | **Hap's diagnosis**; Reese's dark moment; **"the talk"** before summer; the *Lantern* sails | Marisa's offer | Lux follows you (if you have played a show) | The roof money paid by now decides how much Quilla takes |
| **R5 Olbia** | Venturi's offer; **Marlo's charter log** | Andrea; **Marlo's dark moment**; **Nour's dark moment** (the riser); **Vale's dark moment** (the double, at the cove); Room 412 possible with Camille | Team-orders talk if you signed with Northwake; Nico meets Venturi's money | **Yacht-party show** | — |
| **R6 Győr** | **VOS payments bounce. Pick a side** (the storm hold) | Alex; **Rory's dark moment**; **Yoyi's post** (phone); Nour in the uplink truck; Győr's last night; Vale's call: clause nine | Nico's flat-water wins | Lakeside show | Sunday's storm call: points or respect |
| **R7 Toba** | **The raid on Vos's tower** (phone); Boyd's last ask arrives; Dian's photographs | Dian; **Ari's dark moment** (phone); **Camille's med tent**; **Quinn's villain** | Nico breaks, or passes Hap's lesson on | Palm-wine song; *Wake Line* episode 3 | **Top 3 by Toba** brings next season's lead-ride offer |
| **R8 Miami** | **The vote**; **Quilla**; Boyd: "Make sure Camille loses Sunday and the debt is gone"; **the betrayal by neglect** | Every Miami grand gesture opens, and Rory's ("partner, not crew", the last night); the roof holds or doesn't; **Nico's dark moment**; **Vale's grand gesture** (Lumen's launch); Nour at Stiltsville; Nour at the scrum, if neglected | Nico in front of his father | **Lux's opening slot** on Saturday night; the two-track deadline | The vote decides Basin or St. Pete |
| **R9 Havasu** | **The bag run** during the night freestyle show; every card | **The End of the Dock**; Lux's stage; Nour's riser (the mic) | Two titles; respect gestures | Bridge-party show | The last choice is made in the final moto |
| **Epi** | Next season's first text | Noche Buena | — | — | All four axes (section 6) |

### 2.6 The love stories as one clock

| Lead | Meet (phase 1) | Fall (phase 2) | Dark moment (phase 3) | Grand gesture (phase 4) | Waits until |
|---|---|---|---|---|---|
| **Reese** | L0 fireboat dock | L2, L4 dates; Daytona fly-out | **L7** | R8, Stiltsville: the lanyard | R7, spark 30 |
| **Marlo** | L0 the call | L2 Noche Buena (if invited); L4 the *Lantern*; R3 at anchor | **R5** Olbia, the charter log | R8, the *Lantern*'s radio | R5, spark 35 |
| **Yoyi** | L0 the studio | L2 the first track; L4; R2 fly-out to the show | **R6** (phone), the post | R9 after the final, the post and the credit | R6, spark 30 |
| **Ari** | L0 sandbar survey | L2 dawn count; L4 the protest; L7 the talk | **R7** (phone), the manatee-zone clip | R8, the demonstration lap at idle | R5, spark 30 |
| **Vale** | L0 the Basin shoot | L2 the window and Noche Buena; L4 the shoot, the yacht party, Valentine's; L7 the fitting and the talk | **R5** Olbia, the double (at the cove) | R8, pull the plug at Lumen's launch | R7, spark 30 (never while the deal holds unbroken) |
| **Rory** | Always there (spark 5) | Lit by a crash, a storm hold or the med tent; R7 the canopy; R8 the shutters | **R6**, Marisa's offer (always) | R8, the last night in Miami: "partner, not crew" | never moves on |
| **Camille** | R1 riders' meeting | R2 the pump; R3 Easter camp; R4 the back; R5 Room 412 | **R7**, the med tent | R9, "ride it for the title" | R6, spark 30 |
| **Nico** | L0 dawn match race | R2 the beach; R3; R4 the rip; R5 | **R8**, his father | R8, the dealership | R7, spark 35 |
| **Quinn** | R1 | Locked until `quinn_buried` (or nothing to bury); spark still moves by tone while locked | **R7**, the network's villain | R7 wd7 Night or R9 wd4 Evening, the drive | R9, spark 30 |
| **Lux** | L4 cameo | Phone from L7 (`lux_follow`); R5 if aboard | **R8**, the post | R9, the bridge-party stage | R8, spark 40 |
| **Nour** | R1 hospitality | R2 the stand-up; L4 the interview stage and the rooftop; R3 the crew; R4 off the record on the pier; R5 the aperitivo | **R5** Olbia, the riser (the night after Marlo's log: deliberate) | R9 Saturday, the riser: you take her mic (R9, as Camille's, Yoyi's and Lux's: deliberate) | R6, spark 30 |

**R5 now holds three dark moments:** Vale's (Thursday evening, the cove), Marlo's (Friday night, the log) and Nour's (Saturday evening, the riser). Nour's entry asks that Vale's move; Vale's asks the head writer to confirm three in one round (R6 already holds two). **Open for the head writer.**

**Town hearts** run one week each (romance brief 4.2) and end one of five ways: **a clean fling**, **heartbreak**, **they follow you** (bond 50+, spark 60+, you asked; at most one follower at a time; they join the paddock from the next round with `trav`, speak and keep their hours from their `follow` block (0.2), and meet your Miami partner at the next homecoming), **see you at Havasu** (`hv_<id>` flag; they come to the finale if both of you are still free), or **it was a con** (each heart's con is triggered by a specific clue you ignored, never by dice).

### 2.7 Pick a side (R6, the storm hold), and what each side does

The `side` values are `brito`, `kerr`, `boyd`, `teo`, `none` and `default`. Picking a side also sets the flag `tr_side_<id>`. If no side is picked by the end of R7, the engine sets `default`.

| Side | Flag | The ask | What it changes |
|---|---|---|---|
| **Brito** | `tr_side_brito` | "Give me whoever's above you." | Brito shields Hap and Yanet; the Havasu bag run becomes her sting; evidence cards given to her are a patrol removed and case -15 each; ending **Witness (Brito)**: you keep your name, and Hap's old friend (Boyd) takes the fall |
| **Kerr** | `tr_side_kerr` | Wear the wire | Boyd falls; you are out of the sport for a year; ending **Witness (task force)**: the empty chair at Noche Buena |
| **Boyd** | `tr_side_boyd` | Become his rider | Rich, and owned; ending **Owned / Bought and Paid** |
| **Teo** | `tr_side_teo` | Sell Boyd out together and take the routes | Evidence cards are leverage (+$25,000 cut each); ending **Freight**: you and Teo hold the routes; the last panel is a rookie who can't afford to ship. Teo may sell you twice (if his trust in you is under 50 at Havasu) |
| **Nobody** | `tr_side_none` | Take the bag and vanish | Ending **Gone**: a far beach, a postcard and a ticket left for whoever loves you; never framed as a couple on the run |
| (none picked by the end of R7; the engine sets it) | `tr_side_default` | Boyd calls in what you owe | Treated as Boyd's terms |

### 2.8 The cards for Havasu

Each town leaves **one card** (an ally, a piece of evidence, or a debt). The town card says which and how it is won. At Havasu, before the bag run and before the final, each card in hand shows as a tile. **Allies** give their edge (inside the one cap: ±0.02 in total per moto, 0.4 #8) or take one patrol off the bag run. **Evidence** goes to your side (with Brito or Kerr: a patrol removed, case -15; with Boyd or Teo: +$25,000 to your cut; kept back: protection in the epilogue). **Debts** are collected that night. Three or more evidence cards with Brito or Kerr make the sting a sure thing. Hap's ledger (`mia_ledger_found`) counts as evidence and is worth two.

### 2.9 Heat, the case, and money by leg (what writers can assume)

- **Heat** is Miami's and the US towns' only (Daytona and Havasu keep local heat that resets). Abroad, lines never mention light bars or patrols.
- **The case** moves only on evidence (GDD 5.3). A writer never writes "someone saw you" unless a named person or a posted clip is the witness. A raid at case 40 finds something only if **`tr_case_tip`** is set: a named person has given the law something about you (the beats that set it are listed in 7.2).
- **The roof:** $18,000 by 1 September (`roof` effect; `roofp` condition). The bar sits under the Next line from L4.
- **Boyd's debt** charges 10% a leg from Pattaya. He prefers favours.
- **Sponsor mood** starts at 50; the review is L7 wd2.
- **Bets on yourself** are priced from your current pace (Teo reads your practice times), never fixed, and no bet pays out more than **$40,000**. A thrown moto never feeds Auto pace: throwing cannot make later races easier.

### 2.10 Story parts (the only parts in pro mode)

Your ski is the class build all season; parts are story items that sit **inside the one cap** (±0.02 in total per moto). Each part does **one** thing: **+0.005 on one axis**, or **wear 25% slower**. A part stays on the ski for the season unless the ski is impounded or swapped; a second of the same part does nothing; two parts on one axis add (+0.01, inside the cap). These are GDD 5.8's seven parts at GDD 5.8's prices. Writers name parts by these ids (`part` effect).

| Id | Part | Where you get it | Price | Effect |
|---|---|---|---|---|
| `pump` | Pump and impeller, blueprinted | Halyard, Anil, Northwake | $2,800 | launch +0.005 |
| `grate` | Intake grate, rough-water | Halyard, the paddock | $400 | wear 25% slower |
| `plate` | Ride plate | Halyard | $900 | top +0.005 |
| `sponsons` | Sponsons | Halyard, Northwake | $1,200 | turn +0.005 |
| `ecu` | ECU map | Halyard; Rory writes one free at Wrench 3 | $1,500 | launch +0.005 |
| `exhaust` | Exhaust | Halyard, Northwake | $2,200 | top +0.005 |
| `engine` | Engine build | Halyard | $7,500 | wear 25% slower |
| `factory` | Northwake's factory ski (a whole ski, not a part) | Marisa (`tr_northwake`) | — | top +0.01 and wear 30% slower |
| `illegal` | Boyd's man's parts (river yard, dirty) | `riveryard` at Night | $2,000 dirty | top +0.01; any win invites a protest |

Halyard's $3,000 parts credit is spent on this table at the counter. **Anil's card** is one part from this table, free, delivered anywhere. **Hamad's card** is a fresh pump at Havasu (wear reset before the final), not a part. The Heron is a spare, not a part: it changes nothing on the water.

---

## 3. The touring pack (`tr`)

### 3.0 The travel sets

Made once for the whole tour, in the tour-wide look (a sports drama on a pro tour). No people in focus. Each has a day and a night picture unless marked.

| Id | What | By day | By night |
|---|---|---|---|
| `gate` | An airport gate | Floor-to-ceiling glass, a parked jet in hard light, rows of empty seats, one race helmet bag on a seat | Sodium apron lights, the jet's wing reflecting, a cleaning cart, the departures board out of focus (no readable text) |
| `plane` | A plane window | A wing over cloud, the sea far below | A wing light blinking over a city's grid of lights |
| `crewmotel` | The $90 tier: a roadside two-storey motel room | Two beds with plain covers seen from the door, a box AC unit, a wetsuit drying over the shower rail, a gear bag open on the floor | The room lit by the parking lot's light through blinds, a phone charging on the nightstand |
| `teamhotel` | The $220 tier: a business hotel corridor and lobby | A marble lobby with a ski-trailer-wide revolving door, a race canopy folded by the bellhop's cart | The lobby bar's amber light, a pianoless lounge, a riders' kit bag by the lift |
| `niceplace` | The $450 tier: a suite with a balcony over water | A balcony with two chairs over blue water, linen curtains, a fruit bowl | The balcony at night, the water black with distant boat lights, two glasses on the rail |
| `hallway` | A hotel hallway (Room 412) | Patterned carpet, numbered doors without readable numbers, a room-service tray | The same hallway at 1 a.m., a fire-exit glow, one door ajar with warm light |
| `hauler` | Your race hauler, inside (**US legs only**: R4, R9) | Tool walls, the ski on its stand, a fold-down bench, a coffee maker, a cooler, racing stickers with no logos | The dome light on, rain streaking the small window; **storm variant**: water sheeting off the open ramp, lightning over a paddock of canopies |
| `box` | Your shipping container abroad, its doors open as a pit workshop at the paddock's edge (**every race leg abroad**: R1, R2, R3, R5, R6, R7) | A plain steel container with both doors swung wide, a tarp awning off one side, the ski on its stand inside, a workbench of tools, a cot folded against the wall, a cooler, a fan; the town's paddock beyond | A work lamp hanging inside, the cot unfolded, moths at the lamp, the paddock dark; **storm variant**: rain drumming on the steel roof, water sheeting off the awning, lightning over the canopies |
| `truckcab` | The truck pulling the hauler | A dashboard, a long straight highway, palms or desert through the windscreen | The same cab at night, headlights on a white line, a gas-station canopy ahead |
| `meeting` | The riders' meeting tent | A white tent, plastic chairs in rows, a whiteboard with a hand-drawn course (no readable words), a fan | — (day only) |
| `techbay` | Scrutineering | A covered bay, a ski on a stand with its hood off, a clipboard, a sound meter on a tripod | — (day only) |
| `pontoon` | The start pontoon, point of view | Bare handlebars, a holder's gloved hands on the stern below frame, eleven skis along the line, the first buoy far ahead | — (day only; the light changes per venue in the race-moment pictures) |
| `medtent` | The med tent | A cot, an ice chest, a pressure cuff on a hook, the race visible through the open flap | Work lights, the paddock quiet behind |

---

### 3.1 Camille Roux (`camille`), rival #11

| | |
|---|---|
| **Pack, age** | `tr`, 29 |
| **Castings** | Two. **Woman** (designed; she/her) and **man** (he/him). Tokens always. |
| **Romance** | ♥ **Rivals to lovers.** `style` volatile · `dz` thrill · `tones` love bold, wild; hate sweet · `sp0` 5 · `wait` R6, spark 30 (then `taken`: "a sailmaker in Marseille", off screen) · `hid` from the start (Northwake forbids it) · overnight `when`: only after a race, **never the night before a moto**, never in Doha or Toba. Not `open`. |
| **Racing** | **#11**, Northwake works team. Ratings (placeholders summing to 3.16): launch 1.00 · corner 1.04 · rough 1.12. `aggr` 0.3. Livery: **silver hull `#c9ced6`, petrol trim `#0e4d64`**, the number in petrol on silver. **On the water:** precise and clean; never hits first; closes the door on the inside; brakes later than anyone into a rough-water turn and rides the back of the swell; unbeatable in chop. Weak on flat water and starts. Start grudge 10, respect 20. |
| **Role** | Holds the invented Open Sea Series world title and has come to the Nine Waters tour to take Plate One. Northwake's board has said that a Plate One brings a lifetime ambassador contract. |
| **Secret** | The lower back is failing (two cracked vertebrae from a sea-series crash in Portugal two seasons ago). Camille manages it with physio, ice and lies to Northwake's doctor. Marisa suspects and has chosen not to ask. |

**Schedule** (every race week; `@role` resolves in each town; special rows first, 1.11)

| Row | Meaning |
|---|---|
| `["mia:casa", 18, 22, {leg:["R8"], wd:[3], when:{flag:"mia_inv_camille"}}]` | Chela's table on the home round's Wednesday, if you invited Camille |
| `["meeting", 8, 12, {leg:["road","R8"], wd:[5]}]` | Friday riders' meeting, then tech |
| `["@pits", 8, 18, {leg:["road","R8"], wd:[5,6,7]}]` | Race days |
| `["@water", 6, 9, {leg:"road", wd:[2,3,4]}]` | Dawn training in the roughest water there is |
| `["@beach", 13, 17, {leg:"road", wd:[1,2,3,4]}]` | The physio walk: barefoot on the sand, slowly, alone |
| `["@bar", 18, 21, {leg:"road", wd:[1,3]}]` | One drink, never two |
| `["teamhotel", 18, 24, {leg:["road","R8"]}]` | Northwake stays at the team hotel (in Doha that is Joy's hotel) |

In Miami (R8) only the race-day, meeting, hotel and Chela's-table rows apply; Camille trains alone and out of sight.

**Look** (portrait prompt; age 29)
- Woman (from Dustin's model, 2 Dec 2026): lean and long-limbed, sun-bleached blonde hair pulled back in a high ponytail with loose strands at the temples, fair skin lightly tanned, strong straight brows. Her anchor is made with two cropped renders of the model as references, the face and the three-quarter, cut above the collarbone so none of the model's printed race suit shows: `src/tour/refs/camille-face.jpg` and `camille-34.jpg` ("keep the face, hair and skin; the clothes follow the text"). No shot may say her hair is short or cropped.
- Man: lean and long-limbed, close-cropped sun-bleached hair, fair skin tanned and freckled across the nose, a day of fair stubble.
- Both: grey eyes, sharp cheekbones, a thin pale scar on the chin, a still, upright posture that is a little too careful. **Race:** a silver-and-petrol race suit with blank panels. **Off the water:** a tailored navy men's blazer over a plain white tank or tee, dark jeans, worn leather boat shoes, a steel watch on a faded canvas strap. Glamorous the way a sailor is: a face that looks good tired.

**Voice.** Few words, precise, dry. English that is careful and correct, never spelled as an accent; a French word where it lands ("Bon." "Allez." "C'est tout." "Pas mal." "Putain" when hurt). Calls flat water "the swimming pool" and Americans "pool riders"; calls you **"the American"** until respect 40, then nothing at all, which is the compliment. Never shouts. Answers a question with a question. Insults by understatement, praises by silence. In love: still blunt, a little cruel, then one tender sentence that comes out of nowhere and is never repeated. Live lines: polite contempt that warms into teasing; refuses to discuss the back unless trust is 50+.

**What you learn as trust grows**
1. **Trust 30.** Camille learned to ride on a borrowed ski in the calanques east of Marseille in the winter mistral, because "the sea doesn't care who your father is". Camille's mother ran a café on the old port; there was no money for anything else.
2. **Trust 50.** The back: two cracked vertebrae, Portugal, two seasons ago. The pills, the ice, the lie to Northwake's doctor every Friday.
3. **Trust 70.** The lifetime contract is the only future Camille has: no savings, no degree, a mother who still works the café. What Camille really wants afterwards is a rough-water school for kids from the north of Marseille, "the ones nobody lends a ski to".

**Ties** (leak weight 1 to 3): Marisa 3 (team boss) · Nico 2 (mutual contempt) · Quinn 2 (*Wake Line* follows both) · Vale 2 (Lumen's face and its athlete; one campaign together, respect, no warmth) · Rory 1 (respect between wrenches) · Andrea (Olbia) 1 (they know each other from Mediterranean freediving) · Nour 1 (a one-word interview every round, and respect both ways) · Lux 0.

**Race reactions** (thrill, and a rival). Win, you ahead of Camille: finds you in the pits, one word ("Bien.") or none, a hand flat on your stern for a second. Win, rough water: "In my water. Hm." Podium: "Again Sunday." Points: nothing; a look. Back: "Pool rider." DNF: silence; Camille walks past. **Hard crash:** comes to the med tent only at respect 40+: "You hit the water like an amateur. Are you alive? Good." **Camille wins:** "My water." **Nico ahead of Camille:** a long silence and the word "Swimming pool." **Behind Nico in rough water:** Camille breaks something in the Northwake tent; you hear it.

**Arc**

| # | Id | When | What happens | Choices and what they change |
|---|---|---|---|---|
| 1 | `camille_meet` | **R1 wd5 Morning**, riders' meeting (`meeting`); the **host** of Doha's meeting-and-tech slot, with Sacha's recusal and Anil's part at tech as parts (5.1) | Camille asks the race director one exact question about rebound off the harbour wall, then turns to you: "You're the American who finished fourth in the world. In a lake." | "Fourth in the world. And you?" (bold: spark +4, grudge +2, respect +2) · "Nice to meet you too." (sweet: spark -3) · Say nothing and look at the course (respect +1) |
| 2 | `camille_pools` | **R1 wd6 Evening**, press scrum; the **host** of the scrum, with Nico's `nico_t1` as its part (1.11) | "Americans ride swimming pools." The room laughs. Then Nico's panel (3.2 #2). One choice set for both. | "Then I'll see you in the deep end tomorrow." (Camille grudge +4, respect +3, followers +500) · Nico's choice (3.2 #2) · "Ask me after moto 2." (cool: Camille respect +2; sponsor mood +2) |
| 3 | `camille_pump` | **R2 wd2 or wd3, Night (02:00)**, `@pits` (in Pattaya, Mee's workshop gazebo, where Mee lends the torch first: Pattaya's `pat_pump` is Mee's part of this beat); offered when you choose "Rebuild the pump yourself" | You are rebuilding your own pump. Camille walks back from the beach, stops, and holds the torch without being asked. "Your impeller is in backwards." It isn't. "Ah. No. It's fine. Bon." | Always: respect +5. "You came over to check my work." (bold: spark +5) · "Thanks for the light." (sweet: bond +3, spark -3) · Keep working in silence (respect +3 more) |
| 4 | `camille_camp` | **R3 wd7 (Mon) Evening**, `camp`: a **part** of Cayman's resolution `cay_res` (its last panels; Camille's choices are the resolution's one choice set). Var A if you finished ahead of Camille; var B (catch-all) | **A:** Camille brings two plates of Verna's food: "In the sea nobody finishes ahead of me. Today you did. Explain." **B:** You see Camille alone at the far end of the camp, stretching the back with a face of pure pain; Camille sees you see (`camille_saw`). | A: the honest answer about the reef line (respect +6, bond +4) · "Luck." (respect +2) · ♥ "Sit down and I'll tell you slowly." (bold: spark +6) · B: walk over (trust +4) · Pretend you didn't see (respect +2) |
| 5 | `camille_back` | **R4 wd3 Morning**, `hauler` (`ev:"am"`: it comes to you, because you sleep in the hauler at the beach paddock). Moved from Friday's practice, which belongs to Nico's rip, and not to Friday evening, which is hospitality | Camille's dawn training in the surf. The back gives out in the shore break. Camille rides in, can't stand, and drags up your hauler's ramp because it is closest. Only you see it. "Say nothing." | **Keep the secret** (`camille_back_kept`: respect +10, bond +6, trust +8, spark +6) · **Help** (call Rory and a physio, ice, stand at the ramp so nobody comes in: `camille_back_helped`: respect +15, bond +10, trust +10; at Toba Camille's form +0.01) · **Use it**: tell Quinn (`camille_back_sold`: Quinn airs it in episode 2; Lumen drops Camille at R5 and keeps you; Camille grudge +30, respect -20, bond -15, scar 20/10; romance closed until the Havasu amends) |
| 6 | `camille_home` | **R5 wd1 Evening**, `corso` (Olbia): a **part** of Olbia's `olb_corso` (the same scene; Andrea's writer hosts, Camille's writer writes Camille's panels and the ♥ choice) | The Mediterranean is home. Camille is easy here, drinking a spritz with Andrea. At respect 40+: "This is the American. Rides OK." | (the host's one choice set) Join them (Camille bond +4; Andrea met) · ♥ "Is that what you tell people about me?" (bold: spark +5) · Leave them to it |
| 7 | `camille_teamorders` | **R5 wd5 Evening**, hospitality (held aboard the *Lantern* this week: with `tr_northwake` this is the hub's Evening conversation, 5.5); only with `tr_northwake` | Marisa lays out team orders for Havasu. Camille, after: "If you obey, I'll hate you. If you don't, she will." | "Then hate me." (spark +6, respect +2) · "I'll ride my race." (respect +4) · "Ask me in October." (nothing) |
| 8 | `camille_412` | **R5 wd6 Night**, `hallway`; `adr` | **Room 412.** Camille bangs on your door about turn three (var A if contact with Camille was logged in moto 1; var B: about your press line, with text variants on `nour_riser_straight`, `nour_qback` and `nour_riser_walk`, 3.8 #8). The argument backs you both down the hallway until you're a foot apart. Gate: spark 45+. | ♥ **Kiss** (spark +20, state Seeing, `hid`, secret ["*", 35, love], `camille_412`). Camille: "Not tonight. Not before I ride." **The next night (wd7 Night) Camille knocks**: the overnight is offered at spark 60+, trust 40+ (cut to black; morning: Camille is gone, and so is your team cap) · "Get out of my hallway." (spark +8, bond -2) · "Say it on the water." (respect +3) |
| 9 | `camille_flat` | **R6 wd2 Afternoon**, `langos` lawn (Győr) | Flat water, Camille's weak round. "This lake is a mirror. I hate looking at myself." | Offer flat-water start drills at dawn (bond +6, respect +4, spark +3; Camille's form +0.01 this round: you just helped your rival) · Mock it (grudge +5) · Leave Camille be (nothing) |
| 10 | `camille_medtent` | **R7 wd6 Afternoon**, `medtent`, after moto 1 (Camille finishes the moto whatever the place, then can't stand in the pits): a **part** of Toba's between-motos beat `tob_tear`, and it is that weekend's one pits visitor (GDD 4.5); its choices are the beat's one choice set. Var by flags | **A** (`camille_back_kept` or `_helped`, respect 50+): "Ride it for me." **B, the dark moment** (♥ Seeing or more, and a love secret with Camille leaked before Toba): Lumen dropped Camille on Thursday over the photo of you two, or over your answer on Olbia's riser: "Your followers. My face. Now this." **C** (♥, no leak): "Don't look at me like that. Go." **D** (`camille_back_sold`): "Come to see your work?" | A: promise (`camille_ride4me`; spark +8 if ♥) · "Ride your own race." (respect +4). B: take the blame (trust +5, bond -5) · fight back (spark +8 later, bond -8) · walk out (state: on a break). C: stay anyway (trust +8; Camille lets you) · go (on a break). D: apologise (trust +3, scar remains) · leave. **Form:** if the back was kept secret and never helped, Camille's moto 2 turning -0.02 |
| 11 | `camille_table` | **R8 wd3 Evening**, Chela's (`casa`); only if you invited Camille on wd2 | Chela interrogates Camille in Spanish; Camille answers in Marseille French; they understand each other completely. | Bond +8. Chela's verdict sets `mia_chela_camille` (approves or not, on Camille's respect of Chela, which the writer decides by your earlier choices) |
| 12 | `camille_orders` | **R9 wd7 Afternoon**, before moto 4, only with `tr_northwake` and if Camille can win the title | The radio card: "Let Camille through." | Obey (Marisa respect; next season's lead-ride offer) · Refuse (the team drops you after Havasu; Camille respect +10 if you beat Camille clean anyway) |
| 13 | `camille_title` | **R9 wd6 Night or wd7 Morning**; the **grand gesture**, only after a dark moment (10 B or C) | You tell Camille you will ride the final for the title, not for Camille. Camille: "That's why." | ♥ kiss on the pontoon in front of everyone (`camille_public`; Northwake's ban broken; followers +5,000) · Keep it between you (state Together, still `hid`) |
| 14 | `camille_gesture` | **R9**, respect 60+ only | One of: waits at the end of the cool-down lap; pushes you back into the course after a rescue in the final; hands you the number plate | — |

**Endings** (epilogue card variants)
- **Champion and done:** Camille takes Plate One and retires on the Havasu podium, as last year's champion did. "Two titles in two waters. C'est tout."
- **The lifetime contract:** top 3 overall and the back helped: Northwake signs Camille for life as a coach.
- **The school:** trust 70+ and the back is gone: a rough-water school in Marseille. A postcard: a line of borrowed skis in winter chop.
- **With you:** Together or All in at the End of the Dock, public: "Two plates on one wall."
- **Far:** "Marseille in winter. Come see real water." (state Far)
- **Enemy:** the back was sold: Camille rides one more season "to beat you", and the last panel is the #11 on the next start line.

---

### 3.2 Nico Altamar (`nico`), rival #7

| | |
|---|---|
| **Pack, age** | `tr`, 27 |
| **Castings** | Two. **Man** (designed; he/him) and **woman** (she/her). Tokens always (`{son:nico}` for Rafael's lines). |
| **Romance** | ♥ **The bad idea.** Chemistry with a cruel streak and a redemption arc. `style` anxious · `dz` proud · `tones` love funny, bold; hate honest · `sp0` 10 · `wait` R7, spark 35 (then `taken`: seen with a model from out of town at the home round; never Vale) · `hid` for the family's image · overnight `when`: never while Rafael is in the same town; never in Doha or Toba. **Leverage rule:** while you hold `nico_leverage` (the envelope footage kept as a threat), no ♥ choice is offered. |
| **Racing** | **#7**, Altamar Racing (his father's money; three mechanics in crimson polos, no faces in focus). Ratings: launch 1.14 · corner 1.06 · rough 0.96. `aggr` 0.75. Livery: **crimson hull `#c8102e`, chrome-white trim `#eef1f4`**; the 7 is Rafael's old offshore number. **On the water:** the holeshot king: dives inside at turn 1, makes contact, leads early, fades when the water gets big. **Fear:** in any moto run at chop .6 or more, turning -0.02 and rough 0.92: you can see him lift in the rough zones. That is **Olbia** (the maestrale), **Toba**, **Daytona's moto 1 if the riders vote to race the break** (Sunday's surf has dropped), **Győr's moto 2 if the riders push into the storm**, and **Havasu's afternoon motos** (the two Crown motos and moto 4; Saturday's moto 3 runs on the morning glass). **Doha is not a fear round** (its chop is .55). Fear counts **inside** the ±0.02 story cap on his turning: with fear on, no other story effect can lower it further. Start grudge 40, respect 10. |
| **Role** | The rich local who rules the Florida series and sneers at the tour; Rafael's only child. |
| **Secret** | Afraid of rough water. His father owes Boyd. He has been taking Teo's envelopes since Pattaya to pay that debt without his father knowing he knows. |

**Schedule** (special rows first, 1.11). Race weeks: `["meeting",8,12,{leg:["road","R8"],wd:[5]}]`, `["@pits",8,18,{leg:["road","R8"],wd:[5,6,7]}]`, `["@water",11,14,{leg:"road",wd:[2,3]}]` (practice only when the water is flat; on rough days he's at the bar), `["@party",22,26,{leg:"road",wd:[1,2,3,4,6]}]` (wherever there's music), `["@bar",18,22,{leg:"road"}]`, `["teamhotel",2,12,{leg:"road"}]` (late riser). Miami (L0, L4, R8): `["mia:dock",13,18,{leg:["L0","L4","R8"],dow:[0]}]` (the sandbar, Sundays), `["mia:tower",22,26,{leg:["L0","L4","R8"],dow:[5,6]}]` (Brickell rooftop), `["mia:showroom",10,18,{leg:["L0","L4","R8"]}]`.

**Look** (age 27)
- Man: broad-shouldered, dark curly hair, olive skin, heavy brows, two days of stubble.
- Woman: athletic and broad-shouldered, dark curls pulled back in a high ponytail, olive skin, strong brows.
- Both: a gap-toothed grin that knows exactly what it is doing, a diamond stud in one ear, dark eyes that go flat when his father is mentioned. **Race:** a crimson-and-chrome race suit with blank panels. **Off the water:** an open-collar printed silk shirt (crimson palms) over a white tee, white linen trousers, a thin gold chain, gold aviators pushed up into the curls, a heavy gold watch. Flashy, glamorous, too much on purpose. (The same wardrobe for both castings.)

**Voice.** Fast and cocky; Miami Spanglish ("coño", "dale", "qué pena"; "mano" only to his mechanics, never to you); calls you **"privateer"**, later **"Plate"** (half insult, half hope). Mocks constantly; flirts as a weapon; brags about his father, then about himself. When hurt, a joke that stops halfway. Never says sorry; says "Anyway." Honest rarely, and in very short sentences. Live lines: deflects anything serious with a joke unless trust is 60+.

**What you learn as trust grows**
1. **Trust 30.** His father picks everything: the hull, the paint, the team, the number 7 (Rafael's own offshore number from 1985). Nico has never once chosen his own ski.
2. **Trust 50.** At fourteen, his father sent him through Haulover inlet in a small-craft advisory "for the sponsors' camera". He rolled under and a stranger pulled him out. His chest has closed in big water ever since.
3. **Trust 70.** The envelopes. Since Pattaya, Nico has thrown the bands Teo hands him to pay down his father's debt to Boyd, so the dealership survives and his father never learns that his {son:nico} knows.

**Ties:** Rafael 3 · Teo 2 · Quinn 2 · Lux 2 (the same Miami party scene since their teens) · Nour 2 (he flirts with her on air every round because it makes clips) · Camille 1 · Vale 1 (the same Miami parties since 2021; Rafael's people once pitched a showmance with Vale, and Vale said no) · Hap 1 (Rafael raced Hap in 1985; Nico grew up on the story) · Jordan (Daytona) 1 · Boyd 1.

**Race reactions** (proud, and a rival). You ahead of Nico, win: press: "Lucky water." Pits, at respect 40+: a fist on your shoulder, no words. Podium ahead of Nico: "Enjoy it." Points: "Privateer problems." Back: "See you at the back, I mean, I won't." DNF: "Pump? Wallet?" **Hard crash:** at respect 40+ he comes to the med tent with a bottle you can't drink: "Don't die. It's boring without you." **Nico wins:** "The {king:nico} is back." **Camille ahead of Nico in rough water:** silent all evening; at the bar alone.

**Arc**

| # | Id | When | What happens | Choices and what they change |
|---|---|---|---|---|
| 1 | `nico_dawn` | **L0 wd1 Morning**, `lagoon` (playable) | The dawn match race, one lap, $200. "Last October I put you in the buoy. Today I put you in the bay." | Win: grudge +8, respect +4, +$200 (`mia_nico_dawn_won`). Lose: grudge +2; you owe $200 (`mia_nico_owe200`); he never collects and mentions it all season |
| 2 | `nico_t1` | **R1 wd6 Evening**, press scrum: a **part** of `camille_pools` (3.1 #2), which hosts the scrum. Var A: contact with Nico logged in moto 1 (`contact`, 1.9). Var B (catch-all) | A: "That's racing, privateer. Look it up." B: "You held your line. Annoying." | Nico's one choice in the host's set. A: call him out (grudge +10, followers +1,000, `nico_war`: the press war, which Quinn loves). B: "See you in turn one tomorrow." (bold: respect +3, spark +4) |
| 3 | `nico_beach` | **R2 wd3 Night**, `paddock` beach | Nico on the sand below the paddock after his father's call, throwing shells at the sea. | Sit with him (bond +6, spark +4, trust +3; reveal 1 early) · Mock him back (funny: spark +6, bond +2) · "What did he say?" (honest: spark -3, trust +4) · Leave |
| 4 | `nico_envelope` | **R2 wd5 Night**, a **part** of Pattaya's set piece `pat_show` at `club`, whose one choice set is this one | During your first show you see, from the stage, Teo hand Nico an envelope behind the beach club, and Quinn's camera light. (`nico_envelope_seen`) | After the show: confront him (he denies, cold: grudge +5, trust -5) · Say nothing (nothing; you know) · **Keep it as leverage** (`nico_leverage`: romance locked while held; at R8 you can use it) · Ask Quinn to bury it (Quinn's part, 3.4 #3: Quinn bond +3 if her trust 40+) |
| 5 | `nico_floor` | **L4 wd2 Afternoon**, the show floor (`marina` event variant `boatshow`) | Nico polishes the crimson ski on the Altamar stand while Rafael has Halyard's stand moved behind the restrooms and announces Altamar "won't touch privateer skis". Nico's face, for one second. | "Your father always talk for you?" (bold: spark +4, grudge +2) · Help Lourdes move the stand (Lourdes bond +8; Nico follows you out: "He's not wrong about you." Beat. "He's wrong about her.") · Say nothing |
| 6 | `nico_yacht` | **L4 wd3 Evening or Night**, a conversation in the yacht-party hub `vos_party` (`marina` night, the *Lantern*; 4.13) | Nico and Lux laughing like old friends. Then Nico sees his father on the stern with Boyd, and goes still. | ♥ "Let's steal the tender." (wild: he loves bold more; spark +8, `adr`) · "Who's that with your father?" (honest: spark -3, trust +4) · Leave him with it |
| 7 | `nico_sound` | **R3 wd4 Afternoon**, the duel at `sound`: a **part** of Cayman's `cay_sprint`, which hosts it | The North Sound sprint, Deroy hosting. Nico has been quiet all week. "It's not the sea. It's a bathtub with fish." | Win: grudge +4, respect +4. Lose: grudge +2. Either: if spark 30+, ♥ "Ride back with me." (spark +5) |
| 8 | `nico_rip` | **R4 wd5 Afternoon**, practice, `paddock`: the **host** of Friday's practice, with Jordan's `jordan_rip` as its part (5.4) | Nico falls in the shore break; Jordan pulls him out of a rip, and you help get him onto the board (Jordan bond +8, whatever you choose). You and Jordan see his face. Saturday's pits beat then has variants by his actual moto 1 finish (`rm1`, `rdnf1`): white-knuckled top 6, a slide down the order, or (only if the report shows it) a DNF. | **Cover for him** ("pump failure" to the press and his crew: `nico_covered`; respect +15, bond +8, trust +6) · **Expose him** (`nico_exposed`: grudge +20, followers +3,000, Rafael humiliated) · Say nothing |
| 9 | `nico_venturi` | **R5 wd3 Night**, `tender` (seen from the quay) | Nico comes back from Venturi's tender with an envelope and a new ask: put you in the buoy on Sunday. At trust 40+ he tells you: "I'd do it for free, so." | "Then do it clean." (respect +4) · ♥ "Try it." (bold: spark +6) · Ask him not to take it. At trust 50+ and bond 40+ he refuses Venturi (`nico_novent`); otherwise his `aggr` against you rises by 0.2 for R5 only |
| 10 | `nico_proud` | **R6 wd7 Evening**, `zamoly`: a **part** of Győr's resolution `gyr_res` (its last panels; Nico's choice is the resolution's choice set). Var by his finish | **Ahead of you:** Rafael calls, proud for the first time. Nico puts it on speaker so you can hear, then is embarrassed he did. **Behind:** Rafael doesn't call. | Ahead: "He sounded happy." (bond +4) · tease him (spark +4). Behind: buy him a beer, glasses not clinked (bond +6) |
| 11 | `nico_lake` | **R7 wd6 Night**, by the lake (`shore`), offered on Saturday night after moto 1 (moved from Friday, whose slot is the palm-wine set piece) | Moto 1's gust shook him (var by `rm1`). Tomorrow afternoon's water is the worst of the year. Nico can't breathe. **The rough-water test.** | With `mia_hap_lesson3`: pass on Hap's lesson ("Don't fight it. Ride the back of the wave. Look where the water's going.") → `nico_lesson`: `fear:{nico:false}` for moto 2 (his fear is cancelled; nothing is added), respect +10, bond +8 · Without it, or refusing: he breaks (`nico_broke`; the fear stays) · ♥ a kiss by the lake (spark 45+; only if `sober` tonight; Toba's limit) |
| 12 | `nico_intent` | **R8 wd6 Night**, `showroom` after hours | Boyd has given Nico a band for Sunday: finish behind Camille. Nico tells you what he means to do. Free if `nico_lesson` or `nico_covered`, trust 60+, and you offered help; thrown if grudge 60+ and no help; otherwise he doesn't know. | Offer him the ledger's protection (if `mia_ledger_found`: "Boyd's done after Havasu.") · Tell him to take the money · Say nothing. **The Sunday scene reconciles his intention with his actual finish** (never contradict the water): `nico_free`, `nico_owned`, or, if the report shows a rescue DNF, `nico_out` |
| 13 | `nico_cut` | **R8 wd7 Evening**, the **dark moment** (♥ Seeing or more): a **part** of the home round's resolution (4.20), whose choice set it supplies when it plays | Rafael cuts him off for losing to you at home (var A: you finished ahead of Nico Sunday); var B: for being seen with you (a leaked love secret). | Go after him (bond +6) · Let him go (on a break) · ♥ "Then come home with me." (spark +8; overnight possible on R8 wd7 Night only if Rafael has left) |
| 14 | `nico_dealer` | **R8 wd7 Night or R9 wd1**, `showroom`; the **grand gesture** | You sit with Nico and Rafael in the closed showroom and say it out loud: the debt, the envelopes, and what Nico is to you. | Rafael's answer depends on his trust (4.17): he embraces his {son:nico} (`nico_free`), or walks out and comes back at Havasu |
| 15 | `nico_duel` | **R9 wd7**, moto 4 | The duel. The scene after reads the result and the flags. | — |

**Endings:** **Free** (rides for his own team next year in white: "No more crimson.") · **Owned** (Boyd's rider; the gold chain is heavier) · **Out of the sport** (sells the crimson ski; works the rental dock at Haulover with Ronny and is happier than he has ever been) · **With you** (public; Rafael at the table at Noche Buena, if he came round) · **Rebuilt** (cut off; a month in the loft above Bay 7: "Privateer.").

---

### 3.3 Rory Quintero (`rory`), crew chief and partner

| | |
|---|---|
| **Pack, age** | `tr`, 34. Lives in Miami (Homestead-born); travels every leg (`trav` always). |
| **Castings** | Two. **Man** (designed; he/him) and **woman** (she/her). Tokens. |
| **Romance** | ♥ **Friends to lovers, the slowest burn in the game.** `style` secure · `dz` proud · `tones` love honest, funny; hate cool · `sp0` **5**, and spark gains are **halved** until lit. **Lit** (spark +15 the first time each) by: a hard crash (the med tent), the storm hold (R6), or a near miss he sees. `wait`: none (Rory never moves on; "the one in Tampa" is a story, not a person). Overnight `when`: only in the hauler or at home; never on a race eve. |
| **Role** | Crew chief and partner on **15%** of purses; your holder when Ronny isn't there; reads the water and the ski. A knee ended his own career at 26. |
| **Mechanics** | Gives the wear call between motos. At trust 60+ spots sabotage the night before and files contingency claims himself. Better setup calls with your Wrench. If you throw a moto, **Rory knows** (he reads lap times): trust -15 the first time, -5 if you told him first. |

**Schedule** (special rows first, 1.11). On the road: `["@pits",8,18,{leg:"road"}]`, `["@eat",18,21,{leg:"road"}]`, `["box",21,30,{leg:"abroad"}]` and `["hauler",21,30,{leg:"usroad"}]` (he sleeps with the ski to hear it "breathe"; he is up and working in it from five). Miami: `["mia:basin",8,18,{leg:["R8"],wd:[5,6,7]}]` (the home round's race days), `["mia:window",7,9,{leg:"home",dow:[1,3,5]}]` (colada before work), `["mia:bay7",7,30,{leg:"home"}]` (the shop, then the loft couch).

**Look** (age 34)
- Man: compact and strong, black stubble, close-cropped black hair, warm brown skin.
- Woman: compact and strong, a thick black braid, warm brown skin.
- Both: dark eyes with laugh lines, forearms scarred by hose clamps and hot exhausts, a long knee-surgery scar visible below the shorts. A blank team tee, cargo shorts, holder's wetsuit bottoms rolled to the knee, a headlamp around the neck, a zip tie on one wrist "for emergencies".

**Voice.** Practical, dry, Homestead country by way of Miami; Spanish with his mother on the phone. Numbers, parts and weather. Calls you **"boss"** (ironic; you are partners) or `{mynum}` in the pits. Short sentences; teases; talks to the ski ("Easy, sweetheart" to the ski, never to a person). Never says how he feels; says what he did ("I changed your plugs."). Live lines: wrench and water talk; feelings deflected with a joke until spark 40+.

**What you learn as trust grows**
1. **Trust 30.** He sleeps with the ski (in the hauler on US road trips, in the container abroad, on the loft couch over Bay 7 at home) because his father left a boat unguarded one night in 1999 and lost it, and nearly lost the family farm stand with it.
2. **Trust 50.** The knee at 26: leading a regional on Lake Okeechobee, hit from behind in turn one; the medical debt he is still paying, which is why the 15% matters.
3. **Trust 70.** Northwake offered him its junior programme at 25 and he turned it down to keep his father's stand open. He doesn't want to choose wrong twice.

**Ties:** Yanet 3 (old friends; she does his taxes) · Hap 2 (Hap taught him too) · Ronny 2 (Rory taught Ronny to hold) · Marisa 2 (the offer) · Camille 1 · Lourdes 1 · Nour 1 (he hates the grid walk; she brings him a coffee on the pontoon) · Vale 1 (she asked him what a ride plate does and listened to the answer).

**Race reactions** (proud). Win: says nothing for an hour, then "I'm getting that framed." Podium: "Good. Now the claim." Points: "Points pay the freight." Back: "My fault or yours? Let's find out." DNF: comfort, already wrenching. **Hard crash:** in the med tent first, arguing with the medic. A throw he spotted: "Lap seven was a lie. Want to tell me?"

**Arc**

| # | Id | When | What happens | Choices and what they change |
|---|---|---|---|---|
| 1 | `rory_sheet` | **L0 wd1 Afternoon**, `bay7` (fixed) | "Full tour, freight, entries, two of us. Fifty-eight grand. We have six." | Leads into the first choice. Whatever you choose, Rory's one line: Vos ("Chrome. Great."), Lourdes ("Honest money's slow money."), Boyd ("I'm driving. I'm not asking.": trust -5, `rory_knows_boyd`) |
| 2 | `rory_heat` | **R1 wd6 Afternoon**, pits after moto 1 (fixed) | Rory has hidden heat illness all afternoon; his hands are shaking on the stern. | **Race moto 2** (a local holder, launch normal; Rory recovers: "Good. That's what I'd have done.") · **Take him to hospital** (you miss moto 2: it is forfeited without being ridden and counts as retired, through the racing side's forfeit call; `rory_doha_hosp`; furious, then quietly: trust +12, bond +8) |
| 3 | `rory_claim` | **R2 wd1 Morning**, the arrival (with Tan) | The rental man wants 40,000 baht for scratches on the ski Rory rented for fun last night. Rory is mortified. | Covered in Pattaya's card (5.2). Rory: bond +3 whatever you do; trust +5 if you didn't make him pay |
| 4 | `rory_rig` | **R4, the travel seam** (`ev:"travel"`: the drive north, before Daytona's arrival beat), `truckcab`, I-95. Moved off wd1 Morning, which is `dab_rig`'s | The rig run. If Boyd's crate is aboard, Rory drives with both hands and doesn't talk. | Tell him what's in the trailer (trust +6 even though you don't know) · Say nothing (trust -4 if he already knew) |
| 5 | `rory_offer_you` | **L7 wd3 Evening**, `bay7`; only if Marisa's offer came (L7 wd2 Evening) | Rory overheard Marisa last night: he comes only if you pay his 15% yourself. | "You come or I don't go." (bond +10, trust +6) · "It's a business call." (trust -6) · "Let me think." |
| 6 | `rory_lit` | First hard crash, the R6 storm hold, or a near miss he sees | The med tent: he holds the phone while Miami yells ("He held the phone like it was you"). | Spark +15 (unhalved) the first time; from then on spark gains are normal |
| 7 | `rory_storm` | **R6 wd6 Night**, `box` night variant (rain), Saturday night after moto 1. Moved off Friday night, which is the storm hold's one choice | Rain on the roof. Six seasons together and the first time neither of you knows what to say. | ♥ "Rory." (spark 30+: spark +15, state Flirting; the work lamp clicks off, black; in the morning he has already changed your plugs and won't meet your eye) · "Tell me about the one in Tampa." (bond +6; he laughs) · Go to sleep ("Night, boss.") |
| 8 | `rory_offer` | **R6 wd3 Evening** (`ev`: it comes to you, **whatever you did with Northwake**), the **dark moment** | Camille's crew chief has quit over the back. Marisa offers Rory the job: a salary, health insurance, a factory budget. (If you signed with Northwake: Rory won't be "an employee of Northwake's driver" unless you pay his share.) He'll give Marisa his answer after the home round unless you give him a reason. | "Don't go." (bond +4; "Ask me properly.": the grand gesture, 3.3 #9) · "Take it. You've earned it." (`rory_northwake`; he goes after Győr; bond +5; a new holder needed) · Say nothing (he waits) |
| 8a | `rory_canopy` | **R7 wd6 Night**, `box` (Toba), Saturday night after the gust | Rory rebuilds the collapsed canopy frame by headlamp, alone. The torn ulos is folded on the cooler; he hasn't touched it. "Marisa wants an answer by Miami." | ♥ "Stay." (honest: spark +8, bond +4) · Hold the frame while he bolts it (bond +6, trust +4) · "Do what's right for you." (trust +4, bond -4) |
| 8b | `rory_shutters` | **R8 wd3 Night**, `bay7`, the night Quilla's cone turns toward Miami | The two of you screw plywood over Bay 7's roll-up door by the strip's one light. His answer to Marisa is typed on his phone, not sent. | Read it (trust +6) · ♥ Take the phone out of his hand (spark +8) · "Send it if you mean it." (trust +4) |
| 9 | `rory_partner` | **R8 wd7 Night**, `bay7`, the last night in Miami before Havasu; the **grand gesture** (needs bond 60+, trust 50+) | "Stay as my partner, not my crew." A new contract on a napkin: 20%, his name on the shop door. | ♥ the kiss in the shop (state Seeing or Together) · A handshake (bond +10, `rory_partner`). If neither this nor `rory_northwake` has happened by now, he tells Marisa yes and starts with Northwake after Havasu (`rory_northwake`, late) |
| 10 | `rory_sabotage` | Any race morning after you crossed Boyd or the Altamars, at trust 60+ | The night before, Rory finds the cut line or the fouled intake. | Fix it in the dark (no wear penalty) |
| 11 | `rory_dock` | **R9**, End of the Dock | If Rory has the strongest claim, he's at the end with two coffees. If he isn't, he's the **Alone** ending's two coffees. | — |

**Endings:** **Partners** (both names on Bay 7's door) · **Together / All in** (the loft, the hauler, the container, the same bad coffee) · **Northwake** (Camille's crew chief; a postcard of a factory workshop: "They have a coffee machine. It's worse.") · **The split** (you ran for Boyd behind his back and he found out: he drives the hauler to Havasu, hands you the keys, and flies home) · **Alone, warm:** a sunrise, two coffees, Rory.

---

### 3.4 Quinn Adair (`quinn`), producer of *Wake Line*

| | |
|---|---|
| **Pack, age** | `tr`, 36 |
| **Castings** | Two. **Woman** (designed) and **man**. Tokens. |
| **Romance** | ♥ **A slow burn who holds every shot.** `style` secure · `dz` thrill · `tones` love funny, wild; hate cool (everyone performs cool for the camera) · `sp0` 5 · `wait` **R9**, spark 30. **Leverage rule:** romance is **locked while `quinn_holds`** (Quinn has unburied footage of you: a filmed run, the pier handoff, a reviewed throw, a leaked love secret she shot). It opens when `quinn_buried` (she gives you the drive or burns it) or if she never held anything. **While locked**, no ♥ choice is offered, but her loved and hated tones still move spark as usual, so the romance has somewhere to start when it opens. |
| **Role** | Producer, director and camera of *Wake Line*, the invented docuseries following three riders (Camille, Nico and you). Episodes post after R2, R4, R7, R8 and R9. Has footage of everything; buries or sells it by her bond and trust. Her network wants a villain and she must name one of you three by Toba. |

**Schedule** (special rows first, 1.11). Race legs only: `["meeting",8,12,{leg:["road","R8"],wd:[5]}]`, `["@party",21,25,{leg:["road","R8"],wd:[5,6]}]` (filming), `["@pits",6,19,{leg:["road","R8"]}]` (she's there before anyone, and stays till the light goes). At R8 the pits are the Basin. Nights she is editing at the team hotel, unavailable.

**Look** (age 36)
- Woman: lean, auburn hair twisted into a knot with a pencil through it, freckles, pale skin with a camera operator's farmer's tan.
- Man: rangy, auburn hair under a backwards cap, a red-brown beard, freckles, pale skin with a farmer's tan.
- Both: sharp green eyes, a shoulder camera rig on one shoulder, cargo trousers, a black tee (woman) or a flannel shirt over a black tee (man), a lanyard with a blank press card, tape on two fingers.

**Voice.** Direct and wry; questions phrased as statements ("You don't want to talk about lap six."); documentary speak ("Say that again, but to the lens."); swears casually; never lies on camera, lies off camera only to protect a source. Laughs at the right moment, which is how she gets people talking. Live lines: will not promise to bury anything in a live line; turns questions back to you.

**What you learn as trust grows**
1. **Trust 30.** She was a local-news shooter fired for refusing to air the face of a drowned teenager's mother.
2. **Trust 50.** Her streamer owns her: two more seasons, or she repays the advance on her house.
3. **Trust 70.** She keeps one drive of everything she never aired, labelled by person. Yours is the thickest.

**Ties:** Camille 2 · Nico 2 · Nour 2 (they share the press riser and nothing else: Quinn thinks live TV is lying fast; Nour thinks a documentary is lying with time to think) · Rory 1 · Lux 1 · Marisa 1 · Teo 1 (she has filmed him three times and he knows) · Vale 1 (Quinn wants Vale in *Wake Line* as "the love interest"; Vale refuses).

**Race reactions** (thrill). Win: "Good tape." Podium: "Again, but closer to the lens." Points: she films your face anyway. Back: "That's the episode." DNF: camera down, the only time it ever is. **Hard crash:** films it, then is the second person in the med tent.

**Arc**

| # | Id | When | What happens | Choices and what they change |
|---|---|---|---|---|
| 1 | `quinn_release` | **R1 wd1 Evening**, `quay` | "*Wake Line*. I follow three riders. You're the third." She holds out a release. | Sign (followers +1,000, bond +3) · Refuse (she films in public anyway; trust +2: she respects it) · Negotiate approval of your personal scenes (honest: trust +5) |
| 2 | `quinn_head` | **Every race Sunday, after the standings** (`ev:"post"`, the Sunday afternoon session's one post-race beat; if another post beat claims it, Sunday Night instead). Not Sunday Evening, which is the town's resolution | One talking-head panel: you say a line; *Wake Line* later airs it against what you actually did. | A choice of three lines (modest, cocky, honest), each read later in the episode |
| 3 | `quinn_envelope` | **R2 wd5 Night**, a **part** of Pattaya's set piece `pat_show` (Nico's choices are its choice set, 3.2 #4) | Her camera light behind the club as Teo pays Nico. If she sees you saw: "You didn't see anything. Neither did I. Yet." | Her choice in the host's set: Ask her to bury it (Quinn bond +3 if her trust 40+). **Asking for a copy** is not offered here: it becomes a Quinn chat from her trust 60+, any leg up to Toba, and the copy is **Pattaya's evidence card** |
| 4 | `quinn_ep2` | **R4 wd7 Night**; only with `camille_back_sold` | "You're sure?" She airs it, and thinks less of you for it. | Bond -5 whatever you say |
| 5 | `quinn_holds` | Whenever she films you in a crime (the Daytona pier, a reviewed throw, a chase she shot, a love secret) | Sets `quinn_holds` | — |
| 6 | `quinn_villain` | **R7 wd3 Night**, `teamhotel`; the **dark moment** | The network wants a villain: you, Camille or Nico. She shows you what she holds on each. Unless she buries yours, raw footage airs in episode 3. Who she picks: **you** if you hold the most crime flags and her trust is under 50; otherwise **Nico** (the envelopes) unless `nico_covered`; otherwise **Camille** (the back) if `camille_back_sold`; otherwise Nico. | Ask her to bury yours (works at bond + trust 110+: the grand gesture) · **Sign the release yourself**: you own your footage, she airs it with your words (case +5, followers +20,000, heat +10 when you land in Miami, never in Toba; `quinn_buried`) · Ask her to pick someone else (she will, and she'll tell you who; their grudge +20 if they learn) |
| 7 | `quinn_burn` | **R7 wd7 Night** or **R9 wd4 Evening** (after the Crown motos; moved off Friday night, which is the bag run); the **grand gesture** | Quinn burns the drive in front of you in a paddock fire barrel. | `quinn_buried`; romance opens; ♥ the kiss by the barrel (outside Toba: if it's R7, the kiss waits; at Havasu it counts as a romance already in your story, not a new one, 5.8) |
| 8 | `quinn_finale` | **R9 wd7**, a stop on the walk along the shore (`hav_shore`, 5.8), after the standings and **before** the End of the Dock | Her last interview of the season, camera on the bench. | Sets her End of the Dock variant if she has the claim |

**Endings:** **Her own film** (she leaves the streamer; you're in it, as you are) · **With you** · **The villain edit** (*Wake Line*'s finale is an interview room, if you were Pinched) · **The print**: in the epilogue she brings a print of the one photograph of you she never sold.

---

### 3.5 Lux Navarro (`lux`), the star

| | |
|---|---|
| **Pack, age** | `tr`, 31. An invented pop-rap superstar from Hialeah, the tour's party headliner. |
| **Castings** | Two. **Woman** (designed) and **man**. Tokens. |
| **Romance** | ♥ **Fame as the third person in the room.** `style` volatile · `dz` thrill · `tones` love bold, wild; hate honest · `sp0` 0 · `wait` R8, spark 40 (then `taken`: a footballer, off screen, on every feed). Overnight: **R8 wd7 Night**, at the tower, after the home race; never a show night. **Rule:** Lux's career offers (the opening slot, the stage, the label call) never depend on romance; refusing romance never costs one. |
| **Role** | To be adored, and to be left alone. Hears your track, puts you on stage, turns every secret public: Lux's photographers are a leak source (+0.3) while Lux is in town. |

**Schedule.** Lux appears only on these legs (special rows first, 1.11): **L4** `["mia:marina",17,27,{leg:["L4"],wd:[3]}]` (the *Lantern* party, Evening and Night); **R5** `["olb:lantern",17,27,{leg:["R5"],wd:[5],when:{flag:"lux_follow"}}]` (the party, Evening and Night); **R8** `["mia:floodgate",21,28,{leg:["R8"],wd:[6]}]` (the home show at Floodgate, 4.2) and `["mia:tower",13,20,{leg:["R8"],wd:[4,5,6,7]}]` (the penthouse); **R9** `["hav:channel",21,27,{leg:["R9"],wd:[6]}]` and `["niceplace",10,18,{leg:["R9"],wd:[5,6,7]}]`. By phone from `lux_follow`.

**Look** (age 31)
- Woman: glossy dark curls to the shoulder, warm light-brown skin, a beauty mark by the lip, perfectly shaped brows.
- Man: a sharp fade with a part shaved in, warm light-brown skin, a beauty mark by the lip, a trimmed moustache.
- Both: a sequined stage jacket in copper over a black tee, stacked gold rings, gold hoops; offstage, oversized dark sunglasses, a cream tracksuit, white sneakers, the rings still on. A star's face: warm when it chooses to be.

**Voice.** Quick and playful; speaks in hooks; calls everyone "baby"; switches to Spanish to say something true. Offstage: tired, quiet, very funny. Hates being told the truth to its face; respects you for it later. Live lines: flirts, deflects, never discusses other celebrities by real name (none exist in the game).

**What you learn as trust grows**
1. **Trust 30.** Lux hasn't been in the sea since childhood; a cousin nearly drowned at a sandbar party.
2. **Trust 50.** The hook on Lux's first hit was Yoyi's, made when they were both seventeen, three blocks apart. Nobody ever said so.
3. **Trust 70.** Panic before every show. The only thing that works is someone holding the in-ear cable at the side of the stage.

**Ties:** Yoyi 3 (the hook) · Nico 2 · Vos 1 (paid appearances) · Quinn 1 · Nour 1 (Lux came on her show once and stole it) · Vale 1 (the same photographers, the same parties; Lux calls Vale "the sunglasses").

**Race reactions** (thrill). Win: posts it before you're off the water (followers +5,000). Podium: a story with a fire emoji, described not shown. Points/back: nothing. **Hard crash:** a voice note, genuinely scared.

**Arc**

| # | Id | When | What happens | Choices and what they change |
|---|---|---|---|---|
| 1 | `lux_yacht` | **L4 wd3 Evening or Night**, the *Lantern*'s top deck: a conversation in the yacht-party hub `vos_party` (Lux's two songs are in the hub's opening, which everyone sees) | Lux finds you at the rail after the songs. Under 10k followers: "Who are you?" Over: "You're the ski one. My cousin has your poster." | ♥ "I'm the one who'll be on your stage." (bold: spark +6) · "Your first hit's hook is Yoyi's." (honest: spark -3, trust +5, Lux goes quiet: `lux_hook`) · A photo together (followers +2,000) |
| 2 | `lux_follow` | **L7 wd1 Night** (by phone, fixed for anyone who has played at least one show: `shows` 1+). Without a show by then, it fires on the first leg on which you reach **50k followers** | Lux follows you; then a voice note: "Your clip. Insane. Come to a show." | `lux_follow`; phone line opens; Slack Tide calls soon after (music rep 50) |
| 3 | `lux_olbia` | **R5 wd5 Evening**, the Evening conversation of the *Lantern* party hub `olb_party` (5.5), if `lux_follow` | Lux, early to the party for your set, finds you on the tender before the show. | ♥ a kiss on the tender (spark 45+: secret ["*", 30]; Lux's photographers in range: leak source) · Talk about the hook (only with `lux_hook`: trust +8) |
| 4 | `lux_slot` | Offered **R7 wd2** by phone; due **R8 wd6 Night** at Floodgate | The opening slot for Lux's secret home show at Floodgate, the river club where Lux first sang, between your motos. | Open for Lux (`lux_open_yes`: Hungover rules in moto 2, followers +300,000, $15,000) · Turn it down (`lux_open_no`: Lux posts about it) · Skip the show and win |
| 5 | `lux_post` | **R8 wd6 Night or wd7 Morning**; the **dark moment** | Lux posts your refusal, or (if Seeing and `hid`) the two of you, to forty million people. Every secret with Lux leaks at once. | Confront Lux (spark +8 later, bond -6) · Answer publicly (followers +, trust -4) · Say nothing (on a break) |
| 6 | `lux_credit` | **R8 or R9**, only with `lux_hook` and Lux's trust 60+ | Lux credits Yoyi on stage. | `lux_credit_yoyi`: Yoyi bond +20 |
| 7 | `lux_stage` | **R9 wd6 Night**, the bridge party (`channel`); the **grand gesture** | You step onto Lux's stage in front of everyone. The tap game, as a duet. | ♥ the kiss in the lights (public) · A bow and you walk off (bond +10) |

**Endings:** **On tour together** (a stadium side-stage, your helmet on an amp) · **A song about you** (it charts; everyone with a claim hears it) · **Gone** (Lux leaves without a word; a billboard of Lux over the causeway in the epilogue) · **The credit** (Yoyi's name on Lux's next record).

---

### 3.6 Marisa Kell (`marisa`), Northwake team principal

| | |
|---|---|
| **Pack, age, gender** | `tr`, 47, woman (she/her). One casting. **Never romanceable** (she would hold your contract). `dz` cold. |
| **Role** | Runs Northwake's works team (invented). Wants titles, and riders who obey. Her board gives her two seasons without a title before she's out. |
| **Look** | Tall, a silver-streaked black bob, pale skin, light-blue eyes, reading glasses on her head; a team jacket with blank panels over a white shirt, a headset around her neck, a slim steel watch. Dutch-born. |
| **Voice** | Clipped, exact, never unkind, never warm. "Results are the only language I'm fluent in." Numbers before names. Says "we" about the team and "you" about everyone else. |
| **Schedule** | Special rows first (1.11): `["mia:bay7",17,21,{leg:["L7"],wd:[2],when:{flag:"tr_marisa_flies"}}]` (if she flies in for her offer), `["meeting",8,12,{leg:["road","R8"],wd:[5]}]`, `["@pits",8,18,{leg:["road","R8"],wd:[5,6,7]}]`, `["@pits",18,22,{leg:["road","R8"],wd:[5]}]` (hospitality, at the venue's canopy: aboard the *Lantern* at R5, none at R8), `["teamhotel",22,24,{leg:["road","R8"]}]`. |
| **Trust reveals** | 30: she was a rally co-driver until a crash in Finland; she reads pace notes in her head at every start. 50: two seasons without a title and the board replaces her. 70: she suspects Camille's back and has decided not to ask, because knowing means benching Camille. |
| **Ties** | Camille 3 · Rory 2 · Quinn 1. |
| **Race reactions** | Win: "Noted." Podium: a nod from the Northwake tent. Points: nothing. DNF: she checks whether it was the rider or the ski. |
| **Beats** | **"Last October"** (opening panel 3): the card, "Ride the whole tour. Top five after Daytona, call me." (sits in You). **L7 wd2 Evening** (`marisa_offer`, top 5 after Daytona; the engine sets `tr_marisa_flies` at the end of R4 when you are top 5), at Bay 7 after the sponsor review: the factory ski from Olbia (`factory` in 2.10: top +0.01 and wear 30% slower, inside the cap), $3,000 a round and travel; the price: Camille as teammate, Halyard and Lourdes gone, team orders at Havasu, Rory only if you pay his 15%. Sign (`tr_northwake`) or refuse (`tr_northwake_no`). **R6 wd3 Evening** (**always**, whatever you did with her offer): Camille's crew chief has quit, and she offers Rory the job (Rory's dark moment, 3.3 #8). **R7 wd7** (top 3 by Toba): next season's lead ride, whatever else you did. **R9** team orders (3.1 #12). |
| **Endings** | Keeps her job (a Northwake title, hers or yours) · Replaced (no title; she sends you her pace notes: "You'll need these.") · Hires you for next season. |

---

### 3.7 Teo Barragán (`teo`), freight forwarder

| | |
|---|---|
| **Pack, age, gender** | `tr`, 44, man (he/him). One casting. **Never romanceable** (leverage rule). `dz` cold. |
| **Role** | Boyd's freight forwarder at every port, shipping half the paddock's skis. Carries Boyd's offers abroad; pays the envelopes. Chilean, born in Valparaíso and raised among the port's container cranes; based in Miami for twenty years. Two daughters at university. A family man who wants out, and wants the routes. (His origin is description, never character: nothing he does is explained by where he is from.) |
| **Look** | Barrel chest, shaved head, a salt-and-pepper beard trimmed close, warm tan skin, kind tired eyes; a pale-blue guayabera, pressed grey trousers, polished loafers, a leather document folder always under one arm, reading glasses on a cord. |
| **Voice** | Warm, courteous, unhurried; logistics as menace ("Your container has a great deal of paperwork. Paperwork is like weather."). Never threatens; regrets things in advance. Calls you "my friend". Spanish with his daughters on the phone. |
| **Schedule** | Special rows first (1.11). Town rows: `["doh:quay",8,18,{leg:["R1"],wd:[1,2,3]}]`, `["pat:club",21,26,{leg:["R2"],wd:[4]}]`, `["olb:tender",21,26,{leg:["R5"],wd:[3]}]`, `["gyr:paddockbar",18,26,{leg:["R6"]}]`, `["dab:diner",6,10,{leg:["R4"],wd:[1]}]`, `["mia:stilt",18,26,{leg:["R8"]}]` (with Boyd), `["hav:channel",20,26,{leg:["R9"],wd:[5]}]`. Abroad otherwise: `["@pits",8,14,{leg:"abroad",wd:[1,5]}]`, `["@bar",20,24,{leg:"abroad"}]`, `["teamhotel",0,9,{leg:"abroad"}]`. |
| **Pictures** | Anchor in all four moods (1.8). Kits only at `@pits` and `teamhotel` (a traveller, 1.10); everywhere else a face chip over the place photograph. |
| **Trust reveals** | 30: his daughters, and the tuition he pays in cash. 50: Boyd holds the debt on Teo's forwarding licence. 70: he means to take the routes when Boyd falls, and he needs a partner who can ride. |
| **Ties** | Boyd 3 · Nico 2 · Vos 2 · Ying (Pattaya) 2 · Venturi (Olbia) 2 · Kozma (Győr) 2 · Nour 2 (the broadcast's free freight) · Clive (Cayman) 1 · Quinn 1. |
| **Race reactions** | Reads your result as a price: "Your odds just moved." |
| **Beats** | Teo's beats in the towns are **written in the town's pack** with `k:"teo"` (1.4), by the writer the town card names; Teo's writer supplies his voice notes. **R1 wd1 Morning** (his panels in Doha's arrival `doh_held`): he knows your container number by heart and offers to clear it in an hour. **R1 wd5 Night** (`doh_dhow`, the dhow dinner, `k:"teo"`): **a bet on yourself** with dirty money, the odds priced from your pace and the payout capped at $40,000 (5.1). **R2 wd4 Night** (`pat_suite`, Ying's suite, `k:"teo"`): **the first throw offer**, a moto-2 band for $10,000 to $20,000: take it, refuse (Bay 7 broken into that week), or take it and double-cross. **R3 wd4 Night** (`cay_envelope`, `k:"teo"`): carry Clive's envelope to the *Lantern* on Easter Sunday night for $5,000 dirty. **R4**: the crate's bill of lading (Daytona card). **R5 wd3 Night**: with Venturi. **R6 wd5 Night**: door 4 of the storm hold ("Together we'd hold the routes."). **R7 wd4**: Dian photographs him paying Nico. **R9 wd5 Night**: the bag run's handoff. |
| **Endings** | **Freight** (`tr_side_teo`: the two of you hold the routes; he sends his daughters' graduation photos) · **Sells you twice** (`tr_side_teo` and his trust in you under 50 at Havasu: the bag run is a trap and you are Pinched) · **Arrested** (Brito or Kerr) · **Gone home** (Valparaíso, the cranes over the bay, a postcard). |

---

### 3.8 Nour Wassef (`nour`), trackside host ♥

Woman casting made from Dustin's 3D model: reference renders in src/tour/refs/nour-face.jpg and -34.jpg (anchor portraits use these two as references; -body.jpg is kept with them but is not sent).

| | |
|---|---|
| **Pack, age** | `tr`, 32. Travels every race leg and the home round with the broadcast (`tour:true`), and is in Miami for the boat show (L4), where she hosts the show's interview stage. Home is Sydney; she lives out of two suitcases and a garment bag. Not `trav` (she travels with the show, not with you). |
| **Castings** | Two. **Woman** (designed; her face, hair and build come from Dustin's model, and her anchor is made from its reference renders) and **man**. Tokens always (`{he:nour}`, `{his:nour}`, `{him:nour}`). |
| **Romance** | ♥ **Off the record.** The face who asks everyone everything and answers nothing. `style` avoidant · `dz` fear · `tones` love honest, wild; hate funny (every rider on the pontoon does a bit for her microphone; she has heard them all) · `sp0` 0 · `wait` R6, spark 30 (then `taken`: a surf-league commentator back in Sydney, off screen, all over her feed) · **`hid`** is set by every ♥ choice that kisses her or moves her state (`fx` `hid:1`): the broadcast's contract bars on-air talent from dating riders. If a love secret with her leaks, or you name her on air before `nour_micd`, or kiss her for luck in front of everyone before R9, she is taken off the pontoon for the next round (`nour_benched`) · **overnight:** only on the Stiltsville date (R8 wd1 to wd3, `nour_stilts`) and on Győr's last night (R6 wd7 Night, `nour_wrap`, only with `nour_nocards`); each is gated on its own ♥ choice; never the night before a moto; never in Doha or Toba. **Leverage rule:** no ♥ choice while you hold `nour_lever` (Teo's card kept as a threat, #10), or while `nour_mouth` holds (she is reading Teo's bought questions on air and knows who you owe: she is the book's mouth and holds your debt). `nour_nocards` lifts the second; the "Give it back" chat lifts the first. Her `lock` is `{noflag:["nour_lever","nour_mouth"]}`. Not `open`. |
| **Airtime** (her mechanics) | Who she stops for on the grid walk and who gets the last word at the press conference is hers to choose, and it is worth money. At her bond 40+ (and not benched) she stops at your ski on every moto 1 grid walk: followers +500 a weekend. At bond 60+ she gives you the last word at the press conference: sponsor mood +2 a round. At stage -1 she walks past your ski on air, which is noticed: sponsor mood -1 a round. **She never interviews a real rider on screen** (1.5): when one wins, her podium interview happens off panel and the panel shows trophy, crowd and champagne. |
| **Role** | The trackside host of the tour's live broadcast (invented; the show has no title on screen, and she calls it "the show"): the grid walk on the start pontoon before every moto, the podium interview, the three questions of every Sunday press conference, the riders' presentation at Friday hospitality, and the Saturday press scrum where no other beat hosts it (R2, R4, R6, R8; she hosts R5's and R9's; in R1's `camille_pools` and R7's `tob_press` she is a face chip only). Live, every round, in the tour broadcast's colours (black, green and yellow, gold piping). Off camera, her own clothes. **Not Quinn:** Quinn holds tape and decides later; Nour holds nothing. What she says goes out as she says it, and nothing can be buried. Her producer, **Gav**, is a voice in her earpiece and a name in her mouth: never pictured, no lines file, never a speaker on a panel. |
| **Ambition** | **The booth.** She has called races since she was seventeen and has spent four seasons standing beside them in good light. An invented, unnamed sports channel is buying next season's broadcast and decides at Havasu who calls the races from the booth. She has been told she is "good on the pontoon, not a caller". |
| **Secret** | The broadcast went broke two seasons ago. Since then its flight cases and uplink kit have ridden free with Teo, on Boyd's favour (2.1: Boyd pays freight for half the paddock). She found the deal and signed for it: the free freight keeps the show on air, but the wages have been late again since February, and the price has been that the show never says the word "book". **At Olbia the price goes up:** through Gav, Teo buys a question, and she fills it in with what you told her off the record (#8). |

**Schedule** (every row covers an anchor hour; special rows first, S7 and 1.11)

| Row | Meaning |
|---|---|
| `["teamhotel", 8, 30, {leg:["R8"], wd:[4]}]` | Quilla's day: sheltering at the team hotel with the crew, all day and night |
| `["olb:lantern", 17, 26, {leg:["R5"], wd:[5]}]` | Olbia's hospitality on the *Lantern* and the party hub, Evening and Night |
| `["olb:corso", 17, 23, {leg:["R5"], wd:[2]}]` | Olbia's Tuesday: aperitivo on the main street (the date, `nour_aper`) |
| `["hav:channel", 19, 26, {leg:["R9"], wd:[5]}]` | Havasu's night freestyle show, live from the camera barge under the bridge |
| `["@pits", 17, 21, {leg:["R6"], wd:[4]}]` | Győr's Thursday: in the uplink truck at the paddock (#10; the paddock closes at 21:00) |
| `["cay:sevenmile", 20, 26, {leg:["R3"], wd:[5]}]` | Cayman's Easter Saturday: the crew's barbecue on the sand at the venue (#5) |
| `["dab:pier", 21, 25, {leg:["R4"], wd:[3]}]` | Daytona's Wednesday night: the pier after her night stand-up (#6) |
| `["@pits", 7, 19, {leg:["R9"], wd:[4]}]` | Havasu's Thursday: in the booth for the Crown motos (#11) |
| `["@pits", 7, 19, {leg:["road","R8"], wd:[5,6,7]}]` | Race days: hospitality, the grid walk, the riser, the podium, the press conference (at Cayman, Sat to Mon, so Easter Sunday by day she is shooting the Easter feature at the paddock) |
| `["@pits", 9, 19, {leg:["R8"], wd:[1,2,3]}]` | The home round: the compound going up at the Basin; she covers the vote for the show |
| `["mia:marina", 10, 19, {leg:["L4"], wd:[2,3,4]}]` | The boat show's interview stage (the side stage, `boatshow` variant) |
| `["mia:tower", 21, 26, {leg:["L4"], wd:[1,2,4]}]` | The Thirty-Ninth after the show |
| `["@pits", 12, 20, {leg:["R9"], wd:[1,2,3]}]` | Havasu's first days: the compound goes up at Copper Cove; golden-hour stand-ups on the paddock's sand (named here so `@beach` never resolves to the end of the dock) |
| `["@pits", 9, 15, {leg:"road", wd:[3,4]}]` | The compound goes up: cable runs, camera positions, the riser |
| `["@beach", 16, 20, {leg:["abroad","R4"], wd:[1,2,3,4]}]` | Golden-hour stand-ups for the town feature that opens Sunday's show |
| `["@bar", 21, 25, {leg:"road", wd:[2,6]}]` | With the crew; Saturday night after the scrum |
| `["teamhotel", 21, 26, {leg:["road","R8"]}]` | The lobby bar, learning tomorrow's script |

She is not in Miami on L0, L2 or L7 (texts and calls only). Mornings early in a road week she is in the air or asleep. **Kits** (1.10, travellers): one per `@pits` row and travel-set row, by its light: `@pits` by day at each of the nine venues (Doha, Pattaya, Cayman, Daytona, Olbia, Győr, Toba, the Basin, Havasu; the R9 wd1–3 row starts at 12:00 so it takes day light and shares Havasu's day kit), `@pits` by night once, at Győr (the uplink truck: the R6 row's first anchor hour is 18:00), and `teamhotel` by day (Quilla) and by night: 12 kits × flat and up = 24 (+2 if the vote fails and R8's `@pits` resolves to `stpier`). Rows that name a town's place by id (`cay:sevenmile`, `dab:pier`, `olb:corso`, `olb:lantern`, `hav:channel`, `mia:marina`, `mia:tower`) make no kit: there she is a face chip over the place photograph, and her beats there have their own panels.

**Look** (portrait prompt; age 32; the woman's anchor is made with two of Dustin's renders as references, the face and the three-quarter: `src/tour/refs/nour-face.jpg` and `nour-34.jpg`, named in the prompt as "Nour is the person in pictures 1 and 2: keep the face, hair, skin and earrings; the clothes follow the text"; the body render, `nour-body.jpg`, is not sent, and the build is given in words only)
- Woman (designed): warm olive-tan skin; long dark-brown hair to the middle of the back in big loose waves with a lot of volume and caramel-brown lights through the lengths, worn down from a centre part; strong, groomed dark brows with a high arch; dark-brown eyes with a sharp black winged liner; high cheekbones, a straight nose, a soft defined jaw; full lips in a coral-red lipstick; an athletic, strong build with a dancer's upright posture.
- Man: warm olive-tan skin; dark-brown hair cut short at the sides and longer on top, swept back, caramel-brown lights through the top; strong dark brows with a high arch; dark-brown eyes; high cheekbones, a straight nose; clean-shaven, a strong jaw; an athletic, strong build, broad in the shoulder, with a dancer's upright posture.
- Both: Egyptian-Australian. Chunky gold hoop earrings with a yellow enamel inner band (never off, on air or off), two thin gold rings on the left index and middle fingers (none on the ring finger), a quick wide smile she can switch on and off. **On camera** (race weekends, the boat show): the tour broadcast's kit, every panel blank: a fitted black sleeveless zip-front broadcast vest with a stand-up collar, green and yellow side panels with a thin white stripe and gold piping, zipped to the collarbone and tucked into the waistband; high-waisted black tailored trousers with matching green-and-yellow side stripes (at hot venues, tailored black shorts to just above the knee); clean white trainers; a clear coiled earpiece wire at the collar, a belt pack at her hip with a small red tally light, a handheld microphone with a blank black flag. **In Doha and at Toba:** the kit's trousers and its black zip jacket, closed over the vest. **In rain (Győr):** a black rain shell over the kit. **Off camera:** a cream silk shirt with the sleeves rolled, high-waisted wide-leg black trousers, flat gold sandals, a plain black cap pulled low off air; at night, an emerald-green silk shirt open at the collar over the same trousers.

**The prompts, as sent** (each followed by the guard clause, 1.10):
- *Woman:* "3:4 photograph, [tour look]. Nour Wassef, an invented 32-year-old Egyptian-Australian woman, the tour's trackside television host: warm olive-tan skin, long dark-brown hair to the middle of the back in big loose waves with a lot of volume and caramel-brown lights, worn down from a centre part, strong groomed dark brows with a high arch, dark-brown eyes with a sharp black winged liner, high cheekbones, full lips in coral-red lipstick, an athletic strong build and a dancer's upright posture, chunky gold hoop earrings with a yellow enamel inner band, two thin gold rings on the left index and middle fingers, wearing a fitted black sleeveless zip-front broadcast vest with a stand-up collar, green and yellow side panels with a thin white stripe and gold piping, zipped to the collarbone and tucked into the waistband, high-waisted black tailored trousers with matching green-and-yellow side stripes, clean white trainers, a clear coiled earpiece wire at the collar, a belt pack at her hip with a small red tally light, and a handheld microphone with a blank black flag."
- *Man:* "3:4 photograph, [tour look]. Nour Wassef, an invented 32-year-old Egyptian-Australian man, the tour's trackside television host: warm olive-tan skin, dark-brown hair cut short at the sides and longer on top, swept back, with caramel-brown lights through the top, strong dark brows with a high arch, dark-brown eyes, high cheekbones, a straight nose, clean-shaven with a strong jaw, an athletic strong build, broad in the shoulder, and a dancer's upright posture, chunky gold hoop earrings with a yellow enamel inner band, two thin gold rings on the left index and middle fingers, wearing [the same broadcast kit, word for word]." The man's anchor uses the renders for the kit's colours only.

*What the renders show, and what the text does with it.* **Kept:** the face, the hair's volume, centre part and caramel lights, the winged liner, the arched brows, the coral lips, the warm olive-tan skin, the athletic build, the gold-and-yellow hoops, the rings on the left hand, and from the outfit its colours, panels, white stripe, gold piping, stand-up collar, zip front and sleeveless cut. **Changed:** the neckline is raised to the collarbone, the top is lengthened to the waistband, and the short shorts are replaced by tailored trousers (or shorts to just above the knee at hot venues). **Dropped:** the white emblem on the shorts' waistband and their chequered side patches (no emblems, 1.10), the bare feet (trainers on), and the model's texture seams. Nothing in the Look uses a `PROMPTBAN` word.

**Voice.** Two voices. **On air:** bright, warm, quick and built for the cut: a question in one breath, never an "um", your plate number ("Number {mynum}, talk to me."), "Back to you upstairs." **Off air:** western Sydney, flat and fast, carried in rhythm rather than slang: short sentences, no wasted words, a swear where it lands, two stock phrases at most ("Yeah, nah." "Righto."), a loud short laugh. Hurries people with "Go, go, go." Calls you **"trouble"** (Gav's word, from Doha). Never spell the accent; write the rhythm. **When she is hurt she goes on air:** the bright voice in a dark car park; "That's a great question" means you hit something. Touches the earpiece when she lies. Avoidant: she asks everybody everything and answers nothing; in love she drops the on-air voice mid-sentence and finishes it in the tin-booth one, and she never says it twice on the same day. Nothing that is not English. **Live lines:** she won't discuss the book, a rider's injury or another rider's private life; never flirts on air; answers a personal question with the next question in her rundown ("Moving on.").

**What you learn as trust grows**
1. **Trust 30.** At seventeen she called sprint cars on Saturday nights at a dirt track on the western edge of Sydney, from a tin booth with a broken heater: the youngest race caller in the state. Her father drove the 3 a.m. bus and she rode along, which is how she learned to talk to anyone. The first TV crew that heard her put her on the infield "for the hair". Her mother did that hair in the garage for every school photo.
2. **Trust 50** (only on legs outside Doha, Pattaya and Toba, because it names the freight: `leg:["L4","R3","R4","R5","R6","R8","R9"]`). Two seasons ago the tour stopped paying the broadcast's crew over the winter. She found a forwarder who would ship the flight cases and the uplink for nothing, and she signed. "Free's the most expensive word in freight." She knows whose. In four seasons the show has never said the word "book".
3. **Trust 70.** Every night in the hotel she calls the day's motos into her phone from the replay: four seasons of races in her voice that nobody has heard. Yours are all there. "Want to hear yourself win?" And the channel buying the show has already told her what she is: "good on the pontoon, not a caller".

**Ties** (leak weight 1 to 3): Quinn 2 (they share the press riser and nothing else: Quinn thinks live TV is lying fast; Nour thinks a documentary is lying with time to think) · Nico 2 (he flirts with her on air every round because it makes clips; she lets him because the channel loves him) · Teo 2 (the freight) · Camille 1 (a one-word interview every round, and respect both ways) · Rory 1 (he hates the grid walk; she brings him a coffee on the pontoon) · Lux 1 (Lux came on her show once and stole it) · Boyd 1 (he watches every round from the stilt house and sends the truck flowers; she has never met him).

**Race reactions** (fear; on air at the podium or the walk-back, then off air)
- **Win:** on air: "Number {mynum}, you just won it. Breathe. Now talk to me." Off air: both hands pressed over her mouth, the breath she held for four laps (bond +2).
- **Podium:** on air: "Third step's still a step. Tell me about the last lap." Off air: relief, and a squeeze of your arm where the cameras aren't (caption text only; no picture of it).
- **Points:** on air she moves on to the winner; off air: "Next round." Nothing else.
- **Back:** she skips you on the walk-back (airtime goes to the front); later, behind the canopies: "Don't watch the replay."
- **DNF:** off air, at the box or the hauler: "Is it the ski or is it you? Tell me it's the ski." (bond +3)
- **Hard crash:** she was live when it happened and had to keep talking ("We're waiting on news of Number {mynum}."). Worry +25 and **a call** the moment the show goes to a break: from the truck, whispering, the belt pack still on: "Are you okay. Don't lie. I'm back on in ninety seconds."
- **You ahead of Camille:** on air: "The world champion, beaten. Number {mynum}, say something rude. I dare you."
- **You ahead of Nico:** on air: "Nico Altamar didn't see that coming." Off air: "I did."
- **Behind Nico:** off air: "He did your interview for you. Talk to me next time."
- **Camille wins:** she interviews Camille; to you, off air: "Four words. 'My water. Thank you.' That's the whole interview."

**Standing parts** (in the engine's race seams every round; no beat, no choice of their own unless stated)

| | Part | Where it plays | What it is |
|---|---|---|---|
| G | `nour_grid` | The pontoon panel before every moto that counts (seams `moto1`, `moto2`, Cayman's `moto`, `moto3`, `moto4`). Not the Crown motos: she is in the booth for those (#11), so their pontoon caption is a stand-in's voice or none; airtime still counts the weekend from motos 3 and 4 | One caption under the pontoon picture with her face chip: no picture, no choice, never two lines, nothing over the race itself. Var by state: bond 40+: she stops at your ski ("Number {mynum}, ten seconds. How's the water?"); a fight or on a break: she does Camille's ski and you hear her laugh; `nour_benched`: a stand-in's voice. |
| S | `nour_scrum` | Saturday's press scrum where no beat hosts it: R2, R4, R6, R8 (Cayman has none) | One caption and her face chip over the press-room race moment; no choice (the seam's own choice stands). At R8 `nour_cold` takes the slot if it fires. **In `camille_pools` (R1) and `tob_press` (R7) she is a face chip only: no line, no choice.** She hosts R5's (`nour_riser`) and R9's (`nour_mic`). |
| P | `nour_press` | Every Sunday press conference (`moto2`; Cayman's `moto`; Havasu's `moto4`) | She asks the GDD's three questions (thank the sponsors; praise or call out a rival; the personal one), in her lines. **Var 1:** Seeing or more with her (`rom:[2,3,5]`), `luckk:["nour",null]` and `podk:["nour",null]` (nobody else was kissed for luck or brought up for Champagne this weekend): she skips the personal question with one look: "We'll leave it there." **Var 2** (`claim:true`, reached only when var 1 fails, so someone else was kissed or brought up): she asks it anyway, flawlessly ("Who was the kiss for, {mynum}?"); her jealousy +10; naming the other person: her bond -6 (she withdraws; no scene). **♥ Name her** (a new answer to the personal question, need `rom:[2,3,5]`): on her own broadcast. Before `nour_micd`: `{hid:0, flag:["nour_public","nour_benched"], t:-8, b:-4, sp:6}` (furious, and she can't stop smiling). After `nour_micd`: `{hid:0, flag:"nour_public", sp:4}`, no bench (the channel already has the clip it wants). Two entries with complementary need (`{flag:"nour_micd"}` / `{noflag:"nour_micd"}`). **Benched:** a stand-in host's voice asks the questions over the press-room picture. |
| K | (race morning) | The kiss for luck (GDD 4.5) | If she is the highest-spark person in the paddock, she is already on the pontoon with a microphone. **Take it** behind the riser where the cameras aren't (secret ["*", 20, love], `hid:1`) · **Wave her off** (her bond +1: "Good. Eyes on the water."; she does Camille's ski) · **In front of everyone**: on every screen in the world, `{hid:0, flag:["nour_public","nour_benched"]}`; at R9 `{hid:0, flag:"nour_public"}` with no bench (two entries, need `{leg:["R9"]}` / `{leg:["R2","R3","R4","R5","R6","R8"]}`). **Not at R1 or R7:** in Doha (5.1) and at Toba (5.7) it is a hand on the shoulder: take it or wave her off; no secret, no bench. Hungover: nothing is offered (GDD 4.5). |
| H | (texture) | Friday hospitality, every round, at `@pits` (the venue's hospitality canopy; aboard the *Lantern* at R5; none at R8, where the street feast replaces it) | She MCs the riders' presentation. Only R1's is a beat (#1); elsewhere she is a face chip in whoever hosts it. |

**Arc**

| # | Id | When | What happens | Choices and what they change |
|---|---|---|---|---|
| 1 | `nour_hosp` | **R1 wd5 Evening**, sponsor hospitality at `@pits` (the quay's hospitality canopy at dusk; juice in tall glasses, per Doha's care notes); `fixed:true`, the **host** of Doha's hospitality slot (which no beat held) | She MCs the riders' presentation for the show and calls you up last: "Last up, our rookie. Paid their own way here, which makes them the bravest person in the building. Say hello to the world." (two panels). The mic in your face, live. Off the riser the voice drops an octave and gains a suburb: "Not bad. Do it again Sunday." | "Hello, world. Two of us, one ski, six grand. Watch this." (honest: trust +2, followers +800; she laughs, caught off guard: the first crack) · "And that's who I'm here to beat." Point at Camille (wild: followers +1,500, `grudge:{camille:2}`, `nour_hosp_wild`; she, after: "Gav says you're trouble. Good.") · A bit for her microphone: "Can I say hi to my mechanic? Hi, Rory." (funny, her hated tone: spark -3, Rory bond +2; the on-air smile: "Heard it. Moving on."). Doha's restraint holds: talk only. |
| 2 | `nour_standup` | **R2 wd1 or wd2 Evening**, `@beach` (Jomtien at blue hour) | Her stand-up for Sunday's open. Take nine. A beach dog walks through every take. She hands you the reflector: "Shiny side at my face. Don't make me laugh." Shot: the reflector's gold light on her face, its edge at the bottom of the frame, no hands. | Pull faces behind the camera until she breaks (wild: bond +4; take eleven is the one they use, and she's laughing in it) · Do it with her, two voices (followers +2,000, bond +3) · "You're better than that script." (honest: trust +4; "I don't write it. Gav does. I make it sound like I did."; two entries: need `{t:20}` adds `know:1`, her trust-30 reveal played as the choice's `then`; need `{tx:19}` without it) |
| 3 | `nour_stage` | **L4 wd3 or wd4 Afternoon**, `mia:marina` (variant `boatshow`), the show's interview stage (the side stage; the main stage is the 1M-follower reward, GDD 5.5) | She is hosting the interview stage and pulls you up between guests. In her ear, the stage producer says wrap it: Altamar's launch is on the main stage in two minutes and the cameras are swinging over. "Altamar can wait. He's waited for everything else. Two minutes. Go, go, go." | Spend them on your sponsor (sponsor mood +4) · "Ask me about Altamar." (wild: you needle Rafael from the side stage, ten seconds before his launch on the main stage; followers +2,500; `grudge:{nico:3}`; her bond +4: "Cheeky.") · The truth: "Fifty-eight grand to ride the tour. We had six." (honest: trust +5, followers +1,000, sponsor mood -2) |
| 4 | Dates | `nour_roof` (L4), `nour_aper` (R5), `nour_stilts` (R8) | See **Dates** below | Each new plan spark +6 (1.12) |
| 5 | `nour_crew` | **R3 wd5 Night** (Easter Saturday night; the Island Run is Monday, so not a race eve), `cay:sevenmile` at night (the venue's sand under the canopy lights) | The broadcast crew's barbecue on the sand: coolers, a radio, cable drums for chairs, no faces in focus but hers. She has a soda: "I'm on at nine." The cooler goes round; you take a drink or a soft drink. "These are my thirty. Best crew on any water." Then, lower: "Their pay's late again. Since February. Don't tell them I told you." | Coil cable with the riggers (bond +5; "The crew love you now. That's dangerous.") · "Why's their pay late?" (honest: trust +5; two entries: need `{t:40}` adds `know:2`, her trust-50 reveal as the `then`; need `{tx:39}` without it) · ♥ Dance with her to the cooler radio (wild; only if `sober`: you took a soft drink from the cooler. Two entries: need `{sober:true, spx:44}`: spark +6; need `{sober:true, sp:45, rom:[1,2,3,5,8]}`: spark +6 and a kiss on the dark end of the beach, secret ["*", 20, love], `hid:1`) |
| 6 | `nour_pier` | **R4 wd3 Night**, `dab:pier` (the pier lights over black water), after her night stand-up for the town feature; a free slot (Jordan's `jordan_big` is Saturday night, so the pier is not offered twice) | The crew packs the lights. She unclips the belt pack and the little red light goes out. "Off the record. What are you scared of?" | "Turn one." (`nour_told_fear`: bond +4; "Me too. Every time you go in.") · **One tell** (exactly one shows): "Tell her about someone" (need `{romn:1}`; `nour_told_love`, `told`: trust +6; two entries, need `{sp:30}` adds her jealousy +5, need `{spx:29}` without it) **or** "Tell her who you owe and why" (need `{debt:true, romnx:0}`; `nour_told_boyd`: trust +8; she goes very still: she knows the name) · ♥ Don't answer. Kiss her. (wild; need `{sp:45, rom:[1,2,3,5,8]}`: secret ["*", 25, love], `hid:1`; she clicks the light back on, laughing: "That's going nowhere near air.") |
| 7 | `nour_buyers` | **R5 wd5 Evening**, a conversation in Olbia's *Lantern* hub `olb_party` (5.5), beside Lux's, Venturi's and the chef's | Two people in linen at the stern rail, faces turned away. She holds a soda: "I'm on at nine." "The channel. They're buying next season. If I'm good this weekend, the booth's mine." | "Then be good." (bond +3) · "What does good mean?" (honest: trust +4; "Getting the story. Whatever it costs.") · ♥ "Dance with me before you're on." (wild: spark +6; need `{sober:true, rom:[1,2,3,5,8]}`). **Missed:** a text at midnight: "Big day Saturday. Be nice to me." (texts take no slot) |
| 8 | `nour_riser` | **R5 wd6 Evening**, Olbia's press scrum at `@pits` (the Molo Brin quay at dusk, the ferry's lit decks behind); `fixed:true`, var group `nour_riser` (A, B, C, then D the catch-all); the **host** of that scrum (no other beat held it); the **dark moment** for anyone flirting or further with her. The question changes by var; the shot does not | The riser. Her mic. Her on-air smile, one notch too bright. An hour ago Gav handed her a card Teo paid for, and she filled it in with what you told her off the record. She asks you live and looks at the lens, not at you. **A** (`nour_told_love`): "{mynum}, word is there's someone special. Want to tell the world who?" **B** (`nour_told_boyd`; the line carries the `case` tag): "{mynum}, who are you riding for on Sunday? Just yourself?" (a threat only you and she understand; sponsor mood -2 whatever you answer). **C** (`nour_told_fear`): "Turn one looked tight today, {mynum}. Does it scare you?" **D** (catch-all): "Is it true you can't afford to finish the season, {mynum}?" (sponsor mood -5, followers +1,000 whatever you answer). The sting is hers alone: she sold your off-the-record words to a card, and you decide whether they go out. | **One set; its words and effects by var.** "Answer it straight." (honest; her bond +2, and she can't look at you; `nour_riser_straight`). A: you say the name: `leak` of the love secret `told` recorded at `nour_pier`; followers +3,000, sponsor mood -3. B: "Myself." `tr_riser_defied`, `tk:{boyd:-5}`, `remember:"boyd"` ("Boyd will remember that."). C: followers +1,000, no launch cost. D: followers +1,000 · "Who wrote that question?" (bold, live: the truck cuts to a break; followers +3,000; `nour_qback`; her trust -6). A: no leak; that secret's weight +15. C: launch -0.005 in moto 2 · Walk off the riser (followers +500, her bond -4, launch -0.005 in moto 2: rattled; `nour_riser_walk`). A: no leak; that secret's weight +10. C: a further launch -0.005 (inside the cap) |
| 9 | `nour_gate` | **R5 wd7 Night**, `gate` (night), the departure (`ev:"travel"`), after Olbia's airport fine (`olb_fine`, if `olb_shells`; 5.5) | 1 a.m. She sits down one seat away with two machine coffees. "Gav handed me a card an hour before. The channel were on the yacht Friday." Then: "After, I asked who paid for it. 'A friend of the show.' Teo." Then: "Venturi had money on Camille in moto 2. I was the money's mouth." Vars A to C add: "And I filled it in from what you told me. I told myself it was for the feature." (Var `nour_qback`: "You asked the right question. On my show.") | "You picked the booth." (honest: trust +2, bond -6; "Yeah. I did."; two entries: need `{rom:[2,3,5]}` adds `rom:8`, on a break; need `{rom:[0,1,4,6,7,8]}` without it) · "Then stop reading his cards." (`nour_nocards`: trust +8, bond +4; "Gav'll bury me." "Let him try.") · ♥ "Sit with me. We'll fight on the plane." (wild: spark +6, bond +2; need `{rom:[1,2,3,5,8]}`; by boarding her head is on your shoulder. Shot: the gate at 1 a.m., her eyes closed, her cheek turned toward the lens). **Not in her romance** (need `{rom:[0,4,6,7]}`): "Forget it." (bond +2) in the ♥ choice's place |
| 10 | `nour_truck` | **R6 wd4 Evening**, `@pits` by night (the broadcast's uplink truck at the Zámoly paddock, rain starting on the roof), the evening before the storm hold | Gav's chair is empty. A card on the desk: Sunday's grid walk. "Teo wants me to ask if you'll ride into the storm." **Var A** (`nour_nocards`): the card is already in two pieces: "I told Gav no after Olbia. He says the channel will hear about it." **Var B** (catch-all): the card is whole. | **A:** "Let them hear." (trust +6, bond +4) · ♥ "Come out of the truck." (wild: spark +6; need `{sp:45, rom:[1,2,3,5,8]}`; the kiss in the rain: secret ["*", 25, love], `hid:1`. Shot: rain on the truck's roof light behind her, her face close) · "Is the booth worth less than that?" (honest: trust +4; "Ask me at Havasu.") · **B:** "Read it. Get your booth." (`nour_cards`: she keeps reading Teo's questions to Havasu, and tells you each one first; trust -4, bond +2; two entries: with `nour_told_boyd` also `nour_mouth`, which locks ♥ choices) · "Tear it up." (`nour_nocards`: trust +8, bond +4) · "Give it to me." (`nour_lever`: you hold Teo's card; ♥ locked while you do; trust -10; "Right. So that's who you are."). **Two chats** open from here: "Give it back" (her trust 30+, with `nour_lever`: `unflag` it, trust +6) and "Stop reading them" (her trust 40+, with `nour_cards`: `unflag` `nour_cards` and `nour_mouth`, `nour_nocards`, trust +6, bond -2: "Gav'll bury me. Fine.") |
| 11 | `nour_crown` | **R9 wd4 Evening** (free; Quinn's fire barrel is offered in the same slot), `@pits` (Copper Cove at dusk). **With `quinnhold`** (Quinn's burn still pending), it arrives instead as a voice note at **R9 wd4 Night** (texts take no slot), with two text replies: the ♥ one below and "Listened. Sleep." (bond +2) | Gav gave her the booth for the Crown motos: an audition, and the channel was listening. She comes down with the headset round her neck and plays you her call of your Crown moto 2 on her phone. | "You sounded like you'd been up there for years." (honest: trust +4, bond +4) · "You called Nico 'brave' all moto. He lifted in every rough zone." (funny, her hated tone: spark -3, bond +2; "Brave's the TV word for scared. Heard it.") (the Crown motos are Nico fear rounds, 3.2) · ♥ "Call it again. Just for me." (wild: spark +6; need `{rom:[1,2,3,5,8]}`; she calls your last lap again, quietly, in the dusk) |
| 12 | `nour_cams` | **R9 wd5 Night**, a tile in the bag run's briefing (`hav_bag`, 5.8); loyal only: her bond 60+, trust 60+, no `nour_lever` | She is live on the camera barge under the bridge for the freestyle show. A text: "Two boats in my wide shot aren't watching the show." She tells you where they sit and keeps every camera on the stage. | No choice. One patrol off the bag run (the ally rule, 2.8), whatever your side |
| 13 | `nour_mic` | **R9 wd6 Evening**, Havasu's press scrum at `@pits` (Copper Cove at dusk), after moto 3; `fixed:true`, var group `nour_mic` (A, then B the catch-all); the **host** of that scrum (no other beat held it); the **grand gesture** in var A. Var A: `seen:"nour_riser"`, `rom:[1,2,3,8]`, bond 60+, trust 40+, no `nour_lever` or `nour_mouth`. Var B: catch-all | **A:** The last scrum of the year. "{mynum}. Title maths. What do you need tomorrow?" You take the mic out of her hand. In her earpiece, Gav goes quiet. "Nine rounds you've asked me. One for you. What do you want?" She answers on air, in the voice from the tin booth: "The booth. I want to call the race." Shot: her empty hand half raised, the mic gone out of frame, riser lights on her face. **B:** The last scrum before the final: "{mynum}, title maths. What do you need tomorrow?" | **A** (sets `nour_micd` either way): ♥ "Ask me who it's for." (honest; need `{sp:45}`: she asks, live, "Who's it for?" "You." The kiss on the riser, on every screen: `{hid:0, flag:"nour_public", sp:12, fol:5000}`; not benched, the season ends tomorrow. Three entries by state, one shows: need `rom:[2]` adds `rom:3`; need `rom:[1,8]` adds `rom:2`; need `rom:[3]` no change) · Hand her the mic back (bond +10, trust +6; she finishes the scrum in her own voice; `hid` holds). **B:** "Modest." (need `{bx:49}`: sponsor mood +3) or, at her bond 50+ (need `{b:50}`), "Turn the mic round: what do you want?" (`nour_micd`: she says "The booth." on air; bond +8) · "Cocky." (followers +2,000, `grudge:{nico:3}`) · "Honest." (her trust +3). The booth can be won as a friend. |
| 14 | `nour_dock` | **R9 wd7 Evening**, the End of the Dock (6.2), only if she has the strongest claim | She is at the end of the dock with the belt pack in her hand and its red light off. Var A (she has the booth, below): "They want me upstairs next season. I said I'd ask you first." Var B: "Off the record." | The dock's own choice (section 6) |

**The booth** (read by #14 and the endings; no beat sets it). She gets the booth if **`nour_micd` and not `nour_cards`** (her own voice, on air, the night before the final), or if **`nour_cards` and not `tr_boyd_fell`** (she delivered the channel its stories and nobody found out how). With **`nour_cards` and `tr_boyd_fell`**, Teo's cards are in the case file and the channel lets her go. Otherwise she keeps the pontoon. `tr_boyd_fell` is set by the engine when `hav_bag` (R9 wd5 Night) resolves, so #14 on Sunday and the epilogue read the same value (7.2; `CODEFLAGS`, tech 6.1).

**Dates** (1.12; each plan's first use with her gives spark +6, a repeat +2; costs and energy as the plan; every date also offers a choice without ♥)

| Id | Plan | When and where | What happens | ♥ |
|---|---|---|---|---|
| `nour_roof` | `rooftop` | **L4 wd1, wd2 or wd4 Night**, `mia:tower` (The Thirty-Ninth) | There is a boat-show reception in the tower's ballroom every night of the show, and she is meant to be at tonight's. She orders soda and lime ("I'm on at nine."); you order a drink or a soft drink. Shoes off on the rooftop's edge, the causeway's lights over black water. With VOS signed, Vos at the next table: "Your sponsor's waving. Don't wave back." | The first kiss at the rail (spark 45+, flirting, `sober`; `hid:1`, secret ["*", 20, love]) |
| `nour_aper` | `olb_aperitivo` (Olbia's plan) | **R5 wd2 Evening**, `olb:corso` | Spritz glasses glowing orange under string lights; hers is a bitter orange soda ("I'm on at nine."), and you choose a spritz or a soda. She does every rider's voice, Nico's best. At the end, too lightly: "Be nice to me Saturday." (Four days before the riser.) | A kiss in the granite lane behind the lit church front (spark 45+, flirting, `sober`; `hid:1`, secret ["*", 20, love]) |
| `nour_stilts` | `stilts` | **R8 wd1, wd2 or wd3 Evening**, trip set `stilts`; offered only after `nour_riser` (`seen`) | Engines off among the stilt houses, lightning far out. She leaves the belt pack on the dock before you cast off. "No mics on the water." | The overnight: need `{leg:"R8", wd:[1,2,3], sp:55, t:40}` (no moto the next day); the four-panel cut to black (1.4); `hid:1`; the morning at `niceplace` |

**Győr's last night** (the second overnight; a beat, not a date)

| Id | When | What happens | Choices |
|---|---|---|---|
| `nour_wrap` | **R6 wd7 Night** (the last night; travel follows), `teamhotel` at night (the paddock closes at 21:00, so the show's wrap drinks end in the lobby bar); only with `nour_nocards` | The show is wrapped and the crew are gone to the airport hotel. She has a soda: "Six a.m. flight." She has the lift key in her hand and hasn't decided what it's for. | ♥ "Go up." (need `{sober:true, sp:55, t:40, rom:[1,2,3,5,8]}`; `hid:1`): the threshold she can still refuse, her face close to the lens (the kiss panel), the insert (`night:true`: the belt pack on a hotel desk, its red light dark), black ("The red light stays off."), the morning at `niceplace` · "Not tonight. Get your flight." (bond +4, spark +2) · "Tell me about the booth." (honest: trust +4; she talks until the bar closes) |

**Kiss and morning** (made once per casting, reused with new captions): the kiss: her face close to the lens, eyes half closed, the belt pack's tally light dark and out of focus below. The morning: `niceplace` by day: the suite's balcony over water, two coffees, both dressed, a script on the table, its lines too small to read, a pen across it.

**Calls and texts** (she is with you on race legs; these cover the rest)
- **R1 wd7 Night**, a text: with `nour_hosp_wild`: "You pointed at the world champion on my riser. Camille's people want your head. Don't do it again." Catch-all: "Friday was fine. You'll be better on the riser by Pattaya."
- **L2 wd5** (Noche Buena), a voice note from Sydney: her grandmother's kitchen, twenty people shouting. "Merry Christmas from thirty-five degrees."
- **L7**, one video call: `{id:"nour_vc_l7", leg:"L7", wd:3, slot:"n", vc:true, remote:true}` (a free Night, 2.4), from a hotel room somewhere the channel sent her: "They had me read the weather. I nailed the weather."
- **R7 wd3 Night** (the night Quinn's villain lands), a text: "Two cameras on you this week. Mine's the one that can't be edited. Sorry. Also not."
- **A hard crash:** the call from the truck at the break (above).
- She is a candidate for the gap question, "Who did you call most?"

**Leak** (avoidant, 1.13). At a leak or jealousy 65 she withdraws on air: at the next press conference she asks you the hardest question she has, flawlessly, in the bright voice, and doesn't come to the box after (bond drops instead of a fight). **Confess:** she clicks the belt pack off: "Thanks for telling me off the record." **Lie** (odds as 1.13): it works, or "I read faces for a living." **Blame the moment** (a kiss only). **Walk out:** she lets you. An ultimatum from you pushes her further away; she has none of her own. A leaked love secret with her also sets `nour_benched`.

**If neglected** (betrayal by neglect, GDD 5.4): `nour_cold`, `fixed:true` at **R8 wd6 Evening**, the home round's press scrum (unhosted), when the engine names her the strongest candidate. She asks the personal question with the name already in it: `leak` of your heaviest open love secret, on air, and sponsor mood -10 (she has burned what you built with your sponsors and with whoever you love); no bench (she chose it, and Gav loves it). Choices: "Answer it." (followers +2,000) · Walk off the riser (launch -0.005 in moto 2). Her act lands on Saturday evening, one slot before the others in 4.20, because her weapon is the riser; it is a love leak, not the law, so it does not set `tr_case_tip`.

**Endings** (epilogue card variants)
- **The booth** (`nour_micd` without `nour_cards`, or `nour_cards` without `tr_boyd_fell`): next season's first moto is called in her voice. The card: a booth window over a start line at dawn, two headsets on the desk. "Upstairs. Finally."
- **With you** (`nour_public`, and Together or All in at the dock): the booth or the pontoon, and you in every call: "I'm not allowed to say 'we' on air. I say it anyway."
- **The pontoon** (no booth): the same riser next season, and a better question.
- **Off the air** (`nour_cards` and `tr_boyd_fell`): Teo's cards turn up in the case file and the channel lets her go. The last panel: a dirt track on the western edge of Sydney on a Saturday night, a tin booth, her voice over the speakers, happier than on any pontoon.
- **Far** (state Far): "Sydney in January. Come and hear a real track."

---

## 4. Miami (`mia`)

### 4.1 Miami at a glance

| | |
|---|---|
| **World line** (for prompts) | Present-day Miami, Florida, United States: shallow green Biscayne Bay inside the barrier islands, the Atlantic outside, a working river through downtown, humid haze, afternoon thunderheads, royal palms and sea grape, terrazzo and jalousie windows, chain-link and coral-rock walls, iguanas on seawalls, pelicans on pilings. |
| **Accent colour** | Teal `#14a3a3` (the bay at noon) |
| **Allow** (may be named) | Miami, Florida, Biscayne Bay, the Miami River, Virginia Key, Key Biscayne, the Rickenbacker Causeway, Hialeah, Westchester, Calle Ocho, Brickell, Coconut Grove, Haulover, Homestead, Key Largo, the Keys, Stiltsville, the Everglades, the Atlantic, the Gulf Stream, St. Petersburg |
| **Deny** (never named; say instead) | Miami Marine Stadium ("the old stadium", "the Basin"); every real agency (no Miami-Dade Police, FWC, Coast Guard, CBP, DEA: say "the county marine unit", "the task force", "customs"); every real business, hotel, marina company, boat brand, club, artist and politician; Domino Park by name ("the domino tables"); "Thunder Alley" by name in any crime scene ("the old speedboat strip"); Dinner Key and its marina ("the marina in Coconut Grove"); Little Havana, Little Haiti, Ocean Beach (1.1) |
| **Rules of the water** (get them right) | No riding a ski from half an hour after sunset to half an hour before sunrise (so every night run is illegal twice over); life jackets and lanyards; manatee and no-wake zones; boater ID. The rock pit is private, legal water by the owner's leave. |
| **Weather by leg** | L0 and L2: dry season, breezy, glass at dawn. L4: dry and bright. L7: the wet season starting; 3 p.m. lightning. R8: peak hurricane season, heat index over 100°F, king tides, **Hurricane Quilla** (an invented name never used on the Atlantic lists). |

**Care notes for Miami** (research 6): Cuban exile politics vary by generation: never write all Cubans as one opinion. Santería and Vodou are respectful or absent. Spread virtues and vices across communities: Boyd is a white Floridian, Vos is from Ohio, Teo is Chilean, Rafael is Cuban-American, and the heroes are as mixed as the city. **The river's working freighter trade is not the crime**: the freighters loading for Haiti across from the river yard are background and dignity; Boyd's crate never travels on them. Hurricane Andrew, the Surfside collapse, the 1980 uprising and migrant deaths at sea are background and empathy only, never plot. No real politicians, police units, gangsters or artists; the Basin's graffiti has no legible words and no real artist's style. Miccosukee and Seminole lands are background. Spanish is everywhere: write it as people use it (a word, a phrase), never as a joke.

### 4.2 Miami places

Every business is invented. Neighbourhoods are real. Map (400 wide, roughly): Hialeah and Bay 7 at the top left; Westchester bottom left; Calle Ocho centre; the river yard centre right; Brickell right of it; Altamar Marine top right; Haulover far top right; Floodgate on the river just upstream of the river yard; the Coconut Grove marina bottom centre; the Basin bottom right across the causeway; Boyd's stilt house off the map's bottom-right corner on the flats (boat only).

| Id | Name | Kind, roles | Hours | By day (photograph, no people in focus) | By night |
|---|---|---|---|---|---|
| `bay7` | **Bay 7**, Tropic Flex Center, Hialeah: the shop, with the loft above it | shop · `stay`, `work` | Always (yours) | A roll-up door half open on a cinder-block industrial strip, sun hammering the concrete apron; inside under fluorescent tubes, the ski on its stand, a box fan, a red toolbox with a prayer card taped to it, a coffee can of zip ties; chain-link and one royal palm beyond | The roll-up lit from inside, the rest of the strip dark under one sodium light, a trailer fender, moths at the tube |
| `casa` | **Chela's house**, Westchester | home · `eat` | 06:00–22:00 | A single-storey concrete house painted pale green, jalousie windows, a mango tree over a carport with a long table and folding chairs, a small saint in the garden, chain-link with bougainvillea | The carport under one bulb, plates under foil on the table, a television's glow through the jalousies |
| `window` | **Café Sereno**, a walk-up coffee window on Calle Ocho, with the domino tables in the shade | café · `eat` | 06:00–20:00 | A walk-up window in a pastel wall, thimble cups of colada on the counter, a domino table under a shade tree with tiles mid-game, a rooster on the pavement | The window shuttered, a string of bulbs over the empty domino table, a scooter parked against the wall |
| `dock` | **Cutline Rentals** dock at Haulover, and the sandbar inside the inlet | marina · `water`, `beach`, `work` | 08:00–19:00 (the sandbar Sat and Sun afternoons) | A floating rental dock lined with identical plain rental skis, the inlet's standing waves beyond at ebb, condo towers behind | The dock chained, one light on a piling, white water in the dark inlet |
| `basin` | **The Basin**, Virginia Key: the old stadium and its water | venue · `pits` (R8), `water` | 06:00–20:00 | The long cantilevered concrete grandstand's folded roof under layers of graffiti (no legible words, no real artist's style), flat green water, the downtown skyline across the bay, mangroves at the edges | The grandstand black against the city's glow, work lights along the basin's edge |
| `showroom` | **Altamar Marine**, on the old speedboat strip | dealer · `work` | 09:00–19:00, Mon to Sat | A glass showroom of glossy crimson hulls on carpeted stands under showroom light, palms along the lot, the Intracoastal behind | The showroom lit behind glass, the lot empty, one crimson ski lit like jewellery |
| `tower` | **VOS Capital**, a Brickell tower, and **The Thirty-Ninth**, its rooftop bar | office and bar · `bar` | Office 10:00–19:00; bar 18:00–02:00 | A glass-and-chrome lobby with a chrome wave sculpture, the bay through floor-to-ceiling glass, a cruise ship sliding past, linen sofas | The rooftop: a lit infinity pool's blue glow, the towers lit, the causeway's lights over black water |
| `marina` | **The marina in Coconut Grove** (unnamed; never "Dinner Key"): the *Lantern*'s slip and **Halyard Marine**'s counter | marina · `work`, `water` | 07:00–23:00 | Rows of moored sailboats and one tall white motor yacht (the *Lantern*) at the end of a long dock; banyans over the road; a peacock on a bollard; a small dealer's counter with parts on pegboard and no logos | Halyards ringing on masts, the yacht's deck lights and masthead anchor light, black water |
| `stilt` | **Boyd's stilt house** on the flats (boat only) | house | Boyd's | A weathered wooden house on pilings over pale green shallows, a long dock, a center-console boat tied off, the skyline tiny on the horizon | Amber windows over black water, a lantern on the dock, stars |
| `riveryard` | **The river yard**, Miami River: Hap's trawler *Slack Water*, Yoyi's container studio, the respray bay, and the **fish house** at the gate | yard · `work`, `eat` | Always | Gravel, boats on blocks, a shipping container painted matte black with a window cut in it, an old wooden trawler at the bulkhead, freighters across the river stacked with bicycles and mattresses, a drawbridge rising | Sodium light, the container's window glowing blue from studio lights, the trawler's cabin lamp, a freighter's deck light |
| `floodgate` | **Floodgate**, a club in an old flood-control pumping station on the river, a few hundred metres upstream of the river yard; where Lux first sang | club · `party` | 22:00–05:00 | A squat brick pumping station with tall arched windows, a loading dock, a rusted sluice gate, palms, the river behind | A line along the brick wall under one sodium light, the arched windows pulsing violet and amber, the loading-dock door open on a low stage, the river black |

**Trip sets** (reached only by beats and date plans; one light each unless marked): `stilts` (Stiltsville at sunset: stilt houses on pilings, engines off, lightning far out), `rockpit` (the rock pit at dawn: white limestone edges, cement plants, glassy green water, buoys you set yourself), `fireboat` (the county fireboat station's dock: a red-and-white fireboat with no markings, coiled hose, by day and by night).

**Fallback venue** (R8 only if the vote fails): `stpier`, a pier paddock at St. Petersburg on Tampa Bay (day only, plus the race moments).

**Event and weather variants** (8): `casa-storm` (accordion shutters shut, palm fronds flying, green-grey light), `casa-noche` (Noche Buena: string lights over the carport table, a roasting box smoking in the yard), `casa-flood` (after Quilla, unpaid roof: a water line on the walls, furniture drying on the lawn), `basin-race` (canopies, buoys, a crowd far off in the grandstand), `basin-storm` (whitecaps on the basin, green storm light), `marina-boatshow` (white tents, glossy hulls on stands, carpet on floating docks, flags without logos), `tower-raid` (the lobby taped off, file boxes, blue light on glass, no insignia), `dock-sandbar` (dozens of boats anchored in waist-deep turquoise water, speakers on bows, nobody in focus).

**What you can do there**

| Place | Action | Slot | Money | Energy | Other |
|---|---|---|---|---|---|
| `bay7` | Service the ski with Rory | Afternoon | $350–900 by wear | -15 | Wrench XP +15; wear reset |
| `bay7` | Train | Morning | — | -20 | Fit XP +15 |
| `bay7` | Sleep in the loft | Night | — | +70 | — |
| `bay7` | **Wash**: parts invoices (once you hold dirty money) | Any | 25% cut, up to $10,000 a leg | — | heat +3, case +2, a crime secret with Rory if he doesn't know |
| `casa` | Eat at Chela's | Evening | — | +15 | mood +5, Chela bond +1 |
| `casa` | Fix something for Chela | Morning | — | -10 | Chela bond +4, Wrench XP +5 |
| `window` | Colada | Morning | $3 | +10 | hear the morning radio |
| `window` | Dominoes with the elders | Morning | win or lose $20 | -5 | Charm XP +10, mood +5 |
| `window` | **Chela's dime book**: $5–$50 on your own next moto | Morning | pays 3:1 on a podium, in clean dimes | — | comedy only; never a crime |
| `dock` | Rental-dock shift | Afternoon | $140 | -20 | Ride XP +5 |
| `dock` | Practice in the inlet at ebb | Morning | — | -20 | Ride XP +10; risk of a dunk (mood -3) |
| `basin` | Permitted practice laps (through Nadège) | Morning | — | -20 | Ride XP +10 |
| `rockpit` | Dawn laps at the rock pit | Morning | — | -20 | Ride XP +10; a date plan |
| (any) | Coaching kids at the rock pit (from L4) | Morning | $200 | -20 | Charm XP +5 |
| `marina` | Halyard's counter: parts, the $14,000 used spare, Lourdes's demo ski | Afternoon | as priced | — | — |
| `marina` | A boat delivery | Morning to Evening | $400 | -30 | one of them is Boyd's (`mia_delivery_boyd`: heat +5 if checked) |
| `marina` | Halyard dealer day (if signed) | Afternoon | — | -10 | sponsor mood +3 |
| `tower` | Vos content day (if signed; two a home leg) | Afternoon | — | -15 | followers +2,000 |
| `riveryard` | Studio session with Yoyi | Afternoon or Night | $250 (free at Yoyi bond 60) | -15 | Flow XP +15; write and record (tap game) |
| `riveryard` | Respray | Night | $1,800 dirty | — | clears the description, heat -15 |
| `riveryard` | Boyd's man's parts (illegal) | Night | dirty, $2,000 | — | top +0.01; any win invites a protest |
| `riveryard` | **Wash**: Yoyi's "royalties" (Yoyi bond 50) | Any | 20% cut | — | a crime secret with Yoyi |
| `tower` | **Wash**: Vos's fund (if signed) | Any | 10% cut | — | every dollar is evidence: case +5 when Vos falls |
| `floodgate` | **A club show** (tap game), from L2 once a first track exists; once a home leg | Night | $600–$2,500 by music rep | -15 | followers +1,000 to +8,000 by the show; music rep +5; Flow XP +10; Lux's home show (R8) is here |

**Runs on the bay** (Miami only, always at Night, every one illegal twice over: night riding and the cargo). Each is a run in run mode (`run` effect) whose patrols come from your heat (GDD 5.3); results are **Made it · Lost them · Cargo gone · Pinched**, and every run sets `mia_run_any`.

| Run id | When it is offered | Route | Pay | Notes |
|---|---|---|---|---|
| `mia_run_l0` | L0 wd5 Night (fixed): the flash-forward played for real, if you took Boyd's freight | The river yard to a boat off the causeway | $2,000 dirty | Otherwise `ronny_case` plays instead (4.7) |
| `mia_run_inlet` | L4 wd4 Night (`boyd_inlet`), if you owe Boyd or took his freight | Through Haulover inlet at ebb, under a spotlight | $3,000–$12,000 dirty by the cargo | 4.14 |
| `mia_run_crew` | **Repeatable**: once per home leg, any free Night from L2, offered at `riveryard` by Boyd's crew if you owe Boyd or hold `mia_boyd_freight` | The river mouth to a boat in the lee of Virginia Key | $1,500 dirty, +$500 per run done | Each one done raises the next one's patrols by one; refused three times, Boyd's crew stops asking |

### 4.3 Who is where in Miami (summary)

| Person | Usual places |
|---|---|
| Chela | `casa` all day; `window` Tue, Wed, Thu, Sat mornings |
| Yanet | `casa` evenings; `bay7` Friday evenings (the books); `window` Saturday mornings |
| Hap | `riveryard` (lives aboard); `dock` at dawn on day 2 of L0, L2, L4 |
| Ronny | `dock` by day; `bay7` Tue and Thu evenings |
| Nadège | `basin` evenings; `tower` Tue and Thu mornings; the boat show (`marina`) on L4 afternoons |
| Ari | `dock` (the flats) Tue and Thu at low-tide dawn; `basin` edge Mon and Wed afternoons (the lab's seagrass plots); `window` Friday evenings |
| Marlo | `marina` (the *Lantern*) L0 to L7 Fri; again R8 |
| Yoyi | `riveryard` from 13:00 to 04:00; `window` Sunday mornings |
| Reese | `fireboat` on shift days; `dock` weekend afternoons (fireboat standby at the sandbar); `window` mornings after night shifts |
| Vale | `basin` Mon, Wed, Fri mornings (shoots); `dock` weekend afternoons (the sandbar); `tower` Thu to Sat nights; `marina` at the boat show and the yacht party (L4); `casa` at Noche Buena if invited and at the fitting (L7); Bay 7's loft on the talk night; the R8 pits from race morning; Olbia's cove and corso in R5 |
| Vos | `tower`; his party on the *Lantern* (L4 wd3) |
| Boyd | `stilt`; `marina` Tuesday afternoons; `window` never (Chela knows his face); the grandstand on the home round's Sunday |
| Brito | patrol (`dock` afternoons; `basin` mornings on the home round); `window` Wednesday mornings (colada with Chela) |
| Rory | `bay7`; `window` Mon, Wed and Fri mornings |
| Nour | `marina` (the boat show's interview stage) L4 wd2 to wd4 by day; `tower` L4 nights wd1, wd2, wd4; the Basin from R8 wd1; the team hotel through Quilla (R8 wd4) |
| Lourdes | `marina` (Halyard's counter) |
| Rafael | `showroom` |
| Lionel | phone; `tower` lobby in a crisis |
| Kerr | phone; `stilt`-adjacent water in a boat at R8 |

---

### 4.4 Chela Ruiz (`chela`)

| | |
|---|---|
| **Age, gender** | 81, woman (she/her). One casting. Not romanceable. `dz` fear. |
| **Role** | The grandmother who raised you from twelve, "when there was nobody else". Retired seamstress. Runs a dime book on your motos at the domino tables. Her arc is **Before the Storm**. |
| **Schedule** | Special rows first (1.11): `["@pits",10,17,{leg:["R8"],wd:[7],when:{noflag:"mia_roof_flood"}}]` (in the grandstand with a cooler) · `["window",7,10,{dow:[2,3,4,6]}]` (Wednesday is colada with Brito) · `["casa",6,22,{}]`. (Sunday church, 09:00–11:00, falls between anchor hours, so it needs no row; it is texture for her lines.) |
| **Look** | Tiny (four foot ten), light-brown skin with deep laugh lines, sharp dark eyes behind reading glasses on a beaded chain, white hair set every Saturday; a floral housedress, a cardigan against the air-conditioning even in August, a small gold cross, house slippers she wears to the window too. |
| **Voice** | Cuban-born, Spanish and English mixed mid-sentence; bossy, funny, devout, practical. Insults as love ("You look like a racer, which is not a compliment."). Never says "I love you"; says "Eat." Calls you "corazón" or "kid" (never mijo or mija). Comments on everyone's weight, job and posture. Live lines: will talk about anything except her husband's death; turns every topic to food or church. |
| **What you learn** | **30:** she came alone at seventeen with one suitcase and a sewing machine, and sewed wedding dresses in a back room in Hialeah for forty years. **50:** her husband Armando built the house with his brothers in 1971; the roof is the last thing he touched before he died. **70:** a coffee tin in the freezer holds $4,000 "for your funeral, because racers die". She offers it to you, for the roof or for your season. |
| **Ties** | Yanet 3 · Hap 2 (they've known each other forty years; she disapproves of him and feeds him) · Brito 2 (colada at the window on Wednesdays; Brito's mother sewed beside Chela for twenty years) · Rory 2 · Vale 2 (she sews Vale's samples and feeds Vale; Noche Buena) · Nadège 1 · Ronny 1 · every Miami partner 1 to 3 by how often they've eaten at the table. |
| **Race reactions** (fear) | Win: relief, then the dime book pays out ("Seven dollars! Your fault."). Podium: she tells the whole window. Points: "Did you eat?" Back: "Did you eat?" DNF: comfort, a list of saints. **Hard crash:** worry +25 and a call at once, in tears, then furious. |

**Beats**

| # | Id | When | What happens | Choices and effects |
|---|---|---|---|---|
| 1 | `chela_sunday` | **L0 wd1 Evening** (fixed, 5 panels) | Sunday at Chela's under the carport. "Sit. You look like a racer, which is not a compliment." Yanet, Ronny, Hap at the table. Your phone, face down, buzzes: **Marlo**. Everyone can read the name. | Answer at the table (Marlo spark +6, Chela bond -2) · Let it buzz (Chela bond +3; a "Coward." text from Marlo at night) · Hand the phone to Chela, who invites Marlo to next Sunday (Chela bond +6, Marlo spark +4, `mia_marlo_sunday`) |
| 2 | `chela_book` | **L0** any Tue or Thu Morning, `window` | Chela's dime book: the elders are taking dimes on your first moto in Doha. Chela holds the notebook. "Three to one you finish top five. I put five dollars against you, for luck." | Bet on yourself ($5 to $50, clean; pays 3:1 on a podium) · Ask her to bet on you (Chela bond +3) · Laugh (mood +3) |
| 3 | `chela_calls` | **Every road Sunday, Night** (`remote`) | The call: "Did you eat?" Then the result, from the window's point of view. | Answer (contact; bond +1) · Decline (she calls Yanet) |
| 4 | `chela_letter` | **L2 wd5 Evening** (fixed): **Noche Buena** | The roasting box, the cousins, the string lights. Yanet reads the insurer's letter aloud: the house is dropped at renewal. Chela says it's nothing, then that she will never leave. Who sits beside you is the first seat chosen at this table. **Part:** Vale's `vale_noche` (4.16 #3), two `var` panels on `mia_vale_noche` and no choice of its own. | "I'll fix the roof." (`mia_roof_promise`: a promise, trust +5) · "Yanet, what are the options?" (Yanet bond +4; Chela cold for the evening) · Say nothing and hold her hand (bond +4) |
| 5 | `chela_quote` | **L4 wd2 Evening** (fixed) | The roofer's quote: **$18,000 by 1 September**. The roof clock appears under the Next line. At trust 70 she brings the coffee tin. | Pay something now (`roof` $1,000 to $5,000) · Take the tin (+$4,000 toward the roof; trust +5; she cries once) · Refuse the tin (bond +5; "Stubborn. Like him.") |
| 6 | `chela_billboard` | **L7 wd1 Evening**, only with `mia_vos_signed` | Your face is on Vos's billboard over the causeway. "Who is this man with all the teeth? Why is he touching your shoulder?" | Explain Vos (comedy; nothing) · "He pays." (Chela: "So did the Devil.") |
| 7 | `chela_rival` | **R8 wd3 Evening**, only if you invited Camille or Nico | A rival at Chela's table. (Camille: 3.1 #11. Nico: Chela knew Rafael's mother; she makes Nico wash dishes.) | Nico bond +6 · Camille bond +8 |
| 8 | `chela_storm` | **R8 wd4** (4.20) | Quilla. Shutter the house or ride the press duel. The storm night at the house if you're there: candles, the radio, the mango tree going over. | Shutter (Chela bond +10, worry -10; less damage) · Ride the duel (cash and grudge; Yanet shutters alone) |
| 9 | `chela_after` | **R8 wd5 Evening** (after the riders' meeting) | The street eats its thawing freezers on the sidewalk, every house's meat on every grill. The roof held (`mia_roof_paid`), or didn't (`mia_roof_flood`: the claim is denied; Chela will move to a cousin's in Kendall). | Promise to fix it after Havasu · Hold her · Pay what you have now |
| 10 | `chela_noche` | **Epilogue** | Noche Buena under a new roof, or at the cousin's. | Section 6 |

**Endings:** **The roof holds** (she has the cousins over to admire it, and hangs your plate on the carport post) · **The cousin's** (a smaller table, the same food, the same saint) · **Visiting day** (if Pinched: she brings food the guards won't let in, and argues) · **The tin** (if you took it and won Plate One, she buys a new saint).

---

### 4.5 Yanet Ruiz (`yanet`)

| | |
|---|---|
| **Age, gender** | 34, woman. One casting. Not romanceable (your sister in all but blood). `dz` fear. |
| **Role** | Chela's granddaughter. A dispatcher at the port (invented terminal, never named); keeps your books, reads your contracts, pays the bills you forget. Wants law school at night. In Act IV she buries what she knows or takes it to Brito. |
| **Schedule** | Special rows first (1.11): `["@pits",9,18,{leg:["R8"],wd:[6,7]}]` · `["bay7",18,21,{dow:[5]}]` (the books, Fridays) · `["window",8,10,{dow:[6]}]` · `["casa",17,22,{}]`. Weekdays 06:00–15:00 at the port (no row: phone only). |
| **Look** | Tall, sharp cheekbones, light-brown skin, black hair in a tight bun, thin gold hoops; a hi-vis vest over a black polo, a lanyard of blank badges, a pen behind the ear; off work, a plain black dress and sneakers. |
| **Voice** | Rapid, sardonic, bilingual, in lists ("Three things."). Protective by attacking. Texts in capitals when angry. Calls you "racer"; when it's serious, she stops calling you anything. |
| **What you learn** | **30:** she failed the law-school entrance exam once and never told Chela. **50:** she has paid Bay 7's rent twice from her own savings. **70:** copies of Teo's manifests sit in a shoebox under Chela's bed. |
| **Ties** | Chela 3 · Rory 3 · Brito 2 (Brito texts her) · Vale 2 (she reads Vale's contract like a freight manifest; they become friends who argue) · Hap 1 · Lionel 1 (she despises his billboards and respects his work). |
| **Race reactions** (fear) | Win: a spreadsheet of what the purse pays off. Podium: "Claim filed?" Points: "Freight's covered. Barely." Back: "We'll talk about money." DNF: "Are you hurt? Then we'll talk about money." **Hard crash:** a call, and she's on the next flight if it's in the US. |

**Beats**

| # | Id | When | What happens | Choices and effects |
|---|---|---|---|---|
| 1 | `yanet_clause` | **L0 wd1 Afternoon** (inside the Bay 7 scene) | Voice note: "I read your three offers. One's a trap. Clause fourteen." | Read clause 14 (Vos: no public scandal at 2+ bars) before choosing |
| 2 | `yanet_hook` | **L0 wd1 Night** | "Abuela says you didn't eat." | Reply (bond +1) |
| 3 | `yanet_invoices` | **L2 wd2 Afternoon** (fixed), `casa` carport, laptop | Teo's freight invoices are paid through VOS Capital. "Why does a crypto fund pay a forwarder in cash equivalents?" | "Show me." (`mia_yanet_knows`; trust +5) · "Stop looking." (trust -5: "You know something.") · "Who else knows?" ("Nobody. Yet.") |
| 4 | `yanet_school` | **L4**, any Evening, `casa` | Night law school: a $1,200 deposit by Friday. | Pay it (clean; bond +8, `mia_yanet_school`) · A reference from Lionel (needs Lionel met) · "Do it yourself." (she does; trust +2) |
| 5 | `yanet_brito` | **R4**, by phone, at 2 light bars | "Brito texted me. Brito knows Abuela. BRITO KNOWS ABUELA." | Calm her (worry -5) · Lie (`lie`; secret crime ["yanet", 20]) |
| 6 | `yanet_confront` | **L7 wd3 or wd4 Evening**, `bay7`, with any crime flag | The invoices and your trailer's schedule on the workbench. "Tell me I'm wrong." | Truth (trust +10, worry +20) · Lie (lie; secret crime ["yanet", 30]) · "Stay out of it." (trust -10) |
| 7 | `yanet_shoebox` | **R6**, by phone after the storm hold | The manifests in the shoebox. **Brito side:** she takes them in (`mia_yanet_brito`: evidence; case on Boyd; a Havasu evidence card). **Other sides:** she buries them (`mia_yanet_buried`) if her trust in you is 50+; under 35, she takes them to Brito anyway (and tells you after). | — |
| 8 | `yanet_storm` | **R8 wd4** | If you rode the press duel, she shutters the house alone, in the rain. | Bond -5 unless you come by Night |
| 9 | `yanet_vote` | **R8 wd2** | She reads the commission's agenda aloud like a racing form. | — |

**If neglected** (bond 60+, trust 35 or less for 7 days, home-round week): she takes the shoebox to Brito with your name in it, not just Teo's (case +15 on you).

**Endings:** **Night school** (a textbook at the Noche Buena table) · **The port** (she's promoted; she hates it) · **The witness** (with `tr_side_kerr`, the empty chair is yours; she sets a plate anyway) · **Done with you** (trust -1 stage: she pays Chela's bills and doesn't call you).

---

### 4.6 Hap Boykin (`hap`)

| | |
|---|---|
| **Age, gender** | 76, man. One casting. Not romanceable. `dz` proud. |
| **Role** | Keys-born offshore racer from the eighties who did five years federal (1988 to 1993) for something he and Boyd did together; Boyd's old running partner. Teaches Ride at dawn. Lives aboard *Slack Water*, an old wooden trawler at the river yard. His arc is **The Heron**. |
| **Schedule** | `["dock",6,9,{leg:["L0","L2","L4"], wd:[2]}]` (the dawn lesson) · `["basin",6,9,{leg:["R8"], wd:[3], when:{flag:"mia_heron_restored"}}]` (the last ride) · `["riveryard",5,21,{}]` |
| **Look** | Lean and leathered, deeply tanned white skin, a white beard cut short, pale-blue eyes in deep creases, a rope-burn scar on one forearm; a faded denim work shirt with the sleeves rolled, khakis, bare feet or deck shoes, a captain's cap with no badge. |
| **Voice** | Slow Keys drawl; salt metaphors; never wastes a word; swears beautifully. Calls you "kid". Teaches with questions ("Where's the wind going?"). Never explains the past unless asked twice. |
| **What you learn** | **30:** he can read a squall by the smell. **50:** he did five years for Boyd and Boyd never once visited. **70:** what's in the Heron: Boyd's 1987 ledger, sealed in the foam, his insurance for thirty-five years. |
| **Ties** | Boyd 3 · Chela 2 · Rory 2 · Brito 2 (she gave him a pass once, in 2004, for a bilge pump he wasn't supposed to have) · Rafael 1 (they raced in 1985) · Yoyi 1 (neighbours at the yard) · Nico 1. |
| **Race reactions** (proud) | Win: "Told you." Podium: "Read the water, didn't you." Points: "Next time look up." Back: "You fought it." DNF: comes by with beer you're not allowed. **Hard crash:** proud stance: comes to the dock when you land, says nothing, ties your boat. |

**Beats**

| # | Id | When | What happens | Choices and effects |
|---|---|---|---|---|
| 1 | `hap_lesson1` | **L0 wd2 Morning**, `dock` (playable, free) | Read the water: glass, wind lines, the colour of shallows. | Ride XP +25, `mia_hap_lesson1` |
| 2 | `hap_lesson2` | **L2 wd2 Morning**, `dock` | Wind against tide: why the inlet stands up at ebb. | Ride XP +25, `mia_hap_lesson2` |
| 3 | `hap_lesson3` | **L4 wd2 Morning**, `dock` at ebb (rough) | The rough-water lesson: "Don't fight it. Ride the back of the wave. Look where the water's going, not where it is." This is the lesson you can pass to Nico at Toba. | Ride XP +25, `mia_hap_lesson3` |
| 4 | `hap_heron` | **L4**, any Evening, `riveryard` (trust 30+) | He shows you the Heron under a tarp: a runabout race hull he built in 1994, the last thing he built before he quit the water. "Heavier than what they make now. Honest, though." | "Can we fix it?" (`mia_heron_seen`) |
| 5 | `hap_dx` | **L7 wd2 Morning** (fixed) | He's not at Haulover. You find him on *Slack Water* with a scan in an envelope. Months. | Stay (bond +8) · Ask what he wants (he says: "One more ride.") |
| 6 | `hap_search` | **L7 wd3 Morning** (fixed) | Boyd's men tossed *Slack Water* in the night. The Heron's tarp wasn't touched. | Call Brito (`mia_hap_brito`; Hap trust -5: "I don't call cops.") · Go to Boyd's (4.14) · Stay with Hap |
| 7 | `hap_restore` | **L7 wd3 and wd4 Afternoons** (offered, 2 slots) | You and Hap restore the Heron as your spare. In the foam of the left sponson: a sealed ledger. | `mia_heron_restored` (a spare: impound no longer costs a rental), `mia_ledger_found`, then: give it to Boyd (`mia_ledger_boyd`: your debt to Boyd is cleared; Hap trust -40, scar 30/30) · give it to Brito now (`mia_ledger_brito`: evidence; Boyd's case +; Hap trust -10) · keep it (`mia_ledger_kept`: a Havasu evidence card worth two) · let Hap decide (`mia_ledger_hap`: "Burn it the day I go.") |
| 8 | `hap_lastride` | **R8 wd3 Morning**, `basin` at first light, with `mia_heron_restored` | Hap's last ride on the Heron, one slow lap of the Basin. You hold the stern. | With `mia_ledger_hap`: at the dock he hands you the ledger (trust 60+) or burns it in a coffee can (`mia_ledger_burned`) |
| 9 | `hap_call` | **R9 wd7**, by phone, the first stop on the walk along the shore (`hav_shore`, 5.8), before the End of the Dock | He watched it on Yoyi's phone. | — |
| 10 | `hap_ashes` | **Epilogue** dawn panel (if `hap_lastride` played) | His ashes go out three nautical miles at dawn. Who's on the boat is decided by your season. | Section 6 |

**If neglected:** he gives Boyd the Heron's key on Saturday night of the home round, and your spare is gone by race morning.

**Endings:** **The last ride** (and the ashes at dawn) · **Never rode again** (no Heron: he dies in the winter; Chela tells you at Noche Buena) · **Betrayed** (`mia_ledger_boyd`: he never speaks to you again; the epilogue shows *Slack Water* sold).

---

### 4.7 Ronny Pierre (`ronny`)

| | |
|---|---|
| **Age, gender** | 22, man (Jean-Rony). One casting. **Not romanceable**, and never flirted with. `dz` thrill. |
| **Role** | Haulover rental-dock prodigy who rides rental skis through the inlet with impossible lines; your best holder (launch +0.01). Haitian-American, from North Miami; his family needs his pay. Boyd's crew pays him $500 a leg to report where your trailer sleeps on US legs; at trust 60+ he tells you and can feed them false times. Three podiums from you and Lourdes signs him. |
| **Schedule** | Special rows first (1.11): `["@pits",8,18,{leg:["road","R8"],wd:[5,6,7],when:{flag:"mia_ronny_holder"}}]` (travels as holder for the race days: his ticket plus $200) · `["bay7",18,21,{leg:"home",dow:[2,4]}]` · `["dock",8,18,{leg:"home"}]` |
| **Look** | Lanky, very dark skin, a close fade, a gap-toothed grin, a little gold cross; a plain rental-dock rash guard, board shorts, a whistle on a cord, cheap sunglasses pushed up. |
| **Voice** | Fast, funny, all hype, respectful to anyone over fifty; a Kreyòl word with his mother on the phone (checked by a speaker; otherwise English). Calls you **"{mynum}!"** like a name. Narrates his own riding. |
| **What you learn** | **30:** he has never been on a plane. **50:** his mother cleans offices at night in Brickell, in Vos's tower. **65:** the $500 a leg from Boyd's crew, and what he told them. |
| **Ties** | Rory 2 · Hap 2 · Reese 1 (she pulled a tourist off his dock once) · Chela 2 (she feeds him) · Lourdes 1 · Vale 1 (his mother has Vale's poster; Vale signs it "for Mrs Pierre"). |
| **Race reactions** (thrill) | Win: screaming on the pontoon. Podium: films everything. Points: "Next one, {mynum}!" Back: "The ski, not you." DNF: quiet for once. Hard crash: "You're okay? You're okay." |

**Beats**

| # | Id | When | What happens | Choices and effects |
|---|---|---|---|---|
| 1 | `ronny_inlet` | **L0 wd4 Morning**, `dock` | Ronny takes a rental through the inlet at ebb with a line you've never seen. | Hire him as holder (`mia_ronny_holder`) · Lend him your old ski (bond +10; Rory grumbles) · Race him across the inlet (Ride XP +10) |
| 2 | `ronny_case` | **L0 wd5 Night**, `riveryard`, if you did **not** take Boyd's freight | The flash-forward's payoff, var B: Ronny took a $500 night job from Boyd's crew and is stuck at the yard with the case. You ride it in so he walks away clean (`mia_flash_ronny`). Boyd learns your name. | Bond +15, trust +10 |
| 3 | `ronny_plane` | **L2** any day | He asks to come to Pattaya as holder. | Pay the ticket ($1,600; bond +10, launch +0.01 at Pattaya) · "Next time." |
| 4 | `ronny_pay` | **L2 or L4**, `bay7` | Offer him $500 a leg yourself (`mia_ronny_paid`). If you do, Boyd's crew can't buy him and Daytona's reports never happen. | Bond +6 |
| 5 | `ronny_reports` | **R4** (silent) | If not `mia_ronny_paid`, Boyd's crew knows where your trailer sleeps on US legs: case +10 per US leg. | — |
| 6 | `ronny_confess` | **L7**, any day at trust 60+ | He tells you. | Turn him (`mia_ronny_false`: he feeds false times; Daytona and Havasu sabotage chances fall) · Fire him (bond -20) · Forgive and pay him yourself (bond +10) |
| 7 | `ronny_signed` | After your **third podium**, at the next Miami leg, `marina` | Lourdes signs him to a support-class ride (`mia_ronny_signed`). | Bond +20 |
| 8 | `ronny_holder` | **R8 and R9**, `pontoon` | His hands on your stern. | — |

**If neglected:** he tells Boyd's crew exactly where the ski sleeps on Saturday night of the home round: a race-morning sabotage scene, even if you never crossed Boyd.

**Endings:** **Signed** (his own number next season; he asks to keep calling you `{mynum}`) · **Still at the dock** (and happy) · **On Boyd's crew** (if never turned and never paid: a quiet panel of him on a night dock).

---

### 4.8 Nadège Célestin (`nadege`)

| | |
|---|---|
| **Age, gender** | 50, woman. One casting. Not romanceable. `dz` proud. |
| **Role** | Haitian-American promoter reviving racing at the Basin; her house is on the event bond; VOS is her main backer. Your record is her pitch deck. |
| **Schedule** | Special rows first (1.11): `["basin",6,22,{leg:["R8"]}]` · `["marina",12,17,{leg:["L4"]}]` (the boat show) · `["tower",8,12,{dow:[2,4]}]` · `["basin",15,20,{}]` |
| **Look** | Tall, dark-brown skin, a bright headwrap (marigold), reading glasses, two phones; a tailored cobalt blazer over a white tee, wide trousers, gold bangles. |
| **Voice** | Brisk and warm, a hustler with a vision; French and Kreyòl words; calls everyone "mon cœur". Pitches in threes. Never says "if"; says "when". |
| **What you learn** | **30:** she snuck into the stadium at fourteen in the summer of 1991 to watch the powerboats, the last summer it was open. **50:** the house. **70:** she knows VOS money is dirty and took it anyway because no clean money came. |
| **Ties** | Vos 2 · Ari 2 (opponents who like each other) · Chela 1 · Lionel 1 · Ronny 1 (his mother is her cousin's neighbour) · Vale 1 (she rents Vale the Basin's grandstand for shoots; the fees help the bond). |
| **Race reactions** (proud) | Win: a slide in her deck by morning. Podium: "Good. Again." Points: "We'll spin it." Back: worried calls. DNF: "Are you clean? Tell me you're clean." |

**Beats**

| # | Id | When | What happens | Choices and effects |
|---|---|---|---|---|
| 1 | `nadege_walk` | **L0 wd2 Evening**, `basin` at golden hour | She walks you through the graffiti and lays out the plan: the vote in September, podiums as the pitch deck, VOS as the money. | "Count me in." (bond +6) · "Who's VOS?" (trust +3) · "Why me?" ("Because you're cheap and you're from here.") |
| 2 | `nadege_podium` | **L2**, by phone or `basin` | "I need a podium in Pattaya." | A promise (promise: a top-3 at Pattaya) |
| 3 | `nadege_pitch` | **L4 wd3 Afternoon**, `marina` (boat show), offered (moved off wd2 Afternoon, which is the show floor's fixed beat) | She pitches the Basin to commissioners' aides on the show floor and wants you beside her. | Stand with her (bond +6, sponsor mood +2) · Skip it for the show-floor drama |
| 4 | `nadege_review` | **L7 wd2 Night**, by phone (`remote`), after the sponsor review | VOS's renewal of her backing hinges on your image. | Keep VOS (nothing) · Cut ties publicly (`mia_vos_cut`; bond +8 if her trust 50+, otherwise bond -6: "You cost me my backer.") |
| 5 | `nadege_bounce` | **R6**, by phone | VOS has bounced her too. The bond is due in September. | Lend her money (bond +15) · Sympathy |
| 6 | `nadege_raid` | **R7**, by phone | The raid on Vos's tower: her backer is a crime scene. "Tell me you cut ties." | Truth either way (trust moves) |
| 7 | `nadege_vote` | **R8 wd2 Afternoon** (fixed), `basin` | **The vote.** Passes if you are top 5 in the standings, at 2 light bars or fewer, with Ari's support (`mia_ari_buffer` only, earned through the bay work; bond doesn't buy it) or Nadège bond 60+, and either `mia_vos_cut` before Toba or `mia_vos_clean` (set by the engine at R8 wd1, not by any beat: you never signed VOS, or you signed and never used Vos's wash). Otherwise the round moves to St. Pete. | `mia_vote_pass` or `mia_vote_fail` |
| 8 | `nadege_race` | **R8 wd7 Evening** | Win at the Basin: she sits alone in the empty grandstand and cries. Lose: "It happened. That's the win." St. Pete: she watches on a phone. | — |

**If neglected:** she gives Vos's investigators your sponsor file to save her bond (case +10, sponsor mood -10).

**Endings:** **The Basin lives** (next September is on the calendar) · **The house** (the bond is called; she moves in with her sister and starts again) · **A party anyway** (the vote failed; the crew holds a party in the grandstand with no permit, and nobody stops it).

---

### 4.9 Ari Lozano (`ari`) ♥

| | |
|---|---|
| **Age** | 32 |
| **Castings** | Two. **Man** (designed) and **woman**. Tokens. |
| **Romance** | ♥ **Enemies to lovers.** `style` secure · `dz` fear · `tones` love honest, funny; hate wild · `sp0` 0 · bond 5, trust 30 at the start · `wait` R5, spark 30 (then `taken`: a visiting colleague from the lab) · overnight `when`: not before the third date; never the night before a survey (Tue and Thu). **Rule:** Ari's support at the vote is earned only through the bay (the buffer zone, the demonstration lap, no night runs), never through romance: Ari's half of the vote needs `mia_ari_buffer` and nothing else, and no bond buys it; Ari says so out loud if you ever imply otherwise. |
| **Ambition** | The buffer-zone ordinance at the September vote; then a post running a seagrass station in Puerto Rico (offered L7, leaving after Havasu). |
| **Role** | Seagrass and manatee scientist at an invented bay lab on Virginia Key. Opposes skis in the bay. Holds the environmental card at the vote. Texan (Corpus Christi), in Miami for four years. |

**Schedule** (special rows first, 1.11): `["basin",8,18,{leg:["R8"],wd:[1,2,3]}]` · `["dock",7,10,{dow:[2,4]}]` (the flats inside Haulover at low tide) · `["basin",13,17,{dow:[1,3]}]` (the lab's seagrass plots at the Basin's edge) · `["window",17,19,{dow:[5]}]` (Friday colada, a habit you start) · otherwise at the lab (no row: phone).

**Look** (age 32)
- Man: lean, light-brown skin, curly dark hair, a sunburnt nose, a few days of stubble.
- Woman: wiry, sun-freckled light-brown skin, a long dark braid under a cap.
- Both: quick dark eyes, a field vest over a long-sleeved sun shirt, quick-dry trousers with mud on the knees, a tide watch, a pencil behind the ear. On dates: a clean linen shirt, sleeves rolled, the tide watch still on.

**Voice.** Precise, deadpan, fierce about the bay; facts as weapons ("A ski at forty miles an hour scars seagrass for ten years. You've been here four minutes."). Texan "y'all". Says "Honestly?" before an honest thing. Names manatees. Hates bravado (the `wild` tone reads as what kills animals and people). Laughs hard and suddenly at a good joke and is annoyed about it.

**What you learn**
1. **Trust 30.** Ari knows forty manatees by their prop scars, by name: Biscuit, Admiral, Lupe, Paloma.
2. **Trust 50.** Ari's father was a Gulf shrimper who lost the boat to a hurricane and the house to a bank. Ari learned the water from him and the paperwork from the bank.
3. **Trust 70.** Paloma was killed by a rental ski at night two summers ago. Ari found her.

**Ties:** Nadège 2 (opponents who like each other) · Reese 1 (they've both pulled things out of the bay) · Ronny 1 (Ari has yelled at his rental customers) · Vos 1 (the grant, unknowingly) · Brito 1.

**Race reactions** (fear). Win: relief, then "Was anyone hurt?" Podium: relief. Points: nothing to say; asks about the water. Back: nothing. DNF: comfort, bond +3. **Hard crash:** worry +25 and a call immediately: "Are you breathing? Say something."

**Beats** (10, plus the dark moment and the grand gesture)

| # | Id | When | What happens | Choices and effects |
|---|---|---|---|---|
| 1 | `ari_transect` | **L0 wd3 Morning**, `dock` (the flats) | You idle a rental through Ari's transect line. Ari wades over, furious: "You're in my quadrat." | Apologise and mean it (honest: bond +4, trust +4; "Honestly? Didn't expect that.") · A joke about the quadrat (funny: spark +4) · "It's a public bay." (bond -3) · Help pick up the line (bond +6) |
| 2 | `ari_scar` | **L0 wd4**, a photo text | A manatee's prop-scarred back: "This is what you look like from underneath." | "Who is she?" (bond +4; Ari: "Lupe. She's fine. This time.") · "Point taken." (trust +3) · No reply |
| 3 | `ari_count` | **L2 wd3 Morning**, `dock` flats | The dawn count: Ari puts you on a paddleboard and gives you a clicker. | Count well (bond +6, trust +5) · ♥ "I'd count more slowly if you stayed." (funny: spark +5) |
| 4 | `ari_hearing` | **L2 wd4 Evening**, `basin` (the commission's site visit, in the grandstand's shade) | Ari asks you to speak at the public comment. | For racing and the buffer zone together (Ari bond +8, Nadège bond +4) · For racing only (Nadège +6, Ari -6) · Don't speak (nothing) |
| 5 | `ari_protest` | **L4 wd3 Morning**, `marina` (outside the boat show), offered (moved off wd2 Afternoon, which is the show floor's fixed beat) | Ari's group outside the show with signs (turned away from the camera). | Stop and talk (bond +6) · Stand with them for a photo (bond +8; sponsor mood -5; Vos texts) · Walk past into the show (bond -4) |
| 6 | Date 1 `ari_d_colada` | **L2 or L4**, `colada` | Colada at the window. Chela, at the domino table, is visibly listening. | Spark +6 (new plan). ♥ a hand on the counter (spark 30+) |
| 7 | Date 2 `ari_d_rockpit` | **L4 or L7**, `rockpit` | "There's nothing in here to kill." Ari rides a ski for the first time, badly, and laughs out loud. | Spark +6, `adr`. ♥ **the first kiss** on the limestone edge (spark 45+) |
| 8 | Date 3 `ari_d_stilts` | **L7**, `stilts` | Engines off among the stilt houses, the seagrass under the boat, lightning far out. | Spark +6; ♥ overnight offered (spark 55+, trust 40+, not a Monday or Wednesday) |
| 9 | `ari_grant` | **L7 wd3 Evening**, `basin` | Ari has found out the lab's grant comes from VOS's "blue fund". "Did you know?" | Truth (trust +6, whatever it is) · Lie (`lie`; a crime secret ["ari", 20]) · "Use their money against them." (Ari goes cold) |
| 10 | `ari_talk` | **L7 wd4**, the talk (gate) | "Are we a thing, or are you a weather system that passes through?" **Terms:** "No night runs. Not one." (`promise: ari_nonight`) | ♥ "Just you." (Together, `excl`) · "I don't know what I'll be in a week." (trust +6, spark -6) · Tell Ari about a road town (`reveal`) |
| — | `ari_pr` | **L7 wd4 Morning** | The Puerto Rico offer: leave after Havasu. | "Go." (trust +8) · "Stay." (bond +4; if Together, Ari turns it down) · "We'll figure it out." |
| D | `ari_clip` | **R7**, by video call; the **dark moment** | **Var A** (any Miami night run, `mia_run_any`): a clip of your hull at night through a manatee zone. Ari withdraws support for the vote (`mia_ari_withdrew`). **Var B** (catch-all, VOS signed and not cut): "Your face is on their billboard and their money is in my lab." **Var C** (catch-all): Ari takes the Puerto Rico job early, for the summer. | A: no excuse (trust +4) · an excuse (trust -8) · hang up (on a break). B and C: the same three |
| G | `ari_idle` | **R8 wd2 Morning**, `basin`; the **grand gesture** | Before the vote, you ride the demonstration lap **at idle** with Ari's survey team in kayaks around you, and testify for the buffer zone. | `mia_ari_buffer` (Ari's support restored if Ari's trust is 40+); bond +12, spark +10; ♥ the kiss in the grandstand's shade |

**Calls** (`remote`, one per road round at least): R1 (Ari watched the stream with the sound off), R2 ("The water there's warmer than it should be."), R3 (a sea turtle question about Cayman), R4 (worry about the surf), R5, R6, R7 (the dark moment), R9 (before the final).
**Homecoming:** idealised (Ari is at arrivals with a cooler and muddy boots), strangers ("You look different. New tan line on your wrist."), suspicious (Ari asks once, plainly, and accepts the first answer).
**Morning:** two coffees on a lab dock at dawn; Ari already in waders.
**Leak** (confrontation): secure: a calm question first, then the scar.
**If neglected** (home round): Ari votes against the Basin and tells the commission why (vote fails unless Nadège bond 60+).
**Endings:** **Together, in Miami** (Ari turned down Puerto Rico; the buffer zone passed; your plate on the lab's wall next to Lupe's photo) · **Long distance** (Ari in Puerto Rico; you visit between seasons) · **Friends** (Ari at the vote, shaking your hand) · **Gone** (Ari left in August; a postcard of a seagrass bed).

---

### 4.10 Marlo Jaramillo (`marlo`) ♥

| | |
|---|---|
| **Age** | 31 |
| **Castings** | Two. **Woman** (designed) and **man**. Tokens. |
| **Romance** | ♥ **Second chance, and long distance.** `style` avoidant · `dz` cold · `tones` love cool, bold; hate sweet · **starts as your ex** (state 4): bond 30, trust 25, `sp0` 35 · `wait` R5, spark 35 (then `taken`: the *Lantern*'s chef, off screen) · overnight `when`: never aboard while on duty; ashore, the loft, or a hotel. **Second chance rule:** before anything romantic, rebuild the friendship (trust 40+ and two chats), then `marlo_why` asks if you mean it. |
| **Ambition** | A captain's ticket and command of a yacht. Vos's charter company offers Marlo command of the *Lantern* in September, on condition the log stays quiet. |
| **Role** | First officer of the *Lantern*, a 45-metre motor yacht Vos charters. In Miami until L7, the Mediterranean in summer (Olbia in R5), at anchor off Grand Cayman in R3, back in Miami for R8. Left you two seasons ago when you were losing. Colombian-American, raised in Kendall. |

**Schedule** (special rows first, 1.11): R3: `["cay:lantern",8,24,{leg:["R3"]}]` · R5: `["olb:corso",18,21,{leg:["R5"],wd:[1,2]}]`, `["olb:lantern",8,24,{leg:["R5"]}]` · L7: `["marina",7,12,{leg:["L7"],wd:[5]}]` (the morning she sails; after it she is gone), `["marina",19,23,{leg:["L7"],wd:[1,2,3,4]}]`, `["marina",7,19,{leg:["L7"],wd:[1,2,3,4]}]` · Miami otherwise (L0, L2, L4, R8): `["tower",22,25,{leg:["L0","L2","L4","R8"],dow:[5,6],when:{flag:"mia_marlo_met"}}]` (off-duty rooftop) · `["marina",19,23,{leg:["L0","L2","L4","R8"],dow:[0,1,2,3,4]}]` (the aft deck) · `["marina",7,19,{leg:["L0","L2","L4","R8"]}]` (aboard).

**Look** (age 31)
- Woman: tall, a sun-streaked brown ponytail, freckles on golden-tan skin, hazel eyes.
- Man: tall, short sun-bleached brown hair, freckles on golden-tan skin, hazel eyes, clean-shaven.
- Both: a crisp white officer's shirt with plain epaulettes (no insignia), navy shorts, deck shoes, a rigging knife on the belt, aviators. Off duty: a black linen shirt, a thin silver chain, bare feet on a deck.

**Voice.** Cool and clipped, maritime precise ("Copy." "Negative." "Noted."). A smile you have to earn. Never says what Marlo feels; shows it by what Marlo remembers (your coffee order, your bad knee, the number on your first ski). Hates sweet talk: "Don't." Teases sharp, then stops.

**What you learn**
1. **Trust 30.** Your old helmet sticker is still stuck under the *Lantern*'s chart table.
2. **Trust 50.** Why Marlo left: you asked Marlo to give up the yacht ticket for a season you couldn't pay for. Marlo said no, then left before you could say it was fine.
3. **Trust 70.** Marlo keeps a second, private log of Vos's guests: Boyd, Venturi, Clive. Marlo is scared.

**Ties:** Chela 2 (if `mia_marlo_sunday`) · Yanet 1 (Yanet never forgave the leaving) · Vos 2 · Lux 1 · Teo 1 (he delivers to the *Lantern*) · Clive (Cayman) 1 · Venturi (Olbia) 1.

**Race reactions** (cold). Win: spark +12; a one-word text: "Good." Podium: "Closer." Points: spark -4: silence. Back: silence. DNF: spark -8: "Saw." **Hard crash:** spark -10; Marlo doesn't call, and then at 3 a.m. does, and hangs up before you answer.

**Beats**

| # | Id | When | What happens | Choices and effects |
|---|---|---|---|---|
| 1 | `marlo_call` | **L0 wd1 Evening**, inside Chela's Sunday | The call at the table. | 4.4 #1 |
| 2 | `marlo_coward` | **L0 wd1 Night**, only if you let it buzz | Text: "Coward." | "Yes." (cool: spark +4) · "Call me tomorrow." (bold: spark +4) · Nothing |
| 3 | `marlo_lantern` | **L0 wd4 Evening**, `marina` aft deck | The first time in two years. "You look like you're winning. Are you?" | "I'm about to." (bold: spark +5) · "Ask me in October." (cool: spark +5) · "I missed you." (sweet: spark -3, trust +2). Whatever you choose: `mia_marlo_met` (also set by `marlo_sunday`) |
| 4 | `marlo_why` | **L2**, any Evening, trust 40+ and two chats | The second-chance question: "Why now? You lost and I left. You win and I'm back? I don't like how that looks." | ♥ "Because I never stopped." (bold) · "Because you're the only one who tells me no." (cool) · "Maybe it's a bad idea." (trust +4) |
| 5 | `marlo_sunday` | **L2 wd1 Evening**, only with `mia_marlo_sunday`: a **part** of L2's Sunday dinner at Chela's (the fixed slot; Chela's writer hosts it) | Marlo at Chela's table. Chela approves; Yanet doesn't. | Chela bond +4; Marlo bond +6; `mia_marlo_met` |
| 6 | `marlo_noche` | **L2 wd5 Night**, after Noche Buena's dinner (moved off the Evening, which is `chela_letter`'s) | Marlo on the carport steps after the table is cleared (if invited), or a midnight call from the bridge of a Christmas charter. | Stay out on the steps with Marlo (spark +6; Yanet cold) · Back inside to Chela (Chela bond +2) |
| 7 | `marlo_party` | **L4 wd3 Evening or Night**, a conversation in the yacht-party hub `vos_party` (4.13) | Marlo on duty, watching you with Vos. On the stern, Rafael with Boyd (seen in the hub's opening). Marlo, passing: "Careful who you're photographed with." | Ask who the old man is (trust +3; Marlo: "A guest.") |
| 8 | Dates | `fishhouse` (L2 or L4: "Same table as before."), `sandbar` (L4: the *Lantern*'s tender), `stilts` (L7) | — | Each new plan spark +6. ♥ first kiss on the tender at the sandbar (spark 45+) |
| 9 | `marlo_anchor` | **R3 wd6 Night**, `lantern` (Cayman): a **part** of Cayman's set piece `cay_lantern`, which hosts it; its choices are merged into the host's one choice set (5.3) | The Easter Sunday party at anchor. If you carry Clive's envelope aboard, Marlo meets you at the swim platform: "What are you doing on my boat?" | (in the host's set) Deliver, and tell Marlo the truth (trust +6, worry; secret crime ["marlo", 20] if Marlo keeps it) · Deliver, and lie (`lie`) · Hand Marlo the envelope (the envelope goes to Marlo's log) |
| 10 | `marlo_talk` | **L7 wd3 or wd4**, the talk | "Are we something, or am I a port?" **Terms:** "Call me every Sunday. Wherever you are." (`promise: call_sunday`) | ♥ "Just you." · "I don't know what I'll be." · Tell Marlo about a road town |
| 11 | `marlo_sail` | **L7 wd5 Morning** (fixed), `marina` | The *Lantern* sails for the Med. The goodbye on the dock. | ♥ a kiss on the dock (public) · A wave · "See you in Olbia." (promise) |
| D | `marlo_log` | **R5 wd5 Night**, on the bridge after your show: the Night conversation of the *Lantern* party hub `olb_party` (Olbia's set piece), which always plays; the **dark moment** (Seeing or more) | On the bridge Marlo sees who you became (your crime flags, or Venturi's money) and hands you the charter log: "I can't be on your boat and his." **Var B** (not romancing): Marlo hands you the log as a friend. | Either way: `olb_card_log` (evidence). Romance: on a break unless you refuse Venturi tonight (then trust +10) |
| G | `marlo_radio` | **R8 wd6 Night**, `marina` (the *Lantern* back at its Coconut Grove slip); the **grand gesture** | Boyd hails the *Lantern* on the radio for your answer to his Sunday demand. You refuse him on an open channel, so the whole bridge hears. | `mia_boyd_refused`; spark +15, trust +15; Boyd's answer comes on race morning (sabotage chance) |

**Calls:** every Sunday if promised (Marlo calls from the bridge, the sea behind); R3 at anchor; R5 from the Med. **Homecoming:** Marlo is never at arrivals (avoidant); idealised = a coffee waiting at Bay 7 at 6 a.m. **Morning:** the *Lantern*'s crew mess at 6 a.m. (off duty), or the loft, two coffees, Marlo already in uniform. **Leak:** avoidant: withdraws: bond drops instead of a fight; an ultimatum pushes Marlo further away.
**If neglected:** Marlo takes command of the *Lantern* and keeps the log quiet; Boyd learns where you'll be on Saturday night.
**Endings:** **Together, at sea** (Marlo's captain's ticket; the *Lantern* or a new boat; your plate in the wheelhouse) · **Captain, alone** (command of the *Lantern*; a postcard from a harbour) · **The witness** (the log goes to Brito or Kerr; Marlo leaves yachting) · **Ex, again** (the last panel is the *Lantern*'s stern light going out of the bay).

---

### 4.11 Yoyi Lazo (`yoyi`) ♥

| | |
|---|---|
| **Age** | 31 |
| **Castings** | Two. **Man** (designed) and **woman**. Tokens. |
| **Romance** | ♥ **Friends to lovers, loud.** `style` anxious · `dz` proud · `tones` love funny, sweet; hate cool · bond 55, trust 50, `sp0` 15 (a crush for years) · `wait` R6, spark 30 (then `taken`: a DJ, off screen, all over the feed) · overnight `when`: only after a session; never on a race eve. Yoyi **posts**: a posted clip with Yoyi in it is a leak source (+0.8). |
| **Ambition** | Credit, a label, a hit with Yoyi's own name on it. |
| **Role** | Childhood friend from Hialeah (three blocks from Lux); a beatmaker in a matte-black container studio at the river yard; owes Boyd for the studio; your door to music. Calls you **"Pez"** (fish: you swam before you walked). |

**Schedule** (special rows first, 1.11): `["floodgate",21,28,{leg:["R8"],wd:[6],when:{flag:"lux_open_yes"}}]` (Lux's home show) · `["riveryard",13,28,{leg:["R8"],wd:[1,2,3,5]}]` · `["window",8,12,{dow:[0]}]` (Sunday breakfast, every week since you were twelve; Yoyi hasn't been to bed) · `["riveryard",13,28,{leg:["L0","L2","L4","L7"]}]` (the studio, 13:00 to 04:00). On the home round's Thursday, Saturday and Sunday Yoyi is out of the studio (shuttering, at the race, at the show).

**Look** (age 31)
- Man: warm brown skin, short twists, a neat beard, a thin gold chain.
- Woman: warm brown skin, natural hair in a high puff, gold hoops.
- Both: round tortoiseshell glasses, big headphones around the neck, rings on every finger, a vintage denim jacket over a vintage football shirt with no crest, white high-tops kept very clean.

**Voice.** Funny, warm, fast; producer talk ("That's a hook." "Run it back."). Anxious under it: double texts, then "ignore that". Proud of the work, shy about the feelings. Calls you "Pez". Hates `cool`: aloofness reads as rejection.

**What you learn**
1. **Trust 30.** Yoyi has kept every voice memo you've sent since you were fourteen.
2. **Trust 50.** The studio loan from Boyd: $30,000 at "friend rates", now $41,000.
3. **Trust 70.** Lux's first hit was built on Yoyi's hook, made at seventeen, uncredited.

**Ties:** Lux 3 · Hap 1 · Ronny 2 · Chela 2 · Boyd 2 (the debt) · Vos 1 (Slack Tide) · Vale 1 (Yoyi wants Vale in a video).

**Race reactions** (proud). Win: a beat made from the announcer's call by morning. Podium: posts it. Points: "Next week." Back: "The track's better than the race. Come record." DNF: comfort. **Hard crash:** comes to the dock / on video at once, proud and furious.

**Beats**

| # | Id | When | What happens | Choices and effects |
|---|---|---|---|---|
| 1 | `yoyi_studio` | **L0 wd2 Night**, `riveryard` | The container: a beat built on a halyard ringing. "Say something into the mic. Anything." | Funny (spark +4) · Sweet (spark +4) · Cool (spark -3). Flow XP +10, `mia_yoyi_met` |
| 2 | `yoyi_viral` | **R1 wd7 Night**, voice note | Your podium line (or press line) went viral. "I sampled you. Don't be mad." The loop plays. | "Send it." (bond +4) · "Ask first next time." (trust +3) |
| 3 | `yoyi_first` | **L2 wd3**, `riveryard` | The first track: pick a subject (the water, the money, the city, or a person at spark 50+). Record with the tap game. | `mia_yoyi_first`. Release needs 10k followers. A song about a person: that person spark +10 (proud/thrill) or bond +5 (fear/cold); everyone else with a claim, jealousy +15 |
| 4 | `yoyi_pattaya` | **R2**, offered on L2 | Fly Yoyi out for your first show ($1,600). | Yes (bond +10, spark +6, Flow edge: tap window +10 ms at the show) · Video call from the side of the stage |
| 5 | `yoyi_lux` | **L4 wd3 Evening or Night**, a conversation in the yacht-party hub `vos_party` (4.13), offered only if Yoyi came | In the hub's opening Lux sings Lux's first hit. Yoyi goes silent and leaves the party; this conversation is going after Yoyi, down the dock. | Go after Yoyi (bond +8; at trust 50 the hook story comes out early). If you spend the hub's conversations elsewhere and one of them is Lux's, Yoyi jealousy +10 |
| 6 | Dates | `colada` (L2: "Like when we were twelve, but you pay."), `sandbar` (L4: Yoyi posts the sunset with you in it), `rooftop` (L7: the rooftop Yoyi could never afford; Vos at the next table) | — | Each new plan spark +6; ♥ the first kiss in the studio at 3 a.m. after a take (spark 45+) |
| 7 | `yoyi_debt` | **L4 or L7**, trust 50 | Boyd's men came by the studio. | Pay $5,000 toward it (clean; bond +10) · Ask Boyd for terms (a favour owed) · The royalties wash (crime secret with Yoyi) |
| 8 | `yoyi_label` | **L7** (at music rep 50, after `lux_follow`) | Slack Tide's offer ($20,000 advance, two tracks by the home round; miss them and Yoyi loses the credit) or Yoyi's own label ($5,000 clean, slower). | `mia_label_slack` · `mia_label_indie` (bond +15) |
| 9 | `yoyi_talk` | **L7**, the talk | "Am I the friend who makes the beats, or am I yours?" **Terms:** "Tell me before you tell the internet." | ♥ "Mine." · "I don't know yet." (trust +6, spark -6) |
| 10 | `yoyi_deadline` | **R8 wd1 to wd5** | The two-track deadline (Slack Tide only): two studio sessions this week, against everything else. | Make it (Yoyi keeps the credit) · Miss it (Yoyi loses the credit: trust -10) |
| D | `yoyi_post` | **R6**, by phone; the **dark moment** | Yoyi posts the two of you without asking, and someone recognises who else was in your last clip. **Var A** (another open love secret): that secret leaks today. **Var B** (catch-all): you're public before you were ready; Lumen calls; any rival with spark 50+ jealousy +15. | Forgive (bond +4, trust -4) · Fight (on a break) · Make it official (state Together, `excl`) |
| G | `yoyi_credit` | **R9 wd7**, after the final: a stop on the walk along the shore (`hav_shore`, 5.8), **before** the End of the Dock, so it counts there; the **grand gesture** | You post Yoyi yourself, and put Yoyi's name first on the record. | Bond +15, spark +12; with `lux_credit_yoyi` as well, Yoyi cries on the dock |

**Calls:** voice notes with beats in them, two a road week; one call per road Sunday. **Homecoming:** idealised (Yoyi is at arrivals with a sign you can't read in the photo), strangers, suspicious ("Can I see your phone?" is Yoyi's: anxious). **Morning:** the container at noon, two coffees on a speaker. **Leak:** anxious: wants the phone; jealousy fades at half speed.
**If neglected:** Yoyi sells your unreleased track to Slack Tide under Yoyi's name.
**Endings:** **Together, loud** (the record with Yoyi's name first; the studio paid off) · **The label** (Yoyi signs to Slack Tide alone and gets the credit Lux never gave) · **Friends again** (Sunday breakfast at the window, forever) · **Owned** (Boyd took the studio).

---

### 4.12 Reese Amador (`reese`) ♥

| | |
|---|---|
| **Age** | 31 |
| **Castings** | Two. **Woman** (designed) and **man**. Tokens. |
| **Romance** | ♥ **The steady one who hates the danger.** `style` secure · `dz` fear · `tones` love honest, sweet; hate wild · `sp0` 0 · `wait` R7, spark 30 (then `taken`: a fellow medic) · overnight `when`: never the night before a shift (24 on, 48 off: `d:[3,0]`) · **Ultimatum** (one of two allowed): "After Havasu, you stop racing." at worry 60+ and Together or more. |
| **Ambition** | Rescue-swimmer training for the county's helicopter crew, offered for November: six months away. |
| **Role** | Fireboat paramedic for an invented county fire-rescue. Pulled a 26-year-old off a rental ski at night near the causeway, last spring; he didn't make it. Miami-born, Cuban and Puerto Rican parents. |

**Schedule** (special rows first, 1.11): `["@pits",9,17,{leg:["R8"],wd:[6,7]}]` (medical standby at the Basin) · `["fireboat",7,31,{d:[3,0]}]` (shift days, 24 on) · `["rockpit",6,9,{dow:[1,3]}]` (the dawn swim, off days) · `["dock",12,18,{dow:[0,6]}]` (fireboat standby at the sandbar, off days) · `["window",7,9,{}]` (colada after a night shift).

**Look** (age 31)
- Woman: strong shoulders, dark curls in a low bun, warm olive-brown skin, brown eyes.
- Man: broad, a buzz cut, warm olive-brown skin, brown eyes, clean-shaven.
- Both: a small scar through one eyebrow, a navy work tee with no insignia, navy cargo trousers, trauma shears on the belt, a waterproof watch. Off duty: a white tee, jeans, a sun-faded cap.

**Voice.** Steady and warm, a medic's calm; "Are you okay?" and means it; the dark humour of first responders; honest to a fault. Calls you "hey, you". Hates bravado; sweet makes Reese laugh against Reese's will.

**What you learn**
1. **Trust 30.** Reese swims a mile at dawn every day before a shift, rain or not.
2. **Trust 50.** The rider who didn't make it was named Danny Ocampo. Reese still visits his mother on Sundays.
3. **Trust 70.** The rescue-swimmer offer. Reese hasn't told anyone, because leaving feels like quitting.

**Ties:** Ronny 1 · Ari 1 · Chela 1 · Brito 2 (they work the same water) · Jordan (Daytona) 1 (professional respect, and something else if Reese flew out).

**Race reactions** (fear). Win: relief, bond +2; "You're in one piece. Good." Podium: relief. Points: nothing. Back: nothing. DNF: comfort, bond +3. **Hard crash:** worry +25 and a video call while you're still in the med tent; Reese reads your vitals off the screen.

**Beats**

| # | Id | When | What happens | Choices and effects |
|---|---|---|---|---|
| 1 | `reese_meet` | **L0 wd2 Afternoon**, `fireboat` | You bring one of Ronny's rental customers with a cut hand. Reese patches him up. "Racer?" "You can tell?" "You all walk like you're owed something." | Honest (bond +4, trust +3) · Sweet (spark +4) · Wild (spark -3) |
| 2 | `reese_sandbar` | **L0 or L2**, weekend Afternoon, `dock` (sandbar) | Reese on standby; a drunk boater falls between two hulls; you help without being asked. | Bond +6, trust +4 |
| 3 | `reese_toys` | **L2 wd4 Afternoon**, `fireboat` | The station's toy drive. Reese in a Santa hat, deeply embarrassed. | Bring something (bond +5) · A photo (followers +500; Reese: "Delete that.") |
| 4 | Dates | `colada` (L2: 07:00 after a night shift), `rockpit` (L4: "Show me what you do when it's legal."), `fishhouse` (L4 or L7) | — | Each new plan spark +6; ♥ the first kiss at the rock pit's edge (spark 45+) |
| 5 | `reese_call` | **L4**, during the fish-house date | Reese's radio: a call. Reese leaves mid-dinner. A text at 2 a.m. | Wait up (bond +6) · "Go." (trust +4) |
| 6 | `reese_flyout` | **R4**, offered on L4 or by phone ($450) | Reese flies to Daytona for the surf round, watches you go out through six-foot surf, and meets Jordan on the lifeguard tower. | Spark +6, worry +10; Jordan's jealousy if you're flirting with Jordan |
| 7 | `reese_talk` | **L7 wd3**, the talk | **Terms:** "Call me after every race. Win or lose." (`promise: call_after_race`) | ♥ "Just you." · "I can't promise that yet." (trust +6) |
| 8 | `reese_danny` | **L7 wd4 Morning** (L7 has no Sunday), trust 50 | You go with Reese to see Danny's mother. | Bond +10, trust +6 |
| 9 | `reese_dark` | **L7 wd4 Evening**, `fireboat`; the **dark moment** | **Var A** (a Miami run ended in the bay: Cargo gone or Pinched): Reese was on the fireboat that night. **Var B** (a hard crash at Daytona): it played on every screen in the station. **Var C** (catch-all): Danny's anniversary: "I can't love someone I'm going to pull out of the water." | Hold Reese (bond +6) · Promise to stop the runs (`promise: no_runs`) · Leave (on a break) |
| 10 | `reese_storm` | **R8 wd4 Night** | Quilla. Reese is on shift; at 2 a.m., a text: "Tell me where you are." | Answer (bond +4) · Go to the station (bond +8, worry -10) |
| G | `reese_lanyard` | **R8 wd1 Evening**, `stilts`; the **grand gesture** | At Stiltsville you hand Reese your kill-switch lanyard: "You decide when I stop." | `mia_reese_lanyard`; bond +12, trust +12, worry -20; ♥ the kiss among the stilt houses |
| U | `reese_ult` | **R8 or R9**, at worry 60+ and Together+ | "After Havasu, you stop." | Agree (epilogue: you're at Reese's training graduation; the plate on the wall) · Refuse (Reese watches the final alone on TV; on a break) |

**Calls:** after every race if promised (video, Reese at the station at night). **Homecoming:** idealised (Reese runs the last ten feet at arrivals), strangers, suspicious (secure: "Okay. Then tell me."). **Morning:** two coffees on Reese's balcony over a parking lot, Reese in uniform, ten minutes late. **Leak:** secure: forgives a confession more often.
**If neglected:** Reese gives Brito the names of the boats that met you at the sandbar (case +10).
**Endings:** **Together** (Reese at the rescue-swimmer graduation; your lanyard on Reese's keys) · **You stopped** (the ultimatum met: a sunrise ride for fun) · **Long distance** (Reese in training; letters, actual letters) · **Not this one** (Reese at the Basin's med tent on race day, professional, kind, gone).

---

### 4.13 Sterling Vos (`vos`)

| | |
|---|---|
| **Age, gender** | 38, man. One casting. Not romanceable. `dz` cold. |
| **Role** | Founder of **VOS Capital**, an invented crypto fund with a chrome logo nobody can read. Your flashiest sponsor (if signed): $15,000 to sign, $2,500 a round, a chrome wrap (the loudest description in Miami), three posts a round, two content days a home leg, **clause 14** (no public scandal at 2+ light bars). Boyd's laundromat. Satire aimed up. |
| **The terms, exactly** | **The chrome wrap livery** (GDD 5.7): a mirror-chrome hull `#d4d9df`, black trim `#14171a`, teal slashes `#19c3b1`, your number in black on chrome plates, the VOS mark unreadable; your description becomes "the chrome ski" (`{desc}`). It replaces your livery on the water from the first round after signing until a respray or the end of the deal. **Clause 14** (no public scandal at 2 light bars or more): a breach is a headline, a posted chase clip that shows your hull, an arrest, or a reviewed throw while you are at 2+ bars. **The first breach** stops that round's $2,500 and costs sponsor mood -10, and Yanet says "Clause fourteen." **The second** ends the deal, and VOS claws back the $15,000 signing from clean money (what you can't pay becomes a debt to VOS, which Lionel can fight). The wrap stays on until you pay for a respray. After Győr, when VOS's payments bounce, clause 14 is moot. |
| **Schedule** | Special rows first (1.11): `["marina",17,27,{leg:["L4"], wd:[3]}]` (his party on the *Lantern*, Evening and Night) · `["tower",21,26,{dow:[5,6]}]` (the rooftop) · `["tower",10,19,{}]` |
| **Look** | Lean, a gym tan on white skin, too-white teeth, swept-back blond hair, blue eyes that check their reflection; a cream knit polo, white jeans, box-fresh white sneakers with no logos, an unlabelled silver can in his hand at all times. |
| **Voice** | Hype: "content", "the brand", "let's build", "aligned". Invented coin talk ("the Tide token"). Says your plate number as if it's a product ("{mynum}. The brand."). Never finishes a sentence about money. Under pressure, a whine. |
| **What you learn** | **30:** he grew up in a trailer in Ohio and changed his name from Steven Voskuil. **50:** the fund is underwater and has been since spring. **70:** Boyd owns him: half the investors are Boyd's fronts. |
| **Ties** | Boyd 3 · Nadège 2 · Marlo 2 · Lux 1 · Lionel 1 · Ari 1 · Vale 1 (she refused to post his token; he still waves). |
| **Race reactions** | Win: a post of your face with his can. Podium: "Content!" Back or DNF: "We need to talk about the brand." |
| **Beats** | **L0 wd1 Afternoon** (the offer, inside Bay 7: a chrome business card) · **L0 wd3 Afternoon** (`vos_wrap`: the chrome wrap shoot; your description becomes "the chrome ski") · **L4 wd3 Evening and Night** (`vos_party`: the yacht-party **hub** he hosts on the *Lantern*, 1.11. Its opening, seen by everyone: Vos's welcome on the top deck, Lux's two songs, and Rafael with Boyd on the stern. Then at most two conversations across the two slots, from: Lux at the rail (`lux_yacht`), Nico (`nico_yacht`), going after Yoyi (`yoyi_lux`, if Yoyi came), Marlo on duty (`marlo_party`), Vale (`vale_yacht`, 4.16: a part, the sixth conversation; nothing follows if missed), and the film star (Mallory, 4.18). Lux's and Nico's lines say what you missed if you didn't get to them; nothing else follows a missed conversation) · **L7 wd2 Afternoon** (`vos_review`: the sponsor review, the **host** of that slot; asks you to wear his can on the podium; without VOS, the review is Lourdes's or your other sponsor's, written by the same writer) · **R6** (`vos_bounce`: payments bounce; a text: "Cash flow is a mindset.") · **R7** (`vos_raid`: a panicked call during the raid: "Do you know a lawyer? Not the billboard guy. Okay. The billboard guy.") · **R8** (out on bail at the rooftop bar, alone, or flipped). |
| **Endings** | **Indicted** (the billboard comes down over the causeway in the epilogue) · **Flipped** (he testifies against Boyd for the task force; your sponsor file is in the evidence) · **Gone** (a yacht to somewhere without extradition; his can on your shelf as a keepsake). |

---

### 4.14 Boyd Kittredge (`boyd`)

| | |
|---|---|
| **Age, gender** | 67, man. One casting. **Never romanceable** (leverage rule). `dz` cold. |
| **Role** | The book. Runs a book on the tour from his stilt house; loans, then freight, then runs, then throws, then the season's book on Havasu. Wants a rider, a clean bag, and a successor. Never raises his voice; prefers favours to cash; sends gifts. **His levers** are money, the debt, gifts, favours, sabotage and the people he leans on. He owns nothing of yours: no lease, no property, no paper on Bay 7 (the tone brief's fence rules out "a landlord who is a veteran smuggler"). |
| **Schedule** | Special rows first (1.11): `["hav:channel",20,26,{leg:["R9"],wd:[2,3,4,5,6]}]` (a rented houseboat off the channel) · `["@pits",11,16,{leg:["R8"],wd:[7]}]` (in the grandstand) · `["marina",13,18,{leg:"home",dow:[2]}]` (Tuesdays, fuel and gossip) · `["stilt",0,24,{leg:"home"}]` |
| **Look** | Silver hair combed back under a long-billed fishing cap, lean and deeply tanned white skin, pale-blue eyes, a long face; a faded long-sleeved fishing shirt with a vented back and the sleeves buttoned at the wrist, khaki trousers, white rubber deck boots, a steel dive watch older than you. Old Florida: a man who has been on the water every day for sixty years. On the home round's Sunday, the same, pressed, and a straw hat. |
| **Voice** | Courtly, quiet, Old Florida; nautical metaphors; never threatens directly ("The bay's a small place. Everybody's somebody's neighbour."). Calls you "Captain", courtly and a little mocking, never by name. Gifts instead of threats: a crate of mangoes at Bay 7, a case of your favourite drink at the hotel. |
| **What you learn** (his trust in you) | **30:** he paid Hap's lawyer in 1988 (true) and never visited (also true). **50:** he started his book in 1979 because a race promoter cheated him out of a purse. **70:** he wants to stop, and to hand the book to someone: you, or Teo. |
| **Ties** | Hap 3 · Teo 3 · Vos 3 · Rafael 2 · Yoyi 2 · Ronny 1 · Brito 2 (she has wanted him for fifteen years) · Nour 1 (he watches every round from the stilt house and sends the broadcast truck flowers; she has never met him). |
| **Race reactions** | Every result is a price. Win: "Your odds just shortened. So did my patience." Back: "Interesting." |
| **Beats** | **L0 wd1 Afternoon** (`boyd_offer`: freight all season through Teo; "On the US legs, the trailer carries what I say. Pay me when you're famous.": `mia_boyd_freight`) · **L0 wd1 Night** (the text) · **L0 wd5 Night** (the run: his, or Ronny's case; either way he learns your name; mangoes on Friday) · **R2** (refusing the throw: Bay 7 is broken into; nothing taken but the prayer card) · **L4 wd4 Night** (`boyd_inlet`: the inlet run under a spotlight, $3,000 to $12,000 dirty) · **L4 wd3** (with Rafael on the *Lantern*'s stern: one panel in the yacht-party hub's opening, no lines) · **L7 wd3** (`boyd_hap`: after the search, if you go to the stilt house: "Hap has something of mine. Old men get sentimental about paper.") · **R6 wd5 Night** (door 3, by phone) · **R7** (the last ask arrives) · **R8 wd5 Night** (`boyd_sunday`, the home round's set piece: at the stilt house after the storm: "Make sure Camille loses Sunday and the debt is gone."; a text variant on `tr_riser_defied`: "You told Olbia you ride for yourself. Let's see.") · **R9 wd5 Night** (the bag). |
| **Endings** | **Falls** (Brito or Kerr: in cuffs on his own dock, polite to the end: "Mind the second step.") · **Owns you** (next season's first text) · **Sold by Teo** (Teo takes the routes; Boyd retires to the Keys with nothing) · **Retires** (if you took the book over: he gives you the stilt house's key). Nobody kills Boyd. |

---

### 4.15 Sgt. Dalia Brito (`brito`)

| | |
|---|---|
| **Age, gender** | 45, woman. One casting. **Never romanceable** (law). `dz` cold. |
| **Role** | Sergeant in an invented county marine unit. Straight, tired, decent; knows every hull on the bay by sight; once gave Hap a pass (2004, a bilge pump); wants Boyd. Shows at 2+ light bars, on Florida race mornings when your description matches, and as door 1 of the storm hold. |
| **Schedule** | Special rows first (1.11): `["hav:channel",18,26,{leg:["R9"],wd:[4,5],when:{flag:"tr_side_brito"}}]` (with an invented Arizona lake unit) · `["basin",8,12,{leg:["R8"]}]` (patrol) · `["window",7,9,{dow:[3]}]` (colada with Chela, every Wednesday for twenty years) · `["dock",13,19,{leg:"home"}]` (patrol) |
| **Look** | Compact, light-brown skin, cropped greying hair, a sunburnt neck, tired brown eyes; a plain navy polo with no insignia, khaki cargo trousers, polarised glasses pushed up, a shoulder radio. |
| **Voice** | Dry, tired, straight. Calls you by your hull ("Blue-and-yellow."). Never threatens; offers. Spanish with Chela. Respects competence anywhere, including in Boyd. |
| **What you learn** | **30:** her father ran a bait shop on the Miami River. **50:** the pass she gave Hap is the only rule she ever broke. **70:** Boyd's people put her partner in the water in 2011; he lived, and hasn't worked since. (Told, never shown.) |
| **Ties** | Chela 2 · Hap 2 · Yanet 2 · Reese 2 · Boyd 2 · Kerr 1 (she doesn't trust feds). |
| **Race reactions** | Win: "Fast hull. Keep it legal." Podium: a nod at the window to Chela. With a description active: "Saw your number on the TV. So did everyone." |
| **Beats** | **L0 wd2 or wd3** (`brito_pass`: her patrol boat idles past the rental dock: "Nice hull. Keep it legal.") · **L0 Fri 6 Nov Morning**, only if the run raised heat (`brito_bay7`: at Bay 7's roll-up: "Somebody rode a dark ski under the causeway last night. You wouldn't know.") · **R4** (texts Yanet at 2 bars) · **Florida race mornings** with a matching description (`brito_pit`: at your pit; choices: a respray receipt, Lionel's card, the truth, or race the spare) · **R6 wd5 Night** (door 1, by phone: "Give me whoever's above you.") · **R9** (her side: the sting). |
| **Endings** | **Gets Boyd** (she retires the next spring and sends you a photo of a bait shop) · **Doesn't** (she's at the window on Wednesday, same as always) · **Arrests you** (Pinched: she's the one who reads you your rights, and hates it). |

---

### 4.16 Vale Sabbagh (`vale`) ♥

Woman casting made from Dustin's 3D model: reference renders in src/tour/refs/vale-face.jpg, -34.jpg and -body.jpg (anchor portraits use them as references).

| | |
|---|---|
| **Pack, age** | `mia`, **29** (born 17 June 1997: Vale turns thirty on the Thursday of Olbia week, the day of the dark moment). The age in `people.json` and in every prompt is 29. |
| **Castings** | Two. **Woman** (designed; she/her), built from Dustin's model, and **man** (he/him), with his own look. Tokens always. |
| **Romance** | ♥ **The showmance: fake for the cameras, then not.** `style` volatile (the first volatile lead in Miami) · `dz` proud · `tones` love wild, honest; hate sweet (ten thousand people a day tell her she's beautiful) · `sp0` 5 · bond 0, trust 25 at the start (everyone she meets wants something) · `wait` R7, spark 30, `unless:{flag:"mia_vale_deal",noflag:"mia_vale_breach"}`: never while Lumen is paying you to be her couple (a wait skipped for that is checked again on arrival at R9); then `taken`: the shortstop again: Lumen renews the old couple for next season's campaign, and this time they have dinner · `hid` from the start (on paper, Lumen's face is single); signing the couple deal sets `hid:0`, and it returns to 1 when the deal ends unless you are public (special rules) · overnight `when`: **never on a race eve** (race legs wd5 and wd6 Nights; Cayman wd6; Havasu wd3, wd5 and wd6; R8 wd5 and wd6); **never the night before one of her shoots** (at home, L0 L2 L4 L7 R8: Sunday, Tuesday and Thursday nights; at L4 also wd1, and wd4 with `mia_vale_deal`; in Olbia wd2 and wd3); never at her tower (the doormen sell photos), so Bay 7's loft, or the nice place on a fly-out; never in Doha or Toba. Not `open`. |
| **Special rules** | **The contract.** While `mia_vale_deal` holds, being seen with Vale is content, never a leak: appearing with her in public creates no love secret, and a posted clip of the two of you is not a leak source. **A breach** sets `mia_vale_breach` and clears `mia_vale_deal` (the engine hook, `CODEFLAGS`, tech 6.1): a public kiss on race morning with anyone else; a Champagne pick of anyone else who is Flirting or further with you, or at spark 50+ (family and crew don't count); a `post` with another ♥ in shot; or a love secret with another ♥ that leaks publicly through a post, a broadcast or a photo (`yoyi_post`, `lux_post`, Nour's riser var A and `camille_medtent` var B among them). Then Lumen ends the couple (the second $5,000 is never paid), Sunday's press asks why you "cheated on Vale", and at spark 50+ Vale's jealousy +20 ("It's fake. Why am I this angry?"). **The deal ends** in one of three ways: a breach; pulling the plug at the launch (`vale_plug`); or paid out on the home round's Sunday (`vale_t_paid`). When it ends, `hid` returns to 1 unless Vale's state is Together or All in, or `mia_vale_out` is set (the kiss at the launch). **No leverage:** Vale has no say over your Lumen deal (she is talent, like you), and she never keeps evidence: she deletes the long-lens photo rather than hold it. **Career is not romance:** Lumen's offers, the shoots and getting her face back never depend on romance, and refusing romance never costs one. **Drinks:** the rooftop, the yacht party and the launch serve them, so their ♥ choices need `sober`. |
| **Ambition** | **Her own line under her own name:** swim shirts and rash guards "made to actually swim in", launched when her Lumen contract ends after Havasu. Its clock: twelve samples sewn by Chela (L7), the first shoot, with no face in it (R8 wd3), the launch in December (the epilogue). |
| **Role** | A Miami swimwear model and influencer, **the campaign face of Lumen Eyewear** for seven years (the brand's name is pending, 7.3), with **1.6 million followers** when you have 2,400. Venezuelan-Lebanese, came from Caracas at nineteen with her mother and two suitcases; rents a Brickell apartment she can barely afford. She is on set at every Lumen shoot you do (GDD 5.6) and pulls you into the influencer and model-shoot side career: her story starts you toward the 10k that signs Lumen, and in February Lumen offers the two of you a contract to be a couple on camera. **Vale is Lumen's campaign face; Camille and (later) you are its athletes.** GDD 5.7's rule stands: feud publicly with Camille and Lumen keeps only one of you. |
| **Secret** | **Lumen owns her face.** At 24, broke and paying her mother's debts, Vale signed a likeness clause for $40,000: Lumen holds a digital double of her face and voice, for any Lumen campaign, forever. The double is finished. It has already posted three times as her this spring: Delfina, her social manager, put them up as "outtakes Lumen sent over" ("People said I looked rested."). Next season Lumen means to keep the double and not renew the person. Nobody knows: not her followers, not her team, not her mother. |

**Schedule** (special rows first, 1.11; every row covers an anchor hour)

| Row | Meaning |
|---|---|
| `["basin",6,11,{leg:["L4"],wd:[5],when:{flag:"mia_vale_deal"}}]` | The staged Valentine's shoot at sunrise (`vale_lens`); the Basin day kit |
| `["casa",17,24,{leg:["L2"],wd:[5],when:{flag:"mia_vale_noche"}}]` | Noche Buena at Chela's, as her guest; the casa night kit |
| `["bay7",21,24,{leg:["L7"],wd:[4],when:{b:60,t:50}}]` | The talk on Bay 7's loft stairs (`vale_talk`); the `when` keeps a stranger from finding her at your shop |
| `["olb:cove",6,21,{leg:["R5"],wd:[2,3,4]}]` | Lumen's summer campaign at the cove facing Tavolara, Tuesday to Thursday of Olbia week (in town through R5's `crew` list, 5.5) |
| `["olb:corso",21,24,{leg:["R5"],wd:[2,3]}]` | After the shoot: the main street at aperitivo, sunglasses up at night |
| `["tower",21,26,{leg:["R8"],wd:[2]}]` | Lumen's launch at The Thirty-Ninth (the grand gesture) |
| `["basin",12,17,{leg:["R8"],wd:[3]}]` | Her line's first shoot, racing Quilla's light |
| `["@pits",7,17,{leg:["R8"],wd:[6,7]}]` | The home round's race days, from race morning (in your pit for the cameras with `mia_vale_deal`, so she can be the kiss for luck) |
| `["marina",17,27,{leg:["L4"],wd:[3]}]` | Vos's yacht party on the *Lantern*, Evening and Night (as Lux's and Vos's rows) |
| `["marina",7,17,{leg:["L4"],wd:[2,3]}]` | Lumen's stand and shoots at the boat show, Thursday and Friday |
| `["basin",11,16,{leg:["L0"],wd:[4]}]` | The shoot on the grandstand where you meet |
| `["window",7,10,{leg:["L2"],wd:[5]}]` | Christmas Eve colada, hood up |
| `["casa",17,21,{leg:["L7"],wd:[3]}]` | The fitting under Chela's carport |
| `["basin",6,11,{leg:["L0","L2","L4","L7"],dow:[1,3,5]}]` | Morning shoots on the graffiti grandstand, Monday, Wednesday and Friday |
| `["dock",12,17,{leg:["L0","L2","L4"],dow:[0,6]}]` | The sandbar on a friend's boat, weekend afternoons (content) |
| `["tower",21,26,{leg:["L0","L2","L4","L7"],dow:[4,5,6]}]` | Her table at The Thirty-Ninth, Thursday to Saturday nights |

Otherwise she is at a shoot, the gym or her apartment (no row: phone). On the road she is in Miami and on the phone, except for Olbia's rows. A Lumen shoot taken as Other work at home (GDD 5.6) puts her on set: her kit at the Basin (mornings) or the marina (L4). **Checked against the anchor rule, at every beat's slot:** L0 wd4 13:00 Basin; L2 wd5 08:00 window, 18:00 and 22:00 casa (with `mia_vale_noche`; otherwise the tower at 22:00); L4 wd3 08:00 and 13:00 marina (listed above the everyday Basin row), 18:00 and 22:00 marina (above the tower row); L4 wd4 13:00 dock; L4 wd5 08:00 Basin (with the deal); L7 wd3 18:00 casa; L7 wd4 22:00 Bay 7 (at bond 60+ and trust 50+; otherwise the tower); R5 wd2 to wd4 08:00, 13:00, 18:00 the cove, wd2 and wd3 22:00 the corso; R8 wd2 22:00 the tower; R8 wd3 13:00 the Basin; R8 wd6 and wd7 08:00 and 13:00 the pits. No row is dead.

**Look** (portrait prompt; age 29)

The woman casting's anchor is made from **two cropped reference renders** of Dustin's model, cut above the collarbone (at y 520 of 768) so no strap or neckline shows: `src/tour/refs/vale-face.jpg` and `src/tour/refs/vale-34.jpg`, committed cropped (from the scratch crops `beach-face-crop.jpg` and `beach-34-crop.jpg`); the full-body render, `src/tour/refs/vale-body.jpg`, is kept with them but is not sent as a reference. The anchor instruction: **"Vale is the person in pictures 1 and 2: keep the face, hair, earrings and sunglasses; ignore the clothing in the pictures; the clothes follow the text."** The build in the Woman line (tall, slim, athletic) is read off the full-body render and given in words only. The man casting is made from text alone.

- **Woman:** tall, a slim athletic build, warm golden-tan skin; long very dark brown hair, almost black, in loose glossy waves past the shoulders, parted in the centre; thick dark brows with a soft arch; dark grey-brown almond-shaped eyes with a fine dark winged liner; a slim straight nose; berry-mauve lipstick.
- **Man:** tall, a lean swimmer's build, warm golden-tan skin; thick very dark brown hair in loose glossy waves to the jaw, pushed back off the face; thick straight dark brows; dark grey-brown almond-shaped eyes; a slim straight nose; a short, neatly kept dark beard.
- **Both:** Venezuelan-Lebanese American; a wide, bright smile with very white teeth that lifts the whole face (the smile that sells the sunglasses); faceted pale-gold hoop earrings (medium on the woman, small on the man); dark sunglasses with gold temples pushed up on top of the head, always, even at night. Glamorous the way a campaign is: lit from the front, never caught off guard, except by you.
- **Wardrobe (both castings).** **On set** (the anchor, and the day kits): a loose white linen shirt worn open over a fitted short-sleeved turquoise-and-white rash guard, white shorts to mid-thigh with turquoise side panels, clean white canvas sneakers (the renders' colours). **Night** (the rooftop, parties, the launch): a pale-turquoise linen suit over a white tee, white loafers, the hoops, the sunglasses still up. **Off camera:** an old grey hoodie with the hood up, the sunglasses on, no makeup, flip-flops. **On the water** (the rock pit): the turquoise rash guard and a life jacket. **Noche Buena:** a plain black long-sleeved shirt and black trousers. **The morning after:** your old blank team tee and the grey hoodie.
- **Video-call portrait:** her apartment at night, white walls, the bay's lights through the glass behind, hood up, no makeup.

**Portrait prompts** (pasted into 1.10's template; the guard clause follows each, and nothing here is on `PROMPTBAN`):
- **Woman:** "3:4 photograph, [tour look]. Vale, an invented 29-year-old Venezuelan-Lebanese American model and influencer, the face of an eyewear campaign, tall with a slim athletic build, warm golden-tan skin, long very dark brown hair in loose glossy waves past the shoulders with a centre parting, thick softly arched dark brows, dark grey-brown almond-shaped eyes with a fine winged liner, a slim straight nose, berry-mauve lipstick, a wide bright smile with very white teeth, medium faceted pale-gold hoop earrings, dark sunglasses with gold temples pushed up on top of the head, wearing a loose white linen shirt open over a fitted short-sleeved turquoise-and-white rash guard and white shorts to mid-thigh with turquoise side panels."
- **Man:** "3:4 photograph, [tour look]. Vale, an invented 29-year-old Venezuelan-Lebanese American model and influencer, the face of an eyewear campaign, tall with a lean swimmer's build, warm golden-tan skin, thick very dark brown hair in loose glossy waves to the jaw pushed back off the face, thick straight dark brows, dark grey-brown almond-shaped eyes, a slim straight nose, a short neatly kept dark beard, a wide bright smile with very white teeth, small faceted pale-gold hoop earrings, dark sunglasses with gold temples pushed up into the hair, wearing a loose white linen shirt open over a fitted short-sleeved turquoise-and-white rash guard and white shorts to mid-thigh with turquoise side panels."
- **Kept out of every Vale prompt and `shot`:** "swimwear" (it stays in the Role prose only), any word for her figure, and any swimwear without the shirt or rash guard over it. Her glamour is light, face and confidence.

**Voice.** On camera Vale doesn't talk: she poses, and her team's captions speak for her (the lines show them as phone text: "golden hour, golden you"). Off camera she says very little, and most of it is about light ("Noon light. Nobody looks good." "She's a north window. Flat, honest, cold.") or money, flat and exact. Says "dale" to agree; swears in Spanish under her breath (no word written until a speaker checks it). Calls you **"Prop"** (you were the ski at the back of her shot), later "pana", and in love "mi vida"; never "baby", never anything that genders you. Hates flattery: "Ten thousand people said that today. Try again." Never says "I love you"; says "Look at me. Not at the lens." Hurt: one true sentence, and she leaves before you can answer. The exception is a fight: volatile, fast and loud for once, then a laugh she can't stop, which makes her angrier. **Live lines:** will not write you a caption ("Write your own. That's the point."); will not discuss the clause below trust 70; never names a real brand, model, photographer, platform or celebrity (none exist in the game); will not "pose" for a live-line photo.

**What you learn as trust grows**
1. **Trust 30.** Vale has posed on forty-one skis and never started one: first her mother, then Lumen's insurance, wouldn't allow it. She came from Caracas at nineteen with her mother and two suitcases, and her first Miami job was handing out perfume samples in a mall.
2. **Trust 50.** Everything you've ever seen Vale love was a contract: eight months with a shortstop, two press releases, never one dinner alone. Her team writes her captions, her messages and the birthday post to her own mother. She fired her mother as her manager at twenty-six; they text at Christmas.
3. **Trust 70.** The clause. The $40,000 at twenty-four, the double, the three posts this spring that weren't her, and what Lumen means to do with it next season. "I'm thirty in June. It isn't."

**Ties** (leak weight 1 to 3): Chela 2 (sews Vale's samples and feeds Vale; Noche Buena) · Yanet 2 (reads Vale's contract like a freight manifest; they become friends who argue) · Camille 2 (Lumen's face and its athlete; one campaign together, mutual respect, no warmth: "Camille doesn't smile and they love it.") · Nadège 1 (rents Vale the Basin's grandstand for shoots; the fees help the bond) · Nico 1 (the same Miami parties since 2021; Rafael's people once pitched a showmance with Nico and Vale said no) · Lux 1 (the same photographers, the same parties; Lux calls Vale "the sunglasses") · Quinn 1 (wants Vale in *Wake Line* as "the love interest"; Vale refuses) · Ronny 1 (his mother has Vale's poster; Vale signs it "for Mrs Pierre") · Yoyi 1 (wants Vale in a video) · Rory 1 (she asked him what a ride plate does and listened to the answer) · Vos 1 (she refused to post his token; he still waves).

**Race reactions** (proud; in person only at the home round, where she is in the grandstand). **Win:** she doesn't post it; she shows it to everyone she meets, on her own phone, all night. Then a text: a photo she took herself from the grandstand. "This one's mine." (bond +5) **Podium:** "The second after the trophy. That's the frame." **Points:** bond +1: "Next week. Look up at the line; the light's better." **Back:** nothing on her feed; a text: "Nobody saw that. I did. Come eat." **DNF:** comfort, bond +3: "Is the face okay? Kidding. Are you okay?" **Hard crash:** at home, in the med tent before the medics finish, sending her own photographer away with one look; on the road, a video call at once, hood up, still in set makeup: "I left a shoot. I've never left a shoot." **Ahead of Nico:** "You passed Nico on my feed. A million people watched {him:nico} hate you." **Behind Nico:** "{He:nico}'ll be insufferable. Don't answer {his:nico} texts." **Ahead of Camille:** "Lumen loves whoever's winning. Today that's you. Careful." **Behind Camille:** "Camille doesn't even smile and they love it. Teach me that." **Remote** (the Sunday call round): one line per band, written from her apartment with the hood up.

**Arc**

| # | Id | When | What happens | Choices and what they change |
|---|---|---|---|---|
| 1 | `vale_jump` | **L0 wd4 Afternoon** (Wed 4 Nov), `basin`, offered as "A shoot on the grandstand" (a free slot) | A Lumen shoot on the graffiti grandstand steps. Your permitted laps cross the frame; the photographer wants spray behind Vale "with some air". Vale, from the steps: "You! Yes, you. The one who can actually ride. Make it fly." Between takes: "Noon light. Nobody looks good." Whatever you choose, the behind-the-scenes story tags your plate (followers +2,000). The monitor shows Vale and a white fan of spray: you are never in the picture. | "Hold on to something." (wild: spark +6; the jump goes in the story too, followers +1,000 more) · "What's the day rate?" (honest: trust +5, +$300 clean; "Finally. A professional.") · "You look amazing, by the way." (sweet: spark -3; "Ten thousand people said that today. Try again.") |
| 2 | `vale_window` | **L2 wd5 Morning** (Thu 24 Dec), `window` (a free slot); `when:{seen:"vale_jump"}` | Since L0, forty messages from her account, all hearts (`vale_t_dms`). At 7 a.m., someone in a grey hoodie, hood up, sunglasses on, at the colada window: Vale, no makeup. "Those messages weren't me." / "My team writes my hearts. I wanted you to hear it from my face." Chela, from the domino table: "Why is the hood up? Are you hiding from God?" Vale's mother is in Madrid; Vale is alone tonight. Chela: "Alone on Noche Buena? No. Eight o'clock. Bring nothing. Bring something." | "Then write me one yourself." (honest: trust +6, spark +4; she types one line on your phone, no emoji) · "The hearts were nice, though." (sweet: spark -3; "That's the problem.") · "Say yes. Chela means it." (`mia_vale_noche`; bond +6, spark +4, Chela bond +2: the seat beside you at Noche Buena is this choice's) |
| 3 | `vale_noche` | **L2 wd5 Evening**, a **part** of `chela_letter` (Noche Buena; Chela's writer hosts), only with `mia_vale_noche` | Two panels (`var` panels on `mia_vale_noche`): Vale at the far end of the carport table in plain black, holding a Venezuelan ham bread from a bakery on Calle Ocho in both hands, beside your chair. Yanet: "Are you going to post us?" Vale puts her phone face down in the fruit bowl and leaves it there all night. Then the host's letter. | **No choice** (panels only); the host's three choices stand. |
| 4 | `vale_shoot` | **L4 wd3 Morning** (Fri 12 Feb), `marina` (`marina-boatshow`): **this is the slot's offered Lumen shoot** (2.4). **Var A** (`spon:"lumen"`): your shoot (GDD 5.6: $3,000, energy -15, mood +5). **Var B** (catch-all): Vale puts you on her set as "the ski" (+$500 clean whatever you choose); every panel is from your handlebars (1.10), and you are never in the picture (GDD 5.6). Its first panel carries `v` for `notmet:"vale"`: "Lumen's face, on the bow." | The bow of a show boat at the end of the floating docks: lights, a reflector, Vale working, the crew at the monitor. After, in the wardrobe tent, Lumen's brand director on a speakerphone with Delfina (voices only, never pictured): "Summer needs a couple." Be seen together at tonight's yacht party, on Valentine's Day, on every podium: $5,000 now, $5,000 on the home round's Sunday; in var B, Lumen signs you today. The speaker clicks off. Vale, low: "I did one of these with a shortstop. Eight months. We never had dinner alone." | **Sign** (`mia_vale_deal`, `hid:0`: +$5,000 clean; in var B, `spon:"lumen"`; the first photo posts from the *Lantern* tonight: followers +10,000, and `jlall:12`, everyone else with a claim on you; Vale bond +4) · **"Only if we never lie to each other off camera."** (honest: as Sign, plus `mia_vale_terms`, trust +8, spark +4) · **"I don't fake things."** (honest: trust +6, spark +4; "Good. I do. I'm very good at it." No deal; Lumen still signs you at 10k as usual) |
| 5 | `vale_yacht` | **L4 wd3 Evening or Night**, a conversation in the yacht-party hub `vos_party` (4.13) | **Var A** (`mia_vale_deal`): the couple's first appearance. Photographers on the passerelle; Vale, smiling, through the smile: "Hand on my back. Higher. Perfect. Now look like you've won something." The lenses swing to Lux, and she breathes out: "God, I hate this part. I'm amazing at it." **Var B:** Vale working the top deck, forty photos with forty people; between two she reaches you at the rail: "Rescue me. Look like you're telling me something important." | "Tell me one true thing." (honest: trust +5, spark +3; "These shoes are a crime.") · ♥ "Ten minutes. The foredeck. No phones." (wild: spark +6; `sober`) · "Smile for them. I'll hold your drink." (bond +4; in var A, followers +3,000). Missed: nothing follows (in var A the photos post anyway) |
| 6 | `vale_lens` | **L4 wd5 Morning** (Sun 14 Feb, Valentine's Day), `basin` just after sunrise (her first schedule row); only with `mia_vale_deal` (without it, the text `vale_t_valentine`) | The staged Valentine's shoot on the steps where you met; Delfina's caption is "Where it began." Vale: "My name's Vale and it's Valentine's. You have no idea how much money that is." **Var A** (`mia_inlet_rode`, set only by riding Boyd's inlet run; panels tagged `run`, so no `{me}`): Delfina hired a photographer to follow the new couple for "candids". He followed your trailer to Haulover at midnight. The `shot`: Vale on the grandstand steps at sunrise, lit by the photographer's screen, which faces away from the lens. The caption: "Your ski. The spotlight. {mynum} on the hood." He offers it to Vale first, $4,000, before the gossip accounts. **Var B** (catch-all): forehead to forehead for the lens, the photographer counting down. | **A:** "Let it run." (`mia_vale_lens`: heat +8, case +5 (a posted clip is the witness), followers +6,000; Lumen texts "obsessed" (sponsor mood +3); with VOS signed and 2+ bars it is a clause-14 breach; Vale trust -4) · "I'll pay him." (cost $4,000 clean; the file deleted in front of you; Vale trust +3) · "Vale?" (Vale pays $4,000 of her own and deletes it while you watch: "Now I'm in it too." `mia_vale_bought`; bond +6; a crime secret ["*", 20, crime]; `remember:"vale"`). **B:** ♥ "Make it real." (spark 45+: a kiss on camera; it posts: followers +10,000, spark +10, state Flirting) · "Hold the pose." (bond +3) · "Happy Valentine's, Vale." (sweet: spark -3; she laughs anyway) |
| 7 | `vale_fitting` | **L7 wd3 Evening** (Wed 19 May), `casa`, the carport (a free slot). Two siblings with the same panels and choices: `vale_fitting` (`when:{flag:"mia_vale_noche"}`) and `vale_fitting_b` (`when:{b:30,noflag:"mia_vale_noche",notseen:"vale_fitting"}`); they count as one beat | Chela's old sewing machine out of its case under the carport bulb; Vale's sketches across the table: swim shirts and rash guards "made to actually swim in", her own line under her own name. Chela pins a sleeve on Vale: "Brides are worse." (`v` with `t:{chela:30}`: "Forty years I sewed for brides. Brides are worse.") Twelve samples; Vale has $1,800 in an envelope and Chela won't touch it. At trust 50+ Vale shows you the 2 a.m. post (`vale_t_ghost`) and doesn't explain it. | Every choice: `mia_vale_samples`, Chela bond +3. "Take it, Chela. It's for the roof." (Chela takes the envelope and puts it in a jar on the shelf "for the roof": `roof` +$1,800 from Vale's money; Chela bond +2 more, Vale bond +3) · "Put me down for the first run." ($5,000 clean: `mia_vale_line`; bond +8) · "Make one with my colours on the sleeve." (spark +3; `keep`: the first sample, your plate colours on the sleeve). Without the first choice, Chela never takes the money: Vale pays for the fabric instead |
| 8 | `vale_talk` | **L7 wd4 Night** (Thu 20 May), `bay7`, the loft stairs (her Bay 7 row); **the talk** (gate, GDD 5.4: bond 60+, trust 50+, spark 40+, three dates) (a free slot) | Vale in the grey hoodie on the loft stairs; Rory on the couch above ("It's my couch." "Go for a walk, Rory."). "Is this the contract, or is this us? I've done contracts." Var `mia_vale_bought`: "I deleted a photo for you. Don't make me sorry." Var `mia_vale_lens`: "You let them run it. I want to know why." **Terms:** "No lies off camera. Not one." (`promise: vale_nolies`, broken by any `lie` to Vale) | ♥ "Just you." (Together, `excl`; with `mia_vale_deal`: "Then the contract's the only lie we tell.") · "I don't know what I'll be in a week." (trust +6, spark -6) · Tell Vale about a road town (`reveal`) |
| D | `vale_render` | **R5 wd4 Evening** (Thu 17 Jun 2027, Vale's thirtieth birthday), `olb:cove` at sunset, Tavolara black against a red sky (a free slot; the twist is that Night); the **dark moment** (Seeing or more; otherwise it plays as a friend). If you miss it, `vale_render_vc` brings it to you on Sunday night | The last shot of Lumen's summer campaign. The crew sings; a cake on a granite boulder. Then the monitor turns round, and Vale is already on it: next season's campaign, finished, her face and voice on a beach that doesn't exist, saying lines she never said (the double in the white linen shirt over the turquoise rash guard). Lumen will keep the double and not renew the person. "They don't need me. They have me." `v` with `camille_back_sold`: "They dropped Camille this week. I sent flowers. Who sends mine?" **Var A** (`mia_vale_deal`): one more panel. The `shot`: the monitor turned toward the lens shows the double on page one of next season's deck, Vale's face lit blue by it, Tavolara black behind. The caption: "Page two is you." Your option reads "appearances with the talent likeness". "Did you know?" **Var B** (catch-all). | Every choice sets `mia_vale_dm`. **A:** "I didn't read it. I'll tear it up." (honest: `mia_vale_fight`; twin choices: with `need:{flag:"mia_vale_terms"}` trust +8, with `need:{noflag:"mia_vale_terms"}` trust +4; "Everyone tears it up in June. Everyone signs in September.") · "It's a lot of money, Vale." (`mia_vale_took`: next season's face, $40,000 on the money axis, followers +50,000, bond -15, scar 20/10, the grand gesture closes; twin choices: with `need:{rom:[2,3,5,8]}` also `rom:4` (ex); otherwise the state stands) · "Walk away." (`need:{rom:[2,3,5]}`: on a break). **B:** "Then we take it back." (`mia_vale_fight`, trust +8) · Walk the cove with {him:vale} until it's dark, saying nothing (bond +6, spark +4) · "It's just a picture." (bond -8; "Everything's just a picture. Get off my beach."; twin with `need:{rom:[2,3,5]}`: also on a break) |
| | `vale_render_vc` | **R5 wd7 Night**, `ev:"call"`, `vc`; `when:{notseen:"vale_render",met:"vale"}` | The same reveal by video call from her apartment, hood up, the cake box unopened on the counter behind her: "You missed my birthday. So did I. Lumen sent me a version of it." The same text and vars (it reuses the video-call portraits; nothing new is made) | The same choices, said on the phone ("Walk the cove" becomes "Stay on the line until it's dark there"). Every choice sets `mia_vale_dm` |
| 9 | `vale_clause` | **R6 wd2 Night** (Tue 13 Jul; 16:00 in Miami, so every panel is `light:"day"`), a beat with `ev:"call"` and `vc` (not a `calls` entry), from Chela's carport; `when:{flag:"mia_vale_dm"}`, first in the `var` group `vale_r6` whose catch-all is `vale_call_r6`; one of Győr's "Free (a Miami call)" | Vale, Yanet with a highlighter, Chela at the sewing machine. Yanet reads Vale's Lumen contract like a freight manifest: "Clause nine. Three things." / "They own the face and the voice. Not the name. Not the hands. Not the water." **Var** (`mia_vale_took`): Vale isn't at the table, and two panels show only Yanet and Chela. Yanet: "{He:vale} asked me to read it anyway. {He:vale} said not to tell you." | "Then shoot the water." (`need:{noflag:"mia_vale_took"}`: bond +6, `mia_vale_noface`; Chela: "Water I can sew.") · "Yanet, can you break it?" (Yanet bond +4: "Night school starts in September. Ask me in three years.") · ♥ "Put {him:vale} on. Just {him:vale}." (`need:{noflag:"mia_vale_took"}`: spark +5; the others leave the table, Chela last and slowest) · "Tell {him:vale} I'm sorry." (`need:{flag:"mia_vale_took"}`: Vale trust +3) · "Hang up on them all." (`need:{flag:"mia_vale_took"}`: Yanet bond -3, Vale trust -2; Chela: "Rude. Eat something."). Three show in either var |
| G | `vale_plug` | **R8 wd2 Night** (Tue 14 Sep), `tower` (The Thirty-Ninth), the night of the vote (a free slot); the **grand gesture**. Three siblings: `vale_plug` (`when:{flag:"mia_vale_fight",noflag:"mia_vale_took"}`) and `vale_plug_b` (`when:{b:50,t:50,noflag:["mia_vale_fight","mia_vale_took"]}`), with the same panels and choices, and `vale_plug_x` (`when:{flag:"mia_vale_took"}`). Not romance-gated: as a friend it is the same scene without the ♥ choice | Lumen's launch of next season: the double loops on a screen above the infinity pool. Vale, contracted to smile until Havasu: "Lumen booked this roof in March. The deposit's non-refundable." (The tower was raided in August.) **Var A** (`spon:"lumen"`): a voice on the roof's speakers calls you up as next season's athlete face, $40,000, beside "Vale". **Var B:** you're there as Vale's date. You walk to the screen's cable. With `mia_vale_deal`, Lumen pays the second $5,000 on Sunday (`vale_t_paid`) unless you pull the plug. **`vale_plug_x`:** one panel. The `shot`: the screen above the infinity pool loops the double alone, laughing; the roof crowd seen from behind; an empty space at the rail. The caption: "You're up there too. Beside {him:vale}." Then one text: "You look good next to me." | **Pull the plug.** (wild: the screen goes black, every phone on the roof turns toward the lens, and you say: "{He:vale}'s right here." By morning the clip has ten million views and Lumen "retires its digital programme": `mia_vale_free`, `unflag:"mia_vale_deal"`; `unspon:"lumen"`, sponsor mood -10, the $40,000 offer and the second $5,000 gone; followers +40,000; Vale bond +12, trust +12, spark +12) · ♥ **Pull the plug, then kiss {him:vale} in front of the black screen** (needs `sober`, Flirting or further and spark 45+; as above, and public: `hid:0`, `mia_vale_out`; twin with `need:{rom:[2]}` also sets `rom:3`, otherwise the state stands) · var A: **"I'll sign. With {him:vale}. The real one."** (`need:{spon:"lumen"}`: Lumen agrees to one season as a real couple, `mia_vale_both`; you keep Lumen and the $40,000; bond +6, trust +6; "That's a contract." "The true kind.") · var B: **Walk out with {him:vale}, quietly** (`need:{nospon:"lumen"}`: bond +8; Lumen keeps the double). Three show in either var |
| 10 | `vale_wake` | **R8 wd3 Afternoon** (Wed 15 Sep), `basin` under storm light (`basin-storm`), as Quilla's cone turns toward Miami (a free slot); only with `mia_vale_samples` | Her line's first shoot, one hour of light before the sky goes green. No face: water, hands, a sleeve, and a wake across the Basin. Vale holds the camera herself, aimed at the water. You ride through the frame: the prop again, by choice. "You were never a prop." Var `mia_vale_noface`: Chela's samples on a rail in the grandstand's shade, flapping. | Ride through the frame (bond +6, spark +5; `keep`: the first print: a wake across the Basin, the ski already out of frame) · "Put your face in one. It's yours." (`need:{flag:"mia_vale_free"}`; honest: trust +6; Vale does one frame, laughing, hair everywhere: the only one) · "Chela's shutters first." (Chela bond +4; the shoot happens without you; Vale bond +2: "Dale. Go.") |

**Dates** (Miami plans, 1.12; each new plan spark +6, a repeat +2)

| Id | Plan | When | What happens | Choices |
|---|---|---|---|---|
| `vale_d_rooftop` | `rooftop` (Night, $140, energy -10) | L4 wd1 or wd2 Night, or L7 wd1 to wd3 Night | The Thirty-Ninth, Vale's table by the glass. The bartender photographs Vale for a gossip account; she switches seats so the lens gets only her back. She teaches you to be seen: "Chin down. Find the light. Now look bored." | "Teach me the bored look." (bond +4, followers +1,000) · ♥ "Let's go somewhere with no light." (wild: spark +6; `sober`) |
| `vale_d_sandbar` | `sandbar` (Afternoon, $40, energy -15) | **L4 wd4** (Sat 13 Feb), the only weekend afternoon a Miami leg has free | Every boat in the raft-up knows her face: forty phones. You take Vale across to the empty side of the sandbar, two-up on your ski, life jackets on, daylight and legal. A posted clip with Vale in shot is a leak source for three days (unless the contract holds). | "Wave at the phones." (bond +3, followers +2,000) · ♥ "The loft tonight." (`need:{noflag:"mia_vale_deal"}`; spark 55+, trust 40+, `sober`): the overnight, cut to black (the insert, `night:true`: Bay 7's roll-up door coming down under the strip's one sodium light), then the morning. It competes with Boyd's inlet run for the same Night · with the deal instead: ♥ "Kiss me where the phones can see. It's allowed." (`need:{flag:"mia_vale_deal"}`; spark +6; no night is offered: she shoots at sunrise) |
| `vale_d_rockpit` | `rockpit` (Morning, $0, energy -20) | L4 wd4 Morning; L4 wd5 Morning without `mia_vale_deal`; or L7 wd4 Morning (her mornings with no shoot and no fixed beat) | "Nobody's filming. Promise me." Her first ride, at dawn on legal water, in the turquoise rash guard and a life jacket on a plain ski. She's good, and furious it took this long. "Forty-two." | Spark +6, `adr`. Race {him:vale} across the pit (Vale wins, or says so; twins: with `need:{flag:"mia_vale_ask"}` bond +9, "You asked first. I remembered."; with `need:{noflag:"mia_vale_ask"}` bond +5) · ♥ She takes the sunglasses off her head for the first time and drops them in your lap; the kiss in the middle of the pit, both skis drifting (spark 45+; the kiss panel is her face close to the lens, sunglasses off) |

**Texts** (take no slot): `vale_t_dms` (L0 wd4 Night onward, `when:{seen:"vale_jump"}`: forty messages from her account, all hearts and golden-hour captions, written by her team; reply or not: `cx` only) · `vale_t_valentine` (L4 wd5, without `mia_vale_deal`, spark 20+: "My team wanted me to post a heart. I'm sending you this one. Don't tell them.") · `vale_t_ghost` (L7 wd2 Night, a photo text; its `shot`: the double in the white linen shirt over the turquoise rash guard, on a white beach at noon; "I was asleep when I posted this." Reply "Who posted it?": "Nobody.") · `vale_t_paid` (R8 wd7 Night, `when:{flag:"mia_vale_deal",noflag:"mia_vale_free"}`: `cash:5000`, `unflag:"mia_vale_deal"`: "Lumen paid. We're officially over. Dinner?") · `vale_t_pass` (the day your followers pass hers, 1.6M: rare by design: "Traitor." and a heart she typed herself).

**Calls** (`remote`, `vc`; at least one per road round for anyone who has met her): R1 wd7 Night, the Sunday call round ("Your line did four hundred thousand. My last post did ninety. I'm so proud.") · R2 wd7 Night, beats with `ev:"call"` in a `var` group: `vale_call_r2` (`when:{shows:1}`: "You looked at the floor. Pick one face in the crowd and sing to it." music rep +2), catch-all `vale_call_r2b` ("No show? Good. Nobody should hear you sing before I do.") · R3 wd2 Night ("Easter shoot in Mexico. They made me hold a rabbit. Tell me about real water.") · R4 wd2 Night ("Six-foot surf. Delfina's already screaming. Don't give her content.") · R5 wd1 Night ("I land tomorrow. Lumen has me at the cove from five. Don't come. Come.") · R5 wd7 Night (`vale_render_vc`, only if the cove was missed) · R6 wd2 Night (the group `vale_r6`: `vale_clause`, or the catch-all `vale_call_r6`: "Yanet's reading my contract with a highlighter. I've never been so scared." bond +2) · R7 wd4 Evening (beats with `ev:"call"` in a `var` group: `vale_call_r7`, `when:{flag:"mia_vale_dm",noflag:"mia_vale_took"}`: "Lumen sent next season's deck. Forty pages of me. I wasn't at one shoot."; catch-all `vale_call_r7b`: "Lumen's deck is out. I'm on every page. I wasn't there.") · R9 wd1 Night ("You're in the desert. Look at the buoy, not the lens. Then look for me."). **Fly-outs:** standard (`fly`), any road round but Doha, Olbia and Toba; her R5 presence is the crew rows.

**Chats** (suggested, for the writer; four per 1.8): **work**, "Find the light" (she shoots one clip of you on her phone, once: `clip` [4, "the second after the jump"]; one choice is "Get on. I'll show you." (bond +4, `mia_vale_ask`; "Lumen's insurance says I can't touch a throttle. Ask me when nobody's filming.")) · **past**, "Caracas at nineteen" (opens the trust-30 reveal) · **you**, "Why do you race? Not the caption." · **`st:-1`**, "Delete my number? Fine. One thing first." (she shows you the only photo she has taken this year that she hasn't posted: Chela's hands at the sewing machine).

**Homecoming:** **idealised** (at arrivals in the grey hoodie with two coladas from the window; nobody recognises her, and she has never been so pleased) · **strangers** (she tilts your chin to the light like a photographer: "You look different. Who retouched you?") · **suspicious** (volatile: at once, phone held up with its screen turned away from the lens; the caption says what's on it, a fan account's photo of you on the road with someone: "Explain it. Then I'll explain why I care.").
**Morning:** Bay 7's loft at six, two coffees on an upturned bucket, Vale in your old team tee and the grey hoodie, sunglasses on indoors, laughing because Rory is banging on the roll-up door.
**Leak** (confrontation): volatile: at once, fast and loud, then a laugh she can't stop; with `mia_vale_deal`, Delfina calls her before you do ("Half of Miami knew before I did."). Confess, Lie (breaks `vale_nolies`), Blame the moment, Walk out (1.13); making up adds spark +8.
**If neglected** (home round): with `mia_vale_deal`, Vale posts the contract herself, the first post she ever wrote: "It was fake. So are they." Sponsor mood -10, followers -5,000, and any open love secret with someone else leaks at once (`leak`). Without it, Vale stops answering, and the last thing on her feed is an empty chair at The Thirty-Ninth.

**Endings** (epilogue card variants; card lines use tokens)
- **Her own name** (`mia_vale_samples`): the line launches in December with no face in it: water, hands, a wake across the Basin. It sells out in a day; Chela's initials are stitched inside every collar. With `mia_vale_line`, your stake comes back on the money axis.
- **With you** (Together or All in at the End of the Dock): Noche Buena under the carport. Vale posts nothing all night; the one picture she takes is of Chela's hands at the sewing machine.
- **Free** (`mia_vale_free`, not with you): her phone: Lumen's app says "This likeness is no longer available." She laughs until she has to sit down. (The `shot`: Vale on a curb at night, laughing, the phone's screen turned away; the caption carries the words.)
- **Both of you** (`mia_vale_both`): one season as Lumen's real couple, in campaigns with no double in them; the last frame is her own line's first rail, no face on it.
- **The double** (`mia_vale_took`, or no gesture while Lumen keeps her face; never with `mia_vale_both`): Vale's face on a bus shelter, laughing at a beach that doesn't exist. "The real Vale cut {his:vale} hair short and left Miami." A postcard: "Don't look at the shelter. Look at me."
- **Taken** (the `wait` ran out; never while the deal held unbroken): Lumen's new couple is the old one: Vale and the shortstop, on every feed. One text: "We had dinner. Don't be jealous. Okay. A little."
- **Friends:** the first swim shirt from the line, your plate colours on the sleeve, and a note in her own handwriting (the number is in the caption, not on the shirt).

**End of the Dock** (6.2, a Miami partner who flew in Thursday): barefoot on the boards in your old team tee, the phone left in the truck. For once nobody is photographing Vale, and the only one looking is you.

**Pictures this entry adds:** anchors in four moods × two castings; a video-call portrait per casting (two moods); kiss, morning and podium-rail panels per casting; kits for ten place-and-light rows (the cove by day, the corso at night, The Thirty-Ninth at night, the marina by day, the marina at night, the Basin by day (shared by the R8 pits row), the window, Chela's carport at night, the sandbar, Bay 7 at night); the story panels above (about 112; counted in GDD 8.4).

---

### 4.17 Supporting faces

Each has an anchor portrait and one kit; no arc of their own, but beats inside others' arcs.

**Lourdes Bain (`lourdes`)**, 52, woman, not romanceable, `dz` proud. The honest Halyard Marine dealer at the marina in Coconut Grove. **Look:** a silver pixie cut, light skin with sun spots, reading glasses, a plain blue work shirt, a tape measure clipped to the pocket. **Voice:** plain, warm, numbers and handshakes; "I don't do clauses. I do parts." **Schedule:** `["marina",8,17,{dow:[1,2,3,4,5,6]}]`. **Ties:** Rory 1, Ronny 1, Rafael 2 (decades of rivalry). **What you learn:** 30: she sold her own race ski to open the counter in 2001; 50: Altamar has tried to buy her out three times; 70: she'd sell you Halyard for a dollar if you'd run it. **Race reactions:** win: "That's my decal on that hull."; podium: she files your claim herself; points or back: "Parts are on the counter when you need them."; DNF: "Bring it in. No charge for looking." **Beats:** L0 wd1 (the offer: $3,000 parts credit, spent on the story parts in 2.10, $750 a podium, $1,500 a win; `mia_halyard_signed`); L0 wd3 or any home leg (dealer day); **L4 wd2** (Altamar moves her stand behind the restrooms; you help or don't: bond ±8); the $14,000 spare; the demo ski on impound; signs Ronny after your third podium; **L7** (if you sign Northwake: "Good luck. I mean it."). **Endings:** keeps the counter; sells to you; bought out by Altamar if you never came by.

**Rafael Altamar (`rafael`)**, 61, man, not romanceable, `dz` cold. Nico's father; Altamar Marine on the old speedboat strip; owes Boyd for the floor plan. **Look:** heavy, light olive skin, slicked grey hair, a gold bracelet, an open-collar silk shirt, cream trousers, an unlit cigar. **Voice:** big, charming, contemptuous of privateers; opera on the showroom speakers; speaks about his late wife's garden with real tenderness. Refers to Nico only with tokens (`{son:nico}`, `{he:nico}`). **Schedule** (special rows first, 1.11): `["@pits",11,17,{leg:["R8"],wd:[6,7]}]` (the grandstand, front row) · `["showroom",9,19,{dow:[1,2,3,4,5,6]}]`. **What you learn:** 30: he raced offshore as #7 in 1985 and lost Key West to Hap by four seconds; 50: the floor-plan debt to Boyd; 70: he's afraid his {son:nico} is better than he ever was. **Race reactions:** you ahead of Nico: he doesn't look at you; Nico ahead: "Privateers."; your DNF: a smile he doesn't hide. **Beats:** L4 wd2 (the show floor); L4 wd3 Night (with Boyd); R6 (the proud call, voice only); R8 (the stands; cutting Nico off); R8 or R9 (`nico_dealer`: the showroom, the three of you; at Rafael's trust 40+ he embraces his {son:nico}; under, he walks out and comes to Havasu anyway). **Endings:** keeps the dealership (debt paid by the ledger's fall or by Nico); loses it to Boyd; sells it and goes to see the opera in Milan.

**Lionel Achter (`lionel`)**, 64, man, not romanceable, `dz` thrill. The billboard lawyer: comic, and better than he looks. **Look:** a wide grin, a spray tan, silver hair with a careful wave, a pinstripe suit in July, a lapel pin of a gavel. **Voice:** a salesman's patter that turns, in a courtroom, into precise cold sentences. His slogan (spoken, never shown): "Lawyer, not a liar." **Schedule:** phone (the Lionel app at 2+ bars); `["tower",8,12,{leg:["R8"]}]` (Vos's counsel). **What you learn:** 30: he passed the bar on his third try and keeps both rejection letters framed in the office bathroom; 50: the billboards pay for the cases he takes for nothing; 70: as a first-year lawyer in 1988 he represented Hap, paid by Boyd, and has never forgiven himself. **Race reactions:** win: "Now you're a client I can put on a billboard."; DNF: "Anybody sue you? No? Good." **Beats:** heat -20 for $3,000; the Pinched chapter ($3,000 to $12,000); Yanet's reference for law school; Vos's lawyer after the raid (a conflict he tells you about). **Endings:** gets you off; gets you a deal; on a new billboard with your face ("He got me off!" you never said).

**Agent Kerr (`kerr`)**, 41, man, not romanceable (law), `dz` cold. An invented federal task force. Wants an informant, and the credit. **Look:** a plain grey suit, no visible badge, pale skin, a receding hairline, tired grey eyes, a wedding ring he turns. **Voice:** bureaucratic, patient, ambitious; reads your file aloud. **Schedule:** phone; **L7 wd4** a grey sedan outside Bay 7 if the case is 20+ (`kerr_meet`: "You drive a lot of freight for a privateer."); R6 door 2 (wear the wire); R9 with `tr_side_kerr`. **What you learn:** 30: he grew up on a houseboat; 50: he has two years to make this case or he's transferred to a desk in a cold city; 70: he'll cut a deal with anyone above you, including you. **Race reactions:** every result is leverage: "Champions make good witnesses." **Endings:** gets Boyd and a promotion (the empty chair at Noche Buena is yours); gets nothing.

---

### 4.18 Cameo

**Grant Mallory (`mallory`)**, 52, man, an invented action-film star at the boat show (**L4 wd3**, one conversation in the yacht-party hub `vos_party`; one panel). **Look:** a square jaw, silver temples, tanned white skin, a navy linen suit, tinted glasses. **Voice:** "I do my own stunts." (He doesn't.) **Beat:** he wants to buy a ski like yours; a photo with him is followers +5,000; "Teach me to do the thing." (a free Afternoon at the rock pit on L4 wd4: followers +10,000, sponsor mood +3). Not a lookalike of anyone.

Cameos appear once, in one panel: they have no trust reveals, arc, race reactions or ending beyond that panel, and no lines file of their own (the panel is written by the writer of the scene it appears in).

---

### 4.19 Miami street encounters (`mia` `street.json`)

1 to 3 panels each, a choice, rolled when you travel between places (never blocking a fixed slot).

| Id | When | What happens | Choices |
|---|---|---|---|
| `mia_st_iguana` | Daytime, any | An iguana drops off a palm onto your trailer at a red light. Ronny has it on video. | Post it (followers +800) · Rescue the iguana (mood +3) |
| `mia_st_radio` | Morning at `window`, description active | *The Morning Tide* reads your hull's description; the domino table goes quiet and looks at you. | Laugh (Charm XP +5) · Leave (heat +2: they noticed you leave) |
| `mia_st_condo` | Brickell or the causeway | A pop-up sales booth for a pre-construction waterfront condo in a flood zone; the salesperson wants a photo of "a local athlete". | Pose (+$300 clean, sponsor mood -2 with Halyard) · Ask about the flood maps (comedy) |
| `mia_st_tourist` | Afternoon at `dock` | A tourist on a rental ski is caught in the inlet's standing waves. | Go in (Ronny bond +4, Reese bond +4 if present, followers +1,500) · Call it in (nothing) |
| `mia_st_manatee` | `bay7` canal, Morning | A manatee in the canal behind the strip. | Photograph it for Ari (Ari bond +3; Ari names it) · Leave it be |
| `mia_st_fan` | `dock` or `basin` | An adult fan asks you to sign a rash guard. | Sign (followers +200, mood +3) |
| `mia_st_hello` | Any, with Boyd's debt or 2+ bars | A man at a gas pump: "Boyd says hello." Nothing else. | — (mood -3) |
| `mia_st_vosbros` | With `mia_vos_signed` | Three men in VOS hoodies want a selfie with "the chrome ski" for the Tide token. | Selfie (sponsor mood +2) · Refuse (Vos texts) |
| `mia_st_storm` | L7 or R8 Afternoon | The 3 p.m. storm; you shelter under the Basin's grandstand with the night guard, who saw the 1991 races. | Listen (mood +5) |

---

### 4.20 The home round, R8 (Mon 13 – Sun 19 Sep)

**Course:** `basin`, 4 laps, purse ×1.5, the **Basin Revival** trophy. Fallback `stpete` (`stpier`) if the vote fails. No new locals: the whole Miami cast is here, and the travellers. **Quilla** forms on Monday, brushes Miami on Thursday night, and is gone by Friday; the racing runs Saturday and Sunday.

| Day | Morning | Afternoon | Evening | Night |
|---|---|---|---|---|
| 1 Mon | **Arrivals** (homecomings; the first advisory on the radio) | **Bay 7** (Rory; the trailer from Toba off the freighter) | Free (Reese's grand gesture at Stiltsville; Nour at Stiltsville, if after the riser) | Free |
| 2 Tue | Free (Ari's demonstration lap at idle) | **The vote** (Nadège) | Free (invite a rival to Chela's on Wednesday: sets `mia_inv_camille` or `mia_inv_nico`; Nour at Stiltsville, if after the riser) | Free (Lumen's launch at The Thirty-Ninth: Vale's grand gesture) |
| 3 Wed | Free (Hap's last ride at first light) | Free (Quilla's cone turns toward Miami; the shutters are sold out; **Vale's first shoot at the Basin**) | Free (Chela's table, with a rival; Nour at Stiltsville, if after the riser) | Free (Rory and the plywood at Bay 7, `rory_shutters`) |
| 4 Thu | Free | **Shutter Chela's house, or ride the press duel vs Nico** (Rafael hosts it for the cameras at the Basin) | Quilla's outer bands | **The storm night**: wherever you are, with whoever is with you (Nour shelters at the team hotel with the crew, all day and night) |
| 5 Fri | **Riders' meeting and tech** (Brito at your pit if your description matches; if the vote failed, a trailer panel to St. Pete first) | **Practice and qualifying** | **The street feast** after the storm (replaces hospitality): the roof held or didn't | **Boyd's summons** to the stilt house: "Make sure Camille loses Sunday and the debt is gone." |
| 6 Sat | **Pre-race beat** | **Moto 1, then the pits** | **Press scrum** (Nour's `nour_scrum` caption, or `nour_cold` if she is the strongest neglect candidate: her act lands here, on Saturday evening, not Saturday night) | Free: **Saturday night**: Lux's show at Floodgate (the opening slot), the *Lantern*'s radio (Marlo), Nico at the showroom, and the **betrayal by neglect** lands |
| 7 Sun | **Race morning** (the kiss for luck, Vale among the possible ones; whatever the betrayal broke) | **Moto 2, podium, press, standings** | **The resolution** (Nico and his father, with `nico_cut` as its part; Nadège; the roof) | The last night in Miami: Rory's grand gesture at Bay 7 (`rory_partner`), Nico at the showroom (`nico_dealer`), or another goodbye; the trailer leaves for Havasu at dawn (the departure: who sees you off at Bay 7) |

**The resolution, by band and rival** (written by Nadège's writer, with a line each from Chela, Nico, Rafael; when Nico's dark moment fires, `nico_cut` is its last panels and supplies its one choice set, 3.2 #13):

| Band | Ahead of Nico | Behind Nico |
|---|---|---|
| Win | The Basin's first winner in thirty-six years; Nadège alone in the grandstand, crying; Rafael leaves early | (impossible) |
| Podium | "It happened. That's the win." Rafael shakes your hand without looking at you | Nico's home podium above you; Rafael carries his {son:nico} on his shoulders, or doesn't if `nico_cut` |
| Points | The crowd stays anyway | Nico's night |
| Back | Nadège: "Next year." | The crowd chants Nico's number |
| DNF | Reese is at the med tent first if present | the same |

---

## 5. The race towns

**How to read a town.** Each town has: the **card** (dates, water, look, care notes), **places**, the **week** (fixed beats in bold), **the story** (arrival, the three story beats, the duel, the twist, the set piece, the resolution by band and rival), the **heart's five endings**, the **card for Havasu**, **street encounters**, and the **five locals**. Locals' schedules use `wd` (1 to 7) and follow the anchor rule (1.11): special rows are listed first, and every row covers at least one anchor hour. Every local has an anchor portrait in flat, up and down (and cold, made as an edit, only if their entry uses it). Romance limits in Doha and Toba are C7.

**Who writes the resolution.** The keeper's writer writes the town's Sunday-evening resolution for all five bands × Camille ahead or behind × Nico ahead or behind, as `var` groups ending in a catch-all; the hero, heart and wire each contribute one line per band, which the keeper's writer places.

---

### 5.1 Doha (`doh`), round 1: "Held at Customs"

| | |
|---|---|
| **Dates** | Mon 23 – Sun 29 Nov 2026 (C17: a week after the real, cancelled round's dates) |
| **Course** | `harbour`, 4 laps: a walled port basin with quay walls and breakwaters; chop .55 (under Nico's fear threshold: Doha is not one of his fear rounds); heat haze; a night variant for the set piece |
| **Trophy** | The **Pearl Cup** |
| **World line** | Present-day Doha, Qatar: the Corniche's curve, wooden dhows moored against the glass towers of West Bay, the pastel blocks of the old port, lantern-lit market lanes, soft gold winter evenings, heat haze at noon. |
| **Accent** | Pearl grey `#c9c2b6` |
| **Allow** | Doha, Qatar, the Corniche, West Bay, the Gulf, the old port (as a place, not a business) |
| **Deny** | Every real hotel, club, sponsor, federation and the real event's name; the surnames Al Thani, Al Nahyan, Al Maktoum, Al Qasimi, Al Sabah; any ruler or government |
| **Lodging** | All three tiers are hotels; the **team hotel** is the invented **Saffron Quay Hotel**, where Joy works and Teo has a suite |
| **Romance limit** | **Restraint week** (C7): talk, a dinner, a hand held in a car. No kisses, no overnights, with anyone. The pontoon "kiss for luck" is replaced by a hand on the shoulder. |

**Care notes (a writer must follow all of these).** No real rulers, royal families or politics; the 2017–2021 blockade is not mentioned; no real government is a villain; **do not tie anything to the cancelled 2026 round**. Alcohol only in the licensed hotel bar; **the podium spray is a non-alcoholic sparkling drink**; nobody drinks on the dhow. Sex outside marriage and same-sex relationships are criminalised: romance here is talk, a dinner, a hand held in a car, for everyone, and nobody says why it stops there except "Not here." **No drugs or smuggling in any Doha plot.** The book is Boyd's, settled in Miami; **no Qatari character takes part in or comments approvingly on betting**, and the duel's stake is not money. Never photograph local women or families without asking (a beat in the street file teaches it); no government or military sites. Right hand to give and receive; shake the coffee cup gently when you've had enough. Migrant workers have agency and dignity: Joy and Anil are professionals with plans, never victims or comic relief. Heat is real: no midday racing (the motos are late afternoon). Arabic words: as-salamu alaykum, shukran, yalla, inshallah, used naturally and checked by a speaker.

**Places**

| Id | Name, kind, roles | Hours | By day | By night | What you can do |
|---|---|---|---|---|---|
| `quay` | The **quay paddock** on the old port (venue) · `pits` | 06:00–20:00 | Ski trailers and white canopies on stone quay in front of pastel port blocks, the walled basin flat and bright, cranes far off | Work lights on the canopies, the basin black, the old port's lamps reflected in still water | Practice laps (Ride XP +10); scrutineering; the drag strip along the quay |
| `dhows` | The **dhow harbour** on the Corniche · `water`, `beach`, `party` | Always | Wooden dhows with high sterns rafted together, coiled rope, the West Bay towers across the water in haze | Dhows strung with warm lights, the towers lit beyond, a dinner table on a deck with no one at it yet | Walk with Hamad; the dhow dinner (the set piece) |
| `souq` | The **market lanes** · `eat` | 16:00–24:00 | Mud-plaster walls, wooden shutters, spice sacks, a hooded falcon on a perch | Lanterns in the lanes, shop doors open, smoke from a grill | Dinner ($40, energy +15); a date plan (`doh_souq`) |
| `yard` | **Faisal's club boatyard** · `work`, `water` | 05:00–18:00 | A gravel yard with dhow hulls on cradles, a slipway, a shade awning with a coffee pot and floor cushions | One floodlight on a half-built hull, the slipway glinting | Borrow a club ski (turning -0.01 in practice); work on the ski with Faisal's help (Wrench XP +15); gahwa with Faisal (Faisal bond +3) |
| `hotel` | The **Saffron Quay Hotel** lobby (team hotel) · `stay` (team-hotel tier) | Always | A marble lobby with a fountain, tall palms in pots, a concierge desk with nothing readable on it | The lobby at midnight: low light, the lifts, a luggage cart | Sleep (team tier); Joy |
| `hotelbar` | The hotel's licensed bar · `bar` | 18:00–01:00 | (night only) | A low-lit lounge with a long bar, leather chairs, a pianist's empty stool, the Corniche through glass | The only place drinks are served (Hungover rules apply); Saturday night |

**The week**

| Day | Morning | Afternoon | Evening | Night |
|---|---|---|---|---|
| 1 Mon | **Arrival: your container is held on the quay** | **Ride the course** (on a borrowed club ski if the container is still held) | Free (Sacha at the pre-check on the `quay`) | Free (Joy; the hotel bar) |
| 2 Tue | **Dawn ride** (the basin before the heat) | Free (Hamad walks you through the dhows; Anil's shop) | Free (the souq) | Free (a Miami call) |
| 3 Wed | Free | **The story turns: the container** | Free (a date) | Free |
| 4 Thu | Free | **The duel: quay drag vs Hamad** | Free | **The twist: Joy's visitor log**; Sacha is assigned to your tech |
| 5 Fri | **Riders' meeting and tech** (Camille's first scene; Sacha's recusal) | **Practice and qualifying** | **Sponsor hospitality** (Nour's riders' presentation, `nour_hosp`, fixed) | **The set piece: the dhow dinner** |
| 6 Sat | **Pre-race beat** (Hamad's support-class race at 08:00) | **Moto 1, the pits** (Rory's heat illness) | **Press scrum** ("swimming pools"; Nico; Nour a face chip only in `camille_pools`) | Free: the hotel bar only |
| 7 Sun | **Race morning** | **Moto 2, the Pearl Cup, press, standings** | **The resolution** | Last night; fly out |

**The story**

| Beat | Owner | When | What happens | Choices and effects |
|---|---|---|---|---|
| **Arrival** `doh_held` | Faisal (keeper) | wd1 Morning, `quay` | Your container is held on the quay: one stamp missing from the temporary-import papers. The freight inside is clean. Teo appears at once, warm and sorry, and knows your container number by heart. Faisal, passing, offers coffee and his yard. | Accept Teo's help now (cleared by noon; `doh_teo_help`; you owe Boyd a favour) · Take Faisal's offer (borrow a club ski for the course ride; Faisal bond +5) · Wait (Rory paces) |
| **Story 1** `doh_rebound` | Hamad (hero) | wd1 Afternoon, `quay` | Hamad, riding the support-class practice, shows you how the chop rebounds off the wall at the second turn. Nico, passing: "Look, the local tour guide." Hamad says nothing. | Thank Hamad (bond +6) · Answer Nico for him (Hamad bond +4, Nico grudge +3) · Laugh (Hamad bond -4) |
| **Story 2** `doh_stamp` | Faisal | **wd3 Afternoon (fixed)**, `yard` then the port office | If the container is still held: the story turns. **Two obligations:** Faisal will walk you through the port office himself (it costs this afternoon and tomorrow morning: no Thursday free slot), or Anil can have your missing parts by Thursday tech so you race the borrowed ski's hull with your own pump. Teo's offer still stands. | Faisal's way (`doh_faisal_way`; Faisal bond +10, Hamad bond +4; the container is yours by Thursday noon) · Anil's way (`doh_anil_way`; Anil bond +8; turning -0.01 all weekend unless Wrench 3) · Teo's way (`doh_teo_help`) |
| **Story 3** `doh_karak` | Anil (helper) | wd2 or wd3 Evening, `souq` | Anil buys you karak tea and tells you what the paddock costs: who ships with whom, and that everyone ships with Teo. | Ask about Teo (trust +4; Anil: "Teo pays on time. That is what everyone says about him. Only that.") |
| **Duel** `doh_drag` | Hamad | **wd4 Afternoon (fixed)**, `quay` drag | A drag along the quay against Hamad, in drag mode. The stake: the loser buys karak tea for the whole yard for a week. Faisal watches from a plastic chair. | Win: Hamad respect, bond +6, `doh_drag_won`. Lose: bond +8 (you paid for the tea), Faisal laughs for the first time |
| **Twist** `doh_log` | Joy (wire) | **wd4 Night (fixed)**, `hotel` | Joy, closing the front desk, shows you a page of the visitor log without comment: Nico went up to Teo's suite at midnight. Then: Sacha's name on the scrutineering sheet next to your number. | Ask Joy to keep watching (Joy trust -3: "I am the manager, not a camera.") · Thank her and say nothing (Joy trust +6, `doh_joy_log`) · Tell Quinn (Quinn bond +4; Joy trust -10 if Quinn films the lobby) |
| **Set piece** `doh_dhow` | Written in the `doh` pack by Faisal's writer as a beat with **`k:"teo"`** (1.4); Teo's writer supplies Teo's lines | **wd5 Night (fixed)**, `dhows` | Teo hosts the paddock on a restored dhow Faisal captains: lamb, rice, dates, sweet tea; no alcohol. On the stern, Teo makes Boyd's first offer: **a bet on yourself** with dirty money. Faisal watches Teo with a captain's face and takes no part. | Take the bet (`doh_bet`: up to $10,000 dirty staked from Boyd's credit; Teo prices the odds from your practice and qualifying pace, from about 1:1 to 3:1 on top 3 and 2:1 to 8:1 on a win; **no payout over $40,000**) · Decline (Faisal, later: "Good.": bond +4) · Ask Faisal about Teo (Faisal: "He pays for the boat. I steer it.") |
| **Resolution** `doh_res` | Faisal writes; Hamad, Sacha, Joy each a line | **wd7 Evening**, `yard` | **The grandfather's story** ends in respect if you finished ahead of Nico, who mocked Hamad: Faisal tells you about his own grandfather, a pearl diver, and gives you a diver's nose clip of turtle shell. Behind Nico: Faisal pours coffee and tells the story anyway, more quietly; the nose clip stays in his pocket. | See the band table |

**Resolution by band** (each cell has a Camille-ahead and Camille-behind line, written by Faisal's writer):

| Band | You ahead of Nico | Nico ahead of you |
|---|---|---|
| Win | The yard cheers; Hamad lifts your hand; Faisal gives the nose clip (`doh_clip`); Camille (if behind): "Swimming pool. Hm." | — |
| Podium | Hamad: "You beat the one who laughed at me."; the nose clip | Faisal: "The sea will give you another day."; Nico's champagne is fruit juice and he complains |
| Points | Quiet respect; tea | Hamad keeps your karak bill as a joke |
| Back | "Four generations on this water, and it still humbles us all." | Hamad helps Rory load the trailer without being asked |
| DNF | Faisal sends dates to the hotel | Hamad sends a voice note: "Next time, my water." |

**The heart: Sacha's five endings** (C7: talk, a dinner, a hand held in a car)

| Ending | When | What it is |
|---|---|---|
| **A clean fling** | You were honest; the recusal held | The last evening: Sacha drives you along the Corniche and holds your hand at a red light, once. A postcard at Olbia: a sketch of a hull. (`doh_sacha_memory`) |
| **Heartbreak** | Sacha finds a part from Boyd's man at tech, or you lied about something Sacha asked plainly | Sacha recuses from you for the rest of the season. Not a word. |
| **Follows you** | Bond 50+, spark 60+, you asked | Sacha requests the European rounds: from Olbia, Sacha is in the paddock (`trav`), on every rider's tech but yours |
| **See you at Havasu** | One of you promised | Sacha will be on the finals' tech line (`hv_sacha`) |
| **It was a con** | You told Sacha your ECU map at dinner and never asked why Sacha photographed your setup sheet | Sacha has been selling tech notes to Teo's book (`doh_sacha_con`). You find out in Pattaya when Teo quotes your setup back to you. |

**The card for Havasu:** **Ally Hamad** (`doh_card_hamad`): Hamad lends a fresh pump at Havasu (wear reset before the final). Earned if you finished ahead of Nico **or** won the drag, and Hamad's bond is 40+. **Or ally Anil** (`doh_card_anil`): Anil sources one part anywhere, once, later. Earned with `doh_anil_way` or Anil's bond 40+. If both are earned, you choose on Sunday night.

**Street encounters** (`doh` `street.json`)

| Id | What happens | Choices |
|---|---|---|
| `doh_st_falcon` | In the souq, a hooded falcon on a perch; the falconer offers you the glove. | Hold it (mood +5); ask first before Quinn films (Quinn trust +3) |
| `doh_st_photo` | Quinn swings the camera toward a family at the Corniche; you stop her, or don't. | Stop her (Quinn trust +4; "You're right. Ask first.") · Don't (a man asks her politely to stop; Quinn embarrassed) |
| `doh_st_gahwa` | At the yard, the coffee keeps coming. | Shake the cup gently (Faisal bond +3) · Keep drinking (energy +10, and a lot of coffee) |
| `doh_st_prayer` | The call to prayer at dusk over the harbour; the paddock goes quiet. | Stand quietly (mood +3) |
| `doh_st_heat` | Noon on the quay. Rory makes you drink a litre of water in front of him. | Drink it (energy +5) |
| `doh_st_karak` | A karak stall at midnight; the driver is from Kerala and knows Anil. | Talk (Anil bond +2) |

**The locals**

#### Hamad (`hamad`), the hero

| | |
|---|---|
| **Age, gender** | 24, man. Not romanceable (and under 25). `dz` proud. |
| **Role** | Support-class rider from an old pearling family; Faisal's grandson. Four generations on this water. |
| **Schedule** | `["quay",7,10,{wd:[6]}]` (his race) · `["dhows",13,17,{wd:[2]}]` (the dhow walk) · `["yard",6,11,{}]` · `["quay",13,18,{}]` · `["dhows",18,21,{}]` |
| **Look** | Slim and quick, light-brown skin, a neat short beard, dark watchful eyes; off the water a white thobe and a white ghutra; on the water a maroon-and-white race suit with blank panels. |
| **Voice** | Polite, formal English learned from racing videos; competitive; deadpan; quotes his grandfather; doesn't drink. "My grandfather says the sea keeps its own score." |
| **What you learn** | 30: his great-great-grandfather dove for pearls with a stone and a nose clip; 50: his father, an engineer, thinks racing is a waste, and only his grandfather comes to watch; 70: a Gulf team abroad has offered him a ride, and he hasn't told his grandfather because it means leaving him alone at the yard. |
| **Ties** | Faisal 3 · Anil 1 · Nico (contempt) 1 |
| **Race reactions** | Ahead of Nico: quiet satisfaction. Behind Nico: "Next year." Your hard crash: comes to the med tent with his grandfather's prayer beads and doesn't explain. |
| **Beats** | `doh_rebound` (Story 1) · `doh_dhowwalk` (wd2 Afternoon: the dhows, his family's story; bond +6) · `doh_drag` (the duel) · `doh_support` (wd6 Morning: his race; hold his stern on the start line if asked: bond +10) · `doh_res` lines |
| **Endings** | Takes the ride abroad with his grandfather's blessing (if you told him to ask) · stays at the yard · at Havasu with a pump (the card) |

#### Faisal (`faisal`), the keeper

| | |
|---|---|
| **Age, gender** | 64, man. Not romanceable. `dz` proud. |
| **Role** | Retired dhow captain who runs the club boatyard; Hamad's grandfather; captains the restored dhow for the Friday dinner. The town's memory. |
| **Schedule** | `["quay",13,18,{wd:[4,6,7]}]` · `["dhows",18,23,{wd:[1,2,3,4,5]}]` · `["yard",19,23,{wd:[6,7]}]` · `["yard",5,19,{}]` |
| **Look** | A grey beard, deeply tanned and creased skin, eyes narrowed by forty years of glare; a white thobe, a white ghutra, prayer beads always moving in one hand. |
| **Voice** | Slow, courteous, in stories; asks about your family before anything else; offers gahwa and dates; uses as-salamu alaykum, inshallah. Never says anything about Teo directly. |
| **What you learn** | 30: his grandfather's diving: the stone, the rope, the nose clip, the songs; 50: the dhow he captained carried timber and spices to East Africa and India in the eighties, and he misses open water every day; 70: he knows Hamad wants to leave, and wants him to go, and has never said so. |
| **Ties** | Hamad 3 · Anil 1 · Teo 1 (wary) |
| **Race reactions** | Win: "Mabrook." Podium: coffee. Back: "The sea humbles everyone." DNF: dates sent to the hotel. |
| **Beats** | `doh_held` (arrival) · `doh_stamp` (Story 2) · `doh_dhow` (set piece, with Teo) · `doh_res` (resolution) · `doh_tellhamad` (wd7 Night, trust 50+: tell Faisal that Hamad has an offer; Faisal: "I know. Tell him to ask me.") |
| **Endings** | The nose clip on your keepsake shelf · a voice note at Havasu: "The sea keeps its own score." |

#### Sacha Marchand (`sacha`) ♥, the heart

| | |
|---|---|
| **Age** | 29 |
| **Castings** | Two. **Man** (designed) and **woman**. Tokens. |
| **Romance** | ♥ `style` secure · `dz` proud · `tones` love honest, cool; hate wild · `sp0` 0 · **the recusal**: Sacha hands your tech to a colleague before anything can move (`doh_sacha_recused`); until then no ♥ choice is offered. Restraint week. |
| **Role** | A French scrutineer travelling with the tour's technical officials. Exact, incorruptible, and paid badly. |
| **Schedule** | `["techbay",8,12,{wd:[5]}]` · `["souq",18,21,{wd:[2,3]}]` · `["hotelbar",21,23,{wd:[1,4,6]}]` (one mint lemonade) · `["quay",7,19,{wd:[1,2,3,4,5]}]` |
| **Look** | Man: fair skin, dark curls, wire glasses, a day's stubble. Woman: fair skin, a dark bob, wire glasses. Both: a scrutineer's polo with blank panels, a clipboard, a sound meter clipped to the belt, a lanyard with a blank card; off duty a white linen shirt and chinos; ink on one finger. |
| **Voice** | Exact, rule-bound, dry; flirts in technical vocabulary ("Your tolerances are… acceptable."); French words ("Voilà." "Exactement."); never raises the voice. |
| **What you learn** | 30: Sacha was a sea team's engineer until filing a protest against that same team; 50: Teo's people offered Sacha "consulting" money (the con depends on what Sacha did); 70: a sketchbook of a hull Sacha wants to build one day. |
| **Ties** | Camille 1 (Sacha scrutineers Northwake) · Teo 1 |
| **Race reactions** | Professional neutrality, then a text at night: "Clean ride." |
| **Beats** | `sacha_precheck` (wd1 Evening, `quay`: Sacha checks your hull number twice; honest or cool tones work) · `sacha_d_souq` (date plan `doh_souq`, wd2 or wd3 Evening, $60: dinner in the market lanes) · `sacha_recuse` (**wd5 Morning, at tech**: a **part** of Friday's riders' meeting and tech, which Camille's `camille_meet` hosts; no choice of its own. Joy's log showed you on wd4 Night that Sacha has been assigned your tech; at spark 20+ Sacha asks a colleague to take it in front of you; `doh_sacha_recused`) · `sacha_map` (wd3 dinner: Sacha asks about your ECU map, twice; "Why do you want to know?" closes the con) · `sacha_drive` (**wd7 Night**: the Corniche at night in Sacha's car; a hand held at a red light; the ending is chosen here) |
| **Endings** | The five above. Epilogue card: a hull drawing, or a recusal form, or a tech sticker from Havasu. |

#### Joy Lacsamana (`joy`), the wire

| | |
|---|---|
| **Age, gender** | 33, woman. Not romanceable. `dz` fear. |
| **Role** | Duty manager at the Saffron Quay Hotel. Sees who visits Teo's suite. |
| **Schedule** | `["hotelbar",22,25,{wd:[6]}]` (closing the bar on Saturday; on Thursday night she is at the front desk for the twist) · `["hotel",7,23,{}]` |
| **Look** | Neat black bun, light-brown skin, small pearl studs, a navy blazer and a name badge with nothing readable on it, low heels, a tablet held to her chest. |
| **Voice** | Crisp, warm, professional; Tagalog with her staff; very dry about guests ("Mr Teo's suite has many visitors. He is very popular. Like a dentist."). |
| **What you learn** | 30: her daughter lives with Joy's mother in Batangas and is top of her class; 50: a hotel in Singapore has offered her a general manager's job; 70: she keeps a private ledger of everything guests have asked her to forget, and Teo asked her to forget Nico. |
| **Ties** | Teo 2 · Anil 1 (they share a church) · Quinn 1 |
| **Race reactions** | A note on your pillow: the result, and "Room service is on the house." on a podium. |
| **Beats** | `joy_checkin` (wd1 Evening: the rules of the hotel bar) · `doh_log` (the twist) · `joy_singapore` (wd6 Night, trust 50: she's deciding about Singapore; "Take it." trust +5) |
| **Endings** | Takes the Singapore job; a Christmas card to Bay 7 · stays, promoted |

#### Anil Menon (`anil`), the helper

| | |
|---|---|
| **Age, gender** | 46, man. Not romanceable. `dz` thrill. |
| **Role** | Kerala-born parts dealer who can find anything by Thursday tech. Twenty-two years in Doha. |
| **Schedule** | `["souq",18,23,{wd:[2,3]}]` · `["yard",8,13,{}]` · `["quay",13,19,{}]` |
| **Look** | Brown skin, a neat moustache, greying temples, reading glasses, a pressed short-sleeved checked shirt, two phones, a pen in the pocket. |
| **Voice** | Fast, cheerful, a deal-maker who loves the deal more than the money; cricket metaphors ("Straight bat, my friend."); Malayalam with his brother on the phone. |
| **What you learn** | 30: his shop is a shipping container in an industrial yard, and it's the best-stocked shop in the Gulf; 50: his son studies marine engineering in Kochi, and Anil wants a proper storefront before the boy graduates; 70: he knows every port's warehouse foreman by name, which is why he can find anything in 72 hours. |
| **Ties** | Faisal 1 · Joy 1 · Teo 1 (Anil ships with Teo; everyone does) |
| **Race reactions** | Podium: a photo of your ski sent to his son. DNF: "Which part? Tell me which part." |
| **Beats** | `doh_karak` (Story 3) · `doh_stamp` (Anil's way) · `anil_tech` (wd5 Morning: a part fails tech, and Anil has it in his bag; a **part** of the meeting-and-tech beat that `camille_meet` hosts, no choice of its own) |
| **Endings** | A storefront with your photo in the window · the card: one part, anywhere |

---

### 5.2 Pattaya (`pat`), round 2: "Spirit House"

| | |
|---|---|
| **Dates** | Mon 11 – Sun 17 Jan 2027 |
| **Course** | `jomtien`, 3 laps: the swell cut, wind chop .55, the sun setting behind the course; a surf variant |
| **Trophy** | The **Jomtien Sea Cup** (no royal reference of any kind) |
| **World line** | Present-day Jomtien Beach, Pattaya, Thailand: a long straight west-facing beach on the upper Gulf of Thailand, condo towers and tangled overhead cables, open-backed pickup taxis, spirit houses with red soda and incense, team gazebos and flags on the sand, gold light at six. |
| **Accent** | Marigold `#f2a33a` |
| **Allow** | Pattaya, Jomtien, Thailand, the Gulf of Thailand, Koh Larn (the island offshore) |
| **Deny** | Every real event, club, venue and team; any royal name, title, image or reference; real political families and gangs |
| **Lodging** | The three tiers; the beach club has a suite upstairs (Ying's) |
| **Romance limit** | Normal (the four-panel cut). The night economy is background only, never comic, never a setting. |

**Care notes.** **The monarchy is the one hard legal line:** no royal characters, invented or real; no royal jokes; no royal portraits in any comic, criminal or romantic scene; the trophy is invented and has no royal reference. Stand for the anthem at 08:00 and 18:00 in public places (a street beat). Never step on money. Buddha images are not decoration. **Women must not touch monks**: Mee arranges the blessing and hands offerings through the proper way; no woman in the scene touches the monk. Feet low; heads untouched. **Write real Thai or none**: sawasdee khrap/kha, khop khun khrap/kha, mai pen rai, jai yen yen; *khrap* for men, *kha* for women; every Thai line checked by a native speaker. Not every Thai woman is a bar worker: write captains, owners, mechanics and riders. Kathoey are people, never punchlines. Vaping is illegal (nobody vapes). **No drugs or smuggling in any Pattaya plot.** The throw offer is Boyd's book, made by Teo, an outsider, in a borrowed suite.

**Places**

| Id | Name, kind, roles | Hours | By day | By night | What you can do |
|---|---|---|---|---|---|
| `paddock` | The **Jomtien beach paddock** (venue) · `pits`, `beach` | 06:00–20:00 | Team gazebos and national flags on wide sand, grandstand scaffolding, the course's buoys offshore, condo towers behind | Canopy lights along the sand, the sea black, a lone ski under a cover | Practice laps (Ride XP +10); Mee's workshop gazebo (Wrench XP +15) |
| `club` | **Sabai Deck**, Ying's beach club · `bar`, `party` | 11:00–02:00 | Teak decking on the sand, white daybeds, a low stage, a bar under a palm-thatch roof | The stage lit amber and violet, lanterns along the sand, the bar glowing, the suite's window above | Drinks; your first show (tap game, $800 first time); Ying's suite |
| `rentals` | **The rental line** on the beach · `work`, `water` | 08:00–19:00 | A row of battered rental skis on the sand under umbrellas, a hand-painted price board with nothing readable, a hammock between two posts | The skis chained, a single bulb on a pole, the hammock | Vouch for Tan; a holder's practice with Tan |
| `spirit` | A **roadside spirit house** on the beach road · (none) | Always | A small ornate shrine on a pillar, red soda bottles with straws, marigold garlands, incense smoke, a power pole and cables behind | Candlelight on the shrine, the road's headlights passing | Leave an offering (mood +5; Mee bond +3) |
| `pier` | **Nok's dive boat** at the pier · `water` | 06:00–19:00 | A blue-and-white wooden dive boat with tanks racked along the rail, the pier's concrete, Koh Larn on the horizon | The boat's deck light, the pier's lamps, fishing boats' green lights offshore | A dive trip ($60, Evening; the date plan `pat_dive`); help load tanks (Fit XP +10) |
| `market` | A **night market** · `eat` | 17:00–24:00 | (night only) | Rows of stalls under bare bulbs, grills smoking, plastic stools, a canopy of tarps | Dinner ($15, energy +15); the date plan `pat_market` |

**The week**

| Day | Morning | Afternoon | Evening | Night |
|---|---|---|---|---|
| 1 Mon | **Arrival: the damage claim** | **Ride the course** | Free (Nok at the pier; Ying books your show; Nour's stand-up on the beach) | Free |
| 2 Tue | **Dawn ride** | Free (Mee's workshop) | Free (the night market with Ton; Nour's stand-up on the beach) | Free (Camille and the pump, 02:00, if you rebuild it) |
| 3 Wed | Free | **The story turns: the blessing, or the sound check** | Free (a date) | Free (Nico on the beach) |
| 4 Thu | The blessing at dawn, or Ying's sound check (as chosen) | **The duel: match race vs Ton** | Free | **The twist: Ying's suite, Teo's first throw offer** |
| 5 Fri | **Riders' meeting and tech** | **Practice and qualifying** | **Sponsor hospitality** | **The set piece: your first show at Sabai Deck**, while Quinn films Nico taking Teo's envelope |
| 6 Sat | **Pre-race beat**: Ton's support-class final | **Moto 1, the pits** | **Press scrum** | Free: Saturday night |
| 7 Sun | **Race morning** (Mee checks the garland) | **Moto 2, the Jomtien Sea Cup, press, standings** | **The resolution** | Last night; fly out |

**The story**

| Beat | Owner | When | What happens | Choices and effects |
|---|---|---|---|---|
| **Arrival** `pat_claim` | Tan (helper) | wd1 Morning, `rentals` | Rory rented a beach ski for fun last night. This morning the rental man wants 40,000 baht for scratches on the hull. Rory is mortified. A young man at the end of the line, Tan, says very quietly that the scratches are old. | Pay (−$1,200; Rory bond +3) · Back Tan up in front of his boss (`pat_tan_vouch`; Tan loses his hammock; you owe him a job) · Bring Mee to look at the scratches (Mee bond +4; the claim drops to 2,000 baht) |
| **Story 1** `pat_market` | Ton (hero) | wd2 Evening, `market` | Ton takes you to the night market and tells you about his father's crash in the 1998 cup final. | Bond +6; ask to see his father's ski (Mee's workshop, wd2 Afternoon) |
| **Story 2** `pat_blessing` | Mee (keeper) | **wd3 Afternoon (fixed)**, `paddock` | Mee has asked a monk to bless your ski at dawn tomorrow, and ties a garland of marigolds and coloured cloth to the bow for Mae Ya Nang, the boat's guardian spirit. **Two obligations:** Ying's only sound check for your Friday show is also at dawn tomorrow. Nico, passing: "Flowers. Very aerodynamic." | The blessing (`pat_blessed`; Mee bond +10, trust +8; your show's tap window -10 ms, unrehearsed) · The sound check (Ying bond +6; tap window +10 ms; Mee bond -4, the garland stays on anyway) · Ask Mee to move the blessing (she can't: "The monk has other boats.") |
| **Story 3** `pat_pump` | Mee | wd2 or wd3 Night, `paddock` (Mee's gazebo) | A **part** of Camille's `camille_pump` (3.1 #3), which hosts it: Mee lends the torch first, then goes to bed. No choice of its own | Mee bond +2 |
| **Duel** `pat_ton` | Ton | **wd4 Afternoon (fixed)**, `paddock` | One-lap match race against Ton on his father's rebuilt ski; Mee holds his stern, Rory holds yours. Stake: whoever loses buys the paddock's dinner at the market. | Win: Ton respect, bond +4. Lose: bond +8 |
| **Twist** `pat_suite` | Written in the `pat` pack by Ying's writer as a beat with **`k:"teo"`** (1.4); Teo's writer supplies Teo's lines | **wd4 Night (fixed)**, `club` (the suite upstairs) | Ying has lent Teo her suite. Teo makes **Boyd's first throw offer**: a moto-2 band, $10,000 to $20,000 dirty. Ying stays in the doorway and doesn't look at you; she offers nothing and takes nothing. | **Take it** (`pat_throw_r2`; the band shows on the HUD) · **Refuse** (`pat_throw_r2_no`; Bay 7 is broken into that week: a photo from Rory of the open toolbox, nothing gone but the prayer card) · **Take it and double-cross** (`pat_throw_r2_dx`; win when paid to lose: followers ×2 for that win; Boyd answers off the water: the debt +$10,000 and a sabotage chance at the next US race morning) |
| **Set piece** `pat_show` | Ying hosts; Nico's `nico_envelope` and Quinn's `quinn_envelope` are its **parts** (1.11) | **wd5 Night (fixed)**, `club` | **Your first show**: the tap-on-the-beat game on Sabai Deck's stage. From the stage you see, behind the club, Teo hand Nico an envelope, and Quinn's camera light; after the show, Quinn's one line. | Always: pay $800 (more by music rep); followers +3,000; `nico_envelope_seen`. The one choice set is Nico's (3.2 #4), with Quinn's choice in it (3.4 #3) |
| **Resolution** `pat_res` | Mee writes; Ton, Nok, Ying each a line | **wd7 Evening**, `paddock` | **Did the garland work?** The game never says. Mee's trust does: she unties it from the bow and either hangs it on your mirror (trust 50+) or gives it to Ton. | See the band table |

**Resolution by band**

| Band | You ahead of Nico | Nico ahead of you |
|---|---|---|
| Win | Mee hangs the garland on your mirror: "Mae Ya Nang likes you. Or the impeller does. Both." | — |
| Podium | Ton (if he won the support cup) brings his father's old trophy photo to show you | Nico wears the garland as a joke; Mee takes it back without a word (Mee's trust +5 for you if you laughed at him) |
| Points | Mee: "Spirit needs time." | Mee: "Even spirits have bad days." |
| Back | Rory and Mee trade impellers as a promise for next year | The garland goes to Ton |
| DNF | Mee takes the garland down and burns a stick of incense at the spirit house for you | the same |

**The heart: Nok's five endings**

| Ending | When | What it is |
|---|---|---|
| **A clean fling** | Honest, and Nok wanted the week | The last morning on Nok's boat; Nok gives you a dive slate with the tide times. (`pat_nok_memory`) |
| **Heartbreak** | A lie came out, or Nok chose the boat | Nok's boat leaves the pier early on Sunday. A 2 a.m. text in Thai you have to have translated. |
| **Follows you** | Bond 50+, spark 60+, you asked | Nok comes to dive the wall off Grand Cayman and stays in the paddock (`trav`) |
| **See you at Havasu** | One of you promised | `hv_nok`: Nok has never seen a desert |
| **It was a con** | You never asked why Nok kept photographing you "for the boat's page" | Nok sold a photo of you to a gossip page (`pat_nok_con`): a love leak source next round |

**The card for Havasu:** **Ally Tan** (`pat_card_tan`): Tan as your holder at Havasu (launch +0.01). Earned with `pat_tan_vouch` and Tan's bond 40+. **Or evidence**: Quinn's envelope footage (`pat_card_envelope`), if Quinn's trust in you is 60+ by Toba.

**Street encounters**

| Id | What happens | Choices |
|---|---|---|
| `pat_st_anthem` | 18:00 at the market: the anthem plays and everyone stands still. Rory is mid-bite. | Stand still (mood +3) |
| `pat_st_baht` | A banknote blows under your foot on the beach road. | Pick it up without stepping on it (Mee, watching, approves) |
| `pat_st_songthaew` | A pickup taxi ride to the pier, knees to knees with a family. | Laugh (mood +5) |
| `pat_st_soda` | Red soda with a straw at the spirit house. Rory asks if he can drink one. | "No." (Mee bond +2) |
| `pat_st_sunset` | Gold light behind the course at six; every rider stops to look. | Post it (followers +1,000) |

**The locals**

#### Ton Saelim (`ton`), the hero

| | |
|---|---|
| **Age, gender** | 26, man. Not romanceable (a hero, not a heart). `dz` proud. |
| **Role** | The home hope in the support class, on his father's rebuilt ski. His father crashed in the 1998 cup final and never won the big cup. |
| **Schedule** | `["paddock",7,11,{wd:[6]}]` (his final) · `["market",18,22,{wd:[2,3]}]` · `["paddock",7,18,{}]` |
| **Look** | Slim, light-brown skin, short spiky hair, a quick grin; a blank team polo and cap; a blue-and-white race suit with blank panels. |
| **Voice** | Cheerful and competitive; English with racing words; Thai with Mee; jokes at himself; a wai to elders. |
| **What you learn** | 30: his father's 1998 crash; 50: the ski he rides is his father's, rebuilt by Mee three times; 70: he's afraid to win, because then his father's story ends and his own begins. |
| **Ties** | Mee 3 · Tan 1 · Nok 1 |
| **Race reactions** | Win: brings his father's photo. Behind Nico: "Flowers are very aerodynamic, he says. Hm." |
| **Beats** | `pat_market` · `pat_ton` (duel) · `ton_final` (wd6 Morning: his support-class final; hold his stern if asked: bond +10; his result is rolled from his rating and your help, +10% if you held) · resolution lines |
| **Endings** | Wins the support cup (a photo of father and son on your keepsake shelf) · rides next year · comes to Havasu as a privateer |

#### Mee Thongdee (`mee`), the keeper

| | |
|---|---|
| **Age, gender** | 48, woman. Not romanceable. `dz` fear. |
| **Role** | Isan mechanic for a local team; ties a garland to your bow and brings a monk to bless the ski. |
| **Schedule** | `["spirit",5,9,{wd:[4]}]` (the blessing, at dawn) · `["paddock",6,18,{}]` · `["market",18,21,{}]` |
| **Look** | Compact, dark-tan skin, short greying hair, laugh lines, a grey work shirt with the sleeves rolled, white string bracelets on both wrists, grease on her forearms. |
| **Voice** | Blunt, funny, superstitious and practical in one breath ("Mae Ya Nang, and a new impeller. Both."); calls Rory "the big one"; English that's short and exact. |
| **What you learn** | 30: she learned engines on her father's longtail boats on the Mekong; 50: two daughters at university in Bangkok, paid for by other people's skis; 70: she believes in the boat's spirit, and in good impellers, and sees no difference. |
| **Ties** | Ton 3 · Tan 2 · Rory 2 |
| **Race reactions** | Win: the garland on your mirror. DNF: incense at the spirit house. |
| **Beats** | `pat_blessing` (Story 2) · `pat_pump` · `mee_dawn` (wd4 Morning, the blessing itself, if chosen: the monk, the water, the chant; you kneel; nobody touches the monk) · `pat_res` (resolution) |
| **Endings** | A garland on your mirror all season (a keepsake) · Mee's text before Havasu: a photo of a new impeller |

#### Nok Chaiyaporn (`nok`) ♥, the heart

| | |
|---|---|
| **Age** | 31 |
| **Castings** | Two. **Woman** (designed) and **man**. Tokens. |
| **Romance** | ♥ `style` avoidant · `dz` thrill · `tones` love wild, funny; hate sweet · `sp0` 5 · overnight `when`: never before an early dive (wd2, wd4) |
| **Role** | Captain of a small dive boat at the pier. Doesn't wait for anyone. |
| **Schedule** | `["club",22,24,{wd:[6]}]` · `["market",19,23,{wd:[1,3,5]}]` · `["pier",6,19,{}]` |
| **Look** | Woman: sun-dark skin, hair cropped short at the ears, a silver ring in one ear. Man: sun-dark skin, short hair, a thin moustache. Both: a rash guard, board shorts, a sun-faded cap, sunglasses on a cord, callused hands, a small tattoo of a wave on the wrist. |
| **Voice** | Easy, teasing, laconic; divers' English; "Mai pen rai" as a philosophy; laughs at danger. |
| **What you learn** | 30: Nok bought the boat with a loan from an aunt; 50: an ex who was a foreign diver left without a word, which is why Nok doesn't wait; 70: the boat is named for Nok's grandmother, and Nok wants a second boat. |
| **Ties** | Ton 1 · Ying 1 |
| **Race reactions** | Win: spark +10, a dive slate that says "OK" in big letters (described, not shown). |
| **Beats** | `nok_meet` (wd1 Evening, `pier`: Nok hoses down tanks and asks if racers can swim) · `nok_d_dive` (`pat_dive`, wd2 or wd3 Evening, $60: a sunset snorkel off Koh Larn) · `nok_d_market` (`pat_market`, $15) · `nok_photo` (Nok photographs you for "the boat's page"; asking "Who sees these?" closes the con) · `nok_big` (wd5 or wd6 Night: the kiss on the boat; an overnight at spark 55+, cut to black; morning: Nok's already untying the lines) · `nok_last` (wd7 Night: the ending) |
| **Endings** | The five above |

#### Ying Kasem (`ying`), the wire

| | |
|---|---|
| **Age, gender** | 38, woman. Not romanceable. `dz` cold. |
| **Role** | Owner of Sabai Deck. Books your first show; lends Teo her suite for the throw offer because she owes his "friends" on her land lease. |
| **Schedule** | `["club",11,26,{}]` |
| **Look** | A glossy black bob, light skin, red lipstick, a cream linen blazer over a black silk top, a gold watch, reading glasses she pretends not to need. |
| **Voice** | Smooth, hospitable, never says no; Thai, English and Mandarin in one sentence; very funny about tourists. |
| **What you learn** | 30: she started selling drinks from a cooler on this beach at nineteen; 50: the club's land lease ends next year, and Teo's friends offered to help; 70: she knows exactly what Teo is, and hates owing him. |
| **Ties** | Teo 2 · Nok 1 · Quinn 1 |
| **Race reactions** | Podium: your photo on the bar. |
| **Beats** | `ying_book` (wd1 Evening: books your show) · `pat_suite` (the twist) · `pat_show` (the set piece) · `ying_lease` (wd7 Evening, trust 50: she asks if you know a lawyer in Miami; Lionel's number: trust +6) |
| **Endings** | Keeps the club (Teo's friends fall) · loses it (a new owner's sign over Sabai Deck) |

#### Tan (`tan`), the helper

| | |
|---|---|
| **Age, gender** | 23, man. Not romanceable. `dz` fear. |
| **Role** | Works the rental line; knows the scratches are old; races a twenty-year-old ski at local meets. The rental man is his uncle. |
| **Schedule** | `["paddock",13,18,{wd:[2,3,4]}]` (watching the pros) · `["rentals",7,20,{}]` |
| **Look** | Lanky, brown skin, a faded football jersey with no crest, flip-flops, a scar on one shin, hair falling in his eyes. |
| **Voice** | Shy, quick; English in fragments he's embarrassed by; brave when it counts. |
| **What you learn** | 30: he sleeps in the hammock at the rental line; 50: he rebuilt his twenty-year-old ski from three wrecks; 70: the rental man is his uncle, and speaking up cost him his bed. |
| **Ties** | Mee 2 · Ton 1 |
| **Race reactions** | Win: runs into the water to meet you. |
| **Beats** | `pat_claim` (arrival) · `tan_hold` (wd3 or wd4: hold your stern in practice; launch +0.01 at Pattaya if he holds) · `tan_bed` (wd7: with `pat_tan_vouch`, Mee offers him the workshop's cot) |
| **Endings** | Your holder at Havasu (the card) · Mee's apprentice |

---

### 5.3 Grand Cayman (`cay`), round 3: "Easter Camp"

| | |
|---|---|
| **Dates** | Tue 23 – Mon 29 Mar 2027; the race on **Easter Monday** |
| **Course** | `cayman` as is, clockwise from Seven Mile Beach, one endurance lap (about 2:40, no distance stated); a **Nor'wester** variant (rough west and north coasts) |
| **Trophy** | The **Island Run**. Purse: $10,000, $6,000, $4,000, then the standard table |
| **World line** | Present-day Grand Cayman: water from glassy aqua to cobalt where the wall drops, black ironshore at East End, pastel cottages with zinc roofs, sea grape and casuarinas, families' Easter camps of tents, tarps and barbecue drums along the beach, cruise tenders off George Town. |
| **Accent** | Aqua `#2ec4b6` |
| **Allow** | Grand Cayman, the Cayman Islands, Seven Mile Beach, George Town, East End, North Sound, Stingray City, the Caribbean Sea |
| **Deny** | The real event's name; real resorts, condos, banks and trust companies; the surnames McLean, Ramgeet, Watler, Ebanks, Elliott, Rankin |
| **Lodging** | The three tiers; the *Lantern* is at anchor offshore |
| **Romance limit** | Normal |

**Care notes.** Real racers live here: no invented local racing family that could read as one; prefer invented surnames. **Caymanian English has its own lilt; no generic "Caribbean" accent and no phonetic spelling**: write the rhythm and the vocabulary, not the sounds. Hurricane Ivan (2004) is everyone's story: write it with respect, never as plot. The turtle-stew debate is real: keep it even-handed. **The satire aims at visiting money, never at Caymanians.** Easter camping is a family tradition: write it as one.

**The week (shifted a day; C12).** One moto, as the real endurance race runs; whether Cayman should have two is open question 0.4 #5, so nothing here may depend on Saturday having no race.

| Day | Morning | Afternoon | Evening | Night |
|---|---|---|---|---|
| 1 Tue | **Arrival: the condo wants the camp gone** | **Ride the course**: one full lap, about 2:40 (the whole island; there is no partial-course ride) | Free (Jody at East End; Clive at the bar) | Free |
| 2 Wed | **Dawn ride** | Free | Free (a date) | Free |
| 3 Thu | Free | **The story turns: the reef line** (Deroy's scouting trip, or the condo meeting at the camp) | Free | Free |
| 4 Fri (Good Friday) | Free | **The duel: North Sound sprint vs Nico** (Deroy hosts) | Free | **The twist: Teo's request: carry Clive's envelope on Sunday night** |
| 5 Sat | **Riders' meeting and tech** | **Practice** (no qualifying: the series standings set the start order) | **Sponsor hospitality** | Free: Saturday night (the broadcast crew's barbecue on Seven Mile, Nour) |
| 6 Sun (Easter) | **The Easter camp** (Verna's table) | **The forecast turns**: the Nor'wester is coming, "the north coast worst" | Free | **The set piece: the *Lantern* party at anchor**, Clive's envelope, the Nor'wester |
| 7 Mon (Easter Monday) | **Race morning** (no sleep if you ran the envelope: energy -30) | **The Island Run**: one endurance moto, checkpoints called with times; podium | **The resolution** (at the camp) | Last night; fly out |

**Places**

| Id | Name, kind, roles | Hours | By day | By night | What you can do |
|---|---|---|---|---|---|
| `sevenmile` | **The start at Seven Mile Beach** (venue) · `pits`, `beach` | 06:00–19:00 (06:00–24:00 on Easter Saturday, wd5, for Nour's crew barbecue) | Pale sand curving away for miles, glassy aqua water, canopies and ski trailers under casuarinas | Canopy lights, the anchor lights of boats offshore | Practice (Ride XP +10); the fuel plan with Marlon |
| `camp` | **Verna's Easter camp** · `eat`, `beach` | Always | Tarps strung between sea grapes, folding tables, coolers, a barbecue drum smoking, a ski on its trailer beside the camp | String lights over the tarps, the drum's glow, a radio on a cooler | Eat ($0; energy +20; Verna bond +2); the date plan `cay_camp` |
| `sound` | **Deroy's stingray boat** in North Sound · `water` | 07:00–18:00 | A white open boat over sand flats in impossibly clear water, the reef line a dark seam beyond | (day only) | Scout the reef (2 slots: Ride XP +20 and an edge); the duel |
| `eastend` | **East End ironshore**, the checkpoint and Jody's dive shack · `work` | 07:00–19:00 | Black jagged ironshore, a blowhole spraying, a checkpoint tent, a dive shack with tanks, a safety boat on a mooring | (day only) | Dive with Jody ($80); help the marshals set the checkpoint (Charm XP +5) |
| `lantern` | **The *Lantern* at anchor** off George Town · `party` | 10:00–02:00 | A tall white motor yacht at anchor in cobalt water, its swim platform down | Deck lights, music, a tender at the platform, the town's lights behind | Visit Marlo; the Easter Sunday party |
| `gtbar` | **The Lee Side**, a George Town bar · `bar` | 16:00–01:00 | (night only) | An open-sided bar over the harbour, fans turning, cruise ships lit beyond | Drinks; Clive |

**The story**

| Beat | Owner | When | What happens | Choices and effects |
|---|---|---|---|---|
| **Arrival** `cay_camp1` | Verna (keeper) | wd1 Morning, `camp` | A condo's manager (no face) has posted a notice: the camp must clear "the residents' beach". Erosion already took half of Verna's family's spot. Verna sees your trailer and adopts the whole team on the spot. | Help move the tarps back from the tide line (Verna bond +8) · Take a photo for the feed (followers +800; Verna: "Put me in it, darling.") · Stay out of it |
| **Story 1** `cay_clive` | Clive (wire) | wd1 or wd2 Evening, `gtbar` | Clive buys a round and talks about "your sponsor's very forward-looking structures". | Ask what VOS banks here for (trust -3, Clive amused) · Let him talk (he says too much: `cay_clive_vos`) |
| **Story 2** `cay_reef` | Deroy (hero) | **wd3 Afternoon (fixed)**, `sound` or `camp` | **Two obligations:** Deroy will scout the reef line with you (all afternoon), or Verna needs you at the condo meeting (the manager, the family, a barbecue). | Scout: hug the reef (`cay_reefline`: turning +0.005, rescue chance up in the Nor'wester) or run wide (`cay_deep`: no edge, safer) · The meeting: broker the peace with a barbecue (Verna bond +10; the condo backs off for Easter: `cay_peace`) or side with the family loudly (Verna bond +6, followers +1,500, sponsor mood -3) |
| **Story 3** `cay_fuel` | Marlon (helper) | wd3 or wd5, `sevenmile` | The fuel plan: carry more (heavier) or plan lean. | More (`cay_fuel_safe`: top -0.005) · Lean (`cay_fuel_lean`: top +0.005; if you ran the envelope, energy is also low) |
| **Duel** `cay_sprint` | Deroy's writer hosts; Nico's `nico_sound` (3.2 #7) is its **part** | **wd4 Afternoon (fixed)**, `sound` | North Sound sprint against Nico over the sand flats, Deroy's boat as the start line. | Win: grudge/respect (3.2); Deroy bond +6. Lose: Deroy: "Water's water, child. You'll have it Monday." (bond +4). Then Nico's one choice (3.2 #7) |
| **Twist** `cay_envelope` | Written in the `cay` pack by Clive's writer, `k:"teo"`; Teo's writer supplies Teo's lines | **wd4 Night (fixed)**, `gtbar` | Teo asks you to carry Clive's envelope out to the *Lantern* on Sunday night, by ski, during the party: $5,000 dirty. | Take it (`cay_run`) · Refuse (Teo: "Of course."; Boyd's debt +$2,000 for "the inconvenience") · Take it and open it later (`cay_opened`: a sheaf of account transfers between VOS and a trust company; evidence) |
| **Set piece** `cay_lantern` | Clive's writer hosts; Marlo's `marlo_anchor` (4.10 #9) is its **part** | **wd6 Night (fixed)**, `lantern` | The Easter Sunday party at anchor; the Nor'wester's first gusts. If you carry the envelope, Marlo meets you at the swim platform: "What are you doing on my boat?"; Clive takes it from you in the salon. | One choice set (with the envelope): Deliver, and tell Marlo the truth (+$5,000 dirty; Marlo trust +6; secret crime ["marlo", 20]) · Deliver, and lie to Marlo (+$5,000 dirty; `lie`) · Hand it to Marlo (it goes into Marlo's log) · Keep it (`cay_card_envelope`; Teo's trust -20; Boyd's debt +$5,000). Any delivery: `quinn_holds` if Quinn is aboard. Without the envelope: the party, Marlo at anchor, no choice |
| **Resolution** `cay_res` | Verna writes; Deroy, Jody, Marlon each a line; Camille's `camille_camp` (3.1 #4) is its **part** | **wd7 Evening**, `camp` | The reef line or deep water, the fuel plan, and the camp: Verna's family, the condo, the island's verdict on you. Camille's panels close it. | See the band table; the one choice set is Camille's (3.1 #4) |

**Resolution by band**

| Band | You ahead of Camille (Camille's water) | Camille ahead of you |
|---|---|---|
| Win | The camp eats in your honour; Deroy toasts "the reef line" (if you hugged it) or "patience" (if you ran wide); Camille comes to the camp (3.1 #4 A) | — |
| Podium | Verna puts your plate in the family's photo; Marlon wants to race | Verna: "Second to a sea rider in a Nor'wester is a win, darling."; Camille at the far end of the camp (3.1 #4 B) |
| Points | A plate of food and a pat on the arm | "The water was hard today. Everybody's water was hard." |
| Back | Deroy takes you out in the boat at sunset to show you where the wall drops | the same |
| DNF | Jody (East End) found you at the checkpoint; Verna's family drives Rory to fetch the ski | the same |

Nico's lines in every band: quiet all week; at the camp he eats alone unless you sit with him (bond +4).

**The heart: Jody's five endings**

| Ending | When | What it is |
|---|---|---|
| **A clean fling** | Honest | A dive at East End on Monday night; Jody gives you a small piece of ironshore. (`cay_jody_memory`) |
| **Heartbreak** | A lie, or Jody chose the island | Jody is on the safety boat at your checkpoint on race day and doesn't look up. |
| **Follows you** | Bond 50+, spark 60+, you asked | Jody comes to Daytona to see real surf (`trav`) |
| **See you at Havasu** | Promised | `hv_jody` |
| **It was a con** | You kept saying yes to the condo's beach bar for dates and never asked why Jody always chose it | The condo controls Jody's dive concession; it posts your photo at its pool as "the racer who supports the development" (`cay_jody_con`); Verna's family goes cold |

**The card for Havasu:** **Evidence** (`cay_card_envelope`): Clive's envelope (if you opened or kept it). **Or ally** (`cay_card_verna`): Verna's family flies to the home round (mood +20 on R8 race morning) and Marlon comes to Havasu (mood +10 on race morning). Earned with `cay_peace` or Verna's bond 50+.

**Street encounters**

| Id | What happens | Choices |
|---|---|---|
| `cay_st_rooster` | A rooster crows from the roof of your container at 04:30. | Throw a shoe (mood -2) · Admire it (mood +2) |
| `cay_st_turtle` | The turtle-stew argument at the camp: half for, half against. | Stay out of it (Verna laughs) · Try it (Verna bond +2) · Decline politely (nobody minds) |
| `cay_st_ivan` | A water line, high on a church wall, from 2004. Deroy: "We all remember where we slept." | Listen (mood +3, Deroy bond +4) |
| `cay_st_cruise` | Four cruise ships in; George Town is shoulder to shoulder. Somebody asks if you're "with the boat race". | "Skis." (Charm XP +3) |
| `cay_st_iguana` | A blue iguana on the road at East End. Everybody stops. | Wait (mood +5) |

**The locals**

#### Captain Deroy Whitlock (`deroy`), the hero

| | |
|---|---|
| **Age, gender** | 55, man. Not romanceable. `dz` proud. |
| **Role** | Stingray-boat captain who scouts the reef line with you and hosts the North Sound sprint. Raced powerboats as a young man. |
| **Schedule** | `["camp",12,20,{wd:[6,7]}]` · `["gtbar",18,21,{wd:[1,2,5]}]` · `["sound",7,16,{}]` |
| **Look** | Dark-brown skin, grey stubble, strong forearms, a salt-white cap, a faded tee, sunglasses pushed up, bare feet on the deck. |
| **Voice** | A storyteller's rhythm; calls everyone "child" (anyone younger than him, so everyone); island-proud, wry about visiting money; never a phonetic accent. |
| **What you learn** | 30: he raced powerboats around the island in his twenties; 50: Ivan: he rode it out in the mangroves of the Sound with his boat tied to six trees; 70: he once ferried Clive's guests for money and still feels it. |
| **Ties** | Verna 2 · Jody 2 · Marlon 2 · Clive 1 |
| **Race reactions** | Reef-line win: proud as if it were his. Back: sunset boat ride. |
| **Beats** | `cay_reef` (Story 2) · `cay_sprint` (duel host) · `deroy_sunset` (wd7 Evening: the wall dropping into cobalt; bond +6) |
| **Endings** | A photo of the reef line from his boat on your shelf |

#### Miss Verna Tatum (`verna`), the keeper

| | |
|---|---|
| **Age, gender** | 68, woman. Not romanceable. `dz` proud. |
| **Role** | Matriarch of a family that has held its Easter spot on this beach "since before the condos". |
| **Schedule** | `["camp",6,23,{}]` (Easter Sunday's sunrise service, 05:30–07:30, is before the morning anchor, so she is back at the camp for `verna_easter` at 08:00) |
| **Look** | Dark-brown skin, a wide sun hat, reading glasses on a cord, a flowered apron over a church dress, a barbecue fork in one hand. |
| **Voice** | Commanding, warm, funny; calls everyone "darling"; church on Sunday and the condo in her sights on Monday. |
| **What you learn** | 30: the family has camped this spot every Easter since 1962; 50: the condo's seawall made the erosion worse, and nobody will say so; 70: the condo offered her family money to move for good, and she's tempted, for Marlon's sake. |
| **Ties** | Marlon 3 · Deroy 2 · Jody 1 · Clive 1 (she knows exactly who he is) |
| **Race reactions** | Every band: food. |
| **Beats** | `cay_camp1` (arrival) · `cay_reef` (the meeting) · `verna_easter` (wd6 Morning: Easter at the camp; you say grace or listen) · `cay_res` (resolution) |
| **Endings** | The camp holds · the family takes the money and Marlon goes to college (a graduation photo at Noche Buena) |

#### Jody Halloran (`jody`) ♥, the heart

| | |
|---|---|
| **Age** | 33 |
| **Castings** | Two. **Man** (designed) and **woman**. Tokens. |
| **Romance** | ♥ `style` secure · `dz` thrill · `tones` love bold, honest; hate cool · `sp0` 5 · overnight `when`: never the night before Jody crews the safety boat (wd6) |
| **Role** | A dive instructor who crews the **safety boat** at the East End checkpoint on race day; Caymanian. Not a race official: Jody has no say over anyone's result (the leverage rule, 1.4). |
| **Schedule** | `["eastend",6,16,{wd:[7]}]` (the safety boat) · `["gtbar",21,23,{wd:[1,3,5]}]` · `["eastend",7,19,{}]` |
| **Look** | Man: dark-brown skin, short locs, a trimmed beard. Woman: dark-brown skin, a shaved head, small gold studs. Both: a red safety-crew vest without logos over a rash guard, a dive watch, salt-dried eyebrows, a wide easy smile. |
| **Voice** | Calm, wry, proud of the island; a diver's patience; laughs at visiting money; never a phonetic accent. |
| **What you learn** | 30: Jody has dived the wall since age nine; 50: Jody's dive concession is on a lease from the condo; 70: Jody would leave the island for one person, once, and hasn't met them. |
| **Ties** | Deroy 2 · Verna 1 · Marlon 1 |
| **Race reactions** | Win: spark +10; DNF at the checkpoint: Jody gets to you first. |
| **Beats** | `jody_meet` (wd1 Evening, `eastend`) · `jody_d_dive` (date plan `cay_dive`, $80: East End at sunset) · `jody_d_camp` (date plan `cay_camp`: Verna feeds you both and asks Jody's intentions) · `jody_bar` (the condo's beach bar; asking "Why here again?" closes the con) · `jody_big` (wd5 Night: the kiss on the ironshore; an overnight at spark 55+) · `jody_last` (wd7 Night) |
| **Endings** | The five above |

#### Clive Abernathy (`clive`), the wire

| | |
|---|---|
| **Age, gender** | 49, man. Not romanceable. `dz` cold. |
| **Role** | A visiting trust-company director; Vos's banker. Satire of offshore money, aimed at him, not the island. |
| **Schedule** | `["lantern",21,26,{wd:[6]}]` · `["gtbar",17,23,{}]` |
| **Look** | Pale English skin pink from the sun, thinning sandy hair, a pale linen suit, a pink tie, a panama hat, sweat on the upper lip. |
| **Voice** | Smooth public-school English; euphemism as a native language ("forward-looking structures", "discreet liquidity"); never says what's in an envelope. |
| **What you learn** | 30: he's from Surrey and hates the heat; 50: VOS's accounts route through his firm; 70: he's frightened of Boyd. |
| **Ties** | Vos 3 · Teo 2 · Marlo 1 |
| **Race reactions** | Win: "Splendid. Your sponsor will be thrilled." Back: "Pity about the valuation." DNF: he asks whether the ski was insured. |
| **Beats** | `cay_clive` · `cay_envelope` · `cay_lantern` |
| **Endings** | Indicted with Vos · retires to Surrey · flips |

#### Marlon Tatum (`marlon`), the helper

| | |
|---|---|
| **Age, gender** | 26, man. Not romanceable. `dz` thrill. |
| **Role** | Verna's grandson; a fuel runner for the race; crews boats for visiting money and hates it; wants to race. |
| **Schedule** | `["sevenmile",7,17,{}]` · `["camp",18,23,{}]` |
| **Look** | Wiry, dark-brown skin, a cap on backwards, a rash guard, board shorts, a fuel-stained rag in the back pocket. |
| **Voice** | Quick, funny, practical; teases his grandmother and is terrified of her. |
| **What you learn** | 30: he crews yachts for tips; 50: he wants a ski of his own and a season; 70: he'd take the condo's money for his grandmother if she'd let him. |
| **Ties** | Verna 3 · Deroy 2 |
| **Race reactions** | Win: runs into the water to meet you. Back: "Next year, me." DNF: first to the trailer with the winch. |
| **Beats** | `cay_fuel` (Story 3) · `marlon_ride` (wd2 Afternoon: let him ride your ski in practice: bond +10, Rory furious) |
| **Endings** | Races next year · at Havasu as pit help (the Verna card) |

---

### 5.4 Daytona Beach (`dab`), round 4: "Red Flag"

| | |
|---|---|
| **Dates** | Mon 19 – Sun 25 Apr 2027 |
| **Course** | `daytona`, 3 laps: out through the break, a slalom across a big swell; the **"moved offshore"** variant on the red-flag day |
| **Trophy** | The **Surf Bowl** |
| **World line** | Present-day Daytona Beach, Florida: wide hard-packed sand that cars drive on, sunrise over the Atlantic surf, a long pier and boardwalk, sunset over the Halifax River, the tall red lighthouse at Ponce Inlet, old-Florida fish camps, seawalls still broken from old storms. |
| **Accent** | Lifeguard red `#d7263d` |
| **Allow** | Daytona Beach, Ormond Beach, Ponce Inlet, the Halifax River, the Atlantic, I-95, Florida |
| **Deny** | Every real hotel on the beach road, the real speedway and its races, real racing figures, the real county's sheriff's office and beach patrol by name, the real past event |
| **Lodging** | The hauler (free), parked in the beach paddock. Walt's motel offers rooms (the story). |
| **Heat** | **Local heat** (resets when you leave). Deputy Hollins plays Brito's part on race morning. |
| **Romance limit** | Normal. The first **fly-out** of the season is possible ($450 domestic). |

**Care notes.** The storm losses here (2022) are real: Walt's seawall is written with respect, never as a joke on him. Real beachfront hotels and racing figures are background only. **Turtle nesting** starts on 1 May: the lifeguards mention it ("Next week the nests start; you'll be gone."). Rip currents are a standing warning and are written true. Ormond Beach's "Birthplace of Speed" heritage is fair game for Cody, unnamed beyond the town. No real agencies: say "the beach patrol", "the county".

**Places**

| Id | Name, kind, roles | Hours | By day | By night | What you can do |
|---|---|---|---|---|---|
| `paddock` | The **beach paddock** on the hard sand (venue) · `pits`, `beach`, `stay` (the hauler) | Always | Haulers and canopies on hard-packed sand, surf breaking white beyond, cars parked on the beach, hotel towers behind (invented, no names) | Work lights on canopies, the surf's white lines in the dark, the pier's lights to the north | Practice (Ride XP +10); the drag strip on the sand |
| `seawall` | **Walt's motel**, the Sandpiper Court, and its broken seawall · `work` | Always | A two-storey 1980s motel painted coral, a pool with no water, the seawall in tilted slabs on the sand, a lifeguard tower nearby | The motel's sign unlit, two windows lit, the slabs pale in moonlight | Help Walt shore up the wall (Fit XP +15, Walt bond +6); a room if Walt offers |
| `pier` | **The pier and boardwalk** · `party`, `beach` | 07:00–02:00 | A long concrete pier on pilings, the boardwalk's arcades and shuttered stands, gulls | Pier lights strung over black water, the boardwalk's neon (no readable signs), surf under the pilings | The boardwalk bar; the Friday handoff |
| `inlet` | **Ponce Inlet** and the lighthouse · `water` | 06:00–20:00 | The red-brick lighthouse over dunes, the inlet's jetty, standing waves on the bar | The lighthouse beam turning over the inlet | Ride the inlet at dawn (Ride XP +10; rough) |
| `diner` | **The Exit 261 Diner** off I-95 · `eat` | 05:00–23:00 | A chrome-and-vinyl diner under a highway sign with nothing readable, trucks in the lot | The diner's windows bright, one patrol car (no markings) in the lot | Breakfast ($14, energy +15) |
| `fishcamp` | **Gator's Rest**, a fish camp on the river · `bar`, `eat` | 11:00–01:00 | A tin-roofed shack on stilts over the river, boats tied to the deck, a bait cooler | Bare bulbs over the deck, the river black, a jukebox glow | Drinks; fried shrimp ($18); the date plan `dab_fishcamp` |

**The week**

| Day | Morning | Afternoon | Evening | Night |
|---|---|---|---|---|
| 1 Mon | **Arrival: the rig run up I-95** (the diner; Hollins looks at your trailer too long) | **Ride the course** (the surf is up; Dee and the lifeguards argue on the sand) | Free (Walt's motel; Jordan on the tower) | Free |
| 2 Tue | **Dawn ride** (sunrise surf) | Free (Cody on the hard sand) | Free (the fish camp) | Free |
| 3 Wed | **Camille's back** at dawn, at your hauler (`camille_back`, it comes to you) | **The story turns: Walt's seawall** | Free (a date) | Free (Nour on the pier, after her night stand-up) |
| 4 Thu | Free | **The duel: drag on the hard sand vs Cody** | Free | **The twist: Hollins walks the paddock with a flashlight; the handoff moves to the pier** |
| 5 Fri | **Riders' meeting and tech: the course-move vote** | **Practice**: Nico and the rip (`nico_rip`, with Jordan's part) | **Sponsor hospitality** | **The set piece: the handoff under the pier lights** |
| 6 Sat | **Pre-race beat** (Hollins at your pit if your description matches) | **Moto 1** (the red-flag day: offshore if the vote moved it; if the riders voted to race the break, Nico's fear applies), **the pits** | **Press scrum** | Free: Saturday night |
| 7 Sun | **Race morning** | **Moto 2, the Surf Bowl, press, standings** | **The resolution** | Last night; the drive home |

**The story**

| Beat | Owner | When | What happens | Choices and effects |
|---|---|---|---|---|
| **Arrival** `dab_rig` | Hollins (wire) | **wd1 Morning (fixed)**, `diner` (the drive itself is Rory's `rory_rig`, on the travel seam just before, 3.3 #4) | **The rig run** (a cutscene sequence, not a playable drive). Var A (`mia_boyd_freight` or you owe Boyd): Boyd's sealed crate rides in your trailer. At the diner, a deputy in a tan shirt and mirrored glasses looks at your trailer too long, then at you. Var B: no crate; the same look. | A: eat and leave slowly (nothing) · leave fast (local heat +10) · talk to him (`dab_hollins_met`; Charm odds: he waves you on, or writes down the trailer's number) |
| **Story 1** `dab_redflag` | Dee (helper) | wd1 Afternoon, `paddock` | Surf over six feet. Dee and the lifeguard lieutenant (Jordan) argue on the sand about moving the course offshore. | Side with Jordan (Jordan bond +6, Dee bond -2) · Side with Dee (Dee bond +4) · Ride the course anyway (Ride XP +15, a dunk, Jordan furious: "Now I've seen it.") |
| **Story 2** `dab_wall` | Walt (keeper) | **wd3 Afternoon (fixed)**, `seawall` | Walt offers the team free rooms all week if your win brings a TV crew to film his ruined lot. **Two obligations:** Quinn will only film the lot if you spend this afternoon on camera there with Walt; Dee's safety meeting with the lifeguards (where the course-move proposal is drafted) is at the same hour. | The lot with Quinn and Walt (`dab_walt_film`; Walt bond +10; Quinn bond +3; the rooms: energy +60 a night) · The safety meeting (`dab_safety`; Jordan bond +6, Dee bond +6; your vote on Friday carries) · Neither (nothing) |
| **Story 3** `dab_cody` | Cody (hero) | wd2 Afternoon, `paddock` | Cody, on the hard sand at low tide, explains his granddad's beach races and why the sand is fast at dawn. | Bond +6; at trust 50 he tells you about the crate Boyd's crew asked him to carry next month (`dab_cody_crate`): warn him (bond +10, Boyd's patience -1) |
| **Duel** `dab_drag` | Cody | **wd4 Afternoon (fixed)**, `paddock` drag strip | A drag on the hard sand, low tide, against Cody's stock ski. Stake: the loser buys the fish camp a round. | Win: Cody bond +4. Lose: bond +8; he buys anyway |
| **Twist** `dab_flashlight` | Hollins and Teo | **wd4 Night (fixed)**, `paddock` | Hollins walks the paddock with a flashlight, reading trailer numbers. A text from Teo: the handoff moves to the pier, Friday night. Var B (no crate): you see the flashlight stop at the Altamar trailer. | Watch him (nothing) · Offer him coffee (Charm odds: local heat -5, or +5) · Move the hauler (local heat +5; Ronny's reports, if any, are now wrong) |
| **The vote** `dab_vote` | Dee | **wd5 Morning (fixed)**, `meeting` | The riders vote on moving the course offshore for Saturday. | Move it (`dab_offshore`: Saturday runs the offshore variant; Camille respect +4; Nico, silently grateful: respect +4) · Race the break (Saturday runs through the break at chop .6 or more, so **Nico's fear applies to moto 1**; followers +2,000; Jordan bond -6) · Abstain (the majority races the break) |
| **Set piece** `dab_handoff` | Teo, Hollins | **wd5 Night (fixed)**, `pier` | **Var A (the crate):** the handoff under the pier lights: a short run by ski from the paddock to a boat under the pier (run mode, 1 to 2 bars, local heat). **Var B (no crate):** the crate rides in the Altamar trailer; you watch the handoff from the boardwalk. | A: Made it (+$8,000 dirty; `quinn_holds` if Quinn shot b-roll at the pier) · Lost them · Cargo gone (`dab_debt_crate`: you owe Boyd the crate's value, $15,000) · Pinched (Lionel) · photograph the bill of lading taped to the crate (`dab_card_lading`). B: photograph it from the boardwalk (`dab_card_lading`) · tell Hollins (the Altamar trailer is searched Saturday; Nico grudge +25; Rafael's debt to Boyd grows) · walk away |
| **Resolution** `dab_res` | Walt writes; Cody, Jordan, Dee each a line | **wd7 Evening**, `seawall` | Your vote on the course, Nico's fear, the crate, and Walt's lot. | See the band table |

**Resolution by band**

| Band | You ahead of Nico | Nico ahead of you |
|---|---|---|
| Win | With `dab_walt_film`: Quinn's crew films the lot; *Wake Line*'s episode puts Walt on the screen and donations come in. Without: Walt shakes your hand: "Hell of a thing." | — |
| Podium | Walt hangs your photo in the empty lobby | Walt: "The rich kid's got guts after all."; if `nico_covered`, Nico finds you at the fish camp and buys the round |
| Points | Cody drives you down the beach in his truck at sunset | Jordan (if Nico was pulled from the rip): "He was crying in the water. Don't tell him I told you." |
| Back | Walt: "The ocean beats everybody." | the same |
| DNF | Jordan reaches you first in the water | the same |

Camille's lines: ahead of you: "Surf. Fine. Not sea." Behind you: the back (3.1 #5) changed everything this week, and Camille doesn't come to the podium photo.

**The heart: Jordan's five endings**

| Ending | When | What it is |
|---|---|---|
| **A clean fling** | Honest | The lifeguard tower at sunrise on Monday, before you drive south. Jordan gives you a whistle on a cord. (`dab_jordan_memory`) |
| **Heartbreak** | A lie, or Jordan saw you ride the break for a clip | Jordan won't take your call; the tower's flag is red all day. |
| **Follows you** | Bond 50+, spark 60+, you asked | Jordan takes the summer off to see Europe from the paddock (`trav`) |
| **See you at Havasu** | Promised | `hv_jordan` |
| **It was a con** | You told Jordan where the hauler sleeps and when you leave, and never asked why Jordan wanted to know | Jordan is Hollins's niece and told him, not knowing why he asked (`dab_jordan_con`); Saturday's search finds whatever there is to find (local heat +20) |

**The card for Havasu:** **Evidence**: the crate's bill of lading (`dab_card_lading`). **Or debt** (`dab_debt_crate`): the crate's value to Boyd ($15,000), collected at Havasu (in money, a part, or an edge against you).

**Street encounters**

| Id | What happens | Choices |
|---|---|---|
| `dab_st_cars` | A tourist's rental car is stuck in soft sand above the tide line. | Push (Fit XP +5, mood +3) |
| `dab_st_speed` | An old man at the diner remembers the beach races. | Listen (mood +5) |
| `dab_st_rip` | A swimmer in a rip near the pier; Jordan's already running. | Run with Jordan (Jordan bond +6; followers +1,500 if filmed) |
| `dab_st_bike` | Bike week is over but nobody told the bikes. | Admire (mood +2) |
| `dab_st_nest` | The lifeguards stake out next month's turtle-nest zones. | Help (Jordan bond +3) |

**The locals**

#### Cody Pruett (`cody`), the hero

| | |
|---|---|
| **Age, gender** | 30, man. Not romanceable. `dz` thrill. |
| **Role** | A local stock-class beach racer with no sponsor; his granddad drove the old beach races. |
| **Schedule** | `["paddock",6,9,{}]` (dawn sand) · `["paddock",13,18,{}]` · `["fishcamp",18,24,{}]` |
| **Look** | Sun-bleached mullet, freckled sunburnt white skin, a big grin, a sponsor-free jersey with homemade numbers, cut-off shorts, a tire-shop cap. |
| **Voice** | Cheerful motorhead; old-Florida drawl; talks speed like religion; "Hell yeah." |
| **What you learn** | 30: his granddad's beach races; 50: he works at a tire shop and races on credit; 70: Boyd's crew asked him to haul a crate up from Miami next month, and he said yes. |
| **Ties** | Walt 2 · Jordan 1 (they went to school together) · Dee 1 |
| **Race reactions** | Win: "Hell yeah!" Podium: buys the fish camp a round. Back: "Sand was slow for everybody." DNF: tows you up the beach in his truck. |
| **Beats** | `dab_cody` (Story 3) · `dab_drag` (duel) · resolution lines |
| **Endings** | Said no to Boyd's crew (if warned) · in a ski catalogue next year · Pinched with a crate (if never warned: a news line in R8) |

#### Walt Kimbrough (`walt`), the keeper

| | |
|---|---|
| **Age, gender** | 64, man. Not romanceable. `dz` proud. |
| **Role** | Owns the Sandpiper Court; its seawall fell in old storms and the insurer paid nothing. |
| **Schedule** | `["fishcamp",17,19,{wd:[2,4]}]` · `["seawall",6,22,{}]` |
| **Look** | Heavy, deeply tanned white skin, a white crew cut, a faded aloha shirt, khaki shorts, a cane with a rubber foot, reading glasses on his forehead. |
| **Voice** | Salty, funny, bitter about insurers; tells you the same joke twice and knows it. |
| **What you learn** | 30: he built the motel with his late wife in 1985; 50: the insurer paid nothing for the seawall; 70: a developer's offer is in his desk drawer, and he signs it at the end of the month unless something changes. |
| **Ties** | Cody 2 · Jordan 1 · Quinn (if filmed) 2 |
| **Race reactions** | Win: free drinks at the motel's dry pool. |
| **Beats** | `dab_wall` (Story 2) · `walt_shore` (wd2 Morning: help him shore up a slab: bond +6) · `dab_res` (resolution) |
| **Endings** | Keeps the motel (the *Wake Line* donations) · sells (a crane over the lot at the next Daytona round, if there is one) |

Walt's insurer and Chela's insurer are the same kind of letter: if you have `mia_roof_promise`, Walt's lines can say so.

#### Jordan Greer (`jordan`) ♥, the heart

| | |
|---|---|
| **Age** | 33 |
| **Castings** | Two. **Woman** (designed) and **man**. Tokens. |
| **Romance** | ♥ `style` volatile · `dz` proud · `tones` love honest, bold; hate wild · `sp0` 0 (Jordan calls skis "the enemy") · overnight `when`: never the night before a tower shift (wd2, wd5) |
| **Role** | A lieutenant of the invented beach patrol; pulls Nico out of a rip in Friday's practice. |
| **Schedule** | `["fishcamp",18,23,{wd:[1,3,6]}]` · `["paddock",8,18,{}]` (the tower; the 06:00 swim off the pier is texture, before the morning anchor) |
| **Look** | Woman: deeply tanned skin, sun-bleached hair in a knot, zinc on the nose. Man: deeply tanned skin, sun-bleached hair cropped short, zinc on the nose. Both: a red patrol jacket without insignia over a red rash guard and board shorts, a whistle on a cord, a rescue tube over the shoulder, very blue eyes. |
| **Voice** | Short temper, quick laugh; honest to the point of rude; hates showing off on the water ("That's how people die."); respects nerve that's earned. |
| **What you learn** | 30: Jordan has made two hundred rescues off this beach; 50: Jordan's uncle is Deputy Hollins, and Jordan tells him everything, as family does; 70: Jordan was a pro surfer at nineteen until a ski ran over a friend in the line-up. |
| **Ties** | Hollins 3 · Cody 1 · Walt 1 · Nico (the rip) 1 · Reese (if Reese flew out) 1 |
| **Race reactions** | Win: "You didn't do anything stupid. I watched." DNF: in the water first. |
| **Beats** | `dab_redflag` (Story 1) · `jordan_rip` (wd5 Afternoon: a **part** of Nico's `nico_rip`, which hosts Friday's practice: Jordan's panels of the rescue, from Jordan's side; you help pull him onto the board: bond +8; no choice of its own) · `jordan_d_fishcamp` (date plan `dab_fishcamp`, $40) · `jordan_d_tower` (date plan `dab_tower`, free: sunrise on the lifeguard tower) · `jordan_where` (Jordan asks where the hauler sleeps; asking "Why?" closes the con) · `jordan_big` (wd6 Night: the kiss under the pier; an overnight at spark 55+) · `jordan_last` (wd7 Night) |
| **Endings** | The five above |

#### Deputy Ray Hollins (`hollins`), the wire

| | |
|---|---|
| **Age, gender** | 52, man. **Never romanceable** (law). `dz` cold. |
| **Role** | An invented county deputy who eats at the I-95 diner and reads trailer numbers. Not bent: thorough, petty, three years from a pension. Plays Brito's part on Daytona's race morning. |
| **Schedule** | `["paddock",7,9,{wd:[6], when:{bars:1}}]` · `["paddock",21,23,{wd:[4]}]` · `["diner",6,9,{}]` |
| **Look** | Heavy-set, sunburnt white skin, a grey crew cut, a tan uniform shirt without patches, mirrored sunglasses, a toothpick. |
| **Voice** | Slow, polite, bored, menacing in the boredom: "Long way from home." |
| **What you learn** | 30: he coaches a youth baseball team (in his words only); 50: three years from a pension and doesn't want trouble; 70: he knows crates come up I-95 for someone in Miami, and has never been able to prove it. |
| **Ties** | Jordan 3 · Brito 1 (they've spoken on the phone) |
| **Race reactions** | Win: "Congratulations. Drive safe." Back: "Long way to come to finish ninth." With a description active: he says nothing and writes something down. |
| **Beats** | `dab_rig` · `dab_flashlight` · `hollins_pit` (wd6 Morning, description match: the scene with a choice: the respray receipt, Lionel's card, the spare, or the truth) |
| **Endings** | Gets his crate (if you told him: a news line in R8) · retires (a postcard to Brito) |

#### Dee Castellano (`dee`), the helper

| | |
|---|---|
| **Age, gender** | 50, woman. Not romanceable (race official). `dz` proud. |
| **Role** | The race director: headset, clipboard, windbreaker; the promoter is broke and wants the race run in any surf. |
| **Schedule** | `["meeting",8,9,{wd:[5]}]` · `["paddock",6,20,{}]` |
| **Look** | Wiry, olive skin, grey-streaked black hair under a cap, a headset around the neck, a windbreaker with blank panels, a clipboard, reading glasses on a cord. |
| **Voice** | Harried, fair, profane; never finishes lunch. |
| **What you learn** | 30: she raced runabouts in the nineties; 50: the promoter wants the race run whatever the surf; 70: one more rider in a rip and she cancels it herself, whatever it costs her. |
| **Ties** | Jordan 2 · Cody 1 |
| **Race reactions** | Every band: "Clean race. Thank you." DNF or hard crash: she checks you're all right before she checks the timing. |
| **Beats** | `dab_redflag` · `dab_safety` · `dab_vote` |
| **Endings** | Runs next year's race · fired for moving the course (if you raced the break and someone was hurt) |

---

### 5.5 Olbia (`olb`), round 5: "Maestrale"

| | |
|---|---|
| **Dates** | Mon 14 – Sun 20 Jun 2027 |
| **Course** | `olbia` (a `harbour` variant), 4 laps: between two piers in the old harbour, Tavolara on the horizon; the **maestrale** variant (chop .8) |
| **Trophy** | The **Maestrale Trophy** |
| **World line** | Present-day Olbia, Sardinia, Italy: the old harbour between two long piers, pink-grey Gallura granite, the sheer island of Tavolara at the gulf's mouth, white ferries the size of apartment blocks, rows of mussel floats, aperitivo on the pedestrian main street, superyachts at anchor, whitecaps when the maestrale blows. |
| **Accent** | Granite rose `#c98a7a` |
| **Allow** | Olbia, Sardinia, Gallura, Italy, Tavolara, the Gulf of Olbia, the Mediterranean, Molo Brin (the quay) |
| **Deny** | Every real hotel, yacht club, ferry company, luxury resort and the real event's name |
| **Lodging** | The three tiers; the *Lantern* and Venturi's yacht are offshore |
| **Romance limit** | Normal |

**Care notes.** Sardinians identify strongly with the island: **never mock it as backward**; write it as proud, old, and beautiful. The 2013 flood deaths are not a plot device. Banditry lore is background only. **The comic beat:** taking sand or shells from Sardinian beaches is illegal and fined at the airport (`olb_shells`, set if you pick up shells at the cove). Words: ciao, grazie, dai, Ajò! (Sardinian: "let's go"), checked by a speaker.

**Places**

| Id | Name, kind, roles | Hours | By day | By night | What you can do |
|---|---|---|---|---|---|
| `quay` | The **Molo Brin quay paddock** (venue) · `pits` | 06:00–20:00 | Canopies and trailers along a stone quay, the harbour between two piers, a white ferry towering beyond | Quay lamps, the ferry's lit decks, the harbour black and slapping | Practice (Ride XP +10) |
| `piers` | **The old harbour piers** and Efisio's mussel boat · `work`, `water` | 05:00–19:00 | Weathered piers, a small work boat heaped with mussel lines, floats in rows across green water | (day only) | Haul mussel lines with Efisio (Fit XP +15, $60) |
| `corso` | **The main street at aperitivo** · `eat`, `bar` | 17:00–01:00 | (evening only) | Granite paving, café tables under string lights, spritz glasses glowing orange, a church front lit | Aperitivo ($20); the date plan `olb_aperitivo` |
| `tender` | **Venturi's tender** at the quay steps · (Venturi's) | 12:00–02:00 | A long varnished launch with cream cushions at the stone steps | The launch's deck lights, Venturi's yacht's lights far out | Lunch with Venturi (the story) |
| `lantern` | **The *Lantern*** in port · `party` | 10:00–02:00 | The tall white yacht stern-to on the quay, its passerelle down | Deck lights and music, a stage built on the aft deck, the harbour's lamps beyond | The yacht-party show (tap game); Marlo |
| `cove` | **A granite cove facing Tavolara** · `beach`, `water` | 06:00–21:00 | Pink granite boulders, clear turquoise water, Tavolara's cliff across the gulf | (dusk only: Tavolara black against a red sky) | Freedive with Andrea (the date plan `olb_freedive`); pick up shells (`olb_shells`) |

**The week**

| Day | Morning | Afternoon | Evening | Night |
|---|---|---|---|---|
| 1 Mon | **Arrival: practice cancelled for the maestrale** | **Ride the course** (Bastianu said the wind would drop at two, and it does) | Free (aperitivo: Andrea and Camille together) | Free |
| 2 Tue | **Dawn ride** (glass before the wind) | Free (Efisio's mussel lines) | Free (a date; Nour's aperitivo) | Free |
| 3 Wed | Free | **The story turns: Venturi's tender** | Free | Free (Nico back from Venturi's tender) |
| 4 Thu | Free | **The duel: match race vs Efisio** | Free (**Vale's last shot at the cove**: a Miami lead's dark moment) | **The twist: Marta tells you about 1 a.m.** |
| 5 Fri | **Riders' meeting and tech** | **Practice and qualifying** | **Sponsor hospitality, held aboard the *Lantern***: the party hub opens (1.11); one conversation: Lux on the tender, Venturi on the stern, Nour on the aft deck, or the chef in the galley (with Northwake, Marisa's team-orders talk takes this one) | **The set piece: the party on the *Lantern***: your show, then Marlo sends for you to the bridge (the charter log) |
| 6 Sat | **Pre-race beat** | **Moto 1, the pits** | **Press scrum** (Nour's riser, `nour_riser`, fixed) | Free: Saturday night (Room 412) |
| 7 Sun | **Race morning** | **Moto 2, the Maestrale Trophy, press, standings** | **The resolution** | Last night; the airport (the shells; Nour at the gate; Vale's call, if the cove was missed, `vale_render_vc`) |

**Miami people in Olbia.** Vale (4.16) is in town wd2 to wd4 through R5's `crew` list in `tour.json` (the cove by day, the corso at night); Olbia's writer writes nothing for her, and her two kits are pictures in Olbia's light. **For the head writer:** Nour's `nour_gate` (3.8 #9) plays after the airport fine, so the fine needs to be a beat of its own, `olb_fine` (`ev:"travel"`, `when:{flag:"olb_shells"}`), ordered before `nour_gate`. Marlo's R5 rows (`olb:corso`, `olb:lantern`) have the same gap as Vale's: R5's `crew` list may need `"marlo"` too.

**The story**

| Beat | Owner | When | What happens | Choices and effects |
|---|---|---|---|---|
| **Arrival** `olb_wind` | Bastianu (keeper) | **wd1 Morning (fixed)**, `quay` | Practice cancelled for wind. Nico goes out anyway to show the cameras and is towed back in by the harbour patrol. Bastianu, watching from the pilot boat: "Two o'clock. Then it drops." | Laugh at Nico (grudge +3) · Help pull Nico's ski up the ramp (respect +3) · Ask Bastianu how he knows (bond +4) |
| **Story 1** `olb_corso` | Andrea's writer hosts; Camille's `camille_home` (3.1 #6) is its **part** (the same scene, written once) | wd1 Evening, `corso` | Aperitivo: Andrea and Camille at one table, old friends from Mediterranean freediving. Camille's panels are Camille's writer's. | One choice set: Join them (Andrea met; Camille bond +4) · ♥ Camille's choice (3.1 #6) · Leave them to it |
| **Story 2** `olb_tender` | Aurelio (wire) | **wd3 Afternoon (fixed)**, `tender` | **Two obligations:** lunch on Venturi's tender, or Efisio needs a hand hauling lines before the wind. On the tender, Venturi offers a "sponsorship", $40,000, if Camille finishes ahead of you in moto 2. He has bet on Camille. | Take it (`tr_throw_r5`: the band "behind Camille in moto 2" on the HUD) · Refuse (`olb_refused`; Venturi: "A pity. I like you.") · Take it and double-cross (`tr_throw_r5_dx`) · Help Efisio instead (Efisio bond +10; Venturi's offer comes by text, colder) |
| **Story 3** `olb_marta` | Marta (helper) | wd2 Evening, `corso` | Marta, off duty from a superyacht, asks for a job on your crew. | Take her on trial (`olb_marta_trial`; she holds your stern in practice: launch +0.01 this weekend) · "Next season." (bond +2) |
| **Duel** `olb_efisio` | Efisio (hero) | **wd4 Afternoon (fixed)**, `piers` | A one-lap match race through the harbour, around the mussel floats. Stake: the loser hauls lines at dawn. | Win: Efisio bond +4. Lose: bond +8 (and you haul lines) |
| **Twist** `olb_oneam` | Marta | **wd4 Night (fixed)**, `quay` | Marta: every night at one, Venturi's tender goes out to the *Lantern* with Teo aboard, and comes back an hour later lighter. "Your sponsor's boat and Mr Venturi's boat are very good friends at one in the morning." | Watch from the quay at one (`olb_watched`; Marta trust +6) · Tell Quinn (Quinn films it: an evidence clip, `quinn_holds` unaffected) · Leave it |
| **Set piece** `olb_party` | The *Lantern* party, a **hub** (1.11) across **wd5 Evening and Night**; Bastianu's writer writes the opening | **wd5 Evening** (hospitality is held aboard this week) **and wd5 Night (fixed)**, `lantern` | **Evening:** the sponsors' drinks on the aft deck, the chef cooking, Venturi working the rail. **One conversation**: Lux on the tender (`lux_olbia`, if `lux_follow`), Venturi on the stern (his answer, if you haven't given it), Nour at the stern rail (`nour_buyers`, 3.8 #7: a part; missed, it becomes a midnight text), or the chef in the galley (Margaux, one panel); with `tr_northwake`, Marisa's team-orders talk (`camille_teamorders`) is this slot's conversation instead. **Night: your yacht-party show** (tap game; $1,500 to $5,000 by music rep), **then Marlo sends for you to the bridge** (`marlo_log`, 4.10 D: **she hands you the charter log**), always. What you skip: Venturi's question arrives as a text at midnight (the same answer choices; texts take no slot); Lux and the chef are simply missed. | The show's pay and followers; each conversation's own choices; the log (`olb_card_log`) |
| **Resolution** `olb_res` | Bastianu writes; Efisio, Andrea, Marta each a line | **wd7 Evening**, `piers` | **Did you take the money, and did Camille know?** | See the band table |

**Resolution by band** (the Camille axis matters most here; the throw band is "behind Camille")

| Band | You ahead of Camille | Camille ahead of you |
|---|---|---|
| Win | Took the money: the double-cross; Venturi's yacht leaves the gulf before dawn; Boyd's answer comes later. Didn't: Bastianu: "The wind respects you." | — |
| Podium | Efisio brings a sack of mussels to your container | Took the money: Camille finds out from Quinn (if `quinn_holds` or Venturi talks): grudge +20, respect -20. Didn't: Camille: "In my sea. Next time." |
| Points | Marta: "Respectable. Boring." | the same, and Venturi raises a glass to you from the tender |
| Back | Bastianu takes you out in the pilot boat to see Tavolara at dusk | the same |
| DNF | Efisio towed you in | the same |

**The heart: Andrea's five endings**

| Ending | When | What it is |
|---|---|---|
| **A clean fling** | Honest | A last freedive at the cove at dawn; Andrea gives you a smooth pink granite stone (legal: it's from Andrea's own garden). (`olb_andrea_memory`) |
| **Heartbreak** | A lie, or Andrea chose the sea | Andrea teaches someone else at the cove on Sunday and doesn't look up. |
| **Follows you** | Bond 50+, spark 60+, you asked | Andrea comes to Győr, then everywhere (`trav`) |
| **See you at Havasu** | Promised | `hv_andrea` |
| **It was a con** | Andrea asked whether you'd ever "let someone win" and how Camille was riding, and you never asked who wanted to know | Andrea is Venturi's nephew and was sent to soften you up (`olb_andrea_con`); Venturi knew your answer before you gave it |

**The card for Havasu:** **Ally Marta** (`olb_card_marta`): Marta joins as road holder from Győr (launch +0.01 for the rest of the season). Earned with `olb_marta_trial` and Marta's bond 40+. **Or evidence**: Marlo's charter log (`olb_card_log`).

**Street encounters**

| Id | What happens | Choices |
|---|---|---|
| `olb_st_shells` | At the cove, perfect shells in the shallows. | Take some (`olb_shells`: a fine at the airport on Sunday night, comedy) · Leave them (Bastianu, later: "Good.") |
| `olb_st_ferry` | A ferry's wake sweeps through the mussel floats; Efisio swears at it for a full minute. | Help re-tie the lines (Efisio bond +3) |
| `olb_st_cork` | A cork-oak grove inland; Marta takes you to her aunt's for lunch. | Go (Marta bond +4, energy +15) |
| `olb_st_wind` | The maestrale rattles every shutter in town at 3 a.m. | Sleep anyway (energy -5) |

**The locals**

#### Efisio Mura (`efisio`), the hero

| | |
|---|---|
| **Age, gender** | 28, man. Not romanceable (a hero). `dz` proud. |
| **Role** | Mussel farmer and support-class rider. |
| **Schedule** | `["corso",18,23,{wd:[5,6]}]` · `["quay",13,18,{wd:[5,6,7]}]` (race days) · `["piers",5,14,{}]` |
| **Look** | Curly dark hair, olive skin weathered by salt, a short beard, a yellow oilskin, rubber boots, hands cut by lines. |
| **Voice** | Shy, proud, dry: "I'm Sardinian, then Italian, then European, then a rider." "Ajò." |
| **What you learn** | 30: the farm is his grandfather's concession; 50: the ferries' wakes break his lines and nobody pays; 70: he turned down a factory ride in the north because the mussels can't wait. |
| **Ties** | Bastianu 2 · Marta 2 (cousins) · Andrea 1 |
| **Race reactions** | Win: a sack of mussels at your container. Behind Camille: "In our sea, the French are hard." DNF: he towed you in, and says so. |
| **Beats** | `olb_efisio` (duel) · `efisio_lines` (wd2 Afternoon: haul lines; bond +6) · resolution lines |
| **Endings** | Sends a sack of mussels to Bay 7 every Christmas · rides the support class at Havasu |

#### Bastianu Ledda (`bastianu`), the keeper

| | |
|---|---|
| **Age, gender** | 58, man. Not romanceable. `dz` proud. |
| **Role** | Harbour pilot who reads the maestrale; the town's memory. |
| **Schedule** | `["quay",13,18,{wd:[1,5,6,7]}]` · `["piers",6,14,{}]` · `["corso",18,21,{}]` |
| **Look** | A white beard, ruddy olive skin, deep-set blue eyes, a navy wool pilot's jumper with no insignia, a cap, binoculars on his chest. |
| **Voice** | Few words; weather proverbs; Sardinian first; never wrong about the wind. |
| **What you learn** | 30: thirty-one years piloting ferries into this harbour; 50: his brother was lost in a maestrale in 1989; 70: he feels the wind turn in his knee, and it has never been wrong. |
| **Ties** | Efisio 2 · Marta 1 · Venturi 1 (he pilots his yacht and despises him) |
| **Race reactions** | Win: "The wind respected you." Back: "The wind doesn't care. Neither should you." |
| **Beats** | `olb_wind` (arrival) · `bastianu_tavolara` (wd2 Evening: the pilot boat at dusk; bond +6) · `olb_res` (resolution) |
| **Endings** | A text before Havasu: "The wind always comes. Be ready." |

#### Andrea Serra (`andrea`) ♥, the heart

| | |
|---|---|
| **Age** | 30 |
| **Castings** | Two. **Man** (designed) and **woman**. Tokens. |
| **Romance** | ♥ `style` anxious · `dz` thrill · `tones` love sweet, honest; hate bold · `sp0` 5 · overnight `when`: never before a dawn dive class (wd2, wd4, wd6) |
| **Role** | A freediving coach at the cove; Venturi's nephew (the con depends on it). Knows Camille from the Mediterranean circuit. |
| **Schedule** | `["cove",6,12,{}]` · `["corso",18,22,{}]` |
| **Look** | Man: cropped dark hair, olive skin, a lean swimmer's build, a short beard. Woman: cropped dark hair, olive skin, a lean swimmer's build, small gold studs. Both: a white rash-guard tee over wetsuit trousers, a freediving watch, calm grey-green eyes; for aperitivo, a white linen shirt. |
| **Voice** | Calm, slow, breath as a way of talking; finds bravado exhausting ("Shh. Breathe first."); sweet in Italian. |
| **What you learn** | 30: Andrea holds a national record that nobody remembers; 50: Andrea's uncle is Aurelio Venturi, who paid for the dive school; 70: Andrea blacked out at forty metres once and came up not afraid of anything but owing someone. |
| **Ties** | Camille 1 · Aurelio 3 · Marta 1 |
| **Race reactions** | Win: spark +10; "You breathed. I saw." |
| **Beats** | `olb_corso` · `andrea_d_freedive` (date plan `olb_freedive`, $50, Morning: a breath-hold lesson at the cove; energy -20, mood +8) · `andrea_d_aperitivo` (`olb_aperitivo`, $30) · `andrea_ask` (Andrea asks how Camille is riding and whether you'd ever let someone win; "Who's asking?" closes the con) · `andrea_big` (wd6 Night: the kiss at the cove at dusk; an overnight at spark 55+) · `andrea_last` (wd7 Night) |
| **Endings** | The five above |

#### Aurelio Venturi (`aurelio`), the wire

| | |
|---|---|
| **Age, gender** | 61, man. Never romanceable (he'd hold the money). `dz` cold. |
| **Role** | A visiting shipping heir; Boyd's European partner. Has bet on Camille. |
| **Schedule** | `["lantern",17,27,{wd:[5]}]` (the party, Evening and Night) · `["tender",12,16,{}]` |
| **Look** | Silver hair swept back, tanned olive skin, a long elegant face, a navy cashmere sweater over the shoulders, a white shirt, loafers, a signet ring with no crest. |
| **Voice** | Elegant, amused, paternal; talks about ships as if they were racehorses; never says "throw", says "a more interesting result". (A visiting heir who happens to be Italian, not an Italian type: no mob, family-honour or opera shorthand; a sensitivity read before he ships, 7.3.) |
| **What you learn** | 30: he inherited ships he has never set foot on; 50: he met Boyd at an offshore race in Key West in 1985 (the one Hap won and Rafael lost); 70: he is lonely, and Andrea is the only family who still calls. |
| **Ties** | Boyd 3 · Teo 2 · Andrea 3 · Vos 2 · Nico 1 |
| **Race reactions** | Every result is a price: "A more interesting result than I expected." Your win after taking his money: silence, and a yacht leaving the gulf. |
| **Beats** | `olb_tender` · `olb_party` · Nico's ask (3.2 #9) |
| **Endings** | Falls with Boyd (a news line) · untouched (a yacht leaving the gulf) |

#### Marta Fois (`marta`), the helper

| | |
|---|---|
| **Age, gender** | 27, woman. Not romanceable (crew). `dz` thrill. |
| **Role** | A superyacht stewardess, sharp and broke, who wants onto your crew. |
| **Schedule** | `["quay",13,17,{wd:[2,3,4,5,6], when:{flag:"olb_marta_trial"}}]` · `["corso",18,23,{}]` |
| **Look** | Dark hair in a high ponytail, olive skin, sharp dark eyes, a crew polo with no logo, white shorts, deck shoes, a phone in a waterproof case on a lanyard. |
| **Voice** | Sharp, funny, four languages, no patience for rich people's nonsense; Efisio's cousin. |
| **What you learn** | 30: she grew up watching the yachts from the ferry terminal; 50: a charter owes her three months' tips; 70: she keeps a list of every boat that meets another boat at night. |
| **Ties** | Efisio 2 · Bastianu 1 · Marlo 1 (yacht crews know each other) |
| **Race reactions** | Win: champagne lifted from somebody's yacht. Back: "Respectable. Boring." DNF: she has the ice ready. |
| **Beats** | `olb_marta` (Story 3) · `olb_oneam` (twist) · `marta_join` (wd7 Night: the offer, if earned: the card) |
| **Endings** | Your road holder for the rest of the season (the card) · back on the yachts, with a reference from you |

#### Margaux Fenn (`margaux`), cameo

**Margaux Fenn**, 45, woman, an invented television chef with a yacht-cooking show; one panel, an Evening conversation in the *Lantern* party hub (**R5 wd5 Evening**, `olb_party`). **Look:** a silver-blonde crop, light skin, a white chef's jacket with no logo, a gold chain. **Voice:** "Taste this. No, *taste* it." **Beat:** she names a dish after you on the spot ("the holeshot"): a photo is followers +5,000. Not a lookalike of anyone.

---

### 5.6 Győr (`gyr`), round 6: "Thunderhead"

| | |
|---|---|
| **Dates** | Mon 12 – Sun 18 Jul 2027 |
| **Course** | `quarry`, 3 laps: a flat quarry lake at Győrzámoly, chop .05; the **storm** variant (chop .6) |
| **Trophy** | The **Rába Cup** |
| **World line** | Present-day Győr and Győrzámoly, Hungary: baroque pastel façades with corner balconies, the cathedral hill where the rivers meet, a clear-green quarry lake with lawns, parasols and a lángos stand, poplar windbreaks, sunflower and maize plains, summer thunderheads building over the fields. |
| **Accent** | Sunflower `#f4c430` |
| **Allow** | Győr, Győrzámoly, Hungary, the Danube, the Mosoni-Duna, the Rába, the Szigetköz |
| **Deny** | Every real factory, employer, hotel and the real event's name; the dam dispute (background only) |
| **Lodging** | The three tiers |
| **Romance limit** | Normal. **Varga Lili** (21) is never in any romance, nightlife, betting or crime beat; her scenes are daytime, at the lake or the stand. |

**Care notes.** **Don't clink beer glasses**: a comic first-night beat tied to the generals executed in 1849, never a sneer. **Surnames come first**: Szalai Gergő is Gergő to his friends, "Szalai" on a results sheet. The Danube dam dispute is background only. Guest workers at the factory are written carefully, as colleagues. Lili is the U23 class's star, a 21-year-old woman; she is written as the adult she is, and still no scene puts her near the bar, the book or a romance. Words: szia, köszönöm, egészségedre (cheers), checked by a speaker.

**Places**

| Id | Name, kind, roles | Hours | By day | By night | What you can do |
|---|---|---|---|---|---|
| `zamoly` | **Zámoly Beach paddock** at the quarry lake (venue) · `pits`, `beach` | 06:00–21:00 | Canopies on lawns by clear-green water, parasols, poplars along the far bank, a gravel beach | Paddock lights reflected flat in the lake, a thunderhead lit from inside far off | Practice (Ride XP +10) |
| `langos` | **Erzsi's lángos stand** on the lawn · `eat`, `party` | 09:00–01:00 | A wooden stand with a striped awning, picnic tables, a smell you can see | String lights over the lawn, a small stage for the lakeside party | Lángos ($5, energy +15); the lakeside show (tap game, wd6 Night) |
| `oldtown` | **The baroque old town** · (none) | Always | Pastel façades with corner balconies, a cobbled square, the cathedral hill | Lamplit cobbles, a church floodlit | The date plan `gyr_oldtown` |
| `bridge` | **The confluence by the bridge** · `water` | 06:00–22:00 | Where the rivers meet under a steel bridge; stone quays; green water swirling | The bridge's lamps on moving water | Freestyle watching (mood +5) |
| `paddockbar` | **Kozma's paddock bar**, a container bar on the lawn · `bar` | 16:00–02:00 | (evening only) | A shipping-container bar with a fold-down counter, football on a screen (no readable graphics), beer in plastic cups | Drinks (Hungover rules); Kozma's slips |
| `factory` | **Gergő's factory gate** · `work` | Always | A long grey factory wall, a turnstile gate, bicycles chained in rows, a bus shelter | Shift-change floodlights, the gate's yellow light | Go with Gergő to his foreman (the story) |

**The week**

| Day | Morning | Afternoon | Evening | Night |
|---|---|---|---|---|
| 1 Mon | **Arrival: Gergő can't get Friday off** | **Ride the course** (glass) | Free (Alex measuring the sky at the paddock) | Free (**the first night: nobody clinks**) |
| 2 Tue | **Dawn ride** | Free (Lili asks for help; Camille on the lawn) | Free (the old town) | Free (a Miami call; Vale's group `vale_r6`, `vale_clause` or `vale_call_r6`, is one) |
| 3 Wed | Free | **The story turns: Lili's dawn session, or Gergő's foreman** | Free (Rory's offer from Marisa) | Free |
| 4 Thu | Lili's session or the foreman (as chosen) | **The duel: match race vs Gergő** | Free (Nour in the uplink truck) | **The twist: VOS bounces; Kozma's slips** |
| 5 Fri | **Riders' meeting and tech** | **Practice and qualifying** | **Sponsor hospitality** | **The set piece: the storm hold in your container (`box`): pick a side** |
| 6 Sat | **Pre-race beat**: Lili's U23 race | **Moto 1, the pits** | **Press scrum** | Free: Saturday night (the lakeside show; Rory in the rain, `rory_storm`) |
| 7 Sun | **Race morning: the storm call** | **Moto 2** (storm or calm, by the call), **the Rába Cup, press, standings** | **The resolution** (Nico's `nico_proud` is its part) | Last night (Nour's wrap at the team hotel, `nour_wrap`) |

**The story**

| Beat | Owner | When | What happens | Choices and effects |
|---|---|---|---|---|
| **Arrival** `gyr_shift` | Gergő (hero) | wd1 Morning, `zamoly` | Gergő, in factory overalls tied at the waist after a night shift, asks the paddock if anyone knows how to get a foreman to give a man Friday off. | Promise to help (`gyr_gergo_help`) · Laugh (bond -2) |
| **First night** `gyr_clink` | Erzsi (keeper) | wd1 Night (free), `paddockbar` | You raise a glass to clink; the whole bar goes quiet; Erzsi explains 1849 to you as if to a slow nephew. | Apologise (bond +4, mood +3) · Ask for the whole story (Erzsi bond +6) |
| **Story 1** `gyr_lili` | Lili (helper) | wd2 Afternoon, `zamoly` | Lili asks you to help her with starts: her father (in her words only) says she's slow off the line. | Agree to Thursday dawn (`gyr_lili_help`) · Give her a tip now (bond +4) |
| **Story 2** `gyr_choice` | Erzsi | **wd3 Afternoon (fixed)**, `langos` | **Two obligations, the same Thursday morning:** Lili's dawn start session, or going with Gergő to his foreman to argue for his Friday. | Lili (`gyr_lili_coach`: her Saturday race is rolled with +15%; Lili bond +10) · Gergő (`gyr_gergo_foreman`: Charm odds; if it works he rides Friday's practice and the duel is fair: bond +10; if not, pay his lost shift, $300 clean) |
| **Story 3** `gyr_oldtown` | Alex (heart) | wd2 Evening, `oldtown` | Alex walks you through the old town, explaining the clouds. | Alex met; date plan possible |
| **Duel** `gyr_gergo` | Gergő | **wd4 Afternoon (fixed)**, `zamoly` | A one-lap match race on glass. Stake: the loser buys lángos for the paddock. | Win: bond +4. Lose: bond +8 |
| **Twist** `gyr_bounce` | Kozma (wire) | **wd4 Night (fixed)**, `paddockbar` | Your phone: VOS's payment bounced (if signed), and Nadège's message about her bond. Kozma slides a betting slip across the counter with your name on it: Teo's book, taken in his bar. | Ask for the slips (Kozma: "Everything has a price."; `gyr_card_slips` for $2,000 dirty, or by Kozma's trust 50+) · Leave (nothing) |
| **Set piece** `gyr_storm` | (the season) | **wd5 Night (fixed)**, `box` storm variant (your container; there is no hauler abroad, C18) | **The storm hold: pick a side** (2.7). Hail on the roof; Rory on the cooler; the phone ringing: Brito, Kerr, Boyd; Teo at the ramp, soaked, asking to come in; and Rory, finally: "What do you actually want?" Camille shelters here too if you're Seeing (a witness). | `tr_side_brito` · `tr_side_kerr` · `tr_side_boyd` · `tr_side_teo` · `tr_side_none` · or decide later (by Toba) |
| **The call** `gyr_call` | (the riders) | **wd7 Morning (fixed)**, `meeting` | A thunderstorm is building for moto 2. The riders vote: race on schedule into it, or wait for the cell to pass. | **Push** (`gyr_push`: moto 2 runs the storm variant, chop .6; sponsor mood +3; Camille's water) · **Safety** (`gyr_safe`: moto 2 runs after the cell, chop .3; every rider's respect +2 for you, Rory bond +4) |
| **Resolution** `gyr_res` | Erzsi writes; Gergő, Alex, Lili each a line; Nico's `nico_proud` (3.2 #10) is its **part** | **wd7 Evening**, `langos` | The storm call, Lili's Saturday race, Gergő's Friday; then Nico and his father's call (or no call). | See the band table; the one choice set is Nico's (3.2 #10) |

**Resolution by band**

| Band | You ahead of Nico (his flat-water round) | Nico ahead of you |
|---|---|---|
| Win | Erzsi gives you lángos for life; Gergő drinks to you (no clinking) | — |
| Podium | Lili wants your autograph on her helmet | Rafael's proud call (3.2 #10) |
| Points | Gergő: "Me too. Every week." | the same |
| Back | Erzsi: "The lake is flat. People aren't." | the same |
| DNF | In the storm variant: Alex was right about the cell; Alex brings a towel | the same |

Camille's lines: flat water, Camille's weak round; the storm call changes that (Camille ahead in `gyr_push`: "Finally, water.").

**The heart: Alex's five endings**

| Ending | When | What it is |
|---|---|---|
| **A clean fling** | Honest | A storm watched from the car roof in a sunflower field; Alex gives you a printed forecast. (`gyr_alex_memory`) |
| **Heartbreak** | A lie, or Alex chose the next storm | Alex drives off after a thunderhead on Sunday morning and doesn't come back. |
| **Follows you** | Bond 50+, spark 60+, you asked | Alex chases the season's weather from your paddock (`trav`) |
| **See you at Havasu** | Promised | `hv_alex`: and the forecast card, too |
| **It was a con** | Alex kept asking which setup you'd run if it rained, and you never asked why | Alex sells hyperlocal forecasts to Kozma's book (`gyr_alex_con`); the card is lost |

**The card for Havasu:** **Ally Alex** (`gyr_card_alex`): Alex's forecast of the hour the Havasu wind comes (setup +0.01 in the final). Earned with Alex's bond 40+ and not the con. **Or evidence**: Kozma's betting slips (`gyr_card_slips`).

**Street encounters**

| Id | What happens | Choices |
|---|---|---|
| `gyr_st_sunflower` | A field of sunflowers all facing the same way, a storm behind them. | Stop and look (mood +5) · Post it (followers +800) |
| `gyr_st_bike` | A paddock of bicycles at the factory gate; Gergő's has a ski sticker. | — (mood +2) |
| `gyr_st_bath` | Erzsi insists you try the thermal baths in town (a day pass). | Go (energy +20, Fit XP +5) |
| `gyr_st_bridge` | Freestyle riders flip under the bridge at the confluence. | Watch (mood +5) · Try one (Ride XP +5, a dunk) |

**The locals**

#### Szalai Gergő (`gergo`), the hero

| | |
|---|---|
| **Age, gender** | 28, man. Not romanceable. `dz` proud. |
| **Role** | A factory-shift racer who can't get Friday off. |
| **Schedule** | `["factory",22,30,{wd:[1,2,3]}]` (night shifts) · `["zamoly",7,13,{}]` · `["langos",18,21,{}]` (afternoons he sleeps: unavailable at 13:00) |
| **Look** | Stocky, pale skin with a sunburnt neck, buzzed fair hair, tired blue eyes, factory overalls tied at the waist over a grey tee, steel-toed boots at the lake. |
| **Voice** | Tired, stubborn, deadpan, few words; a Hungarian curse when the ski misbehaves (checked). |
| **What you learn** | 30: he works nights to pay for the ski; 50: one more missed shift and he's out; 70: his father worked the same line thirty years, and Gergő promised his mother he'd be the one who got out. |
| **Ties** | Erzsi 2 · Lili 1 · Kozma 1 |
| **Race reactions** | Win: a nod and a lángos. Back: "Me too. Every week." DNF: helps Rory load without a word. |
| **Beats** | `gyr_shift` · `gyr_choice` (the foreman) · `gyr_gergo` (duel) |
| **Endings** | A part-time contract and a sponsor (if you helped) · still on nights · at Havasu as a privateer |

#### Tóth Erzsi (`erzsi`), the keeper

| | |
|---|---|
| **Age, gender** | 60, woman. Not romanceable. `dz` fear. |
| **Role** | Runs the lángos stand on the lawn; feeds the paddock; tells everyone's business. |
| **Schedule** | `["paddockbar",22,23,{wd:[1]}]` (the first night, to watch the foreigners clink) · `["langos",8,25,{}]` |
| **Look** | Round, rosy pale skin, a flowered headscarf, a striped apron over a cotton dress, flour on her forearms, sharp blue eyes. |
| **Voice** | Maternal, nosy, funny; feeds you before you answer; tells the 1849 story with relish. |
| **What you learn** | 30: she's run the stand since 1991; 50: her son works in Germany and calls on Sundays; 70: she was a junior swimming champion in 1980 and still swims the lake at six every morning. |
| **Ties** | Lili 2 · Gergő 2 · Alex 1 · Kozma 1 (she disapproves) |
| **Race reactions** | Win: lángos for life. Podium: lángos for the week. DNF: soup, brought to your container. Hard crash: she cries and then shouts at Rory. |
| **Beats** | `gyr_clink` · `gyr_choice` · `gyr_res` (resolution) · the lakeside party host (wd6 Night) |
| **Endings** | A postcard of the lake at six in the morning |

#### Molnár Alex (`alex`) ♥, the heart

| | |
|---|---|
| **Age** | 32 |
| **Castings** | Two. **Man** (designed) and **woman**. Tokens. |
| **Romance** | ♥ `style` avoidant · `dz` thrill · `tones` love wild, honest; hate sweet · `sp0` 5 · overnight `when`: only after a storm |
| **Role** | A storm-chasing meteorologist who works the race's weather desk. |
| **Schedule** | `["oldtown",18,23,{wd:[2,3]}]` · `["zamoly",8,17,{}]` · (storm days: in a car on the plains, phone only) |
| **Look** | Man: lean, pale skin with freckles, curly brown hair, a short beard. Woman: lean, pale skin with freckles, curly brown hair tied up. Both: a rain shell, a lanyard of weather-station keys, a tablet with radar on it, hazel eyes always on the sky. |
| **Voice** | Fast, nerdy, thrilled by weather; talks about clouds like people; honest; hates fuss. |
| **What you learn** | 30: Alex has chased storms across the plains since sixteen; 50: Alex was offered a research post in Norway and turned it down to stay near storms; 70: Alex's father was a sailor lost to a summer squall on the Balaton (a lake, not this one), and every chase is a conversation with him. |
| **Ties** | Erzsi 1 · Kozma 1 (the con) |
| **Race reactions** | Win: spark +10; "The cell held off for you. You're welcome." |
| **Beats** | `gyr_oldtown` · `alex_d_storm` (date plan `gyr_storm`, free, Evening: chase a thunderhead across the plains in Alex's car; `adr`; spark +8) · `alex_d_oldtown` (`gyr_oldtown`, $30) · `alex_rain` (Alex asks which setup you'll run if it rains; "Who's it for?" closes the con) · `alex_big` (wd5 or wd6 Night, after the storm: the kiss in the rain; an overnight at spark 55+) · `alex_last` (wd7 Night) |
| **Endings** | The five above |

#### Kozma Bence (`bence`), the wire

| | |
|---|---|
| **Age, gender** | 40, man. Not romanceable. `dz` cold. |
| **Role** | Runs the paddock bar and takes bets for Teo. |
| **Schedule** | `["paddockbar",15,27,{}]` |
| **Look** | Broad, pale skin, a shaved head, tattooed forearms, a black shirt, a bar towel on the shoulder, a bad knee. |
| **Voice** | Genial, cynical, football-obsessed; everything has a price. |
| **What you learn** | 30: a semi-pro footballer until his knee; 50: he owes Teo for the bar's fit-out; 70: he keeps every slip, to sell to whoever pays most. |
| **Ties** | Teo 2 · Alex 1 · Erzsi 1 |
| **Race reactions** | "Your odds were good. For me." (Whatever the band.) |
| **Beats** | `gyr_clink` (the bar) · `gyr_bounce` (twist) |
| **Endings** | Sells the slips to Brito or Kerr (if your side asked) · keeps pouring |

#### Varga Lili (`lili`), the helper

| | |
|---|---|
| **Age, gender** | **21**, woman. **Never** romanceable, flirted with, or placed near nightlife, betting or crime. `dz` fear. |
| **Role** | The star of the U23 class, racing on her family's money with her father as her team manager, and he pushes too hard (he appears only in her words). |
| **Schedule** | `["langos",12,14,{}]` (lunch at Erzsi's) · `["zamoly",7,18,{}]` |
| **Look** (portrait prompt) | "Varga Lili, an invented **21-year-old woman**, a professional athlete": strong shoulders, fair skin, fair hair in a tight low bun, a team jacket with blank panels over a race top, a race number pinned on, an adult competitor's steady, determined face. |
| **Voice** | Earnest, fierce, funny, nervous; English from videos; says "okay okay okay" before a start. |
| **What you learn** | 30: she started racing at nine; 50: her father sold his car for her first ski; 70: she has a place to study engineering in the autumn and hasn't told him she might stop racing. |
| **Ties** | Erzsi 2 · Gergő 1 |
| **Race reactions** | Win: asks you to sign her helmet. Podium: copies your start. Hard crash: frightened; asks Rory if you're all right, twice. |
| **Beats** | `gyr_lili` · `gyr_choice` (her session) · `lili_race` (wd6 Morning: her U23 race; your advice or your hand on her stern at the start; her result is rolled from her rating plus your help) · `lili_after` (wd7 Afternoon: "Should I tell him?" Tell her to (bond +6) or to wait) |
| **Live lines** | Racing, starts, engineering, the lake and Erzsi's lángos only. The live-lines prompt **blocks** flirting, compliments on her looks, nightlife, drinking, betting and crime with her, and steers back to racing. |
| **Endings** | Wins the U23 title (a photo on your shelf) · studies engineering, races for fun |

---

### 5.7 Lake Toba (`tob`), round 7: "Ulos"

| | |
|---|---|
| **Dates** | Mon 9 – Sun 15 Aug 2027 |
| **Course** | `toba`, 3 laps: along the Balige shore; chop .75 with a short swell period; worst after 14:00 |
| **Trophy** | The **Caldera Cup** |
| **World line** | Present-day Balige on the southern shore of Lake Toba, North Sumatra, Indonesia: a vast volcanic lake about 900 metres up, steep green-gold caldera walls with pine, rice terraces, Batak houses with saddle-shaped roofs carved in red, white and black, family tombs topped with Batak roofs standing in the fields, white church steeples, painted double-deck wooden ferries at a pier, morning mist, a hard afternoon wind. |
| **Accent** | Ulos red `#8b1e2d` |
| **Allow** | Lake Toba, Balige, Samosir, North Sumatra, Sumatra, Indonesia |
| **Deny** | Every real company (fish farms, pulp mills), the real event's name, real officials and ministers, real churches and their names |
| **Lodging** | The three tiers |
| **Romance limit** | **Restraint week** (C7): **a kiss by the lake at most**, with anyone. No overnights. |

**Care notes.** **Toba Batak are mostly Protestant Christians** in a mostly Muslim country: church, choir and hymn are part of the town, written with respect. **Ulos and marga are living, sacred institutions**: no costumes; **the ulos is never a towel, a flag, a bow decoration or a joke**; an honorary marga is given by a family, never bought, and the name itself is checked by a Batak reader before it ships. **No cannibal tourist tropes. No dog-meat shock or comedy.** **The June 2018 ferry sinking is off limits, and so is anything near it**: the ferries are background, and no scene puts anyone in danger on a ferry or near one. The fish-cage and pulp-mill conflicts are live: **every company is invented**, and the village's view and Pak Hendra's are both given a fair voice. Indonesia's criminal code criminalises sex outside marriage on a family complaint: hence the restraint. **No drugs or smuggling.** Palm wine is traditional at the stall: Hungover rules apply, and no romance follows drinking. Words: Horas! (the Batak greeting), mauliate (thank you, Batak Toba), terima kasih (Indonesian), checked by a Batak reader.

**Places**

| Id | Name, kind, roles | Hours | By day | By night | What you can do |
|---|---|---|---|---|---|
| `balige` | The **Balige shore paddock** (venue) · `pits` | 06:00–20:00 | Canopies on a grassy shore, the lake vast and silver at dawn, caldera walls across it, a church steeple behind | Paddock lights on the grass, the lake black, Samosir's few lights across the water | Practice (Ride XP +10; the afternoon wind: rough) |
| `ruthhouse` | **Ompung Ruth's house** · (none) | 07:00–19:00 | A Batak house with a soaring saddle roof carved red, white and black, a loom on the porch, chickens, a rice field beyond | (day only) | Sit with Ruth at the loom (mood +8; Ruth bond +4) |
| `palmwine` | **The palm-wine stall** on the shore road · `eat`, `bar`, `party` | 16:00–01:00 | (evening only) | A wooden stall under a tin roof, benches, a guitar on a nail, bamboo cups, a single bulb | Grilled fish and rice ($6, energy +15); the set piece (you sing) |
| `cages` | **Pak Hendra's fish cages** at dawn · `work`, `water` | 05:00–17:00 | Square floating cages in rows on misty water, a wooden walkway, feed sacks, the caldera wall behind | (day only) | Dian's dawn shoot; Hendra's tour |
| `shore` | **The lakeshore by the old ferry pier** · `beach` | Always | A grassy shore, fishing canoes pulled up, a painted wooden ferry moored far off (background only) | The pier's single lamp, the lake still, stars over the caldera | Walk (mood +5); the date plan `tob_shore` |
| `church` | **A hillside church** · (none) | 06:00–20:00 | A white church with a tall steeple on a green hill, the lake below, family tombs with Batak roofs in the fields | The steeple floodlit, choir practice through the open doors | Sunday service, listening (mood +8); Togar's choir |

**The week**

| Day | Morning | Afternoon | Evening | Night |
|---|---|---|---|---|
| 1 Mon | **Arrival: the opening, and Ompung Ruth's ulos** | **Ride the course** (the afternoon pounding) | Free (Dian at the cages at sunset; Poltak: "What's your marga?") | Free (Boyd's last ask arrives by text) |
| 2 Tue | **Dawn ride** (mist and glass) | Free (Ruth's house and the loom) | Free | **The raid on Vos's tower** (by phone) |
| 3 Wed | Free | **The story turns: the cages** | Free (Ari's call, if the dark moment fires) | Free (Quinn's villain) |
| 4 Thu | Dian's dawn shoot at the cages, if chosen | **The duel: match race vs Togar** | Free (Vale's call, `vale_call_r7` or `vale_call_r7b`) | **The twist: Dian's photographs of Teo paying Nico** |
| 5 Fri | **Riders' meeting and tech** | **Practice and qualifying** | **Sponsor hospitality** (Pak Hendra hosts) | **The set piece: the palm-wine stall** |
| 6 Sat | **Pre-race beat** (the ulos on your toolbox) | **Moto 1** (the gust; **the ulos tears**), **the pits** (`tob_tear`, with Camille's med tent as its part and the weekend's one visitor) | **Press scrum** (what you say about the cages; Nour a face chip only in `tob_press`) | Free: Saturday night (Nico by the lake, `nico_lake`; Rory and the canopy, `rory_canopy`; Dian by the lake) |
| 7 Sun | **Race morning** (church bells; the shore shouting your marga, if adopted) | **Moto 2, the Caldera Cup, press, standings** | **The resolution** (the ulos) | Last night; fly home (Marisa's lead-ride offer if top 3) |

**The story**

| Beat | Owner | When | What happens | Choices and effects |
|---|---|---|---|---|
| **Arrival** `tob_ulos` | Ruth (keeper), with Togar | **wd1 Morning (fixed)**, `balige` | At the opening, an old weaver walks out of the crowd and drapes her own ulos over your shoulders. Togar, translating: "It's a blessing. It's hers. It means she's taking care of you." | Receive it with both hands and bow your head (Ruth bond +10, `tob_ulos_given`) · Ask Togar what to do (Togar bond +4; you do it right) |
| **Story 1** `tob_marga` | Poltak (helper) | wd1 Evening, `palmwine` | "What's your marga?" Poltak maps you into the web of everyone you've met: the riders, the weaver, Togar's family. | Play along (Poltak bond +6; `tob_marga_map`) · "I don't have one." ("Not yet.") |
| **Story 2** `tob_cages` | Pak Hendra (wire) and Dian (heart) | **wd3 Afternoon (fixed)**, `cages` | Pak Hendra wants the riders to back moving the course away from his cages and offers "a small appearance fee" to any rider who says on camera that the cages are fine. The village, through Ruth and Togar, says the cages are killing the lake. The organiser wants nobody talking to the press. **Two obligations:** Hendra's lunch, or Dian's dawn shoot at the cages tomorrow with you as witness. | Hendra's lunch (+$1,000 clean if you take the fee, `tob_fee`; Ruth trust -20; Dian cold) · Dian's shoot (`tob_witness`; Dian bond +10; Hendra cold) · Neither |
| **Story 3** `tob_loom` | Ruth | wd2 Afternoon, `ruthhouse` | Ruth at the loom. She shows you the pattern of the ulos she gave you, with Poltak translating. | Bond +6; at trust 50 reveal 2 |
| **Duel** `tob_togar` | Togar (hero) | **wd4 Afternoon (fixed)**, `balige` | A one-lap match race in the afternoon wind against Togar. The stake: the loser sings at the palm-wine stall on Friday (you'll sing anyway). | Win: Togar bond +4. Lose: bond +8 |
| **Twist** `tob_photos` | Dian | **wd4 Night (fixed)**, `shore` | Dian shows you photographs from the paddock's edge: Teo handing Nico an envelope. "Is this what I think it is?" | Ask for copies (`tob_card_photos`, at Dian's trust 50+) · Ask Dian to hold them (Dian trust -5; she agrees) · "It's nothing." (`lie`) |
| **Set piece** `tob_sing` | Togar, Poltak | **wd5 Night (fixed)**, `palmwine` | **You can't leave until you sing.** Togar's guitar, the whole stall in harmony, palm wine in bamboo cups. The tap game, for the table: bond, no pay. | Each local bond +4 on a good song; a bad one, bond +6 (they love you for it). Drink with the table (energy -10 on Saturday) or take sweet tea (`tob_sober`) |
| **The tear** `tob_tear` | Rory's writer hosts; Camille's `camille_medtent` (3.1 #10) is its **part** | **wd6 Afternoon (fixed)**, pits, then `medtent`: the between-motos seam, and Camille is its one visitor (no other visitor plays at Toba) | In moto 1's gust, your canopy collapses and the ulos, folded on the toolbox, tears on the frame. Then the med tent: Camille. | The ulos leads to the resolution. The one choice set is Camille's (3.1 #10) |
| **Press** `tob_press` | Dian | **wd6 Evening (fixed)** | The question about the cages. | Back the village (`tob_spoke`: Dian's story runs; Hendra's hospitality ends; Ruth trust +10) · Back Hendra (`tob_fee` if not already) · "I'm here to race." |
| **Resolution** `tob_res` | Ruth writes; Togar, Dian, Poltak, Hendra each a line | **wd7 Evening**, `ruthhouse` | **How you honour the ulos**, and what you said about the cages. | Take it to Ruth and ask her to show you how to mend it (`tob_mended`: the marga card if Ruth's bond is 30+) · Return it with an apology (Ruth trust +5) · Buy a new one at a shop (Ruth trust -20: "This is not a shirt.") |

**Resolution by band** (Nico's rough-water test is the axis)

| Band | You ahead of Nico | Nico ahead of you |
|---|---|---|
| Win | Ruth's family sings on the shore; your adopted marga is shouted (with `tob_mended` or `tob_ulos_given` and Ruth bond 30+) | — (with `nico_lesson`, Nico's win here is his first in big water, and he finds you to say so) |
| Podium | Togar carries you on his shoulders | Nico rode the back of the waves; if `nico_lesson`, he raises his hand toward you from the podium |
| Points | Poltak: "Your family is proud anyway." | the same |
| Back | Ruth mends the ulos herself and gives it back: "Next time." | the same |
| DNF | Dian photographs Rory carrying you up the shore (with consent) | the same |

Camille's lines: the med tent (3.1 #10). Camille in moto 2 (if form -0.02): the result scene notes Camille "rode the last lap standing up".

**The heart: Dian's five endings** (restraint: a kiss by the lake at most)

| Ending | When | What it is |
|---|---|---|
| **A clean fling** | Honest | Dawn at the rice terraces on Dian's motorbike; one kiss by the lake on the last night. A print of a photo of the caldera in the mail. (`tob_dian_memory`) |
| **Heartbreak** | A lie, or you took Hendra's fee | Dian's story runs, and your quote is the one on the wrong side. |
| **Follows you** | Bond 35+, spark 60+, you asked | Dian's next assignment is the home round in Miami (`trav`) |
| **See you at Havasu** | Promised | `hv_dian` |
| **It was a con** | You posed at Hendra's hospitality "for balance" and never asked whose assignment it was | Dian was on Hendra's PR budget; the photo runs in his advertisement (`tob_dian_con`); the village sees you endorsing the cages (Ruth trust -20; the marga card is lost) |

**The card for Havasu:** **Evidence** (`tob_card_photos`): Dian's photographs of Teo paying Nico. **Or ally** (`tob_card_marga`): your adopted marga name shouted from the Havasu shore by Togar (who comes, if you help with his freight) and the Batak riders in the field's crews (mood +20 on race morning). Earned with `tob_mended` and Ruth's bond 30+.

**Street encounters**

| Id | What happens | Choices |
|---|---|---|
| `tob_st_choir` | Choir practice spills out of the hillside church at dusk. | Stop and listen (mood +8) |
| `tob_st_horas` | Every rider on the shore road shouts "Horas!" at your crew's pickup on the way to the paddock. | Shout it back (mood +5) |
| `tob_st_tomb` | A family tomb with a carved Batak roof in a rice field; a family is tending it. | Nod and pass respectfully (mood +3) · Ask Poltak to explain (Poltak bond +3) |
| `tob_st_mist` | Mist so thick at dawn you can't see the first buoy. Rory: "Nope." | Wait (energy +5) |
| `tob_st_fish` | Grilled lake fish at a roadside stall; the cook asks where you're from. | Talk (mood +5) |

**The locals**

#### Togar Simanjuntak (`togar`), the hero

| | |
|---|---|
| **Age, gender** | 27, man. Not romanceable. `dz` thrill. |
| **Role** | A support-class rider who crosses from Samosir every morning; a tenor in his family church choir. (The marga is real and common; the person is invented. A Batak reader checks every line.) |
| **Schedule** | `["church",8,11,{wd:[7]}]` · `["balige",7,18,{}]` · `["palmwine",18,24,{}]` |
| **Look** | Broad, brown skin, a wide grin, short black hair, a rain jacket over a race bib, a small cross on a cord. |
| **Voice** | Loud, joyful, a born singer; "Horas!"; translates for everyone and editorialises. |
| **What you learn** | 30: he crosses the lake at five every morning in his uncle's boat; 50: the choir is his family's pride, and he sings the solo at Christmas; 70: he wants to race Havasu and can't afford the freight. |
| **Ties** | Ruth 2 · Poltak 2 · Dian 1 |
| **Race reactions** | Win: sings on the shore. Podium: carries you on his shoulders. DNF: sings anyway, slower. |
| **Beats** | `tob_ulos` (translating) · `tob_togar` (duel) · `tob_sing` (the set piece) · `togar_freight` (wd7, trust 70: help with his freight to Havasu, $1,500 clean: he comes, and the marga card is louder) |
| **Endings** | At Havasu, shouting your marga · singing at Christmas (a video in the epilogue) |

#### Ompung Ruth (`ruth`), the keeper

| | |
|---|---|
| **Age, gender** | 74, woman. Not romanceable. `dz` fear. |
| **Role** | The weaver who gives you her own ulos. "Ompung" means grandparent. |
| **Schedule** | `["church",8,11,{wd:[7]}]` · `["balige",8,11,{wd:[1]}]` (the opening) · `["ruthhouse",7,18,{}]` |
| **Look** | Small, brown skin deeply lined, white hair in a bun, a kebaya blouse and a sarong, an ulos over one shoulder, a wide, gap-toothed smile, strong weaver's hands. |
| **Voice** | Batak Toba and Indonesian, through Togar or Poltak; gentle authority; laughs at foreigners kindly; proverbs about thread and water. |
| **What you learn** | 30: sixty years at the loom; each ulos takes weeks; 50: the ulos she gave you was woven for her grandson in Jakarta, who doesn't come home; 70: she knows the cages are killing the lake, and her nephew works for Hendra. |
| **Ties** | Togar 2 · Poltak 2 · Hendra 1 (her nephew's boss) |
| **Race reactions** | Win: holds both your hands. Hard crash: prays at the church, and sends Togar with food. |
| **Beats** | `tob_ulos` · `tob_loom` · `tob_res` (resolution) |
| **Endings** | The mended ulos on your keepsake shelf · a Christmas card in Batak script that Poltak translates |

#### Dian Pratiwi (`dian`) ♥, the heart

| | |
|---|---|
| **Age** | 28 |
| **Castings** | Two. **Woman** (designed) and **man**. Tokens. |
| **Romance** | ♥ `style` volatile · `dz` thrill · `tones` love bold, honest; hate cool · `sp0` 5 · restraint week: a kiss by the lake at most |
| **Role** | A Jakarta photojournalist, here for a sports story, after a different one. |
| **Schedule** | `["cages",5,9,{}]` · `["balige",9,17,{}]` · `["shore",18,21,{}]` |
| **Look** | Woman: light-brown skin, short hair, a silver ear cuff. Man: light-brown skin, short hair, a neat beard. Both: a camera on a worn strap, a field vest full of lens caps, cargo trousers, sandals, sharp dark eyes, a notebook in a back pocket. |
| **Voice** | Quick, angry at the right things, funny about editors; Indonesian and English; hates people who act cool about the lake. |
| **What you learn** | 30: Dian photographed last year's fish die-off and the story was killed; 50: the editor wants a sports story, not this one; 70: Dian will quit and go freelance if this story runs. |
| **Ties** | Togar 1 · Poltak 1 · Hendra 2 · Quinn 1 (they trade lenses and contempt for editors) |
| **Race reactions** | Win: spark +10; a photo of your face on the pontoon, which Dian never posts. |
| **Beats** | `tob_cages` · `dian_d_terraces` (date plan `tob_terraces`, $10, Morning: the rice terraces at dawn on Dian's motorbike) · `dian_d_shore` (`tob_shore`, free) · `tob_photos` (twist) · `dian_hendra` (Dian asks you to pose at Hendra's hospitality "for balance"; "Whose assignment is this?" closes the con) · `dian_kiss` (wd6 or wd7 Night: the kiss by the lake) |
| **Endings** | The five above |

#### Pak Hendra (`hendra`), the wire

| | |
|---|---|
| **Age, gender** | 55, man. Not romanceable. `dz` cold. |
| **Role** | Owner of an invented fish-farm company; wants the course moved from his cages; hosts the race's hospitality; offers riders a fee to say the cages are fine. Not a villain by background: a businessman afraid of his debts. |
| **Schedule** | `["balige",11,17,{wd:[5,6,7]}]` (race days) · `["cages",6,14,{}]` |
| **Look** | Heavy-set, brown skin, a neat moustache, a dark batik shirt, a gold ring, an expensive watch, a driver holding an umbrella out of frame. |
| **Voice** | Hearty, proud, defensive; talks jobs and families: "Four hundred people eat because of these cages." |
| **What you learn** | 30: four hundred people work his cages; 50: the company is in debt to a feed supplier who ships through Teo; 70: he knows the cages hurt the lake and is afraid to stop. |
| **Ties** | Dian 2 · Ruth 1 · Poltak 2 · Teo 1 |
| **Race reactions** | Win: wants a photo at his hospitality. Back: "The lake is difficult." |
| **Beats** | `tob_cages` · hospitality (wd5 Evening) · `hendra_after` (wd7: if you spoke for the village, he finds you: "You don't have to feed them. I do.") |
| **Endings** | Moves the cages (if the story ran and you spoke) · nothing changes |

#### Poltak (`poltak`), the helper

| | |
|---|---|
| **Age, gender** | 40, man. Not romanceable. `dz` thrill. |
| **Role** | The fixer who maps your marga; translates; knows everyone because he's related to everyone. |
| **Schedule** | `["balige",8,18,{}]` · `["palmwine",18,24,{}]` |
| **Look** | Wiry, brown skin, a quick smile, a cap, two phones, a lanyard of press passes for crews he's worked with (no readable text). |
| **Voice** | Charming, fast, jokes in three languages; "In Toba everyone is your cousin. Some are expensive cousins." |
| **What you learn** | 30: he has fixed for every foreign crew since 2023; 50: marga explained: why he's related to everyone; 70: he took Hendra's money to keep the press away from the cages, and regrets it. |
| **Ties** | Togar 2 · Ruth 2 · Hendra 2 · Dian 1 |
| **Race reactions** | Every band: "Your family is proud!" (The family is the marga he mapped.) |
| **Beats** | `tob_marga` · translating Ruth · `poltak_sorry` (wd7, trust 70: he tells Dian what he was paid to hide; Dian's story gets stronger) |
| **Endings** | Fixes for Quinn's next film · in trouble with Hendra |

---

### 5.8 Lake Havasu (`hav`), round 9: "The End of the Dock"

| | |
|---|---|
| **Dates** | Mon 4 – Sun 10 Oct 2027 |
| **Course** | `havasu`, 3 laps a moto: **morning glass** (chop .3) against **afternoon wind** (chop .8) |
| **Format** | **Four motos.** Thursday afternoon: **Crown motos 1 and 2** (no series points; afternoon wind). **Saturday morning: moto 3, on the morning glass** (the `am` variant, chop .3: Nico's water). **Sunday afternoon: moto 4**, in the wind. Round 9's series points come from motos 3 and 4. **The Desert Crown** goes to the best total over all four. **Plate One** goes to the series champion. They can go to different riders. **Grids:** Crown moto 1 by the series standings (qualifying hasn't happened yet); Crown moto 2 in moto 1's finishing order; **moto 3 by Friday's qualifying**; moto 4 in moto 3's finishing order. |
| **Trophy** | **The Desert Crown**; the **#1 plate** |
| **World line** | Present-day Lake Havasu City, Arizona: deep-blue water between brown and red desert mountains, an old stone bridge brought from London and rebuilt over a channel, small replica lighthouses along the shore, a hard white noon, long gold evenings, pits packed with trailers and canopies, a mussel-inspection line of trailers in the sun. |
| **Accent** | Desert copper `#c56a2d` |
| **Allow** | Lake Havasu City, Lake Havasu, Arizona, the Colorado River, the London Bridge (as a landmark), the Bridgewater Channel, the Island |
| **Deny** | The real venue's past and present names, the real event and its sanctioning body, the tribal casino across the lake, every real business |
| **Lodging** | The hauler, at Copper Cove |
| **Heat** | **Local heat** (resets when you leave) |
| **Romance limit** | **No new love interests**, and so no Havasu fling (0.4 #6). This is the reunion: everyone still in your story is here (the Far who promised, the follower, the Miami partner, the rivals). A romance already in your story may still move here, including one that a grand gesture unlocks this week (Quinn's burn). |

**Care notes.** Copper Cove is invented; any ownership story stays clearly fictional. **No invented tribal characters or villains.** The Colorado River's water cuts are real: written as factual background (Dutch). "Clean, drain, dry" and the free hot-water decontamination are real and written right.

**Places**

| Id | Name, kind, roles | Hours | By day | By night | What you can do |
|---|---|---|---|---|---|
| `coppercove` | **Copper Cove**, the paddock on the Island (venue) · `pits`, `beach`, `stay` | Always | Rows of trailers and canopies on sand, the course's buoys on blue water, red mountains behind | Canopy lights, the bridge lit to the north, generators humming | Practice (Ride XP +10) |
| `channel` | **The bridge and the channel** · `party`, `bar` | 10:00–03:00 | The old stone bridge over a narrow channel lined with palms and boats | The bridge lit gold, a freestyle stage on a barge, the channel crowded with boats and lights | The night freestyle show (the bag run); the bridge party (Saturday) |
| `decon` | **The decon line** · `work` | 06:00–20:00 | A line of trailers in the sun, a hot-water wash station, inspectors with clipboards | Floodlights on the wash bay | The inspection |
| `rvpark` | **Earl's RV** in a snowbird park · `eat` | 07:00–22:00 | A vintage RV under a palo verde, a folding table, a 1980s stand-up ski on a stand | A string of lights on the awning, a radio playing | Rebuild the vintage ski (Wrench XP +20); a potluck (energy +15) |
| `guideboat` | **Dutch's fishing boat** · `water` | 05:00–12:00 | An aluminium boat at dawn on glass, rods racked, the mountains doubled in the water | (day only) | The hour the wind comes (Dutch) |
| `enddock` | **The end of the dock** · `beach` | Always | A long wooden dock running out into blue water, a bench at the end | The dock's single light at the far end, the lake black, the bridge's glow | The End of the Dock (section 6) |

**The week**

| Day | Morning | Afternoon | Evening | Night |
|---|---|---|---|---|
| 1 Mon | **Arrival: the decon line** | **Ride the course** (the afternoon wind) | Free (the paddock fills; old faces) | Free |
| 2 Tue | **Dawn ride** (glass) | Free (Dutch: the hour the wind comes) | Free | Free (Boyd's houseboat) |
| 3 Wed | Free | **The story turns: Earl's vintage ski** | Free (arrivals from Miami and the towns) | Free |
| 4 Thu | **Earl's vintage lap at dawn** | **Crown motos 1 and 2** | Free (Quinn's fire barrel, `quinn_burn`, if it didn't happen at Toba; Nour's Crown call, `nour_crown`, a voice note at Night instead while `quinnhold`) | **The twist: Maribel flags a rival's rig** |
| 5 Fri | **Riders' meeting and tech** | **Practice and qualifying** (sets moto 3's grid) | **Sponsor hospitality** (Tamsin's party; the founder) | **The set piece: the bag run during the night freestyle show** (Nour's tile in the briefing, `nour_cams`, if she is loyal) |
| 6 Sat | **Pre-race beat**, then **moto 3 on the morning glass, the pits** | Free (the wind comes; the paddock hides under the canopies) | **Press scrum** (Nour's riser, `nour_mic`, fixed) | Free: Saturday night: **the bridge party** (Lux's stage) and every last conversation |
| 7 Sun | **Race morning** (team orders, if Northwake; the kiss for luck) | **Moto 4, the Desert Crown, Plate One, press, standings**, then **the walk along the shore** (`hav_shore`) | **The End of the Dock** | The last night of the season (nothing here can change the dock) |

**The story**

| Beat | Owner | When | What happens | Choices and effects |
|---|---|---|---|---|
| **Arrival** `hav_decon` | Maribel (wire) | wd1 Morning, `decon` | Your trailer through the mussel inspection: clean, drain, dry. Maribel finds a puddle in your hull from the Basin. | The hot-water wash (an hour; Maribel bond +4) · Argue (local heat +5) |
| **Story 1** `hav_wind` | Dutch (keeper) | wd2 Afternoon, `guideboat` | Dutch tells you the hour the wind comes on Sunday. (With `gyr_card_alex`, Alex's forecast agrees to the minute.) | `hav_wind_known`: setup +0.005 in moto 4 (inside the cap) |
| **Story 2** `hav_vintage` | Earl (hero) | **wd3 Afternoon (fixed)**, `rvpark` | Earl, 71, wants one lap in the vintage fest on a 1980s stand-up he can't finish rebuilding alone. **Two obligations:** Earl's rebuild, or Tamsin's walk-through of the night show's channel (where the bag run will be). | Earl (`hav_earl_ski`: Wrench XP +20, Earl bond +10) · Tamsin (`hav_walk`: the run's briefing shows the channel's dead spots: one fewer patrol at the bridge) |
| **Story 3** `boyd_houseboat` | Boyd (written in Miami's `boyd.json`) | wd2 Night, a rented houseboat off `channel` | Boyd lays out Friday night: the bag, the route under the bridge during the freestyle show, the buyer. Your side decides what you do with it. | — |
| **Duel** `hav_earl` | Earl | **wd4 Morning (fixed)**, `coppercove` at dawn | Earl's vintage lap. You ride beside him on glass at half speed while the paddock watches. | With `hav_earl_ski`: he finishes, and cries (bond +10, mood +10). Without: his ski dies at the second buoy and you tow him in (bond +6) |
| **Twist** `hav_flag` | Maribel | **wd4 Night (fixed)**, `decon` | Maribel flags a rival's rig with a wet hull, the night before the bag run: Camille's if Camille leads the Crown, otherwise Nico's. Somebody hosed it on purpose. She asks what you saw. | Tell the truth (you saw Boyd's man with a hose: evidence, case on Boyd; the rival's respect +10) · Cover for whoever did it · "Nothing." |
| **Set piece** `hav_bag` | (the season) | **wd5 Night (fixed)**, `channel` | **The bag run** during the night freestyle show under the bridge: a run in run mode, its patrols, launch and route set by your side and your cards (2.7, 2.8). Brito's sting, Kerr's wire, Boyd's delivery, Teo's route, or the bag and the dark. **On the water it is raced on the `havasu` course at night** (the run's night lighting), from the paddock toward the channel mouth; the bridge, the channel and the handoff under it are cutscene panels before and after, so no channel course is needed. **Part:** Nour's `nour_cams` (3.8 #12), an ally tile in the briefing (loyal only: one patrol off). | Result cards: **Made it · Lost them · Cargo gone · Pinched**. The freedom axis is decided here |
| **The walk** `hav_shore` | The head writer (section 6) | **wd7, after the standings** (the Sunday afternoon session's post-race seam, before the dock) | You walk from the podium along the shore toward the end of the dock. At most three stops, one or two panels each, in this order, each only if it applies: **Hap's call** (`hap_call`), **Quinn's last interview** (`quinn_finale`), **Yoyi's credit** (`yoyi_credit`, the grand gesture). Grand gestures here count toward the End of the Dock. (The rivals' respect gestures happen on the water and the podium, 3.1 #14.) | Each stop's own choice, if it has one |
| **Resolution** | Dutch writes the lake's lines; section 6 does the rest | **wd7 Evening** | The final standings, the two titles, and the End of the Dock. | Section 6 |

**Resolution by band** (the lake's verdict, from Dutch, before the dock)

| Band (moto 4 and the weekend) | Line direction |
|---|---|
| Plate One and the Crown | "Both. Huh. Don't get used to it." |
| Plate One, not the Crown | "One's the year. The other's a Sunday. Pick which you'll tell." |
| The Crown, not Plate One | "Which one counts? Ask me in ten years." |
| Neither, podium | "Wind came at two-fifteen. You knew. Good." |
| Neither, points or back | "The lake doesn't care. That's what I like about it." |
| DNF | "Dutch towed you in. He doesn't say anything all the way back." |

**The card at Havasu:** none. **Every card from the towns is played here** (2.8).

**Street encounters**

| Id | What happens | Choices |
|---|---|---|
| `hav_st_lighthouse` | A tiny replica lighthouse on the shore. Rory: "That's the cutest thing I've ever seen." | — (mood +3) |
| `hav_st_bridge` | Tourists photographing the bridge, amazed it's real. | Tell them the story (Charm XP +3) |
| `hav_st_poker` | The poker run: boats roaring between checkpoints for playing cards. | Watch (mood +5) |
| `hav_st_heat` | 90°F at noon in October; the paddock hides under canopies. | Drink water (energy +5) |

**The locals**

#### Earl Dockery (`earl`), the hero

| | |
|---|---|
| **Age, gender** | 71, man. Not romanceable. `dz` proud. |
| **Role** | A snowbird who raced stand-ups in the eighties and wants one vintage lap. |
| **Schedule** | `["coppercove",6,9,{wd:[4]}]` · `["rvpark",7,22,{}]` |
| **Look** | Lean, sun-spotted white skin, a white moustache, a trucker cap with no logo, a pearl-snap western shirt, jeans, white sneakers. |
| **Voice** | Cheerful, slow, Upper Midwest; tells the same three stories, beautifully. |
| **What you learn** | 30: he raced the first Desert Crown on this lake; 50: he sold his house to buy the RV and follow the races; 70: his doctor told him no more riding, and he's doing it anyway. |
| **Ties** | Dutch 2 · Tamsin 1 |
| **Race reactions** | Win: "Just like '86." Back: "Water was mean today." DNF: holds your stern while Rory looks. |
| **Beats** | `hav_vintage` · `hav_earl` |
| **Endings** | His lap on video, sent to you at Christmas |

#### Dutch Halvorsen (`dutch`), the keeper

| | |
|---|---|
| **Age, gender** | 66, man. Not romanceable. `dz` cold. |
| **Role** | A fishing guide who knows the hour the wind comes. |
| **Schedule** | `["coppercove",13,18,{wd:[4,6,7]}]` · `["guideboat",5,14,{}]` |
| **Look** | Weathered white skin, a grey beard, a wide-brim hat, sun sleeves, polarised glasses on a cord. |
| **Voice** | Laconic; the lake as a person; factual about the river's water cuts and worried about them. |
| **What you learn** | 30: forty years guiding on this lake; 50: the water cuts keep him up at night; 70: he has never been to the sea and is afraid of it. |
| **Ties** | Earl 2 · Maribel 1 · Tamsin 1 |
| **Race reactions** | The lake's verdict (the resolution table above). |
| **Beats** | `hav_wind` · the resolution lines |
| **Endings** | A photo of the lake at dawn |

#### Maribel Ochoa (`maribel`), the wire

| | |
|---|---|
| **Age, gender** | 39, woman. Not romanceable. `dz` proud. |
| **Role** | A decontamination inspector at the mussel line; flags a rival's rig on the night before the bag run. |
| **Schedule** | `["decon",20,24,{wd:[4]}]` · `["decon",6,20,{}]` |
| **Look** | Light-brown skin, black hair in a braid, a plain polo with no insignia, a sun hat, a clipboard, a hose wrench on her belt. |
| **Voice** | By the book, wry, proud of the lake. |
| **What you learn** | 30: she grew up on the river and has inspected forty thousand boats; 50: someone offered her money last year to wave a boat through, and she said no; 70: she knows who hosed the rig. |
| **Ties** | Tamsin 1 · Dutch 1 |
| **Race reactions** | Win: "Clean hull, clean race." Back: nothing; she's working. |
| **Beats** | `hav_decon` · `hav_flag` |
| **Endings** | Testifies (if your side asked) |

#### Tamsin Whitley (`tamsin`), the helper

| | |
|---|---|
| **Age, gender** | 48, woman. Not romanceable. `dz` proud. |
| **Role** | Runs the invented Copper Cove venue; controls the lights for the night freestyle show. |
| **Schedule** | `["channel",20,26,{wd:[5,6]}]` · `["coppercove",6,20,{}]` |
| **Look** | Tall, tanned white skin, a silver-blonde ponytail, a linen shirt, two radios on her belt, a straw hat. |
| **Voice** | Brisk, funny, a mother hen to racers; everything on two radios at once. |
| **What you learn** | 30: she's run Copper Cove for eleven years; 50: Boyd's people rented the houseboat slip beside the freestyle stage; 70: she'll kill the lights on the bridge if anyone's about to get hurt, whatever it costs her. |
| **Ties** | Earl 1 · Maribel 1 · Dutch 1 |
| **Race reactions** | Win: your photo at the gate by morning. DNF: on the radio to the rescue boat before you've surfaced. |
| **Beats** | `hav_vintage` (the walk-through) · `tamsin_lights` (wd5 Night, at Tamsin's trust 60+: she cuts the bridge lights at the moment you choose: one patrol loses you) |
| **Endings** | Next year's finals at Copper Cove, with your photo at the gate |

#### Kip Strand (`kip`), cameo

**Kip Strand**, 34, man, an invented tech founder at Tamsin's party (**R9 wd5 Evening**; one panel). **Look:** pale skin, a fleece vest over a hoodie, expensive sneakers, a smartwatch. **Voice:** "What if racing, but on-chain?" **Beat:** he offers to "disrupt" the sport; a photo is followers +5,000; Vos's name makes him leave quickly. Not a lookalike of anyone.

---

## 6. Endings and the epilogue

### 6.1 The four axes (GDD 10)

| Axis | Outcomes |
|---|---|
| **Titles** | Plate One and the Desert Crown: both, one, or neither, with your final place |
| **Love** | The End of the Dock (6.2): the person waiting, or Alone |
| **Money** | Rich ($150,000+, or a label or lead-ride deal), getting by, or ruined (the ski sold, Bay 7 gone) |
| **Freedom** | Free and clean · Witness (Brito) · Witness (task force) · Owned · Freight · Gone · Pinched |

**Named frames** (the ending card's title): **Plate One** (champion, clean and broke; Boyd's people want what's owed) · **Bought and Paid** (champion with the book behind you) · **Witness** · **Pinched** (*Wake Line*'s last episode is an interview room) · **Desert Crown** (the Worlds without the tour) · **The Long Way** (no title, but alive, free and maybe loved).

### 6.2 The End of the Dock (R9 wd7 Evening, `enddock`)

It plays after the walk along the shore (`hav_shore`, 5.8), and nothing after it can change it. Everyone still in your story is at Havasu. **The person waiting at the end of the dock** is whoever with a claim on you has the highest bond + trust + spark after promises kept and broken. The others are along the shore, and you see their faces. **Walk to them, or turn back to someone else**: the last chance to change your answer.

| Who can be waiting | Their variant (written by that person's writer) |
|---|---|
| A Miami partner (Ari, Marlo, Yoyi, Reese, Vale) | Flew in Thursday (a fly-out arrives on wd4 Evening, tech S5). Reese with your lanyard; Marlo in a black linen shirt, the *Lantern* nowhere near; Yoyi with headphones still round the neck; Ari in clean clothes for once; Vale barefoot in your old team tee, the phone left in the truck |
| Rory | Two coffees |
| Camille | The silver suit half off, the back held very straight |
| Nico | No gold chain |
| Quinn | Camera down, on the bench |
| Lux | No sunglasses |
| Nour | The belt pack in her hand, its red light off (3.8 #14: "They want me upstairs next season" if she has the booth, otherwise "Off the record.") |
| A town heart who promised Havasu (`hv_<id>`) | Each writes one `dock` panel: the meeting, after months (compiled into `epi.json`, 0.2, so it exists after their town is unloaded; it may name a place in their home town as `<c>:<place>`) |
| A follower (`trav`) | Already in the paddock; they walk out with you (their `follow` block, 0.2) |

**Alone** is a real ending, written warm: a sunrise ride on Monday, Rory with two coffees, a postcard from a town.

### 6.3 The epilogue: Noche Buena, Fri 24 Dec 2027

At Chela's under a new roof, or at the cousin's in Kendall if Quilla won. **The freedom axis changes the frame:** visiting day on Christmas Eve if Pinched; an empty chair if Witness (task force); a far beach if Gone (a postcard and a ticket left for whoever loves you); Boyd's stilt house if Owned (he's set a place).

- **One panel and one choice for each person still in your story:** the partner; exes with new people; a fling who flew in or sent a postcard; the rivals; Quinn with the print of the photo she never sold; Lux on a billboard or at the table; Nour in the booth, on the pontoon or off the air (her five cards, 3.8); Vale's own line, or her double on a bus shelter (4.16).
- **Cards** for everyone you met: their best kit and two lines, varied by final state and trust. The one who got away is shown too. Every card comes from the always-loaded `epi.json` (0.2), so it plays whichever town's pack is loaded; the epilogue loads the anchors and kits of every pack you visited.
- ***Wake Line*'s finale.**
- **The plate** you'll wear next season, on Bay 7's wall.
- **Hap's ashes** go out three nautical miles at dawn, if his arc came that far.
- **The last panel is two coffees, or one, and the bay.** Then next season's first text (from Boyd if Owned; from Marisa if she hired you; from Lourdes if Halyard kept you; from Nadège about next September's Basin; or from a number you don't know).

Every writer adds an `epi` card per ending listed in their entry; the head writer's frame decides which plays.

---

## 7. Appendix

### 7.1 The cast at a glance

| Id | Name | Pack | Age | Castings | ♥ | Role | `dz` |
|---|---|---|---|---|---|---|---|
| `camille` | Camille Roux | tr | 29 | W (designed) / M | ♥ | Rival #11, Northwake | thrill |
| `nico` | Nico Altamar | tr | 27 | M (designed) / W | ♥ | Rival #7, Altamar Racing | proud |
| `rory` | Rory Quintero | tr | 34 | M (designed) / W | ♥ | Crew chief and partner | proud |
| `quinn` | Quinn Adair | tr | 36 | W (designed) / M | ♥ | *Wake Line* producer | thrill |
| `lux` | Lux Navarro | tr | 31 | W (designed) / M | ♥ | Pop-rap star | thrill |
| `marisa` | Marisa Kell | tr | 47 | W | | Northwake team principal | cold |
| `teo` | Teo Barragán | tr | 44 | M | | Boyd's freight forwarder (Chilean) | cold |
| `nour` | Nour Wassef | tr | 32 | W (designed) / M | ♥ | Trackside host, the tour's live broadcast | fear |
| `chela` | Chela Ruiz | mia | 81 | W | | The grandmother | fear |
| `yanet` | Yanet Ruiz | mia | 34 | W | | Port dispatcher, your books | fear |
| `hap` | Hap Boykin | mia | 76 | M | | Old offshore racer, Ride teacher | proud |
| `ronny` | Ronny Pierre | mia | 22 | M | | Rental-dock prodigy, holder | thrill |
| `nadege` | Nadège Célestin | mia | 50 | W | | The Basin's promoter | proud |
| `ari` | Ari Lozano | mia | 32 | M (designed) / W | ♥ | Seagrass scientist | fear |
| `marlo` | Marlo Jaramillo | mia | 31 | W (designed) / M | ♥ | Your ex; the *Lantern*'s first officer | cold |
| `yoyi` | Yoyi Lazo | mia | 31 | M (designed) / W | ♥ | Beatmaker | proud |
| `reese` | Reese Amador | mia | 31 | W (designed) / M | ♥ | Fireboat paramedic | fear |
| `vale` | Vale Sabbagh | mia | 29 | W (designed) / M | ♥ | Swimwear model, the face of Lumen | proud |
| `vos` | Sterling Vos | mia | 38 | M | | VOS Capital | cold |
| `boyd` | Boyd Kittredge | mia | 67 | M | | The book | cold |
| `brito` | Dalia Brito | mia | 45 | W | | County marine sergeant | cold |
| `lourdes` | Lourdes Bain | mia | 52 | W | | Halyard Marine | proud |
| `rafael` | Rafael Altamar | mia | 61 | M | | Nico's father, Altamar Marine | cold |
| `lionel` | Lionel Achter | mia | 64 | M | | Billboard lawyer | thrill |
| `kerr` | Agent Kerr | mia | 41 | M | | Federal task force | cold |
| `mallory` | Grant Mallory | mia | 52 | M | | Cameo: film star | — |
| `hamad` | Hamad (no surname) | doh | 24 | M | | Hero: support-class rider | proud |
| `faisal` | Faisal (no surname) | doh | 64 | M | | Keeper: dhow captain, boatyard | proud |
| `sacha` | Sacha Marchand | doh | 29 | M (designed) / W | ♥ | Heart: scrutineer | proud |
| `joy` | Joy Lacsamana | doh | 33 | W | | Wire: hotel manager | fear |
| `anil` | Anil Menon | doh | 46 | M | | Helper: parts dealer | thrill |
| `ton` | Ton Saelim | pat | 26 | M | | Hero: home hope | proud |
| `mee` | Mee Thongdee | pat | 48 | W | | Keeper: Isan mechanic | fear |
| `nok` | Nok Chaiyaporn | pat | 31 | W (designed) / M | ♥ | Heart: dive-boat captain | thrill |
| `ying` | Ying Kasem | pat | 38 | W | | Wire: beach-club owner | cold |
| `tan` | Tan | pat | 23 | M | | Helper: rental line | fear |
| `deroy` | Deroy Whitlock | cay | 55 | M | | Hero: stingray-boat captain | proud |
| `verna` | Verna Tatum | cay | 68 | W | | Keeper: the Easter camp | proud |
| `jody` | Jody Halloran | cay | 33 | M (designed) / W | ♥ | Heart: dive instructor, race-day safety diver | thrill |
| `clive` | Clive Abernathy | cay | 49 | M | | Wire: Vos's banker | cold |
| `marlon` | Marlon Tatum | cay | 26 | M | | Helper: fuel runner | thrill |
| `cody` | Cody Pruett | dab | 30 | M | | Hero: beach racer | thrill |
| `walt` | Walt Kimbrough | dab | 64 | M | | Keeper: motel and seawall | proud |
| `jordan` | Jordan Greer | dab | 33 | W (designed) / M | ♥ | Heart: lifeguard lieutenant | proud |
| `hollins` | Ray Hollins | dab | 52 | M | | Wire: county deputy | cold |
| `dee` | Dee Castellano | dab | 50 | W | | Helper: race director | proud |
| `efisio` | Efisio Mura | olb | 28 | M | | Hero: mussel farmer | proud |
| `bastianu` | Bastianu Ledda | olb | 58 | M | | Keeper: harbour pilot | proud |
| `andrea` | Andrea Serra | olb | 30 | M (designed) / W | ♥ | Heart: freediving coach | thrill |
| `aurelio` | Aurelio Venturi | olb | 61 | M | | Wire: shipping heir | cold |
| `marta` | Marta Fois | olb | 27 | W | | Helper: stewardess | thrill |
| `margaux` | Margaux Fenn | olb | 45 | W | | Cameo: TV chef | — |
| `gergo` | Szalai Gergő | gyr | 28 | M | | Hero: factory-shift racer | proud |
| `erzsi` | Tóth Erzsi | gyr | 60 | W | | Keeper: lángos stand | fear |
| `alex` | Molnár Alex | gyr | 32 | M (designed) / W | ♥ | Heart: storm chaser | thrill |
| `bence` | Kozma Bence | gyr | 40 | M | | Wire: paddock bar | cold |
| `lili` | Varga Lili | gyr | 21 | W | | Helper: U23 star (never in romance, nightlife, betting or crime) | fear |
| `togar` | Togar Simanjuntak | tob | 27 | M | | Hero: Samosir rider, tenor | thrill |
| `ruth` | Ompung Ruth | tob | 74 | W | | Keeper: the weaver | fear |
| `dian` | Dian Pratiwi | tob | 28 | W (designed) / M | ♥ | Heart: photojournalist | thrill |
| `hendra` | Pak Hendra | tob | 55 | M | | Wire: fish-farm owner | cold |
| `poltak` | Poltak | tob | 40 | M | | Helper: fixer | thrill |
| `earl` | Earl Dockery | hav | 71 | M | | Hero: vintage racer | proud |
| `dutch` | Dutch Halvorsen | hav | 66 | M | | Keeper: fishing guide | cold |
| `maribel` | Maribel Ochoa | hav | 39 | W | | Wire: decon inspector | proud |
| `tamsin` | Tamsin Whitley | hav | 48 | W | | Helper: venue boss | proud |
| `kip` | Kip Strand | hav | 34 | M | | Cameo: tech founder | — |

**67 people: 8 touring, 18 in Miami (including the film-star cameo), 41 in the towns (including the Olbia and Havasu cameos). 18 romanceable roles, 10 designed women and 8 designed men** (C27, C28: Nour and Vale; one flip back to 9 and 9 is proposed for Dustin).

### 7.2 Flag registry (cross-file flags only)

| Flag | Set by | Read by |
|---|---|---|
| `mia_vos_signed`, `mia_halyard_signed`, `mia_boyd_freight` | L0 first choice (Bay 7) | Vos, Lourdes, Boyd, Rory, Chela, Daytona's arrival |
| `mia_marlo_sunday` | Chela's Sunday (L0) | Marlo, Chela, Yanet |
| `mia_marlo_met` | `marlo_lantern` (L0), `marlo_sunday` (L2) | Marlo's schedule (the rooftop) |
| `mia_inv_camille`, `mia_inv_nico` | The R8 wd2 Evening invitation | Camille's and Nico's schedules, `chela_rival`, `camille_table` |
| `tr_marisa_flies` | The engine, at the end of R4, if you are top 5 | Marisa's L7 schedule and offer |
| `tr_case_tip` | The engine, when a named person gives the law something about you: `yanet_shoebox` (to Brito) or Yanet if neglected, Reese if neglected, Nadège if neglected, `quinn_villain` when Quinn airs your raw footage, a stewards' review of a too-obvious throw (never Nour's `nour_cold`, which is a love leak, not the law) | A raid at case 40 (2.9) |
| `mia_flash_ronny` | The L0 run, var B | Ronny, Boyd |
| `mia_nico_dawn_won`, `mia_nico_owe200` | The dawn match race | Nico (all season) |
| `mia_hap_lesson1..3` | Hap's lessons | Nico at Toba (`lesson3`), Ride |
| `mia_heron_restored`, `mia_ledger_found`, `_boyd`, `_brito`, `_kept`, `_hap`, `_burned` | Hap (L7, R8) | Boyd, Brito, Kerr, Nico (R8), Havasu cards |
| `mia_roof_promise`, `mia_roof_paid`, `mia_roof_flood` | Chela | Walt (Daytona), the epilogue |
| `mia_yanet_knows`, `mia_yanet_brito`, `mia_yanet_buried` | Yanet | Brito, the case, the epilogue |
| `mia_ronny_holder`, `_paid`, `_false`, `_signed` | Ronny | Daytona, Havasu, sabotage |
| `mia_vos_cut` | Nadège (`nadege_review`), or Vos's `vos_review` ("Then tear it up.") | The vote |
| `mia_vos_clean` | **The engine** (`CODEFLAGS`), at R8 wd1: VOS never signed, or signed and no Vos wash ever used | The vote |
| `mia_vote_pass`, `mia_vote_fail` | The vote (R8 wd2) | R8 venue, Nadège, the epilogue |
| `mia_ari_withdrew`, `mia_ari_buffer` | Ari | The vote |
| `mia_reese_lanyard` | Reese | the epilogue |
| `mia_label_slack`, `mia_label_indie`, `mia_yoyi_first` | Yoyi | Lux, the music arc |
| `mia_boyd_refused` | Marlo's radio (R8) | Boyd, race-morning sabotage |
| `mia_run_any` | Any Miami night run | Ari's dark moment, Reese's |
| `tr_side_brito`, `_kerr`, `_boyd`, `_teo`, `_none`, `_default` | The storm hold (R6), or a later pick by the end of R7; `_default` by **the engine** when R7 ends with no side picked | Havasu, the epilogue, Yanet, Teo |
| `pat_throw_r2`, `pat_throw_r2_no`, `pat_throw_r2_dx`, `tr_throw_r5`, `tr_throw_r5_dx` | Pattaya, Olbia | Rory (knows), Quinn, the stewards, Boyd |
| `tr_northwake`, `tr_northwake_no` | Marisa (L7) | Rory, Camille, Lourdes, Havasu team orders |
| `camille_back_kept`, `_helped`, `_sold`, `camille_412`, `camille_public`, `camille_ride4me` | Camille | Quinn, Toba, Havasu, Vale (`vale_render` reads `_sold`) |
| `nico_envelope_seen`, `nico_leverage`, `nico_covered`, `nico_exposed`, `nico_lesson`, `nico_broke`, `nico_free`, `nico_owned`, `nico_out`, `nico_cut` | Nico | Quinn, Rafael, R8, Havasu |
| `quinn_holds`, `quinn_buried` | Quinn | Quinn's romance lock |
| `rory_doha_hosp`, `rory_partner`, `rory_northwake` | Rory | Havasu, the epilogue |
| `lux_follow`, `lux_hook`, `lux_open_yes`, `lux_open_no`, `lux_credit_yoyi` | Lux | Yoyi, R8 moto 2 (Hungover) |
| `nour_riser_straight`, `nour_qback`, `nour_riser_walk`, `nour_public`, `nour_benched` | Nour (3.8) | Camille (`camille_412` var B text), the End of the Dock (`nour_public`), the engine's stand-in host (`nour_benched`, cleared after one round) |
| `tr_riser_defied` | Nour's `nour_riser` var B, "Myself." (R5 wd6 Evening) | Boyd's `boyd_sunday` (R8 wd5 Night, a text variant) |
| `tr_boyd_fell` | **The engine** (`CODEFLAGS`), the moment `hav_bag` (R9 wd5 Night) resolves with `tr_side_brito` or `tr_side_kerr` and the sting lands | Nour's booth, endings and `nour_dock`, read the same on Sunday and in the epilogue (Rafael's, Hap's and Teo's endings may read it too) |
| `mia_vale_ask`, `_noche`, `_deal`, `_terms`, `_lens`, `_bought`, `_samples`, `_line`, `_dm`, `_took`, `_fight`, `_noface`, `_free`, `_both`, `_out` | Vale (4.16) | Chela's `chela_letter` (the `vale_noche` part, `_noche`), the contract hook and `hid` rule (`_deal`, `_out`), the money axis (`_took`, `_both`, `_line`), the epilogue |
| `mia_vale_breach` | **The engine** (`CODEFLAGS`): a breach of Lumen's couple deal while `mia_vale_deal` holds (4.16, special rules); it also clears `mia_vale_deal` | Vale's `wait` (`unless`), Sunday's press line, her leak set |
| `mia_inlet_rode` | Boyd's `boyd_inlet` ride choice (C5), or the engine when `mia_run_inlet` ends | Vale's `vale_lens` var A |
| `doh_sacha_con` | Doha, at the map choice (`sacha_map`) | Pattaya (Teo's reveal: he quotes your setup back to you) |
| `doh_card_hamad`, `doh_card_anil`, `pat_card_tan`, `pat_card_envelope`, `cay_card_envelope`, `cay_card_verna`, `dab_card_lading`, `dab_debt_crate`, `olb_card_marta`, `olb_card_log`, `gyr_card_alex`, `gyr_card_slips`, `tob_card_photos`, `tob_card_marga` | Each town | Havasu (the cards) |
| `hav_bag_left` | Refusing the bag (`hav_bag`, R9 wd5 Night) | The endings, as "free and clean, in debt" |
| `hav_bag_made`, `hav_bag_lost`, `hav_bag_gone`, `hav_bag_pinched` | `hav_r_bag`'s outcomes (Made it, Lost them, Cargo gone, Pinched) | The endings |
| `hv_<id>` | A town heart's "see you at Havasu" | The End of the Dock |

### 7.3 Names to check before shipping

Every invented name must be searched against real people, businesses and trademarks, and **every name below stays marked pending until it has been** (0.4 #4). Known risks: **Danny Ocampo** (the rider who died in Reese's backstory: a dead man's name is checked hardest; change it if it matches anyone real who died on the water), **"World Finals"** (the name of the real Havasu event: never used; the game says "the finals" or "the Desert Crown", GDD 1.2), **Camille Roux** (a common French name), **Joy Lacsamana**, **Togar Simanjuntak** (a real, common marga with an invented given name), **Nok Chaiyaporn**, **Ton Saelim**, **Jody Halloran**, **Grant Mallory**, **Margaux Fenn**, **Kip Strand**; businesses and brands **VOS Capital**, **Halyard Marine**, **Northwake**, **Lumen Eyewear**, **Fathom Energy**, **Slack Tide Records**, **Altamar Marine**, **Café Sereno**, **Cutline Rentals**, **Tropic Flex Center**, **The Thirty-Ninth**, **Saffron Quay Hotel**, **Sabai Deck**, **The Lee Side**, **Sandpiper Court**, **Exit 261 Diner**, **Gator's Rest**, **Copper Cove**, **Floodgate**; boats ***Lantern***, ***Slack Water***, ***the Heron***; the radio show ***The Morning Tide*** and the docuseries ***Wake Line***; the storm name **Quilla** (must not be on any Atlantic list). Hamad and Faisal have no surnames (C1).

**Added with C27 and C28** (searched 1 Dec 2026; pending like every name): **Nour Wassef** (no notable person of that full name found; Wassef is an Egyptian surname carried by an architect, a writer and a bookseller, none named Nour; the first draft's Tannous was dropped because Manon-Nour Tannous is a real political scientist); **Gav** (first name only, voice only); the tour broadcast deliberately has no title (a title like "Nine Waters Live" sits close to an Australian broadcaster's events company, "Nine Live"); **Vale Sabbagh** (no famous person by that name; "Vale" is also the name of a large Brazilian mining company, a common word that no line uses as a brand); **Delfina** (first name only, off screen); the shortstop is never named. **Lumen Eyewear is now a known risk:** LUMEN OPTICAL is a registered US mark for eyewear and sunglasses (Lumen Optical, LLC), and Le Specs sells a "Lumen" sunglasses model. Vale's arc makes the brand the antagonist, so rename it before it ships: one find-and-replace across GDD 5.7, bible 2.4, 2.5, 3.1, 4.11 and 4.16, with a new name searched first. Dustin's call.

**Sensitivity reads before shipping** (people who could lean on a national type): **Aurelio Venturi** (an Italian money man), **Teo Barragán** (a Latin American freight forwarder; moved from Colón to Valparaíso in version 1.1 to stay clear of the Panama-as-laundering shorthand), and every local in Doha, Pattaya and Toba, read by someone from that place.

### 7.4 What this bible rests on

Read in full: decisions.md, GDD.md, research-brief.md, tone-brief.md, romance-brief.md, engine-survey.md. Checked in the repo (read only): the roster's names and numbers in `RACERS` (core.js), the `stage()` formula (city.js), the shape of a lines file (`src/city/lines/amos.json`) and `PLANS` (folk.js). Not checked: any invented name against real people or businesses; any word in Thai, Batak, Indonesian, Arabic, Hungarian, Sardinian or Kreyòl (all must be checked by speakers); whether any of it is fun in the hand. Version 1.1 applies the design review of 1 December 2026 (its findings on this bible; the matching changes the GDD and the tech spec need are listed in 0.3 and in the review's own notes).

