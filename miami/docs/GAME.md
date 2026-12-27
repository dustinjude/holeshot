# The game

Written 27 Dec 2026 from Dustin's answers that day, and rewritten that evening after his first ride ("Yeah this is much better. Let's keep going"). What he said is in quotes; everything else is a proposal.
`BUILD.md` says how it is built. The exact words people say are in `src/story/lines/*.json` and are not repeated here: a line is named by its key, like `k-paid`.

**What he asked for.** "A complete rebuild." What put him off the old one: "The riding" and "How it looks". First and foremost it is "Open-world Miami": free roam on the water and on foot, where races, money and
trouble come to you. Keep "the real crew, Miami and its people, garage and tuning, the race season", with "new characters though for the fictional ones. More depth and more immersive and more exciting".
**And:** "show me options for characters before you make them". No picture, body or voice of a new person goes into the game before he has picked from at least three.

## In one paragraph

You ride a stand-out race craft across a real bay that is never the same twice. Water is the terrain: every wake is a ramp, every wall throws the sea back at you. During the week the bay belongs to money, favours and people with boats; on Saturday
the same water is closed off, buoys go down, and the real crew lines up next to you. What you did on Thursday decides what is under you on Saturday, and what is behind you on Friday.

## Six rules

1. **Moving is the game.** If a minute of empty water is not worth riding twice, nothing else gets built. A change to the riding is judged in the hand, never on paper.
2. **What you see you can ride, and what you ride you can see.** One sea for the picture and the hull.
3. **Life is where you are about to be.** Something under the hull every 2 to 4 seconds, a boat to react to every 3 to 5, something to choose every 40, something that changes the ride every few minutes.
4. **You start and leave things by riding.** No menus, no icons on a map, no "mission failed". Losing something moves the story on.
5. **People are what they do to your water.** You know them from 300 metres by a light, a sound and a wake. They remember what you did, where, and who saw.
6. **No idle thumbs.** No scene over 75 seconds, never two in a row. Anything precise gets half as wide again after each miss.

## The bay

The real one, at half its ground size and its true height: 4.9 by 4.6 km. Downtown and the river mouth, the port with its ships and cranes, eight private islands of homes joined by low bridges, the marina, the cut out to the ocean, the beach
and its hotels, flats and mangroves to the south. Four kinds of water: glass behind the islands, chop on the open bay, wakes in the channels, swell outside.

**His dock** is at (-80,-111), on the islands: a finger dock, a lift, and an open shed 12 to 15 m away with a bench, one lamp and the outlines of his parts painted on the wall. Every talk on land happens here. From the end of the dock it is an eighth of a mile
(201 m, from (-128,-98) heading 205 degrees) to the low bridge: that is the strip.

## Who can say what

**The real crew** (Vanjae, Vaylon, Garrett, JJ, Chris, Deven, Tory, Andre, GJ) race, and only results they really raced count in the game. They get no invented lines, moods, trouble or numbers, and nothing is ever decided for them by lot.
**Dustin's own name** never appears in a crime or a love line: the player is "Forty". He never speaks aloud. He answers by riding or, tied up, with two or three short buttons.

**New people**, all invented, held together by one true thing about the place: boats people can no longer afford.

- **Kesia Monteiro, 31**, takes back boats and skis nobody is paying for. Another hull under her every time, always the same low, still stance. Quick, flat, amused, gone before the sentence is. Wants to race on a ski of her own.
  She says no to him while she can still take his ski, and means it.
- **Linwood Gaines, 56**, county patrol, a grey jet boat with a bad pump. Deep, warm, unhurried, dry. Never louder. Wants a winter with nobody drowned at the cut, and a pump that works. Cross him and he never speaks to Forty on the water again.
- **Philomène Sainvil, 58**, tow and salvage. One amber light, two slow diesels, 9 knots. Exact and stern, with the joke kept in the pause. Never uses a contraction.
- **Renan Prado, 34**, charters a white 16 m cruiser he has no licence for and four payments behind. Fast, musical, charming, always about to pay.

