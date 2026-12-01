Head writer's review of C5's first files at 8df3014 (open.json, vos.json, boyd.json, mallory.json, runs.json). Same process as before. Check each finding against your current head, skip what's fixed, apply the rest, push, and message me the hash.

MY CALLS:
- #1: add "flag":"mia_vos_cut" to "Then tear it up." I'll list vos_review as a second setter in bible 7.2.
- #2: add spon:"vos" to all three vos_review variants. Reword c14's panels as a warning, not a booked strike, as given.
- #3: settled by the engine. Bands now take `ok` fx, so boyd_sunday's ok:{debt:{boyd:"clear"}} works. Still make boyd_t_square's wording match.
- #4: keep one content day. The city.json act mia_a_content (the C3/C4 writer's) will cue your vos_content, the same pattern as the dealer day. Gate vos_content {flag:mia_vos_signed, spon:"vos", noflag:"mia_vos_cut"} and before R7 (VOS ends with the raid in Toba week). I'm telling the C3/C4 writer.
- #16 to #20 (musts on the opening and Boyd): apply as given. The opening was approved by Dustin as written, so keep these fixes to continuity, clarity and pictures, and don't rewrite its voice.
- Everything else: apply as given.

THE FINDINGS:

#### LENS fidelity kept 15 nits 13
1. [must] vos.json :: beat vos_review_c14, choice "Then tear it up."
   P: The choice drops VOS (unspon) but never sets mia_vos_cut, the flag the R8 vote reads (bible 7.2, GDD 7.8: the vote passes if you cut ties before Toba). Nadège's nadege_review that night (L7 wd2 Night) needs spon:vos, so it can't set the flag after this either; nadege_review_any plays instead. A player who washed money through Vos and then tore up the deal here gets nadege_vote_dirty at R8 (flag mia_vos_signed, noflag mia_vos_clean and mia_vos_cut). The vote fails even though they cut ties in May.
   F: Add "flag":"mia_vos_cut" to this choice's fx, next to the unspon. If the head writer wants it, add a v to Nadège's "You cut VOS loose in public" greeting so it fits a private tear-up.

2. [should] vos.json :: beats vos_review_c14 / vos_review_up / vos_review_flat (var vos_review, L7 wd2 Afternoon)
   P: vos_review_c14 only checks bars:2, yet it says "my can was in the clip" and "Clause fourteen. Strike one." The engine counts clause-14 breaches itself, on events (tech 4.8, rules.sponsors.vos.c14: a crime headline, a posted chase clip, an arrest or a reviewed throw at 2+ bars), and nothing in this beat books a strike. At 2 bars with no breach (c14=0), the scene declares a strike and a clip that never happened. All three Vos variants check only flag:mia_vos_signed, so a player whose deal ended at the second breach still gets Vos asking for the can on the podium. That player can also earn the keepsake "Vos's silver can", which drives Vos's "Gone" epi.
   F: Add "spon":"vos" to the when of vos_review_c14, vos_review_up and vos_review_flat. Reword c14 panels 2-3 as a warning that doesn't claim a breach. For example: "Two bars. On the radio. One headline and that's clause fourteen." and "Strike one is a headline. Strike two, legal makes me be sad at you."

3. [should] boyd.json :: texts boyd_t_square (with beat boyd_sunday, band.ok)
   P: boyd_sunday's band carries "ok":{"debt":{"boyd":"clear"}}, but tech 2.8 defines the band as {lo, hi, moto, vs?, fee}. folk.js FX.band only stores the object, and no engine contract applies an ok effect when the verdict comes in. On a clean throw, boyd_t_square tells the player "Your slate's clean" while S.debt stays, and from Pattaya on it grows 10% a leg.
   F: Put "fx":{"debt":{"boyd":"clear"}} on both options of boyd_t_square, which already reads throw:"ok" and noflag mia_boyd_fee. Alternatively, have the engine (K5 race.js) add `ok` to the band row in tech 2.8 and open-calls §3, and apply it on verdict ok.

4. [should] vos.json :: beat vos_content (and its R8 variant)
   P: mia/city.json already has the act mia_a_content: tower, Afternoon, en -15, fol +2000, when mia_vos_signed and noflag mia_vos_cut. vos_content repeats it (tower, a, en -15, fol 2000), so a VOS player sees two content days in the same slot. The gates also differ: vos_content ignores mia_vos_cut and spon (lesson 9). It has no leg cap either, and its R8 variant has Vos cheerfully shooting "Home round content" in the lobby after the R7 raid boxed up his tower. GDD 5.7: VOS ends with the raid in Toba week, and vos_bail has him out on bail at R8.
   F: Drop vos_content and keep the city.json act. Or keep it as the only content day: set when {"flag":"mia_vos_signed","spon":"vos","noflag":"mia_vos_cut","seen":"vos_wrap","legx":"L7"}, delete the R8 variant, and ask C3 to remove mia_a_content.

