Head writer's review of Rory, Nour, Quinn, Lux and people.json at 42c1c73. Check each finding against your e6e7fa9, skip what's fixed, apply the rest, push, and message me the hash.

MY CALLS:
- #1: rory_partner's ♥ becomes a kiss (limit "kiss", one kiss panel, fx {rom:2, flag:"rory_partner"}). Rory's overnight moves to a later beat: R9 wd1 or wd2 Night at the hauler, when {rom:[2,3,5], flag:"rory_partner"}, limit "night". Never a race eve.
- #2: rom:1 on quinn_burn and quinn_burn_r7. Both ♥ choices become kiss-only. Quinn has no overnight in the season: the kiss by the barrel is the gesture, and whatever follows belongs to the epilogue (her epi/dock). If the checker's MIN demands a morning panel for her, ask the engine to waive it for Quinn.
- #3: moot. Toba hosts tob_tear in ruth.json (plate-one-tob), with camille_medtent as its part. rory_canopy's references are fine.
- #43: strong language is allowed, not required. Give Quinn a little if it fits a documentary producer under pressure; Nour stays broadcast-clean on air and may swear off air. This isn't a must.
- Everything else: apply as given. New lesson from this review, which applies to every heart: a ♥ choice whose `then` has a night panel needs state 2+, spark 55 and trust 40. Make sure the romance can actually get there before that scene.

THE FINDINGS:

#### LENS fidelity kept 32 nits 5
1. [must] rory.json :: beats rory_partner (R8 wd7 Night), ch[0] "Kiss Rory, here in the shop"
   P: The grand gesture's ♥ choice can never be offered. Its `then` includes the night insert (worklamp, night:true), so love.js choiceKind classes it as "night". gateOk("night") requires state 2/3/5/6 plus spark 55 and trust 40 (rules.love.gates.night) before the choice shows, and hidden ♥ choices are not shown at all. Nothing in rory.json takes Rory past state 1: rory_storm sets rom:1, canopy and shutters only add spark, and Rory has no dates. Every player therefore sees only "Shake on it". Bible 3.3 #9 makes the ♥ choice the kiss that moves him to Seeing or Together.
   F: Make the ♥ choice a kiss: limit "kiss", one kind:"kiss" panel in `then`, and fx {rom:2, flag:"rory_partner"}. That passes the kiss gate from state 1 at spark 45. Move the cut to black into a new beat that keeps the travelling-♥ morning minimum and Rory's overnight rule (hauler or home, never a race eve), for example R9 wd1 or wd2 Night at `hauler` with when {rom:[2,3,5], flag:"rory_partner"} and limit "night".

2. [must] quinn.json :: beats quinn_burn_kiss ch[0] and quinn_barrel ch[0] (R9 wd4 Evening)
   P: Quinn's grand-gesture kiss is unreachable. Both ♥ choices carry a night insert, so love.js requires state 2/3/5/6 with spark 55 and trust 40. Quinn's romance is locked until this scene, so she is at state 0 or 1. R9 is also the !enddock leg, where heartOkK's noNew hides any ♥ choice for a person at state 0. The fire barrel therefore offers only the plain choice, against bible 3.4 #7 and 5.8 ("a romance that a grand gesture unlocks this week (Quinn's burn)" may move).
   F: Add rom:1 to the fx of quinn_burn and quinn_burn_r7 ("romance opens"); FX.rom is not blocked by noNew. Make both ♥ choices a kiss: limit "kiss", one kiss panel, fx {sp:10, rom:2}. Ask the head writer where Quinn's overnight and morning go (a later beat, once she is at Seeing), because no R9 slot after wd4 Evening can hold one.

3. [must] rory.json :: beats: tob_tear missing (R7 wd6 Afternoon)
   P: Bible 5.7 says "The tear `tob_tear` | Rory's writer hosts": in moto 1's gust your canopy collapses and the ulos tears on the frame, and Camille's med tent is its part. rory.json has no tob_tear. Camille's camille_medtent and camille_medtent_sold (in:"tob_tear") are orphaned, and rory_canopy's "The gust flattened the paddock" / torn-ulos insert refers back to a scene that never plays.
   F: Add tob_tear to rory.json: leg R7, ev:"between" (the pits after moto 1, GDD 4.5 / tech 4.9), panels for the canopy coming down in the gust and the ulos tearing on the toolbox, then the med tent. Give it no choice set of its own, because Camille's two parts (one gated on camille_back_sold, one on its absence) always supply one.

4. [must] rory.json :: beats rory_lit (when {res:{crash:true}})
   P: Bible 3.3 and 2.6 light Rory three ways: a hard crash, the R6 storm hold, or a near miss he sees. Only the crash is written. love.js:54 halves Rory's spark gains until S.bt.rory_lit, so a player who never hard-crashes (the bots aim for about 1 to 3 hard crashes a season) stays halved all season. From sp0 5, the sp 30 that rory_storm's ♥ needs is then out of reach in practice.
   F: Add the storm-hold trigger: a Rory part in:"gyr_storm" (R6 wd5 Night) with fx {sp:15, flag:"rory_lit"} and when {noflag:"rory_lit"}. Ask K3 to have love.js:54 test flagOn("rory_lit") instead of S.bt.rory_lit; rory_lit already sets that flag. Note the near-miss trigger as open for the head writer.

5. [must] quinn.json :: texts quinn_t_throw2 (when.flag)
   P: It reads tr_throw_r2. The head writer settled that Teo's Pattaya flags are pat_throw_r2 / _no / _dx (open-calls, settled #1). The checker also reports FLAGREAD. As written, the text never fires and Quinn never holds the Pattaya throw.
   F: when {flag:"pat_throw_r2", wd:7, slot:"n"}; see also the throw-verdict finding below.

