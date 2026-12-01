Head writer's review of the Miami family and Ari at 8df3014 (chela, yanet, hap, ronny, nadege, ari). Check each finding against your current head, skip what's fixed, apply the rest, push, and message me the hash.

MY CALLS:
- #1: hap_call becomes a part of hav_shore ("in":"hav_shore"), with at most 1 choice. hav_shore's parts are hap_call, quinn_finale and yoyi_credit, so a total of 3 means one each. Drop leg, wd, ev and remote.
- #2: the press duel's ride is {"mode":"duel","rival":"nico","site":"basin","laps":1}. Money and grudge go into win/lose (win: cash 1000, grudge 6; lose: cash 300, grudge 2). Keep mia_duel_rode, go basin and b -3 on the choice.
- #3 (mia_run_any is always set by the forced L0 flash run): an engine fix. I'm asking the engine to leave the prologue flash runs (mia_r_flash, mia_r_flashr) out of mia_run_any, so "any Miami night run" means one you chose. No change to your data.
- #4: add noflag mia_ledger_boyd to hap_lastride.
- Everything else: apply as given. For the near-twin lines across Miami (#33, #34, #47 to #52), give each person their own words (lessons #18 and #33).

THE FINDINGS:

#### LENS fidelity kept 27 nits 12
1. [must] hap.json :: beats hap_call
   P: Bible 4.6 #9 and WRITING 2.5 both make hap_call a part of hav_shore (`in:"hav_shore"`), the first stop on the walk along the shore before the End of the Dock. Here it is a standalone beat with `ev:"post"`, `remote` and leg R9/wd 7, so it fires in the post-race queue outside the hav_res → hav_shore → enddock cue chain and never plays on the walk.
   F: Rewrite it as a part: {"id":"hap_call","in":"hav_shore","when":{"noflag":"mia_ledger_boyd"}, scene, ch}. Drop leg, wd, ev and remote. Keep at most two choices, and agree the total for hav_shore's choice set (yoyi_credit and quinn_finale join it too) with the Havasu writer.

2. [must] chela.json :: beats chela_storm_new C1 and chela_storm_old C1 ("Ride the press duel")
   P: The ride is `{mode:"duel", vs:"nico"}`. HS.open's duel takes `rival` (tech 3.5; open_dawn uses rival, site and laps), while `vs` is a band key. No site or laps are given either, so the press duel opens with no rival and no course. The +$1,000 and grudge +4 are also paid whatever happens on the water (lesson 13).
   F: Use "ride":{"mode":"duel","rival":"nico","site":"basin","laps":1} and move the money and grudge into win/lose, as open_dawn does (for example win: cash 1000, grudge nico 6; lose: cash 300, grudge nico 2). Keep flag mia_duel_rode, go basin and b -3 on the choice itself.

3. [must] ari.json :: beats ari_clip_run / ari_clip_vos / ari_clip_pr (var ari_clip)
   P: Var A keys on mia_run_any, which every run sets (bible 4.2), and the L0 flash run cannot be avoided: both ronny_case choices and both boyd_l0run choices run mia_r_flash. So var A always wins and Ari always withdraws (mia_ari_withdrew). Var B (ari_clip_vos) and var C (ari_clip_pr, the only setter of mia_ari_summer, which a stage-3 greeting reads) can never play. yanet_confront's mia_run_any gate is met by every player for the same reason.
   F: Key var A on a night run after L0. Ask C5 or the engine for a flag the flash run doesn't set: either leave mia_r_flash out of mia_run_any, or add a new mia_run_late. Another way is to key on flags the later runs set (mia_inlet_rode, plus a flag on mia_r_crew, crewdebt, pickup and hot). Settle it once with the head writer, because Reese's dark moment and yanet_confront read the same flag.

4. [must] hap.json :: beats hap_lastride (when)
   P: hap_lastride needs only mia_heron_restored and seen hap_restore2, and hap_restore2 is where 'Take it to Boyd' sets mia_ledger_boyd (Hap trust -40, "Don't come back."). A player who betrayed Hap still gets the warm last ride ("Hold the stern, kid... 'Cause I want it."). That contradicts bible 4.6's Betrayed ending ("he never speaks to you again") and Hap's own -1 cold greetings.
   F: Add "noflag":"mia_ledger_boyd" to hap_lastride's when. The restore2h variants cannot carry that flag, so they need no change.

5. [should] hap.json :: beats hap_dx C0 "Stay"
   P: hap_restore needs mia_heron_seen. Only hap_heron (an optional L4 Evening that needs trust 30) or hap_dx C1 sets it. A player who skipped hap_heron and picks the sweet 'Stay' here can never restore the Heron, and so loses the ledger, Miami's ledger card and the last ride. Bible 4.6 #7 offers the restore at L7 with no such gate (lesson 40).
   F: Move "flag":"mia_heron_seen" into hap_dx's beat-level fx, or add it to C0 too. hap_search P2 already shows the tarp the next morning.

6. [should] hap.json :: beats hap_search C1 "Go out to Boyd's"
   P: `cue:"boyd_hap"` plays boyd_hap immediately after hap_search, in L7 wd3 Morning: folk.js cueChain plays a cued beat in the current slot. boyd_hap (boyd.json) is written for wd3 Evening, with light dim and every shot 'at golden hour', so the pictures are wrong. Once played that morning, it is also gone from the stilt house that evening, where it waits for everyone who saw hap_search.
   F: Drop the cue. Give C1 an r line such as "You'll take a boat out to Boyd's tonight." and let boyd_hap wait at stilt on wd3 Evening, as C5 wrote it.

7. [should] hap.json :: beats hap_lesson2 C0, hap_lesson3 C0 and C1 (ride)
   P: `"rough":true` is not an HS.open key. Water conditions go in `cond`, a variant name or an override (tech 3.5, 3.8), so these rough-water lessons are ridden on flat lagoon water. Bible 4.6 #3 says lesson 3 is 'at ebb (rough)'.
   F: Replace "rough":true with "cond":{"chop":0.6}, or with the lagoon variant name the racing side defines. ronny_inlet C2 needs the same fix.

8. [should] hap.json :: texts hap_t_key (when)
   P: Hap's neglect act fires on cxa 4 plus a missed last ride, not on GDD 5.4's candidate rule (bond 60+, trust 35 or less). Hap makes no calls, so any player who didn't visit the river yard on R8 wd2–6 and missed Wednesday's ride loses the spare, even on the best of terms.
   F: Add "b":60,"tx":35 to the when (keep cxa 4 if you like), so only a neglected Hap hands Boyd the key.

9. [should] hap.json :: greet 3.up {x:"Heard you tell Ronny to ride the back of it..."}
   P: It is gated on mia_hap_lesson3 alone, but no beat has the player teach Ronny, and the line can play right after L4 wd2's lesson (lesson 35). In the bible this lesson is passed to Nico at Toba (nico_lesson).
   F: Gate it with when {"flag":"nico_lesson"} and reword it with no pronoun for Nico: "Heard you told Rafael's kid to ride the back of it. Sounded better from me."

10. [should] chela.json :: beats chela_dimes_paid / chela_dimes_lost / chela_dimes_dnf
   P: (a) They are not a var group. A DNF has res.p of 4 or more, so chela_dimes_lost, which comes first in the file, plays and unflags mia_dimes, and chela_dimes_dnf can never play. (b) They ring as calls at wd7 Night on road legs, the same slot as chela_calls_r1..r7, and GDD 5.4 allows one unprompted call per person per day. If the dimes call is the one dropped, mia_dimes survives and pays out on the next weekend's result. On R9 it would ring after the End of the Dock.
   F: Make them var "chela_dimes": dnf pri 2, paid pri 1, lost as the catch-all, with legs listed as R1–R8 only. Better: fold the payout into each chela_calls_rN as a v plus a choice, as the R1 call already does for mia_chela_dimes.

11. [should] chela.json :: beats chela_rival (the Camille member of var chela_rival)
   P: Bible 3.1 #11 gives this scene to Camille's own beat, camille_table (C1's file: R8 wd3 Evening at casa, bond +8, sets mia_chela_camille). Chela's file writes its own Camille version in the same slot with different effects (bk camille 4 or 3, no mia_chela_camille), so the game will have two Camille-at-Chela's beats, and Camille's choices are not Chela's writer's to set.
   F: Make the Camille member host panels only (no ch) and have camille_table join it as a part ("in":"chela_rival"), with C1 supplying the choices and mia_chela_camille. Agree this through the head writer.

12. [should] chela.json :: texts chela_t_mango, chela_t_mango_b
   P: chela_t_mango (mia_shuttered) asks "Are you safe?", but when you shutter, the R8 wd4 Night storm var (mia_storm_flood or mia_storm_dry in brito.json) puts you at casa with Chela and Yanet. chela_t_mango_b says "Yanet is asleep in a chair" in the same slot where yanet_storm has Yanet texting you. That evening also repeats 'alone, in the rain' three times: chela_storm T0, yanet_storm and Brito's call (lesson 19).
   F: Delete chela_t_mango; the in-person storm night already plays that moment. Reword chela_t_mango_b so Yanet is awake ("The mango tree went over. Yanet's holding the flashlight wrong. Was it worth it?") and vary one of the 'alone in the rain' lines.

13. [should] chela.json :: epi[0] (Visiting day)
   P: The card is keyed on case:40, but 40 is the raid threshold (GDD 5.3), not being Pinched. A player at case 40+ who was never arrested gets the visiting-day card, and a player Pinched below 40 doesn't (bible 4.4: 'Visiting day (if Pinched)').
   F: Key it on the Pinched outcome. Ask the engine and C14 for a condition, for example a CODEFLAG tr_pinched set by the `pinch` effect, and use it here; other people's Pinched epi cards will need the same.

14. [should] chela.json :: beats chela_after_paid P1 and C0 "Work the grill with Hap"
   P: With mia_ledger_boyd (Hap 'never speaks to you again'), the feast still shows Hap at the grill with you, and C0 gives bk hap +3 with "Hap lets you hold the tongs. It's a promotion."
   F: Give C0 "need":{"noflag":"mia_ledger_boyd"} and add a v on P1 for mia_ledger_boyd ("Hap has the fire. He hands the tongs to Yanet, not you.").

15. [should] nadege.json :: beats mia_res_* (the R8 resolution)
   P: Bible 4.20 asks for "a line each from Chela, Nico, Rafael", but no member has a Nico panel or line. The band table's behind-Nico moments ("Nico's home podium above you; Rafael carries his son on his shoulders, or doesn't if nico_cut", "Nico's night", "the crowd chants Nico's number") appear only as captions, with no Nico in frame.
   F: Add one panel with Nico in who to each band member, carrying v lines on ahead/behind nico. For pod-behind, twin mia_res_pod on behind nico, with a panel of Rafael lifting Nico onto his shoulders gated noflag nico_cut, because a v cannot change the picture.

16. [should] nadege.json :: beats mia_res_win P0 (Rafael), mia_res_pts P2 v ahead, mia_res_sp P4 v behind
   P: Rafael's "they give it to a privateer", "on a privateer's budget" and "Privateers. Even on a pier." are wrong for a player who signed Northwake at L7 (tr_northwake: a factory ski from Olbia on, bible 3.6). This is lesson 13: a result line must fit every route.
   F: Add a v on {"flag":"tr_northwake"} before the others (for example "Thirty-six years, and they give it to Northwake's second rider."), or reword the lines neutrally.

17. [should] yanet.json :: texts yanet_clause
   P: Day 1 belongs to open.json: open_bay7 already carries Yanet's clause-fourteen voice note, and the C5/C14 notes say owners drop their own versions. This text is a second clause-14 warning on L0 wd1 Afternoon. Texts arrive when no scene is open, so it lands after open_offers, where you have already signed, and "Read it before you sign anything shiny" comes too late.
   F: Delete yanet_clause. If the clause text is wanted as an insert, it belongs in open_bay7 or open_offers (C14's call).

18. [should] yanet.json :: beats yanet_shoebox_bury (beat fx and C1)
   P: The beat-level fx sets mia_yanet_buried before the choice is made. C1 "Give them to me instead" also gives you mia_card_shoebox, so the flags say the manifests are buried in Chela's freezer while you hold them. Brito, the epilogue and Yanet's freezer greeting all read mia_yanet_buried.
   F: Move "flag":"mia_yanet_buried" from the beat's fx onto C0 ("Thank you.") only.

19. [should] yanet.json :: texts yanet_t_freight
   P: "Pattaya freight is $4,600. I've seen your account." fires for everyone on L2 wd1, but a player who took Boyd's deal ships free all season (mia_boyd_freight; bible 2.5 R1: Pattaya's freight comes from a sponsor, Yanet's savings, or Boyd).
   F: Add "noflag":"mia_boyd_freight" to its when. Optionally add a twin for Boyd's freight ("Boyd's paying Pattaya's freight. I hate that I'm relieved.").

20. [should] ronny.json :: beats ronny_sold (when)
   P: The race-morning sabotage fires on tx 35 and cxa 7 without GDD 5.4's bond 60+, so a player who barely knows Ronny and didn't visit the dock during R8 gets sabotaged. Bible 4.7 makes this a betrayal by neglect.
   F: Add "b":60 to the when.

21. [should] ronny.json :: beats ronny_sold P0–P1; ronny_pay P0
   P: (a) ronny_sold uses bg bay7 'in the shop at dawn' on R8 race morning, but with mia_vote_fail the round runs at St. Pete and the ski left on Friday (bible 4.20; lesson 27). (b) P0's subject is the player's race ski with the engine cover off, and ronny_pay P0 also puts 'the race ski on its stand' in frame. The player's own ski is never a shot's subject (lesson 24).
   F: For ronny_sold, use bg "@pits" with a shot like "Rory Quintero crouched under the pit canopy at dawn beside an open toolbox and a work lamp, jaw tight, holding up a cut wire." For ronny_pay P0, drop the ski: "Ronny Pierre sweeping the shop floor under fluorescent tubes at night, a box fan turning." yanet_confront C0.T0 ('staring at the ski on its stand') needs the same change.

22. [should] ronny.json :: greet 2.up {x:"I been on a plane!..."}; chats ronny_c_plane
   P: The greeting plays as soon as ronny_plane books the ticket at L2, weeks before the 10 Jan flight (lesson 35). ronny_c_plane ("I never been on a plane. Not once.") stays on the menu after he has flown.
   F: Gate the greeting with when {"flag":"mia_ronny_plane","visited":["pat"]}. Add "noflag":"mia_ronny_plane" to ronny_c_plane's when.

23. [should] ronny.json :: chats ronny_c_plane (t:55), ronny_c_mother (t:58); greet 3.down {x:"Nights in that tower...", when t:58}
   P: Bible 4.7 sets Ronny's reveals at trust 30 (never been on a plane) and trust 50 (his mother cleans offices in Vos's tower). The file gates them at 55 and 58.
   F: Use t 30 for ronny_c_plane and t 50 for ronny_c_mother and the greeting. If there is a reason for the higher gates (a starting trust above 30), tell the head writer.

24. [should] ronny.json :: texts ronny_holder_r9
   P: Bible 4.7 #8 puts ronny_holder on the pontoon at both R8 and R9. This R9 text says Rory has your stern while Ronny watches from the Miami dock, which also contradicts his people.json @pits row (leg road, with mia_ronny_holder). R9's crew in tour.json is only boyd and brito, so the writer cannot place him there.
   F: Head writer's call. Either add ronny to R9's crew when mia_ronny_holder holds and replace the text with an R9 ev "pre" pontoon beat like the R8 one, or drop 'road' from Ronny's @pits row so the text is true.

25. [should] chela.json :: beats chela_letter (all Chela and Yanet panels), chela_sunday2 P1, chela_after_flood/paid P1–P2; also ronny.json ronny_holder P0
   P: Outfits defined in people.json are never used. Chela's `noche` outfit is on no Noche Buena panel, so she is pictured in her housedress. Yanet has an `off` outfit but is pictured in the hi-vis vest and port lanyard at Noche Buena, Sunday dinner and the street feast. ronny_holder's shot says a black holder's rash guard, but with no panel wear the picture uses Ronny's `usual` dock outfit, so the shot and the wear disagree (lesson 2; WRITING 4.4).
   F: Add "wear":{"chela":"noche"} to chela_letter's Chela panels. Add "wear":{"yanet":"off"} to Yanet's panels in chela_sunday2 P1, chela_letter P3 and chela_after_* P1–P2. Add "wear":{"ronny":"race"} to ronny_holder P0.

26. [should] ari.json :: beats ari_grant C1 "I had no idea."
   P: This choice always records a lie and a crime secret (lie 1, secret ari 20). A player who never signed VOS and never saw Yanet's invoices genuinely had no idea, and bible 4.9 says 'Truth (trust +6, whatever it is)'.
   F: Give C1 "need":{"flag":"mia_vos_signed"} (or mia_yanet_knows) so the lie is offered only to someone who knew. Everyone else sees Truth and C2.

27. [should] ari.json :: beats ari_talk (when; C0 "Just you.")
   P: GDD 5.4 gates the talk on three dates (rules.love.gates.talk [60,50,40,3]). The beat checks only b, t, sp and rom. The engine applies gates only to kiss or night choices or a c.gate (love.js heartOkK), and `gate` isn't a writer choice key. So excl and rom 3 can be set after one date.
   F: Add "seen":["ari_d_colada","ari_d_rockpit","ari_d_stilts"] to the when. The stilts date then has to fall on L7 wd2 (Tuesday) Evening; say so in the notes. Alternatively, ask the engine to apply the talk gate to any beat whose choice sets excl.

#### LENS writing kept 31 nits 9
28. [must] hap.json :: greet.3.up[8] (when mia_hap_lesson3)
   P: "Heard you tell Ronny to ride the back of it." describes something that never happens. In bible 3.2 #11 (nico_lake, R7) the lesson goes to Nico at Toba and sets nico_lesson. Because the line is gated only on mia_hap_lesson3, it can fire straight after L4, before you have told anyone.
   F: {"x": "Heard you gave Nico my inlet speech. Sounded better from me.", "when": {"flag": "nico_lesson"}}

29. [must] ronny.json :: texts[2] ronny_holder_r9
   P: The text is gated on mia_ronny_holder, but a holder travels to the road pits on wd5-7 (his sched row covers road legs, and bible 4.7 #8 puts him on the R9 pontoon). The text has Rory holding the stern and Ronny back on the dock with two phones, so it contradicts the gate.
   F: Change when to {"noflag": "mia_ronny_holder", "seen": "ronny_inlet", "wd": [5,6]} and keep the text. A holder still needs his R9 pontoon panel (bible ronny_holder R8 and R9).

30. [must] ronny.json :: beats[7] ronny_sold scene[1].say (rory)
   P: "Six hundred and two hours, or race it like this." reads as 602 hours.
   F: "Somebody was in my shop. Six hundred dollars, two hours. Or race it like this."

31. [must] ronny.json :: react.joke.flat[0]
   P: In "Okay, that's funny. Rory's funnier. Don't tell him.", the "him" refers to Rory, who has two castings, so the line is wrong for the woman casting. The checker misses it because the pronoun sits in the next sentence.
   F: "Okay, that's funny. Rory's funnier. Don't tell Rory."

32. [must] hap.json :: beats[5] hap_search scene[0].cap, scene[1].say, ch[2].r
   P: The caption "Neatly. Professionals." and Hap's "the kind who fold your shirts after" contradict the shot (cushions slit, drawers out, charts scattered). They also contradict ch[2]'s "He lets you fold the shirts."
   F: cap: "Somebody took the Slack Water apart in the night. Every cushion. Every drawer." Hap: "Boyd's boys. Used to be he'd send the kind who put it back after."

33. [must] ari.json :: greet.3.up[1] (vs hap.json greet.3.up[1])
   P: Near-twins across two people (lesson 18). Hap: "Best thing I've seen all week, and I saw a manatee." Ari: "Honestly? Best part of my day, and I saw a calf."
   F: Ari: "Honestly? I've wanted to tell somebody about a calf all morning. You'll do."

34. [must] nadege.json :: react.listen.down[1] (with yanet.json react.listen.down[1], ari.json race.remote.win[1])
   P: Three people tell the same joke, "I'm not crying, it's X" (onions, humidity, the lab freezer). These are near-twin lines (lesson 18).
   F: Keep Yanet's. Nadège: "Give me a minute. The county doesn't get to see this part." Ari remote.win[1]: "First place. I'll watch it again when my hands stop shaking. Call me."

35. [must] ari.json :: beats[0] ari_transect ch[2].then[0].say
   P: "With a no-wake sign you idled right past." Idle speed is exactly what a no-wake zone requires, so any boater will read this as wrong (lesson 5).
   F: "Past a no-motor sign, at low tide, over seagrass. Learn to read, rider."

36. [should] chela.json :: greet.3.up[5]; beats[1] chela_sunday2 scene[1].cap and shot
   P: Mangoes out of season. South Florida mangoes run roughly May to September. The ungated "The mango's heavy this year. Take a bag for Rory." also plays in Nov, Dec and Feb, and chela_sunday2 (20 Dec) has Hap peeling a mango.
   F: Add "when": {"leg": ["L7","R8"]} to the greeting. In chela_sunday2, cap: "Hap peels an orange with a knife older than you. Yanet has your receipts open." Shot: "Hap peeling an orange with a pocketknife..." (this is a new picture, so change it before C0 freezes).

37. [should] chela.json :: greet pools (e.g. greet.0.up[1], greet.1.up[3], greet.3.down[1])
   P: The bible voice rule is "Spanish and English mixed mid-sentence" (lesson 4). Across about 150 Chela lines, the only Spanish beyond food nouns is "corazón" (3) and "Ay". She never code-switches, which flattens her.
   F: Use words already on mia lang.safe, e.g. "Mi vida! You got thin. Sit, sit." / "Dale, sit. The pot has been waiting longer than me." / "Hold my hand a minute, mi cielo. My hand, not my purse."

38. [should] chela.json :: race.remote.* and calls[0-6] chela_calls*
   P: "Did you eat?" appears 20 times. The remote race reaction (the call round) and the chela_calls beat both play on the same road Sunday night, so the signature lands two or three times in one evening (lesson 19). That pushes her toward the food-pushing-abuela stereotype.
   F: Let the call carry "Did you eat?" and cut it from the remote pool, e.g. remote.win[1] "The elders owe me money and they're paying in dimes. Slowly. Your fault." / remote.pod[1] "Third, second, I don't care. A box! You stood on a box!" / remote.back[1] "The water was rude to you. Forget the water. Come home."

39. [should] chela.json :: race.remote.crash[0]
   P: "I saw it on Ronny's phone." With mia_ronny_holder, Ronny is at the road pits on race days, not in Miami with Chela. The line also reuses "Say my name", which Ari's race.crash also uses.
   F: "I saw it on Yanet's phone. Talk. Say anything. Okay. Now I'm angry."

40. [should] chela.json :: beats[2] chela_letter scene[1].say
   P: "The first chair is yours, so choose well." sets up a seating choice that the scene never offers (lesson 12).
   F: "Sit. Not there. There. Next to me, where I can reach your plate."

41. [should] nadege.json :: beats[20] mia_res_pod scene[3].say (chela)
   P: "For once I bet on you. Never again." contradicts Chela's own dime-book lines (chela_book ch[1]; greet.2.down[3] "Every dime on you this week"; greet.3.flat[4] "Twelve dimes on you").
   F: "Eleven dollars from the domino table! On you. The elders want a recount."

42. [should] ari.json :: greet.3.up[4]
   P: "I named a sea grape after you. It's prickly." Sea grape has smooth, round, leathery leaves (lesson 5).
   F: "I named a sea urchin after you. It's prickly."

43. [should] yanet.json :: beats[1] yanet_school ch[1].then[0].say
   P: "The billboard man wrote this" means Lionel, but Chela uses "The billboard man" for Vos (chela greet.2.cold[3]) and Ari says "the billboard people" for VOS. Players will confuse the two.
   F: "The billboard lawyer wrote this in an hour. Nobody's said nicer things about me."

44. [should] yanet.json :: texts[6] yanet_storm text and opts[1].r
   P: The text contradicts itself ("Alone, in the rain. Abuela held the flashlight wrong."). It repeats "alone, in the rain" from chela_storm's then-cap and Chela's greet.3.cold[4] in the same evening (lesson 19). And "the window that broke" contradicts "Shutters are up".
   F: text: "Shutters are up. All nine. Abuela supervised with a flashlight. Badly." r: "Good. Then you can pay for the shutter that bent."

45. [should] ronny.json :: greet.3.down[3] (when t 58)
   P: "Nights in that tower. Every night. I hate that building." has no subject, so it reads as Ronny working there rather than his mother.
   F: "My mother's in that tower every night. I hate that building."

46. [should] ronny.json :: chats[1].line
   P: "Honest? You ride scared..." borrows Ari's signature tic ("Honestly?", bible 4.9).
   F: "Real talk? You ride scared in turn one. Then angry in two. Pick one, {mynum}."

47. [should] yanet.json :: greet.1.up[0] (with chela greet.1.up[0], ari greet.2.up[1], hap greet.0.cold[3])
   P: Four people greet you with "You smell like..." (gasoline, two-stroke, race fuel, Boyd's money). These are near-twin openers (lesson 18).
   F: Yanet: "Racer! You look like two-stroke and bad decisions." Ari: "There's fuel on your neck. It's almost charming."

48. [should] nadege.json :: greet.1.cold[2] (vs yanet greet.2.cold[0])
   P: Both open with "Don't hug me.", a near-twin (lesson 18).
   F: Nadège: "Arms down. The blazer is on loan from my sister."

49. [should] ari.json :: greet.2.down[1], react.listen.down[0] (with hap greet.2.down[2], yanet react.listen.down[0])
   P: Four down-mood lines say "don't fix it/anything/nothing".
   F: Ari greet: "Sit with me a minute. Just sit." Ari listen.down[0]: "Thanks. For just listening."

50. [should] ronny.json :: react.joke.up[1] (with hap react.joke.up[1], nadege react.joke.up[0])
   P: Three people answer a joke with "I'm stealing it".
   F: Ronny: "That's going on the dock whiteboard. Under my name." Nadège: "Ha! Seat four gets that one. He likes jokes about parking."

51. [should] ari.json :: race.crash[1] (with yanet race.crash[0], ronny race.crash[1], chela race.remote.crash[0])
   P: Crash reactions share "Don't ever do that (to me) again" (Yanet, Ronny, Ari) and "Say my name" (Chela, Ari).
   F: Ari: "Say something. Anything. Okay. I'm keeping hold of your sleeve." Ronny: "You're okay? Okay. Okay. Next time I'm not letting go of the stern."

52. [should] nadege.json :: beats[18] mia_res_sp scene[2].say (with ronny greet.3.flat[3])
   P: The bible gives watching with the sound off to Ari (ari_call_r1). Ronny ("with the sound off") and Nadège ("with no sound") use it too.
   F: Nadège: "I watched every lap from our grandstand. The Basin was very quiet with me." Ronny: "I watch your motos back at half speed. Your hands talk."

53. [should] nadege.json :: beats[15] nadege_vote_room scene[1].say; chats[0].opts[1].r
   P: Nadège's threes copy Yanet's form. "One: a grandstand. Two:... Three:..." mirrors Yanet's greet.3.flat[0] "One: eat. Two: sign here...", and "In that order" appears in both voices (yanet greet.2.flat[1]).
   F: Vote line: "A grandstand. A September. A rider who keeps showing up." Chat r: "Podiums, photographs, clean hands. All three, every round."

54. [should] ari.json :: race.win[1], race.remote.win[0-1], calls[0] ari_call_r1 scene[2].v[0]
   P: "Was anyone hurt?" appears five times, and the R1 remote reaction and ari_call_r1 both play on Sunday night, so it repeats within the hour (lesson 19).
   F: race.win[1]: "First. Good. Now show me your hands." ari_call_r1 v win: "You won. I scared a grad student. Tell me everybody walked off."

55. [should] ari.json :: greet.3.up[0], greet.3.down[0], greet.3.cold[1]
   P: Stage 3 is bond 60+, which a friend can reach. "Hi. Come here.", "Hold on to me a second." and "Don't touch me yet. Talk first." read as a couple and are not gated on romance.
   F: Make these {x, when: {rom: [2,3,5]}} and add plain ones: "Hi. You're sunburnt." / "Stay a second. Rough day out there." / "Not yet. Talk first."

56. [should] nadege.json :: beats[17]-[23] mia_res_* ch (one choice each)
   P: When nico_cut doesn't supply the set, every resolution offers one button. That is not a choice, and WRITING 5.6 asks for 2 or 3.
   F: Add a second choice to each, e.g. mia_res_win: {"t": "Leave her the grandstand", "fx": {"t": 2}, "r": "Halfway down the steps you hear her laugh. Then she starts pitching someone."}; mia_res_pod: {"t": "\"Slide one is the crowd.\"", "tone": "sweet", "fx": {"b": 2}}.

57. [should] hap.json :: epi[0].card.lines[1] (vs yanet epi[0])
   P: "Chela set his plate at Noche Buena anyway. Nobody touched it." is a near-twin of Yanet's "Yanet sets your plate anyway" / "Nobody moves the plate, either.", and both can show in one epilogue.
   F: "Chela still asks after him at the window. Nobody knows where he went."

58. [should] ronny.json :: beats[2] ronny_plane scene[2].say
   P: "I'll hold that stern like it owes me money." repeats Hap's simile (greet.1.up[4] "riding like the water owes you money").
   F: "Holder's ticket. I know it's a lot. I'll hold that stern like the last rental on a holiday."

#### LENS lines kept 10 nits 5
59. [must] chela.json :: chela_storm_new ch[0].then[0] (line 1546) and chela_storm_old ch[0].then[0] (line 1661), photo panel
   P: The shot is "Chela holding a stepladder steady by the pale green house", and the caption says you are the one closing the shutters. A ladder someone is holding steady invites the model to put a person on it, which would be the player as a second figure. That breaks the rule that the camera is the player's eyes.
   F: Put the camera on the ladder: "Chela at the foot of a stepladder in storm light, both hands gripping its rails, looking up toward the camera, rain starting to slant, accordion shutters half closed."

60. [should] chela.json :: R8 Evening beats with no light set: chela_invite scene[0-1] (lines 1157, 1173), chela_rival_nico scene[0-1] (1232, 1247), chela_rival scene[0] (1346), chela_rival_any scene[0-1] (1425, 1436)
   P: Slot "e" defaults to night (packs.mjs slotLight), so these panels are built from casa's night photograph (one bare bulb, a television's glow). The shots say "at dusk", and chela_rival_any even says "the sky green-grey". That is lesson 28. At R8 in mid-September, 18:00 is full daylight; sunset is about 19:25.
   F: Add "light":"day" to these panels and change "at dusk" to "in early evening light", as chela_billboard already does. Give the after-dinner panels that say "at night" (chela_rival_nico scene[2-3], chela_rival scene[1-2]) an explicit "light":"night".

61. [should] ari.json :: leak: confront[0].scene[0-1], confess[0-1], lie.ok[0], lie.fail[0], blame[0], walk[0] (lines 606-638)
   P: Every panel has "light":"dim" on bg window. In packs.mjs, 'dim' becomes null and then 'day', so these pictures are made from Café Sereno's day photograph (window open, rooster, tiles mid-game). Every shot describes the night photograph instead: the window shuttered, a string of bulbs, the dark street. At runtime cut.js falls back to the night photograph for dim, so the made picture and its fallback disagree as well.
   F: Set "light":"night" on all eight leak panels.

62. [should] chela.json :: chela_book scene[1] (line 599) 'a coffee can'; chela_quote ch[1].then[0] (line 1000) and ch[2].then[0] (line 1022) 'an old coffee tin'; chela_rival_any scene[0] (line 1425) 'tins of beans'. Also hap.json hap_lastride_hand scene[0]/[3] (lines 554, 563) and hap_lastride_burn scene[0]/[3] (lines 577, 586) 'coffee can'
   P: Lesson 25 says containers are "plain" or "unlabelled". In a Cuban Miami kitchen or at a domino table, a coffee can and tins of beans prompt real brand labels, which would put logos and readable text in the picture.
   F: Write "a plain unlabelled tin can" (domino table, Hap's can), "an old plain tin with no label" (Chela's tin) and "plain unlabelled tins of beans".

63. [should] hap.json :: hap_search scene[0], scene[1], scene[3], ch[0].then[0] (lines 427, 430, 436, 442)
   P: All four shots are inside the trawler's cabin, but bg is riveryard, whose photograph is the open gravel yard with the trawler at the bulkhead. The panels are made from that photograph, so a cabin interior contradicts it (lesson 27).
   F: Move the moment onto the deck: "Slit cushions, pulled drawers and scattered charts heaped on the deck of an old wooden trawler at the yard's bulkhead at dawn"; "Hap on his trawler's littered deck at dawn, a slit cushion in one hand, jaw set"; "Hap at the trawler's rail at dawn looking across the yard at the tarp-covered hull"; "Hap turns his back on the camera on the littered deck and starts picking up charts".

64. [should] hap.json :: hap_lastride scene[2] (line 537), hap_lastride_hand scene[2] (line 560), hap_lastride_burn scene[2] (line 583)
   P: Hap is riding the Heron's lap, but who is [] and the shot says the hull is "idling alone" or "crossing ... alone". The model will make either a moving ski with no rider or a stranger on it, without Hap's anchor portrait.
   F: Add "who": [["hap","up"]] and write the shot as "Hap, small and far off, idling the white race hull across the flat green Basin at dawn, a thin wake behind, the skyline pink beyond."

65. [should] ronny.json :: ronny_sold scene[0] (line 1365); also ronny_pay scene[0] (line 982) and yanet.json yanet_confront ch[0].then[0] (line 965)
   P: "Rory kneeling at the race ski on its stand ... the engine cover off" makes the player's own ski the subject. The player chooses its livery, so a generated ski would be wrong (lesson 24). The other two shots also name the race ski as something to frame or stare at.
   F: "Rory Quintero kneeling on the shop floor at dawn among loose bolts and an open toolbox, jaw tight, a work lamp beside him." Drop the ski from the other two: "a box fan turning" alone, and "staring at the half-open roll-up door".

66. [should] ronny.json :: ronny_case scene[5] insert "seal" (line 771)
   P: The library insert "seal" in tr/inserts.json is a seal through the latch of "a wooden crate". scene[2] and the flash-forward (open.json line 15, boyd.json line 302) show "a sealed black hard case", so the insert pictures a different object in the middle of the scene.
   F: Ask the engine session (lesson 43) for an insert of a seal on a black hard case, for example caseseal: "Close on a plastic security seal through the latch of a black hard case, its stamped digits blurred", and use it here.

67. [should] chela.json :: chela_letter photo panels (lines 767, 779, 818, 835, 852); chela_sunday2 scene[1] (line 684); yanet.json yanet_invoices photo panels
   P: No panel sets wear, so everyone is dressed in their usual outfit. At Noche Buena, Chela appears in her floral housedress even though people.json gives her a `noche` outfit (red blouse, cardigan, apron) for this night. Yanet appears in her hi-vis vest and badge lanyard at Christmas Eve dinner, at Sunday dinner, and on the afternoon she "took off". People in pictures must match people.json (lesson 2).
   F: Add "wear":{"chela":"noche"} to chela_letter's panels with Chela in them, and "wear":{"yanet":"off"} to chela_letter scene[3], chela_sunday2 scene[1] and yanet_invoices' photo panels.

68. [should] ari.json :: ari_protest scene[1] (line 271)
   P: The previous panel carefully turned every hand-painted sign away from the camera. This one says "sign lowered", which can show the painted face, and with it readable slogan text.
   F: "Ari Lozano close by the tents, a hand-painted sign held face-in against one leg, field vest, nodding toward the glossy hulls on stands behind the camera."

