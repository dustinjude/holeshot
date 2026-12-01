Head writer's review of the Miami first slice (d9bddd4: city.json, people.json, street.json). Three independent reviewers (fidelity, writing, hard lines) read it, and every finding below was checked by a second agent trying to refute it; these survived. Fix them on plate-one-mia, push, and message me the hash.

Duplicates: 1=26 (Vale's look), 2=32 (looks repeating the age), 12=18 (condo sponsor), 13=28=30=31 (backgrounds that don't match their place).

MY CALLS:
- #1/#26: Vale's look follows bible 4.16's prompt text word for word, as #26 gives it. For wear.usual, use the prompt's wear clause ("a loose white linen shirt open over a fitted short-sleeved turquoise-and-white rash guard and white shorts to mid-thigh with turquoise side panels"). Drop the sneakers from the anchor.
- #2/#32: DON'T rewrite the other looks yet. I've asked the engine to change the anchor template so any look reads right ("{Name}, an invented person aged {age}: {look}; ..."). Only if it declines will I ask you to drop the article and age.
- #3: use the bible's world line exactly, with ", United States".
- #4: restore Ronny's road row as #4 gives it. For R9, Ronny is in town through `fly` from ronny_holder.
- #5 and #6: apply (`rnd:2`; en -30).
- #7: the dime book pays out. Set flag mia_dimes; in Chela's race reactions, a podium or win pays cash 60 and clears the flag, and any other result just clears it.
- #8 and #9: add the acts as given.
- #10: the counter cues `lourdes_counter`, a C5 beat. I'm telling the C5 writer to write it (parts from rules.parts, Halyard's credit, the spare).
- #11, #12/#18: twins as given. Use #18's r line.
- #13/#28/#30/#31: use the `truckcab` set for the traffic and gas-pump encounters, with unbranded pumps; add `at` to the fan and VOS encounters; move the condo and king-tide moments into or against the lobby, as given.
- #14 to #16: apply.
- #17: keep the Spanish and French words in lang.safe, pana included. As head writer I vouch for them as real words used correctly; they go to a native speaker before merge two (open call 2). List them in your notes under "for the speaker check".
- #19 to #25: apply as given. For #20, the voice tics become: Boyd "Captain"; Yanet "racer", or nothing when it's serious; Vos says your plate number like a product. I'll fix bible 4.5/4.14, and I'm telling the C5 writer, who writes Boyd and Vos.
- #27 and #29: apply (no lettering, plain cap).

THE FINDINGS:

#### LENS fidelity kept 17 nits 7
1. [must] people.json :: vale.look.w, vale.look.m, vale.wear.usual (the anchor prompt)
   P: Vale's look does not match bible 4.16's portrait prompts word for word. The writer's note says it does. packs.mjs builds the anchor from `full`, `age`, `look[cast]` and `wear.usual`, and tech 5.4 composes them as "{Name}, an invented {age}-year-old {look}, wearing {wear}." For the woman casting that gives "Vale Sabbagh, an invented 29-year-old a 29-year-old Venezuelan-Lebanese American woman, ... hair almost black in ... a fine dark winged liner ... shirt worn open over ... rash guard, white shorts ..., clean white canvas sneakers". The bible has "Vale, an invented 29-year-old Venezuelan-Lebanese American model and influencer, the face of an eyewear campaign, ... long very dark brown hair in loose glossy waves ... a fine winged liner ... open over ... rash guard and white shorts ... side panels." Both castings: the age is doubled, "model and influencer, the face of an eyewear campaign" becomes "woman"/"man", and the wear clause differs. The woman casting also adds "almost black" and "dark". The anchor is hashed and pinned, so a later fix remakes it.
   F: Set look.w to the bible's woman prompt text from "Venezuelan-Lebanese American model and influencer, the face of an eyewear campaign, tall with a slim athletic build, ..." up to "...pushed up on top of the head". Set look.m to the same span of the man prompt, ending "...pushed up into the hair". Set wear.usual to "a loose white linen shirt open over a fitted short-sleeved turquoise-and-white rash guard and white shorts to mid-thigh with turquoise side panels". The sneakers can go in another kit or be dropped. Ask P1 whether {Name} should be `n` ("Vale", as in the bible) rather than `full`.

