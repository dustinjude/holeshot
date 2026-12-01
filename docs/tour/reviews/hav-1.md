Head writer's review of Havasu at e70a880 (city, people, street, runs, earl, dutch, maribel, tamsin). Same process as before. Your two internal reviews (f8de829) may already have fixed some of these: check each against your current head, skip what's done, apply the rest, push, and message me the hash.

MY CALLS:
- #1: add "run":"hav_r_bag" to tamsin_lights' choice, so it means "Ride, with Tamsin cutting the lights". I'm asking the engine to make sure the card is in hand before the run's tiles are built.
- #2: route (a). Drop the edge from dutch_hour: the engine applies "the Havasu wind" (+0.005, moto 4) from hav_wind_known. If dutch_hour stays as flavour, move it to the wd7 morning seam (ask the engine for the right ev) with no edge.
- #3: reword the refusal to fit the POV panel ("Unstrap the bag and hand it back", as given).
- #4: gate "leave the bag" on need {side:["boyd","teo","default"]}. hav_bag_left goes to the endings writer as "free and clean, in debt"; I'll register it.
- #5: keep your three cards. I'm asking the engine for a rule: hav_card_walk and hav_card_lights are bag-run tiles only (not shown before the final), and hav_card_hose counts only for the Brito and Kerr sting, paying nothing on the boyd or teo sides. I'll add them to bible 2.8 and 7.2.
- #8: hav_kip fixed at R9 wd5 e as the hospitality scene; earl_letter at wd 4.
- #19: yes. The player finished fourth here last October (the opening's flashback), so locals who were here greet a returning wildcard, not a stranger.
- #31: Maribel must not say "boss" (Rory's) and must not say "captain" either: Boyd calls the player "Captain". Use "skipper", which ramp staff say to boat owners. Same idea: "skipper" until she likes you.
- Everything else: apply as given.

THE FINDINGS:

#### LENS fidelity kept 18 nits 6
1. [must] tamsin.json :: beat hav_bag (host, R9 wd5 n) + part tamsin_lights.ch[0] "When the boat turns."
   P: A part's choice joins the host's single choice set (tech 2.6). The player sees three options: Ride, Leave the bag, "When the boat turns." Only "Ride" carries run:hav_r_bag. A player with Tamsin's trust at 60+ who picks Tamsin's line sets hav_lights and gets hav_card_lights, but the bag run never starts. That skips the season's set piece, and the freedom axis decided there (bible 5.8) gets no result.
   F: Add "run": "hav_r_bag" to tamsin_lights.ch[0].fx, so the choice means 'Ride, with Tamsin killing the lights'. Ask the engine to confirm that a card given in the same fx as run is in hand when the run's tiles are built. If it isn't, grant hav_card_lights before the choice (e.g. on reaching the part) and keep only the run on the choice.

2. [must] dutch.json :: beat dutch_hour (ev:"pre", R9 wd 7, slot m)
   P: Havasu has no `pre` seam. tour.json weeks.havasu makes 6m moto3 and 7m morning, and GDD 4.5 folds the pre-race panel into moto 3 on Saturday. A wd7 ev:"pre" beat has no seam to dispatch it, so the edge turn +0.005 never applies. That edge is bible 5.8's whole payoff for hav_wind (hav_wind_known: setup +0.005 in moto 4). tech 4.9 also lists 'the Havasu wind' as an engine edge-sheet source, so if the engine reads hav_wind_known itself, this beat would count the edge twice.
   F: Pick one route. (a) Delete the edge from dutch_hour, or delete the beat, and have the engine apply 'the Havasu wind' (+0.005, moto 4 only) from hav_wind_known: write that in the notes for the engine. (b) Make dutch_hour ev:"am", wd 7, and get the engine to confirm it plays before moto4 and that the edge-sheet item does not also fire. Keep the 'Keep the glass setup' choice only under (b).

3. [should] tamsin.json :: beat hav_bag, ch[1] "Leave the bag on the bench" vs scene[2] (pov)
   P: Continuity. Panel 3's shot is the player's POV on the ski with 'a dark duffel strapped down on the hood'. The refusal then says to leave the bag 'on the bench', the houseboat bench from panel 2, and its r says 'You walk off the dock'. At that point the player is on the water with the bag already strapped down.
   F: Reword the choice to fit panel 3: "Unstrap the bag and hand it back", with r "You pass it up onto Boyd's deck and idle away empty. Nobody says a word. That's worse." Or put panel 2 last, so the choice comes while the bag is still on Boyd's bench, and change 'walk off the dock' to fit.

