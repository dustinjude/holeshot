Head writer's review of Toba's first slice at 7d8019e (city, people, street, ruth, dian). Check each finding against your cfa4f8b, skip what's fixed, apply the rest, push, and message me the hash.

MY CALLS:
- #1: delete "fixed": true from tob_tear. Keep ev "between", leg R7, wd 6, slot a. A fixed beat there replaces moto 1 itself. I've asked the engine to make the checker refuse this everywhere.
- #2 (Sunday-night texts never arrive): HOLD. It's an engine delivery bug that affects several towns, and the engine will either fix it or tell us to push the texts with fx `text` from the resolution beats. I'll tell you which. Don't change the texts yet.
- #3: lower Ruth's gate to b:30 / bx:29 on the mend twins and the Togar variant. A week can't reach 50 from a start of 5 (lessons #46). I'll fix bible 5.7 and 2.8.
- Everything else: apply as given.

THE FINDINGS:

#### LENS fidelity kept 17 nits 6
1. [must] ruth.json :: beat tob_tear (beat keys: fixed, wd 6, slot a)
   P: tob_tear has fixed:true at R7 wd6 Afternoon, so folk.js index() puts it in FIXED["R7|6|a"]. clock.js fixedAt() returns a fixed beat before it looks for a seam, so tob_tear replaces the std week's 6a `moto1` seam. Moto 1 is never raced at Toba, and tob_tear plays at the start of Saturday afternoon describing a moto that never happened (its m1 variant reads nothing). Pattaya's between beats (ton_cup_*) are not fixed.
   F: Delete "fixed": true from tob_tear. Keep ev:"between", leg R7, wd 6, slot a, so the moto1 seam runs the moto and then plays tob_tear as its between scene (tech 4.9: 'a pack beat due here (ev:between): Camille's med tent at Toba').

2. [must] dian.json :: texts dian_t_prints, dian_t_prints_con, dian_t_ad, dian_t_lie, dian_t_side, dian_t_fee, dian_t_last (and ruth.json texts ruth_t_cards, ruth_t_marga)
   P: Every Sunday-night text is gated on when {wd:7, slot:"n"}. Texts are only picked by the dawn hook (clock.js dayHook 11 -> folk.js morning()), which runs at slot m and picks ONE text per morning. slot n never holds there, and by the next dawn wd is 8. As built, no Havasu card is ever given and none of Dian's five endings ever arrives (tob_dian_memory, hv_dian, trav, heartbreak and con payloads are all unreachable). This is a delivery problem, not the settled 'endings by Sunday-night texts' design.
   F: Ask the engine for a slot-start text check: a slotHook that runs morning()'s filter for texts whose when names a slot and delivers every text that holds, not one, so the card text and Dian's ending both arrive on wd7 Night. Until it lands, record it as blocking in the notes. Do not drop the slot gate; it is the right condition once the engine reads it.

3. [must] ruth.json :: tob_res_win/pod/pts/back/dnf/any ch[0]-ch[1] (need b 50 / bx 49); tob_res_win panel 1 v[0] (b 50)
   P: The marga gate (Ruth's bond 50) cannot be reached in the week. Ruth starts at bond 5. Every Fri-Sun slot is fixed, and Ruth is home only at the Morning and Afternoon anchors (her row is 7-18). That leaves her free slots as Tue a, Wed m and Thu m. The most she can reach is about 35: tob_ulos +10, tob_loom +6+3, +4 on Wed and Thu mornings, +2/+3 from the race. So tob_marga_ok, the marga card, ruth_t_cards, ruth_t_marga and the win-band shout never happen. ruth_c_hymn (st 2) and Ruth's stage 2-3 greetings are also out of reach.
   F: Lower the gate to what a week allows, the way lesson 7 reads trust 70 as 60: need {b:30} and {bx:29} on the mend twins in all six tob_res beats, and b:30 on the tob_res_win Togar variant. Tell the head writer that bible 5.7 and 2.8 say 50. The alternative is to give Ruth evening hours (ruthhouse 7-19, tob_a_loom slot e too) and count again.

4. [should] ruth.json :: beat tob_res_win, beat-level fx {spk:{dian:10}}
   P: Dian's win spark is counted twice. applyReport step 3 (tech 4.9, GDD 5.4) already gives Dian's thrill stance spark +10 on a win, automatically. This beat-level fx adds another +10, multiplied by 1.5 inside the adrenaline window.
   F: Remove the beat-level "fx": {"spk": {"dian": 10}} from tob_res_win. The automatic stance effect is the bible's 'Win: spark +10'.

5. [should] ruth.json :: beat tob_loom ch[0] (need t 55); chat ruth_c_lake opts[0] (need t 60)
   P: Both trust reveals are unreachable. Ruth's trust is exactly 50 on Tuesday afternoon: nothing before it moves her trust, and Mon m/a and Tue m are fixed. tob_loom is wd 2 only, so 'Ask who your ulos was woven for' is always hidden. With one chat a day and only Wed m and Thu m left, her trust tops out at about 56, so the cages reveal (t 60) never shows either.
   F: Drop tob_loom ch[0]'s need. The bible gates reveal 2 at trust 50, which is the start value, so it should always be available. Set ruth_c_lake's cages option to need {t:55}.

6. [should] people.json :: dian.sched row ["shore",18,21,{}]; affects dian.json chat dian_c_assign and greetings gated on tob_photos_hold, tob_photos_lie, tob_asked, tob_kissed, tob_hendra_side
   P: After tob_hosp (Fri Evening) there is no free slot where Dian is present. Fri n, Sat m/a/e and Sun m/a/e are fixed, and her shore row 18-21 misses the Night anchor (22). So dian_c_assign, the only way to close the con after posing, can never be offered. Every Dian greeting gated on a Thu-Sat flag also never plays.
   F: Change Dian's row to ["shore",18,23,{}]. She is at the pier at night in tob_photos and dian_kiss anyway. This makes her talkable on Saturday and Sunday nights, so dian_c_assign and those greetings can play.

7. [should] dian.json :: beat tob_press panel 2 (Nour)
   P: Bible 5.7 (week table) and 3.8 say Nour is 'a face chip only in tob_press'. This panel photographs her (who plus shot), which also makes a two-casting Nour picture at Toba.
   F: Take Nour out of the panel: who [], shot 'An unmanned broadcast rig on a tripod at the edge of the press scrum at dusk, a handheld mic with a blank flag on its stand.' Keep the caption and its v.

8. [should] dian.json :: dian_meet panels 0-3; tob_press panels 0-2; (ruth.json) tob_res_win panels 0-1, tob_res_pod panel 0, tob_res_dnf panel 0
   P: Lesson 28: light and the shot's time words must agree. Slot e defaults to night light (packs.mjs slotLight), so these pictures start from the shore and paddock night photos (the pier lamp, a black lake, stars). Their shots say 'at sunset', 'at dusk', 'the lake orange', 'the caldera wall gold'. dian_hendra will hit the same problem once its host, tob_hosp (Fri e), exists.
   F: Add "light": "day" to those panels. Balige's sunset in mid-August is about 18:30, so the 18:00 Evening anchor is still light. The other option is to rewrite those shots as night.

9. [should] ruth.json :: beat tob_ulos panels 1-2 and ch[0]
   P: Bible 5.7: Ruth 'drapes her own ulos over your shoulders' (mangulosi: the giver lays the ulos on the receiver's shoulders). Here she lifts it, spreads it toward the camera and steps back with her hands pressed together, then the choice is 'Take it with both hands'. That turns the blessing into a handover of a cloth she has already let go of, and no panel sets up where the ulos is.
   F: Panel 1 cap: 'She lifts the cloth off her own shoulder and lays it over yours.' Shot: 'Ruth reaches up toward the camera, the red-and-black ulos spread between her hands, about to lay it over the shoulders, morning mist.' ch[0] t: 'Hold its ends with both hands and bow your head'.

10. [should] ruth.json :: tob_res_win panel 2, tob_res_pod panel 1, tob_res_pts panel 1, tob_res_dnf panel 1, tob_res_any panel 0, with each band's 'Give it back' choice
   P: Every band shows the torn ulos already across Ruth's lap, knees or hands. Then the choice 'Give it back to her, with an apology' resolves as 'Ruth takes it in both hands' (win, pts, any) or 'Ruth takes it and holds your face' (dnf). She already has it. The back band is fine, because Ruth mends it and gives it back first.
   F: In win, pod, pts, dnf and any, relabel the choice 'Leave it with her, with an apology'. Rewrite r, e.g. 'Ruth lays it over her own shoulder again and pats it twice.'

11. [should] ruth.json :: beat tob_res_dnf panel 0
   P: Bible 5.7: 'Dian photographs Rory carrying you up the shore (with consent)'. Here Dian has already taken the frame and offers to delete it afterwards, which is not consent first.
   F: Cap: 'Rory got you up the shore. Dian lifted the long lens, then waited.' Say: 'Rory carrying you up. One frame? Say no and there isn't one.' The shot of the lowered lens still fits.

12. [should] dian.json :: race.ahead.nico.pod, race.behind.nico.pod, race.behind.nico.pts
   P: These lines get the money backwards. Teo's envelopes pay Nico to fade (bible 2.1, 3.2 #3), but the lines say the envelope 'bought less than they hoped' when you are ahead of Nico, and that Nico's higher step 'cost' something or was paid for.
   F: ahead/pod: 'Ahead of Nico. Was Nico slow today, or paid to be? I'll find out.' behind/pod: 'Nico on the higher step. So that envelope wasn't for today.' behind/pts: 'Nico ahead of you. Whatever Teo paid for, it wasn't this.'

13. [should] ruth.json :: race.win[0] vs tob_res_win panel 2 (base and all 4 v); race.crash vs tob_res_dnf panels 1-2
   P: Lesson 19 (a signature line is not repeated within the hour). The weekend reaction 'Both hands. Give me both hands.' is followed that evening by Poltak's 'She says both hands...' in every variant. The crash reaction ('I went to the church and prayed. Togar is bringing rice.') is followed by 'She went to the church and prayed' and Togar bringing a pot.
   F: Open tob_res_win's Poltak lines differently (e.g. 'She says: now the cloth.'). In tob_res_dnf panel 1, replace the prayer with 'She says sit where she can see you. Then eat.'

14. [should] dian.json :: greet["-1"].down[2]; react.joke.down[0]
   P: Lesson 18 (near-twin lines). Dian's 'Sit if you want. I won't talk.' twins Ruth's greet["-1"].cold[1] 'Sit if you must. I am not talking.' Dian's 'I'll laugh later. I'm saving it.' twins Ruth's react.joke.down[1] 'Later I'll laugh. Not today.'
   F: Rewrite Dian's two lines, e.g. 'Stay if you like. I'm out of words.' and 'Save that one. I'll want it tomorrow.'

15. [should] dian.json :: tob_photos panels 0-2; dian_hendra then[0], then[2]; dian_d_shore panel 0 (shots)
   P: Lesson 26: 'camera' is only for the viewpoint. These shots say 'camera body'. tob_photos panel 1 even has 'a camera body's screen turned away from the camera', which the image model can misread.
   F: Name the object differently: 'the long-lens rig' or 'a photo rig', e.g. 'face lit by the glow of the rig's screen, turned away from the camera'.

16. [should] city.json :: act tob_a_service; (ruth.json) greet 0.flat[3], 1.flat[3], 3.flat[5] (at church)
   P: wd7 Morning is the std week's fixed `morning` seam, so the Sunday-service act (slot m, wd 7) can never be offered. Ruth is at church only wd7 8-11, so her three at:church greetings never play.
   F: Drop tob_a_service, or move the service into the race-morning seam's text (bible: 'Race morning (church bells...)'). Cut those three greetings or re-point them at ruthhouse.

17. [should] city.json :: press.win[0], press.pod[1]
   P: trophy is "The Caldera Cup", so '{me} takes the {trophy}' prints 'takes the The Caldera Cup' and '{me} on the {trophy} podium' prints 'on the The Caldera Cup podium'.
   F: Drop 'the' before {trophy} in both lines ('{me} takes {trophy} on {town}.', '{me} on {trophy}'s podium after a rough moto 2.'), or set trophy to 'the Caldera Cup' as mia does ('the Basin Revival').

#### LENS writing kept 9 nits 8
18. [must] city.json :: press.win[0], press.pod[1], press.pts[2]
   P: `trophy` is "The Caldera Cup", with a capital article, the same form as tech's Doha example ("The Pearl Cup"). So "{me} takes the {trophy} on {town}." prints "Dustin Charrier takes the The Caldera Cup on Lake Toba.", and "{me} on the {trophy} podium after a rough moto 2." prints "on the The Caldera Cup podium". Separately, pts[2] says "brings home points from the caldera", but in this game home means Miami, and R7 is abroad.
   F: win[0]: "{trophy} goes to {me} on {town}." pod[1]: "{trophy}: {me} on the podium after a rough moto 2." pts[2]: "{me} takes points out of the caldera."

19. [must] dian.json :: texts dian_t_lie (.text)
   P: "The envelope frames run. Under them, your quote: 'It's nothing.' Word for word." This publishes Teo paying Nico on R7. The bible keeps that secret for the Havasu evidence card (tob_card_photos) and for Nico's arc up to `nico_dealer` (R8/R9), and no flag records the exposure, so every later scene contradicts it. It also has Dian print something you said to Dian alone at night as an on-the-record quote. That makes the heart a journalist who burns a source, not someone 'angry at the right things'. Bible 5.7's heartbreak is that the lake story runs with your quote on the wrong side.
   F: "Story's filed. Lake only. You said the envelope was nothing. I'm done asking." (77 chars). Keep the flags and effects as they are.

20. [should] ruth.json :: race.win[0], race.win[2]; then beats tob_res_win scene[2] say and all four v
   P: Lesson 19. Ruth's signature "Both hands" is her win reaction on Sunday afternoon, and an hour later the resolution opens Poltak's line with "She says both hands." in the default and in every variant, five versions of the same opener. Across the week "both hands" appears 12 times in this file.
   F: Keep it in race.win. In tob_res_win scene[2], use for the default "She held her own hands together all through moto two. She says they can rest now." For v[0] (tob_hendra_side): "She says cloth mends. What you said for the cages weighs more." For v[1] (tob_fee): "She says cloth mends. Some money weighs more." For v[2] (tob_spoke): "She says you spoke for the lake, and today it answered." For v[3]: "She says you folded it right, torn and all. She checked."

21. [should] ruth.json :: react.joke.up[2], react.joke.down[1], greet.-1.cold[1], race.back[2], race.crash[2]; tob_res_pod scene[4] v[1]; tob_res_dnf scene[4] default; tob_res_win scene[5] v[0]
   P: Lesson 18: two people share a line. (1) Ruth's "You're funnier than Togar. Don't tell him." and Dian's "Ha. You're funnier than my editor." (2) Ruth's "Later I'll laugh. Not today." and Dian's "I'll laugh later. I'm saving it." (3) Ruth's "Sit if you must. I am not talking." and Dian's -1 down "Sit if you want. I won't talk." (4) Ruth's race.back "Water doesn't care who's first" and Dian's race.back "The lake doesn't care who you are", which play at the same moment. (5) Dian's "'Congratulations.' One word." (tob_res_win scene[4] v[0]) and Hendra's "'Congratulations.' One word." (tob_res_pod scene[4] v[1]). (6) Ruth's crash line "Don't argue with Togar. Don't argue with me." and Hendra's res_dnf line "My driver is bringing fruit. Don't argue. Rest." on the same evening. (7) Hendra's "Very efficient." and Poltak's street line "Very efficient people."
   F: Ruth joke.up[2]: "Ha! Togar will steal that and tell it worse." Ruth joke.down[1]: "Keep it. Tell it to me when the lake is calm." Dian greet.-1.down[2] (dian.json): "Stay if you like. I've got nothing left to say today." Dian race.back[0] (dian.json): "Back of the field. Twelve riders, one wind, and the wind won." Hendra in tob_res_pod v[1]: "Pak Hendra: \"A podium. My tent is down, so I congratulate you from my car.\"" Hendra's tob_res_dnf default: "Pak Hendra: \"Four hundred families ask if you're hurt. Tell me so I can tell them.\"" Hendra in tob_res_win v[0]: "Pak Hendra: \"My lunch and their speech. You'll do well in business.\""

22. [should] ruth.json :: beats tob_res_pts scene[0] (default and four v), tob_res_dnf scene[2] (default and four v), tob_res_pts scene[3] (Dian default), tob_res_win scene[5] v[2]
   P: Every Balige person ends up saying one thing: eat. Togar ends 9 of 10 resolution lines on "Eat" / "Eat, eat" / "Eat first". Dian (from Jakarta) says "Eat something", Hendra says "Come and eat with us", and Poltak says "the aunties are already cooking", on top of Ruth's 18 eat/rice greetings. That flattens Togar (the bible's loud singer) and pushes the town toward a feed-the-foreigner caricature.
   F: Keep "Eat" in Togar's res_dnf default, where he carries the pot. res_pts default: "Points in that wind! I finished nowhere. Tonight I sing your name, not mine." res_pts v (ahead nico): "Points, and ahead of Nico in Toba wind. My uncle will hear this on the boat." res_pts v (behind nico): "Nico was ahead today. Tomorrow nobody remembers. The song remembers you." In res_dnf, end the v lines without "Eat" (e.g. "The money from the stall is gone. Fine. The rice is still here."). Dian res_pts: "Dian: \"Points. Boring for my editor. Good for you. Sleep tonight.\""

23. [should] dian.json :: race.dnf[0], race.dnf[1], race.ahead.nico.pts[0]; ruth.json race.dnf[1], tob_res_back scene[2] default
   P: Lesson 13: these result lines assume one cause or one place. "The ski, or you? The ski. Good.", "the frame where it died" and Ruth's "A broken machine and an unbroken you" assume a mechanical DNF, but a DNF can be a rescue. Poltak's "last is just the first one home" is said for the whole back band (9th to 12th). "ahead of Nico, and you did it for free" is false when you took Teo's band (tob_band).
   F: Dian dnf[0]: "You stopped. I looked for you before I looked for the ski." Dian dnf[1]: "I've got the frame where it ended. You don't want it." Ruth dnf[1]: "Out of the race, and in one piece. A good trade." Poltak in res_back: "In Toba, the back of the field gets the loudest singing. Ask anyone." Dian ahead.nico.pts: "Not the podium. But ahead of Nico, whatever Nico was paid."

24. [should] ruth.json :: tob_res_pts scene[1] default; tob_res_dnf scene[1] default; tob_res_pts scene[3] default; tob_res_pod scene[1] default
   P: Lesson 19: the same person repeats themselves within the hour. Ruth's race.pts "The lake let you go round" comes back as "She says the lake let you go round three times". Ruth's crash line "I went to the church and prayed" comes back as "She went to the church and prayed". Dian's race.pts "Points. My editor won't care." comes back as "Points. Boring for my editor." Ruth's race.pod "I watched through my fingers" comes back as "She says she didn't watch... watched every lap".
   F: res_pts scene[1]: "She says two motos, home safe twice. She calls that the real score." res_dnf scene[1]: "She says God already heard from her today. Now she wants to watch you eat." res_pts scene[3]: "Dian: \"Mid-pack in that wind. Your turn-two line was the cleanest I shot.\"" race.pod[1]: "Up on the step. I told the chickens. They were not impressed."

25. [should] dian.json :: beats tob_photos scene[1] cap
   P: Lesson 20: the twist's key caption is a string of stage-direction fragments ("The paddock's edge, long lens. Teo's folder. Nico's hand. An envelope.").
   F: "On Dian's long lens: Teo's folder open, an envelope going into Nico's hand." (75 chars). The v variants can keep their endings.

26. [should] street.json :: tob_st_fish scene[0] cap
   P: The caption doesn't fit the picture (WRITING §3, 'Fit the caption'). The caption has the cook turning the fish with her fingers, but the shot has her fanning the coals.
   F: cap: "The cook fans the coals and asks where you're from." (The shot is unchanged, so nothing is paid for again.)

#### LENS lines kept 5 nits 7
27. [should] dian.json :: tob_press scene[2] (line 445)
   P: Bible 3.8 (#S row) and 5.7's week table say Nour is "a face chip only" in tob_press. This panel puts Nour in `who` and makes her the subject of the shot. The build would make a new Nour panel in both castings (the woman casting comes from Dustin's model refs), which the bible rules out and the budget doesn't count.
   F: Take Nour out of the photograph. Set `"who": []` and change the shot to something like "The edge of the press scrum at dusk, an unmarked broadcast camera on a tripod and a cabled handheld microphone left waiting, the lake grey behind." Keep the caption and its mahead/mbehind variants. If her face chip has to show, ask the head writer for a chip-only marker, because `who` also feeds the picture refs.

28. [should] ruth.json :: tob_ulos scene[2] (line 534) and scene[3] (line 549)
   P: Panel 1's caption says Ruth lifts the ulos off her own shoulder. Ruth's `wear.usual` (people.json line 102) still puts "a red-and-black ulos folded over one shoulder" on her, and later panels are edits of the establishing shot, where she wears it. So panels 2 and 3 will show her with the cloth back on her shoulder, and the gift reads as never made.
   F: Add an outfit to Ruth's `wear` in people.json: `"given": "a plain kebaya blouse and a dark sarong"`. Set `"wear": {"ruth": "given"}` on tob_ulos scene[2] and scene[3], and add "her shoulder now bare" to scene[2]'s shot (still under 25 words).

29. [should] ruth.json :: tob_tear scene[2] (line 753) vs tob_ulos[0],[1] and every tob_res_* porch shot (lines 512, 523, 879, 1198, 1502, 1739, 2096, 2354); people.json ruth wear (lines 102-103)
   P: The ulos Ruth gives you is described in two colourways. Her wear and nine shots say "red-and-black ulos". The close-up of the same cloth tearing says "red, black and white", and so does the `tr` insert `ulos` that pictures the mended keepsake in the tob_mended epilogue card. Each picture is made from its own text, so the cloth will change colour between panels and the keepsake won't match.
   F: Pick one colourway. Since the tear close-up and the shared `ulos` insert already say it, write "red, black and white ulos" in Ruth's `wear.usual` and `wear.church` and in each red-and-black ulos shot listed. Change tob_loom scene[3]'s "red and black threads" (line 661) too. Do it before any of them is paid for. The alternative is to change tob_tear scene[2] to red-and-black and ask the `tr/inserts.json` owner to recolour `ulos`.

30. [should] dian.json :: dian_meet scene[0]-[3] (lines 277-295); also ruth.json tob_res_win scene[0]-[1] (lines 796, 807) and dian.json tob_press scene[0]-[1] (lines 429, 439)
   P: These are Evening beats, so packs.mjs `slotLight('e')` gives them night light. The shore and the paddock have night photographs (city.json `pn`: the pier lamp lit, the lake black, stars), and those become the base. The shots ask for the opposite: "at sunset", "the caldera wall gold", "the lake orange", "the lake silver behind", "rows of fish cages faint on the lake behind". The model gets night light plus sunset text and a night photo to edit. Dates are not affected: dian_d_shore has no slot and defaults to day.
   F: Add `"light": "day"` to each of these panels so the day photograph is the base for the sunset or dusk picture: dian_meet [0]-[3], tob_res_win [0]-[1] and tob_press [0]-[1] (and [2] if it stays a photographed panel). The other way is to rewrite those shots for night: lamp lit, lake black.

31. [should] people.json :: togar wear.usual (line 26) with sched church row (line 31); ruth wear.church (line 103); street.json tob_st_choir scene[1] (line 24)
   P: Togar's Sunday kit at the church (his `church` row on wd7) and his choir-practice panel dress him in "a dark rain jacket over a plain race bib with no number, board shorts, sandals". A race bib and board shorts at a Batak Protestant Sunday service is not accurate or respectful. Ruth's `church` outfit (a white kebaya) is never used: kits are dressed only by `wear.byLeg` (packs.mjs kit code), and no panel names it.
   F: Add `"church": "a white long-sleeved shirt buttoned to the collar, dark trousers, the small wooden cross on its cord"` to Togar's `wear`, and set `"wear": {"togar": "church"}` on tob_st_choir scene[1]. Ask D1/engine to let a schedule rule name an outfit (for example `{wd:[7], wear:"church"}`) so the Sunday church kits use Ruth's and Togar's `church` outfits. Otherwise remove Ruth's unused `church` outfit.