Up close they are film stills. On the water they are a hull, a voice of twelve words or so, or weight on the back of the seat. A name shows once he has met them; until then it is "Yellow ski", "Patrol", "Tow boat", "White boat".
Romance is never bought, never explicit, never while either is drunk or holds power over the other.

## The first ten minutes

Led by hand: here the story starts things itself. Afterwards the director (`game/director.ts`) does.

| When | What |
|---|---|
| 0:00 | Sunset, the port. One long horn, far off. A marker on the first bridge |
| 0:10 | A yellow ski comes level, 5 m off. `k-paid`. She points at the bridge, `k-first`, and goes: 301 m. `k-shame` or `k-more`, then `k-ahead` as she peels away. The post at that bridge wears the winner's colour from now on |
| 0:35 | Downtown ahead, the first song |
| 1:25 | The crew, practising. Ride near and one of them looks over and goes: one sprint |
| 2:15 | An engine, flat out, that never comes nearer. A 9.8 m open boat with nobody aboard, circling round (-360,1040); Kesia on a dead ski at its edge, one arm up. `k-laugh`. She climbs on (`k-once`, `k-jumped`) |
| | `k-inside`. Inside the circle the water is flat, outside is its wake. Level with it for 1.5 s in all and she steps across and kills the engine: quiet. `k-mine`. Touch it hard and she is in the water; wait too long and it finds the pontoon at (-492,995) |
| 4:00 | A grey boat with a howling pump. Outrun it (62 mph is all it has), hide, or stop: `l-stopped` |
| 5:45 | Home, along the port and through the marina. A white yacht on the way, if he wants to jump her wake for money. Once, `p-light`, `l-matter`, `p-bulb` on the open channel |
| 7:30 | `l-place`. The grey boat is in his berth. Linwood has the pump in his hands: **the ring** (below) |
| 8:15 | The light goes to dusk. One spare impeller on the wall, pitched down: one tap |
| 8:45 | The first pull off the end of the dock, beside a pale copy of his own best run so far. "2.60, was 2.87" |
| 9:15 | The long horn, four seconds. 284 m of lit windows leaves the quay: **the ship** (below). `r-friday` on the radio as the white cruiser passes |
| 10:00 | `k-nine`. Tying up ends the day |

**The ring.** Linwood brings the pump of his own boat, and $250 of his own money. `l-screams`, then `l-away`, `l-caught` or `l-asked` by how the chase ended, then `l-ring`. Three answers:

- **New ring** ($180 of the 250). `l-new`. From now on he does 75 mph.
- **Clean the old one, say it is new.** `l-old`. He does 60, and trusts Forty.
- **Take it to the county.** `l-oar`. The money goes back in his pocket. He stays at 62.

What Forty bolts in is what comes after him on Friday, and what does or does not get to the cut on Saturday.

**The ship.** Her way: 52 m sideways off the quay, then straight from (-288,-14) to (1089,580), heading 23.3 degrees, 9 knots, 12 after (133,167), and out to sea. The 60 m round her is shut. The slot is her north side: 40 m of water between her and the shore, 22 at (300,240), 23 at
(520,335), then 150 at (630,382). With her it takes 14 s at 60 mph, against her 9. The later he goes in, the narrower it is. A patrol boat waits at each end and never comes in between. Out of the mouth, the low marina bridge at (484,169) is 8 m clear: he goes through, they go round.
`l-watch` if he stays out, `l-five` if he goes in, `l-deck` when he is through. It gives a time ("9.1 s, your best"), and beyond the jetties her wake is the biggest ramp in the game.

## Friday night

His dock, night. `r-boat` on the radio. Marker: the islands. At the island dock at (-526,-472) lies a dark white cruiser, a long row of shoes beside it. Kesia with keys and a headlamp: `k-white`, `k-empty`. Answers: **I'm in**; **There are shoes here** (`k-shoes`, then again);
**He owes me money** (`k-feel`, then again); **Not me** (`k-slower`).