4. [should] tamsin.json :: beat hav_bag, ch[1] (flag hav_bag_left, debt boyd +20000)
   P: The refusal reaches no ending. bible 5.8 says the freedom axis is decided at hav_bag, and 6.1's freedom outcomes all key on the run or the side. hav_bag_left is read only by one Tamsin greeting (stage 2 cold), and that greeting can only play in the wd6 Night slot. The choice also contradicts the side it is offered under. Under side none (take the bag and vanish) it cancels the Gone ending with no consequence. Under brito or kerr it kills the sting or the wire, and the only cost is $20,000 owed to the man who is about to fall.
   F: Gate the choice with "need": {"side": ["boyd", "teo", "default"]}, or drop it. If it stays, add hav_bag_left to bible 7.2 as read by C14's ending frames, so the freedom axis has an outcome for it (e.g. 'Free and clean, in debt').

5. [should] earl.json, maribel.json, tamsin.json :: hav_vintage.ch[1] card hav_card_walk; hav_flag_camille/nico.ch[0] card hav_card_hose; tamsin_lights.ch[0] card hav_card_lights
   P: Bible 5.8 says 'The card at Havasu: none', 2.8 says each town leaves one card, and lessons.md #10 says one card per town. pack-check's own comment says the finale town gives no card. These three ids are not in bible 7.2's card registry. hav_card_hose also contradicts the story under 2.8's rules: with side boyd or teo, an evidence card pays +$25,000 to your cut, so telling a mussel inspector the truth about Boyd's man would earn money from Boyd's own side. 2.8 also shows cards again 'before the final', so the two ally cards meant for the bag run would come up as tiles there too.
   F: Get the head writer's sign-off and have the head writer add the three ids to bible 7.2 and 2.8, with each card's effect limited to hav_r_bag. Mark hav_card_hose as giving no money with side boyd or teo (or turn it into a flag that only Brito's and Kerr's sting reads). Until then, write their effects as flags (hav_walk, hav_lights, hav_hose_told) and list them for the engine to read in law.js.

6. [should] dutch.json :: beat dutch_line, ch[2] need {t:60} (sets hav_dutch_sea)
   P: The choice can never be reached. Dutch's rows (guideboat 5-14; coppercove 13-18 on wd 4/6/7) leave only two free slots with him: wd2 a and wd3 m. The others are seams (1m arrive, 1a ride, 2m dawn, 3a turn, 4m duel, 4a crown, 5m/5a, 6m/6a, 7m/7a). By wd3 m his trust is at most 50 + 6 (hav_wind 'Write it on your wrist') = 56. So hav_dutch_sea is never set, and his trust-70 reveal (bible: never been to the sea), its greetings and its epi card are dead.
   F: Lower it to "need": {"t": 55}, reachable after hav_wind's honest choice. Or move the reveal into hav_wind's ch[0] as a `then` panel. Also consider a fill row for Dutch in a free slot (e.g. ["coppercove",18,22,{"wd":[1,3]}]), so his chats are reachable at all.

7. [should] tamsin.json :: var group hav_between (hav_between_pod, catch-all hav_between_any), ev between R9 wd6 a
   P: The `between` seam plays one scene: a pack beat due here, 'otherwise one visitor' (a partner, a fling, a rival after contact, the burner; GDD 4.5, tech 4.9). A var group that ends in a catch-all always plays, so at Havasu the visitor can never come. That includes rivals after contact in moto 3, the most important pits visit of the season. The bible names no Havasu between beat.
   F: Delete hav_between_any and drop var/pri from hav_between_pod, leaving it a standalone ev:"between" beat with when {m1:{px:3}}. The engine's visitor then plays on every other result.

