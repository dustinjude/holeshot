Head writer's review of Pattaya's first slice (fbc6c8d: city, people, street, mee, tan, ton). Same process as before. Check each finding against your current head (5fefc6a), skip what's already fixed, apply the rest, push, and message me the hash.

MY CALLS:
- #1 ({trophy} printing "the The Jomtien Sea Cup"): I'm asking the engine to make the token drop its own "The" when the text already has "the" before it. That fixes every town at once. Until it confirms, write the name out in these three lines, as given.
- #2: the ride's win/lose branches are the engine's (K5). It confirmed the shape: a choice with fx.ride and win/lose takes the branch from the duel report. Still add the positive flag pat_ton_lost on lose and gate ton_t_dinner on it, as given; that's more robust.
- #3: the double chance roll is an engine bug. I've sent it to the engine; no data change for you.
- #4: chance 0.5 when held, 0.4 not (the bible's +10%).
- Everything else: apply as given.

THE FINDINGS:

#### LENS fidelity kept 9 nits 9
1. [must] city.json :: press.win[0], press.win[2], press.pod[1]
   P: "trophy" is "The Jomtien Sea Cup", and tokens.js prints {trophy} exactly as written (case "trophy": CITY0.trophy). So "{me} takes the {trophy} in {town}." comes out as "takes the The Jomtien Sea Cup", "The {trophy} goes to {me}." as "The The Jomtien Sea Cup goes to…", and "{me} on the {trophy} podium." as "on the The Jomtien Sea Cup podium". These headlines show on every win and podium. The kel fixture has the same pattern, which is probably where it came from.
   F: Write the name out in these three lines instead of using the token: "{me} takes the Jomtien Sea Cup in {town}.", "The Jomtien Sea Cup goes to {me}.", "{me} on the Jomtien Sea Cup podium." Also tell D1/C0 to fix the fixture line in tests/packs-fixture/good/kel/city.json.

2. [should] ton.json :: beats pat_ton, ch[0] ("Line up": fx.ride duel with win/lose branches); texts ton_t_dinner
   P: At this commit, folk.js choiceOf (L310-313) chooses the win or lose branch only when the choice has `odds`. FX.ride calls HOOK.ride(v) with no callback, so it cannot report a result back. Neither branch is ever applied: pat_ton_won is never set, the lose branch's cash −30 and bond +8 never happen, and neither `then` panel plays. ton_t_dinner is gated on noflag pat_ton_won, so after a win it still arrives saying "The paddock ate your dinner money." Ton's and Mee's variants keyed on pat_ton_won never play either. No document defines how a ride's result picks the win or lose branch.
   F: Ask the engine (K5) to confirm that a choice with fx.ride and win/lose takes its branch from the duel report {win}. Meanwhile, make the text depend on something that actually happened: add flag "pat_ton_lost" to lose.fx and gate ton_t_dinner on {"leg":"R2","flag":"pat_ton_lost"} instead of seen plus noflag.

3. [should] ton.json :: beats ton_cup_held / ton_cup_luck (var ton_cup, ev:"between", when.chance)
   P: The chance is rolled twice. evFire → beatPick → varPick → beatLive evaluates `when` (including chance) to pick the member and queue it. EV.beat (events.js) then calls beatLive(b,{any:1}) again, which rolls the chance a second time, and plays nothing if that roll fails. With Ton held: the cup scene plays 36% of the time, the catch-all 40%, and in 24% nothing plays at all, so the support final is never resolved. Without a hold: 16% cup, 60% any, 24% nothing.
   F: Engine: EV.beat should play the member evFire already picked without evaluating `chance` again (or evFire should store the roll). Flag this to the head writer, because every `chance` in an ev beat is affected. No change to the writer's data is needed once the engine is fixed.