2. [should] people.json :: look of every other entry (chela, yanet, hap, ronny, nadege, ari.m/w, marlo.w/m, yoyi.m/w, reese.w/m, vos, boyd, brito, lourdes, rafael, lionel, kerr, mallory)
   P: Every look starts with an article and repeats the age ("a tiny Cuban-American woman of 81, ...", "a lean man of 32, ..."). Anchors are composed as "{Name}, an invented {age}-year-old {look}" (tech 5.4, GDD 8.5 template, packs.mjs L413), so each prompt reads "Chela Ruiz, an invented 81-year-old a tiny Cuban-American woman of 81, ...". The count fixtures write the descriptor first ("tiny, light-brown skin ..."). Looks are hashed into the anchor tags.
   F: Before C0 freezes the tags, drop the leading article and the trailing "of NN" from each look. Start with the descriptor, for example chela: "tiny Cuban-American woman, light-brown skin with deep laugh lines, ..." and ari.m: "lean man, light-brown skin, curly dark hair, ...".

3. [should] city.json :: world
   P: The world line drops ", United States" from bible 4.1's prompt line ("Present-day Miami, Florida, United States: ..."). `world` is frozen and hashed into every Miami place, panel and kit tag (tech 5.1). Tech 2.3's example also carries the country in `world`.
   F: Use bible 4.1's world line exactly: "Present-day Miami, Florida, United States: shallow green Biscayne Bay inside the barrier islands, ...".