6. [must] quinn.json :: beats quinn_villain_you ch[0].lose.fx; texts quinn_t_aired
   P: When Quinn airs your raw footage (flag quinn_aired), nothing sets tr_case_tip. Tech 6.1 says "a person's beat sets it with fx.flag (... Quinn airing raw footage)", and bible 7.2 lists quinn_villain as the source. The case also moves only +5 (in the R8 text), but GDD 5.3 has "Quinn's footage aired (+10 to +25)". A raid at case 40 can then never find anything through Quinn.
   F: Set flag ["quinn_aired","tr_case_tip"] in the lose branch (a flag is fine at Toba; keep the case number out of Toba). Raise quinn_t_aired's case to at least +10 on both options.

7. [must] nour.json :: beats nour_cold ch[0].fx.leak and ch[1].fx.leak
   P: leak:true does not do what bible 3.8 asks ("leak of your heaviest open love secret, on air"). FX.leak in love.js leaks the first open secret whose k is the beat's k, which is nour: a secret about you and Nour, or the `told` record. A neglected Nour exposes whoever you have been keeping off camera, normally someone else, so the effect leaks the wrong secret or nothing.
   F: Ask K3 for a leak form that exposes the heaviest open love secret about anyone (for example leak:"heaviest"), and use it on both choices. Until it exists, flag the gap in open-calls rather than shipping leak:true.

8. [must] nour.json :: leak.confront[0].ch[0..3] (flag nour_benched on Confess, Lie, Blame, Walk out)
   P: Nour's confront set plays when a secret about someone else, kept from her, leaks (love.js EV.leak and confront exclude s.k), or at jealousy 65 with nothing found. confront() applies each written choice's other fx through extra(), so she is benched because you cheated on her, and even when nothing leaked. Bible 3.8 benches her only when a love secret with her leaks publicly. love.js never sends that leak to her confront set.
   F: Remove nour_benched from all four leak choices. Ask K3 to set nour_benched when a love secret whose k is nour leaks (in leakNow), and record it in open-calls.

9. [must] nour.json :: off-air panels: nour_crew (scene 0-3, ch[1].then), nour_gate (scene 0-4, ch ♥ then), nour_wrap (scene 0-3), dates nour_roof, nour_aper, nour_stilts (all panels), leak (all panels)
   P: These shots dress Nour in the emerald or cream silk shirt, but no panel has a `wear` override. Tech 5.4 builds every panel prompt "dressed by wear", so the build also sends wear.usual, the sleeveless broadcast vest (R3, R4, R5, R6, R8 and L4 have no byLeg entry). The model gets two outfits, and the picture may show the kit at a barbecue, a gate or a date. lux.json does this correctly with "wear":{"lux":"off"}.
   F: Add an outfit to Nour's wear in people.json, "night": "an emerald-green silk shirt open at the collar, high-waisted wide-leg black trousers, flat gold sandals", and put "wear":{"nour":"night"} or {"nour":"off"} on every off-air panel listed (WRITING 4.4).

10. [must] nour.json :: seam.luck.ch[3] "Kiss Nour in front of everyone"
   P: One entry covers R2 to R9 and always sets nour_benched. Bible 3.8 part K gives two entries, and at R9 it is {hid:0, flag:"nour_public"} with no bench. Because the grid seam reads nour_benched at once, the season final's moto 4 grid caption becomes "A stand-in does the grid walk" an hour after she was on the pontoon kissing you.
   F: Split it: need {leg:["R2","R3","R4","R5","R6","R8"]} with fx {hid:0, flag:["nour_public","nour_benched"], sp:6}, and need {leg:["R9"]} with fx {hid:0, flag:"nour_public", sp:6}.

11. [should] nour.json :: seam.grid[0] and seam.scrum[0] (when {flag:"nour_benched"}); beats nour_mic scene[0].v
   P: The bench is "for the next round", but the grid caption reads the flag in the round it is set. A kiss for luck in front of everyone at race morning puts a stand-in on that same afternoon's moto 2 grid. nour_mic's v ("back on the riser") assumes the bench is over while the flag still holds.
   F: Gate the bench captions on when {sincer:{"nour_benched":1}}. Gate nour_mic's v the same way, or drop it.

12. [should] nour.json :: seam.press[2] (nour_press_3)
   P: Bible 3.8 part P is missing its variants. Var 1 (Seeing+, luckk and podk nour or null): she skips the question, "We'll leave it there." Var 2 (claim): "Who was the kiss for, {mynum}?" with her jealousy +10 on asking. The benched version has a stand-in asking. As written, she always asks "Who's it for?", and "Name the one you kissed for luck" (need claim:true) shows even when nobody was kissed for luck (lesson 12).
   F: Give question 3 entries in order: benched stand-in {flag:"nour_benched"}; var 1 {rom:[2,3,5], luckk:["nour",null], podk:["nour",null]} with the skip line plus the two ♥ Name-her entries and "Myself"; var 2 {claim:true} with fx jl:10 and the naming choice at b -6; then a catch-all. If the seam allows only 3 press entries, ask D1/K5 for per-question variants.

13. [should] nour.json :: beats nour_pier ch[1] "Tell Nour about someone"
   P: Bible 3.8 #6 gives this tell two entries: need {sp:30} adds her jealousy +5, need {spx:29} without it. Only the jealousy-free entry is written.
   F: Add the twin {need:{romn:1, sp:30}, fx:{t:6, flag:"nour_told_love", told:true, jl:5}} and give the existing entry need {romn:1, spx:29}.

14. [should] nour.json :: beats nour_crew ch[1] "Why's their pay late?"
   P: Bible 3.8 #5 gives two entries: need {t:40} adds know:2, need {tx:39} without it. Only the t:40 entry exists, so below trust 40 the honest question is not offered at all.
   F: Add {"t":"\"Why's their pay late?\"","tone":"honest","need":{"tx":39},"fx":{"t":5}} with a one-line r. The shown count stays at 3.