- **The boat** runs 735 m at 26 knots, 55 s: (-526,-472), (-822,-688), (-1046,-728), (-1126,-720), (-1182,-696). At 12 s every light on it comes on and thirty-one people yell. `k-surprise`, `k-birthday`, `r-leaving`, `r-singing`, `r-angry`.
- **The decoy.** A patrol boat shows ahead of her: `l-who`, `k-look`. He has to pass it close and fast, which is already what sets it off. If he does not, it goes alongside her and the night ends there, with nothing.
- **The pick-up.** At 55 s her engine dies: `k-fuel`, `k-come`. He fetches her with the grey boat behind him. `k-twice`, `k-paper`.
- **Two up, at night,** past the lit towers to the flats round (-1178,919), with a song. `k-flats`, then `k-quick` or `k-pump` by the ring. Caught: `l-cake`. Clear for 20 s and still flat out: `k-ago`. Behind them `p-have`, `l-right`, `p-dancing`.
- **The last minute.** `k-slow`. In the shallow south the water lights up blue-green wherever it is touched. Nothing to win.

If he said no, he hears all of it on the radio while he rides. **Midnight, his shed,** if he said yes: Kesia on a crate with a cake. `k-fee`; **You said it was empty** (`k-thirty`) or, if he had seen the shoes, **I said shoes** (`k-heard`); `k-forks`; at the door `k-lock`; **And you left it?**
(`k-working`); `k-noticed` or `k-thought` by whether he asked first; and `k-fifty` if he is short of Saturday's entry.

## Saturday

Two motos off downtown, noon and sunset, two to three minutes each, seven skis: him, five of the crew and Kesia on somebody else's purple one (`k-dentist`, `k-lift`). Moto 1's finish picks the gates for moto 2; between them he may change one thing. 25, 20, 16, 13, 11, 9, 7 points; a tie goes to moto 2.
The purse is $1,200, 700, 450, 300, then 150, shown on his own line only. Afterwards `k-good`, `k-start` or, if he lifted for her, `k-lifted`.

**The cut.** Renan is out in his tender. `l-swamped`.

- *New ring:* after moto 2, on the radio: `l-got`, `l-good`, `k-faster`, `k-tools`.
- *Old ring:* the call comes on the start line of moto 2. `l-none`, `l-hand`, `p-eleven`. Leaving the line costs him the moto. He finds the grey boat drifting: `l-notme`, `r-seat`. That night at his dock Linwood in a blanket, the ring in his palm: `l-paid`; **I'll fix it now** (`l-somebody`) or
  **It was to slow you down** (`l-did`). After that he never speaks to Forty on the water again; only the blue lights come. If Forty stays and races: `p-two`.
- *County:* `l-swamped`, then `l-row`.

Nobody dies in any of them.

## Sunday and Monday

**Sunday morning, his shed.** Renan is cooking on the bench: `r-eggs`, `r-zero` if Forty rode on Friday, `r-phone` (it was the spare impeller: it is gone, and $60 is there), `r-who`; **Kesia Monteiro** (`r-boss`) or **Never met her** (`r-liar`). Then Philomène alongside: `p-say`; **It was drifting** (`p-bon`, `p-free`) or
**We left it like that** (`p-all`). Last, not smiling, `r-small`. The truth gives Renan his boat back; the lie gives it to her, and leaves him in the shed. On the radio, `l-tore` if the ring was honest, `l-three` if not (and if he was seen on Friday).

**Sunday, dusk.** Kesia, a plain white ski, one folded sheet: `k-sheet`, `k-five`; **I have the money** (`k-know`), **Then don't come** (`k-nice`), **Stay** (`k-ask`, or `k-let` if he cheated Linwood); `k-moving`. If he gave Renan her name she does not come: the sheet is taped to his seat.

**Monday, 4:58, night.** His dock. One white light, far out. It goes off. `k-morning`. A hundred seconds: she must be level with him, within 4 m and 8 mph, for 2.5 s in all (`k-nearly`), the runaway's rule turned on him. The clock in the corner runs from 4:58 to 9:00. Hold her off: `k-enjoy`. Lose: `k-off`, and he
rides the 58.7 mph rental until he has paid. At nine the window opens; with $600 he is off the sheet (`k-list`).

