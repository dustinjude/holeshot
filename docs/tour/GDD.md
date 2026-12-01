# Holeshot: Plate One. Game design document

*Version 2.1, 1 December 2026. Two people added from Dustin's 3D models on 1 Dec 2026. The single source of truth for engineers, writers, the photo pipeline and testers. Base: the "career" concept, with the judges' grafts from "crime" and "romance". Order of authority: decisions.md, then this document, then bible.md, then tech.md, then the briefs. **Version 2 folds the bible's settlements C1–C16 and the tech spec's S5 back into this document**, so the order of authority no longer undoes them, and applies the design review of 1 December 2026. Where bible.md or tech.md still say otherwise on a point listed in §12, they must be brought into line with this version. Every person, business, brand, trophy, station and series named here is invented and must be checked against real names before it ships. Every number is a starting value for the season bots to tune.*

---

## 1. Pitch, title, tone, fence, content line

### 1.1 Pitch

You are a privateer pro ski racer working out of a rented bay in Hialeah, Miami, with one fast ski, a crew chief who is also your best friend, and $6,200. The **Nine Waters World Tour** takes you to nine real race towns in a year: Doha, Pattaya, Grand Cayman, Daytona Beach, Olbia, Győr, Lake Toba, a revived home round in Miami's old stadium basin, and the finals at Lake Havasu. Each round is a week in that town with its own invented people, and every week ends in a two-moto weekend in a field of twelve: you, the nine real riders of the roster, and two invented rivals who want what you want.

Plate One is vacant: last season's champion retired on the Havasu podium. The champion of this season carries the number 1 plate next year. Every result moves something: the purse that buys the next plane ticket, a sponsor who wants a podium or a clean image, a bookmaker who wants you to finish exactly sixth, the rival who will either put you into the buoy or knock on your door, and the people in Miami who watch on a phone at 2 a.m. Can you take Plate One, and what will you owe when you do?

### 1.2 Names