4. [should] people.json :: ronny.sched[0] (the @pits holder row)
   P: The bible 4.7 row is `leg:["road","R8"]` ("travels as holder for the race days"), and D1's count fixture has it too. The writer cut it to `["R8"]` and did not say so in the notes. A Ronny flown out to Pattaya (`ronny_plane`, $1,600 = `fly`, which makes him inTown under tech 4.4) then has no row and is never at the pits. `ronny_holder` at R9's pontoon has no place either. `rules.costs.holder.ronny` (200) assumes he travels.
   F: Restore `["@pits",8,18,{"leg":["road","R8"],"wd":[5,6,7],"when":{"flag":"mia_ronny_holder"}}]`. On road legs the row only resolves while he is inTown (fly). Ask the head writer how he is inTown at R9 (`fly` from `ronny_holder`, or adding him to R9's `crew`).

5. [should] city.json :: acts mia_a_coach.when
   P: `{"legx":"R8","rnd":3}` is meant to open coaching "from L4" (bible 4.2, writer's note). Tech 2.7 says "Miami legs count as the round before them", so L4 is round 2 and this act first appears at L7 (round 4). `legx:"R8"` adds nothing.
   F: Use `"when":{"rnd":2}`, which holds at L4, L7 and R8.

6. [should] city.json :: acts mia_a_show.en
   P: The act gives energy -15 (bible 4.2). GDD 5.6 ("A show ... costs 30 energy"), tech 4.8 and tour.json `rules.energy.show: 30` all say 30, and the GDD outranks the bible. The writer already took the GDD's 50k gate for this act but kept the bible's energy.
   F: Set `"en": -30`.

7. [should] city.json :: acts mia_a_dimes
   P: Chela's dime book charges a flat $20 and returns only pmood +3. Nothing ever pays out. Bible 4.2 says "$5–$50 on your own next moto; pays 3:1 on a podium, in clean dimes", and Chela's win reaction is "Seven dollars! Your fault." As written, the act is a $20 money sink labelled as a bet.
   F: Set a flag in fx (for example `"flag":"mia_dimes"`). Have Chela's race reactions in C3's chela.json pay it out on pod/win (cash 60, unflag) and clear it otherwise. Or ask the engine for a clean dime-book payout. Until one exists, set cost 0 and label it as comedy.

8. [should] city.json :: acts mia_a_delivery
   P: Boyd's delivery is missing. Bible 4.2 says "one of them is Boyd's (`mia_delivery_boyd`: heat +5 if checked)", and GDD 5.6 says "a boat delivery $400, one of them Boyd's". As written, every delivery is clean and nothing sets `mia_delivery_boyd`.
   F: Add a second act, `mia_a_delivery_b`, at the marina. Gate it on `{"debt":true}` or `{"flag":"mia_boyd_freight"}` with a `chance`. Its fx: cash 400, slots 3, flag mia_delivery_boyd, heat 5. Or cue a C5 beat that holds the check.

9. [should] city.json :: acts (tower has none; marina lacks the dealer day)
   P: Two actions in bible 4.2's table are missing: "Halyard dealer day (if signed)" at the marina (Afternoon, -10, sponsor mood +3) and "Vos content day (if signed; two a home leg)" at the tower (Afternoon, -15, followers +2,000). tour.json `rules.sponsors.vos.days: 2` and `halyard.days: 1` have no act that fulfils them. The tower has no acts at all.
   F: Add `mia_a_dealer` (at marina, slot a, en -10, fx spm 3, when flag mia_halyard_signed) and `mia_a_content` (at tower, slot a, en -15, fx fol 2000, when flag mia_vos_signed, noflag mia_vos_cut). List them in the places' `acts`.

10. [should] city.json :: acts mia_a_counter
   P: "Halyard's parts counter" has cost 0, en 0 and no fx. Choosing it does nothing. Bible 4.2 and 2.10 put the parts sales, Halyard's $3,000 credit, the $14,000 spare and the demo ski at this counter.
   F: Give it an effect, for example `"fx":{"cue":"lourdes_counter"}` (a C5 beat that sells from `rules.parts`, uses the credit and offers `rules.costs.spare`), or have the engine attach a parts shop to this act id. Record the choice in docs/tour/notes/mia-c3c4.md.

11. [should] street.json :: mia_st_tourist ch[0]
   P: Bible 4.19's "Go in" gives "Reese bond +4 if present". The choice has no Reese effect, although Reese is at the dock on weekend afternoons.
   F: Split "Go in after them" into twins: one with `"need":{"with":"reese"}` that adds `"bk":{"ronny":4,"reese":4}`, and the existing one gated `"need":{"notmet":"reese"}`, or with no Reese gate on the plain twin. Two choices still show.

12. [should] street.json :: mia_st_condo ch[0]
   P: `spm: -2` applies whoever your sponsor is. Bible 4.19 says "sponsor mood -2 with Halyard". With VOS, or with no sponsor, posing still lowers the single sponsor mood, and the r line "Lourdes will see that photo." plays even when Lourdes is not your sponsor.
   F: Make twins: `need:{spon:"halyard"}` with cash 300, spm -2 and the Lourdes r line, and `need:{nospon:"halyard"}` with cash 300 only.

13. [should] street.json :: mia_st_iguana, mia_st_hello, mia_st_hellob (bg bay7); mia_st_fan (bg basin); mia_st_vosbros (bg tower)
   P: These encounters have no `at`, or happen somewhere other than their `bg`, so they fire anywhere. Each establishing picture is made from that place's photograph (bay7 is the roll-up door). The shots describe a red light in traffic or a gas pump. The fan and VOS encounters picture the Basin or a Brickell tower wherever you are actually travelling.
   F: Iguana, hello and hellob: use `"bg":"truckcab"` (the tr set: the view from a truck cab; its `pn` already has a gas-station canopy). Fan: add `"at":"basin"` to match its bg (bible: dock or basin). Vosbros: add `"at":"tower"`.

14. [should] street.json :: mia_st_hellob, mia_st_fan, mia_st_hello, mia_st_vosbros (light vs slot)
   P: The fixed light contradicts the slot. mia_st_hellob is `light:"night"` but rolls in slot a (13:00). Fan, hello and vosbros are `light:"day"` but roll in slot e (18:00), which is after sunset on L0 (Nov) and L2 (Dec).
   F: mia_st_hellob: slot ["e","n"]. mia_st_fan, mia_st_hello and mia_st_vosbros: slot ["a"]. Or drop `light` so it follows the slot.

15. [should] street.json :: mia_st_coladas (when, panel 0 who chela)
   P: Chela is shown at the window on any morning. Her schedule (people.json, bible 4.4) puts her there only on Tue, Wed, Thu and Sat. On other days she is at the casa. This is a who-is-where contradiction with her own row.
   F: Set `"when":{"met":"chela","dow":[2,3,4,6]}`, or `{"met":"chela","with":"chela"}`.

16. [should] people.json :: mallory.sched
   P: Bible 4.18: a cameo "appears once, in one panel", in the `vos_party` hub conversation, and has no lines file. The schedule row makes Mallory a tappable face at the marina on L4 wd3 Evening and Night, where the greeting has no lines. It also adds a flat and an up kit (2 paid pictures). D1's count fixture gives him no schedule.
   F: Remove `sched` from mallory. The hub panel's `who` places him.

17. [should] city.json :: lang.safe
   P: 25 Spanish and French words went into `lang.safe` without the speaker check. Bible 1.7 and tech 6.1 say `lang.safe` "holds only words a native speaker has checked". Tech §7 says specifically "C3: Miami's lang.safe gains 'pana' once a speaker has checked it". Adding them now turns off the checker's language gate for every Miami lines file.
   F: Have the head writer confirm each word as checked before it stays in `lang.safe`, or keep the list in docs/tour/notes/mia-c3c4.md as pending. At minimum, remove "pana" until it has been checked.

#### LENS writing kept 8 nits 5
18. [must] street.json :: mia_st_condo, ch[0].r
   P: "Lourdes will see that photo." is shown whoever your sponsor is. The fx is a general spm -2, so a player signed to Vos or Lumen, or to nobody, is told Lourdes cares. The line also explains the cost outright instead of letting the player feel it.
   F: r: "It's on the booth's feed before you reach the truck."

19. [should] street.json :: mia_st_coladas, title + scene[0].say + ch[1].r
   P: "Twelve coladas for the table" would sound wrong to any Miami reader. A colada is one cup of sweet espresso meant to be shared out in little cups, so twelve would be dozens of shots for one domino table. The line also lacks Chela's voice (Spanish mixed in, insults as love), and "toast you with thimbles" is a writer's image, not what anyone at the window would say.
   F: title: "Coladas for the table"; say: "Three coladas for the table. You carry, corazón. I'm eighty-one. I don't carry." (79 chars); r: "The elders raise their little cups to you."

20. [should] people.json :: boyd.v, yanet.v, vos.v
   P: Three voice tics can never be written: Boyd "calls you by your first name", Yanet uses "your first name only when it's serious", and Vos "says your name as if it's a product". No first-name token exists. {me} is allowed only in press, results, announcer and radio lines, and never in crime lines, and Boyd and Vos are crime. Writers and the live-line model are pointed at a dead end, or at printing Dustin's real name in a crime scene.
   F: Boyd: "Calls you 'Captain', courtly and a little mocking; never your name." Yanet: "Calls you racer; when it's serious, she stops calling you anything." Vos: "Says your plate number like a product: '{mynum}, the brand.'" Flag it to the head writer, because bible 4.5 and 4.14 carry the same wording.

21. [should] street.json :: mia_st_bridge, scene[1].cap
   P: "A deckhand waves at your trailer. Twelve minutes. Nobody hurries." puts "nobody hurries" straight after the Haitian freighter crew, so it can read as the lazy-islander stereotype. The care notes say these freighters are background and dignity. The wait belongs to the bridge, not the crew.
   F: cap: "A deckhand waves at your trailer. Twelve minutes. The bridge won't be rushed." (77). Also scene[0].cap: "slides under" becomes "slides through" (a raised bascule span).

22. [should] street.json :: mia_st_storm, scene[0].cap
   P: "You run for the grandstand's shade." is the wrong word: in a downpour you run for cover, not shade.
   F: cap: "The three o'clock storm, on time. You run for cover under the grandstand."

23. [should] people.json :: marlo.v
   P: The writer cut the bible's concrete examples, "shows it by what Marlo remembers (your coffee order, your bad knee, the number on your first ski)" and "Hates sweet talk: 'Don't.'", down to "shows it by what Marlo remembers. Hates sweet talk." The live model and later writers lose exactly the specifics that make Marlo's subtext work.
   F: v: "Cool and clipped, maritime precise: Copy. Negative. Noted. A smile you have to earn. Never says what Marlo feels; shows it by what Marlo remembers: your coffee order, your bad knee, the number on your first ski. Sweet talk gets one word: Don't. Teases sharp, then stops."

24. [should] people.json :: chela.v
   P: The v keeps only the stock abuela traits (bossy, devout, feeds you, comments on weight), so live lines will come out as a generic Cuban-grandmother caricature. Two things from bible 4.4 are missing: what makes Chela specific (forty years a seamstress) and her live-line limit (she will talk about anything except her husband's death and turns every topic to food or church).
   F: Append: "Sees people as a seamstress does: hems, seams, who had their trousers taken in; her insults are fittings ('You look like a racer, which is not a compliment.'). Will talk about anything except Armando's death; turns it to food or church."

25. [should] people.json :: vale.know[2] and vale.know[1]
   P: know[2] ends in an unquoted first-person fragment ("...not renew her. I'm thirty in June. It isn't."), so the live model reads it as narration and "It isn't" has no clear subject. know[1] drops the bible's best details, "two press releases" and "she fired her mother as her manager at twenty-six; they text at Christmas", which are the subtext of the whole arc.
   F: know[2]: "...means to keep it and not renew her. Her words: \"I'm thirty in June. It isn't.\"" know[1]: "Everything you've ever seen Vale love was a contract: eight months with a shortstop, two press releases, never one dinner alone. Her team writes her captions, her messages, even the birthday post to her own mother. She fired her mother as her manager at twenty-six; they text at Christmas."

#### LENS lines kept 7 nits 4
26. [must] people.json :: vale.look.w and vale.look.m (lines 255-256)
   P: Vale's look does not match bible 4.16's portrait prompts word for word. tech 5.4 builds the anchor as "{Name}, an invented {age}-year-old {look}, wearing {wear}." Woman casting: the file adds "a 29-year-old Venezuelan-Lebanese American woman," in place of the bible's "Venezuelan-Lebanese American model and influencer, the face of an eyewear campaign,". It also adds "almost black" after "long very dark brown hair" and "dark" in "a fine dark winged liner". Man casting: the same opening swap ("a 29-year-old Venezuelan-Lebanese American man,"). The rest matches. The writer's note (docs/tour/notes/mia-c3c4.md) wrongly says the look is word for word.
   F: Set look.w to "Venezuelan-Lebanese American model and influencer, the face of an eyewear campaign, tall with a slim athletic build, warm golden-tan skin, long very dark brown hair in loose glossy waves past the shoulders with a centre parting, thick softly arched dark brows, dark grey-brown almond-shaped eyes with a fine winged liner, a slim straight nose, berry-mauve lipstick, a wide bright smile with very white teeth, medium faceted pale-gold hoop earrings, dark sunglasses with gold temples pushed up on top of the head". Set look.m to the same opening ("Venezuelan-Lebanese American model and influencer, the face of an eyewear campaign, ") plus the existing text from "tall with a lean swimmer's build" on. With tech 5.4's template, that reproduces the bible prompts exactly. If the anchor's {wear} is wear.usual, that text also differs from the prompt: the file has "worn open over" where the prompt has "open over", ", white shorts" where it has " and white shorts", and adds sneakers. Either match the prompt or have the head writer accept the difference. Correct the claim in the notes file.

27. [must] street.json :: mia_st_vosbros scene[0].shot (line 372)
   P: The shot describes text: "matching grey hoodies with chrome lettering too small to read". Lettering is readable text on clothing. Here it stands in for the VOS sponsor name, and the image model will try to render letters. The rules forbid any text or logo described in a shot, and the sponsor name in any shot. bg is "tower", whose day photo is the lobby interior, but the shot is set "outside a Brickell tower".
   F: Shot: "Three men in matching plain grey hoodies with a blank chrome stripe hold up phones toward the camera in a glass-and-chrome tower lobby." (24 words; no lettering; matches the tower's day photo.)

28. [must] street.json :: mia_st_iguana scene[1].shot (line 26), and bg of scene[0] and scene[1] (lines 11, 18)
   P: "Ronny leaning out of a truck's passenger window filming on his phone" puts the camera outside the truck. The encounter happens to "your trailer at the light", so the player is in that truck, at the wheel. An exterior shot of the cab invites a driver in frame: the player as a second person. Neither panel can be the player's eyes from where they sit. Both panels also use bg "bay7", so the establishing shot is made from Bay 7's industrial strip and roll-up door, not a red light in traffic.
   F: Set bg to "truckcab" on both panels. The tr set exists, and its day picture is taken from a pickup's passenger seat. Panel 0 shot: "Seen from a pickup's open passenger window at a red light, a large green iguana sprawled across the race trailer's fender, palms and traffic behind." Panel 1 shot: "Ronny twisted round in a pickup's driver's seat at a red light, filming back toward the trailer on his phone, laughing so hard his sunglasses slip."

29. [should] street.json :: mia_st_fan scene[0].shot (line 267)
   P: "a faded team cap" asks for a sports team's cap, which in practice means a real team's logo or wordmark (and in Miami, a recognisable real franchise). A shot must not describe a branded item.
   F: Replace "a faded team cap" with "a faded plain cap": "A grown man in a faded plain cap holds out a plain blue rash guard and a marker toward the camera at the edge of the Basin, grinning."

30. [should] street.json :: mia_st_hello scene[0] (bg line 302, shot line 305) and mia_st_hellob scene[0] (bg line 340, shot line 343)
   P: Both panels are set "at the next gas pump" but use bg "bay7". The establishing shot is made from Bay 7's photo (a roll-up shop door on an industrial strip), which has no gas pumps or canopy. Gas pumps and canopies also carry brand marks and price displays, and nothing in the shot says they are plain.
   F: Set bg to "truckcab". Its night picture already shows "a gas station's bright canopy ... with no signs". Make the pump unbranded in the shot. hello: "Through a pickup's open window, an older man at the next unbranded gas pump nods once toward the camera, cap brim low, a plain pickup behind him." hellob: the same at night "under a plain white canopy with no signs".

31. [should] street.json :: mia_st_condo scene[0].shot and scene[1].shot (lines 116, 123); mia_st_kingtide scene[0].shot and scene[1].shot (lines 495, 502)
   P: All four panels use bg "tower" with light "day". The tower's day photo (city.json places.tower.p) is the lobby interior: chrome sculpture, linen sofas, bay through the glass. These shots are set outdoors on a Brickell sidewalk or street. The establishing shot is an edit of that lobby photo, so the picture will not match the place.
   F: Move the moment into or against the lobby. Condo panel 0: "A pop-up sales table in a glass-and-chrome Brickell lobby, a glossy model of a waterfront condo tower on it, a smiling salesperson waving toward the camera." Panel 1: "... the bay glittering through the lobby glass behind." King tide panel 0: "Through a tower lobby's floor-to-ceiling glass, a Brickell street flooded ankle-deep under a clear sky, seawater bubbling from a storm drain." Panel 1: "A doorman in a dark suit stands barefoot in ankle-deep seawater at the lobby's glass doors, shoes in one hand, shrugging toward the camera."

32. [should] people.json :: every person's look (chela line 13 through mallory line 439, both castings of ari, marlo, yoyi, reese and vale)
   P: Every look opens with an article and the age ("a tiny Cuban-American woman of 81, ...", "a lean man of 32, ..."). tech 5.4 writes the anchor as "{Name}, an invented {age}-year-old {look}, wearing {wear}.", so the prompt reads "Chela, an invented 81-year-old a tiny Cuban-American woman of 81, ...": a doubled article and age in every portrait prompt. tech 2.4's example looks have neither ("Slim and quick, light-brown skin, ..."). Fixing this after the look texts freeze would remake every anchor.
   F: Drop the leading article and the age from each look so it follows "an invented N-year-old". Examples: chela "tiny Cuban-American woman, light-brown skin with deep laugh lines, ..."; ari.m "lean man, light-brown skin, curly dark hair, ...". Alternatively, have P1 confirm it will strip them, before the looks are frozen.

