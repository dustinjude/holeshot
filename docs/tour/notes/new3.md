# Three new Miami people (Dustin's models of 2 Dec 2026)

Additive to the season: new lines files `mia/lines/{sunny,jali,dalia}.json`, three new entries in `mia/people.json`, and the
six face references in `src/tour/refs/`. Nobody already written mentions them, they are in nobody else's scenes, no
existing flag is set or cleared, no new places, sets, inserts or vocabulary. Format below follows bible 4.16.

**Name change.** The brief's default name Dalia Serrano collides with Sgt. Dalia Brito (her first name is printed in
`mia/lines/brito.json`). The id stays `dalia`; the person is **Renata Serrano**. Flags keep `mia_dalia_`.

## Sunny Vandeleur (`sunny`) ♥: The List

| | |
|---|---|
| **Pack, age** | `mia`, **28** |
| **Castings** | Two. Woman (designed, from Dustin's model; refs `sunny-face.jpg`, `sunny-34.jpg`) and man. Tokens always. |
| **Romance** | For the cameras first (the club owner's boat-show photo), then real; Sunny is the one who notices it stopped being an act (`sunny_dawn`). `style` avoidant · `dz` thrill · tones love bold, honest; hate cool · `sp0` 5 · start bond 0, trust 20 · `wait` R7, spark 30, taken: a regular from table one. Seeing (`rom:2`) is set only by the ♥ choice in `sunny_dawn`; the night is the rooftop date, which needs it. |
| **Role** | VIP host who runs the rope and the table list at an unnamed South Beach club; the Lowlight lets Sunny run its line once a week. The club is talked about, never visited: Sunny is shown at the Lowlight's rope (`floodgate`), The Thirty-Ninth's roof (`tower`), the coffee window at the end of the night, and the sandbar. The joke is always on the people who buy the tables. |
| **Secret** | The contract makes the guest list the owner's property: on paper Sunny is a list the owner rents back. Six years saved for Sunny's own night in September. |
| **Ambition** | A night under Sunny's own name at the Lowlight, with a list nobody else owns. |
| **Voice** | A door voice: "Name?" (greeting, joke and, late, a real question); three-second verdicts; calls you plus one, then headliner. Never asks anyone for anything. Hurt: the professional smile, the rope back up. |

**Beats**

| # | id | Leg, slot, place | What happens | Flags |
|---|---|---|---|---|
| 1 | `sunny_rope` | L0 wd3 Night, floodgate | The rope. "Come back with ten thousand people behind you." | |
| 2 | `sunny_table` | L2 wd2 Night, tower | Booked as "the racer" at a fourteen-bottle holiday table. Play it for $600, or sit with the door staff | `mia_sunny_played`, `_straight` |
| 3 | `sunny_photo` | L4 wd1 Night, tower | The owner's boat-show-week photo of Sunny and the racer (not Valentine's: Vale has that week's staged shoot). The list belongs to the owner | `mia_sunny_photo` |
| 4 | `sunny_owner` (dark) | L7 wd3 Night, floodgate | After close: Sunny's September night is found out; the owner will sue and offers you $5,000 to play the club that night. Take it, back Sunny (followers −1,500), or stay out | `mia_sunny_sold`, `_backed`, `_out` |
| 5 | `sunny_dawn` | L7 wd4 Morning, window | 7 a.m., no makeup: "You stopped looking for the photographer." ♥ sets Seeing | `mia_sunny_real` |
| 6 | `sunny_room_b` / `_s` / `sunny_room` (gesture) | R8 wd3 Night, floodgate | Sunny's own night. Backed: the line to the river, table one sent to the back, the kiss on the wrong side of the rope. Sold: "Under plus one." Otherwise: opened anyway | `mia_sunny_room` |

Dates: `sandbar`, `colada` (kiss), `rooftop` (night, insert `keys`; `mia_sunny_night`). Calls on R1–R3, R4–R6, R7/R9.
Texts: the list, the photo, the lawyer (backed), the sparklers (sold).

**Schedule**: floodgate 22–29 L7/R8 wd3; window 7–10 every home day; dock 12–17 Sundays L0–L7; floodgate 22–29 Tue, Fri, Sat; tower 21–26 Mon, Wed, Thu. **Wear**: usual (black trouser suit, pink silk shirt, earpiece, closed folio), night (pale-pink suit), day (linen shirt over a pink tee, white linen trousers), off and morning (grey sweatshirt). **Ties**: Vale 1, Lux 1, Vos 1.

**Epilogue cards**: backed and opened; sold; Seeing and a night; out of it; the default.

## Jali Ramdeen (`jali`) ♥: The Drop

| | |
|---|---|
| **Pack, age** | `mia`, **27** |
| **Castings** | Two. Woman (designed, refs `jali-face.jpg`, `jali-34.jpg`) and man. Tokens always. |
| **Romance** | A night owl's, slow: dates at the wrong hours, breakfast at dawn. `style` anxious · `dz` proud · tones love honest, funny; hate bold · `sp0` 5 · start bond 5, trust 30 · `wait` R7, spark 30, taken: a session drummer. Seeing is set by the ♥ choice in `jali_dawn` (L4 Valentine's morning); the night is the Stiltsville date, insert `headphones`, morning panel at three in the afternoon. |
| **Role** | DJ and producer with a rooftop pool-party residency at The Thirty-Ninth (the pool is the tower's night picture); North Miami, a Trinidadian family who ran a wedding sound system (no dialect). Records the paddock with a handheld recorder and builds a track, *Second Buoy*, out of your ski. |
| **Secret** | Has never owned a track: the first was sold at twenty-two for $400, name off, and still plays in a shoe shop. |
| **Ambition** | One record with Jali's own name on it, owned outright. |
| **Voice** | Warm, slow, funny; says "Listen." before anything that matters; good morning at sunset; calls you engine. |

**Beats**

| # | id | Leg, slot, place | What happens | Flags |
|---|---|---|---|---|
| 1 | `jali_rec` | L0 wd5 Afternoon, basin | Recording practice from the grandstand: "Do the second buoy again." POV pass | |
| 2 | `jali_night` | L2 wd3 Night, bay7 | 11 p.m. at Bay 7 with doubles; records the idle; the first sketch | `mia_jali_named` |
| 3 | `jali_drop` | L4 wd2 Night, tower | The drop on the roof; a cream suit at the bar | |
| 4 | `jali_offer` | L4 wd4 Afternoon, tower lobby | $60,000 buyout, name off, for a luxury tower ad; your release for $4,000. Sign it, refuse unless Jali's name stays, or "your call first" | `mia_jali_release`, `_backed` |
| 5 | `jali_dawn` | L4 wd5 Morning, window | Valentine's at 7 a.m.: "I'm slow. Is slow okay?" ♥ sets Seeing | `mia_jali_slow` |
| 6 | `jali_choose` (dark) | L7 wd2 Night, bay7 | Midnight deadline. Take the money, keep the name with your $3,000 stake, or keep the name | `mia_jali_sold`, `_kept` |
| 7 | `jali_lights_k` / `jali_lights` (gesture) | R8 wd1 Night, tower | Kept: "I'm Jali Ramdeen. I made it. With Number 40." The kiss on the drop. Otherwise: your engine in the tower's ad, someone else's name | |

Dates: `rockpit`, `fishhouse` (kiss; L2 and L4 only, so its night shots are after dark), `stilts` (night; `mia_jali_night`). Calls on R1–R3, R4–R6, R7/R9. Texts: the third lap, 4:12 a.m., "difficult" (backed), the lift (release).

**Schedule**: bay7 21–25 L2 wd3 and L7 wd2; basin 12–17 L0 wd5; tower 12–17 L4 wd4; tower 17–26 R8 wd1; window 6–10 Sun, Thu; tower 17–26 Sun, Thu–Sat; basin 12–17 Mon–Wed. **Ties**: Yoyi 1, Lux 1, Ronny 1.

## Renata Serrano (`dalia`) ♥: The Table

| | |
|---|---|
| **Pack, age** | `mia`, **33** |
| **Castings** | Two. Woman (designed, refs `dalia-face.jpg`, `dalia-34.jpg`) and man. Tokens always. |
| **Romance** | Grounded, adult, slow to start and steady. `style` secure · `dz` fear · tones love honest, cool; hate wild · `sp0` 0 · start bond 5, trust 40 · `wait` R7, spark 30, taken: a swim coach. Seeing is set by the ♥ choice in `dalia_why` (needs trust 45 to open); the night is the fish-house date, insert `tidewatch`. |
| **Role** | Sports physiotherapist who runs the recovery room at a resort on Key Biscayne (talked about, never visited) and treats racers at a folding table under the Basin's grandstand on practice days. Colombian-American, Kendall. |
| **Secret** | Left a professional cycling team mid-season at twenty-nine rather than sign for what its doctor was doing to riders (no substance or method named). A big road team now wants Renata as head of performance, ten months a year away, from October. |
| **Ambition** | To run a team's whole medical side the clean way, with the power to say no. |
| **Voice** | Calm, warm, plain; one true sentence about your body, never repeated. "Breathe." "Again." Calls you by your plate number at first. |

**Beats**

| # | id | Leg, slot, place | What happens | Flags |
|---|---|---|---|---|
| 1 | `dalia_table` | L2 wd3 Afternoon, basin | "You land on your left shoulder every time." Table $60: energy +15, turn +0.005 next moto | |
| 2 | `dalia_more` | L4 wd4 Morning, basin | Rest against one more session (ride XP and −15 energy, or +20 energy and a slot) | |
| 3 | `dalia_why` | L7 wd3 Afternoon, dock (trust 45) | Why Renata left the team. ♥ sets Seeing | `mia_dalia_close` |
| 4 | `dalia_offer` (dark) | L7 wd4 Evening, window | The road team's offer. Ask Renata to stay (♥, Seeing), tell Renata to go, or ask what Renata wants | `mia_dalia_ask`, `_go`, `_hers` |
| 5 | `dalia_answer_s` / `_h` / `dalia_answer` (gesture) | R8 wd4 Morning, basin, before the storm | Asked: stays for Renata's own sake, the Basin's medical room in spring; the kiss in the wind. Asked what Renata wants: one season, home every August. Otherwise: October, one last taping | `mia_dalia_stays`, `_both` |
| 6 | `dalia_ice` | `ev:"home"` L2/L4/L7/R8, after a DNF weekend (`lastdnf`) | Ice at seven at Bay 7 | |

Dates: `colada`, `rockpit` (kiss), `fishhouse` (night; `mia_dalia_night`). Calls on R1–R3, R4–R6, R7/R9 (R7/R9 variant if Renata signed). Texts: ice, bed by eleven, the coat (go).

**Schedule**: basin 7–17 L2/L4 wd3–4; dock 12–17 L7 wd3; window 17–20 L7 wd4; basin 6–12 R8 wd4; basin 7–17 Mon, Wed, Fri; window 6–9 Tue, Thu. **Ties**: Rory 1, Reese 1, Hap 1.

## Slots used (none on a fixed beat's leg, day and slot; none on an engine seam)

L0 wd3 Night (Sunny), L0 wd5 Afternoon (Jali); L2 wd2 Night (Sunny), wd3 Afternoon (Renata), wd3 Night (Jali); L4 wd1 Night
(Sunny), wd2 Night (Jali), wd4 Morning (Renata), wd4 Afternoon (Jali), wd5 Morning (Jali); L7 wd2 Night (Jali), wd3 Afternoon (Renata), wd3 Night
(Sunny), wd4 Morning (Sunny), wd4 Evening (Renata); R8 wd1 Night (Jali), wd3 Night
(Sunny), wd4 Morning (Renata).

## Flags (all `mia_sunny_`, `mia_jali_`, `mia_dalia_`; each read in the same file)

Sunny: `played`, `straight`, `photo`, `sold`, `backed`, `out`, `real`, `room`, `night`. Jali: `named`, `release`, `backed`, `slow`,
`sold`, `kept`, `night`. Renata: `close`, `ask`, `go`, `hers`, `stays`, `both`, `night`. Existing flags read: none besides the
engine's `met`; conditions read `lastdnf`.

## Open points

1. **Picture budget.** `mia` is at 1,229 pictures against `tour.json`'s budget of 1,040 (it was 1,036 before): pack-check's only
   error. Each person is at most 45 shots, but two castings, anchors, moods, kits and vc portraits roughly double it. The
   budget is in `tour.json`, which I may not edit: raising it (or cutting) is the head writer's call.
2. **The name.** Dalia Serrano is Renata Serrano (see above). If Dustin prefers another name, change `n` and `full` and the
   word Renata in `dalia.json`; no shot depends on anything else.
3. **L7 is busy.** Jali's deadline (wd2 Night), Renata's past and offer (wd3 Afternoon, wd4 Evening) and Sunny's sale and
   morning (wd3 Night, wd4 Morning) all sit in free slots, but they compete with Vale's, Reese's and Ari's L7 offers.
4. **Season-wide minimums.** As Miami ♥ leads they carry home, morning and leak sets and road calls, which the checker requires.
   Their leak sets are short (one panel each besides the confrontation).
5. **Jali and Yoyi** are both music people. Jali's story is a buyout by an ad agency, never a label, and Jali never meets Yoyi.

6. **After review.** The R8 scenes (Sunny's night, Jali's set, Renata's answer) are gated on having seen that person's L7 or L4 turning point (`vgate`), so nobody reaches an ending for a story they never started.