Weeks 2 to 5 are race weekends on the other courses, with whatever the water brings in between.

## Money

- He starts with $300. Money made on the water is **on him** until he ties up at home. Caught, he loses what he carries and nothing else: no tickets.
- The water pays $40 at most before the first Friday, or its squeeze is gone. Later each thing pays once a light.
- Saturday's entry is $500, taken on Friday night. Honest he has about $370 to $410 and is short; Kesia's $150 covers it. Cheating he has $550 or more. Whatever is still missing, the club writes as a note, first out of the purse: the first Saturday always happens.
- The ski: $1,800 left, $150 a week, three behind. $600 is due at the window, Monday at nine.

## The garage

`core/parts.ts` has the numbers. On sale in week 1: a wear ring ($85), the impeller pitched up ($380; he owns the standard one and one pitched down), two ride plates ($340 the pair), sponson height (free). In Stock no part is faster everywhere. The impeller answers the course, the plate answers the water, the sponsons answer
him, and the ring wears out.

**He does this for a living**: one wrong detail is a joke. So no hand movements to act out: tap the outline on the wall, hear the ratchet, it is on. The truth is in the pull: his own last run rides beside him as a pale ski, and the card says one number, "2.60, was 2.87", over two lines, the speed and the gap in ski lengths.
If two things changed since the last pull it says "Two changes" and nothing else.

## What comes up on the water

One thing at a time, by the director's rules. Each has a home and an hour he can learn, and a no by simply riding on.

| Key | What | Then |
|---|---|---|
| `look` | **Kesia races him to a gap.** Once a day, another gap, another hull. She comes level, points, goes. `k-gap`, `k-bet` | $50 either way. The post there wears the winner's colour |
| `yacht` | **Double or nothing.** A white 47 m yacht, dusk or night, along the port and out through the cut at 11 knots. .7 s of air over her wake makes it $20, .9 $40, 1.1 $80, 1.25 $160: one big number on the screen. Nose-in loses it, riding 60 m off keeps it. 55 mph at 35 to 55 degrees gives the most | Once a night. $40 at most in week 1 |
| `round` | **The runaway.** Thursday by the story; from week 2 at (-600,-360) with other boats | $150, and she owes him one |
| `ship` | **The slot.** Every dusk | A time, his best |
| `gap` | **Linwood learns.** The third time through one way out he is lying in it with his lights off. At 130 m they come on: `l-spot`. He leaves 5 m | Out the other side he cannot turn round: away |

**The patrol.** Only land or a ship hides you: he sees over shoals. He goes round boats. Nobody turns up out of nowhere: a second boat joins at 7 s, a third at 30. Twelve seconds where he cannot follow means you won. Out of sight for 6 s means you won. Stop within 5 s of being told and it is a word.
A robot that never dodges should get away six times in ten from the sick pump, three in ten from the new ring.

## What comes when

1. **The ride** (done, 27 Dec): the bay, the water, one ski, three ways of riding, the crew, two courses, the patrol. On a private page.
2. **The first evening**: the first ten minutes above, to its end, with the money, the shed, the strip and the save.
3. **The first week**: Friday, Saturday, Sunday, Monday.
4. **The season**: weeks 2 to 10, Limited and Open, other people's skis on the lift, more places on foot, more people. Each new person: options first.
5. Only then a decision about what it replaces.

## What only Dustin can say

- Which of the three ways of riding is right, and what is still wrong with it.
- Which face for Kesia, Linwood, Philomène and Renan, and later which voice.
- Ring clearance: .012 in fresh, .036 gone? Which parts belong in Stock? Is 88 mph wrong for a Stock speed setup?
- Which friends said yes, and to what: name and results, their own ski, their own recorded voice.
- One true sentence on how each of them rides, and their real ski, colours and number.
- Whether the player is him, or a man he names.