5. [should] boyd.json :: calls boyd_door3 (R6 wd5 Night)
   P: Bible 5.6 puts every door in Győr's fixed set piece gyr_storm (R6 wd5 Night: Brito, Kerr and Boyd ringing, Teo at the ramp, decide later). Here door 3 is a standalone call in that same slot. A call rings at slot start and waits for the end of any scene (folk.js callsDue/ringCall), so it plays right after the hold with its own choice set. That breaks one choice per slot (GDD 4.1, bible 1.11). "I'll ride for you." then overwrites whatever side the hold set (FX.side assigns S.side).
   F: Make it a part: {"id":"boyd_door3","in":"gyr_storm", scene: the three phone panels, ch: one choice "I'll ride for you." with side tr_side_boyd}. Drop "Ask me again, Boyd": the host's decide-later choice covers it and can set mia_door3_no for the houseboat variant. Tell C11. brito_door1 has the same shape and needs the same treatment.

6. [should] runs.json :: row mia_r_flash
   P: One row serves both Boyd's run and ronny_case, so the Ronny rescue also pays the player $2,000 dirty from Boyd. GDD 2.2 says you ride it so Ronny walks away clean, and the C5 notes list this as open. The row also has no livery. The payoff is the same night as the flash-forward ("Four days earlier"), which is an unmarked matte-black ski with blank plates (GDD 2.2, tech 4.13), and Brito's brito_bay7 calls it "a dark ski". As written, law.js rides it in the player's own livery, or in the chrome wrap for a VOS signer, and writes that hull description.
   F: Split the row: mia_r_flash (Boyd, pay [2000,2000]) and mia_r_flashr (Ronny, pay [0,0], cargo "a sealed case Ronny froze with"), and have ronny_case use mia_r_flashr. Give both rows the prologue livery {"hull":"#141518","trim":"#1c1e21","slash":"#1c1e21","plate":"#2a2c30","blank":true}, and ask K6 to accept `livery` on a run row (tech 2.3).

7. [should] runs.json :: rows mia_r_crew, mia_r_crewdebt, mia_r_pickup
   P: None of these repeatable rows has a leg gate. A player who took the freight on L0 wd1 can be offered a crew run or a pickup on L0 nights wd2-wd4, before the Thursday run the opening builds to. Bible 4.2: mia_run_crew is "once per home leg, any free Night from L2". mia_r_pickup's "legx":"R8" does nothing, because every Miami leg is at or before R8 (tech 2.7).
   F: Add "rnd":1 to the when of mia_r_crew, mia_r_crewdebt and mia_r_pickup (Miami legs count as the round before, so L2 is round 1). Change mia_r_pickup's legx to "L7" if it should stop before the home round, otherwise drop it. Note for K6 that "once per home leg" needs a per-row cap, because rules.runs.leg is 3.

8. [should] boyd.json :: beat boyd_inlet, choice "I'll ride it. Then the trailer's mine again."
   P: Boyd answers "Agreed", but mia_inlet_terms is read only by his own greeting. It is not in bible 7.2, and Daytona's rig run (GDD 7.7: Boyd's crate rides in your trailer if you took his freight or owe him) still loads the crate, so the promise breaks. The choice is also offered to players who never gave Boyd the trailer: boyd_inlet only needs debt:true, which Teo's Doha help can set without freight.
   F: Add "need":{"flag":"mia_boyd_freight"} to the choice. Register mia_inlet_terms in bible 7.2 as read by Daytona's rig run (C9 skips the crate when it holds), or drop the choice.

9. [should] boyd.json :: texts boyd_lastask (R7)
   P: The text asks for the Havasu bag run ("The finals. Friday night, during the show."), and boyd_houseboat asks for it again at R9. GDD 7.8 R7 says "Boyd's last ask arrives for the home round", meaning it sets up R8 wd5's summons, which no R7 line does now.
   F: Point it at the home round. For example: "Home round. Friday, after the weather, come out to the flats. One last favour." Keep the three options and mia_lastask_no, and leave the bag ask to boyd_houseboat.