15. [should] nour.json :: beats nour_gate ch (♥ "Sit with me...")
   P: Bible 3.8 #9: "Not in her romance (need {rom:[0,4,6,7]}): 'Forget it.' (bond +2) in the ♥ choice's place". It is missing, so players who aren't romancing her get only two choices.
   F: Add {"t":"\"Forget it.\"","need":{"rom":[0,4,6,7]},"fx":{"b":2}}.

16. [should] nour.json :: seam.press[1] ch[1] "Bury Nico"
   P: A press-conference call-out gives grudge +3, but tour.json rules.rivals.events.callout is grudge +10 (GDD 6.4; the same number the head writer applied to nico_t1).
   F: fx {grudge:{nico:10}, fol:800}, or tag the choice so the engine applies rules.rivals.events.callout.

17. [should] rory.json :: beats rory_heat (fixed:true, slot "a", R1 wd6)
   P: R1 wd6 Afternoon is the engine's `moto1` seam (tour.json weeks.std 6a). Tech 4.9 and GDD 4.5 say the pits scene after moto 1 plays "a pack beat due here (ev:'between': ... Rory's heat illness in Doha)". As a fixed beat on that slot it competes with the seam instead of playing inside it.
   F: Replace fixed/wd/slot with leg "R1", ev:"between" (keep the scene and choices). Write tob_tear the same way.

18. [should] rory.json :: beats rory_sabotage (when {t:60, leg:[R8,R9], side:[brito,kerr]})
   P: Bible 3.3 #10: any race morning after you crossed Boyd or the Altamars. Bible 7.2 names "race-morning sabotage" as a reader of mia_boyd_refused, which this beat never reads. pat_throw_r2_dx promises "a sabotage chance at the next US race morning" (R4), but R4 is excluded. Siding with Teo or nobody also crosses Boyd and is excluded.
   F: Split it into sibling ev:"pre" beats, each with need t:60: one on mia_boyd_refused (R8/R9), one on side [brito,kerr,teo,none] (R9), one on pat_throw_r2_dx at leg R4, and one on nico_exposed. Keep the nico_exposed line as that beat's text.

19. [should] rory.json :: beats rory_partner_late (var catch-all, at mia:bay7, R8 wd7 Night)
   P: Bible 3.3 #9: if neither the gesture nor rory_northwake has happened by then, Rory tells Marisa yes and starts after Havasu. The only setter is this place-bound, free-slot beat. A player who spends R8 wd7 Night at the showroom (nico_dealer) or elsewhere never gets rory_northwake, so the Northwake ending and Havasu's reads are wrong.
   F: Add a Rory text at R9 wd1 with when {noflag:["rory_partner","rory_northwake"]} ("Told Marisa yes. After Havasu.") whose options set rory_northwake. Texts take no slot.

20. [should] people.json :: rory.sched (and rory.json rory_sabotage)
   P: "Take it. You've earned it." (rory_offer, R6) means Rory goes to Northwake after Győr. His rows still put him in your box at Toba and at Bay 7 for R8, and rory_sabotage can still have him guarding your ski at R8/R9. The same flag is reused for the R8 late case, where he stays with you until after Havasu, so the schedule cannot tell the two cases apart.
   F: Set a second flag on rory_offer ch[1] (for example rory_left, registered with the head writer). Add rows above the others with when {flag:"rory_left"} for R7, R8 and R9 (teamhotel or @pits), and add noflag rory_left to rory_sabotage.

21. [should] rory.json :: beats (missing): the throw Rory reads from lap times
   P: Bible 3.3 Mechanics: "If you throw a moto, Rory knows: trust -15 the first time, -5 if you told him first." Bible 7.2 lists the throw flags as read by Rory. Only a race line exists ("That last lap was a lie"), and race lines carry no fx, so the trust cost never happens.
   F: Add an ev:"post" beat with when {throw:["ok","obvious"]} and fx t:-15, plus a twin at t:-5 gated on a "told Rory" flag. A chat such as "Tell Rory about the band", gated on pat_throw_r2 or tr_throw_r5, can set that flag.

22. [should] quinn.json :: texts quinn_t_throw2, quinn_t_throw5
   P: Both fire on any taken band and set quinn_holds. Bible 3.4 #5 has Quinn hold "a reviewed throw", and GDD 6.5 gives Quinn the footage only when a throw is "too obvious". A clean throw, or one that ended outside the band, would still lock her romance, and "You lifted" would be untrue for an outside result.
   F: Add throw:"obvious" to both whens (for R2 together with pat_throw_r2).

23. [should] quinn.json :: texts quinn_t_lantern (noflag cay_kept)
   P: cay_kept appears neither in bible 5.3 nor in 7.2. In 5.3 the keep choice sets the card cay_card_envelope, and "Hand it to Marlo" is not a delivery either. As written, Quinn holds footage of a delivery that never happened, and 5.3 already sets quinn_holds on "any delivery" in the host.
   F: Have the text read a flag set only by cay_lantern's two delivery choices (agree on a name such as cay_delivered with C8 and the head writer), or drop the text and leave quinn_holds to the host as 5.3 says.

24. [should] quinn.json :: beats quinn_head (leg ["road","R8"])
   P: "road" includes R9. At Havasu the wd7 post seam is hav_shore (5.8), which hosts quinn_finale. Bumped to Sunday Night, the talking head would play after the End of the Dock, and the season bot asserts that nothing plays after the dock.
   F: leg:["R1","R2","R3","R4","R5","R6","R7","R8"].

