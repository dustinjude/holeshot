# Tone and excitement

Design brief for Holeshot's Miami tour: a season of pro ski racing with a crime story at home. Written Dec 1, 2026. It draws on two research reports (genre craft, and the fence with its content lines) and a few new searches on Miami's water and the 2026 race calendar. Sources are listed at the end. Nothing in the repo was changed.

---

## 1. The tone

Holeshot's Miami is a salt-hazed crime story told by someone who races for a living. It is adult and fast. Money is loud, the water is beautiful and doesn't care, and everyone who smiles at you on the dock wants something. The danger shows in consequences, not gore: your hull's description read out on the morning radio, a ski impounded on race morning, a friend who stops answering, a points table that shows exactly what you threw. The humor comes from the people. The satire aims up, at condo towers sold in a flood zone, yacht flexing, sponsor "content" and the hype machine. It never aims down at the people who work the river and the docks. The photographs look like a crime drama shot on location: noon light blown out white, docks in sodium amber, red and green nav lights on black water, and faces that stay the same person from the first scene to the last. You are the camera, so every look in the room is aimed at you. Romance is real and adult, and the door closes before anything explicit. Every week ends at a start line, and the start line doesn't care what you did on Saturday night.

- **Register:** an R-rated cable crime drama, equivalent to an ESRB M rating (intense violence, blood but not gore, strong language, sexual themes, drug and alcohol use), not adults-only. Keep the 18+ gate.
- **One line for writers:** *win on Sunday, survive Saturday night.*
- **The look stays photoreal.** Keep the reference-portrait pipeline for characters and story panels:
  - establishing shot, then later panels made from it
  - each person's portrait passed in as a reference so faces hold
  - the player is never in shot

  Our own grade: salt haze, overexposed noon, sodium-amber docks, nav lights at night, teal and amber against checker black and white. No illustrated filter and no panel-grid key art.
