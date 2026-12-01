Head writer's review of your first slice (be75de5: city, people, faisal, hamad). Three independent reviewers (fidelity, writing, hard lines) read it, and every finding below was checked by a second agent trying to refute it; these survived. Fix them on top of e91ded1, push, and message me the hash.

Duplicates: 12=28=32 (Teo's look), 7=18 (Faisal's laugh), 9=17 (karak bill), 13=21=22 (Joy and Sacha in the bands), 2=3=23 (Hamad's card), 11=35 (Nico at the dhow dinner), 14=20 (Faisal on Teo). For each pair, apply one fix that satisfies both.

My calls where a finding offers options:
- #1: delete `rental:true`. The club ski is the wd1 ride's business; if you need a marker, use the flag doh_club_ski.
- #4: gate hamad_offer at t 60 and widen it to wd [3,4]. A town week cannot reach 70 from a start of 50, so in a town week, read the bible's trust-70 tier as 60. Apply the same rule to any other 70 gate in Doha.
- #5: drop `slots:2` and add the doh_portoffice beat on R1 wd4 Morning, as suggested.
- #6: keep "by noon" everywhere.
- #15: set joy teo 2, faisal teo 1 and hamad nico 1, the bible's values.
- #16: the player was raised by their grandmother Chela from age twelve. There is no mother in the player's life. Every reference goes to the grandmother.
- #19: use the dates-out, timber-home fix, and add Bombay to allow.
- #34: use "helmet".

Then the same lens on your other files: check sacha, joy, anil and street for the same classes of problem before I send their review (it's running now):
- a look in a shot that differs from the bible or people.json;
- a variant that doesn't fit its picture;
- a greeting that names a day;
- a "will remember" with nothing that reads it;
- mother or father references;
- a reveal gate at or below the starting value;
- a duplicated line;
- a screen facing the camera.

THE FINDINGS:

#### LENS fidelity kept 15 nits 11
1. [must] faisal.json :: beats doh_held, ch[1] "Take Faisal's coffee and his yard", fx.rental
   P: `rental:true` is the leg's freight-or-rental state. GDD 4.4 and 5.1 define a rental ski as turning −0.01 until Wrench 3, and tech 4.9 lists it on the edge sheet. Bible 5.1 only lends a club ski for the wd1 course ride. Nothing in the slice sets it back to false, so the penalty stays on all weekend even after Faisal's way frees the container on Thursday. With Anil's way it stacks with Anil's own turn −0.01 edge, giving −0.02. The kind choice ends up costing more than 'Wait'.
   F: Delete `"rental": true`. The borrowed club ski belongs to the wd1 `ride` seam ('on a borrowed club ski if the container is still held'). If the engine needs a marker, set a doh flag such as `doh_club_ski` and have the seam read it. If you keep `rental`, add `"rental": false` to doh_stamp ch[0] (Faisal's way) and ch[2] (Call Teo).

2. [should] faisal.json :: beats doh_res_win, doh_res_podx, doh_res_pts, doh_res_back, doh_res_dnf: ch[0] 'Accept Hamad's pump for Havasu' need; also hamad.json texts hamad_t_card when
   P: The card is gated on `sto:{hamad:2}`, which is Hamad's stage 2: bond 35 or more. Bible 5.1 gives the card only when Hamad's bond is 40+.
   F: In faisal.json use `"need": {"b": {"hamad": 40}, ...}`, keeping `ahead:"nico"` where it is already there. In hamad_t_card use `"b": 40` in place of `sto` (k is Hamad there).

3. [should] faisal.json :: beats doh_res_* ch[0] need (Hamad's card)
   P: Bible 5.1 and 2.8 say a town leaves one card, and if both are earned you choose on Sunday night. The resolution's Hamad-card choices do not check `doh_card_anil`, though hamad_t_card does. Nothing in the slice offers Anil's card or the choice between the two. The checker warns that `doh_anil_way` is set but never read, so Anil's way earns nothing yet.
   F: Add `"noflag": "doh_card_anil"` to every Hamad-card `need`. In anil.json, read `doh_anil_way` and gate Anil's card on `noflag: doh_card_hamad`. When both are earned, offer them side by side in one place: a wd7 Night text in the style of hamad_t_card with two opts, 'Hamad's pump' and 'Anil's part'.

4. [should] hamad.json :: beats hamad_offer, when `{t:50}` and wd 3
   P: Trust starts at 50 (mkp t:50), so this gate does nothing. The offer abroad is Hamad's trust-70 reveal in bible 5.1, and here anyone passing on Wednesday evening hears it. The beat also has a single slot (wd3 Evening), and Faisal's doh_tellhamad and Hamad's 'ride abroad' ending both depend on having seen it.
   F: Gate it above the starting value: `{"t": 60, "know": 2}`, or ask the head writer to restate the 70 tier as reachable in one week. Widen the slot to `"wd": [3, 4]`; Hamad is at the dhows 18–21 every evening and wd4 Evening is free.

5. [should] faisal.json :: beats doh_stamp, ch[0] "Faisal's way", fx.slots
   P: From wd3 Afternoon, `slots:2` passes Wednesday Evening and Night. Bible 5.1's cost is 'this afternoon and tomorrow morning: no Thursday free slot'. As written the player keeps Thursday morning and loses Wednesday evening instead, which is hamad_offer's only slot and one of Sacha's and Anil's souq evenings. Faisal's way therefore locks out Hamad's offer scene.
   F: Drop `slots:2`. Add `cue` for a short fixed R1 wd4 Morning beat, e.g. `doh_portoffice` gated on `flag: doh_faisal_way`, that takes Thursday morning and says the box is yours by noon. Alternatively, have the engine owner confirm `slots` can skip straight to wd4 Afternoon.

6. [should] faisal.json :: greet 1 up {when doh_teo_help}; beats doh_stamp_freed panel 1 (Anil); vs doh_held panel 2 and ch[0].r, and hamad.json greet 0 flat
   P: The timing of the clearance contradicts itself. Teo says 'I can have it open by noon', ch[0].r says 'open by noon' and Hamad says 'by noon'. Faisal says 'in one hour' and Anil says 'One hour. Nobody clears a box in one hour.' The cap 'open since Monday noon' agrees with noon. Bible 3.7 says 'in an hour'; 5.1 says 'by noon'.
   F: Pick one. For example, keep noon and change Faisal to 'Teo opened your box by noon. Sit.' and Anil to 'One morning. Nobody clears a box in one morning. I have tried for twenty-two years.'

7. [should] faisal.json :: chats faisal_c_family opts[0].r; react.joke.up; vs hamad.json doh_drag panel 2 cap and ch[0].lose.then
   P: The duel's payoff is that Faisal laughs for the first time (bible 5.1). doh_drag says 'Nobody on the quay has ever heard him laugh' and that Hamad stares 'as if the sea had spoken'. But a stage-0 chat available from Monday has 'Faisal laughs until he has to put the cup down', and his joke reactions open with 'Ha!'.
   F: Turn the earlier laughs into smiles. faisal_c_family r: 'Faisal smiles into his cup and is quiet a long time.' joke.up: drop the 'Ha!' openers, e.g. 'I will tell my wife that one. She will not laugh.' These are text only, so no picture changes.

8. [should] faisal.json :: beats doh_dhow ch[0] 'Back yourself for the podium' (remember:"faisal")
   P: The choice shows 'Faisal will remember that.', but no Faisal line reads `flag: doh_bet` as set. Only the stage-3 up greeting reads `noflag`, and Hamad has one stage-1 cold line. Bible 1.7 says the game keeps that promise.
   F: Add `{x, when:{flag:"doh_bet"}}` lines to Faisal's greet 1, 2 and 3 cold pools, e.g. 'You ate Teo's lamb and took his paper. The coffee is still hot.' Add a `v` on `flag: doh_bet` to the Faisal panel of doh_res_win and doh_res_podx, e.g. 'Teo's money and my grandfather's clip. Keep them in different pockets.'

9. [should] faisal.json :: beats doh_res_pts panel 0 v[0], panel 1 default say, ch[2] 'Pay the karak bill'
   P: The karak stake was set at Thursday's drag, but Hamad says 'Fourteen karak, Monday to Saturday'. The lines also assume you lost: with `doh_drag_won` Hamad pays (his own greeting says 'on my account'), yet the cap, his line and the $30 choice still call it your bill.
   F: Change the text to 'Thursday to Sunday'. Add a panel-1 `v` `{flag:"doh_drag_won"}` such as 'My karak bill, for the yard. I will keep it. For my memoir.', and a matching panel-0 variant. Gate ch[2] with `"need": {"noflag": "doh_drag_won"}`.

10. [should] faisal.json :: beats doh_res_back panel 0 (shot, v behind nico) and ch[2] 'Help Hamad load'
   P: The shot is 'Faisal sits alone under the yard's awning', but the variant puts Hamad and Rory loading across the yard. WRITING §3 says variants must fit the same picture. 'Help Hamad load' is also offered when you finished ahead of Nico, where Hamad isn't loading.
   F: Drop 'alone' from the shot and add 'Hamad and Rory loading a ski trailer in the background', with hamad in `who`. Gate ch[2] with `"need": {"behind": "nico"}`, or reword it to fit both cases ('Help Rory load').

11. [should] faisal.json :: beats doh_dhow panel 0, v `flag: doh_joy_log`
   P: The variant 'Nico sits at his right hand' puts Nico at the head of the table, but Nico is not in `who` and the shot ('Teo at its head, Faisal at the tiller') does not include him. The variant does not fit its picture (WRITING §3).
   F: Add `["nico","up"]` to `who` and put 'Nico at his right hand' in the shot; Nico at the paddock's dinner works for both texts. Alternatively, reword the variant so Nico is off frame.

12. [should] faisal.json :: beats doh_held panel 2 shot
   P: 'Teo in a pale linen suit' contradicts Teo's look in bible 3.7 ('a pale-blue guayabera, pressed grey trousers, polished loafers, a leather document folder'). The picture is made from the shot, so his first panel would show the wrong clothes.
   F: 'Teo in a pale-blue guayabera on the quay in morning sun, a leather folder under one arm, phone in hand, smiling apologetically toward the camera.'

13. [should] faisal.json :: beats doh_res_back and doh_res_dnf panel 0 v; Joy and Sacha across all doh_res_* beats
   P: Bible 5.1 asks for a Camille-ahead and a Camille-behind line in every band, and one line per band from the hero, the heart and the wire, placed by the keeper's writer. back and dnf have no Camille variant. Joy appears in no band. Sacha appears only in pts, via doh_sacha_recused.
   F: Add `{when:{ahead:"camille"}}` and `{when:{behind:"camille"}}` caps to doh_res_back and doh_res_dnf. Put one Joy line in each band as a `v`, e.g. her pillow note, with 'Room service is on the house.' on pod. Put one Sacha line ('Clean ride.') in each band, keyed on Sacha's met flag.

14. [should] faisal.json :: chats faisal_c_teo line; greet 1 up {when doh_teo_help}
   P: Bible 5.1 says Faisal 'Never says anything about Teo directly', and people.json `v` repeats it. Yet the chat has him say 'Teo? He is very generous. Generous men always have a reason.' and a greeting calls Teo's clearance 'Remarkable.'
   F: Make him deflect: 'Teo? The coffee is getting cold. Drink.' The opts' r 'Faisal pours more coffee instead of answering' already fits. Greeting: 'Your box is open already. Sit.'

15. [should] people.json :: joy.ties.teo, faisal.ties.teo
   P: Ties are leak weights from 1 to 3 (bible 3.1). Bible 5.1 gives Joy 'Teo 2' and Faisal 'Teo 1 (wary)'; the file has -1 for both. That is off the scale and cuts the Joy–Teo channel her twist rests on.
   F: Set joy `"teo": 2` and faisal `"teo": 1`. Ask the head writer whether Hamad's `"nico": -1`, taken from the tech example, or the bible's 1 is meant.

#### LENS writing kept 16 nits 13
16. [must] faisal.json :: greet.0.flat[0], greet.1.up[1], chats[3] faisal_c_family (line and opts[0]), race.remote.back[0]
   P: Faisal keeps asking after the player's mother ("Your mother?", "Your mother is well? Tell her an old captain asks.", "Your mother knows you race...?", "Call your mother."), and the player's choice "She thinks it's a lake" speaks about her. In canon the player was raised by their grandmother Chela from age twelve, "when there was nobody else" (bible 4.4). Every one of these lines lands on that wound, and the player's own choice describes a mother who isn't there.
   F: Make it the grandmother, which also mirrors Faisal raising Hamad: greet.0.flat[0] "As-salamu alaykum. Your family is well? Your grandmother?"; greet.1.up[1] "Your grandmother is well? Tell her an old captain asks after her."; faisal_c_family line "Your grandmother knows you race on the sea in a foreign country? Truly?" ("She thinks it's a lake" still works); remote.back[0] "The sea humbles everyone. Call your grandmother. She is waiting." Make the same change in people.json faisal.v if live lines are meant to follow it.

17. [must] faisal.json :: beats[7] doh_res_pts, scene[1].say and scene[0].v[0].cap
   P: Hamad's receipt line, "Fourteen karak, Monday to Saturday. I will keep the bill. For your memoir.", has no condition, so it also plays when you WON the drag (doh_drag_won), when Hamad owes the karak (his own greeting says "The yard is drinking karak on my account"). The drag is Thursday, so "Monday to Saturday" can't be right. Fourteen for a whole yard over a week also undercuts "The yard drinks a great deal of karak" and his text "The yard drank eleven karak today". The cap variant "Hamad has kept your karak bill for the week" has the same drag-won problem.
   F: Base say: "Ninety-one karak, Thursday to Sunday. I kept the bill. For your memoir." Add a v ahead of it with when {flag:"doh_drag_won"}: "My bill. Sixty-three karak since Thursday. The yard has never been so awake." Give the cap variant when {behind:"nico", noflag:"doh_drag_won"}, or reword it to "Points, Nico ahead. Hamad has kept the karak bill. Framed, nearly."

18. [should] hamad.json :: beats[2] doh_drag, scene[2].cap
   P: "Nobody on the quay has ever heard him laugh" sets up the duel's payoff (the bible's "Faisal laughs for the first time"), but Faisal laughs freely before Thursday in faisal.json: chats[3].opts[0].r "Faisal laughs until he has to put the cup down", react.listen.up "Ha! Go on.", react.joke.up "Ha! I will tell my wife that one." A player who joked with him on Monday sees the payoff contradicted.
   F: Narrow the claim so both can be true: "Faisal has brought his own chair. Hamad has never once heard him laugh at a race." (81 chars). The lose-then cap ("Hamad stares at him as if the sea had spoken") then still lands.

19. [should] faisal.json :: chats[2] faisal_c_dhow line; also people.json faisal.know[1]
   P: "Zanzibar. Mombasa. Mumbai. Timber out, spices home." gets the trade backwards. Gulf dhows sailed out with dates and brought East African mangrove timber home, because the Gulf has no timber, and anyone in Doha with a dhow-trading family would know it. A captain of 64 who sailed there in the eighties would also still say Bombay. people.json's know line ("to East Africa and India with timber and spices") will feed the same mistake into live lines.
   F: Line: "Mombasa. Zanzibar. Bombay, it was then. Dates out, timber home. I miss it every day." (84 chars; add "Bombay" to city.json allow). know[1]: "In the eighties he captained a trading dhow to East Africa and India: dates out, mangrove timber and spices home. He misses open water every day."

20. [should] faisal.json :: chats[4] faisal_c_teo line
   P: "Teo? He is very generous. Generous men always have a reason." is a direct verdict on Teo. The bible's voice rule for Faisal is "Never says anything about Teo directly", and his best Teo lines elsewhere work by sidestepping ("He pays for the boat. I steer it.", "A fast stamp is a gift..."). This one spells out the subtext.
   F: Line: "Teo? I am an old captain. I talk about boats. Ask me about boats." Opts: "Ask again" (t +2, r "Faisal pours more coffee instead of answering."), keep "Say Teo helped you", and replace "Drop it" with "Ask about boats" (b +2, r "Faisal smiles. That was his answer.").

21. [should] faisal.json :: beats[7] doh_res_pts, scene[2].v[0] (when doh_sacha_recused)
   P: Faisal says "Your phone. Someone writes \"Clean ride.\" Only that? A careful person." A courteous elder reading a guest's phone over their shoulder and commenting on their love life is out of character. It also replaces his grandfather line, which is the scene's purpose, and it is the only one of the hero, heart and wire lines the bible asks for.
   F: Keep Faisal's grandfather line in every case, and add Sacha's text as its own caption-only panel or as a v on panel 0: "Your phone buzzes. Two words from Sacha: \"Clean ride.\" Nothing else." (68 chars).

22. [should] faisal.json :: beats[4]-[9] doh_res_* (all bands)
   P: Bible 5.1 says the hero, heart and wire each give one line per band and the keeper's writer places them. Joy has no line in any band, and Sacha has one, misplaced (see the previous finding). The bible's band texture for Joy (a note on your pillow, "Room service is on the house." on a podium) is missing, so the town's last scene is only the grandfather and grandson.
   F: Add a v per band to the last panel or a short caption panel. Joy, pod: "A note on your pillow, in Joy's hand: \"Room service is on the house.\""; dnf: "A note on your pillow: \"The hotel doctor is on call. So am I.\"". Sacha (when doh_sacha_recused): the "Clean ride." text from the previous finding. Ask the Joy and Sacha writers for their exact words.

23. [should] faisal.json :: beats[4] doh_res_win, [5] doh_res_podx, [7] doh_res_pts, [8] doh_res_back, [9] doh_res_dnf: ch[0] "Accept Hamad's pump for Havasu"
   P: The choice offers to accept a pump nobody has offered. No panel in any band has Hamad mention Havasu or the pump, so the player is shown an answer to a question that was never asked.
   F: Give Hamad's panel a v with the choice's own condition, so the offer appears exactly when the choice does. For example in res_win scene[1]: v {when:{sto:{hamad:2}}, say:[["hamad","You beat the one who laughed at me. At Havasu, my pump is yours. If you want it."]]} (80 chars). Do the same in the other bands, or add a one-line Hamad panel there.

24. [should] faisal.json :: beats[7] doh_res_pts, scene[0].cap
   P: "Points. Quiet respect. Tea. Faisal pats the empty cushion." is the bible's table shorthand ("Quiet respect; tea") pasted into a caption. It reads as stage directions, and it says tea while the shot shows Faisal's coffee pot.
   F: "Points. Nobody makes a speech. Faisal pats the empty cushion and pours." (71 chars).

25. [should] faisal.json :: greet.-1.down[1]; and hamad.json greet.-1.down[1]
   P: Faisal and Hamad have the identical line "I have nothing to say that would help either of us.", and their other -1 down lines are near-twins ("Not today." / "Not today, please."). Two distinct men sound copy-pasted.
   F: Faisal: "My grandfather said: check a frayed rope every time. Go and ride." (65 chars). Keep Hamad's line, or give him "Excuse me. I am being polite with the ski today."

26. [should] faisal.json :: race.back[2] and beats[8] doh_res_back scene[1].say
   P: On a back-of-the-field Sunday, Faisal's race reaction can be "Four generations on this water, and it still humbles us all.", and that evening's resolution opens with the same sentence. The race.back and remote.back pools also both say "The sea humbles everyone." The bible's signature line loses its force by being said twice in an hour.
   F: race.back[2]: "Back of the field. My grandfather had seasons like that. Then pearls." Keep the full sentence only in doh_res_back, where it belongs.

27. [should] faisal.json :: greet.3.up[2], greet.3.flat[4], greet.2.down[1]
   P: These greetings name days that can be wrong when they play. "She says bring you to eat. Friday." (Friday is all fixed beats, and the greeting can show after Friday has passed); "Inshallah the sea is gentle with you Saturday." (wrong on Sunday); "The race is not until Saturday. Today you can be tired." (wrong on Saturday or Sunday, and stage 2 is reachable by then).
   F: "I told my wife about you. Next year you eat at our house. No excuses."; "Inshallah the sea is gentle with you this weekend."; "Today you are allowed to be tired. Tomorrow, we see."

28. [should] faisal.json :: beats[0] doh_held scene[2].shot
   P: Teo is shot "in a pale linen suit", but his canonical look (bible 3.7) is a pale-blue guayabera with a leather document folder under one arm. His first Doha picture would show a different man from his anchor portrait.
   F: "Teo in a pale-blue guayabera on the quay in morning sun, a leather folder under one arm, phone in hand, smiling apologetically toward the camera." (25 words). Fix it before C0 freezes the tags.

29. [should] hamad.json :: texts[0] hamad_t_water; faisal.json beats[9] doh_res_dnf scene[0].v[1]
   P: The bible gives "Next time, my water." to DNF with Nico ahead. The text's when is only {behind:"nico"}, so it fires for podium and points too (where Hamad's race line is already "Next year."). In the DNF case the player gets the same words twice in one evening: the resolution caption reports the voice note, then the Night text repeats it.
   F: Add res {band:"dnf"} to hamad_t_water's when, and drop the quote from the res_dnf caption: "Faisal brought dates. Hamad sent a voice note. You can guess what it says."

30. [should] hamad.json :: greet.-1.cold[2]
   P: "I know where to find you, if I need to." reads as a threat, out of character for a deadpan, formal 24-year-old whose cold is courtesy (people.json: "Perfectly courteous and completely shut.").
   F: "Good day. I have a race to prepare. So do you." (46 chars).

31. [should] hamad.json :: greet.1.cold[3]
   P: "You stood with them on the quay. Never mind." has no condition, so it plays for players who defended Hamad from Nico and is a non sequitur for them. The "Laugh" choice in doh_rebound sets no flag that could gate it.
   F: Add flag doh_hamad_laughed to doh_rebound ch[2] (Laugh) and give this line when {flag:"doh_hamad_laughed"}, or replace it with "Hello. I am busy. You are standing in my light."

#### LENS lines kept 6 nits 5
32. [should] faisal.json :: beat doh_held (beats[0]) scene[2].shot, line 503
   P: Teo is described "in a pale linen suit". His Look in bible 3.7 is a pale-blue guayabera, pressed grey trousers, polished loafers, a leather document folder always under one arm and reading glasses on a cord. This establishing shot is where he first appears in the season, and the picture contradicts the anchor every later panel is built from.
   F: "Teo in a pale-blue guayabera on the quay in morning sun, a leather folder under one arm, phone in hand, smiling apologetically toward the camera."

33. [should] faisal.json :: beat doh_res_win (beats[4]) scene[1].shot, line 966
   P: "his phone held up toward the camera showing a race replay" asks the model to draw the race on a screen that faces the lens. That replay is your winning ride, so it would show the player on the ski (the player is never in shot, bible 1.10, WRITING §3). A phone screen facing the camera also invites UI text.
   F: Turn the screen away: "Hamad grinning on an upturned crate in the yard at dusk, watching a replay on his phone, its glow on his face."

34. [should] hamad.json :: epi[0].card.pic, line 455
   P: The card for "Hamad took the ride abroad" uses the insert `prayercard`. In tr/inserts.json that is "a small faded prayer card taped to the lid of a red rolling toolbox, its picture worn soft", a devotional picture card. It does not match a Qatari Muslim family's ending (Hamad's own token is his grandfather's prayer beads), and it does not match the card's own text, which is about a ride abroad.
   F: Use `"pic": "helmet"` (a race helmet on a pit cooler, salt on the shell), which fits the paddock abroad. Or use the place `yard`.

35. [should] faisal.json :: beat doh_dhow (beats[3]) scene[0].v[0].cap, line 807
   P: The doh_joy_log variant says "Nico sits at his right hand", but the panel's `who` is only Teo and Faisal, and the shot puts nobody at Teo's side. WRITING §3: "Variants (v) must fit the same picture."
   F: Either add Nico to `who` and to the shot for every variant ("...Teo at its head with Nico at his right hand, Faisal at the tiller"; the base caption still reads true), or reword the variant so it places nobody in the frame, e.g. "Teo paid for the boat. You think of Joy's log: Nico, his suite, midnight."

36. [should] faisal.json :: beat doh_res_win (beats[4]) scene[0].v[1].cap (ahead: camille), line 954
   P: "At the gate, Camille stops: ..." puts Camille in the yard picture, but the shot and `who` hold only Faisal, Hamad and the clapping crew. The caption contradicts the photograph (WRITING §3, "Fit the caption").
   F: Report it without staging her: "The yard cheers. Word comes up from the quay: Camille said, \"Swimming pool. Hm.\"" (under 90 characters).

37. [should] faisal.json :: beat doh_res_pod (beats[6]) scene[2].shot, line 1232
   P: "one hand resting on his shirt pocket": Faisal's wardrobe in people.json is a white thobe and ghutra, so "shirt" pushes the model toward the wrong garment.
   F: "...one hand resting on the breast pocket of his thobe."