25. [should] quinn.json :: beats quinn_finale scene[0..1].bg "@beach"
   P: At Havasu both coppercove and enddock carry the `beach` role (bible 5.8; Nour's R9 row was written specifically "so @beach never resolves to the end of the dock"). The stop before the dock can therefore be pictured at the end of the dock itself (the same class as review finding #6).
   F: Name the shore explicitly: bg "@pits" (Copper Cove) or the place hav_shore uses, never @beach.

26. [should] quinn.json :: beats quinn_ep2 scene[0..3].shot
   P: The shots say "a beach bar", but at Daytona @bar resolves to `fishcamp` (Gator's Rest, a tin-roofed shack on stilts over the river, bible 5.4). The picture is built on the fish camp's photograph, so the shot contradicts the place.
   F: Rewrite the shots as "the end of the fish camp's bar over the river at night..." (and so on for each panel).

27. [should] quinn.json :: epi[0] (when {case:60})
   P: Bible 3.4's villain edit is "if you were Pinched". GDD 10 defines Pinched as the bag run failing with the case at 60+. case 60 alone also catches players who got away, so they would get the interview-room card.
   F: Gate it on the Pinched outcome. Ask K6 for the condition or flag law.js records, and use {case:60} plus that.

28. [should] quinn.json :: beats (all); people.json quinn.lock
   P: Bible 3.4 opens Quinn's romance "if she never held anything", but every Quinn ♥ choice (quinn_burn_kiss, quinn_barrel) needs quinn_bury_yes or quinn_burned_r7, which only a player she holds footage on can reach. A clean player has no ♥ beat, so Quinn can never reach Seeing, a claim, her dock or the "With you" ending.
   F: Add a var member to quinn_barrel (R9 wd4 Evening, @pits) with when {quinnhold:false, sp:30} ("Nothing to burn. Walked over anyway.") carrying the same ♥ kiss as a kiss-limit choice.

29. [should] lux.json :: beats lux_show ch[1] "Find Yoyi in the crowd" vs scene[3].v (lux_hook, t:60)
   P: With lux_hook and trust 60, the panel shows Lux saying Yoyi's name on stage. lux_credit_yoyi and Yoyi's bond +20 are set only if the player picks "Find Yoyi". Picking "Hold the cable" or "Watch" loses a credit that visibly happened, and lux_credit is gated off by lux_open_yes, so the Yoyi arc and the epilogue "credit" card never see it.
   F: Split lux_show into a var group. The first member has when {flag:["lux_open_yes","lux_hook"], t:60} and puts flag lux_credit_yoyi and bk {yoyi:20} in the beat's fx; the second is the current beat as the catch-all. Drop the flag from the choice.

30. [should] lux.json :: texts lux_follow_fol (when {fol:50000, noflag:lux_follow})
   P: It has no leg gate, so it fires the moment you pass 50k followers on any leg (R1 to R4 included). Bible 3.5 #2 makes 50k a fallback only after L7 wd1 passes without a show, and 2.6 starts Lux's phone at L7. GDD 9's early trigger is 150k, not 50k.
   F: Add leg:["L7","R5","R6","R7","R8","R9"]. If GDD 9's "or at 150k, if sooner" is wanted, add a twin with {fol:150000} and no leg.

31. [should] lux.json :: beats lux_stage (R9 wd6 Night) and lux_show (R8 wd6 Night)
   P: Bible 3.5 #7 is "The tap game, as a duet", and #4 is your opening set. Neither beat carries a `show` effect, so the tap game never runs, the opener doesn't count toward `shows`, and the duet is only panels.
   F: Add fx show:"<id>" to both (ask K6 or the head writer for the Floodgate opener and bridge-party duet ids in music.js).

32. [should] quinn.json :: race.back[1]; chats quinn_c_season opts[1].r; greet.-1.down[1]
   P: Lesson 18 (two people never share a line): Quinn's "Nico did your interview for you. Loudly." repeats Nour's bible line (nour race.back[1]) in the same race-reaction moment. Quinn's "Ask me at Havasu." is Nour's bible line in nour_truck_a. Quinn's "I'm too tired to be angry." twins Lux's -1 down line.
   F: Rewrite Quinn's: back/behind Nico "Nico had the lens all afternoon. You had the face. That's the episode."; quinn_c_season r "Ask me when the season's in the can."; -1 down "Too tired to stay angry. Don't take that as a yes."

#### LENS writing kept 28 nits 3
33. [must] quinn.json :: leak.blame panel 0 in all three files (Rory say, Nour cap, Quinn cap)
   P: All three blame lines open with the same words, and so does Camille's outside the slice ("A moment. Fine. I've had moments."). Rory: "A moment. Sure. Moments happen to me too. I don't kiss them." Nour: "A moment. Sure. I've done a hundred live links in a moment." Quinn: "A moment. Sure. I've got a whole drive of moments." This is a near-twin under lessons 18 and 33. Nour's line also doesn't make sense: live links have nothing to do with a kiss.
   F: Rory: "Blame the moment. Like blaming the bolt. It's never the bolt, boss." (This calls back to rory_heat, where Rory blames the bolt.) Nour: "\"The moment. Lovely. Gav would cut that answer for being lazy.\"" Quinn: "\"Everyone blames the moment. Ten years, I've never caught one on tape.\""

34. [must] lux.json :: leak.lie.fail panel 0 (Rory say, Quinn cap, Lux cap)
   P: Nour's bible line "I read faces for a living." was copied as a template for three other people. Rory has "I read lap times for a living.", Quinn "I shoot liars for a living." and Lux "Baby, I write fake for a living." That makes four people with the same retort to one mechanic (lesson 18). "For a living" also turns up in Lux's flirt up ("I flirt back for a living") and in nour_stilts.
   F: Keep Nour's line. Rory: "Six seasons, boss. That one didn't even idle right." Quinn: "\"I've watched that face in slow motion. It doesn't hold up.\" Quinn stands." Lux: "\"Baby, that one wouldn't chart. Not even in a bad year.\"" Lux flirt up #1: "Careful, baby. I flirt back, and I'm better at it."

35. [must] lux.json :: react.flirt.down[0] in each file
   P: Four people's flirt-when-down lines are the same line: "Ask me when …". Rory: "Not today. Ask me when the pump's in." Nour: "Ask me again when I'm not working." Quinn: "Not while I'm holding your tape. Ask me when I'm not." Lux: "Not today, baby. Ask me when I'm a person again." Camille and Nico also have "Not today. Ask me…", and "Not today." is the example lesson 18 itself gives. Quinn's line is also wrong whenever it plays: her `lock` is `quinnhold:false`, so the flirt option only exists once she holds no tape, which is exactly when 'holding your tape' is false.
   F: Rory: "Put it on the clipboard. I'll get to it after the pump." Nour: "Wrong day, trouble. Try me when Gav's asleep." Quinn: "Bad light for that. I'll want a better take." Lux: "Baby, I've got nothing left to flirt with today. Keep it warm."

36. [must] lux.json :: greet 2.up[0] and 3.up[0] (Rory), 2.up[0] (Quinn), 1.up[0] and 3.up[0] (Lux)
   P: Six greetings in the tr pack open with "There you are." (five in this slice, plus Camille 2.up). Lesson 33 says outright: no six "There you are"s. On top of that, Rory, Quinn and Nour all save you something: "I saved you the good stool", "I saved you the good light", "I saved you a coffee. Well. Half a coffee."
   F: Rory 2.up: "Good stool's free. I kept it free. Sit." Rory 3.up: "Coffee's on the cooler. It's even hot. Don't get used to it." Quinn 2.up: "Good light's on the left. I've been holding it for you." Lux 1.up: "Found you. I told my driver to look for the ski face." Lux 3.up: "My whole day was waiting for this part. Come here." Nour 2.up[0]: "Trouble! Half a coffee. The other half was Gav's."

37. [must] lux.json :: greet 3.down[0] (Quinn), greet 3.down[2] (Lux)
   P: Quinn's "Bad day. Not yours. Mine. Stay anyway." repeats Rory's 3.down[0] "Bad day. Not yours. Mine. Hand me that rag." word for word for six words (lesson 18). Lux's 3.down also opens "Bad day.", so three of the four people here open their closest-stage down pool the same way.
   F: Quinn 3.down[0]: "Shit day. Don't ask. Stand where the rig can't see you." (This also gives Quinn some of the swearing her voice rule asks for.) Lux 3.down[2]: "Funny how a bad day looks great in every photo."

38. [must] quinn.json :: race.back[1] (when behind:nico)
   P: "Nico did your interview for you. Loudly. That's the episode." is Nour's bible line (3.8, "Behind Nico: He did your interview for you. Talk to me next time."), and nour.json race.back[1] uses it too. Both play on the same result, so the player can hear it from two people within minutes (lessons 18 and 19).
   F: Quinn: "Nico talked about you for an hour. Loudly. That's the episode."

39. [must] lux.json :: greet -1.down[1]
   P: "I'm too tired to be angry. Come back when I'm not." is a near-twin of Quinn's greet -1.down[1], "I'm too tired to be angry. That's not forgiveness." (lesson 18). Lux 3.cold "I'm not angry. I'm performing calm." also echoes Camille's "I'm not angry. I'm precise." and Quinn's "I'm not mad. I'm editing."
   F: Lux -1.down[1]: "No encore today, baby. Come back when I've slept." Lux 3.cold[2]: "Performing calm right now. It's a whole show. Don't clap."

40. [must] lux.json :: Nour greet 3.cold[0] and -1.up[1]; Lux greet 3.cold[1] and 0.cold[0]
   P: The two public faces have twin cold lines. Nour: "Great to see you! That was for the camera. There isn't one." Lux: "Hi, baby! That was for the cameras. This is for you: no." Nour: "Oh, hi! That's the work voice. You get the work voice." Lux: "Hi, baby! So good to see you! That's the voice. You know the voice." Lesson 18. It also blurs the two people the bible most needs kept apart: Nour is TV, Lux is music.
   F: Keep Nour's lines. Give Lux music: 0.cold[0] "Hi, baby! Love you! That's a lyric. It's not about you." 3.cold[1] "Hi, baby! That's the chorus. You don't get the verse anymore."

41. [must] nour.json :: greet 2.down[0]; greet 3.flat[4]; greet 1.up[2]
   P: Nour 2.down[0] "Belt pack's off. Sit with me a minute. Don't talk." is a near-twin of Rory 3.down[2] "Sit with me a minute. Don't say anything. Just sit." Nour 3.flat[4] "You look tired. Eat something. That's an order from the show." twins two Rory lines: 3.flat[3] "You look tired. Sit." and 0.up x "That's an order from your crew chief." Nour 1.up[2] "You again. Good. The camera likes you…" twins Lux 1.up[2] "You again. Good. Everybody else wants a favour." (lesson 18). Lux also has "Sit with me…" twice (2.down[1], 3.flat[1]), and Quinn 2.down[0] has another.
   F: Nour 2.down[0]: "Gav's gone for a smoke. Two minutes of quiet. Share them." Nour 3.flat[4]: "When did you last eat? Don't answer. Eat." Nour 1.up[2]: "Oh, it's you. The camera likes you. Don't tell it I said so." Lux 2.down[1]: "Be boring with me. It's the one thing I can't buy."

42. [must] quinn.json :: react.listen up[1], flat[0], down[0] and up[0]
   P: Quinn's listen reactions are Nour's with the noun changed. "Ha! Sorry. That's going in the cut." matches Nour's "Ha! Sorry. Loud laugh. Gav hates it." "Mm. Keep going. I'm listening with both eyes." matches Nour's "Mm. Go on. I'm half in the truck". "Thanks. Nobody asks the one holding the rig." matches Nour's "Thanks. Nobody listens to the host." Quinn's up[0] "You're good at this." is also Lux's listen.flat[1] "You're good at this. Don't go into the music business." (lesson 18).
   F: Quinn up[1]: "That's the bit. Nobody ever gives me the bit." flat[0]: "Keep going. Both eyes, no lens." down[0]: "Huh. I'm usually the one asking. Strange chair." up[0]: "Most people talk to fill the gap. You don't. Noted." Lux flat[1]: "Nobody listens in my business. Don't come into my business."

43. [must] nour.json :: all of quinn.json and nour.json (no swear word anywhere)
   P: The voice rules say Quinn "swears casually" (bible 3.4, people.json v) and Nour has "a swear where it lands" (bible 3.8). Neither file contains a single swear word (grep: 0). Lesson 4 makes a voice rule binding, decision 7 asks for strong language, and tour.json `en` already allows the words.
   F: Quinn 1.down[2]: "Shit tape all day. Everyone's being careful. You be careless." quinn_c_streamer line: "Two more seasons, or I pay back the advance. The advance is my goddamn house." quinn_ep2 panel 2: "It's true and it's good tape. I'll air it. I just hate who the hell brought it." Nour 1.down[1]: "Script's shit, Gav's cranky, I'm fine. Hi." nour_gate panel 3: "Venturi had money on Camille in moto 2. I was the money's fucking mouth."

44. [must] quinn.json :: greet 0.down[2], 2.down[2], 3.up[1], -1.down[2]; chats quinn_c_back opts[0].r; dock panel 0
   P: Bible 3.4: at a DNF the camera comes down, "the only time it ever is". Quinn's dock line pays that off: "No rig. First time all season." But five ordinary lines already lower it: "You caught me with the rig down", "Rig's off. I'm off.", "Rig's down. That's for you", "Rig's down. Doesn't mean the door's open" and "Quinn lowers the rig." That spoils the signature (lesson 3) and makes the dock line false. "Rig's off. I'm off." is also a twin of Nour 0.down "Belt pack's off. So am I."
   F: Use people.json's down marker ('on the hip') or the lens cap. 0.down[2]: "You caught me with the rig on my hip. Rare. Don't tell anyone." 2.down[2]: "Rig's on my hip. Ask me something real." 3.up[1]: "Lens cap's on. That's for you. Don't make it weird." -1.down[2]: "Lens cap's on. Doesn't mean the door's open." quinn_c_back r: "Quinn caps the lens. \"Okay. That's usable.\""

45. [should] nour.json :: chats nour_c_freight vs beat nour_crew ch[1].then; chats nour_c_2 vs nour_standup ch[2].then
   P: Each trust reveal is written twice in almost the same words: "Two winters back the crew went unpaid… I signed", "Free's the most expensive word in freight" and "Four seasons… never once said the word book" in both the chat and nour_crew; "Tin booth, dead heater. I was seventeen" in both nour_c_2 and nour_standup. A player who gets the reveal in the beat still sees the chat and hears it again.
   F: Add a flag to the know choice (`nour_crew` ch[1] fx flag `nour_freight_told`; `nour_standup` ch[2] fx flag `nour_booth_told`). Gate the chats with `noflag` on it, so the chat is the route for players who missed the beat.

46. [should] nour.json :: seam.press nour_press_3
   P: There is one question for every case: "Last one, {mynum}. The personal one. Who's it for?" The bible's two variants are missing. Var 1 (Seeing her, nobody else kissed): she skips it with a look, "We'll leave it there." That is her best quiet moment. Var 2 (claim): "Who was the kiss for, {mynum}?" Without var 2, the choice "Name the one you kissed for luck" answers a question nobody asked (lesson 12).
   F: Split it into entries. when {claim:true}: say "Who was the kiss for, {mynum}?" with the claim choice. when {rom:[2,3,5], luckk:['nour',null], podk:['nour',null]}: say "{mynum}, last one's personal… We'll leave it there." with the ♥ Name her choice and a plain one. Default: the current line.

47. [should] nour.json :: seam.luck.say; seam.grid[3]; seam.press nour_press_2
   P: Race morning's "Ten seconds, {mynum}. For luck?" is followed hours later by the grid walk's "{mynum}, ten seconds. How's the water?" and the press's "You've got ten seconds." That repeats a signature phrase within the same hour of play (lesson 19).
   F: luck: "{mynum}. Before you go out. For luck?" press_2: "One rival. Praise or bury. Clock's running."

48. [should] nour.json :: greet 2.up[2]; chats nour_c_tape opts[0].r
   P: "You're the only rider who doesn't do a bit for my mic." contradicts every player who took nour_hosp's funny choice ("Hi, Rory.", which she answered with "Heard it."). "Want to hear yourself win?" assumes a moto win the player may never have had (lesson 13).
   F: 2.up[2]: "Eleven riders did a bit for my mic today. Give me the real thing." nour_c_tape r: "\"Nobody. Yours are all in there. Want to hear how you sound from upstairs?\""

49. [should] quinn.json :: nour chats nour_c_freight opts[2].r; nour_truck_a ch[2].r; quinn chats quinn_c_season opts[1].r
   P: "Ask me at Havasu." is said three times: twice by Nour (the bible gives it to nour_truck only) and once by Quinn, whose quinn_burn_r7 also has "Ask me again at Havasu." (lesson 33: a catchphrase belongs to one person). nour_truck_a's r also stacks both of Nour's tells at once (touches the earpiece, then "That's a great question"), which spells out the subtext.
   F: nour_c_freight r: "\"Thirty people got paid. Mostly. That's the only sum I do.\"" nour_truck_a r: "\"That's a great question.\" A beat. \"Ask me at Havasu.\"" quinn_c_season r: "\"I'll tell you in the edit.\""

50. [should] quinn.json :: race.win[1] (ahead:camille); race.pod[1] (ahead:nico)
   P: Quinn's "Camille's face when you crossed the line. Got it. Framing it." plays on the same result as Rory's "Ahead of Camille, too. Getting that framed twice." (lesson 19). Quinn's pod line "Ahead of Nico, too." copies Rory's "Ahead of Camille, too."
   F: win[1]: "Camille's face when you crossed the line. I'll live off that shot for a month." pod[1]: "Nico saw you go by. I got his face. Again, closer, grin like you meant it."

51. [should] quinn.json :: beat quinn_release label and panel 0 cap; quinn_envelope panel 0 cap
   P: Quinn is given a red tally light ("A small red light follows you down the quay", "The red light is off now"). The red light going out is Nour's central symbol: the belt pack, "The red light stays off", "The red light's off. Go." Two media characters sharing one motif blurs both of them.
   F: Captions only, so no shot changes. release label: "A lens on the quay"; cap: "First night in Doha. A lens follows you down the quay." envelope cap: "After the set, Quinn is waiting by the kitchen door. The rig is on the hip now."

52. [should] quinn.json :: beat quinn_ep2 panel 3 cap; ch[0]
   P: The last panel says "Quinn packs up and leaves without a goodnight.", and then the choices have the player answering someone who has already gone.
   F: Panel 3 cap: "Quinn starts packing the rig. Doesn't look up." ch[0] r: "Quinn leaves without a goodnight."

53. [should] quinn.json :: chats quinn_c_drive line; beat quinn_head ch[0]
   P: "The rest goes on one drive…" has nothing for 'the rest' to refer to. quinn_head plays every race Sunday, but its modest line "The team did the work. I just steered." doesn't fit a DNF or a weekend at the back (lesson 13).
   F: quinn_c_drive: "What doesn't air goes on one drive, labelled by person. Yours is the thickest." quinn_head ch[0]: "\"Rory builds it. I try not to break it.\""

54. [should] lux.json :: greet 3.flat x (met:vale); greet 2.up x (met:nico)
   P: "Vale's here. I call Vale 'the sunglasses'…" is gated only on having met Vale, so it plays where Vale isn't (lessons 15 and 31). "Same Nico since we were sixteen" can't be right: Lux is 31 and Nico 27 (people.json), so they were never sixteen together. The bible says 'the same Miami party scene since their teens'.
   F: 3.flat x: "I call Vale 'the sunglasses'. Yes, I know. Shut up." 2.up x: "Saw Nico. Same chain since the teenage parties. Bigger now."

55. [should] lux.json :: chats lux_c_2 opts[0].r
   P: "A stranger pulled my cousin out." copies Nico's trust reveal in people.json ("a stranger pulled Nico out" at Haulover). Two Miami water traumas with the same anonymous rescuer reads as a slip, not a rhyme.
   F: "\"My uncle went in after my cousin. I watched from the boat. I'm still on it.\""

56. [should] lux.json :: beat lux_stage ch[1].r
   P: "'My opener, everybody!' Lux shouts after you. It isn't true. It sounds true." is false for a player who did open at Floodgate (lux_open_yes, lux_show). Lesson 35: a line must fit every path that reaches it.
   F: "\"Give it up for my rider!\" Lux shouts after you. The whole channel does."

57. [should] lux.json :: beat lux_yacht panel 2; lux_credit panel 1; calls lux_slot panel 1; texts lux_follow / lux_follow_fol text
   P: Several lines don't read as native English. "Guess what you want. Fast." (she means: tell me what you want). "Three blocks from my mom's." (garbled). "A secret show, your Saturday." Both lux_follow texts narrate inside Lux's own message ("Lux follows you. Then a voice note: …"), but a text plays over the sender's kit as her words.
   F: lux_yacht: "Everybody on this boat wants something from me. What's yours? Fast." lux_credit: "This hook. I was seventeen. It was never mine. It came from three blocks over." lux_slot: "Baby. Floodgate, on the river. Where I started. Secret show, race Saturday." Texts: "Your clip. Insane. Come to a show, baby."

58. [should] lux.json :: react.joke.flat[1]; react.flirt.flat[1]; react.listen.up[0]
   P: Three more near-twins with Nico and Camille outside the slice (lesson 18). "I laughed. Inside. Professionally." vs Nico's "I laughed inside." "I'll allow it. Don't tell my publicist." vs Nico's "I'll allow it. Once." "You listen like it costs you nothing…" vs Camille's "You listen like you race."
   F: joke.flat[1]: "I'd laugh, but my face is booked till nine." flirt.flat[1]: "Cute. My publicist would hate you. Keep going." listen.up[0]: "Most people wait for their turn. You just don't. It's unsettling."

59. [should] rory.json :: greet 0.down[0], 3.down[1]
   P: The bible's voice rule for Rory (lesson 4) is that he never says how he feels, only what he did. "Not a great one for me either" and "halfway into a mood" name his feelings.
   F: 0.down[0]: "Not a great day for the ski. I've had the pump out twice." 3.down[1]: "Talk later? I'm halfway into a pump. Dropped the same washer three times."

60. [should] rory.json :: rory_heat panels 0, 1, 3; rory_storm p0; rory_offer p2; rory_sabotage p0, p2, p3 (shots)
   P: These shots make the player's own ski a subject: "crouched on the stern of a race ski on its trailer", "socket wrench on the ski's stern", "one hand flat on the hull", "the ski between them", "inside the ski's open engine bay". The livery is the player's choice, so the picture will be wrong (lesson 24).
   F: Keep the ski out of frame. rory_heat p1: "Close on Rory's scarred forearms and shaking hands around a socket wrench, paddock white with heat." rory_offer p2: "Marisa holds out a folded sheet toward Rory at the container bench at evening." rory_sabotage p2: "Rory tightens a hose clamp by headlamp at dawn, jaw set, a red rag over one shoulder."

#### LENS lines kept 6 nits 5
61. [must] nour.json :: nour_crew (all scene panels + ch[1].then[0-2]), nour_gate (scene[0-4] + ch[3].then[0]), nour_wrap (scene[0-3]), dates nour_roof (scene[0-4]), nour_aper (scene[0-4]), nour_stilts (scene[0-4]), leak.confront nour_leak (scene[0-3]) + leak.confess/lie/blame/walk; also people.json nour.wear
   P: Off-air shots dress Nour in clothes her wear does not have, and none of these panels sets a panel `wear`. Six shots name 'an emerald-green silk shirt' and nour_stilts names 'a cream silk shirt'. Tech 5.4 builds a panel prompt from people.json `wear` plus the shot. That means `usual` (the sleeveless broadcast vest, belt pack and handheld mic) on most legs, and `rain` on R6, so nour_wrap's lobby-bar panels also get the black rain shell. Every one of these pictures is sent two different outfits. The later panels in each scene do not mention clothes, so they come out in the broadcast kit, and her outfit changes partway through a date. Lesson 2 (a shot's look must match people.json) is broken, and bible 3.8 ('Off camera, her own clothes... at night, an emerald-green silk shirt') is not in people.json. Her teamhotel kits (the lobby bar at night, 'learning tomorrow's script') will also come out in the broadcast kit.
   F: In people.json add nour.wear.night: "an emerald-green silk shirt open at the collar, high-waisted wide-leg black trousers, flat gold sandals". Put "wear": {"nour": "night"} on every panel of nour_crew, nour_gate, nour_wrap, nour_roof, nour_aper and Nour's leak panels. The panel wear overrides byLeg, which nour_wrap needs on R6. Put "wear": {"nour": "off"} on every nour_stilts panel. Ask D1 for a way to dress a kit by schedule row, so the teamhotel night kit can use `night`. byLeg cannot do this.

62. [should] people.json :: lux.wear / lux.sched niceplace row (R9 wd5-7, 10-18); lux.json lux_stage scene[0-3]
   P: Lux is `tour:true`, so the niceplace row makes a travel-set kit (bible 1.10). Kits are dressed from `wear`, and Lux's `usual` is the sequined copper stage jacket. So the R9 day kit on the suite balcony shows Lux in full stage costume at noon, while bible 3.5 dresses Lux offstage in sunglasses and the cream tracksuit. Every other offstage Lux panel had to override with `wear: off`.
   F: Add "byLeg": {"R9": "off"} to lux.wear. Then put "wear": {"lux": "usual"} on the four lux_stage panels (R9 wd6, the barge stage) so they keep the stage jacket. The dock panel already sets `off`.

63. [should] quinn.json :: quinn_burn_kiss ch[0] (then: kiss, lenscap night, black, morning) and quinn_barrel ch[0] (then: kiss, door night, black, morning)
   P: Bible 3.4 #7 gives Quinn's grand gesture as '♥ the kiss by the barrel', with no night. Both Havasu ♥ choices go straight into a full overnight and have no `need` at all: no spark 45+ for a kiss, and none of the romance brief 2.4 overnight gate (state 2/3/5/6, spark 55+, trust 40+). Quinn's romance was locked until this beat, so a player at spark 5 and state 0 is offered a night. Also, the cut to black starts in the R9 wd4 Evening slot and runs to 'Morning', which jumps over the fixed R9 wd4 Night twist `hav_flag` (bible 5.8).
   F: Follow the bible: end both ♥ choices at the kiss. Drop the insert, black and morning panels and set `limit` to "kiss". Add need {"sp": 45} plus a state need, as the other kiss choices have. If an overnight is wanted, add it as a separate ♥ entry gated {"sp": 55, "t": 40, "rom": [2,3,5,6]}, and ask the head writer how it can sit before the fixed wd4 Night beat.

64. [should] quinn.json :: quinn_finale scene[0], scene[1] (bg "@beach")
   P: At Havasu both `coppercove` and `enddock` have the `beach` role (bible 5.8). Bible 3.8 changed Nour's rows 'so `@beach` never resolves to the end of the dock'. quinn_finale is a stop on the walk before the End of the Dock, and its shot ('a lakeside bench at dusk') matches enddock's 'bench at the end'. If @beach resolves to enddock, the picture shows the dock before 6.2 reveals who is waiting there.
   F: Set bg to "hav:coppercove" on both panels, or to whatever place the host hav_shore uses.

65. [should] rory.json :: rory_claim scene[0], scene[1] (bg "@water")
   P: rory_claim is a part of pat_claim, which bible 5.2 puts at `rentals`. At Pattaya the `water` role belongs to both `rentals` and `pier` (Nok's dive boat at the concrete pier). If @water resolves to the pier, the shots ('on the sand beside a rental ski at the water's edge') clash with the place photo and with the host's place.
   F: Set bg to "pat:rentals" on both panels.

66. [should] quinn.json :: quinn_ep2 scene[0] shot (bg "@bar", R4 wd7 Night)
   P: At Daytona the only `bar` place is `fishcamp`, a tin-roofed fish camp on stilts over the river (bible 5.4). The shot says 'at the end of a beach bar at night', so the picture is asked for a beach bar inside a riverside fish-camp place.
   F: "Quinn sits alone at the end of the fish camp's bar over the river at night, a laptop's glow on the face, the shoulder rig on the next stool."