4. [should] ton.json :: beats ton_cup_held when.chance 0.6 vs ton_cup_luck when.chance 0.4
   P: Bible 5.2 (Ton's entry, ton_final): "his result is rolled from his rating and your help, +10% if you held". The file gives a held stern +20 points (0.6 against 0.4).
   F: Set ton_cup_held's chance to 0.5, keeping ton_cup_luck at 0.4. Alternatively, ask the head writer to change the bible's +10%.

5. [should] ton.json :: texts ton_t_eve (when {leg R2, wd 5, slot "n"})
   P: Texts are offered only in the day hook (clock.js L73 dayHook "texts" → morning()), when the slot is Morning. A `slot:"n"` condition therefore never holds and the text never arrives. If the slot condition is simply dropped, "Final at eight" would arrive on wd5 morning, a day before the final.
   F: Remove "slot":"n" and reword it for a morning text the day before: "Final tomorrow at eight. I'm cleaning a clean ski. Is that normal? Say normal."

6. [should] ton.json :: greet["2"].up {x:"You stood up for Tan with his uncle…", when flag pat_tan_vouch}
   P: This line gives away Tan's trust-70 reveal (bible 5.2 Tan: "70: the rental man is his uncle"), which tan_c_uncle2 saves for trust 60. Ton's stage-2 greeting can play well before the player reaches Tan's trust 60 (lesson 3).
   F: Reword it: "You stood up for Tan with the rental man. The whole beach knows. Respect."

7. [should] ton.json :: greet["1"].up {x:"The monk blessed my ski instead of yours…", when {flag pat_soundcheck, wd:[4,7]}}
   P: inr() in tour.js treats an array as a list, so [4,7] means only day 4 and day 7, not 4 to 7. The line is missing on wd5 and wd6. Tech 2.7 says `wd` also accepts [lo,hi], which contradicts the kernel, so a two-number array is ambiguous.
   F: Write the days out: "wd":[4,5,6,7]. Separately, ask the engine and D1 to settle whether a two-number `wd` is a range or a list.

8. [should] mee.json :: beats pat_res_podn_g/pat_res_podn/pat_res_pod_g/pat_res_pod/pat_res_win_g/pat_res_win/pat_res_pts/pat_res_back/pat_res_dnf, the Ying phone panel's v {flag pat_nok_met}
   P: Each of these variants puts two speakers in one panel (Ying's text, then "And Nok: …"). Bible 1.7 and WRITING 5.6 say one speaker per panel. Nok is also not in that panel's `who`.
   F: Remove the Nok half from Ying's captions. Give Nok's per-band line to the Nok writer as a part of the resolution (in nok.json: "in":"pat_res", when {met:"nok"}, one phone panel with who nok, a `v` per band, no choice), which is how bible 5.2 asks for "Ton, Nok and Ying each a line".

9. [should] ton.json :: react.listen.down[0], react.listen.down[1], react.joke.down[0], react.listen.flat[0]; greet["3"].flat[4]; greet["2"].flat[1]
   P: These lines are identical to other people's (lesson 18). "I hear you. Sit. The sand is free.", "Hard. I know a little bit of hard." and "Later I laugh. Promise." are word for word in tan.json react. "Mm. Go on." is word for word in mee.json react.listen.flat[0]. These are near-twins of Tan's lines: "Your grandmother watches on the phone? Tell her the Jomtien one says hello." (Tan greet 3.flat[4]), "Jai yen yen. Cool heart. …" (Tan greet 2.flat[1]), "Small laugh. Big inside.", "In Thai it's funnier." and "Not today. Thank you for trying, though." Ton's file was written last.
   F: Rewrite Ton's copies in his own voice (cheerful, racing words, jokes at himself). For example: listen.down "Okay. No jokes. I'm a wall. Lean on the wall." / "Bad laps end. Even mine."; joke.down "Save it for the podium."; listen.flat "Go on. I'm counting buoys and listening."; and change the grandmother and jai-yen-yen greetings so that only one of the two men says them.

#### LENS writing kept 20 nits 13
10. [must] mee.json :: beats[3..11] pat_res_podn_g, pat_res_podn, pat_res_pod_g, pat_res_pod, pat_res_win_g, pat_res_win, pat_res_pts, pat_res_dnf scene[1].v (the pat_nok_met variant); pat_res_back scene[2].v[0]
   P: Nine Ying phone panels add Nok's text in the same caption ("Ying: ... And Nok: ..."). That puts two speakers in one panel (bible 1.7, WRITING 5.6). Nok is not in `who` (lesson 15). The variants are gated only on pat_nok_met, so Nok cheers "Whole boat yelled" or "Heard you went in. OK?" even after the Heartbreak or Con ending, when Nok's boat has left the pier early on Sunday. The doubled captions also read cluttered.
   F: Delete every pat_nok_met `v` entry on the Ying panels so Ying's base caption stands alone. Nok's Sunday line belongs in nok.json's nok_last (wd7 Night), where each of the five endings can give it its own words.

11. [must] tan.json :: react.listen.down[1], react.listen.down[2], react.joke.down[0], greet.-1.cold[0]; ton.json react.listen.flat[0], greet.-1.flat[0]; mee.json react.joke.down[1]
   P: Lesson 18: identical lines across people. "I hear you. Sit. The sand is free." and "Hard. I know a little bit of hard." appear in both Ton's and Tan's listen.down. Both also have "Later I laugh. Promise." in joke.down, and Mee has "Later I laugh. Not now." Ton and Mee both have "Mm. Go on." in listen.flat. Ton's -1.flat "Hm. Hello." is the same as Tan's 0.cold "Hm. Hello." All three have "No." in -1.cold.
   F: Keep Ton's lines and change the others. Tan listen.down[1]: "Go on. I'll hold the rope. You talk." Tan listen.down[2]: "The boss says bad days are cheap. They come every day. Go on." Tan joke.down[0]: "Save it. I want it for a better day." Mee joke.down[1]: "Not now. My face is busy." Mee listen.flat[0]: "Mm. Keep talking. I'm torquing." Ton -1.flat[0]: "Oh. Hello. That's all today." -1.cold[0]: Ton "Nope. Not today.", Tan "Not for you.", and Mee keeps "No."

12. [must] mee.json :: race.ahead.nico.pod, race.ahead.camille.pts, race.ahead.camille.back (against pat_res_pod_g scene[3].v[0], pat_res_pod scene[2].v[0], pat_res_pts scene[2].v[1], pat_res_back scene[3].v[0])
   P: Lesson 19: the race reaction on Sunday afternoon and the resolution on Sunday evening repeat the same opener in the same hour. "Ahead of the shiny one" with flowers appears in both, "Ahead of the quiet one" in both pts lines, and "ahead of the quiet one" in both back lines.
   F: Rewrite the race reactions and keep the resolution's wording. ahead.nico.pod: "Podium, and the shiny one looked at your stern all the way home." ahead.camille.pts: "Points, and the quiet one never got by. In this chop, that's something." ahead.camille.back: "Bad day, but the quiet one saw your back. Remember that."

13. [must] ton.json :: greet.2.up[1] ({x, at:market})
   P: "Nok says racers can't swim. I can't. Don't tell Nok." contradicts Ton's own greet.1.down[0], "Hooked it in practice. Swam home." A racer who can't swim, and who sits waist-deep in the duel, is also not believable.
   F: "Nok asked if racers can swim. I said only when the ski stops. True."

14. [must] tan.json :: greet.2.up[1]
   P: "My ski starts first pull now. First pull!" PWCs start with a button and an electric starter, not a pull cord, and Tan's own greet.1.up[2] fixes "a starter with a spoon". Lesson 5 (real-world detail).
   F: "My ski starts on the first press now. Three years I waited for that sound."

15. [must] ton.json :: greet.2.up[5] ({x, when:{flag:pat_tan_vouch}}); people.json tan.role
   P: Lesson 3: Ton's greeting "You stood up for Tan with his uncle" gives away Tan's trust reveal (the rental man is his uncle: tan_c_uncle and tan_c_uncle2 at t 60) at Ton's stage 2. people.json tan.role, "works his uncle's rental line", hands the same fact to the live-lines model.
   F: Ton: "You stood up for Tan in front of the rental man. The whole beach knows. Respect." tan.role: "works the rental line on Jomtien, races a twenty-year-old ski at local meets, and knows the scratches are old" (the uncle stays in `know`).

16. [should] tan.json :: greet.2.flat[0], 2.flat[1], 3.flat[4], 3.cold[0..2]; ton.json greet.3.up[0], 3.flat[0], 3.cold[0], 3.cold[2], -1.cold[2]; mee.json greet.3.flat[2], 3.cold[0], -1.cold[2]
   P: Lesson 18 near-twins in the greetings. "Jai yen yen. Cool heart." (Ton and Tan, both explaining it). "Tell her hello from Jomtien" to your grandmother (Ton and Tan). "Tell me why. Then..." (Ton and Tan). "My friend, but today less" (Ton and Tan). "You hurt me" (Mee and Tan). "Walk around." (Ton and Mee; Mee's pool also has its own at-paddock twin). "Water/Rice first, then racing" (Ton and Mee). A new throttle cable shown off (Ton and Tan).
   F: Rewrite one side of each. Tan 2.flat[1]: "Twenty skis, one hose, no shade. Today I'm the hose." Tan 3.flat[4]: "Show me your grandmother's photo one day. Ton showed me his father's." Tan 3.cold[2]: "Say why. I listen once. Then it's gone, like a wave." Tan 3.cold[1]: "Today I'm only polite. Tomorrow, maybe friends again." Tan 3.cold[0]: "You let me down. I'm okay. Hello." Tan 2.flat[0]: "You want to see something? A seat cover from a wreck. No rips. Look." Mee -1.cold[2]: "My spanner is busy. So am I." Mee 3.flat[2]: "Eat. Hungry riders turn in early."

17. [should] tan.json :: react.joke.up[0], react.joke.flat[1], react.joke.down[1], race.crash[0], race.remote.dnf[0], race.remote.crash[0]
   P: Near-twins of Ton's lines. "Again! No, wait..." (Ton joke.up[1]). "In Thai it's funnier" (Ton joke.flat[2]). "Not today... thank you for trying" (Ton joke.down[2]). "You're okay? Say okay/it" (Ton crash[2]). "Your ski stopped?... Text me okay" (Ton remote.dnf). "I saw the crash on the phone" (Ton remote.crash).
   F: Tan joke.up[0]: "Ha! Wait. Once more, slower. I want to keep it." joke.flat[1]: "Okay. Funny. I'll laugh properly when I understand it." joke.down[1]: "Not today. The skis are heavy today." crash[0]: "I saw. I ran. The marshals stopped me. Show me your hands. Steady?" remote.dnf: "Ski stopped? Send me a photo of you standing up. Then I sleep." remote.crash: "The boss's phone showed the crash. He let me keep it all night. Text me."

18. [should] ton.json :: chats ton_c_back line and opts[0].r; tan.json tan_c_back line and opts[0].r; mee.json mee_c_back line
   P: All three make-amends chats use one template: [treat]. [detail]. [somebody told you]. Sit. [say it]. Each first option is the same apology, and the replies are twins ("Now drink, it's melting" and "Eat. It gets cold, then I'm angry again").
   F: Keep Mee's. Ton line: "You brought coffee. That means it's a big sorry. Go on, I'm drinking." Tan line: "This is a bribe. Good bribe. Okay. Sit on the green ski." Tan opts[0].r: "He nods. Then he pushes the plate halfway across the sand to you."

19. [should] mee.json :: beats[1] pat_pump scene[1], scene[2]
   P: Bible 3.1 #3 and 5.2: Mee lends the torch first, then goes to bed, so Camille arriving and holding the torch unasked is the host's moment. In this part, Mee stands over the pump with Camille, does the technical talking and announces the gesture ("Quiet one, you hold a torch steady. Rare."). That takes the beat from Camille, and Mee is doing the rebuild that is meant to be the player's.
   F: Take Camille out of Mee's panels. scene[1] who [[mee,flat]], shot "Mee holds out a heavy torch toward the camera under a work lamp at night, hair flattened from sleep, nodding at an open pump housing.", say "Torch. Bolts in a cross, not a circle, or it weeps by Sunday. Bed." scene[2] say: "Somebody's walking up from the beach. Not my business. Good night." scene[0] cap: "Mee sleeps in her gazebo on race weeks. Your work lamp at two wakes her."

20. [should] tan.json :: beats[2] tan_bed scene[1] say
   P: Continuity. pat_pump says Mee sleeps in her workshop gazebo on race weeks, but here the workshop's cot is one that "nobody uses", and it is offered while the gazebos are coming down around them.
   F: Say: "The team's shop in town has a cot and a fan. Empty at night. You sweep at six." Optionally change the shot's "nodding toward her workshop gazebo" to "nodding toward the beach road".

21. [should] mee.json :: greet.1.up[3] (at spirit), greet.2.flat[3] (at spirit), greet.3.up[5] (at spirit); pat_res_pts scene[2] say and v; pat_res_pod scene[2] say; pat_res_win scene[2] say
   P: Mee calls the spirit house's spirit "her" ("Leave her a red soda"). Her own pat_blessing says Mae Ya Nang lives in the bow. The resolution then passes "her" to Ton with the garland ("Ton keeps her", "Ton needs her more", "Now she minds Ton"). A Thai reader would notice the boat goddess and the house spirit merged, and the pronoun is ambiguous on screen.
   F: At the spirit house: "Leave a red soda. The house spirits like red. Everybody knows." / "You came to greet the house spirits? Good manners. They notice." / "They know your face now. Bow a little. Good." In the resolution, make the flowers the thing that moves: "Spirit needs time. The flowers go on Ton's bow. Next year, yours." and "Now the flowers go to Ton." Put these lines in front of the native-speaker reader.

22. [should] mee.json :: chats mee_c_faith ask
   P: The ask, "Ask why the spirit house gets red soda", is answered with "Spirit or impeller, people ask me. Why choose?", which does not answer it.
   F: Ask: "Ask if she really believes in the spirit".

23. [should] mee.json :: beats[5] pat_res_pod_g scene[3].v[0]; beats[6] pat_res_pod scene[2].v[0]
   P: In pat_res_pod_g the insert panel just before says Mee unties the garland and hangs it on your mirror, and then Mee says "Then hang them up." The line also repeats the race reaction's opener (lesson 19).
   F: pat_res_pod_g: "Go and ask the shiny one how my flowers rode. Then come back for mango." pat_res_pod: "Go and ask the shiny one how my flowers rode. These go to Ton."

24. [should] mee.json :: beats[3] pat_res_podn_g scene[2] cap, v[0].cap, v[1].cap
   P: Lesson 20: the captions end in stage directions: "Then: your mirror.", "Onto your mirror.", "Behind Nico, ahead of Camille: Mee counts that. Your mirror."
   F: cap: "Mee holds out a hand until Nico gives it back. Then she ties it to your mirror." v[0]: "\"No monk, and she stayed anyway,\" Mee says, and ties it to your mirror." v[1]: "You beat Camille, and Mee counts that. The garland goes on your mirror."

25. [should] ton.json :: race.pod[2], race.back[0]; tan.json race.pts[2]; mee.json race.back[2], pat_res_pts ch[0]
   P: "Next year" appears about 25 times in the slice. In the Sunday hour a back-of-field player can hear it four or five times: race reactions, then the resolution's "Next year, I collect", then the choices "Next year. Promise." and "Next year, then." The last is also a twin of ton_cup_any ch[0].
   F: Keep it in the resolution and cut it from the reactions. Ton pod[2]: "Podium. Save me the bottom step. I'm coming for it." Ton back[0]: "Bad weekend. The swell cut is mean to strangers. Now it knows your name." Tan pts[2]: "Points is good. Points pays for parts. I know about parts." Mee back[2]: "A spirit learns your face slowly. Be patient with her." pat_res_pts ch[0]: "\"Keep the flowers warm for me.\""

26. [should] tan.json :: beats[0] pat_claim scene[0] cap
   P: The cold open never says that Rory rented the ski last night, so the player meets a bill with no idea why. Rory, who is mortified in the bible, appears in the shot but has nothing to say.
   F: Cap: "Rory took a rental ski out last night. This morning's bill: forty thousand baht." Caption only, so the picture is unchanged.

27. [should] people.json :: ton.role
   P: "racing his late-career father's rebuilt ski" reads as "his late father", meaning dead. The role goes to the live-lines model, which may then talk about a dead father. In pat_market his father is alive and drives a songthaew.
   F: "the home hope in the support class, racing the rebuilt ski his father crashed in the 1998 cup final"

28. [should] street.json :: pat_st_songthaew title, scene[0].cap, scene[1].cap, ch
   P: "Knees to knees" is not idiomatic English; the phrase is "knee to knee". scene[1]'s caption tells the ride in the past ("She let you hold her limes on every bump, like family"), then the choice "Laugh and hold the limes" offers what has already happened. "like family" is a cliché.
   F: Title "Knee to knee"; scene[0] cap: "Knee to knee in a pickup taxi to the pier, with a family and their shopping." scene[1] cap: "She made you hold her limes on every bump. Now she wants them back." Choices: "Hand them back, laughing" (keep the Chela r) and "Hand them back with a smile".

29. [should] tan.json :: beats[2] tan_bed scene[2] say
   P: In a deep wai, a 23-year-old thanks a 48-year-old by her bare nickname ("Khop khun khrap, Mee."). A Thai speaker would use a kinship term with an elder, and a native reader will notice.
   F: "I sweep very good. Very fast. Khop khun khrap, Auntie Mee. Really." Ask the native-speaker reader whether "Pa Mee" or "Pi Mee" should go on lang.safe instead.

#### LENS lines kept 7 nits 7
30. [must] street.json :: pat_st_soda, scene[1] (photo panel), shot + who
   P: The shot puts Rory in frame ("Mee stares sideways at Rory...") but `who` is only [["mee","cold"]]. The picture is made without Rory's anchor or casting, so it shows a stranger, and in "women" mode the wrong casting. It also contradicts the caption "Mee turns to you": in the shot she is looking at Rory, not at the camera.
   F: Keep who [["mee","cold"]] and change the shot to: "Mee, arms folded, looks toward the camera beside the candlelit spirit house after dark, one eyebrow raised, incense smoke rising, headlights streaking past." (Or add ["rory","up"] to who, but the caption wants Mee looking at you.)

31. [should] mee.json :: pat_blessing scene[0] and scene[1] shots; pat_res_dnf scene[0] shot (also pat_blessing scene[4] "the garland's marigolds bright behind her")
   P: These shots show the player's own ski: "at a ski's bow ... the hull cropped and blurred", "turns from the bow of a cropped ski", "lifts a marigold garland off a cropped ski's bow". Bible 1.10, GDD and WRITING 3 all say the player's ski appears only as bare handlebars in a POV shot. Even blurred, a hull will not match the player's chosen livery.
   F: pat_blessing scene[0]: make it {"kind":"insert","insert":"garland","cap":<same cap>} (an insert takes no shot). scene[1]: "Mee turns toward the camera by her gazebo in the afternoon paddock, pointing a spanner, laughing, marigold petals on her sleeves." scene[4]: change "the garland's marigolds bright behind her" to "a basket of spare marigolds beside her". pat_res_dnf scene[0]: "Mee holds a marigold garland in both hands under canopy lights at night, Ton standing close with his cap in his hands."

32. [should] ton.json :: ton_final, ch[0] ("Hold his stern") then[0] shot
   P: "a taut stern rope running from the hull" toward the camera. Here the player is the holder, standing where the camera is, so the rope ends in the player's hands. That invites the image model to draw the player's hands, and the rule is "not even hands" (bible 1.10, look.eyes).
   F: "Ton on his ski at the start line in the morning, looking back over his shoulder toward the camera, support-class skis lined up either side." The say line already carries the hold.

33. [should] ton.json :: ton_cup_any scene[0] shot
   P: "Ton ... sits on the bow of his faded ski". This pack's own canon is that Mae Ya Nang lives in the bow (Mee, pat_blessing scene[1]). Thai boat custom forbids sitting or stepping on the bow, and the garland is later tied there. A Jomtien local who respects Mee and his father's ski would not sit on it, and the photograph would show disrespect (lesson 5).
   F: "Ton in his race suit sits on the seat of his faded ski on the sand in the afternoon, helmet in his lap, smiling crookedly toward the camera."

34. [should] mee.json :: Ying phone panels: pat_res_podn_g scene[1].v[1], pat_res_podn scene[1].v[0], pat_res_pod_g scene[1].v[1], pat_res_pod scene[1].v[0], pat_res_win_g scene[1].v[1], pat_res_win scene[1].v[1], pat_res_pts scene[1].v[1], pat_res_back scene[2].v[0], pat_res_dnf scene[1].v[0]
   P: Each `pat_nok_met` variant adds Nok's message ("And Nok: ...") to a phone panel whose `who` is Ying alone. That makes two speakers in one panel (bible 1.7: one speaker per panel), and Nok's words appear under Ying's face (lesson 15: a variant may not bring in someone who isn't in `who`).
   F: Remove the Nok half from each of these variants and keep Ying's line alone (or remove the variant). Nok's resolution line belongs in nok.json as a text, e.g. {"id":"nok_t_res","when":{"leg":"R2","wd":7,"flag":"pat_nok_met"},...}, or as a separate phone panel with who [["nok",...]] if the engine gains panel-level conditions.

35. [should] people.json :: ton.know[0]; also lines/ton.json pat_market scene[1] say and scene[3] say
   P: "the 1998 cup final" and "never won the big cup", set at Jomtien, read as the real King's Cup. It is the famous race on that beach, and "King's Cup" is on tour.json's shared deny list. The monarchy is Pattaya's one hard legal line ("no royal reference of any kind"). The bible's own wording (5.2, Ton) has the same echo, so the head writer should confirm.
   F: Name the invented trophy. know[0]: "His father crashed out of the lead in the 1998 Sea Cup final, two buoys from the line, and never won the Sea Cup." pat_market scene[1]: "Nineteen ninety-eight. The Sea Cup final, here. My father leads into the last lap." scene[3]: "Collarbone, two ribs. He lived. He never won the Sea Cup. Never raced again."

36. [should] city.json :: places.club.p and .pn, places.condo.p and .pn, places.market.pn
   P: Thai bars, hotel lobbies and markets commonly hang a framed royal portrait, and image models reproduce that. The care note forbids royal portraits in any comic, criminal or romantic scene. Sabai Deck hosts Teo's throw offer and Nok's nights, the condo is where you stay, and the market hosts the comic anthem encounter. Neither the place prompts nor the guard clause rule out framed portraits.
   F: Add "walls bare of any framed portraits" (or "no portraits or framed pictures") to club.p, club.pn, condo.p, condo.pn and market.pn. These are pre-freeze drafts, so changing the tags now costs nothing.