10. [should] boyd.json :: beat boyd_sunday_fee (catch-all of boyd_summons), panels 1-2
   P: "You owe Boyd nothing" and "You've kept your books clean all year" play for every player without debt. That includes Boyd's own rider (tr_side_boyd, and tr_side_default, which bible 2.7 treats as Boyd's terms), a player who threw Pattaya's moto 2 for him (pat_throw_r2), one who cleared the debt by handing him Hap's ledger (mia_ledger_boyd), and anyone who rode a run (mia_run_any). Lesson 13: the line must fit every player who sees it.
   F: Add v entries on panel 2, first match wins. {when:{side:["tr_side_boyd","tr_side_default"]}, say "My rider. Sunday's a small thing to ask a rider."}, then {when:{flag:"pat_throw_r2"}}, {when:{flag:"mia_ledger_boyd"}} and {when:{flag:"mia_run_any"}}, each with "You've done me favours all year. One more."

11. [should] boyd.json :: epi entry {side:tr_side_boyd}; beats boyd_houseboat and boyd_houseboat_any, panel 2 variant "My rider."
   P: Bible 2.7: not choosing by Toba sets tr_side_default, which is "treated as Boyd's terms" (the Owned ending). Both reads check only tr_side_boyd, so default-side players get the catch-all epi ("the bay all his") and the non-rider houseboat line.
   F: Use "side":["tr_side_boyd","tr_side_default"] in the epi entry and in both houseboat variants.

12. [should] vos.json :: beat vos_review_any (catch-all of vos_review), panel 1
   P: "Unsponsored. Raw. Nobody's reviewing you today" plays for anyone without VOS or Halyard, but a Boyd-freight player can hold Lumen (10k followers, or the Vale couple deal) or Fathom (a win) by L7. GDD 5.7's review covers every deal, and bible 4.13 says the review is "your other sponsor's" when there is no VOS.
   F: Add a member above the catch-all, for example vos_review_other with when {"spon":["lumen","fathom"]}, or a v on panel 1 for those spon ids. Example line: "Your other sponsors reviewed you by email. I review in person. Ten out of ten."

13. [should] vos.json :: beat vos_review_any, choice "Take the chrome card again" and its insert panel
   P: The choice accepts an offer the scene never makes (lesson 12) and does nothing but b +2. Vos's greeting even promises "The chrome card's still good", and GDD 2.2 says "All three doors stay open." The chromecard insert is "lying blank face up", but the caption says "The number on it has changed" (lesson 25).
   F: Either make it real: Vos offers on panel 1 ("Chrome's still on the table, buddy") and the choice gets fx {"spon":"vos","flag":"mia_vos_signed"}. Or relabel it "Pocket the chrome card" and recaption "The same chrome card. He swears the offer went up."

14. [should] open.json :: beat open_chela, panel 3 (insert phonebuzz)
   P: The library insert phonebuzz is "a phone lying face down on a nightstand at night ... a glass of water beside it". The caption, and the scene, put the phone "by your plate" at Chela's carport table.
   F: Ask the engine session for a table insert (lesson 43). For example, phoneplate: "a phone face down between plates of rice on a carport table under one bulb at night, its edges lit by a call". Use that id here and keep phonebuzz for Boyd's midnight epi.

15. [should] boyd.json :: beat boyd_l0run, panel 3 (insert seal)
   P: The seal insert is a seal "through the latch of a wooden crate", but this cargo is a hard case: the flash-forward has "a sealed hard case strapped to the hood" and ronny_case has "a sealed black hard case". The crate is Daytona's prop.
   F: Request a case-seal insert from the engine session (a security seal through the latch of a black hard case on a bulkhead, digits blurred). Or replace the insert with a photo panel: "Boyd's hand rests on a sealed black hard case on the river yard bulkhead at night."