8. [should] tamsin.json, earl.json :: beat hav_kip (R9 wd5 e, at coppercove, not fixed); earl_letter wd [4,5] e
   P: wd5 Evening is the engine's fixed `hosp` seam (tour.json weeks.havasu 5e; bible 5.8 bolds 'Sponsor hospitality (Tamsin's party; the founder)'). A beat offered by `at` in a seam slot may never be shown. Then Kip is never met and hav_kip_photo is never set. For the same reason, earl_letter's wd5 offer competes with a slot the player does not get to spend.
   F: Make hav_kip "fixed": true at R9 wd5 e (the same pattern as nour_hosp, which fills R1's 5e hosp) so it plays as the hospitality scene, and narrow earl_letter to "wd": 4.

9. [should] maribel.json :: beat hav_decon scene[1] say "You've got a puddle of Miami in here."
   P: If the vote failed (mia_vote_fail), the home round ran at St. Pete (GDD 4.5, bible 4.20), so the ski's last water was not Miami's.
   F: Say "You've got a puddle of Florida in here.", which fits both venues, or add a v on mia_vote_fail.

10. [should] earl.json :: chats earl_c_dutch: line "Thirty years of Dutch..." vs opts[1].r "Dutch towed Earl in, in '83."
   P: The chat contradicts itself. Meeting in '83 makes it 44 years by Oct 2027. Earl's own '82 and '86 dates and Dutch's 'since the pits were dirt' agree with '83, not thirty years.
   F: Line: "Forty-four years of Dutch. Maybe nine hundred words out of him. All good ones." (or "Forty-odd years...").

11. [should] dutch.json :: epi[0] card.lines[0] "Dutch drove to the sea again in spring."; epi[1] x "A text in March: ..."
   P: The epilogue is Noche Buena, Fri 24 Dec 2027 (bible 6.3), ten weeks after Havasu. Spring and March 2028 have not happened yet when these cards are shown.
   F: Set both before Christmas: "Dutch drove to the sea again in November." and x "A text in November: \"Wind came at two-fifteen today. Thought you'd want to know.\""

12. [should] maribel.json :: greet.1.cold[0] "Still sore from the first day. You argued with my clipboard."
   P: A plain, ungated line assumes the player chose Argue in hav_decon. A player who took the hot-water wash gets told they argued. The same pool already has the gated version on hav_argued.
   F: Make it {"x": "...", "when": {"flag": "hav_argued"}}, or replace the plain line with one that fits any history, e.g. "Clipboard says you're fine. My face says we'll see."

13. [should] tamsin.json, dutch.json, maribel.json :: tamsin greet.3.down[1] "I'll be fine by Sunday."; tamsin greet.-1.down[0] "...not even noon"; dutch greet flat pools (-1 "Huh. Morning.", 0 "Morning.", 1 "Morning. Or near enough.", 2 "Morning. Coffee's black...", 3 "Morning. Sit where you sat last time."); maribel greet.0.up[0] "Morning, boss!..."
   P: Lessons.md #11: greetings play on any day and slot. Tamsin's line names a day and is wrong on Sunday. Dutch is met at 13:00 (wd2 a, the hav_wind slot). Maribel and Tamsin are met in Evening and Night slots too.
   F: Tamsin: "I'll be fine by next week." Gate the time-of-day lines with {"x": ..., "when": {"slot": "m"}} and keep a plain line in each pool, or reword: Dutch "Huh. You." / "There you are.", Maribel "Hey, boss! Drain plug out? Good.", Tamsin "I'm all out of nice and the day's not done."

14. [should] earl.json, dutch.json, tamsin.json, maribel.json :: earl_c_season opts[2].r and dutch_c_you opts[1].r; greetings, reacts and race lines listed in the fix
   P: Lessons.md #18: two people never share a line, and near-twins count. Shared here: "Smart woman" (Earl and Dutch, both in a chat with the same ask, 'Let him ask about your season'); "Not today" (Earl greet.-1.down[0], Dutch joke.down[0], Tamsin joke.down[0], Maribel joke.down[0]); "...tired... The good kind, mostly." (Earl greet.3.down[2], Tamsin greet.2.down[0]); "The lake's not going anywhere" (Earl greet.1.flat[0], Dutch race.crash[1]); "Hand me that... No, the other one" (Earl greet.1.up[3], Dutch greet.0.flat[1], Maribel greet.0.flat[3] 'No, the other cone'); "Sit. Don't talk." (Dutch greet.1.down[2], Tamsin greet.2.down[2]); "Sit. Breathe." (Dutch race.crash[1], Tamsin race.dnf[2]).
   F: Keep each phrase for one owner and rewrite the other copies in that person's own voice. Dutch's chat r: "Dutch nods. 'She's seen the sea. Sensible.'". Dutch's ask: "Let him ask where you've been". Dutch's joke.down: "Fish aren't laughing either.". Tamsin's 2.down: "Running on fumes and sunscreen.". Dutch's crash: "Breathe. The boat's right here.". Dutch's 0.flat: "Net's by your foot. Pass it."

15. [should] tamsin.json :: hav_bag scene[2].v[0] (side brito) "...Just ride, {mynum}."
   P: Lessons.md #4: Brito's voice rule (bible 4.15) is that she calls you by your hull ('Blue-and-yellow.'), never by number.
   F: Drop the address: cap "Brito, in your ear: \"He takes the bag, we take him. Just ride.\"" (still tagged run, no {me}).

16. [should] city.json :: press.win[0] "{me} wins at {town}. The season ends on top."; press.win[2] "A privateer wins the finale at {town}."
   P: Lessons.md #13: a result line must fit every result. Winning the round's weekend does not mean you are champion, so 'ends on top' can be false. With tr_northwake you ride the factory ski and are not a privateer. Press pools have no `when` to gate either line.
   F: "{me} wins the last round of the year at {town}." and "{town}'s finale goes to {me}."

17. [should] street.json :: hav_st_lighthouse scene[0].shot "a knee-high white-and-red replica lighthouse"
   P: Lessons.md #5: Lake Havasu's replica lighthouses are built to one-third scale and stand several metres tall, not knee-high. The picture is made from the shot, so the error will show in the photograph.
   F: "Rory crouches at the base of a small white-and-red replica lighthouse, a few times his height, on the rocky shore by the channel, grinning toward the camera, hard afternoon light." Keep Rory's line about the little door.

18. [should] maribel.json :: maribel.know[0] and chat maribel_c_river (her father's bait shop below the dam)
   P: The invented backstory repeats Brito's trust-30 reveal (bible 4.15: 'her father ran a bait shop on the Miami River'). Brito is in the R9 crew. Two law-side women with clipboard and polo in the same week, each with a bait-shop father, read as the same character.
   F: Give Maribel another river childhood, e.g. her father's fuel dock below the dam. Change know[0], the chat line ("My dad's fuel dock below the dam...") and opts[0].r ("Gone. The river's lower now than the pumps were tall.").

#### LENS writing kept 22 nits 2
19. [must] tamsin.json :: greet.0.up[0], [1], [2] (also maribel.json greet.0.up[1], [2])
   P: The GDD 2 cold open, 'Last October', puts the player in these pits a year ago: a wildcard who finished fourth in the world. notes/hav.md says so too. Tamsin has run Copper Cove for eleven years, but she greets the player as a stranger ('New face!', 'You found us.', 'Hydrate, rookie.'). Maribel inspects every hull, yet says 'New hull on my lake' and 'Welcome to Havasu.' A returning fourth-place finisher gets called a rookie.
   F: Tamsin 0 up: 'Fourth place, back for more! Water's free, shade's first come.' / 'You came back. Most wildcards don't. Sand still gets in everything.' / 'Hydrate. Fourth in the world doesn't impress the sun.' Maribel 0 up: 'You came through my line last October. Clean. Let's keep the streak.' / 'Back at Havasu. Everything that floats still comes through me.'

20. [must] earl.json :: chats earl_c_dutch .line
   P: 'Thirty years of Dutch.' The reply in the same chat says Dutch towed Earl in in '83, which is 44 years ago. Dutch's own chat also says Earl has come 'since the pits were dirt' ('82). The numbers contradict each other inside one conversation.
   F: 'Forty-some years of Dutch. Maybe nine hundred words out of him. All good ones.' (78 chars)

21. [must] tamsin.json :: greet.3.down[1]
   P: 'I'll be fine by Sunday.' names a day in a greeting (lesson 11). It plays on Sunday too, and the race and the End of the Dock are on Sunday.
   F: 'I'm fine. I'm not fine. I'll be fine when the last trailer leaves.'

22. [must] dutch.json :: greet.-1.flat[0], 0.up[0], 0.flat[0], 0.down[0], 2.flat[0], 3.up[3], 3.flat[0], 3.flat[4]
   P: Dutch's rows are guideboat 05-14 and coppercove 13-18, so every pool also plays at the 13:00 anchor. 'Huh. Morning.', 'Morning.', 'Morning. Coffee's black.', 'Morning. Sit where you sat last time.' and 'Good morning for it' are then wrong, and so are 'Find shade by noon' and 'Means heat by noon' (lesson 31). 'Glass this morning. You missed it.' is wrong at 08:00, because Dutch himself says glass lasts till noon. Five flat pools also open with 'Morning' (lesson 33).
   F: Gate 'Huh. Morning.', 'Good morning for it...', 'Heat's coming. Find shade by noon.', 'Mountains are close today. Means heat by noon.' and 'Glass this morning...' on the Morning slot (or Afternoon for the last). Rewrite the rest to fit any hour: 0 flat 'You need the boat or the shade?'; 2 flat 'Coffee's black. It's the only kind.'; 3 flat 'Sit where you sat last time.' Keep 'Morning. Or near enough.' as the one 'Morning' that also reads as a dry joke at 13:00.

23. [should] maribel.json :: maribel greet.0.up[0], greet.1.down[1]; tamsin greet.-1.down[0]; earl greet.2.cold[1]
   P: Some greetings fit only one time of day, but their pools play at others (lesson 31). Maribel's rows cover 08, 13, 18 and, on wd4, 22: 'Morning, boss!' plays at night, and 'Twelve hours in a sun hat' plays at 08:00. Tamsin's '...and it's not even noon' plays at 13:00, 18:00 and 22:00. Earl's 'Pretty sunset coming later' plays at 18:00, after an early-October Havasu sunset.
   F: Maribel: 'Hey, captain! Drain plug out? Good. We'll get along.' Gate 'Twelve hours in a sun hat...' on the Evening slot. Tamsin: 'I ran out of nice an hour ago. Not today.' Earl: 'Dock's nice at sundown. You'll want to see it once.'

24. [must] maribel.json :: greet.1.cold[0]; greet.0.cold[0]
   P: 'Still sore from the first day. You argued with my clipboard.' has no gate, so a player who took the wash hears it too. The next line in the same pool is already gated on hav_argued (lessons 13 and 35). 'That puddle in your hull is a federal conversation' plays all week, after the wash or the argument has dealt with the puddle.
   F: 1 cold[0]: 'I'll inspect you. I don't have to chat with you.' 0 cold[0]: gate it on {flag: hav_argued} and reword it: 'That puddle you argued about? Still a federal conversation.'

25. [must] maribel.json :: beats hav_flag_camille and hav_flag_nico, scene[0].cap and ch[0]
   P: The first choice, 'Tell her: Boyd's man, with a hose', is the reveal, but no panel ever says the player saw anything. Panel 3 only asks 'What did you see?' The player can't tell which option is the truth or know that Boyd's man was there (lesson 12). Panel 1's caption is also stage-direction fragments (lesson 20).
   F: hav_flag_camille scene[0].cap: 'Camille's ski drains under the floodlights. You saw who held the hose.' hav_flag_nico scene[0].cap: 'Nico's ski drains under the floodlights. You saw who held the hose.' A caption change doesn't remake the picture.

26. [must] tamsin.json :: beats hav_bag scene[2] (pov) .shot, ch[1].t and ch[1].r
   P: The panel just before the choices shows the duffel 'strapped down on the hood'. The refusal choice then reads 'Leave the bag on the bench', and its reply says 'You walk off the dock'. You are astride the ski with the bag on it, and the only bench in the scene is on Boyd's houseboat. A duffel on the hood also shows more of the player's ski than bare handlebars (lesson 24).
   F: POV shot: 'Bare handlebars at the dark edge of the channel at night, a dark duffel on a dock bench beside them, the lit stone bridge ahead.' Keep the choice 'Leave the bag on the bench'. r: 'You idle away from the dock. Behind you, nobody says a word. That's worse.'

27. [must] tamsin.json :: Greeting near-twins across the pack (tamsin, maribel, dutch, earl)
   P: Lesson 18: two people never share a line. Pairs found: 'The good kind, mostly.' (earl 3.down[2] / tamsin 2.down[0]); 'I like you. That's why this one stings / I'm this annoyed.' (maribel 3.cold[0] / tamsin 2.cold[0]); 'Say what you came to say' (dutch 2.cold[0] / maribel 1.cold[2]); 'I'm still deciding.' (dutch -1.up[1] / maribel 2.cold[0]); 'I saved you the good chair / a chair in the shade / the shade' (earl 1.up[0] / tamsin 2.up[1] / maribel 2.up[2]); 'Sit... Don't talk' (dutch 1.down[2] / tamsin 2.down[2] / maribel 2.down[2]); 'Hand me that X. No, the other one.' (earl 1.up[3] / dutch 0.flat[1]); 'You're my favourite part / the best part of the week. Don't tell X.' (maribel 3.up[1] / tamsin 3.down[0]); 'my favo(u)rite racer' (earl 3.up[2] / maribel 1.up[1]).
   F: Keep Earl's and Dutch's versions, and change the others. Tamsin: 2.down[0] 'Tired. Hand me a sandwich and twenty minutes.'; 2.cold[0] keep; 2.up[1] 'My favourite problem! Sit, before somebody's trailer needs me.'; 2.down[2] 'Stand here a second. Pretend we're talking about parking.'; 3.down[0] 'Long week. You're the best part of it, and I'm too tired to lie.' Maribel: 3.cold[0] 'You were my clean hull. Don't make me take that back.'; 1.cold[2] 'Clipboard's open. Talk.'; 2.cold[0] 'I had you down as one of the good ones. In pen. Don't make me find an eraser.'; 2.up[2] 'Hey, you! Pull up a bucket. Best seat on the line.'; 2.down[2] 'Sit with me. Tell me something that isn't a hull.'; 1.up[1] 'My cleanest racer this week, and the competition's not great.' Dutch 0.flat[1], gated at guideboat: 'Net's under the seat. Don't step on the rods getting it.'

28. [must] dutch.json :: chats dutch_c_you .ask and opts[1].r; earl.json chats earl_c_season .line
   P: Earl and Dutch share a line: Earl's reply is '"Smart woman," Earl says.' and Dutch's is 'Smart woman, Dutch says.' Both are about the grandmother (lesson 18). Their menu text is also identical: 'Let him ask about your season.' Earl's line also has him knowing about the grandmother at stage 0, with nobody named as the source.
   F: dutch_c_you ask: 'Let Dutch ask about the sea'. opts[1].r: 'Dutch nods. "Can't blame her."' (This hints at his fear of the sea without spoiling it.) earl_c_season line: 'Last weekend of the year. Who's back home pacing the kitchen for you?'

29. [must] tamsin.json :: react.joke.up/flat/down in all four files
   P: The joke reactions are near-twins (lesson 18, whose own example is 'Not today.'). In joke.down, 8 of 12 lines are 'not today / save it / laugh tomorrow': Earl 'Save it for me', 'Maybe tomorrow I laugh'; Dutch 'Not today.', 'Save it for the pits.'; Maribel 'Not today. Tomorrow I'll laugh twice.', 'Save it for when I'm off shift.'; Tamsin 'Not today, hon. Save it.', 'I'll laugh tomorrow.' In joke.flat, all four put the laugh off ('I'll laugh later...', 'when the line's shorter', 'at the debrief'). In joke.up, three are 'Ha! (Oh,) that's going in/on X.' Tamsin's 'Tell Earl. He'll laugh for a week.' also echoes Dutch's 'Earl would laugh at that.'
   F: Keep Dutch's 'Not today.', 'I'll laugh later. In the truck.' and Earl's 'Story number four'. Earl down[0]: 'Joanie had a laugh like a screen door. I'm missing it today.' Earl flat[1]: 'Heh. That one's going in the glove box with the good stuff.' Dutch down[2]: 'Fish heard that. Fish left.' Maribel down[0], [1]: 'Not on my line, captain. Lines are for working.' / 'Mm. I'm logging that as an attempt.'; flat[1]: 'That one needs a second inspection.'; up[0]: 'Okay, that one's getting told at shift change. With credit. Maybe.' Tamsin down[0], [1]: 'Hon, I love you, and no.' / 'Put it in writing. I'll read it when the generators stop.'; flat[0]: 'Cute. I've heard worse on channel two. Today.'; flat[2]: 'Funny. I'm putting it on the PA at lunch.'; up[0]: 'Ha! Base, did you get that? Base didn't get that.'

30. [must] maribel.json :: react.listen.up/flat/down in all four files; tamsin greet.1.up[2]
   P: In listen.down, all four open 'I hear you' ('I hear you. I do.' / 'I hear you.' / 'I hear you. The lake hears you too.' / 'I hear you. Really.'). In listen.flat, all four say 'I'm listening', and Earl's and Tamsin's both begin 'Mm-hm. I'm listening.' In listen.up and flat, 'And then what?' / 'Then what?' / 'Then?' repeat across Earl, Maribel and Tamsin. Tamsin's 'Base, hold.' is in both greet.1.up and listen.up, so it repeats within the same visit (lesson 19).
   F: Keep Dutch's 'I hear you.' and 'I'm listening. Fish aren't.' Earl down[1]: 'Long as it takes. I've got a cooler and no plans.'; flat[0]: 'Mm-hm. The ears are old, but they work.' Maribel down[1]: 'Mm. River taught me to shut up and listen. Go on.'; flat[1]: 'Keep talking. I can check a drain plug and listen.'; flat[2]: 'Okay, okay. Back up. Who said what?' Tamsin down[2]: 'Keep going. Base can find somebody else to yell at.'; flat[0]: 'One ear's yours. It's the good one.'; up[0]: 'No! Shut up. I mean go on. Go on.'; greet.1.up[2]: 'Hold your damn horses, base. I'm talking to someone who listens.'

31. [must] maribel.json :: Every Maribel 'boss' (greet.0.up[0], 0.flat[2], 0.down[2], 1.flat[0], 1.cold[2], 3.up[2]; react.listen.flat[0], react.joke.flat[2]; race.back[0]; hav_decon scene[1].say; hav_flag_* scene[2].say; maribel_c_river opts[2].r); greet.3.down[2]; people.json maribel.v
   P: 'Boss' is Rory's address for the player (bible 3.3: 'Calls you "boss"'). Lesson 33: a catchphrase belongs to one person. In hav_decon Maribel says 'boss' with Rory in the same scene. Her 3.down 'I'm tired, friend.' also borrows Earl's signature 'friend'.
   F: In people.json: 'calls everyone "captain" until she likes them'. Swap every Maribel 'boss' for 'captain', which is how ramp staff address boat owners: 'Clean, drain, dry, captain. You've got a puddle of Miami in here.'; 'Hey, captain. No. Not captain. You're past captain now.'; 'There's no badge, captain. Just a hat.' 3.down[2]: 'I'm tired. Talk to me about anything but boats.'

32. [must] tamsin.json :: chats tamsin_c_season opts[0].r; greet.3.up[2]; react.listen.flat[0]
   P: tamsin_slip's payoff is that she turns both radios off, which 'in eleven years, nobody's seen her do it.' Her stage 3 greeting makes it routine ('Both radios off. That's how you know I mean it.'), and 'Both ears, no radios' does the same (lesson 3). The chat reply 'Tamsin listens with both radios turned down. That's twice this week.' assumes tamsin_slip played first. It is an optional wd1-3 offer, so the line can play before it or without it (lesson 35).
   F: c_season r: 'Tamsin turns one radio down. Only one. From Tamsin, that's a hug.' greet.3.up[2]: 'One radio off. For you, that's a lot. Hi.' listen.flat[0]: see the listen finding. Keep both radios going off only in tamsin_slip and in tamsin_lights' reply.

33. [must] maribel.json :: hav_decon scene[1].shot, scene[2].shot and who
   P: Panel 2 makes the player's own ski the subject ('crouches at the stern of a race ski on its trailer... open hull drain'), and panel 3 aims the wand 'at the trailer' that carries it (lesson 24). Panel 3 also puts Rory at your trailer, which is wrong on the rory_northwake route: Rory went to Camille's crew after Győr.
   F: Panel 2 shot: 'Maribel crouches beside a trailer wheel in hard morning sun, holding up two dripping fingers toward the camera, mouth set.' Panel 3 shot: 'Maribel holds a steaming hose wand in the hot-water wash bay in morning sun, clipboard under one arm, eyebrows raised.' who: [["maribel","flat"]].

34. [should] earl.json :: race.dnf[0], race.dnf[2]; dutch.json beats dutch_hour ch[0].r
   P: 'Let Rory look.', 'Rory'll find it. Rory always finds it.' and 'Rory pulls the trim for chop' assume Rory is your crew. With rory_northwake (bible 3.3 #8: he goes to Camille's crew after Győr), he is Camille's crew chief at Havasu (lesson 13: a line must fit every route).
   F: Earl dnf[0]: 'I've got the stern, friend. Let your crew look. Nobody's in a hurry.' dnf[2]: 'Come sit on the cooler. Whatever broke, it'll keep.' dutch_hour r: 'You set the trim for chop. The glass outside doesn't believe it.'

35. [should] tamsin.json :: race bands across all four files
   P: The race reactions repeat across people in the same band. pts: three open 'Solid' (Earl 'Solid ride.', Maribel 'Solid. You finished...', Tamsin 'Solid. You came back...'). back: Earl's and Tamsin's both open 'Rough one.', and Maribel 'Head up.' / Tamsin 'Hold your head up'. dnf: Maribel and Tamsin both end 'Are you all right?' Dutch's crash and Tamsin's dnf share 'before the rescue boat' and 'Sit. Breathe.' Tamsin's dnf[0] and crash[0] are nearly the same line. Maribel's 'Next one's yours' (back[0]) doesn't make sense after a race.
   F: Earl pts[1]: 'Good ride. Next year you'll know the wind by its first name.' Maribel pts[0]: 'You finished, you're dry, you're fine. On this lake that's a good day.'; back[0]: 'Can't talk, captain. Forty hulls in line. Find me at break.'; back[2]: '...Shoulders back.'; dnf[1]: 'Hulls break. People don't get to. You hear me?' Tamsin back[0]: 'Not your day. Sandwich?'; dnf[1]: 'Channel two said "rider down." I've aged a year. Talk to me.'; crash[0]: 'I'm not crying, the radio's crying. Sit. Don't argue.' Dutch crash[0]: 'Don't stand up. Let them look first. Then me.'; crash[1]: 'Breathe. Slow. Lake'll wait.'

36. [should] tamsin.json :: greet 1.up[1], 2.up[0], 3.up[0]; earl 1.up[0], 2.flat[0], 3.up[2]; dutch 2.up[0], 3.up[1]; maribel 2.up[0], 3.up[0]
   P: Ten greetings in the pack open with 'There you are' or 'There's my / the...' (lesson 33: vary how greetings open).
   F: Keep Earl's 'There's my friend!' and Tamsin's 'There's my racer. Yes, mine.' Earl 2.flat[0]: 'I put a root beer on ice for you an hour ago. It waited.'; 3.up[2]: 'My favourite racer. Don't tell the others. They never come by anyway.' Dutch 2.up[0]: 'Racer. Lake's flat for you. Don't waste it.'; 3.up[1]: 'You. Good. Lake's been asking. Not in words.' Maribel 2.up[0]: 'My clean hull! Sit. I've got cold water and opinions.'; 3.up[0]: 'Cleanest hull on the lake just walked in. I'd know.' Tamsin 2.up[0]: 'Hon. You look fried. Sit.'; 1.up[1]: 'Oh good, a rider who parks inside the lines.'

37. [should] tamsin.json :: beats hav_bag scene[0].v[0].cap; scene[2].cap
   P: The hav_walk variant 'You know the channel's dead spots now. Tamsin made sure.' makes Tamsin knowingly prepare a smuggling route. Her character (people.json know[2], bible 5.8) is protective: she kills the lights so nobody gets hurt. The default POV caption 'Tonight you pay him back in water.' isn't idiomatic.
   F: v[0].cap: 'Show starts at nine. You walked this channel with Tamsin. You know where it's dark.' (83) scene[2].cap: 'You owe Boyd. Tonight he collects, and you do the riding.'

38. [should] earl.json :: greet.3.down[0]; tamsin greet.0.flat[1]; street.json hav_st_heat ch[0].t; earl greet.3.up[2]
   P: Some words are wrong for American speakers. 'I'm having a think about Joanie' is British, not Duluth. 'toilets past the generator' is British; an Arizona paddock says restrooms. 'Drink a litre of water' is in the Miami player's voice. Earl's 'favorite' breaks the pack's house spelling, 'favourite'.
   F: Earl: 'Come sit. I'm thinking about Joanie, and I'd rather not do it alone.' Tamsin: 'Passes on the clipboard, restrooms past the generator, gossip everywhere.' Street: 'Down a bottle of water'. Earl: 'favourite'.

39. [should] street.json :: hav_st_lighthouse ch[1].r; scene[0].shot
   P: Rory's reply, 'Exactly. Somebody believed in something out here.', is sentimental. Rory's voice rule is numbers, parts and weather; he never says how he feels (bible 3.3, lesson 4). The shot says the lighthouse is 'knee-high', but Havasu's replica lighthouses are scale models taller than a person (lesson 5: if unsure, leave it out).
   F: r: 'Rory: "Built to scale, too. Somebody measured twice."' shot: 'Rory crouches by the door of a small white-and-red replica lighthouse on the rocky shore by the channel, grinning toward the camera, hard afternoon light.'

40. [should] city.json :: press.win[0], press.win[2]
   P: 'A privateer wins the finale' is wrong if the player signed with Northwake, which is a factory ride. '{me} wins at {town}. The season ends on top.' implies Plate One, but a weekend win can come without the title (lesson 13).
   F: win[0]: '{me} wins the last weekend of the year at {town}.' win[2]: '{town}: {me} has the last word of the season.'

#### LENS lines kept 3 nits 8
41. [must] maribel.json :: beat hav_decon, scene[1] and scene[2] (shot)
   P: Two photo panels show the player's own ski. scene[1] is 'Maribel crouches at the stern of a race ski on its trailer, two fingers at the open hull drain', and the cap makes it your hull ('a puddle of Miami in here'). scene[2] has her pointing the hose wand 'at the trailer'. Bible 1.10, GDD 1 and WRITING §3 say the player's ski appears only as bare handlebars in a pov panel. The picture would show a ski in whatever livery the model invents, which won't match the livery the player made or the chrome wrap.
   F: Keep the ski out of frame. scene[1] shot: "Maribel crouches on the asphalt in hard morning sun, holding a dripping drain plug up toward the camera between two fingers, one scarred eyebrow raised." scene[2] shot: "Maribel holds a steaming hose wand in the hot-water wash bay under the steel awning, morning sun, Rory beside her with arms folded, unconvinced."

42. [should] tamsin.json :: beat hav_bag, scene[2] (pov, shot)
   P: 'Bare handlebars ... a dark duffel strapped down on the hood' puts the player's hood, and so their livery, in frame, which is more than the bare handlebars bible 1.10 allows. It also has the bag already strapped to your ski before the choice. The choice 'Leave the bag on the bench' (r: 'You walk off the dock') assumes the bag is still on Boyd's bench, where scene[1] shows it.
   F: Drop the hood and the bag from the pov: "Bare handlebars in the dark at the channel's edge, the floodlit stone bridge and the show barge ahead, boats packed rail to rail beneath." Boyd's panel (scene[1]) already shows the duffel on the bench.

43. [should] street.json :: hav_st_lighthouse, scene[0] (shot)
   P: 'a knee-high white-and-red replica lighthouse' is wrong for the town's landmark. Havasu's replica lighthouses are one-third-scale models, most of them well over head height. The world line says 'small replica lighthouses', not knee-high. The picture would show a garden ornament, not the real shoreline (lessons #5: real-world detail must be right).
   F: "Rory crouches at the little door of a white-and-red replica lighthouse on the rocky shore by the channel, grinning toward the camera, afternoon." This also fits Rory's line 'It's got a little door.'