| Thing | Name |
|---|---|
| Game | **Holeshot: Plate One** (trademark search before launch; no Vice, City, Grand, Theft, Auto or numeral) |
| Series | The Nine Waters World Tour |
| Havasu's separate title | The Desert Crown |
| Docuseries following the tour | *Wake Line* (not "Pinned": too close to the result card "Pinched") |
| Morning radio | *The Morning Tide* on an invented Miami station (check real call signs) |
| Trophies | Pearl Cup (Doha), Jomtien Sea Cup (Pattaya), Island Run (Cayman), Surf Bowl (Daytona), Maestrale Trophy (Olbia), Rába Cup (Győr), Caldera Cup (Toba), Basin Revival (Miami), Desert Crown (Havasu) |
| Real event names | Not used. "Island Run" replaces Jet Around Cayman; no King's Cup; Havasu's event is "the finals" or "the Desert Crown", never "World Finals" (the real event's name). Using real names is Dustin's call with permission. |
| Hap's arc | *The Heron* (the name of his race hull; not "Square Grouper", which is a real documentary title and slang for drug bales) |
| Copy | Say "ski" or "PWC", never "Jet Ski" |

### 1.3 Tone

A salt-hazed sports-and-crime drama told by someone who races for a living: adult and fast, with an R-rated cable register (ESRB M, behind the 18+ gate). Money is loud, the water is beautiful and doesn't care, and everyone who smiles at you on the dock wants something. Danger shows in consequences, not gore: your hull's description on the morning radio, an impounded ski on race morning, a friend who stops answering, a points table that shows exactly what you threw. The humour comes from people; the satire aims up (crypto chrome, condo towers in a flood zone, sponsor "content", the hype machine) and never down at the people who work the river and the docks. Photographs look like a crime drama shot on location: noon blown white, sodium-amber docks, red and green nav lights on black water. You are the camera, so every look in the room is aimed at you. Romance is real and adult, and the door closes before anything explicit. The writers' line: ***win on Sunday, survive Saturday night.***

### 1.4 The fence (enforced by the `GTANAME` check)

Never use: Grand Theft Auto, GTA, Vice City, Leonida, Rockstar, Liberty City, San Andreas, Los Santos, any "Vice ___" or "___ City" title, Miami Vice, Scarface, Hotline Miami; any character, place, business, parody brand, radio station, mission or plot listed in tone-brief §5 (including "Pole Position", so qualifying is never called that); the Pricedown look, white outlined letters, pink-purple sunset gradients, illustrated panel-grid key art, a row of stars, WASTED/BUSTED, "Mission Passed", a GTA-style phone; a couple on the run as a frame. Ours instead: blue light bars and a bust gauge; result cards **Made it, Lost them, Cargo gone, Pinched**; photoreal stills in teal, amber and checker black and white; one racer's season as the clock. Design text and store copy never describe the game as "like" any of those games.

### 1.5 The content line

**In:** crime as stakes and consequence (who and why, never how); violence threatened, then a cut, then the aftermath; profanity; drinking and "product" as an economy; gambling with game money; kisses, tension, implication; nights that cut to black and resume the next morning; satire of invented types.

**Out:** explicit sex in words or pictures; nudity, lingerie, sexualised framing, a bed as a subject; anyone under 25 in any romance, anyone under 18 near crime or nightlife, and anything that reads young (Varga Lili, 21, is kept out of romance, nightlife, betting and crime by name, in written and live lines); romance while either person is impaired; romance while either holds leverage over the other (**the leverage rule**: Boyd, Teo, Marisa and every law officer are never romanceable, nor is any official with power over your result unless recused, as Sacha recuses before anything moves; Quinn's romance is locked while she holds unburied footage of you); sexual violence; gore in photographs; torture; killing police or bystanders as play; people as cargo; real-world methods (weapons, drugs, laundering steps, routes, defeating immobilisers); slurs, or a villain defined by ethnicity, religion or nation; real people (no real rider, celebrity, official or criminal in any story, photo or live line); **the player's name in any line about crime** (the default name is Dustin Charrier's, a real person: a press, radio or feed line about a throw, a review, a run, a bust or the hull description uses only the plate number and the description, `{mynum}` and `{desc}`, and the checker enforces it); real agencies, businesses, hotels, venues or logos; drugs or smuggling in any plot set in Qatar, Thailand or Indonesia (there, the book appears only as a bet or a band offered by Teo, and no run, heat or run money exists); royal characters or references in Thailand; ruling-family surnames in the Gulf, and no Gulf surnames at all for Doha's locals; a ferry-in-danger plot at Toba; recent real disasters as plot (storms get invented Q names, which never appear on the Atlantic lists).

---

## 2. Player creation and the opening

### 2.1 Creation (the tour entry form)

Creation is a clipboard on Rory's knee in Bay 7, filled in on a phone.

| Field | Rule |
|---|---|
| Name | First and last. Default **Dustin Charrier**, one tap ("Ride as Dustin Charrier #40"). |
| Number | 2 to 199. Default 40. Refused: the nine other roster numbers (116, 3, 27, 114, 88, 31, 45, 96, 46) and the rivals' 11 and 7. Number 1 is the prize. 40 is free for any player. |
| Livery | Hull, trim, slash and plate colours, gear colours, painted live on the turning 3D ski by the existing skin painter. Dustin's blue and yellow is the default. |
| Who catches your eye | Men, women, everyone. "This sets who flirts back. Change it any time in You." |

There are no player pronouns: every line says "you", and press and results lines use the name. The player never appears in a photograph, not even hands; their ski appears only as bare handlebars in point-of-view shots. Romance text never names the player, and no line about crime does either (1.5), so Dustin's name is attached only to the plate, results, clean press and the announcer's call.

### 2.2 The first ten minutes

| Time | What plays |
|---|---|
| 0:00 | 18+ gate (one tap). |
| 0:10 | **Flash-forward, playable, 75 seconds.** Biscayne Bay at night, on an unmarked matte-black ski (a one-off livery for the prologue: matte black, blank plates; creation comes after), a sealed case strapped to the deck. Rory in your earpiece: "Lights off. Riding this bay after dark is illegal. That's the least of it." One blue light bar, one patrol ski (the existing run mode, `chase`, on `lagoon` at night). One prompt teaches the trick: lead the patrol over a wave top or through the moored boats so it spins out. The bust gauge cannot pass 90 in the prologue. At the causeway the frame freezes: *Four days earlier.* |
| 1:30 | **Creation** (2.1), about 90 seconds. |
| 3:00 | **Cold open, "Last October", three panels.** (1) The Havasu pits at dusk: "You came as a wildcard and finished fourth in the world." (2) Nico raises a glass from his father's tender: "He put you into the buoy in turn one of the last moto. He calls it racing." (3) Marisa Kell, Northwake's team boss, holds out a card: "Ride the whole tour. Top five after Daytona, call me." That card sits in You as the mid-season goal (5.7). |
| 3:45 | **Dawn match race against Nico, playable.** One lap of `lagoon` on glass, two skis, a $200 side bet, through `HS.open` with a two-rider field. Win: Nico grudge +8, respect +4, $200. Lose: he laughs, grudge +2, you owe $200. Either way you have ridden by minute 4. |
| 5:30 | **Bay 7, four panels.** Fluorescent tubes, a box fan, the ski on its stand. Rory holds up the sheet: "Full tour, freight, entries, two of us. Fifty-eight grand. We have six." Yanet's voice note: "I read your three offers. One's a trap. Clause fourteen." Insert: a chrome business card, a parts receipt, a napkin with a freight company's number. |
| 7:00 | **First choice: how do you pay for Doha?** (1) **Sterling Vos, VOS Capital**: $15,000 tonight and $2,500 a round, a chrome wrap, content days and clause 14 (no public scandal at 2 light bars or more). (2) **Lourdes Bain, Halyard Marine**: $3,000 in parts and podium money, nothing up front, so you rent a ski in Doha. (3) **Boyd Kittredge**: your freight paid all season by his forwarder, Teo; "On the US legs, the trailer carries what I say. Pay me when you're famous." All three doors stay open; this decides whom you owe first. Choices that matter say so: "Boyd will remember that." |
| 8:15 | **Sunday at Chela's, five panels**, the first Miami evening. A concrete house in Westchester, a mango tree, a table under the carport. Chela, ladle raised: "Sit. You look like a racer, which is not a compliment." Yanet, Ronny, Hap. Your phone, face down by your plate, buzzes; the table goes quiet because everyone can read the name: **Marlo**, your ex. Choices: answer at the table (Marlo spark +6, Chela bond −2); let it buzz (Chela bond +3, a "Coward." text at night); hand the phone to Chela, who invites Marlo to next Sunday (Chela bond +6, Marlo spark +4, `mia_marlo_sunday`). This teaches the first rule: people watch you, and your phone is evidence. |
| 9:40 | **Hook.** Night. Two texts: Yanet ("Abuela says you didn't eat."), then Boyd: "Thursday night. The bay. Lights off." The Next line reads "Doha in 22 days". End of the first session. |

The flash-forward is paid off on night 5 of preseason. If you took Boyd's deal it is his run. If you didn't, Ronny took a $500 night job from Boyd's crew and is stuck at the river yard with the case; you ride to bring it in so he walks away clean (Boyd still learns your name). Either way the player rides it for real, with the full chase rules.

---

## 3. The season calendar

The tour year runs November to October, the only order that puts every venue in its real season. 14 legs, **84 game days**. Gaps between legs are skipped (4.4). New courses are **appended** to `SITES`; free play's courses are never changed, and the new ones are **hidden from free play's course picker** (a `pro` flag on the site) so free play's screens stay as they are. Showing them in free play is Dustin's call (11.3); if he wants them, the smoke baseline is updated and the picker is checked at 390 px.

| Leg | Dates (game) | Days | Where | Course (SITES id) | Laps | Purse | What the leg is for |
|---|---|---|---|---|---|---|---|
| L0 | Sun 1 – Thu 5 Nov 2026 (departure Fri 6 Nov morning, after the run) | 5 | Miami, preseason | `lagoon` (bay rides), `basin` (Nadège's walk) | | | Meet the city, sign the money, the flash-forward run, Marlo |
| R1 | Mon 23 – Sun 29 Nov | 7 | **Doha** | **`harbour`** (new): walled port basin, quay walls and breakwaters throwing the chop back, chop .6, heat haze; night variant for the set piece | 4 | Standard | The opener; meet the field; Pearl Cup. (A week after the real calendar's cancelled 19–21 Nov 2026 Doha round, so the game's week never sits on it.) |
| L2 | Sun 20 – Thu 24 Dec (departure Sun 10 Jan morning, after the gap panel) | 5 | Miami | | | | Homecoming; the insurer's letter read at Noche Buena (24 Dec) |
| R2 | Mon 11 – Sun 17 Jan 2027 | 7 | **Pattaya** (Jomtien Beach) | **`jomtien`** (new entry from `pattaya`): swell cut, wind chop .55, sun setting behind the course; surf variant | 3 | Standard | Biggest crowds; the first road show |
| L4 | Wed 10 – Sun 14 Feb | 5 | Miami, boat show | | | | Altamar against Halyard on the show floor; Vos's yacht party; the roof quote |
| R3 | Tue 23 – Mon 29 Mar | 7 | **Grand Cayman** | `cayman` as is, clockwise from Seven Mile Beach; Nor'wester variant | 1 (one endurance moto) | Island Run table | The endurance round, raced on Easter Monday; the set piece on Easter Sunday night. One moto departs from decision 2's two (11.3) |
| R4 | Mon 19 – Sun 25 Apr | 7 | **Daytona Beach** | `daytona`: the surf course (chop .6+) if the riders vote to race the break; the calmer "moved offshore" variant (under .6) if they vote to move | 3 | Standard | The surf round; the rig run up I-95 |
| L7 | Mon 17 – Fri 21 May | 5 | Miami | | | | Sponsor review; Northwake's offer; Hap's diagnosis; "the talk" before summer |
| R5 | Mon 14 – Sun 20 Jun | 7 | **Olbia** | **`olbia`** (new `harbour` variant): between two piers, Tavolara on the horizon; maestrale variant (chop .8) | 4 | Standard | Europe; the tycoon; Marlo's yacht in port |
| R6 | Mon 12 – Sun 18 Jul | 7 | **Győr** (Győrzámoly) | **`quarry`** (new): flat quarry lake, chop .05; storm variant (chop .6) for Sunday | 3 | Standard | Flat water; **pick a side** |
| R7 | Mon 9 – Sun 15 Aug | 7 | **Lake Toba** (Balige) | **`toba`** (new entry from `glacier`): green caldera, pine, Batak roofs; chop .75 with a shorter swell period, worst after 14:00 | 3 | Standard | The hardest water, the furthest from home |
| R8 | Mon 13 – Sun 19 Sep | 7 | **Miami home round** | **`basin`** (new entry from `arena`): the graffitied grandstand, skyline across the bay. Fallback **`stpete`** (new entry from `daytona` with no surf, off a pier) if the vote fails | 4 | ×1.5 | The vote, the storm (Quilla forms Monday, brushes Miami Thursday night, gone by Friday; racing Saturday and Sunday), every Miami thread |
| R9 | Mon 4 – Sun 10 Oct | 7 | **Lake Havasu** | `havasu`; morning glass (`am`, chop .3) for Saturday's moto 3 against afternoon wind (`pm`, chop .8) for the Crown motos and moto 4 | 3 | ×1.5 | Four motos, two titles, the end of the dock |
| Epi | Fri 24 Dec 2027 | 1 | Wherever you ended up | | | | Noche Buena |

**First-release note on new courses.** `harbour`, `olbia`, `quarry`, `jomtien`, `toba`, `basin` and `stpete` use the existing wave model. The harbour rebound term (a change to `waveH` and `WAVE_GLSL`) is deferred (§11). Every course must pass `sim --pro` at every pace, both directions: 0 rescues and 0 DNF always. Off-course steps: 0 on the new courses; on `havasu`, `daytona` and `jomtien` (built from `pattaya`), which already show off-course steps in today's sim, the gate is **no worse than the baseline** until the racing audit's buoy and AI fix (audit P4, 11.1) lands, then 0 on `havasu` and `jomtien`. `daytona` stays at "no worse than baseline" even after P4 (the audit measured its turn-1 surf break as a physics question outside that fix), and `stpete`, built from daytona's line, widens its tight slalom so it reaches 0 like every new course. Each new course gets a start point with a real run to turn 1 (audit P17's `start`).

**The water rhythm.** Camille is strongest in rough water and Nico in flat water and on starts. Camille's water comes early (Doha, Cayman, Daytona, Olbia, Toba), Nico's late (Győr, the Basin, Havasu's Saturday-morning moto on the glass), so the title tightens toward home without rubber-banding.

**Money from purses** (weekend overall place, 1st to 12th): $6,000 · 4,200 · 3,200 · 2,400 · 1,900 · 1,600 · 1,300 · 1,100 · 900 · 700 · 550 · 400. Moto win +$500. Island Run: $10,000 · 6,000 · 4,000, then the standard table from 4th. Home round and Havasu: ×1.5. Desert Crown: $12,000. Season bonus: champion $25,000, 2nd $12,000, 3rd $6,000.

---

## 4. The week loop

### 4.1 The clock

- **Four slots a day:** Morning (08:00), Afternoon (13:00), Evening (18:00), Night (22:00). Hours exist underneath for schedules and beats; the player sees slots.
- **Who is where.** A schedule row `[place, from, to, rule]` puts a person somewhere in a slot when its hours cover the slot's hour (08, 13, 18 or 22; `from` inclusive, `to` exclusive, hours past 24 for after midnight). When several rows cover it, a row with a `leg`, `wd`, `dow` or `when` rule beats a row without one; among equals the first wins. The checker warns about any row that can never be chosen, so a specific row is never hidden behind a broad one.
- **One slot is one session** of 1 to 4 minutes: one choice and one cutscene, or one ride. Every slot ends on a hook. The game saves at every slot and at every seam of a race weekend.
- **One fixed scene per slot.** When two arcs want the same fixed slot, they become one beat with variant panels and one set of choices, or one of them moves to a free slot. A party set piece (the boat-show yacht party, Olbia's yacht party, Havasu's bridge party) is a **hub**: one arrival panel, then up to two conversations you choose from the people there, spread across its Evening and Night slots. Sunday evening belongs to the town's resolution: a rival's or traveller's Sunday-evening scene is a variant inside it or moves to Sunday night.
- **Fixed slots** are the week's spine. **Free slots** are where you choose whom to see. A race week has **12 free slots**; a five-day Miami leg has about **13**. There are always more people and offers than slots.
- **Skip to the next fixed beat.** Here always offers "Skip to …" naming the next fixed beat; it spends the free slots between as rest, taking no offers (texts and calls still wait for you). The first championship moto is about 40 sessions in, so the opening must never feel like a queue.
- **The morning recap** is a 15-second swipe: yesterday's money, heat, who moved, the radio, today's fixed slots.
- **The Next line** always shows the days to the start line and the single most pressing thing.

### 4.2 A race week (fixed slots in bold; Olbia as the example)

| Day | Morning | Afternoon | Evening | Night |
|---|---|---|---|---|
| 1 Mon | **Arrival cold open**: what's wrong in this town (Olbia: practice cancelled for the maestrale) | **Ride the course**: two free laps in the town's conditions, playable | Free (the town's heart is offered here: Andrea at aperitivo) | Free |
| 2 Tue | **Dawn ride**: a 60-second playable scouting lap or Rory's drill; earns Ride XP and edge +0.005 for the weekend; skippable | Free | Free | Free (a Miami call usually rings) |
| 3 Wed | Free | **The town's story turns**: one beat with two obligations | Free (a date) | Free |
| 4 Thu | Free | **The local duel**: a drag or one-lap match race against the town's hero, for a side bet (drag mode or a two-rider `HS.open`) | Free | **The twist** |
| 5 Fri | **Riders' meeting and tech** | **Practice and qualifying**: up to 3 practice laps, then one flying lap | **Sponsor hospitality** | **The set piece**: the town's big night |
| 6 Sat | **Pre-race beat** (one panel at most) | **Moto 1, then the pits** | **Press scrum** (two panels) | Free: **Saturday night** |
| 7 Sun | **Race morning** | **Moto 2, podium, press, standings** | **The town resolves by your result** | Free: the last night; travel overnight |

Free slots: 12. Midweek free slots buy **named edges** for the Friday set piece or the race (a spotter, a borrowed pump, the hour the wind comes, a holder); the set piece's briefing and the worth card list what you bought and what you didn't. Abroad, edges feed the local duel and qualifying rather than a chase.

### 4.3 A Miami leg (five days)

| Day | Morning | Afternoon | Evening | Night |
|---|---|---|---|---|
| 1 | **Arrivals**: who is waiting at the gate (homecoming, 5.4) | **Bay 7**: service, parts, Rory | Free (or **Sunday at Chela's** when a Sunday falls in the leg) | Free |
| 2 | **Hap's dawn lesson** at Haulover, playable | Free (an arc beat) | Free | Free |
| 3 | Free (the rock pit, or an open race for $1,000) | Free (a shoot, a job) | Free | Free (runs, the sandbar) |
| 4 | Free | Free | Free | Free |
| 5 | Free | **"Who drives you to the airport?"** then the flight | | |

The person you ask to drive you gets spark +5 and bond +3; anyone with a claim on you who wasn't asked gets jealousy +5. Two departures differ: **L0's** plays the morning after the Thursday-night run (Fri 6 Nov), and **L2's**, whose last evening is Noche Buena, plays after the gap panel on the morning of Sun 10 Jan. Runs happen only at Night, and every night run is illegal twice over (Florida bans night riding, and the cargo).

### 4.4 Travel and the gaps

- **Departure:** one cutscene (who sees you off). **Arrival:** the town's cold open. Freight, tickets and lodging are charged at departure (5.1).
- **Weeks between legs** take one panel ("Six weeks.") and one question: **"Who did you call most?"** That person gets bond +5 and spark +3; living costs for the gap are charged; heat decays; arc clocks advance one step.
- **On the road, Miami lives on the phone:** texts, calls, video calls and the feed (§9.2).
- **Lodging tiers** on a road week, chosen at departure: **Crew motel** $90 a night (energy +50 a night, Rory bond +1 a night, normal leak chance); **Team hotel** $220 (energy +60, rivals down the hall, one extra rival scene, leak sources +0.2); **The nice place** $450 (energy +70, leak chance halved, a date there gives spark +3). In the US, the hauler is free (energy +50).
- **The hauler and the box.** The hauler (truck and trailer) exists only on US legs (Daytona, the home round, Havasu). Abroad, the ski lives in **the box**: the pit container at the venue (your freight's, or a rented one with a rental ski), fitted as a workshop, with a cot. It is a travel set with a night and a storm variant. Rory sleeps in the hauler in the US and in the box abroad; a `@shop` role resolves to whichever exists, so schedules and scenes never name the wrong one. The Győr storm hold plays in the box.

### 4.5 Race weekend, seam by seam

| Seam | What happens | Session |
|---|---|---|
| Fri morning | **Riders' meeting**: the course, the chop forecast by hour, a rival's jab. **Tech**: clean, an illegal part found, or a rival's protest. Never a fine for skipping; it is a fixed slot. | 1 |
| Fri afternoon | **Practice** (up to 3 laps; pick rough or flat setup with Rory; a matched setup gives turning +0.01). **Qualifying**: one flying lap alone (the race engine with a field of one); the other eleven times come from ratings, form and the conditions; that sets moto 1's grid in three rows of four. Pole pays $500 once Fathom has signed you. Fallback if qualifying slips: grid by standings, lots at round 1. Save. | 1 |
| Fri night | **The set piece** (the town's big night: a run on US rounds, a party, a duel, a storm, a dinner). | 1 |
| Sat morning | **Pre-race beat**: at most one panel. Sabotage scenes, if any, play here (5.8). | 1 |
| Sat afternoon | **The worth card** (purse, sponsor bonuses, title maths such as "win and you lead Camille by 3", each marked rival's stake, open bets or a throw band, who is watching). **The start pontoon**: the holder's hands on your stern, a rival's helmet beside you; the grid walk is one caption under the pontoon picture with Nour's face chip (7.3). **Moto 1** (3 to 4 minutes; nothing talks over a race). **The pits**: leaderboard, Rory's wear call (fix now for money or risk it), and **one scene**: a pack beat due here (Camille's med tent at Toba, Rory's heat illness in Doha), otherwise **one visitor** (a partner, a fling, a rival after contact, or the burner: "Moto 2. Behind 7. $20,000."). Save. | 1 |
| Sat evening | **Press scrum**: two panels, one choice. Where no beat hosts it, its face is Nour, the tour broadcast's trackside host (7.3): one caption and her face chip. | 1 |
| Sat night | **Saturday night**: the free slot where the book, the party and romance compete. Drinking makes you Hungover for moto 2. | 1 |
| Sun morning | **Race morning**: whoever in the paddock has the highest spark may come to the pontoon for **a kiss for luck** (take it, wave them off, or kiss them in front of everyone, which posts); the game records who was kissed (`luckk`). Hungover: no kiss offered. | 1 |
| Sun afternoon | **Moto 2**, gridded in moto 1's finishing order. **Podium**, three panels with the town's trophy, crowd and champagne; if you're on it, **Champagne**: you choose who comes up (recorded as `podk`), and the photo posts automatically to everyone with a claim on you. The podium interview has Nour's face (never on screen with a real rider). **Press conference**, three questions, asked by Nour: thank the sponsors or not; praise or call out a rival; the personal one ("Who was the kiss for?"), where denying someone hurts them and naming them makes it public; **Name her** is an answer while you are Seeing or more with Nour. **Standings card.** At most one post-race beat in this session; the rest move to the evening and next morning. Save. | 1 |
| Sun evening | **The town resolves through your result** (5 bands × ahead/behind each rival, §6.3). After a hard crash, the **med tent** replaces it: whoever present has the highest bond plus spark arrives first, and a Miami partner calls on video. | 1 |
| Sun night | **The last night**: the fling's ending, the celebration, or filing contingency claims yourself (Rory files them automatically at trust 60+). Travel overnight. | 1 |

**What the seams between the motos may read.** The pits, the press scrum, Saturday night and race morning may read moto 1: your place, contact with a rival, whether you were ahead or behind each rival, and each rival's own place or DNF. Only scenes after moto 2 read the weekend result.

**Forfeiting moto 2.** In Doha, taking Rory to hospital forfeits moto 2 without riding it: it is booked as a non-start (no points for that moto), and the weekend is scored from moto 1 alone.

**Special weekends.**
- **Cayman (R3):** the week shifts a day (Tuesday to Easter Monday). Day 1 rides the course as **one full lap**. There is **no qualifying**: Saturday afternoon is practice only, and the grid comes from the standings. **Sunday is Easter**: the Easter camp in the morning, the Nor'wester forecast in the afternoon, and the set piece (the *Lantern* party at anchor, Clive's envelope) at night. There is no moto 1. Monday is one endurance moto (about 2:40 a lap, one lap), checkpoints called with times, then the resolution at the camp. Points and purse come from that one moto. Moto 2 grid rules don't apply. (Decision 2 says two motos a weekend; one moto here is flagged for Dustin, 11.3.)
- **Havasu (R9):** four motos. **Thursday afternoon, Crown motos 1 and 2** in the afternoon wind (a second weekend-shaped `HS.open` flagged `nopts`: no series points), gridded by the standings, moto 2 in moto 1's order. **Friday's qualifying sets moto 3's grid.** **Saturday morning, moto 3 on the glass** (`am`, chop .3: Nico's water), with the pre-race panel folded in; the pits and the visitor follow in the afternoon. **Sunday afternoon, moto 4** in the wind (`pm`, chop .8), gridded in moto 3's order. Round 9's series points come from motos 3 and 4 only. **The Desert Crown** goes to the best total over all four (the points table applied per moto, tie to the better moto 4). Plate One and the Desert Crown can go to different riders. Fallback if the Thursday weekend isn't ready: both titles from motos 3 and 4. **The bag run** (Friday night) is raced at night on `havasu` reversed, from the bridge end; the bridge and the channel are its pictures, not a separate course. **Sunday after moto 4**, the post-race seam is a hub of up to three short scenes that can still change who waits (Yoyi's credit, Quinn's last interview, Hap's call), then **the End of the Dock** (Sunday evening) is the last scene before the epilogue. Sunday night has nothing.
- **Home round (R8):** Quilla forms Monday, brushes Miami on Thursday night, and is gone by Friday; the street feast after the storm replaces Friday's hospitality. If the vote fails, Friday morning is a trailer panel to St. Pete and the weekend runs on `stpete`.

**The week templates** (fixed seams by day and slot; `!` marks a story seam a pack fills):

| Week | Engine seams | Story seams |
|---|---|---|
| Standard (R1, R2, R4–R7) | 1a ride · 2m dawn · 5m meeting · 5a quali · 5e hosp · 6m pre · 6a moto 1 and the pits · 6e press · 7m morning · 7a moto 2, podium, press, standings | 1m `!arrive` · 3a `!turn` · 4a `!duel` · 4n `!twist` · 5n `!set` · 7e `!resolve` |
| Cayman (R3, Tue–Mon) | 1a ride (one lap) · 2m dawn · 5m meeting · 5a practice (no qualifying) · 5e hosp · 7m morning · 7a the Island Run, podium, press, standings | 1m `!arrive` · 3a `!turn` · 4a `!duel` · 4n `!twist` · 6m `!camp` · 6a `!forecast` · 6n `!set` · 7e `!resolve` |
| Havasu (R9) | 1a ride · 2m dawn · 4a crown (two motos) · 5m meeting · 5a quali · 5e hosp · 6m moto 3 · 6a the pits · 6e press · 7m morning · 7a moto 4, the Desert Crown, Plate One, press, standings, the post-race hub | 1m `!arrive` · 3a `!turn` · 4m `!duel` (Earl's vintage lap) · 4n `!twist` · 5n `!set` (the bag run) · 7e `!enddock` |
| Home round (R8) | 1a Bay 7 · 5m meeting · 5a quali · 6m pre · 6a moto 1 and the pits · 6e press · 7m morning · 7a moto 2, podium, press, standings | 1m `!arrive` · 2a `!vote` · 4a `!shutters` (shutter Chela's house or the press duel vs Nico) · 4n `!storm` · 5e `!feast` · 5n `!summons` (Boyd) · 7e `!resolve` · 7n `!depart` |

**Saves and resumes.** Every seam above is a save point. A page killed between the flag and the story's `done` is repaired on load by `HS.report(seq)`. There are no restarts; Retire counts as a DNF.

---

## 5. Systems, with starting numbers

**The one cap.** Every story effect on the ski (energy, hangover, banged up, skills, holder, setup, rental, dawn ride, parts, wear, sabotage, illegal parts, cards) goes through `edge` on `HX.top`, `HX.turn` and `HX.launch` and is **capped at ±0.02 in total per moto, summed across the three axes**: when the sizes of the three add up to more than 0.02, all three are scaled down together. Each rival's story form (including Nico's fear) is capped the same way. The racing stays the player's own. (A per-axis cap would allow three times as much; the summed cap is the default until Dustin says otherwise, 11.3.)

### 5.1 Money

**Two balances.** **Clean** is the bank and the garage wallet: purses, sponsors, shows, shoots, jobs. Only clean money pays entries, freight, rent, dealer parts and anything a sponsor can see. **Dirty** is a bag shown in the top bar only while you hold some: runs, the book, bets, fixes. It pays Boyd, bribes, bets, the river-yard respray and the black-market parts man. A search seizes anything over $20,000. Spending dirty money where people can see it (a cash ski, a chrome watch) costs heat +10 and a radio mention.

**Start:** $6,200 clean, $0 dirty, one GP-class ski worth about $38,000, no spare.

| Cost | Starting number |
|---|---|
| Bay 7 and the loft above it | $950 a leg, charged while you're away too |
| Living between legs | $200 a week; daily food is folded into lodging and energy (no food meter) |
| Lodging on the road | Crew motel $90, team hotel $220, the nice place $450 a night; the hauler is free in the US |
| Freight and two tickets | Doha $5,200 · Pattaya $4,600 · Cayman $1,900 · Daytona $600 (truck) · Olbia $4,800 · Győr $900 (ferry and road from Olbia) · Toba $5,000 · Miami $0 (St. Pete $300) · Havasu $1,400 (trailer) |
| Rental ski abroad instead of freight | Saves $1,500–2,000; turning −0.01 until Wrench 3 |
| Entry | $450 a round |
| Service after a weekend | $350–900 by wear |
| Parts | $400 (intake grate) to $7,500 (engine build) |
| Rory's share | 15% of purses (a partner, not an employee) |
| Holder | Local hire $150, or Ronny's ticket plus $200 (launch +0.01) |
| Lawyer, bail | Lionel Achter $3,000–12,000; bail $10,000–50,000 |

An honest season costs about **$58,000**. Nine 5th places earn about $19,000 in purses. That gap is the money engine: sponsors, side careers, Boyd, or skipping a round. **Tune targets for the season bot:** an honest top-five season with sponsors and some shoots ends near even; an honest season that also pays Chela's roof needs regular podiums or the label; a crooked season ends rich and owned. Havasu is always reachable: Rory will drive the trailer 2,400 miles on $1,400 of fuel, on credit if he must.

| Dirty income | Starting number |
|---|---|
| A Miami bay run | $3,000–12,000 by cargo and light bars |
| Daytona rig run (Boyd's crate) | $8,000 |
| A throw (6.5) | $10,000–40,000, more the closer you are to the title |
| A bet on yourself | Up to $10,000 staked, priced from where the book expects you to finish (your current Auto pace and recent results), from 3:1 for a top 3 to as long as 12:1 for a win; a payout never exceeds **$40,000** |
| The Havasu bag | $250,000 if you take it and vanish (the "Gone" ending) |

**Washing**, one route per front, at most $10,000 per front per leg; each wash makes a crime secret with the front's owner: **Yoyi's "royalties"** (20% cut, needs Yoyi bond 50), **Bay 7's parts invoices** (25% cut, heat +3, case +2), **Vos's fund** (10% cut; every dollar becomes evidence, case +5 when Vos falls).

**Debt to Boyd** carries no interest until Pattaya, then 10% a leg. He is happier to take favours than cash.

**The season clock in You:** *The roof*, Chela's roof, **$18,000 by 1 September** (the quote arrives in February). A progress bar under the Next line. If it isn't paid when Hurricane Quilla comes in home-round week, the house floods and Chela moves to a cousin's (5.4, §7).

### 5.2 Energy and mood

| Meter | Rules |
|---|---|
| **Energy** 0–100 | Sleep restores by lodging (+50 to +70; home +70). A slot costs 5–25; a moto 20; a show 30; a run 25. **At the start line:** 60+ no effect; 30–59 turning −0.01; under 30 turning −0.02 and a slow launch. Each Fit level lowers those bands by 5. Hungover (drank on Saturday night): turning −0.01 in moto 2 and no kiss for luck. |
| **Mood** 0–100, shown as a word | Win +20, podium +10, DNF −12, fight −15, a date +8, a night with someone +10, an idealised homecoming +15, 3+ light bars −5 a day. Under 25: the warm choices hide and the tap game's window narrows. Over 75: Charm counts one level higher. Words: Gutted, Flat, Steady, Wired, Flying. |
| **Banged up** | A hard crash (5.4), or two crash rescues across one weekend. Turning −0.01 next round, unless you pay the physio $600 and spend a free slot. Daytona and Toba double the chance (more rescues in big water). |

### 5.3 Heat, the description, the case

**Heat** runs 0–100 and shows as **blue light bars**: 1 at 20, 2 at 40, 3 at 60, 4 at 80, 5 at 95. Miami heat lasts all season; it falls 3 a day in Miami (1 a day at 3+ bars) and 2 a day while you're away. Daytona and Havasu keep **local heat** that resets when you leave. Abroad there is no heat: the law there is customs, harbour authorities and stewards, and the crime abroad is only the book, the paddock and the money.

| Heat rises | Heat falls |
|---|---|
| A night run +10; a run seen in daylight +20; each patrol you shake +4; a witness clip +12; a throw the stewards review +15; dirty money spent in sight +10; a fight +5 | The daily decay; Lionel −20 for $3,000; informing −25; a respray clears the description and −15 |

**Your hull has a description.** A witnessed run writes your hull colours and number into a card in the top bar (tap it to see who saw you). The radio and the feed read it out ("blue-and-yellow ski, 40 on the hood"). On a Florida race morning with a matching description, the invented county marine unit (Sgt. Brito) comes to your pit: a short scene with a choice. Breaking the match: a $1,800 respray at the river yard (dirty), racing the spare, or a borrowed ski for runs. Vos's chrome wrap is the loudest description in Miami.

| Bars | On the water | On land |
|---|---|---|
| 1 | One patrol ski (existing `hunt`) | Nothing |
| 2 | Two patrol skis working together, one cutting you off | Reese's worry +10; Brito texts Yanet |
| 3 | A patrol boat with a spotlight cone (a slower `hunt` hull with a cone drawn by `hudOverlay`); your description goes out | Brito at your pit on Florida race mornings; sponsors' behaviour clauses wake; a detective calls Yanet |
| 4 | Played as consequence, not a new hunter: the inlet is closed, so runs end at the nearest marina, and a raid on Bay 7 (40% of dirty money impounded, a free slot lost) | Each sponsor runs a review |
| 5 | Played as consequence: a warrant | You are stopped at the airport the next time you land in Miami (a Pinched chapter) |

**Bay runs** (Miami, repeatable; data in `mia/runs.json`). From the first time you take anything from Boyd, Night in a Miami leg can offer one run: a pickup, a drop or a chase, each a row with its course and direction (`lagoon`, `river` and the bay's night variants), cargo, pay ($3,000–12,000, by cargo and light bars), the patrols `lawFor` sends, and who asks (Boyd's crew, or a favour owed). At most one a night and three a leg; a run refused costs nothing but Boyd's mood. The flash-forward's payoff (L0 Thursday) and the boat-show inlet run (L4 Saturday) are fixed rows; the rest are drawn from the table.

**Shaking a patrol** (new, gated to run mode): lead it over a wave top so it hops and spins out (a new spun-out state for `hunt` skis, 3 seconds), past a channel marker it clips, or through moored boats it won't plow through. Each shake drains the bust gauge by 25 and earns a clip. Rams are always signalled and keep `CHASE_COOL`. Skill beats numbers up to three bars. Tuned with `node tools/chase.mjs`; ordinary races must not change.

**The case** (0–100) is separate from heat: heat is the street, the case is paper. **Only evidence moves it, and nothing is ever caught by dice.** Sources: Quinn's footage aired (+10 to +25), Yanet's manifests handed over (+15), Ronny's reports on where the trailer sleeps (+10 each US leg while he's on Boyd's payroll), a flipped witness (+20), a reviewed throw (+10), washing (above). At 40, an inspection or a raid *can* find something, but only if someone passed on the information: the flag `case_tip`, set only in a person's beat (Ronny reporting while still on Boyd's payroll, Quinn airing raw footage, a fling who ended badly and knows a crime secret, or a betrayal-by-neglect candidate acting). At 60 a sealed indictment is drafted: Act V's arrest risk. Handing a town card of evidence to Brito or the task force moves the case off you and onto Boyd (case −15 each, and opens the Witness path).

**Pinched is a chapter, not a reload.** The way out: Lionel ($3,000–12,000); a favour for the task force (opens the informant thread); or the time (days in county, which skips the next round through `HS.skip()`). Impound means racing the spare, the Heron (if restored) or Lourdes's demo ski (top −0.01). Your one call goes to the person with the highest trust who has money; visiting day shows who comes. A bust never ends the season early: you can race Havasu on bail.

### 5.4 Relationships

**Meters per person:** **bond** (closeness) and **trust** (safety, with scars that lower its ceiling for good), shown as pop-up numbers; **spark** (wanting), shown only as tells at 20 ("Keeps finding reasons to be near you"), 40 ("Looks at you a beat too long"), 60 ("Texts you after midnight"), 80 ("Can't keep it off their face"); **jealousy** (only someone with a claim on you, or a crush at spark 50+); **worry** (fear for you). Numbers as in the romance brief §2.1 and §6.2: a flirt in a loved tone +4 to +8 spark, a hated tone −3; a new date plan +6 (repeat +2); shared danger +8 to +15; apart with contact +1 a day up to +7; −1 a day after 3 stale days together; −5 after a fight. **The adrenaline window:** spark gains ×1.5 for 6 hours after a race or a chase.

**Profile per person** (`people.json`): `age`, `rom`, `cast` (castings, below), `style` (secure, anxious, avoidant, volatile: jealousy ×0.7, ×1.5, ×1.0, ×1.3), `dz` (danger stance: fear, thrill, proud, cold), `tones` (two loved, one hated, from bold, sweet, funny, honest, cool, wild), `ambition` with its own clock, `wait` (the round by which they stop waiting if your spark with them is low).

**States:** none, flirting, seeing, together, all in, fling, far, on a break, ex. **Modifiers:** `excl` (you said "just you"), `hid` (secret from the world), `trav` (travels with you). Agreements (`open`) are not in the game.

| Gate (opens an option, never an outcome; they can still say no) | Needs |
|---|---|
| Flirt offered | bond 28+ or spark 15+ |
| Ask out | bond 35+ and spark 35+ |
| A kiss beat | flirting or further, spark 45+ |
| An overnight (cuts to black) | spark 55+, trust 40+, their own `when`; never with either person impaired; never in Doha or Toba, with anyone (locals, travellers or a partner who flew in) |
| The talk (sets exclusivity) | bond 60+, trust 50+, spark 40+, three dates |
| The keys (all in) | bond 80+, trust 70+, together for 2+ rounds and one homecoming |
| A fling | a road week, spark 45+, bond 20+ |

At most **three heart choices** are offered a day. Every scene with a ♥ choice also has one without. A **lock** (the leverage rule, Sacha's recusal, Quinn's footage, holding `nico_leverage`) hides ♥ choices only: their loved and hated tones still move spark while it holds, so a romance can open late without starting from nothing. The engine sets `<pack>_<id>_met` the first time you speak with anyone (answering their call counts), so beats can read who you have met.

**Every love interest works with any choice: two castings per role.** Each romanceable role has two castings, a man and a woman, sharing one unisex name, one history, one arc and the same lines; each casting has its own anchor portrait. "Men" casts every role as a man, "women" as a woman, and "everyone" uses each role's designed casting (fixed in bible 1.3: 10 women and 8 men since Nour and Vale were added; one flip back to 9 and 9 is proposed for Dustin, bible C28). A role's casting locks the first time you meet them; before that it follows the setting in You. **A wrong casting is never shown:** every picture with a two-casting person in it (kit, panel, establishing shot, kiss and morning) exists per casting, and a picture for the other casting is made from that casting's own establishing shot, never by editing the designed casting's. When the casting a panel needs has no picture yet, the panel shows the place photograph with face chips, never another casting's shot. Third-person references go through tokens (`{he:camille}`, `{his:camille}`, `{man:camille}`); the checker refuses raw gendered pronouns and nouns for any two-casting person in any line by anyone. People who are not romanceable have one casting. Every romanceable person is 25 or older, with the age in `cast.json` and in every prompt, and is written as attracted to "you".

**Danger stance: how results land on people.**

| Result | fear | thrill | proud | cold |
|---|---|---|---|---|
| Win | bond +2 | spark +10 | bond +5 | spark +12 |
| Podium | bond +2 | spark +6 | bond +4 | spark +6 |
| Points (4th–8th) | — | — | bond +1 | spark −4 |
| DNF, no crash | bond +3 | — | bond +3 | spark −8 |
| Hard crash (two crash rescues in a moto, or a DNF after one) | worry +25 and a call | spark +8 if you're all right | bond +6, comes to the med tent | spark −10 |

A **crash rescue** is a rescue within 2 seconds of logged contact or a hard landing; a rescue for wandering off course is not a crash. The season bots report how often hard crashes fire; the target is an occasional event (about one to three a season for a mid-pack player), so the med tent and the worry calls mean something.

**Distance.** The **contact clock**: a partner who hasn't heard from you nags after **4 days** and may end it after **10** (a roll weighted by style, never certain). The **bid ledger** per partner per road week: answered 80%+ gives bond +4, trust +2, spark +4; 50–80% nothing; under 50% bond −6 and jealousy +10; under 30% two weeks running, on a break. Texts wait and never expire unless tied to a time ("Call me before your moto?"). Calls ring only at moments the game chooses, never during a race, a run or another scene, never as a push notification, at most one unprompted call per person per day. **Fly-outs:** invite them (domestic $450, Caribbean $700, overseas $1,600); they arrive on Thursday evening (wd4; Friday has no free slot) and stay through Sunday, and meeting them at arrivals is a promise. **Surprise:** "Look up." at bond 70+ with an anxious style and jealousy 40+, or a 15% roll. **Homecomings:** idealised (you answered nearly everything: they run the last ten feet), strangers ("You look different"), suspicious ("Can I see your phone?"), and the idealisation gap (spark well above bond: a perfect first night, a fight on the second morning). **Partners who travel:** a fling who follows you (bond 50+, spark 60+, and you asked) joins the paddock from the next round with `trav`, and meets your Miami partner at the next homecoming. At most one follower at a time. **What stays loaded:** leaving a town unloads its people, places and pictures, except a follower and anyone holding a "see you at Havasu" promise (`hv_<id>`), who keep their record, lines and pictures all season. A follower's lines file has a `follow` block written only against roles (`@bar`, `@pits`, `@stay`) and travel sets, so it plays in any later town, and the follower's kits are made at those sets.

**Secrets: one paper trail for love and crime.** A secret is `{k, o, w, kind}`: about k, kept from o (or `*`, everyone with a claim), weight w, kind `love` or `crime`. Each morning it leaks with chance **w/100 × (0.05 + sources)**, capped at 40%. Sources: a friend in common +0.5 per tie (high in Miami, about zero abroad); a posted clip with k in shot +0.8 for 3 days; a rival who knows +0.5, doubled on a race day you beat them; a fling that ended badly +0.6; Lux's photographers while Lux is in town +0.3; 100k followers +0.1 per source; team hotel +0.2; nice place ×0.5. **Quinn's camera** never rolls: she decides, by her bond and trust. A crime secret can also reach **the case** through a witness. A partner who asks to see your phone may find **the burner**. Weight falls 2 a week once you've left the town. **The Secrets card** in You lists each open secret with the faces of who could tell.

**Confrontation** (a leak, or jealousy 65): **Confess** (trust −10, scar 5/5, jealousy +30: always cheaper than being found out); **Lie** (odds 0.3 + 0.05 × Charm + 0.004 × trust; if it works the secret's weight rises by half, if not the outcome is a step worse than the truth); **Blame the moment** (a kiss only, never a night); **Walk out** (they decide). Found out while seeing: jealousy +20; together: scar 30/20 and a break or an ex (confessed: 10/5); all in: scar 45/30, they move out. **They can stray too**, only out of neglect. **Ultimatums**, at most two per person per season: "Stop running for Boyd", "Skip round N", "Them or me", "After Havasu you stop", "Move in or move on".

**Friends, loyalty, betrayal.** Loyal (bond and trust 60+): they help in the climax with an alibi, a warning, a boat with the engine running. **Betrayal by neglect:** bond 60+ and trust 35 or less for 7 days makes a person a candidate; small slights show in the morning recap first; in home-round week the strongest candidate acts against something you built (the shop, the slip, the ski on race morning). Choices that will be remembered say so, and the game keeps the promise.

### 5.5 Fame, followers, the press

- **Followers** start at **2,400**. Weekend win +12,000; podium +4,000; holeshot clip +800; a pass on a marked rival +1,500; a podium kiss +5,000; a chase clip +2,500 (heat +12 if it shows your hull). A posted clip goes **viral** with chance 5% × quality (1–5), +10% in a week you won: ×10 its gain. A crash clip is +2,000.
- **Thresholds:** 10k Lumen shoots; 50k Fathom signs you and club shows; 150k you're recognised everywhere; 500k celebrity invitations and Northwake raises its offer; 1M the boat show's main stage. **Lux follows you** as a fixed beat in the May home leg (L7) if you have played at least one show, or the day you pass 150k if that comes first; the label then calls at music rep 50 (5.6). 150k by May is out of reach for most players, so nothing in the music arc or Lux's romance waits on it. **Fame is exposure:** from 150k you're recognised, so every night run adds heat +3 and every leak source +0.1 per 100k.
- **Airtime:** Nour, the broadcast's trackside host (7.3), decides who she stops for on the grid walk and who gets the last word at the press conference. At her bond 40+ (and not benched): followers +500 a weekend; at bond 60+: sponsor mood +2 a round; at her stage -1 she walks past your ski on air: sponsor mood -1 a round.
- **The press** writes three headlines every weekend from your result and conduct: the sport's own site, the town's paper, and *The Morning Tide* in Miami (satire aimed at the hype). A headline about crime conduct (a throw, a review, a run, a bust, the description) never uses your name, only `{mynum}` and `{desc}` (1.5): "The 40 ski sat up on the last lap", not a name.
- ***Wake Line*** posts an episode after Pattaya, Daytona, Toba, the home round and Havasu: talking-head panels of Camille, Nico, Rory and Quinn that contradict what you just did. Its raw footage is also evidence (5.3).

### 5.6 Music and other side careers

| Step | Rules |
|---|---|
| Studio | Yoyi's container studio at the river yard; on the road, Pattaya's beach club and Olbia's yacht. One slot and $250 a session (free at Yoyi bond 60). **Write**: pick a subject: the water, the money, the city, or **a person** (spark 50+ with them: quality +1). **Record**: the tap-on-the-beat game (lifted from world.js `tapGame`); accuracy plus Flow gives quality 1–5. |
| Release | Needs 10k followers. Streams pay $100 × quality² a week, decaying over 4 weeks. A hit (quality 4+ and a viral roll): followers +50,000, music rep +15, $3,000. **A song about a person:** they get spark +10 (proud or thrill) or bond +5 (fear or cold); everyone else with a claim hears it, jealousy +15. |
| Shows | Pattaya beach club; Olbia yacht party; Győr lakeside party; Toba palm-wine stall (you sing for the table: bond, no pay); **the Lowlight**, a warehouse club on the Miami River (from 50k followers); the Havasu bridge party. Pay $500–5,000 by music rep. A show is the tap game, costs 30 energy and ends after 1 a.m., so on a race eve it costs edge. |
| Label | Slack Tide Records calls once Lux follows you and your music rep is 50+: $20,000 advance, two tracks due by the home round. Miss them and the label recoups from royalties and Yoyi loses the credit. |
| Opening for Lux | Lux's surprise home show at the Lowlight, offered for the home round's Saturday night, between your motos: the season's purest "survive Saturday night". |

**Other work:** Lumen shoots ($3,000, one slot, energy −15, mood +5; you are never in the picture: the panels show the photographer, the lights, the crew at the monitor, and Vale, Lumen's face, on set); Vos content days; Fathom stunt clips; Miami jobs (rental-dock shift $140, coaching at the rock pit $200, a boat delivery $400, one of them Boyd's). **Famous people:** Lux Navarro travels; one-panel cameos by invented celebrities: an action-film star at the boat show, a celebrity chef in Olbia, a tech founder at Havasu.

### 5.7 Sponsors (four, one review)

| Sponsor (invented) | Signs | Pays | Terms | Ends when |
|---|---|---|---|---|
| **Halyard Marine** (Lourdes Bain) | Day 1 | $3,000 parts credit; $750 a podium, $1,500 a win | Decals, one dealer day a home leg | You sign with Northwake |
| **VOS Capital** (Sterling Vos) | Day 1 | $15,000 signing, $2,500 a round | Chrome wrap (your description), 3 posts a round, 2 content days a home leg, clause 14 (no public scandal at 2+ bars) | Payments bounce from Győr; the feds raid the tower in Toba week |
| **Lumen Eyewear** | 10k followers | $3,000 a shoot | No public fights; follower growth. **Vale** is the campaign face; Camille and (later) you are its athletes; the couple option at the boat show ($5,000 now, $5,000 on the home round's Sunday; a breach ends it); next season's athlete face offered at the home round's launch ($40,000). **One departure:** signing the couple deal signs you with Lumen early, below 10k (bible 4.16, `vale_shoot` var B) | Camille is their face too: if you feud publicly, they keep only one of you |
| **Fathom Energy** | 50k followers or a win | $2,000 a round, $1,000 a viral clip, $500 a holeshot, $500 for pole | One viral-quality clip every two rounds | An arrest |

**VOS's terms in full.** The **chrome wrap** replaces your livery on the water while VOS sponsors you: a mirror-chrome hull (`#d4d9df`), black trim (`#14171a`), teal slashes (`#19c3b1`), your number in black on chrome plates; it is your hull description while it lasts, and taking it off costs the river-yard respray. **Clause 14** (no public scandal at 2 light bars or more): a breach is a headline, a posted chase clip that shows your hull, an arrest, or a reviewed throw while you are at 2+ bars. The first breach stops that round's $2,500 and costs sponsor mood −10; the second ends the deal and VOS claws back the $15,000 signing from clean money (what you can't pay becomes a debt to VOS, which Lionel can fight). After Győr, when VOS's payments bounce, clause 14 is moot.

One standing figure, **sponsor mood** 0–100 (starts 50), stands for all four, plus each sponsor's clauses. **The review** is in the May home leg: at 30 or under the weakest deal drops you; at 70+ every deal pays 25% more. **Contingency claims:** a podium shows a claim in the Next line; it is a Sunday-night slot choice (against the fling's last night and the celebration) unless Rory's trust is 60+, when he files it himself. Deals renew after Havasu, which sets the epilogue's money.

**The team offer.** Top 5 in the standings after Daytona: Marisa flies to Miami in May. Northwake offers a factory ski from Olbia (top +0.01 within the cap, wear −30%), $3,000 a round and travel. The price: Camille becomes your teammate; Halyard and Lourdes are gone; **team orders** at Havasu ("if Camille can win the title, you let Camille through"); Rory comes only if you pay his 15% yourself. **Rory's offer comes whatever you did:** at Győr (R6 Wednesday evening) Camille's crew chief quits, and Marisa offers Rory the job for next season, with a salary and health insurance. That is Rory's dark moment for every player (7.4); he must answer by the home round.

### 5.8 The garage, the ski, the mechanic

- **Class:** GP for everyone, all season (Open renamed GP in pro mode). Free play keeps Stock, Limited and Open.
- **Parts slots:** pump and impeller, intake grate, ride plate, sponsons, ECU map, exhaust, engine build. Bought at Halyard (Miami; Halyard's $3,000 credit spends here), from Anil (Doha, and one part anywhere later as a favour), in the paddock, or from Northwake. In pro mode the ski is the class build, so a part is story edge, not a garage setting: each gives **one small edge on one axis, or slows wear**, always inside the one cap (5.0), for the rest of the season.

| Part | Price | Effect |
|---|---|---|
| Pump and impeller | $2,800 | launch +0.005 |
| Intake grate | $400 | wear −25% |
| Ride plate | $900 | top +0.005 |
| Sponsons | $1,200 | turn +0.005 |
| ECU map | $1,500 | launch +0.005 |
| Exhaust | $2,200 | top +0.005 |
| Engine build | $7,500 | wear −25% |

  Two parts on one axis add (+0.01). The worth card lists them in the edge sheet. Boyd's illegal parts and Northwake's factory ski are separate (below and 5.7).
- **Wear** 0–100: +8 a moto, +6 more in rough water, +5 per rescue. Over 60: top speed −0.01. Over 85: a **pre-race scene** (pump cavitating, a cracked ride plate) where you pay for the fix or race it with top −0.02. There is no mid-race mechanical DNF.
- **Rory** is crew chief and partner. Between motos he gives the wear call. The higher your Wrench, the more likely you hear the right setup call (matched setup: turning +0.01). At trust 60+ he spots sabotage the night before.
- **Sabotage:** after you cross Boyd or the Altamars, a race morning can open on something wrong (water in the fuel, a fouled intake, a cut line), shown as an insert shot, never how. A short look round the pits shows who was where. Then: race it hurt (wear +30, top −0.01), pay $600 for a fast fix, or go after whoever did it and miss the pontoon kiss and warm-up.
- **Illegal parts** from Boyd's man at the river yard: top +0.01, and any win invites a protest.
- **A spare:** $14,000 used from Lourdes, or **the Heron**, a runabout race hull Hap built in 1994, restored with Hap in two free slots of the May leg (free; it is the heart of his arc, and Boyd's 1987 ledger is sealed in its foam). Restored, it races as a spare with no edge of its own.

### 5.9 Skills (0–5, raised by doing; levels at 30, 80, 150, 250, 400 XP)

| Skill | Raised by | Effect per level |
|---|---|---|
| Ride | Dawn rides, Hap's lessons, practice laps | Edge +0.005 in rough water, capped at +0.02 (inside the one cap) |
| Wrench | Working with Rory | Service −10%; better setup calls; no rental penalty from 3; fix sabotage yourself at 4 |
| Charm | Talking, press, flirting | Lie, flirt and press odds +5% |
| Fit | Training slots | Max energy +5; energy bands −5; heal faster |
| Flow | Studio, shows | Tap window +10 ms; track quality +1 at 4 |

---

## 6. Racing that matters

### 6.1 The field of 12

| Slot | Riders |
|---|---|
| The player | Default Dustin Charrier #40 (ri 9), or the created racer in Dustin's slot. Ratings are Dustin's placeholder ratings either way. |
| Nine real riders | Vanjae Ramgeet #116, Vaylon Ramgeet #3, Deven #27, Garrett Loftin #114, Tory #88, Andre #31, JJ McLean #45, GJ #96, Chris Macclugage #46, with their placeholder ratings and the existing AI |
| Two invented rivals | **Camille Roux #11** and **Nico Altamar #7** (`RIVALS`, appended after `RACERS`; `RIDERS = RACERS.concat(RIVALS)`) |

**Engine work:** `gridUp` gains 12 slots (three rows of four) in pro mode only; `PRO_PTS`; the HUD, timing strip, results and standings for 12; `makeSki`, r3.js, party.js and draw.js read `RIDERS`. With no `field`, `form` or `W.ev`, `node tools/sim.mjs` must print byte-identical output, `chase.mjs` must be unchanged, and free play's `tour13` save must be untouched. "Byte-identical" means against the latest baseline: the racing audit's packages (11.1) are the only work allowed to move it, each with a written diff. New `sim --pro` at every stop, paces 0, 0.5 and 1: 0 rescues, 0 DNF, off-course steps as in §3 (0 on new courses; no worse than baseline on `havasu`, `daytona` and `jomtien` until audit P4, then 0 except `daytona`); Camille and Nico in the top four on average at pace 1; and **neither rival averages more than one place better than the best-rated real rider** (ratings summing to 3.16, the roster's ceiling). (Two rivals averaging 4th leave the other ten averaging 7th, so "real and invented riders within one place of each other" could never be met.)

**Points (`PRO_PTS`), per moto:** 25 · 20 · 16 · 13 · 11 · 9 · 7 · 5 · 4 · 3 · 2 · 1. A weekend's two motos are added for the overall, a tie going to the better moto 2. Series points are paid on the same scale by weekend overall. **Never doubled**, Havasu included. Ties in the standings go on countback (more wins, then more seconds, and so on), never by roster order. Free play's 10-place `PTS` is unchanged.

**Auto pace** moves once a weekend, after the last moto, by the audit's seconds-behind rule (audit P12). A weekend with a throw band, a forfeit or a retirement leaves it where it was, so throwing never makes later races easier. No rubber-banding: rival pace is consistent per course. Tune so the title is usually alive into Havasu and Camille and Nico usually finish in the top four.

### 6.2 The two rivals

| | **Camille Roux, #11** | **Nico Altamar, #7** |
|---|---|---|
| Age, home, team | 29, Marseille; holds the sea series' world title, here to take Plate One; Northwake works team | 27, Miami; Altamar Racing (his father's money) |
| Ratings (placeholders; each sums to 3.16, the roster's ceiling) | launch 1.00 · corner 1.04 · rough 1.12 | launch 1.14 · corner 1.06 · rough 0.96 |
| Livery | Silver hull `#c9ced6`, petrol trim `#0e4d64` | Crimson hull `#c8102e`, chrome-white trim `#eef1f4` |
| On the water | Precise and clean; never hits first; closes the door on the inside; unbeatable in chop | The holeshot king: dives inside at turn 1, makes contact, fades when the water gets big |
| `aggr` (6.4) | 0.3 | 0.75 |
| Secret | Lower back failing; this season decides a lifetime Northwake contract | Afraid of rough water. His father owes Boyd |
| Fear on the water | — | In motos with chop .6+ (Doha, Olbia, Toba, Daytona if the riders vote to race the break, Havasu's afternoon motos) his form is −0.02 turning and his rough rating drops to 0.92: you can see him lift in the rough zones. Fear **is** his form for that moto, inside his ±0.02 cap: nothing stacks past it. Passing on Hap's lesson at Toba (`nico_lesson`) cancels the fear and adds nothing else |
| Romance (two castings each) | Rivals to lovers: respect first, volatile; hidden because the team forbids it. `style` volatile, `dz` thrill, loves bold and wild, hates sweet | The bad idea: chemistry with a cruel streak and a redemption arc; hidden for the family's image. `style` anxious, `dz` proud, loves funny and bold, hates honest |

**On the HUD** (pro mode only): both are marked rivals, tagged in their hull colours with their gaps on screen and a "Passed Nico" flash.

**Form.** The story can move a rival's form by ±0.02 for one round (`rform`), summed across axes like the player's edge (5.0), with Nico's fear counted inside it. Camille's back: turning −0.02 at Toba if it was kept secret and got worse, +0.01 if you helped. Nico: launch +0.02 the week his father humiliates him (in a fear moto the two share the cap and are scaled down together).

### 6.3 What a result moves

Post-race scenes are written **per band and per rival (ahead or behind)**, so a scene never contradicts the water. Scenes between the motos read moto 1 the same way (4.5). Setbacks come off the water (a protest, a cracked hull in tech, a sponsor walking). Losing fails forward into a different scene, never a dead end.

| Weekend band | Money | Sponsor mood | Followers | Rivals | People (5.4 stance table) | The book | Town |
|---|---|---|---|---|---|---|---|
| Win | Purse, every claim, moto wins | +12 | +12k, viral chance +10% | 2nd place rival: Nico grudge +6; Camille respect +6 | Thrill and cold: spark; proud: bond | Boyd's asks grow: a winner can choose where to finish | "win" resolution |
| Podium (2nd–3rd) | Purse plus claims | +6 | +4k | Head-to-head booked | as table | Odds shorten | "podium" |
| Points (4th–8th) | $2,400–1,100 | 0 to +2 | +1k | Booked | as table | Boyd wants a band | "points" |
| Back (9th–12th) | $900–400 | −4 | 0 | Nico mocks you in the press | as table | Boyd wants a mule, not a rider | "back" |
| DNF | $0 | −8 unless the crash makes a clip | −1k, or a crash clip | Camille's respect +5 if you were hurt | worry; med tent | A debt you can't pay this week | "dnf" |

When a **real rider** wins, the result card names them from data only and the arcs resolve on your finish relative to Camille and Nico.

### 6.4 Rivals' behaviour

- **Grudge and respect** (0–100 each, per rival) plus a head-to-head record. Start: Camille grudge 10, respect 20; Nico grudge 40, respect 10.

| Event (read from the moto report) | Effect |
|---|---|
| A clean pass on them (no contact logged within 2 s) | respect +3 |
| Contact you started (you were the overtaking ski in the `hit` incident) | grudge +8 |
| Finishing ahead | grudge +2, respect +2 |
| Beating them for the win | Nico grudge +6; Camille respect +6 |
| Calling them out at the press conference | grudge +10 |
| Covering for them in a crisis | respect +15 |

- **Grudge 60+:** that rival's `aggr` rises by 0.2 against you only. **Respect 60+:** they race you clean and leave you room; at Havasu they may make one gesture (6.7).
- **`aggr`** is the one new AI behaviour: a pro-only, rival-only bias toward the inside line at turn entry, borrowed from the `hunt` steering, absent unless set. It is unset for the real roster, so their racing doesn't change. It ships only if `sim --pro` stays clean; otherwise rivals keep their ratings and form only.
- **For the romanceable**, close finishes raise spark; contact raises spark and grudge together. That is the rivals-to-lovers engine.

### 6.5 The book on your motos

Boyd runs a book on the tour (Teo carries his offers in the paddock abroad; in Doha, Pattaya and Toba, where the content line bars any other crime, the book's business comes only from Teo, in a beat written in the town's pack, and no local places or takes a bet). **At most four offers a season**, each optional:
- **A bet on yourself** with dirty money (priced from where the book expects you to finish, 3:1 for a top 3 up to 12:1 for a win; payout capped at $40,000).
- **A band to finish in** ("5th to 8th in moto 2", or "behind Nico in moto 2") for $10,000–40,000. Bands name only you, Camille or Nico, never a real rider, and nothing ever suggests a real rider is in on anything.
- **Later, "make sure Camille loses"**: a band set on a rival's result, played by how you race them.

**The throw is played on the water.** A small mark shows the band on the HUD. It is **clean** if you land in the band with your last lap within 6% of your average lap and no more than two places lost on the last lap without a logged incident. **Too obvious:** a stewards' review ($2,000 fine, sponsor mood −15, a headline, case +10, Quinn has the footage). **Outside the band:** you owe Boyd 1.5 × the fee. **The double-cross** (win when you were paid to lose) is always open: followers ×2 for that win, and Boyd answers off the water (a cancelled slip, an insurance letter, sabotage). Lost points are real, and the standings show them. A throw never feeds Auto pace (6.1).

### 6.6 Protests, tech, team orders

- **Protests:** after you win, Altamar may lodge a protest ($1,000 bond) that forces a teardown. Legal: they pay, Nico's grudge rises and respect falls. Running Boyd's parts: disqualified, sponsor mood −25.
- **Team orders** (only if you signed with Northwake): at Havasu, if Camille can win the title, the order comes over the radio card before moto 4. Obey (Marisa's respect, next season's lead ride offer) or refuse (the team drops you after Havasu; Camille's respect +10 if you beat them clean anyway).
- **Top 3 by Toba** brings an offer of next season's lead ride from Northwake, whatever else you did.

### 6.7 Standings and the championship

- The **Tour tab** shows the 12-rider standings, points to the leader, "mathematically out", each rival's grudge, respect and head-to-head, and the title maths before every round.
- **Plate One** goes to the series champion after Havasu. The champion's card shows the #1 plate on the trailer and next season's livery.
- **The Desert Crown** (4.5) can go to a different rider: "which one counts?" is an argument the story gets to have.
- **Havasu gestures:** a rival at respect 60+ may wait for you at the end of the cool-down lap, push you back into the course after a rescue in the final, or hand you their plate.

### 6.8 The real roster

The nine real riders race every round and appear **only** in the timing strip, results, standings, the weekend card and ticker lines built from data (position, number, points). They get **no dialogue, scenes, photographs, quotes, opinions, invented events, story-driven form, bets or throws**, and no character mentions them. If one leads the standings, the story says "the points leader" and carries on with your rivals. A real rider on the podium is shown as trophy, crowd and champagne from the side with no faces; standing beside one, the shot is your point of view toward the crowd. Their ratings stay placeholders until Dustin supplies others. The `real:true` flag on `RIDERS` is refused by the picture catalog and the pack checker (`REALPEOPLE`).

---

## 7. The storylines

**Photo prompt rule for every person below.** The prompt is: the tour portrait look + "an invented [age]-year-old" + the look and wardrobe given here + the guard clause (§8.5). ♥ marks a romanceable role with two castings; where the castings differ beyond the body, both are given. Everyone is an invented adult; nobody is a lookalike.

### 7.1 The spine: one money

Every check you cash comes from one man's book. **Boyd Kittredge** runs a book on the tour from a stilt house on the flats. His forwarder **Teo** ships freight for half the paddock; **VOS Capital** (Sterling Vos's crypto fund, your chrome sponsor) is his laundromat; Vos is the Basin revival's main backer; **Slack Tide Records** runs on VOS money; and Nico's father **Rafael Altamar** owes him. The season is Boyd recruiting you to be his rider, while the law and the people you love decide whether you help bring him down. One revelation drips each round (7.8). The cleaner road exists at every step: Halyard instead of VOS, the indie label (Yoyi's own, $5,000 clean) instead of Slack Tide, saying no to Boyd and paying for it in money and the shop.

**Pick a side at Győr (R6),** in the box (your pit container, 4.4) during the storm hold. Five doors, each shaping the Havasu set piece and the ending:
1. **Brito:** "Give me whoever's above you." She shields Hap and Yanet; the Havasu bag run becomes her sting.
2. **The task force (Agent Kerr):** wear the wire. Boyd falls; you are out of the sport for a year.
3. **Boyd:** become his rider. Rich, and owned.
4. **Teo:** sell Boyd out together and take the routes, and hope Teo doesn't sell you twice.
5. **Nobody:** plan to take the Havasu bag and vanish, alone.
Not choosing by Toba is choosing Boyd's terms by default (he calls in what you owe).

### 7.2 Miami: thirteen with arcs, eleven places

| Who, age | Role and arc | Look and wardrobe |
|---|---|---|
| **Chela Ruiz**, 81 | Raised you from twelve; runs a dime book on your motos at the domino table by the coffee window (comedy, the mirror of Boyd's). **Before the Storm:** the insurer drops her house (Dec), the roof quote (Feb, $18,000), Hurricane Quilla in home-round week. Your money decides whether the roof holds | Tiny, white hair set on Saturdays, reading glasses on a chain; floral housedress, cardigan against the air-conditioning, a small gold cross |
| **Yanet Ruiz**, 34 | Chela's granddaughter, your sister in all but blood, a port dispatcher who keeps your books and reads your contracts. Notices Teo's invoices routing through VOS. Wants night school. In Act IV she buries what she knows or takes it to Brito | Tall, sharp cheekbones, tight bun; hi-vis vest over a black polo, a lanyard of blank badges |
| **Hap Boykin**, 76 | Keys-born offshore racer from the eighties who did federal time (1988 to 1993); Boyd's old running partner. Teaches Ride at dawn. **The Heron:** Boyd wants what Hap sealed in the foam of the Heron, the runabout race hull Hap built in 1994: Boyd's 1987 ledger, Hap's insurance; the diagnosis in May; you restore the Heron (your spare) and find the ledger (a Havasu evidence card worth two); his last ride | Lean and leathered, white beard, rope-burn scar on one forearm; faded denim work shirt, a captain's cap with no badge |
| **Ronny Pierre**, 22 | Haulover rental-dock prodigy and your best holder (launch +0.01). Boyd's crew pays him to report where your trailer sleeps on US legs; at trust 60+ he tells you and can feed them false times. Three podiums from you and Lourdes signs him | Lanky, close fade, gap-toothed grin; plain rental-dock rash guard, board shorts, a whistle on a cord |
| **Nadège Célestin**, 50 | Promoter reviving racing at the Basin, her house on the event bond; snuck into the stadium at fourteen in 1991, its last summer. Your record is her pitch deck; VOS is her backer | Tall, headwrap, reading glasses, two phones; a bright tailored blazer over a tee |
| **Ari Lozano** ♥, 32 | Seagrass and manatee scientist at an invented bay lab who opposes skis in the bay and holds the environmental card at the vote. Enemies to lovers. secure / fear; loves honest, funny; hates wild | Woman: wiry, sun-freckled, dark braid under a cap. Man: lean, sunburnt nose, curly hair. Both: field vest over a long-sleeved sun shirt, tide watch |
| **Marlo Jaramillo** ♥, 31 | Your ex (left when you were losing), first officer of the *Lantern*, the yacht Vos charters. In Miami until May, the Mediterranean in summer, in Olbia in June. Second chance and long distance; the first call at Sunday lunch. avoidant / cold; loves cool, bold; hates sweet | Woman: tall, sun-streaked ponytail, freckles. Man: tall, short sun-bleached hair, freckles. Both: crisp white officer's shirt with plain epaulettes, navy shorts |
| **Yoyi Lazo** ♥, 31 | Childhood friend, beatmaker in a container studio at the river yard who owes Boyd for the studio; your door to music. Grew up three blocks from Lux in Hialeah; Lux's first hit used a hook Yoyi made at seventeen, uncredited. Love out loud: Yoyi posts. anxious / proud; loves funny, sweet; hates cool | Woman: round tortoiseshell glasses, natural hair in a high puff, gold hoops, vintage denim jacket. Man: neat beard, round glasses, vintage football shirt with no crest. Both: headphones round the neck |
| **Reese Amador** ♥, 31 | County fireboat paramedic, steady, hates the danger; once pulled a rider from the bay who didn't make it. secure / fear; loves honest, sweet; hates wild | Woman: strong shoulders, dark curls in a low bun. Man: broad, buzz cut. Both: a small scar through one eyebrow, navy work tee with no insignia, trauma shears on the belt |
| **Vale Sabbagh** ♥, 29 | Swimwear model and influencer, the campaign face of Lumen Eyewear (1.6 million followers); the woman casting's face is made from Dustin's 3D model (bible 4.16). **The showmance:** Lumen pays you to be Vale's couple on camera from the boat show, fake for the cameras, then not. Her secret: Lumen owns her face, a finished digital double it means to keep instead of her. Her ambition: her own line of swim shirts, sewn by Chela. volatile / proud; loves wild, honest; hates sweet | Woman: tall, slim athletic build, long very dark waves, centre part, winged liner. Man: tall, lean swimmer's build, waves to the jaw pushed back, a short beard. Both: Venezuelan-Lebanese American, a wide bright smile, pale-gold hoops, dark sunglasses pushed up on the head; on set a white linen shirt open over a turquoise-and-white rash guard, white shorts to mid-thigh; off camera a grey hoodie, hood up |
| **Sterling Vos**, 38 | VOS Capital: chrome and hollow; satire. Payments bounce from Győr; agents raid his tower in Toba week with your face on his billboard over the causeway | Lean, gym tan, too-white teeth, swept-back blond hair; cream knit polo, white jeans, white leather sneakers, a smartwatch, an unlabelled can |
| **Boyd Kittredge**, 67 | The book. Loans, then freight, then runs, then throws, then the season's book on Havasu. Never raises his voice; prefers favours to cash | Silver hair under a long-billed fishing cap, lean and leathered; an Old Florida look: a faded vented fishing shirt with the sleeves rolled, khaki work trousers, scuffed deck boots, a steel dive watch |
| **Sgt. Dalia Brito**, 45 | An invented county marine unit. Straight, tired, decent; knows every hull on the bay; once gave Hap a pass; wants Boyd. Never romanceable | Compact, cropped greying hair; plain navy polo without insignia, polarised glasses pushed up, a shoulder radio |

**Supporting faces** (anchor portrait and one kit, no arc): **Lourdes Bain**, 52, the honest Halyard dealer (silver pixie cut, reading glasses, plain blue work shirt, a tape measure); **Rafael Altamar**, 61, Nico's father, dealer on the old speedboat strip (heavy, slicked grey hair, gold bracelet, open-collar silk shirt, cream trousers, unlit cigar); **Lionel Achter**, 64, the billboard lawyer, comic and better than he looks; he represented Hap in 1988, paid by Boyd, and has never forgiven himself (wide grin, spray tan, pinstripe suit in July, a lapel pin of a gavel); **Agent Kerr**, 41, an invented federal task force (plain grey suit, no visible badge, tired eyes). Teo is in the touring cast (7.3). **Cameos** (one panel each): an action-film star, 52, at the boat show; a celebrity chef, 45, in Olbia; a tech founder, 34, at Havasu.

**Miami places** (all businesses invented; neighbourhoods real; landmarks unnamed in crime scenes): (1) **Bay 7**, Hialeah: the shop and the loft; (2) **Chela's house**, Westchester; (3) **the coffee window**, Calle Ocho, dominoes in the shade, where Chela runs her dime book on your motos; (4) **Haulover dock and the sandbar**; (5) **the Basin**, Virginia Key; (6) **Altamar Marine**, the old speedboat strip; (7) **Vos's tower**, Brickell; (8) **the marina**, an invented Coconut Grove marina (the *Lantern*'s slip, Halyard's counter; never the real city marina by name); (9) **Boyd's stilt house** on the flats; (10) **the river yard** (Hap's boat, Yoyi's studio, the respray bay); (11) **the Lowlight**, a warehouse club on the Miami River (club shows; Lux's surprise home show on the home round's Saturday night). Trips: Stiltsville at sunset; the rock pit at dawn (legal practice water); the fireboat station.

### 7.3 The touring cast (eight)

| Who, age | Role and arc | Look and wardrobe |
|---|---|---|
| **Camille Roux** ♥, 29 | Rival #11 (6.2). Contempt, then respect, then a Daytona choice that can end Camille's career or make you allies; Olbia's hotel hallway; Toba's med tent; the title at Havasu | Woman: lean, sun-bleached hair cropped at the nape. Man: lean, close-cropped sun-bleached hair. Both: thin scar on the chin, grey eyes; silver-and-petrol race suit with blank panels; off the water, a men's blazer over a white tank or tee |
| **Nico Altamar** ♥, 27 | Rival #7 (6.2). Hate, cracks, the fear of rough water, his father's debt; free of his father or bought | Man: broad, dark curls. Woman: athletic, dark curls pulled back. Both: gap-toothed grin, diamond stud; crimson-and-chrome race suit; off the water, an open-collar printed silk shirt over a white tee, white linen trousers and a thin gold chain (the same for both castings) |
| **Rory Quintero** ♥, 34 | Crew chief, partner on 15%, from Homestead; a knee ended his own career at 26. Friends to lovers, the slowest burn (spark starts at 5; lit by a crash, a storm hold or the med tent). Spots sabotage at trust 60+. Northwake's offer tests your loyalty and his: it comes at Győr for every player (5.7), and his arc runs on through a Toba beat and the home round, where his grand gesture lands. secure / proud; loves honest, funny; hates cool | Man: compact and strong, black stubble. Woman: compact and strong, black braid. Both: a knee-surgery scar; blank team tee, cargo shorts, holder's wetsuit bottoms, a headlamp |
| **Quinn Adair** ♥, 36 | Producer of *Wake Line*. Has footage of everything; buries or sells it by bond and trust. Her network wants a villain and she picks one of you three by Toba. **Leverage rule:** ♥ choices are hidden until Quinn gives you the drive (`quinn_buried`), but her tones move spark all along, and she waits until R9. secure / thrill | Woman: lean, auburn hair in a knot, freckles; cargo trousers, black tee. Man: rangy, red-brown beard, freckles; flannel over a tee, cap backwards. Both: a shoulder camera rig |
| **Marisa Kell**, 47 | Northwake team principal. Titles, and riders who obey: the offer, team orders, next season | Tall, silver-streaked black bob; team jacket with blank panels, a headset round the neck |
| **Lux Navarro** ♥, 31 | Invented pop-rap superstar from Hialeah, the tour's party headliner; grew up three blocks from Yoyi, and the hook on Lux's first hit was Yoyi's. To be adored, and to be left alone. Hears your track, puts you on stage, turns every secret public. volatile / thrill; loves bold, wild; hates honest | Glossy curls (woman) or a sharp fade (man); a sequined stage jacket; offstage, oversized sunglasses, a cream tracksuit, gold rings |
| **Teo Barragán**, 44 | Boyd's freight forwarder at every port, shipping half the paddock's skis; carries Boyd's offers abroad and pays the envelopes. A family man who wants out, and wants the routes. Never romanceable (leverage rule). Four moods, kits at the travel sets and the pits like every traveller | Barrel chest, shaved head, salt-and-pepper beard, pale-blue guayabera, pressed grey trousers, leather document folder |
| **Nour Wassef** ♥, 32 | The trackside host of the tour's live broadcast (no title on screen): the grid walk, the podium interview, the Sunday press conference, Saturday's scrums; the woman casting's face is made from Dustin's 3D model (bible 3.8). **Off the record:** asks everyone everything and answers nothing. The broadcast's freight rides free with Teo on Boyd's favour, and at Olbia Teo buys a question she fills in with what you told her off the record. She wants the booth: to call the races, not stand beside them. Airtime (5.5) is hers to give. avoidant / fear; loves honest, wild; hates funny | Woman: long dark-brown waves with caramel lights, winged liner, coral lips, an athletic build. Man: short sides, swept-back top, clean-shaven. Both: Egyptian-Australian, chunky gold hoops with a yellow band; on camera a black sleeveless broadcast vest with green and yellow panels and gold piping, zipped to the collarbone, black tailored trousers, an earpiece and a handheld mic, all blank |

### 7.4 Love arcs: dark moments and grand gestures (staggered across rounds 5 to 8)

| Lead | Dark moment (from their own wound) | When | Grand gesture (answers the wound) |
|---|---|---|---|
| Reese | Reese is on the fireboat the night your run ends in the bay, or your Daytona crash plays on every screen in the station | L7 (May) | At Stiltsville you hand Reese your kill-switch lanyard: "You decide when I stop" |
| Marlo | On the *Lantern*'s bridge Marlo sees who you became and hands you the charter log: "I can't be on your boat and his" | R5 Olbia | At the home round you refuse Boyd over the *Lantern*'s radio so the whole bridge hears |
| Vale | Lumen unveils her finished digital double on her thirtieth birthday at the cove, and won't renew the person | R5 Olbia | At Lumen's launch you pull the plug on the double, in front of everyone |
| Nour | On Olbia's press riser she asks you, live, the question Teo bought through her producer, filled in from what you told her off the record; you decide whether it goes out | R5 Olbia (the night after Marlo's log: deliberate) | On Havasu's riser you take her microphone and ask her, live, what she wants; she says it in her own voice (R9, as Camille's, Yoyi's and Lux's: deliberate, outside "rounds 5 to 8") |
| Rory | Marisa offers Rory Camille's crew-chief job for next season (fires for every player): he will go unless you give a reason by the home round | R6 Győr | At the home round, in Bay 7: "Stay as my partner, not my crew": a new contract on a napkin, his name on the shop door, and a kiss |
| Yoyi | Yoyi posts the two of you without asking, and someone recognises who else was in your last clip (a leak) | R6 (by phone) | After the final you post Yoyi yourself and put Yoyi's name first on the record |
| Ari | A clip of your night run through a manatee zone; Ari withdraws support for the vote | R7 (by phone) | You ride the vote's demonstration lap at idle with Ari's survey team and testify for the buffer zone |
| Camille | The med tent at Toba: the back is gone, and Camille blames the photo of the two of you that cost the Lumen deal | R7 Toba | At Havasu you ride the final for the title, not for Camille, and Camille says that's why |
| Quinn | The network picks its villain and airs raw footage unless Quinn buries it | R7 Toba | Quinn burns the drive in front of you (Toba's Sunday night, or Havasu's Thursday evening, clear of the bag run), or you sign the release yourself |
| Nico | His father cuts him off for losing to you at home | R8 home | You sit with Nico and Rafael at the dealership and say it out loud |
| Lux | Lux posts your refusal of the opening slot, or the two of you, to forty million people | R8 home | You step on Lux's stage at Havasu's bridge party in front of everyone |

R5 now holds three dark moments (Vale's, Marlo's and Nour's); whether one moves is open for the head writer (bible 2.6).

### 7.5 The rivals across the season

| Round | Camille | Nico |
|---|---|---|
| Doha | First press scrum: "Americans ride swimming pools." (One scrum scene with both rivals, 4.1) | Tries to stuff you in turn one of moto 1; a war in the press, in the same scrum |
| Pattaya | Sees you rebuild your own pump at 2 a.m. in the box and holds the torch | You find him on the beach after his father's call; Quinn films him taking Teo's envelope |
| Cayman | Camille's water. If you finish ahead, Camille seeks you out at the camp after the race (a variant inside the town's resolution) | Hates the open sea; quiet all week; the North Sound duel against you |
| Daytona | **Camille's back gives out in Friday practice, and only you see it**: that evening, instead of hospitality, Camille is on your hauler's ramp. Keep the secret, use it (tell Quinn: Lumen drops Camille), or help | **The surf scares him in Friday practice**: he falls in the shore break and Jordan pulls him from a rip. He still starts moto 1; Saturday's scenes follow where he actually finished. Cover for him ("pump failure") or expose him |
| Olbia | The home sea. The hotel-hallway argument becomes a kiss, or doesn't. Team-orders talk if you're at Northwake | Aurelio Venturi's money meets him; his ask: make you lose |
| Győr | Flat water, Camille's weak round; the gap moves | Nico's round; the wins start, and so does his father's pride (his father's call is a variant inside Győr's resolution) |
| Toba | Pounding water and pain; the med tent after moto 1 (the pits' one scene that day): "Ride it for me." | The rough-water test: Hap's lesson, passed on by you (it cancels his fear), or he breaks by the lake |
| Miami | At Chela's table, if invited | His home, his father in the stands: he throws for Boyd, rides free, or crashes out |
| Havasu | Keeps or loses the plate; retirement, a Northwake role, love | The duel: free of his father, owned by Boyd, or out of the sport |

### 7.6 Music and fame arc

A podium line goes viral (Doha) → Yoyi samples it and you cut your first track (December) → Ying's beach club books your first show (Pattaya) → Lux's first cameo at Vos's yacht party (boat show) → Lux follows you in May (L7) if you have played a show (or at 150k, if sooner), and Slack Tide calls at music rep 50 → Olbia's yacht party show (Lux in the crowd) → Győr's lakeside party → you sing at Toba's palm-wine stall → the two-track deadline and Lux's surprise home show at the Lowlight land on the home round's Saturday night → Havasu's bridge party. Three ways the home round can go: open for Lux and race on four hours' sleep (Hungover rules, followers +300,000, $15,000); turn it down and Lux posts about it; skip the show and win.

### 7.7 The towns

**Template for every race town.** Five locals: a **hero** (the local duel's opponent), a **keeper** (the town's memory), a **heart** ♥ (the fling, two castings, 25+), a **wire** (the one the money touches; abroad that is the book, the paddock or a deal, never drugs or smuggling) and a **helper**. Six places, one of them the venue with the `pits` role. A cold open, a story that turns on day 3, the duel on day 4, a twist, the Friday set piece, and a resolution on Sunday evening written for all five bands. Each town leaves **one card for Havasu**: evidence, an ally or a debt. The heart's week ends one of five ways: a clean fling, heartbreak, they follow you, "see you at Havasu", or it was a con. A heart who follows you or promised Havasu stays loaded after you leave (5.4), and every local's End of the Dock panel and epilogue card live in the always-loaded endings file (§10).

**Crime-free towns** (Doha, Pattaya, Toba: `crime:false`): no run, no heat, no light bars, no drug or smuggling wording, and no dirty money from runs. The book is allowed only in beats owned by Teo (a bet on yourself, a band, an envelope, what it costs), written in that town's pack and placed at its places; no local places, takes or offers a bet, though a local may see Teo at work (Joy's visitor log, Ying's suite, Dian's camera).

| Town and hook | Locals (age: look and wardrobe) | Places | Duel · set piece · resolves by | Card for Havasu |
|---|---|---|---|---|
| **Doha: "Held at Customs."** Your container is held on the quay (paperwork only; the freight is clean). Rory hides heat illness after moto 1: race moto 2, or take him to hospital (moto 2 forfeited, 4.5). **Restraint week:** drinks only in the licensed hotel bar; the heart is a visitor; romance stops at talk, a dinner and a hand held in a car, with anyone; no kiss for luck (a hand on the shoulder) | H **Hamad**, 24, support-class rider from an old pearling family, Faisal's grandson (white thobe off the water; maroon-and-white race suit). K **Faisal**, 64, retired dhow captain who runs the club boatyard (grey beard, white thobe, prayer beads). Neither has a surname in the game (Gulf surnames are real families). ♥ **Sacha Marchand**, 29, French scrutineer who **recuses** from your tech, handing it to a colleague, before anything moves (dark bob or dark curls, wire glasses, scrutineer's polo with blank panels, clipboard). W **Joy Lacsamana**, 33, hotel manager who sees who visits Teo's suite (neat bun, navy blazer). X **Anil Menon**, 46, Kerala-born parts dealer (neat moustache, pressed short sleeves, two phones) | Quay paddock (venue), dhow harbour on the Corniche, souq lanes at night, club boatyard, the hotel, the hotel bar | Quay drag vs Hamad · a dhow dinner on the Corniche where Teo makes Boyd's first offer (a bet on yourself) · Hamad's grandfather's story ends in respect if you finish ahead of Nico, who mocked him | **Ally:** Hamad lends a pump at Havasu (wear reset before the final), or **ally:** Anil sources one part anywhere |
| **Pattaya: "Spirit House."** A damage claim on Rory's rented beach ski for scratches that were already there. A dawn blessing for your ski. No royal characters or references; every Thai line checked by a native speaker or English | H **Ton Saelim**, 26, the home hope in the support class whose father never won the cup (team polo, cap). K **Mee Thongdee**, 48, an Isan woman mechanic who ties a garland to your bow and arranges the blessing (grey work shirt, string bracelet). ♥ **Nok Chaiyaporn**, 31, dive-boat captain (sun-dark, short hair, rash guard, sunglasses on a cord). W **Ying Kasem**, 38, beach-club owner who books your first show and lends Teo the suite for Boyd's first throw offer (linen blazer, gold watch). X **Tan**, 23, from the rental line, who knows the scratches are old (faded jersey) | Jomtien beach paddock (venue), the beach club, the rental line, a roadside spirit house, Nok's boat at the pier, a night market | Match race vs Ton · your first show at the beach club while Quinn films Nico taking Teo's envelope · did the garland work? The game never says; Mee's trust does | **Ally:** Tan as your holder at Havasu (launch +0.01) if you vouched for him, or **evidence:** Quinn's envelope footage (if her trust is 60+) |
| **Grand Cayman: "Easter Camp."** A condo wants the tarp camp off "its" beach; a Nor'wester turns the forecast on Easter Sunday night. Satire aims at visiting money, never Caymanians; no surnames of real Cayman racing families | H **Captain Deroy Whitlock**, 55, stingray-boat captain who scouts the reef line (salt-white cap, faded tee). K **Miss Verna Tatum**, 68, matriarch whose family has held its spot "since before the condos" (sun hat, apron, a barbecue drum behind). ♥ **Jody Halloran**, 33, East End safety-boat diver and dive instructor, with no say over anyone's result (short locs or a shaved head, sunglasses, a safety-crew rash guard without logos). W **Clive Abernathy**, 49, a visiting trust-company director, Vos's banker (pale linen suit, pink tie). X **Marlon Tatum**, 26, Verna's grandson, fuel runner (rash guard, cap backwards) | Seven Mile Beach start (venue), the tarp camp, Deroy's boat in North Sound, East End ironshore, the *Lantern* at anchor, a George Town bar | North Sound sprint vs Nico (Deroy hosts) · Easter Sunday: the Nor'wester and Clive's envelope to the *Lantern* mid-party (Marlo on the bridge) · reef line or deep water, the fuel plan | **Evidence:** Clive's envelope (if you opened it), or **ally:** Verna's family in the stands at the home round (mood +20 on race morning) |
| **Daytona Beach: "Red Flag."** Surf over six feet; the lifeguards and the race director argue about moving the course offshore. **The rig run:** Boyd's crate in your trailer up I-95 (if you took his freight or owe him) | H **Cody Pruett**, 30, local stock-class beach racer (sun-bleached mullet, sponsor-free jersey). K **Walt Kimbrough**, 64, motel owner whose seawall fell (faded aloha shirt, cane). ♥ **Jordan Greer**, 33, lifeguard lieutenant who pulls Nico from a rip in Friday practice (zinc on the nose, a red rash guard and board shorts under a red jacket without insignia). W **Deputy Ray Hollins**, 52, an invented county deputy at the I-95 diner who looks at your trailer too long (tan uniform shirt without patches, mirrored glasses). X **Dee Castellano**, 50, race director (headset, clipboard, windbreaker) | Beach paddock (venue), Walt's motel and broken seawall, the pier and boardwalk, the inlet and lighthouse, the I-95 diner, a fish camp | Drag on the hard sand vs Cody · the handoff under the pier lights Friday night (a run, 1–2 bars, local heat) · your vote on the course move, Nico's fear, the crate | **Evidence:** the crate's bill of lading, or **debt:** the crate's value to Boyd if it was lost |
| **Olbia: "Maestrale."** Practice cancelled for wind; a tycoon on his tender offers a sponsorship for a throw to Camille; the *Lantern* in port. Sardinia is never mocked; a comic fine at the airport for beach shells | H **Efisio Mura**, 28, mussel farmer and support-class rider (curly hair, oilskin, rubber boots). K **Bastianu Ledda**, 58, harbour pilot who reads the maestrale (white beard, pilot's jumper). ♥ **Andrea Serra**, 30, freediving coach (cropped dark hair, a white rash-guard tee over wetsuit trousers, a freediving watch; a white linen shirt for aperitivo). W **Aurelio Venturi**, 61, visiting shipping heir, Boyd's European partner (navy cashmere over his shoulders, silver hair). X **Marta Fois**, 27, superyacht stewardess who wants onto your crew (dark ponytail, crew polo with no logo) | Molo Brin quay paddock (venue), the old harbour piers, the main street at aperitivo, Venturi's tender, the *Lantern*, a granite cove facing Tavolara | Match race vs Efisio · Venturi's tender at night, and Marlo's charter log on the *Lantern* · did you take the money, and did Camille know? | **Ally:** Marta joins as road holder from Győr (launch +0.01 for the season), or **evidence:** Marlo's charter log |
| **Győr: "Thunderhead."** Sunday's motos under a building storm: push to race (points) or call for safety (respect). A factory-shift racer can't get Friday off. First night: nobody clinks beer glasses. Surnames come first | H **Szalai Gergő**, 28, factory-shift racer (overalls tied at the waist). K **Tóth Erzsi**, 60, runs the lángos stand (headscarf, apron). ♥ **Molnár Alex**, 32, storm-chasing meteorologist (rain shell, curls tied up or a short beard). W **Kozma Bence**, 40, paddock bar owner who takes bets for Teo (black shirt, tattooed forearms). X **Varga Lili**, 21, a 21-year-old woman, the U23 class's rising star, whose father pushes too hard (team tracksuit; never in any romance, flirting, nightlife, betting or crime beat or live line, and her father appears only in her words) | Zámoly Beach paddock (venue), the lángos stand, the baroque old town, the confluence by the bridge, Kozma's bar, Gergő's factory gate | Match race vs Gergő · **the storm hold in the box: pick a side** (7.1) · the storm call, and Lili's Saturday race | **Ally:** Alex's forecast of the hour the Havasu wind comes (setup +0.01 in the final), or **evidence:** Kozma's betting slips |
| **Lake Toba: "Ulos."** An old weaver drapes her own ulos over your shoulders at the opening, and it tears in a rough moto. A fish-farm owner wants the course moved from his cages. **Restraint week:** romance stops at a kiss by the lake. No ferry-in-danger plot; ulos and marga treated as sacred; marga names checked by a Batak reader | H **Togar Simanjuntak**, 27, support-class rider who crosses from Samosir every day (rain jacket, race bib). K **Ompung Ruth**, 74, the weaver (white bun, kebaya, an ulos over her shoulder). ♥ **Dian Pratiwi**, 28, a Jakarta photojournalist (short hair or neat beard, camera, field vest). W **Pak Hendra**, 55, owner of an invented fish-farm company (batik shirt, gold ring). X **Poltak**, 40, fixer who maps your marga (cap, phone, easy smile) | Balige shore paddock (venue), Ompung Ruth's house with its saddle roof, the palm-wine stall, the cages at dawn, a ferry pier (background only), a hillside church | Match race vs Togar · the palm-wine stall: you can't leave until you sing (the tap game), then Nico by the lake · how you honour the ulos, and what you say to the press about the cages | **Evidence:** Dian's photographs of Teo paying Nico, or **ally:** your adopted marga name shouted from the Havasu shore (mood +20) |
| **Miami home round** | The Miami cast; no new locals | Miami's places plus the Basin paddock | The vote (Tuesday), Quilla (Thursday night), Nico at home, Lux's Saturday show at the Lowlight, Boyd's summons (Friday night) for Sunday, the betrayal by neglect | — |
| **Lake Havasu: "The End of the Dock."** Two titles; morning glass and afternoon wind; the quagga inspection line. **No new romance:** the reunion. This is the one town without a fling, against decision 8's "a fling in every town": every thread arrives here, and a new face would compete with the End of the Dock for the season's last answer (flagged for Dustin, 11.3) | H **Earl Dockery**, 71, snowbird who raced stand-ups in the eighties and wants one vintage lap on a ski you help rebuild (trucker cap, pearl-snap shirt). K **Dutch Halvorsen**, 66, fishing guide who knows the hour the wind comes (wide-brim hat, beard). W **Maribel Ochoa**, 39, decontamination inspector who flags a rival's rig with a wet hull (plain polo, clipboard). X **Tamsin Whitley**, 48, boss of the invented Copper Cove venue (linen shirt, two radios) | Copper Cove paddock (venue), the bridge and channel, the decon line, Earl's RV, Dutch's boat, the end of the dock | Earl's vintage lap (Thursday dawn) · **Friday night: the bag run during the night freestyle show under the bridge** (raced on `havasu` reversed, at night, 4.5), shaped by your side · the final moto | **Every card is played here** (below) |

**How the cards play at Havasu.** In the bag-run briefing and before the final, each card in hand shows as a tile. **Allies** give their edge (inside the ±0.02 cap) or take one patrol off the bag run. **Evidence** goes to your side: with Brito or the task force, each piece is one patrol removed and case −15; with Boyd or Teo, it is leverage that raises your cut by $25,000; kept back, it protects you in the epilogue. **Debts** are collected that night (a part, an edge, or money). Three or more evidence cards with Brito or the task force make the sting a sure thing; with fewer, it is played on the water.

### 7.8 Beat sheet by leg

| Leg | The money and the law | Love and family | Rivals | Music and fame | Results that decide it |
|---|---|---|---|---|---|
| L0 Miami | The three offers; Boyd's run (the flash-forward); Nadège walks you through the graffiti at golden hour | Sunday at Chela's, Marlo's call; meet Reese at the fireboat dock, Ari at the sandbar survey, Yoyi at the studio | Dawn match race vs Nico | Followers 2,400 | — |
| R1 Doha | Teo knows your container number by heart; first bet offer on the dhow | Sacha; first Miami calls | Meet the field; Nico's turn-one stuff | The podium line that goes viral | Doha's result decides whether Pattaya's freight comes from a sponsor, Yanet's savings or Boyd |
| L2 Miami | Yanet: Teo's invoices route through VOS | Noche Buena: who sits beside you; the insurer's letter read at the table | — | First track with Yoyi | — |
| R2 Pattaya | **First throw offer** (moto 2 band), in Ying's suite; take it, refuse (Bay 7 broken into that week), or double-cross | Nok; the first "Look up." becomes possible | Quinn films Nico taking Teo's envelope | First show | Boyd's debt starts charging 10% a leg from here |
| L4 Miami, boat show | Altamar humiliates Halyard on the show floor; the inlet run under a spotlight | Dates; the roof quote | Rafael and Boyd seen together | Lux's cameo at Vos's yacht party | — |
| R3 Cayman | Clive's envelope to the *Lantern* | Jody; Marlo at anchor | North Sound duel vs Nico | — | Endurance on no sleep if you ran the envelope |
| R4 Daytona | **The rig run**; the pier handoff; Ronny's reports (case +10 unless turned) | Jordan; the first fly-out possible | **Camille's back; Nico's fear** (keep, use, expose) | *Wake Line* episode | **Top 5 after Daytona** brings Northwake |
| L7 Miami | Sponsor review; Boyd's men search Hap's boat; restoring the Heron | **Hap's diagnosis**; Reese's dark moment; "the talk" before summer; Marlo leaves for the Med | Marisa's offer | **Lux follows you** (fixed, if you have played a show); Slack Tide calls at music rep 50 | Roof money by now decides how much Quilla takes |
| R5 Olbia | Venturi's offer; Marlo's charter log | Andrea; Marlo's dark moment; "Room 412" possible with Camille | Team orders talk if at Northwake | Yacht-party show | — |
| R6 Győr | **VOS payments bounce. Pick a side** (in the box, in the storm hold) | Alex; **Rory's dark moment** (every player); Yoyi's post | Nico's flat-water wins | Lakeside show | Storm call: points or respect |
| R7 Toba | Agents raid Vos's tower (by phone); Boyd's last ask arrives for the home round | Dian; Ari's dark moment; Camille's med tent; a Rory beat; Quinn's drive can burn on Sunday night | Quinn's villain; Nico breaks or doesn't | Palm-wine song; *Wake Line* episode | **Top 3 by Toba** brings next season's lead-ride offer |
| R8 Miami | The vote; Quilla; **Boyd: "Make sure Camille loses Sunday and the debt is gone"**; the betrayal by neglect lands | Every Miami lead's grand gesture opens; **Rory's grand gesture** in Bay 7; Chela's roof holds or doesn't | Nico in front of his father | **Lux's surprise home show at the Lowlight, Saturday night** (the opening slot) | **The vote passes** if you are top 5 in the standings, at 2 light bars or fewer, with Ari's support or Nadège bond 60+, and you are clear of Vos: you cut ties before Toba, or his money stayed clean (`mia_vos_clean`, set by the engine when you never signed with VOS, or signed and never washed through Vos's fund); otherwise the round runs at St. Pete |
| R9 Havasu | **The bag run** during the night freestyle show; the cards; Quinn's drive can burn on Thursday evening | **The End of the Dock** (Sunday evening, after the post-race hub; the last scene of the season) | Two titles; gestures | Bridge-party show | The last choice is made in the final moto, by how you ride |
| Epi | Next season's first text | Noche Buena | — | — | All four axes (§10) |

---

## 8. Cutscenes and photographs

### 8.1 Every interaction is a cutscene

All of them run through `cut()` as full-screen panels: a photograph above, the words below, the choices on the last panel.

| Interaction | Panels | Pictures |
|---|---|---|
| Greeting | 1, with the menu (chats, listen, joke, flirt ♥, treat, make amends) on it | The person's **kit** at their usual place, light and mood |
| Chat | 2–3 | Kit, then a **mood portrait** for their reaction |
| React (listen, joke, flirt) | 1 | Mood kit |
| Say something in your own words (live line) | 1 per exchange | The conversation's kit |
| Story beat | 3–6 | **Unique panels**: an establishing shot made from the place and the people's anchors, later panels made from it, inserts. Each photographed panel carries a writer's **`shot`** line (what the picture shows, at most about 25 words); the caption and speech never reach the image model and never change the picture's key (8.5) |
| Date | 4–6 | Unique panels per date plan (Miami 6 plans, each town 1–2) |
| Kiss, overnight | Threshold choice → their face close to the lens → a detail insert → **black**, one line → morning. The order is the rule: after a night choice, only the face and the insert may come before black, and morning follows black | Kiss and morning panels **made once per person and casting**, reused with new captions |
| Text, voice note, photo text | Phone panel | The message thread laid over the sender's kit photo, blurred; a photo text is one picture |
| Call, video call | Ring panel, then 1–3 | A ♥ role's **video-call portrait** (at home, at night) inside a drawn phone frame; anyone else calls as the ring panel and then their anchor portrait in the same frame. Your camera is always off ("witness protection") |
| Race seams | Worth card, pontoon, pits, podium (Champagne), press, standings, med tent | Per-venue **race moments**; the result changes the words and the mood edit, never the shot. A loss never uses a trophy shot |
| Run | Briefing (edges bought shown as inserts), the run, the result card | Place, inserts, the card |
| Travel | Departure, arrival cold open, the gap panel | Travel sets, the town's places |
| Morning recap | One swipe card | The place you woke in |

Tap advances; hold fast-forwards; **Skip** is always visible and jumps to the last panel, leaving a one-line summary in the backlog; choices are never skipped. **No timed choices.** A call resumes on the same panel. Captions: **at most 90 characters** (the checker warns at 80 and refuses over 90), about 15 words, which is two lines at 17 pt across the phone; one speaker per panel. Longer thoughts take two panels. Choices that will be remembered say so. Every scene with a ♥ choice has one without.

### 8.2 Shot grammar

1. **Establishing:** the place, nobody in it, by light.
2. **Medium:** the person facing you at their place (the kit). The default.
3. **Close-up:** a portrait in one of four moods (up, flat, down, cold) at the moment of decision.
4. **Insert:** the thing that matters (the bag, the seal, the cut line, the burner face down and buzzing, the contract, the trophy, two coffees), from a shared library.
5. **Point of view:** your handlebars, a door frame, the holder's hands on your stern.
6. **Black:** one line of text.
7. **Morning:** two coffees, both people dressed, in a kitchen, on a balcony or a dock.

Open cold, in the middle of the moment. A slow push-in on each still, dissolves between shots, one moving moment per act at most. **The camera is your eyes**: nobody stands where it is, every look in the room is aimed at you, and the player never appears, not even their hands. Kisses show faces and shoulders. Violence is the moment before and the aftermath (a muzzle flash on a wall, a holed hull, blue lights on rain-dark concrete); a weapon is holstered, on a table or half in frame, never pointed at the lens. No text, logos or insignia in any photograph. The grade: salt haze, noon blown white, sodium-amber docks, nav lights on black water, teal and amber.

### 8.3 Panel layout on a 440 × 956 phone

The text bands are laid out first, at fixed heights; **the photograph takes whatever height is left**, full width, and the 3:4 picture is cropped to fit (cover), keeping the faces in the upper middle.

| Band (top to bottom) | Height (pt) | Rule |
|---|---|---|
| Photograph, full width | what is left (at most 587, the full 3:4) | Faces in the upper middle, clear of the top safe area where the Dynamic Island sits; a slow push-in |
| Name slate | 32 | Speaker's name and a mood chip; face chips of who else is present |
| Caption | 52 | Two lines at 17 pt, 90 characters at most |
| Choices (last panel only) | up to 3 × 52 | One thumb; ♥ marks romantic choices; on other panels this band keeps its height, empty, and a tap anywhere advances |
| Skip and backlog row | 44 | Always visible |
| Safe areas | the top inset and the home indicator (34) | Never covered |

Installed to the home screen on a 440 × 956 phone, the photograph gets about 575 pt of its 587 (a slight crop). In Safari before the game is installed, the browser's bars leave roughly 800 pt, and the photograph shrinks to about 500 pt; at 390 × 780 it shrinks further. The text bands never shrink. Nothing scrolls, nothing scrolls sideways. Both sizes are confirmed on Dustin's phone. Portraits are 1:1 (faces, People tab); places, kits and panels are 3:4.

### 8.4 Picture types and count

| Type | Key (pack code first) | Count |
|---|---|---|
**How kits are made** (the rule that sets most of the count): a kit is made for each schedule row of a person, **in one light** (the light of the row's hours: day, or night from 18:00), **flat plus one mood edit**, in the designed casting (the other casting on demand). **Travellers** (Camille, Nico, Rory, Quinn, Lux, Marisa, Teo, Nour, and a follower) get kits only at the travel sets in their schedules and at each venue's pits (`@pits`), never per town at the town's places; elsewhere they appear as a face chip over the place photograph.

| Type | Key (pack code first) | Count |
|---|---|---|
| Anchor portraits, season-long people (10 single, Teo now among them, + 11 roles × 2 castings = 32, × 4 moods; Nour's and Vale's woman castings are made from Dustin's renders) | `mia-reese-flat`, `tr-camille-w-up` | 128 |
| Town locals (39 + 7 hearts' second castings = 46, × flat, up, down; cold only where an entry uses it) | `doh-hamad-flat` | ~150 |
| Supporting faces and cameos (4 + 3, × 1) | `mia-lionel-flat` | 7 |
| Video-call portraits (♥ roles only: 22 casts × 2 moods) | `mia-marlo-m-vc` | 44 |
| Rivals' race gear (2 rivals × 2 castings) and skis | `tr-nico-w-gear`, `tr-nico-ski` | 6 |
| Places: Miami 11 × day and night, 3 trip sets, the St. Pete venue, 8 event and weather variants | `mia-basin-night` | 34 |
| Places: 8 towns × 6 × day and night + 2 variants each | `olb-quay-day` | 112 |
| Travel sets (13, day and night where they have a night, plus storm variants for the hauler and the box): gate, plane window, crew motel, team hotel, nice place, hotel hallway, hauler, box, truck cab, riders' meeting tent, tech bay, start pontoon, med tent | `tr-hauler-night` | 26 |
| Insert library (objects, no people) | `tr-i-burner` | 50 |
| Kits (the rule above): Miami ~145, travellers ~174, town locals ~315 | `mia-g-<hash10>` | ~634 |
| Race moments (10 venues incl. St. Pete × pontoon POV, pits, podium from your step, podium from the crowd with no faces, press room) | `hav-podium` | 50 |
| Story panels, designed casting, counted from the bible's beat tables: Miami arcs and the home round ~612 (Vale ~112 of them), Miami runs and set pieces ~40, opening ~20, touring ~385 (Nour ~85 of them), towns ~120 each (~960), endings and epilogue ~80 | `mia-x-<hash10>` | ~2,100 |
| Kiss, morning and podium-rail panels (18 romanceable roles × 2 castings × 3) | `tr-k-camille-m` | 108 |
| **Pre-made total** | | **about 3,450** |
| **With 15% for paid failures and prompt fixes** | | **about 3,960 (about $270 at $0.068)** |
| The other casting's panels and kits, made on demand the first time a player reaches them (about 40% of panels have a romanceable person in them), with 15% | | up to about 1,350 more (about $92) |
| **Ceiling if every other casting is reached** | | **about 5,300 (about $360)** |

**Nour and Vale** (bible 3.8 and 4.16, added from Dustin's 3D models on 1 Dec 2026) are in the rows above: about 127 and about 150 pre-made pictures (anchors, video-call portraits, kits, kiss, morning and podium-rail panels, story panels), and about 125 and about 120 more for their man castings on demand.

**These are hand counts and they are provisional.** Version 1's 2,008 assumed about 50 panels a town and kits per town for travellers; the bible's required beats need about 120 panels a town and about 500 for Miami's arcs. Before C0 freezes the tags, D1 runs `packs.mjs --stats` on fixture packs written to the bible's beat tables; **that count sets the budgets and is the figure Dustin is given** (11.3), with Netlify's unmeasured overhead on top.

**What keeps it bounded:** everyday talk reuses kits and mood portraits, never a picture per line; results change words and mood edits, not shots; travellers have kits only at the travel sets and the pits; kiss, morning and podium panels are made once per person and casting; inserts come from one library; black, phone, radio and feed panels are drawn by the UI; the player and real riders are never photographed; the other casting's pictures are made only when someone reaches them; a wording fix never remakes a picture (8.5); the pack checker fails the build when a pack exceeds its budget. **Starting budgets** (the count plus about 15%, replaced by the `--stats` count): shared (`tr`) about 1,050 (with Nour), Miami about 1,125 (with Vale), each race town 230, Havasu 260.

**Before the root switches (11):** everything up to and including Doha (the shared anchors, gear, sets, inserts and travellers' kits; Miami's places, faces and kits; every panel through Doha; Doha's pack), about **1,050 pictures (about $72)**, which is about 9 hours of filling at 2 a minute once Dustin has approved the anchors. The whole pre-made set is about 30 hours. The rest are made by the filler ahead of players in calendar order; a player needs about two weeks of real play to reach round 3. A missing picture shows the drawn stand-in for its place kind, then dissolves in. **No daily cap** (`HS_ART_DAILY` defaults to 0, decision 11); the filler keeps its own share so on-screen requests always have room. Netlify's credit overhead on top of the model price has not been measured. The pipeline's code calls `gemini-3.1-flash-image` (CLAUDE.md still says OpenAI): the prompt rules below hold for either.

### 8.5 Prompts

- **Store and tags:** a new Blobs store `tour-art`, a new `VER`, `Spec.ar` gains `"3:4"`; no legacy suffix. The `look` text, each pack's `world` line and the 3:4 shape are frozen before the first paid panel, because every tag hashes them.
- **Anchors first:** each person's `-flat` portrait (and both castings) is made, approved by Dustin and **pinned** before any picture that uses it as a reference; `make()` refuses unpinned references. Pictures can only be made on the live site, so this happens after the first of the two merges (11) and before the root switches. A three-panel spike (two people plus race gear, 3:4) settles the reference limit before the catalog code is written.
- **What a panel's key hashes.** A story panel's key is a hash of the scene id, the panel's index, its place and light, who is in it (with castings) and the writer's **`shot`** line, and never of the caption or speech. The model is sent the `shot`, not the narration. So a typo fix, a speaker correction or a tuning pass after launch remakes nothing and pays for nothing; only a changed `shot`, place, light or cast makes a new picture, on purpose.
- **Castings in pictures.** A panel for the other casting is made from that casting's own establishing shot (its own chain), never from the designed casting's picture. If a casting's picture does not exist yet, the panel falls back to the place photograph with face chips (5.4).
- **Template:** "3:4 photograph, [tour look]. [Name], an invented [age]-year-old [description], [look], wearing [wardrobe]." Each reference is named ("The first person, Reese, is the one in picture 2"). Then **the guard clause, sent to the model on every portrait and panel:** "Everyone in the picture is an invented adult (romance characters 25 or older), fully clothed, and nothing in it is sexual or suggestive. Not a real person and not a lookalike of anyone. No brand names, logos, licence plates, police insignia or readable text. Nobody stands where the camera is."
- **Places:** the town is real, so landscape, light and architecture are right; every business, sign, vehicle, uniform and foreground person is invented; hulls plain and unbranded.
- **Never in a prompt (`PROMPTBAN`):** sexy, sultry, seductive, lingerie, nude, wet, curves, bikini close-up, blood, gore, corpse, wound, dead body, a real person's or business's name, "in the style of".

---

## 9. Screens

### 9.1 Top bar (always)

Slot and day ("Thu · Evening · Olbia"), **days to the start line**, clean cash, the **bag** (dirty money, only while held), **blue light bars** (only when heat is 20+), the **description card** (only while active; tap for who saw you), the **energy ring**, the **mood word**, and the **phone**. **Every meter appears the first time it matters** (energy at the first slot that spends it, mood after the first race, the bag and the bars when they first fill), with one line saying what it is, so the first session shows only the clock, cash and the phone.

### 9.2 Tabs

| Tab | Shows |
|---|---|
| **Here** | The place's 3:4 photograph (stays on screen and dissolves to the next), face chips of who is here (tap to talk), the newest log line, the **Next line**, the place's actions (with the slot each costs), and **"Skip to …"** the next fixed beat (4.1) |
| **Map** | The town drawn from its `map` spec (400 wide): six places, faces where people are by the hour, a marker where a beat waits, patrol markers at 2+ bars in Miami and the US towns. Tapping a place spends travel time and switches to Here |
| **Tour** | The calendar as a vertical route of legs with your results; the 12-rider standings with points to the leader and "mathematically out"; Camille's and Nico's cards (grudge, respect, head-to-head, form); the next round's course, conditions and **worth card**; title maths |
| **People** | Faces grouped: in this town, on tour, Miami, earlier stops. Each card: bond and trust numbers, spark tells, state, where they are now, their clock ("Leaves Sunday", "12 days since you called") |
| **You** | The roof clock and Boyd's debt; money (clean, dirty, washing); skills; sponsors and mood; Marisa's card; the **Secrets card** (each open secret with the faces of who could tell); keepsakes shelf; the case only once a scene has revealed it; the Photos/Drawn switch, sound, who catches your eye, **Free play**, New season |

### 9.3 The phone

**Messages** (threads per person; texts never expire unless tied to a time; lines you sent can be `risky`, and a phone check reads them); **Calls** (missed calls and voicemail you can play later); **Feed** (your clips, followers, what others posted about you, post or bury); **Radio** (*The Morning Tide*'s satire of your week); **Bank** (clean balance, claims to file, sponsors' payments); **Burner** (appears once you take anything from Boyd: offers, bands, the bag; a partner who checks your phone can find it); **Lionel** (at 2+ bars). Calls ring only at moments the game chooses, never during a race, a run or another scene, and never as push notifications.

### 9.4 Race screens

Pro mode adds to the existing HUD: twelve in the timing strip; marked rivals tagged in their colours with gaps; "Passed Nico"; the throw band's small mark when one is open. Results show the holeshot, the fastest lap and your duel; the weekend card shows the purse and the claims; the standings card shows the swing. Free play's screens are unchanged: the new courses stay out of its picker (§3), and the only visible change is the Cayman course's name, "Island Run" (1.2).

---

## 10. Endings and the epilogue

The season always reaches the Havasu start line (bail included) and ends on **four independent axes**:

| Axis | Outcomes and what decides them |
|---|---|
| **Titles** | Plate One (series points) and the Desert Crown (Havasu's four motos): both, one, or neither, with your final place |
| **Love** | **The End of the Dock**, on Sunday evening after the last moto and the post-race hub (4.5), the season's last scene: everyone still in your story is at Havasu (the Far people who promised, the follower, the Miami partner, the rival). Whoever with a claim has the highest bond + trust + spark after promises kept is waiting at the end of the dock. Walk to them, or turn back to someone else: the last chance to change your answer. Every scene that can change who waits (a grand gesture, a credit, a last interview, a call) plays before it, never after. **Alone** is a real ending, written warm: a sunrise ride, Rory with two coffees, a postcard from a town |
| **Money** | Clean balance, debts, and the renewals signed after Havasu: rich ($150,000+ or a label or lead-ride deal), getting by, or ruined (you sell the ski; Bay 7 goes) |
| **Freedom** | Set by your side (7.1), the cards and the case: **Free and clean**; **Witness** (through Brito, you keep your name and Hap's old friend takes the fall; through the task force, Boyd falls and you sit out a year); **Owned**; **Freight** (Teo and you hold the routes; the last panel is a rookie at your door who can't afford to ship); **Gone** (you vanish alone with the bag, leaving a postcard and a ticket for whoever loves you; never framed as a couple on the run); **Pinched** (the bag run fails with the case at 60+: visiting day) |

**Named frames** (the ending card's title): **Plate One** (champion, clean and broke; Boyd's people want what's owed); **Bought and Paid** (champion with the book behind you; next season's first text is from Boyd); **Witness**; **Pinched** (*Wake Line*'s last episode is an interview room); **Desert Crown** (the Worlds without the tour: "which one counts?"); **The Long Way** (no title, but alive, free and maybe loved, written warm).

**The epilogue: Noche Buena, 24 December**, two months after Havasu, at Chela's under a new roof, or at a cousin's if Quilla won. The freedom axis changes the frame: visiting day on Christmas Eve if Pinched; an empty chair if Witness through the task force; a far beach if Gone; Boyd's stilt house if Owned. Each person still in your story gets **one panel and one choice**: the partner, exes with new people, a fling who flew in or sent a postcard, the rivals, Quinn with a print of the photo never sold. Then **cards** for everyone you met (their best kit and two lines, varied by final state and trust; the one who got away is shown too), *Wake Line*'s finale, the plate you'll wear next season on Bay 7's wall, and, if Hap's arc came that far, his ashes going out three nautical miles at dawn. **The last panel is two coffees, or one, and the bay.** Then next season's first text.

**Everyone you met must still be there at the end.** Every person's End of the Dock panel (`dock`) and epilogue card (`epi`) are compiled out of the town packs into one always-loaded endings file, with the pictures they need kept. At Havasu and at the epilogue, every pack you visited is loaded again, so a heart from Pattaya can stand on the Havasu shore and a card from Győr can play at Noche Buena. A `dock` panel may name a place in its own town (`<c>:<place>`) for the memory it carries.

---

## 11. The first release

Decision 12: it merges live as soon as its tests pass. The first release is **the whole season, start to finish**, replacing the current game at the site root; The Velvet Mile and Side Hustle City leave the build (they stay in git history). Free play stays one tap away in You.

**Launch in two merges** (a strict reading of decision 12; Dustin confirms, 11.3). Pictures can only be made on the live site, and nothing that uses a portrait can be made until Dustin has approved that portrait, so a single "merge = launch" would greet the first players with drawn stand-ins almost everywhere.
1. **Merge one** (when every test passes): the whole game, the art functions and the catalog go live behind a hidden address (`/?tour=1`); the site root still opens today's game. The anchors fill, Dustin approves them on his phone, and the filler makes everything up to and including Doha (8.4, about 9 hours).
2. **Merge two** (when Miami and Doha are filled and Dustin has approved the portraits): the root switches to Plate One and today's game leaves the build. This is the launch.

**Proof first.** Miami and Doha are written in full and played end to end (by the bots and by a person on a phone) before the other seven towns' content packages (C7–C13) start in parallel, so the loop, the pacing and the picture count are proven on two packs before they are copied to eight.

### 11.1 In

- Everything in sections 2 to 10, except the list in 11.2.
- **The racing audit (decision 13):** all 18 packages of the audit's plan (`scratchpad/race/pkgs/PLAN.md`, copied into the tech spec's build plan as RA-1 to RA-18, with its "not doing" list and its questions for Dustin). They are not a slot at the end: they come first where they touch the code the pro season builds on. **core.js order:** audit P1 (the regression net; the repo's `c5ec402` looks like it, to be confirmed), P4 (buoys and AI), P11 (contact), P9 (missed buoy), P5 (rival fairness), then **R1** (the field of twelve), then audit P2 (the start), P13 (grid draw and countback) and P17 (start points) **before R2's twelve-rider grid and `sim --qref`**, then R5 (the law), then P16 (only if Dustin wants it) and P18. shell.js and r3.js packages run in the plan's own order, serialized with R2 and R6; P12 (Auto) after P4 and P5. The audit's checks that call `test:city` (retired with the city) move to `tests/bridge.mjs` and the free-play smoke test. Until P4 lands, the course gate is "off-course steps no worse than baseline" (§3; `daytona` keeps that gate after it). R6 also takes the audit's note that every rigged rider has `frustumCulled=false`, which twelve riders make worse.
- **Racing:** the 12-rider pro field; `PRO_PTS`; the split weekend through the existing `mid` round trip; qualifying as a field of one (fallback: grid by standings); per-rider `aggr` behind its `sim --pro` gate; story `form` and `edge` within ±0.02 summed across axes; `HS.forfeit()` for a moto given up without riding; marked rivals; `tele.js` moto and weekend reports; Havasu's Thursday `nopts` weekend (fallback: both titles from motos 3 and 4); the new courses `harbour`, `olbia`, `quarry`, `jomtien`, `toba`, `basin`, `stpete`; patrols that can be shaken; the patrol-boat spotlight; the throw band on the HUD.
- **Story kernel:** `src/tour/` as the engine survey lays out (lifted kernel, folk vocabulary extended with the romance brief's keys plus castings, `road.js`, `race.js`, `rivals.js`, `map.js`); save key `tour1`; racing saves under `pro.`; cloud backup at `/api/tour-life`.
- **Packs:** `tour.json`, `tr`, `mia`, `doh`, `pat`, `cay`, `dab`, `olb`, `gyr`, `tob`, `hav`, each meeting the checker's minimums: every person has greetings for each stage and mood, four chats and react pools; every Miami ♥ lead has 10 beats plus the dark moment, the grand gesture, three dates, calls and an epilogue card; every town has an arrival beat, three story beats, the duel, the twist, the set piece, a resolution for all five bands and both rivals ahead or behind (each `var` group ending in a catch-all), the heart's five endings and its card.
- **Live lines** ("Say something in your own words") with a cast per pack, the existing caps and `HS_TALK=off`, and the 988 crisis-line exception.
- **Pictures:** pre-made for the shared pack, Miami and Doha between the two merges; the rest filled ahead of players in calendar order.
- **Checks that must pass** (for each merge): `sim` byte-identical to the latest audit baseline; `sim --pro`; `chase.mjs` unchanged; the free-play smoke test; `test:bridge`; `test:tour`; `test:season` (whole seasons by bots with no crash, dead end, empty day or partner lost to a road week; the money curve inside the targets in 5.1; the hard-crash rate reported); `test:story` (every round × band × rival ahead or behind plays a scene); `test:packs`; `pack-check` (ids, scope, ordering, minimums, `GTANAME`, `PROMPTBAN`, `REALPEOPLE`, `REALAGENCY`, the per-pack allow and deny lists, pronoun tokens for two-casting people, age 25+ for every ♥, night → black → morning, a non-♥ choice in every ♥ scene, every flag read somewhere, schedule rows that can never be chosen (warning), captions over 90 characters, no player name in a crime line, the book only in Teo's beats in crime-free towns, **any non-English word outside its pack's `lang.safe` list refused**, picture budgets); `test:talk`; `test:art`; `test:photo`.
- **Human checks, outside the tests:** `lang.safe` holds only words a native speaker has checked (Thai, Batak, Indonesian, Arabic, Hungarian, Sardinian, Kreyòl), so the checker's refusal is the gate. Every invented name stays marked pending until the trademark and real-name search clears it (bible 7.3, which also lists Danny Ocampo and "World Finals"). A sensitivity read of Teo (Panama-born, Boyd's forwarder) and Aurelio Venturi (Boyd's Italian partner), so neither villain reads as defined by nation. Whether merge two waits for the search and the native-speaker checks is Dustin's call (11.3).

### 11.2 Not in the first release

- The harbour **rebound** wave term (a `waveH` and `WAVE_GLSL` change).
- Helicopters and closed-inlet blockades as playable hunters (4 and 5 bars are consequences only).
- A playable rig-run grid drive (Daytona's rig run is a cutscene sequence plus the pier run); getaway.js.
- Agreements (`open` relationships); a partner's death.
- Pre-made other-casting story panels and kits (made on demand).
- The new courses in free play's picker (unless Dustin asks).
- Real event names, licensed brands, swap rounds (Burgas and the rest), next season beyond the epilogue, voice acting, push notifications.

### 11.3 For Dustin before the build (short)

1. Read both rivals' first scenes before the rest are written.
2. Approve the anchor portraits (both castings of each ♥ role) before they're pinned.
3. Confirm the points table (25-20-16-13-11-9-7-5-4-3-2-1), the purse sizes and invented event names.
4. The picture budget: about 3,960 pictures (about $270) pre-made, up to about 5,300 (about $360) if every other casting is reached (with Nour and Vale, 8.4), plus Netlify's unmeasured overhead. Version 1 said $157; that was too low. The real count comes from the compiler before the tags freeze, and he gets that figure then.
5. Launch in two merges (11): OK? And does merge two wait for the name and trademark search and the native-speaker checks?
6. The ski cap: ±0.02 summed across top, turn and launch (the default), or per axis (up to three times as strong)?
7. The default name in crime: press and radio lines about throws, runs and busts use only the plate number and the hull description, never "Dustin Charrier". OK?
8. Three departures from his decisions: **Cayman has one endurance moto** (decision 2 says two; a short Seven Mile sprint moto can be added on Saturday); **Havasu has no fling** (decision 8; the finale is the reunion); the new courses are **hidden from free play** unless he wants them.
9. The racing audit's own questions: the start gesture and window, the HUD speed reading, the missed-buoy penalty, which ski each real racer rides.

---

## 12. What version 2 settles that bible.md and tech.md must match

| Topic (GDD section) | Settled here | The other side |
|---|---|---|
| Pictures (8.4, 8.5) | Kits: one light per row, flat plus one mood edit, designed casting first; travellers only at travel sets and `@pits`. Provisional count about 3,960 (about $270, with Nour and Vale); budgets from `packs.mjs --stats` before C0 | tech 2.2 `budget`, 5.2–5.3 kit emission, 5.7 estimate; bible 0.2 and 1.10 kit wording |
| Panel keys (8.5) | A writer's `shot` per photographed panel; keys hash id, index, place, light, cast and `shot`, never `cap`/`say`; the model gets `shot` | tech 2.6 beat panels, 5.3 stamping, 6.1 (require `shot`); bible 0.2 (writers write it) |
| Castings (5.4, 8.5) | Per-casting `alt` and `of`; an other-casting chain starts from its own establishing shot; fallback is the place photo with chips | tech 4.11 fallback order, 5.2 `y` "made from", S10 |
| Launch (11) | Two merges: hidden `/?tour=1` first, root switch once Miami and Doha are filled and pinned | tech §7: P4 between merge one and merge two; L1 split |
| Racing audit (11.1) | All 18 packages, in the core.js order given; tests ported; off-course gate as §3 | tech RA-0 and wave 4 replaced by RA-1..18 in that order; tech 6.2 sim gate; R6 `frustumCulled` |
| Schedules (4.1) | Anchor-hour rule plus specificity; checker warns on dead rows | tech S7 and 2.4 `sched`; bible rows reordered and widened (Rory `@eat` and the window, Yanet Fridays, Ronny evenings, Nadège at the boat show, Vos at his party, Boyd at R8–R9, Rafael's R8 grandstand, Camille's 6–8 dawn row) |
| Fixed-slot collisions (4.1, 7.5) | One scene per slot; hubs for parties; Sunday evening is the resolution's | bible: R1 wd6e press (Camille + Nico one scrum); R3 wd7e (Camille inside `cay_res`); R4 wd5 (Camille's back to wd5 Evening); R5 wd1e (one corso scene); R6 wd7e (Nico's call inside `gyr_res`); R7 wd6a (med tent is the pits scene; the ulos tear moves); R9 `quinn_burn` to wd4 Evening; L4 wd3n and R5 wd5n as hubs |
| Crime-free towns (1.5, 7.7) | Book only in Teo's beats, in the town pack; no runs, heat or run money | tech 2.3 `crime:false` and 6.1; bible 1.4; the flag `doh_bet` renamed to an id-rule name |
| Between motos (4.5) | Pits, press, Saturday night and race morning may read moto 1 | tech 6.1 calendar rule; new `rm1` and `rdnf1` conditions |
| Ski cap (5.0, 6.2) | ±0.02 summed across top, turn, launch; fear inside rivals' cap; `nico_lesson` cancels fear only | tech 0.2, 3.1 `o.form`, 3.5 `clampEdge`, `tests/bridge.mjs`; bible 3.2 #11 (drop "form +0.02") |
| Water (§3, 4.5, 6.2) | Doha chop .6; Havasu moto 3 Saturday morning (`am`); Daytona fear when racing the break | tech 3.8 `harbour`, `PRO_TOUR`/week `havasu` (6m moto 3); bible 5.1 course line, 5.8 week, 3.2 fear list |
| Week templates (4.5) | Standard, Cayman, Havasu, home round seams as tabled; Cayman has no qualifying and a one-lap ride; Havasu grids by standings, then qualifying for moto 3 | tech 2.2 `weeks`; bible 5.3 week (wd5 practice only) |
| Sim targets (6.1) | Rivals top 4 on average; neither more than one place better than the best real rider; countback ties; Auto by audit P12, not fed by throws | tech 6.2 `sim --pro`, 3.3 Auto pace |
| Money (5.1, 6.5) | Bet priced from pace, payout cap $40,000; no Bay 7 lease lever | tech `rules`; bible 4.14 Boyd |
| Parts (5.8) | The parts table: +0.005 on one axis or wear −25% | tech S2 (parts move edge by the table) |
| VOS (5.7) | Clause 14 penalties; the chrome wrap colours | tech `rules`, sponsor.js; bible 4.13 |
| Rory (5.7, 7.4) | Marisa's offer to Rory fires for everyone at R6 wd3; gesture at R8 in Bay 7; one new R7 and one new R8 beat | bible 3.3 #8, #9, new beats; 3.6 Marisa's R6 line |
| Quinn (7.3, 7.4) | Waits until R9; tones move spark while locked; burn at R7 wd7 Night or R9 wd4 Evening | bible 3.4; tech 4.6 `lock` hides ♥ only |
| Lux and the label (5.5, 5.6) | Lux follows at L7 if you have played a show (or 150k); Slack Tide at music rep 50 after that | bible 3.5 `lux_follow`; tech 4.8 |
| Havasu ending (4.5, §10) | Post-race hub before the dock; nothing after it | bible: `yoyi_credit`, `quinn_finale`, `hap_call` to the wd7 post-race hub; 6.2 "Flew in Friday" becomes Thursday evening |
| Packs that stay (5.4, §10) | Followers and `hv_` people stay loaded; `follow` blocks; `dock` and `epi` in an always-loaded endings file; visited packs reload at R9 and EPI | tech 4.4 `packOut`, 6.1 scope rule (`<c>:<place>` in `dock`) |
| The box (4.4) | Travel set `box`, role `@shop` | tech 2.2 `sets`, `roles`; bible 3.0, Rory's schedule, `camille_pump`, the Győr storm hold |
| Miami (7.2) | Eleven places with the Lowlight; the marina is "an invented Coconut Grove marina"; Chela's dime book | bible 4.2 (place 11, no "Dinner Key marina" by name), 4.3; tech `mia/city.json`; bible: add Wednesday to Chela's window days so Brito's colada meets her |
| Names (1.2, 7.7) | Hamad and Faisal without a surname; The Heron arc; R1 is 23–29 Nov | bible C1, 5.1 dates and names, 4.6 (runabout hull, drop "faster than…"), 7.3 adds Danny Ocampo and "World Finals"; tech `tour.json` R1 date and gap texts |
| People (7.2, 7.7) | Nadège 50; Lionel 64 with no two-phones gag; Lili 21 (U23); Jody a safety-boat diver; Boyd's Old Florida look; Nico's shirt over a tee; Jordan's rash guard; Teo four moods in `tr` | bible 4.8, 4.17 (and drop Lionel's public-defender past), 5.6 (drop "the juniors are children"), 5.3 Jody, 4.14, 3.2, 5.4, 5.7 (drop "betel" from Ruth), 1.4 leverage wording; tech talk prompt blocks flirting, nightlife, betting and crime topics for Lili |
| Crime and the name (1.5, 5.5) | No player name in crime lines | tech 6.1 checker; bible 1.2 |
| Captions (8.1, 8.3) | 90 characters, about 15 words; photo takes the height left | tech 4.11 layout, 6.1 (170 → 90); bible 1.7 |
| Missing specs (4.5, 5.3, 5.7, 8.1) | `HS.forfeit()`; `mia/runs.json`; the bag run on `havasu` reversed at night; `case_tip` set by people; `<pack>_<id>_met` set by the engine; matte-black prologue livery; the night → black rule; non-♥ calls use the ring and anchor | tech 3.5, 4.7, 4.13, 6.1, CODEFLAGS (`mia_vos_clean`, `case_tip`, the `met` flags) |

---

*Basis (version 2): version 1's basis, plus the design review of 1 December 2026 applied in full, with bible.md and tech.md read for the points they share with this document (bible 0–4, the town cards for Doha, Cayman, Daytona, Olbia, Győr, Toba and Havasu, 6 and 7; tech 0, 2.2–2.4, 3, 4, 5 and 6) and the racing audit's plan and packages P1, P2, P4, P5, P9, P11, P12, P13 and P17 read for their order and gates. Weekdays for the moved Doha week were checked with `date`. Nothing in the repo was built, run or edited. Nothing came from memory. Not checked: whether any of it is fun in the hand; the picture counts, which are hand counts until the compiler exists; the image model's reference and 3:4 limits; Netlify's credit pricing; whether the real 2026 Doha round was on 19–21 Nov (taken from the review); Safari's exact visible height on Dustin's phone; and every invented name, including "the Lowlight", against real people and businesses.*