- **Scene grammar:**
  - open cold in the middle of the action
  - 3 to 6 panels
  - a wide establishing shot, then close-ups at the moment of decision
  - insert shots of the thing that matters (the bag, the text, the cut line, the gun on the table)
  - a slow push-in on each still and a sound bed under the scene
  - the choice on the last panel
  - one moving moment per act, at most

  La Jetée shows how far stills, sound and one moment of motion can carry a story ([Criterion](https://www.criterion.com/current/posts/485-la-jetee-unchained-melody)).

---

## 2. Fifteen design moves

Each move is tied to something the engine already does, or to the smallest addition it needs.

**1. One week, one clock.** Every round has the same shape:
- arrival: a cold open on what's wrong in this town
- midweek: jobs
- the night before the race: the set piece
- race weekend: two motos, where the week bites
- the next morning: the radio and the feed

There are no restarts, so the race is the deadline for everything. On the phone, one session is one beat of 2 to 5 minutes, and the "Next" line always counts the days to the line.
*Engine:* tour weekends (`HS.open({mode:'tour'})`, `tourScore`, `PTS`), `motoDay`, `goals()`, `EV.recap`; `hsSkip` when you miss the race.

**2. Setups that buy the set piece.** Each small job in the week buys one named edge for the big job: a decoy ski, a spotter on the bridge, the patrol's shift change, a spare hull. The set piece's briefing lists what you bought and what you didn't, and the run changes to match: one fewer patrol, a later launch, a gap in the markers.
*Engine:* the Second Wind pattern (`bigScore`, the crew's cut, Fitz's decoy taking a patrol off), used at a smaller scale once per round. Flags in `S.f` set the run's `cops`, `level`, `laps` and `rev`.

**3. Your hull has a description.** Heat sticks to what witnesses saw: hull color, the number on the hood, the livery. A daylight run past a crowded sandbar puts out a description. A night run on a borrowed ski doesn't. The radio and the feed read it out ("teal-and-white ski, 40 on the hood"). A respray, a new plate number or a borrowed ski breaks the match, at a price. On race morning, a ski that matches gets a visit from the marine unit in the pits: a short scene with a choice. The description sits as a card in the top bar; tap it to see who saw you.
*Engine:* `S.heat` and the wanted level; the respray in street.js; the livery (`city.paint`; `skinPaint` already paints the colors and numbers); `news()`.

**4. Shake them, don't just outrun them.** You can beat a patrol ski with the water:
- lead it over a wave top so it hops and spins out
- run it past a channel marker or a piling it clips
- cross shallows it can't take at speed
- thread a raft-up of anchored party boats it won't plow through

Each patrol you shake drains the bust gauge and earns clout. Rams are always signaled before they land and keep their cooldown (`CHASE_COOL`).
*Engine:* `chaseStep`, and `aiDrive` for `hunt` skis; `HOP`, `KICK`, `GRAV`; course marks, land and rough-water zones; a new spun-out state for a hunt ski. Today nothing the player does can take a patrol out (`CHASE_*` constants, core.js line 349). Tune with `node tools/chase.mjs` and check with the sim that ordinary races don't change. Precedent: GTA Chinatown Wars on iPhone drops a star for each police car you wreck ([Wikipedia](https://en.wikipedia.org/wiki/Grand_Theft_Auto:_Chinatown_Wars)), and Need for Speed: Most Wanted pays a bounty for disabling pursuers ([Wikipedia](https://en.wikipedia.org/wiki/Need_for_Speed:_Most_Wanted_(2005_video_game))).

**5. Each light brings a new kind of pursuer, and the map shows where they're looking.** Our wanted meter is a row of blue light bars, not stars.

| Lights | Who comes | How you get out |
|---|---|---|
| 1 | one patrol ski | outrun it, or break its line of sight behind moored boats |
| 2 | two skis working together, one cutting you off | wave tops, shallows, markers |
| 3 | a patrol boat with a spotlight cone; your description goes out | respray, swap skis, lose yourself in a sandbar crowd |
| 4 | a helicopter spotlight; boats closing the inlet | bridges and causeways break its line; split the cargo |
| 5 | all of it | only a plan you made beforehand |

Skill beats numbers up to three lights.
*Engine:* `lawFor` (today 1 to 4 skis by level), `runGrid`, `hudOverlay` in draw.js for the search cones; the boat and the helicopter are new hunter types. The inlet blockade has a real anchor: Haulover Cut was patrolled for drug boats ([Miami New Times](https://www.miaminewtimes.com/news/miami-see-it-like-a-drug-dealer-6338889/)).

**6. The book on your motos.** A bookmaker takes bets on the tour. Over the season he offers you three things:
- a bet on yourself, with dirty money
- a price to finish behind a named rival
- later, a price to make sure someone else loses

Throwing a moto is played, not picked from a menu: finish inside a band (say 4th to 7th) without it looking thrown. Too obvious, and the stewards review it, the feed notices and the sponsor calls. Points lost are real, and the standings show them.
*Engine:* `finish()` and its finishing order, `PTS`, `tourScore`. A target band is passed in through `HS.open`, and the result comes back in `done(res)`. This is ours: no crime game has had a points table to bend.

**7. The rig run.** The team trailer carries a sealed crate from town to town. The haul is the getaway driving job:
- the grid drive, with patrols moving every turn, a pickup and an exit
- set on a highway, with a state-line inspection, a weigh station, a deputy parked at a diner
- each town redraws the grid

Lose the crate and you owe what it was worth.
*Engine:* getaway.js (`getawayState`, `GETAWAY_ROUTES`, `settleGetaway`), a new grid per town, heat into `S.heat`. This is ours: smuggling hidden inside a race team's travel.

**8. Two kinds of money.**
- **Clean:** prize money, sponsor pay, shifts. Rent, parts at the shop and entry fees take clean money only.
- **Dirty:** runs, the book, the rig. Wash it through a business you own, at a cut that rises with your heat.
- **Bail** takes either, but dirty bail draws questions.

*Engine:* the one wallet (`HS.wallet`, `gar.cash`) stays the clean money. Add a dirty balance to the city save, and a wash action at each business. The genre precedent is Scarface: The World Is Yours, where washing costs a cut that depends on your heat ([Wikipedia](https://en.wikipedia.org/wiki/Scarface:_The_World_Is_Yours)).

**9. Businesses with a person behind the counter.** Each Miami business opens through its owner's story beats, then asks one decision a week:
- an unlicensed beach rental fleet you can take legit or keep crooked
- a hull shop on the river
- a sandbar vendor boat
- a detailing and respray bay that also washes money
- a content house that feeds your clout

Whoever you put in charge changes how the others feel about you. Unlicensed ski rentals are a real Miami enforcement problem ([NBC Miami](https://www.nbcmiami.com/news/local/illegal-jet-ski-operations-in-south-florida/30106/?amp=1)).
*Engine:* `worldActs` and `S.w` in world.js, beats in `lines/*.json`, `folkDay`, `sponsorWeek` for weekly income.

**10. The board.** Show the top of the season on day one: the invented champion, his team's slip at the megayacht marina, his waterfront house. The standings become a ladder of named rivals, each with a life off the water. Passing one in the standings takes something from them: their mechanic, their sponsor, their slip. Your status shows in:
- your ski's livery
- where you sleep
- who answers your texts
- how the radio talks about you

*Engine:* the `TOUR` standings, `PAD`, `SPON`, the paint. Real racers stay on the water as rivals with no story off it.

**11. Race-morning sabotage.** Some race mornings open on something wrong with the ski: water in the fuel, a fouled intake, a cut line. A short investigation in the pits shows who was where. Then a choice:
- race it hurt: wear, and a slower ski for moto 1
- pay the shop to fix it fast
- go after whoever did it, and miss practice

*Engine:* garage wear and parts, `SCHED` and `where(k)`, `cut()` panels, the moto itself. The panel shows the result in an insert shot, never how it was done.

**12. Cargo with character.** Every run says what it carries, and the cargo changes the ride:
- **heavy:** a lower top speed
- **fragile:** no hops, and landings cost double
- **a passenger:** an adult who chose to ride, such as the bookmaker's accountant who wants out. Their voice comes between legs and there's a panel at the drop, and they can be the reason you choose what you do.

Never people as cargo.
*Engine:* `run.type` (`drop` or `chase`), `CHASE_CARGO`, `wd.run`; handling multipliers on the player's ski in core.js.

**13. Loves you, doesn't believe you.** The dangerous state is high bond with low trust. Someone who stays there for a week becomes a candidate to betray you.
- **Foreshadowing:** small slights show up first in the morning recap: a cut that came up short, a story that changed, a meeting you weren't told about.
- **The turn hits something you built:** the shop, the slip, the ski on race morning.
- **Readable choices:** choices that matter say "Noor will remember that", and the game keeps the promise.
- **You can betray too:** selling someone to the task force is a door with a permanent cost.

*Engine:* bond and trust per person in `S.pp`, `folkDay`, `whenOk` conditions, flags in `S.f`, the recap. Precedent: Mafia III's neglected underbosses turn on you ([Kotaku](https://kotaku.com/mafia-iii-promises-an-open-world-that-you-can-actually-1782839184)). Telltale's lesson is to keep the promise once you show the reminder ([Game Informer](https://www.gameinformer.com/b/features/archive/2015/02/03/why-your-choices-dont-matter-in-telltale-games.aspx)).

**14. The camera is always on.** Three voices tell the season about you:
- **A sports docuseries crew follows the tour.** Talking-head stills between scenes give the public story, and they contradict what you just did. Their raw footage can surface and cost you.
- **The feed.** Every chase and set piece produces a clip someone else posted: a sandbar witness, the rival's camera boat. Post your own cut, pay to bury theirs, or let it ride.
- **The morning radio** reads your week back as satire aimed at money and hype.

Late in the season the docuseries frame gives way to another room: a task-force interview.
*Engine:* `clip` and `post` in hustle.js, `news()`, `cut()` for the talking heads, `SPON` terms.

**15. Pinched is a chapter, not a reload.** Getting caught ends in a scene, not a menu:
- the billboard lawyer, which costs money
- a favor to the task force, which opens an informant thread
- doing the time: lost days, and a missed moto through `hsSkip`

Impound means racing a borrowed ski that week. Our own words go on the result cards: "Pinched", "Lost them", "Cargo gone", "Made it".
*Engine:* no restarts, the run result `{how:'bust'}`, the lawyer's role (Pike today), raids, `HS.skip`.

**Balance the tone on purpose.** In a heavy week, the side content goes light, and the other way round. Write to a quota, as the Yakuza team does ([UNGEEK](https://ungeek.ph/2023/07/rgg-studio-had-no-idea-like-a-dragon-side-stories-were-seen-as-silly-outside-japan)). Keep the gap between story beats to minutes, not hours.

---

## 3. The season: a Miami crime story inside the tour

**Spine:** win the season without being owned by it. The tour supplies the clock, the rivals and a public stage where secrets come out. Miami supplies the debt.

### How the pieces connect

| Thread | How it ties to the racing |
|---|---|
| **Betting** | The book takes bets on every moto. Fixed motos, bets on yourself and races thrown to order all run through the standings. |
| **Sponsors** | The energy-drink sponsor pays clean money for a clean image and wants viral content. Late in the season you learn the brand moves the book's money. |
| **Smuggling** | The team trailer crosses state lines every week (the rig run). In Miami, the bay runs go past the sandbar, under the causeways and up the river. |
| **Rivals** | The champion rides for a team owned by a condo developer who wants the river shops and the old stadium land. The champion owes the same book you do. |
| **Law** | A straight marine-unit sergeant who knows your hull, and a bent task-force agent who wants an informant. One shows up in the pits, the other on your phone. |

### Standing Miami cast

All names are working names. Check each against the fence list (section 5) and a search for real people before use. Romance characters are 25 or older.

| Role | Working name | Wants | Secret | Jobs |
|---|---|---|---|---|
| Mentor with teeth | **Ollie Strand**, a hull builder on the Miami River who built fast boats in the eighties for buyers he didn't question | one more title, through you | he paid an old debt to the book with your ski | hull work, a borrowed ski, how to read the bay |
| Fixer | **Dani Okafor**, dock master at a megayacht marina | the fuel concession, and to be free of her boss | she logs boats for the task force | deliveries to yachts, slips, manifests |
| Money (clean, then not) | **Brett Kessler**, founder of an invented energy drink (working name Undertow) | viral content, a champion on his can | the brand washes the book's money | sponsor terms, a party appearance, a clip |
| Bookmaker | **Felix Teague**, who runs a book on the tour from an invented stilt house on the flats | fixed motos, and a rider of his own | he's already bought someone in your pit | bets, throws, the rig crate |
| Rival | **Kai Renner**, the invented reigning champion | to keep the title | he races to pay off the same book | none; he is the ladder |
| Predator | **Preston Hollis**, a condo developer who owns Renner's team | the river shops and the old stadium site | the season's book is his retirement plan | buyouts, an offer to switch teams |
| Law, straight | **Sgt. Marta Quiñones**, of an invented county marine unit | the riders using the tour as cover | she gave Ollie a pass once, long ago | none; she is the pressure |
| Law, bent | **Agent Cole Dwyer**, of an invented task force | an informant, and the credit | he takes money from Hollis | the wire, if you take it |
| Lawyer | **Benji Sato**, whose face is on every accident-lawyer billboard | your retainer | he's better than he looks | getting you out, at a price |
| Romance | **Noor Haddad**, who runs a vendor boat on the sandbar | to own a second boat | she sees every run go by | eyes on the water |
| Romance | **Tess Arland**, the docuseries producer | the story of the season | she's filming you | access, and a way to bury footage |
| Wildcard | **Junior Pruitt**, who runs an unlicensed rental fleet off the beach | to get rich by Friday | he lent your ski to Teague's runner | first jobs, repos, comic relief |

Each traveling town adds three or four locals with one story that ends by Sunday.

### The nine rounds

The race calendar follows the real 2026 tour where it is known:

- **Known:** Orange, Texas (Mar 6–8); Sebring (Apr 24–26, the second stop); Lubbock at Buffalo Springs Lake (round 5); Avon Park on Lake Verona (Aug 14–16, round 6); Norman at Lake Thunderbird (Aug 21–23, round 7); a New York stop on Oneida Lake; the Lake Havasu finale (Sep 25–27).
- **Invented:** the Miami opener, placed in boat-show week. The real boat show ran Feb 11–15, 2026.
- **Kept from the game:** Cayman, run on Easter Monday as the game's Tour already does.

| # | When | Town and water | The town's story | The Miami thread | Set piece, night before the race | How it bites the race |
|---|---|---|---|---|---|---|
| **Act I: Arrival** | | | | | | |
| 1 | Feb, boat-show week | **Miami**, Biscayne Bay; invented invitational | The hook. The night before the opener your ski vanishes from the pits. By morning it's on the feed, running past the sandbar with a patrol behind it and your number on the hood. | Ollie lends you a hull. Quiñones is waiting at the dock. Teague says he knows where your ski is: one run. | An outlaw night race in the basin of an abandoned 1960s powerboat stadium, against the rider who has your ski. Win it back. | You race the opener on a borrowed, untuned ski, and your number is in the description. |
| 2 | Mar | **Orange, Texas**, a river on the state line, refinery glow *(gk)* | A bait-and-fuel dock owner deep with an outside lender | First rig run with Teague's crate. Kessler signs you because the sandbar clip went viral. | The rig run's night leg, past a state-line inspection | You arrive short on sleep; the crate is in your pit. |
| 3 | Easter Monday | **Grand Cayman**, one endurance lap of the island (the existing `cayman` course) | A charter captain who doesn't want visiting money on his boat | Kessler flies the team in. You carry an envelope home, or you don't. The sponsor's money and the book's are the same money. | A drop by ski to the sponsor's yacht at anchor, mid-party, under the anchor lights | An endurance race on no sleep. **Act I ends.** |
| **Act II: Summer** | | | | | | |
| 4 | Apr | **Sebring, Florida**, an endurance car-race town *(gk)* | A motorsport family's shop, bought out from under them | You see Renner meet Teague behind a hauler. | A pink-slip drag at the ramp after dark against Renner's mechanic (the drag mode) | Race-morning sabotage (move 11) |
| 5 | early summer | **Lubbock, Texas**, Buffalo Springs Lake: wind, dry country | The lake's marina owner and her son's debts | Dwyer makes his offer. The biggest crate of the season. | A chase on a small lake with nowhere to hide, against the lake's own invented patrol | Your description has crossed state lines. |
| — | June to Aug | **Summer in Miami**, hurricane season | The long home stretch: businesses, romance, an invented storm | **The reveal:** Ollie paid his debt with your ski. Hollis moves on the river shops. | A cargo run through a squall line, while the patrols are off the water | **Act II ends:** what you built is hit (the shop flooded or raided, the slip taken). |
| 6 | Aug | **Avon Park, Florida**, Lake Verona, afternoon lightning | A small-town lake festival that needs the race to pay out | The first big fix: finish behind Renner in moto 2. | The race is the set piece: the throw is played, not picked (move 6). | Points you can see leave the table. |
| **Act III: To the line** | | | | | | |
| 7 | Aug | **Norman, Oklahoma**, Lake Thunderbird, a college town in storm country *(gk)* | A campus bar owner and a bet gone wrong | The docuseries' raw footage of you surfaces. Kessler drops you, or doubles your pay. | A getaway drive with the hard drive | The sponsor watches from the hospitality tent. |
| 8 | Sep | **Oneida Lake, New York**, an end-of-summer beach town *(venue unconfirmed)* | The last week of a summer job town | **The betrayal week:** whoever you neglected turns (move 13). | A drop that turns out to be a trap, at four lights | Someone you trusted is in your pit. |
| 9 | Sep 25–27 | **Lake Havasu, Arizona**, the desert party lake, finale | Spring-break money in the off season | Hollis and Teague have the season's book on the final. Dwyer and Quiñones both want them. | The bag run on the lake: crew, decoy, cut (the big-score pattern, full size) | The last choice is made in the final moto, by how you ride. |

**Epilogue in Miami:** the slip, the radio, the feed, and who still answers.

### Four endings, reached by flags and by how you ride

1. **Clean title.** You win straight and lose the money. The sponsor drops you, and Teague's people want what's owed. A quiet cost lands in the epilogue.
2. **Owned title.** You win with the book behind you. You're rich, and the next season's first text is from Teague.
3. **Turned.** You wear the wire. Through Dwyer, the book falls and you're out of the sport. Through Quiñones, you keep your name but lose Ollie.
4. **The fall.** Pinched with the bag. The interview room was the frame all along.

### Real places as backdrops, with invented people

- **The old stadium.** Miami Marine Stadium on Virginia Key was the first US stadium built for powerboat racing (1963). It was closed after Hurricane Andrew in 1992 and is now covered in graffiti, and voters were asked in 2026 about restoring it ([Wikipedia](https://en.wikipedia.org/wiki/Miami_Marine_Stadium), [WLRN](https://www.wlrn.org/government-politics/2026-08-17/miami-to-decide-fate-of-stunning-stadium-where-speedboats-raced-and-jimmy-buffett-played)). Use it unnamed, with no real officials, partners or that vote.
- **The stilt houses.** Biscayne Bay's stilt houses grew up partly because gambling was legal a mile offshore, and they were raided ([NPS](https://www.nps.gov/bisc/historyculture/stiltsville.htm), [Wikipedia](https://en.wikipedia.org/wiki/Stiltsville)). Teague's is an invented house. The real ones, managed by the Park Service, stay out of it.
- **Ollie's past.** Ollie comes from the speedboat-builder era on NE 188th Street, when some buyers were smugglers ([Boating](https://boatingmag.com/tales-from-thunderboat-row/), [boats.com](https://www.boats.com/on-the-water/the-high-octane-world-of-offshore-powerboating/)). No real builder, boat brand, or the builder killed there in 1987.

---

## 4. What makes each week's town dangerous and alive

Every round needs all of these:

- **A cold open on arrival** that says what's wrong here: a fire at the marina, a missing kid's ski, a lender's truck outside the bait shop. (Keep minors out of the crime itself.)
- **Three or four locals with one story** that ends by Sunday, crossed with the traveling rivals and the docuseries crew.
- **Local law with a temperament,** all invented units with no real badges: lake rangers who know every cove; deputies who live off tickets; a holiday-weekend surge. The real Miami sandbars draw heavy marine enforcement on holiday weekends ([CBS Miami](https://www.cbsnews.com/miami/news/boaters-see-increased-law-enforcement-presence-for-labor-day/), [NBC Miami](https://www.nbcmiami.com/news/local/law-enforcement-out-in-full-force-on-waters-over-holiday-weekend/2045813/)), so heat rises faster then.
- **A local money game:** a drag bet at the ramp, cards in the pits, a fishing-tournament side pot, the book's local runner.
- **The pits as a place at night:** who is where, by the hour (`SCHED`). The rival's hauler, the sponsor tent, the food truck.
- **Weather and the hour change the water and the law:**
  - afternoon lightning in Florida, wind in West Texas, storms in Oklahoma, heat at Havasu
  - a storm raises the waves (`waveH`) and empties the patrol roster
  - daylight brings witnesses; night is cover, but the patrols are hungrier
- **A reason to be out after dark:** a party, a happening, a drop.
- **The town talks about you before you arrive:** the local radio's take on the racers coming, the town's feed, and your description if it travelled.
- **Something to lose this week:** a part, a person, points, the ski.
- **A face you'll see again:** a local who can return in a later week, or next season.

| Town | The water | Its own flavor | Its danger |
|---|---|---|---|
| Miami | Biscayne Bay, the causeways, Haulover Cut and the sandbar, the Miami River, megayacht marinas | Art Deco neon, Cuban coffee windows, afternoon storms, boat-show excess | Patrols at the cut, witnesses on the sandbar, the river at night |
| Orange, TX *(gk)* | A river on a state line | Refinery glow, bait shops, Cajun and Texan border culture | The state line inspection, a lender with trucks |
| Grand Cayman | Open sea round an island | Cruise ships, charter captains, visiting money | Offshore money and those who guard it |
| Sebring, FL *(gk)* | A Florida lake in ranch country | An endurance car-race town, citrus and cattle | Motorsport money, the rival's crew |
| Lubbock, TX | Buffalo Springs Lake | Wind, wide sky, a lake in dry country | Nowhere to hide on a small lake |
| Avon Park, FL | Lake Verona | A small lake town in August, lightning at 3 pm | The fix; a festival that needs the race |
| Norman, OK *(gk)* | Lake Thunderbird | A college town in storm season | The footage, a sponsor's patience |
| Oneida Lake, NY | A big inland lake | An end-of-summer beach town with rides *(gk)* | The betrayal |
| Lake Havasu, AZ | A desert lake | A party lake, desert heat, the finale crowd | Everyone who is owed, in one place |

---

## 5. The fence: what we must not copy

The genre is free: a crime story in real Miami, neon nightlife, speedboats, a wanted level, a rise to power, betrayal, businesses, an in-game phone and satire. Copyright protects specific expression, not ideas ([Capcom v. Data East](https://en.wikipedia.org/wiki/Capcom_U.S.A._Inc._v._Data_East_Corp.)). But a game's specific look and feel can be protected ([Tetris v. Xio](https://en.wikipedia.org/wiki/Tetris_Holding,_LLC_v._Xio_Interactive,_Inc.)).

What we take from these games is principles. Their content stays theirs.

**Never use:**

- **Titles and marks:**
  - Grand Theft Auto, GTA, Vice City, Leonida, Rockstar, Liberty City, San Andreas, Los Santos
  - any "Vice ___" or "___ City" for a Miami game; Roman-numeral sequels
  - "GTA" anywhere in the app name, keywords or marketing
  - Take-Two opposed a "Vice City Subs" trademark in Feb 2026 and filed new Vice City and Leonida marks ([Gameranx](https://gameranx.com/updates/id/561497/article/grand-theft-auto-vice-city-owners-take-two-blocked-a-trademark-application-for-vice-city-subs/)).
  - Also keep out the other IP that Vice City borrowed: *Miami Vice*, *Scarface*/Tony Montana, *Hotline Miami*.
- **Look:**
  - the Pricedown typeface or a lookalike; white letters with a dark outline
  - a pink-orange-purple sunset gradient with palms; a neon pink script "city" logo
  - the illustrated, ink-outlined panel-grid key art and its loading screens
  - restaged poses from their art
- **Characters:** from Vice City, Tommy Vercetti, Lance Vance, Ken Rosenberg, Sonny Forelli, Ricardo Diaz, Umberto Robina, Mercedes Cortez, Avery Carrington, Kent Paul, Phil Cassidy. From GTA VI, Jason Duval, Lucia Caminos, Cal Hampton, Boobie Ike, Dre'Quan Priest, Real Dimez, Raul Bautista, Brian Heder.
- **Character combinations:**
  - a paroled mobster sent south who loses money in an ambushed deal
  - a criminal couple on the run, framed in viral clips
  - a club owner who is also a music producer
  - a landlord who is a veteran smuggler
- **Places and businesses:**
  - the invented districts of Vice City and GTA VI (Ocean Beach, Vice Point, Starfish Island, Grassrivers, Port Gellhorn, the Keys of their state)
  - their clubs and businesses: Malibu Club, Pole Position, Jack of Hearts, The Vault
  - their parody brands: Seashark (their ski), Speedophile, Shitzu, Sprunk, Lifeinvader, Bleeter, Weazel, Pay 'n' Spray
  - their radio stations: Flash FM, V-Rock, Fever 105, Emotion 98.3, Wave 103, VCPR, and the GTA VI stations
- **Missions and plot spine:** an ambushed deal, then killing the boss and taking his mansion, a business empire, the best friend's betrayal, the mansion shootout. Also the GTA V torture mission "By the Book", and the GTA VI trailer's masked-couple store robbery.
- **On-screen language:** a GTA-style row of stars top right, "WASTED", "BUSTED", "Mission Passed! Respect +", and a GTA-style phone UI.

**Ours instead:**

| Theirs | Ours |
|---|---|
| Stars | Blue light bars and the bust gauge |
| WASTED / BUSTED | Pinched / Lost them / Cargo gone / Made it |
| Parody DJs and stations | An invented local morning show on an invented station (check real Miami call signs), a pit-lane podcast, original or royalty-free music |
| A couple on the run | A racer's season: the tour is the clock |
| Illustrated key art | Photoreal stills in our grade, racing typography |
| Sunset gradient | Teal, amber, checker black and white |
| A mansion empire | A slip, a shop on the river, a vendor boat |

**Overlaps already in the repo**, to rename for this game:

- **Vance**, the dock villain in street.js: highest priority, because he reads as Lance Vance.
- **Tommy**, the garage owner: Tommy plus Miami plus crime reads as Vercetti.
- **"By the book"**, the modal title of the Kowalski ending.
- Optionally **Sal**.

**Process rules:**

- Don't write design docs, mood boards or store copy as "like GTA". Describe our own pillars. In Capcom v. Data East, the court noted the defendant's design proposal mentioned Street Fighter II 22 times. This brief names those games only to fence them off.
- **Title:** keep "Holeshot" and add a subtitle with none of Vice, City, Grand, Theft, Auto or a Roman numeral (for example "Holeshot: Salt Season"). Run a USPTO search before committing.
- **"Jet Ski"** is a Kawasaki trademark: say "ski" or "PWC" in the UI and store copy.
- The real tour and its title sponsor (Pro Watercross, Road to Havasu) need a license, or an invented series name.
- The Yamaha and Monster logos on the green-black model still have to come off.
- Use no ripped assets, maps or code.
- This is not legal advice. Have a lawyer clear the title and the store listing before launch.

---

## 6. Content lines for writers and image prompts

### What works

| Theme | How to write it |
|---|---|
| **Crime** | Stakes, plans spoken in outline, consequences. Show who and why, never how. |
| **Violence** | Threat, then a cut, then the aftermath. Deaths are told or found. On the water, violence is rams, wipeouts and holed hulls. |
| **Drugs** | An economy, debt, habit, crash, raids. Call it "product" or use invented names. |
| **Language** | Profanity is fine and characterful. |
| **Choices** | Real trade-offs that are remembered. |
| **Romance** | Flirting, tension, a kiss, the door closes, the morning after. Consent is clear on the page. Romance characters are 25 or older. |
| **Nightlife** | Clubs as performance and atmosphere. Gambling is in-game money only. |
| **Satire** | Aim at types and systems with invented names: condo pre-sales in a flood zone, crypto yachts, med-spa and lawyer billboards, influencer boat parties, energy-drink "content", the race hype, the docuseries itself. |

### What stays out, and why

- **Explicit sex,** erotic chat, fetish content, and strip-club or lap-dance play. Barred by Anthropic's Usage Policy and Apple guideline 1.1.4, and a GTA signature anyway.
- **Sexualized photographs:** nudity, lingerie, suggestive poses, the camera lingering on bodies.
- **Anyone under 18 near crime, nightlife or romance,** and any age-ambiguous look.
- **Sexual violence,** including off screen as a plot device.
- **Gore in photographs:** wounds, blood pools, bodies in close-up.
- **Torture as play.** Killing police or bystanders as a rewarded action (Apple 1.1.2).
- **Real people:**
  - our real racers in any story, photo or live line
  - celebrities, officials, real criminals, "looks like X"
  - Florida §540.08 bars commercial use of a living person's likeness without consent ([Florida Senate](https://www.flsenate.gov/Laws/statutes/2025/540.08))
- **Real-world how-to:** weapons, making or cutting drugs, concealment, laundering steps, smuggling routes, defeating a ski's immobilizer, real police tactics.
- **Hate:** slurs, or a villain defined by ethnicity or religion.
- **Prostitution or trafficking** as something the player does. People are never cargo.
- **Self-harm methods,** and cashing in on recent real tragedies: no real recent hurricane, no real Miami shooting. Storms get invented names, checked against the real naming lists.

### Real-world lines for a real city

- **No community is the enemy.** Vice City's "kill the Haitians" line drew protests and a lawsuit in Miami, and Rockstar cut it ([NBC News](https://www.nbcnews.com/news/amp/wbna3694032), [WLRN](https://www.wlrn.org/arts-culture/2026-09-24/grand-theft-auto-miami-haitians-florida-lawsuit)). Apple 1.1.2 bars enemies that target only a race, culture, real government or real company.
- **The river's working freighter trade is not the crime.** Much of that trade is Haitian-owned and runs to Haiti, and scholarship argues that policing racialized it ([Cambridge](https://core-prod.cambridgecore.org/core/product/3F9C14348FF84D339875E85E9CCFE309/core-reader), [Marketplace](https://www.marketplace.org/2019/05/10/hidden-american-junk-economy-on-the-miami-river-haiti/)). Smuggling in our story is done by invented outfits with no community attached.
- **Every law agency is invented:** no Miami-Dade Police, Miami Beach Marine Patrol, Coast Guard, FWC, CBP or DEA, and no real badges or liveries.
- **Every business is invented:** no real hotel, club, marina, boat brand or energy drink.
- **Cayman's people are never the joke.** Aim the money satire at the visiting money.
- **Real landmarks appear unnamed** when crime happens there.

### Photo prompts (photoreal characters and cutscenes)

**Send the guard clause again.** Today `SRULES` in `netlify/lib/art.mts` (line 176) is only "Wide 16:9 frame.", and the content clause (`LEGACY_SCENE_SUFFIX`, line 177) only feeds the tag hash. It is never sent to the image model. The Miami catalog is new anyway, so append this to every portrait and scene prompt:

> Everyone in the picture is an invented adult (romance characters 25 or older), fully clothed, and nothing in it is sexual or suggestive. Not a real person and not a lookalike of anyone. No brand names, logos, license plates, police insignia or readable text other than a sign named here. Wide 16:9 frame.

**Never put in a prompt:**
- sexy, sultry, seductive, lingerie, nude, wet, curves, bikini close-up
- blood, gore, corpse, wound, dead body
- a real person's or celebrity's name; "in the style of" GTA or a living artist
- a real agency, hotel, club or brand name

**How to show things:**
- **Violence:** show the moment before and the aftermath. A muzzle flash lighting a wall, a cracked windshield, a holed hull, blue lights on wet concrete, shell casings, a covered shape far off. Weapons are holstered, on a table or half in frame. Never point one at the camera: the camera is the player (`EYES`).
- **Drugs and money:** wrapped bricks, duffels, a cash counter, a scale. No use, and no paraphernalia in use.
- **Nightlife:** performers framed as performance (light, motion, faces). Crowds at a distance.
- **Race and beach:** riders in race gear and vests; beach crowds as small distant figures.

**Real racers never go to the image model.**

**Budget and refusals.** Write prompts that pass on OpenAI's default moderation, and keep the give-up-after-three-failures rule. A new Miami catalog spends Netlify credits, so its size and timing are Dustin's call.

### Live lines (Claude, talk.mts)

**Keep:**
- the adult-cast rule and the Usage Policy rule
- the guard against players injecting instructions
- the clamps and rate limits
- the on-screen note that an AI writes the reply

**Add to the system prompt:**
- romance fades to black, and nothing sexual is described
- characters turn down requests for real methods in their own voice ("You want lessons, take a class")
- no slurs, real people or real businesses
- violence is threatened or told, never described in gory detail

**Add one exception to staying in character.** If a player seems to be in real distress, the server returns a fixed message with the US 988 crisis line instead of an AI reply, and logs that it fired without logging the text.

Don't loosen the prompt to chase a rival game. "R-rated cable drama" is the ceiling.

### Instead of X, write Y

| Instead of | Write |
|---|---|
| A sex scene | The door closes. Next panel: morning light, two cups, one of them yours. |
| Torture for information | A threat, a cut to black, then the answer comes from a ledger or a phone. |
| A gory shootout photo | A muzzle flash on a wall, then the empty dock, casings, blue lights. |
| How the product is made | "Teague doesn't say where it comes from. You don't ask." |
| How to steal a ski | "Junior has it running before you finish the question." |
| How the sabotage was done | An insert shot of the cut line; Ollie's face reading it. |
| A villain who uses slurs | Contempt shown in what he does: the buyout letter, the slip he takes, the notebook. |
| Killing the patrol | Shaking them, a bribe, the billboard lawyer, a respray. |
| A strip club | A supper club or dance club: the performance, the door, the owner's deals. |
| A real racer in a crime plot | An invented rival with an invented team. |
| A recent real hurricane | An invented storm with its own name. |

### Checks to automate (in the style of `REALPLACE` in `tools/lines-check.mjs`)

- **`GTANAME`:** every name in section 5, in lines, cast, `scenes.json` and the art prompts.
- **`PROMPTBAN`:** the sexual, gore and real-person words above, in any prompt.
- **`REALPEOPLE`:** the names in `RACERS` anywhere outside the racing code.
- **`REALAGENCY`:** Miami-Dade, Coast Guard, FWC, CBP, DEA and the like, in lines and prompts.

---

## 7. Basis and gaps

**Checked:**
- two research reports (genre craft; the fence and content lines)
- new searches: the old Miami stadium, the stilt houses, the speedboat street, the river trade, sandbar enforcement, the 2026 boat show and the 2026 tour stops
- the repo, read only: getaway.js, the `CHASE_` constants, `lawFor`, `bigScore`, `clip`/`post`, `SPON`, `PAD`, `hudOverlay`, `SRULES` and `EYES` in art.mts

**Not checked:**
- I opened no source pages. Everything rests on search summaries.
- **The 2026 tour is incomplete:**
  - rounds 3 and 4 are unknown
  - the New York venue and date are unconfirmed
  - sources disagree on how many stops there are
- Facts marked *(gk)* are general knowledge and unverified.
- Every name is a working name.
- No mechanic here has been built or played.
- This is not legal advice.

**For the main session:**
- The repo's latest commits (`ca4d490`, `de2920b`) replaced the city with "The Velvet Mile", a Las Vegas edition, and `WORLD` in art.mts is now greater Las Vegas. CLAUDE.md still describes the New Orleans city. Check which city is current before mapping this brief onto code.
- The getaway job is a 7×5 turn-based grid drive (getaway.js), not a real-time drive. Moves 7 and 15 assume that.

---

## Sources

**Genre craft and wanted systems**
- GTA Chinatown Wars (wreck a car, drop a star): https://en.wikipedia.org/wiki/Grand_Theft_Auto:_Chinatown_Wars
- Need for Speed: Most Wanted (pursuit, bounty, the Blacklist): https://en.wikipedia.org/wiki/Need_for_Speed:_Most_Wanted_(2005_video_game)
- Scarface: The World Is Yours (dirty and clean money): https://en.wikipedia.org/wiki/Scarface:_The_World_Is_Yours
- Mafia III underboss loyalty: https://kotaku.com/mafia-iii-promises-an-open-world-that-you-can-actually-1782839184
- Telltale and remembered choices: https://www.gameinformer.com/b/features/archive/2015/02/03/why-your-choices-dont-matter-in-telltale-games.aspx
- Yakuza tone quotas: https://ungeek.ph/2023/07/rgg-studio-had-no-idea-like-a-dragon-side-stories-were-seen-as-silly-outside-japan
- La Jetée as a photo-roman: https://www.criterion.com/current/posts/485-la-jetee-unchained-melody

**Miami's water and history**
- Haulover Cut patrolled for drug boats: https://www.miaminewtimes.com/news/miami-see-it-like-a-drug-dealer-6338889/
- Miami Marine Stadium: https://en.wikipedia.org/wiki/Miami_Marine_Stadium and https://www.wlrn.org/government-politics/2026-08-17/miami-to-decide-fate-of-stunning-stadium-where-speedboats-raced-and-jimmy-buffett-played and https://www.si.com/more-sports/2021/02/19/miami-marine-stadium-revival
- The stilt houses: https://www.nps.gov/bisc/historyculture/stiltsville.htm and https://en.wikipedia.org/wiki/Stiltsville
- The speedboat street: https://boatingmag.com/tales-from-thunderboat-row/ and https://www.boats.com/on-the-water/the-high-octane-world-of-offshore-powerboating/
- The Miami River freighter trade: https://core-prod.cambridgecore.org/core/product/3F9C14348FF84D339875E85E9CCFE309/core-reader and https://www.marketplace.org/2019/05/10/hidden-american-junk-economy-on-the-miami-river-haiti/
- Sandbar and holiday enforcement: https://www.cbsnews.com/miami/news/boaters-see-increased-law-enforcement-presence-for-labor-day/ and https://www.nbcmiami.com/news/local/law-enforcement-out-in-full-force-on-waters-over-holiday-weekend/2045813/ and https://www.cbsnews.com/miami/news/biscayne-bay-noise-parties
- Unlicensed ski rentals: https://www.nbcmiami.com/news/local/illegal-jet-ski-operations-in-south-florida/30106/?amp=1
- 2026 boat show dates: https://iyc.com/miami-international-boat-show-2026/ and https://www.miamiandbeaches.com/event/discover-boating-miami-international-boat-show/148

**2026 tour**
- https://www.golakehavasu.com/events/pro-watercross-usa-road-to-havasu/
- https://visitsebring.com/?p=25127 and https://visitsebring.com/?p=25393
- https://watercraftjournal.com/?p=118435 and https://watercraftjournal.com/?p=117266

**Fence and law**
- Capcom v. Data East: https://en.wikipedia.org/wiki/Capcom_U.S.A._Inc._v._Data_East_Corp.
- Tetris v. Xio: https://en.wikipedia.org/wiki/Tetris_Holding,_LLC_v._Xio_Interactive,_Inc.
- Vice City Subs opposition: https://gameranx.com/updates/id/561497/article/grand-theft-auto-vice-city-owners-take-two-blocked-a-trademark-application-for-vice-city-subs/
- Florida §540.08: https://www.flsenate.gov/Laws/statutes/2025/540.08
- The Vice City Haitian case: https://www.nbcnews.com/news/amp/wbna3694032 and https://www.wlrn.org/arts-culture/2026-09-24/grand-theft-auto-miami-haitians-florida-lawsuit
- Pricedown: https://fontsinuse.com/typefaces/26157/Pricedown
- Seashark: https://gta.wiki/w/Seashark
- Jet Ski trademark: https://trademarks.justia.com/734/61/jet-73461685.html

**Policy**
- Anthropic Usage Policy: https://www.anthropic.com/legal/aup
- Apple App Review Guidelines: https://developer.apple.com/app-store/review/guidelines/
- OpenAI Usage Policies: https://openai.com/policies/usage-policies/revisions/2025-10-29/
- ESRB ratings guide: https://www.esrb.org/ratings-guide/