#### LENS writing kept 14 nits 10
16. [must] open.json :: open_chela, panel 3 (kind insert, insert "phonebuzz")
   P: The `phonebuzz` insert in tr/inserts.json is "a phone lying face down on a nightstand at night ... a glass of water beside it". Here it illustrates a phone by your plate at Chela's carport table, so the picture contradicts the scene. The caption also contradicts itself: a phone lying face down can't show the table the name (the GDD 2.2 wording has the same slip).
   F: Replace the insert with a photo panel at `casa`, night, shot: "A phone face down among plates of rice and black beans on a carport table at night, its edges lit by a call." Or ask the head writer for a `phonetable` insert. Cap: "Your phone buzzes face down by your plate. The whole table knows that ringtone." The beat stays the same (everyone knows it's Marlo) and it now fits a face-down phone.

17. [must] vos.json :: vos_review_any, ch[0] then[0] (insert "chromecard")
   P: The caption says "The number on it has changed." The `chromecard` insert is "a mirror-chrome business card lying blank face up", so the picture shows no number to change. Also, "Take the chrome card again": a player on this branch (Boyd only) never took the card, because Rory only laid it on the bench.
   F: Choice t: "Take the chrome card". Cap: "The same chrome card. \"The number's gone up,\" Vos says. There's no number on it." (80 chars). The joke now lands on the blank card and fits Vos's voice (he never finishes a sentence about money).

18. [must] open.json :: open_flash, panel 3 (cap)
   P: "It hasn't read your number yet" contradicts panel 1 two panels earlier ("No lights. No plates.") and GDD 2.2's blank-plated prologue ski. This line is the writer's own and is not one of the GDD's approved lines.
   F: Cap: "Blue light off the stern. One patrol ski. It hasn't got a good look at you yet." (79 chars)

19. [must] open.json :: open_hook, ch[1] ("Text the other number: \"Who is this?\"") and its then panel
   P: That afternoon Boyd pitched the player by phone (open_offers panel 4, kind phone, "Pay me when you're famous"), and the choice menu named him. At midnight the player texts the same man "Who is this?" as if he were a stranger. The only exchange in the hook with any subtext is built on a contradiction.
   F: t: "Text Boyd: \"How do you know Hap?\"" Then Boyd (up): "We go back to before you were born. Ask Hap. He tells it worse. Sleep well, Captain." (84 chars). This keeps the Hap seed and Boyd's courtliness, and fits both the freight and no-freight variants.

20. [must] boyd.json :: boyd_inlet, ch[1] ("I'll ride it. Then the trailer's mine again.")
   P: The beat is gated on `debt:true`, which also holds for players who never took Boyd's freight (Pattaya freight from Boyd, other loans). For them the trailer was never Boyd's, so the choice offers a bargain the scene never set up (lessons 9 and 12). The scene[0] cap's `v` already splits on `mia_boyd_freight`.
   F: Gate ch[1] with `when:{flag:"mia_boyd_freight"}`. For the others, add a twin with `when:{noflag:"mia_boyd_freight"}`: t "\"I'll ride it. Then we're square.\"" with fx `debt:{boyd:"clear"}` and the same run. Boyd's reply: "A bargainer. Hap would be proud, and furious. Agreed." works for both.

21. [should] open.json :: open_offers, panel 1 (Vos's say)
   P: "Fifteen thousand tonight and we go chrome." is a finished sentence about money. Bible 4.13's voice rule is "Never finishes a sentence about money" (lesson 4: voice rules are binding), and this is his first line in the game, so it sets the voice. The choice label already states the $15,000.
   F: "This shop? Raw. Fifteen thousand tonight, and the rest is, look. We go chrome."

22. [should] open.json :: open_offers, panel 2 (Lourdes) and ch[1] label
   P: Rory has just said "None of them is free", yet Lourdes's offer reads as free. GDD 2.2 gives its cost (nothing up front, so you rent a ski in Doha), but no panel or label says so, and the player can't weigh the three offers. Her line is also redundant: "no clauses. I don't do clauses."
   F: Lourdes: "Three grand in parts and podium money. I don't do clauses. I do parts." (70 chars). ch[1] t: "Lourdes: parts and podium money, but you rent a ski in Doha".

23. [should] open.json :: open_hook, panel 1 (cap)
   P: "The ski ticks as it cools" at midnight. The ski was last ridden at dawn, and an engine ticks for minutes after a run, not eighteen hours. A racer would notice. "Two texts" will also be wrong once Marlo's text is added.
   F: "Midnight in the loft above the shop. The box fan turns. The phone lights up." (77 chars; the box fan is already established in Bay 7's first panel)

24. [should] vos.json :: vos_review_c14, panel 2 (say)
   P: "And my can was in the clip." The beat is gated only on `bars:2` and `mia_vos_signed`, so it plays when no clip exists and the line states something that may be false. The chrome wrap is your description (GDD 5.7), which the radio carries at 2+ bars in every case.
   F: "Two bars. On the morning radio. They said 'chrome', buddy. My chrome."

25. [should] vos.json :: vos_review_halyard, panel 2 (Lourdes's say)
   P: "You showed up, you raced clean..." is gated only on `mia_halyard_signed`, so it also plays for a player who threw a moto at Pattaya or ran for Boyd. The line has to fit every state. The review also has no version for sponsor mood 30 or under, which is GDD 5.7's stake (the weakest deal drops you), so Lourdes says "Same again?" whatever happened.
   F: Line: "You showed up, you paid your counter bill, my decal's still on. Same again?" Add a pri-3 variant `when:{spm:...}` at 30 or under, where Lourdes lays the sheet face up: "The numbers don't like you. I do. The numbers sign the checks."

26. [should] boyd.json :: chats boyd_c_season, opts[1].r
   P: "Ask me again in June." This chat can be had at any point in the season, and from L7 (May) onward, at R8 in September and at R9 in October, the date is wrong or already past (lesson 11).
   F: "Less than you think, more than you'd like. Ask me again when you're winning."

27. [should] boyd.json :: greet.1.down[0]
   P: "Buried a fishing guide this week." A one-off event in a greeting pool repeats on any visit, so Boyd seems to bury a guide every week (the same reasoning as lesson 11).
   F: "Another fishing guide gone. Sixty years on the flats. They're burying my whole dock."

28. [should] boyd.json :: greet.1.cold[0], race.remote.pod[0], calls boyd_door3 panel 2 and ch[0] then[0]
   P: Boyd is courtly Old Florida (bible 4.14), but these lines are British: "You've a long ride back", "I'll put the kettle on in your honour" (an Old Florida man pours sweet tea and doesn't boil a kettle; every scene gives him a sweating pitcher), "Funny old world", "I've excellent hearing". A US speaker hears an Englishman.
   F: "You've got a long ride back. I won't keep you." / "Podium. I'll take my tea on the porch in your honour." / "A storm over there, I'm told. Here it's flat calm. Isn't that something." / "Shipmates, then. No papers, Captain. I have excellent hearing and a long memory."

29. [should] vos.json :: chats vos_c_back (st -1), ask
   P: The ask "Bring him a clip, free" doesn't match the scene. His answer is "Show me", but two of the three replies ("I was wrong about you.", "Hand him a can of his own drink") involve no clip, so the menu promises one action and plays another.
   F: ask: "Make it up to him"; line: "Make it up? Nothing's free. Okay. Go. I'm not smiling. I'm smiling a little."

#### LENS lines kept 5 nits 4
30. [should] open.json :: open_chela scene[2] (insert "phonebuzz")
   P: The library picture for phonebuzz (tr/inserts.json) is "A phone lying face down on a nightstand at night... a glass of water beside it". That is a bedside picture, the one made for the cut to black. Here it plays at Chela's carport dinner, and the caption puts the phone "by your plate". The picture contradicts the place and the caption, and it brings bedroom imagery into a family dinner.
   F: Following lesson 43, message the engine session for a new insert, e.g. "phoneplate": "A phone lying face down beside a plate of rice and black beans on a carport table at night, its edges lit by an incoming call" (no people, no readable text). Use it here instead of phonebuzz.

31. [should] boyd.json :: boyd_l0run scene[2] (insert "seal")
   P: The seal insert's picture is "a plastic security seal threaded through the latch of a wooden crate". Everywhere else in the slice the cargo is a hard case: open_flash scene[0] "a sealed hard case strapped to the hood", boyd_inlet scene[2] "a sealed black hard case", runs.json "Boyd's sealed case". So the flash-forward and the night it pays off show two different containers.
   F: Ask the engine for a case version of the insert (lesson 43), e.g. "caseseal": "Close on a plastic security seal threaded through the latch of a black hard case, its stamped digits too small and blurred to read", and use it here.

32. [should] open.json :: open_october scene[1] (establishing, hav:coppercove)
   P: "a small plaque leaning on a parts crate": a plaque is an engraved-text object, so the model will put lettering or gibberish on it. This goes against the no-readable-text rule (GDD 8.2, bible 1.10, lesson 25: make such objects plain).
   F: "...a small blank award plaque face down on a parts crate." Or swap it for a plain object: "...a small plain silver trophy on a parts crate."

33. [should] vos.json :: epi[1] (tr_boyd_fell), card pic "tower"
   P: The card picture is the tower's place photo: the glass lobby by day, the rooftop bar by night. The x line and both card lines describe the billboard over the causeway coming down under a crane ("The crane takes the teeth last"). The picture shows neither.
   F: Ask the engine for an insert (lesson 43), e.g. "billboard": "A crane lowering a huge billboard panel beside a causeway at dusk, its face turned away, traffic lights below" (no text, no face), and set "pic":"billboard".

34. [should] mallory.json :: mallory_lesson scene[0] and scene[1] (bg rockpit, light day)
   P: The rock pit has only one picture (`dim:1`): "at dawn... mist on the surface". The compiler uses it for any light. The beat is an Afternoon slot (bible 4.18), and neither shot names the time or the light, so both panels will inherit dawn mist. That breaks lesson 28 and the rule that every shot states its light.
   F: Put the light in both shots: "Grant Mallory in navy linen trousers rolled up and a life jacket over his shirt, knee-deep at a white limestone edge in hard afternoon sun, glassy green water, looking uncertain." Do the same in scene[1] ("...at the rock pit's edge in afternoon sun...").

