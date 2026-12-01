Head writer's review of Doha's remaining files (e91ded1: sacha, joy, anil, street). Same process as doh-1. Some findings may already be fixed by your checklist pass (b848ae9). Skip those, and apply the rest on top of your latest. Then push and message me the hash.

Duplicates: 6=26 (hotel bg), 9=29 (Rory's bottle).

MY CALLS:
- #1: add a `keep` to "Thank you for this week" (a napkin or sketchbook drawing of the hull). Keep sacha_t_olbia: I've asked the engine to carry a town person's later-leg texts into epi.json. If it declines, I'll tell you to move the postcard into the epi card.
- #2 and #3: apply. I'll register doh_sacha_con in bible 7.2 (set: sacha_map; read: Pattaya's Teo beat).
- #4: scars as given.
- #5: use the sketchbook.
- #6/#26: apply #26 (bg dhows, the Corniche kerb).
- #7 and #10: apply.
- #8: gate guest lines on `lodge`, as given.
- #11 to #21: apply as given.
- #22 to #30: apply as given. The player's hand, a second diner and the player's own ski are never in a picture; paper is a sheet of blurred figures.

New entries 22 to 42 in lessons.md come from this review and Miami's. Check all of Doha against them once more.

THE FINDINGS:

#### LENS fidelity kept 10 nits 4
1. [must] sacha.json :: texts sacha_t_olbia (leg R5); sacha_drive_end ch[2] 'Thank you for this week'
   P: Tech 4.4 packOut drops a town's people and lines when you leave. Only a follower (`trav`) and an `hv_` holder are kept, and only dock/epi/follow blocks go into epi.json. The clean-fling Sacha (rom 0, doh_sacha_memory) is neither, so the R5 postcard text can never fire. Its keepsake option ('Pin it up in the box') goes with it. Romance brief 4.2 says a clean fling ends at 0 'with a memory and a keepsake', and bible 5.1 promises the postcard at Olbia, so the clean fling currently pays out nothing after Doha except the epi card.
   F: Add `"keep": "A napkin with a hull drawn on it"` (or a sketch) to the 'Thank you for this week' choice's fx. Either move the postcard into the always-loaded `epi` card (which already describes it), or ask the head writer and engine to compile a heart's later-leg texts into epi.json. Until then, delete sacha_t_olbia.

2. [should] sacha.json :: sacha_map_teo ch[0] / sacha_map_any ch[0]; sacha_drive_con fx
   P: doh_sacha_con is set only in sacha_drive_con, a free-slot wd7 Night beat at the dhows that competes with Faisal's doh_tellhamad. A player who gave Sacha the map and never asked why, then spent Sunday night at the yard, is never conned. Pattaya's reveal (Teo quoting your setup) then never fires, although bible 5.1 says the con follows from the ignored clue, not from attending the drive. doh_sacha_con is also read in another pack but is missing from bible 7.2's registry.
   F: Add `"flag": "doh_sacha_con"` to the 'Give Sacha the map' and 'Tell Sacha the map' choices. Key sacha_drive_con's `when` on `{flag: "doh_sacha_con"}` and keep its rom 4 there. Ask the head writer to register doh_sacha_con in 7.2 (set: sacha_map; read: Teo's Pattaya beat, C7).

3. [should] sacha.json :: sacha_map_teo when {seen:sacha_d_souq, flag:doh_teo_help}
   P: The plain question 'Did Teo clear your container?' and the lie choice that leads to heartbreak exist only in the variant that also needs the dinner. A player who used Teo but skipped (or could not reach) the dinner gets sacha_map_any, which has no Teo question, so the bible's heartbreak ending ('you lied about something Sacha asked plainly') cannot be reached on that route.
   F: Change sacha_map_teo's when to `{"flag": "doh_teo_help"}` and give panel 0 the same `v` sacha_map_any uses: `{when:{notseen:"sacha_d_souq"}, say:[["sacha","Your launch map. Which one do you run off the line? Professional curiosity."]]}`.

4. [should] sacha.json :: sacha_drive_hurt fx; sacha_drive_con fx
   P: Romance brief 4.2's endings table says Heartbreak leaves state 4 'with a scar' and It was a con leaves '4, a scar, a crime flag'. Both beats set rom 4 but no `scar`, so trust's ceiling never drops.
   F: Add a scar to both, in the romance brief's format: sacha_drive_hurt `"scar": [20, 20]` and sacha_drive_con `"scar": [20, 20]` (starting values for the season bot).

5. [should] sacha.json :: dock[0]; epi[4] (doh_sacha_memory) card.lines[0]
   P: hv_sacha and doh_sacha_memory need only the recusal, not the dinner. The dock panel ('Sacha holds up the napkin') and the memory card ('One dinner, one drive...') assume sacha_d_souq happened. Greeting 2.up and drive_end panel 2 already guard this, but these two do not. A `v` cannot fix the dock, because the napkin is in the shot.
   F: Dock: change the prop to something that always exists, the sketchbook from drive_end panel 1. Shot: '...holding up a small sketchbook open on a finished hull drawing...'; cap: 'The hull in the sketchbook is finished. "I measured twice."'. Memory card: 'One drive, one red light on the Corniche.', or split into two epi entries on seen/notseen of the dinner.

6. [should] sacha.json :: sacha_drive_con panel 2; sacha_drive_end panel 3 (bg "hotel")
   P: These panels' bg is `hotel`, which is the marble lobby interior, but the shot is a car stopped outside the hotel entrance at night. As the first `hotel` panel in each scene, it becomes the establishing shot, built from the lobby photograph, so the reference and the shot disagree about where Sacha is.
   F: Use bg "dhows" (the Corniche kerb the drive started from) with shot '...a car stopped at the Corniche kerb near the hotel at night...', or keep bg "hotel" and reshoot inside: 'Sacha at the lobby's glass doors at night, car keys in hand, turned toward the camera'.

7. [should] anil.json :: texts anil_t_card2 when {sto:{anil:2}}
   P: Bible 5.1 earns Anil's card at 'Anil's bond 40+'. The note reads this as stage 2 (bond 35+) on the grounds that `sto` is the only test of another person's bond. This text is Anil's own line, though, so the owner-bond condition `b` (kept from folk.js, tech 2.7) tests the exact number.
   F: Replace `"sto": {"anil": 2}` with `"b": 40` and keep `noflag: ["doh_anil_way", "doh_card_hamad"]`.

8. [should] joy.json :: joy_checkin p0 ('Your key'); race.* ('A note on your pillow'); race.crash[2]; greet lines naming the guest's key or room (e.g. -1.up[1], -1.cold[2], 0.flat[0], 0.up[0], 2.cold[2])
   P: R1 offers three lodging tiers (bible 5.1: all hotels), and only the team hotel is Joy's. A player at the crew-motel or nice-place tier still gets Joy handing over a key, notes on their pillow and moving them to a low floor.
   F: Gate the guest-only lines with the tech 2.7 condition `lodge`. joy_checkin: a panel-0 `v` for non-guests, e.g. `{when:{lodge:["crewmotel","niceplace"]}, say:[["joy","Not staying with us? The bar on the left is still the only one that pours."]]}`. Turn the key and room greetings into `{x, when:{lodge:["teamhotel"]}}`, keeping 3+ plain lines per pool. Give each race band at least one line that is not a pillow note, e.g. a front-desk message or a text.

9. [should] street.json :: doh_st_heat scene[0].shot
   P: The shot has Rory 'holding out a full one-litre water bottle toward the camera, arms folded'. Rory can't do both, so the picture will be muddled.
   F: Shot: 'Rory in the shade of a white canopy in midday heat haze, holding out a full one-litre water bottle toward the camera, the other hand on hip.'

10. [should] anil.json :: chats anil_c_son when {t:40}
   P: The chat gives away bible 5.1's trust-50 reveal (his son in Kochi, the storefront before graduation) at trust 40, ahead of people.json's know[1]. Sacha's past chat, by contrast, is gated at its tier (t 30).
   F: Change `"when": {"t": 40}` to `"when": {"t": 50}`.

#### LENS writing kept 11 nits 8
11. [must] sacha.json :: dates sacha_d_souq ch[1] (line 318); texts sacha_t_napkin (line 323)
   P: The napkin hull has a "sponson", but the file makes the napkin hull the same as Sacha's six-year dream boat. sacha_f_hull calls it "Twelve metres, wooden, one mast", sacha_drive_end says "Six years I've drawn one hull", and the dock panel says "The hull on it is finished". A wooden single-masted boat has no sponsons, and a watercraft professional will catch that. It also wastes the payoff: the drive line "This week I worked out where the chine goes" never connects to anything the player said.
   F: Line 318: `Slide the napkin back: "Your chine's two degrees off."`. Line 323: "Corrected the chine on the napkin. You were right. Don't get used to it." The player's dinner note then pays off in the drive line.

12. [must] joy.json :: greet: -1.up[0], -1.flat[0], 0.up[1], 0.flat[0], 0.cold[0], 1.up[1], 1.flat[0], 1.cold[0], 2.up[1], 2.cold[0], 3.up[1], 3.cold[1], 3.flat x-line (lines 5,10,29,33,45,53,58,69,77,94,103,116,126); also 2.down[1] (line 90), 1.up[2] and 3.up[4] ('In before midnight')
   P: Thirteen greetings open with "Good evening", and several more only fit at night ("I have nine more hours", "In before midnight"). Joy's schedule row is the hotel from 07:00 to 23:00, so these lines will often play at Morning and Afternoon, where a native speaker hears them as plainly wrong.
   F: Drop the salutation from most of them, for example: line 5 "Is there anything the hotel can do for you?", 29 "The fountain is working today. Make a wish.", 53 "You remembered my name! Most guests read the badge.", 77 "I upgraded your towels. Do not ask how.", 103 "The kitchen sends a cake. I sent the kitchen.", 126 "That is all for today.", 90 "Hours left on this shift. Talk to me about anything else.". Keep at most one night line per pool, gated as {"x": "Good evening.", "when": {"slot": ["e","n"]}}, so that every pool still has a plain line that reads right at any hour.

13. [should] sacha.json :: greet -1.up[2] (line 7), 2.flat x-line at quay (line 86), 3.up[4] (line 105), follow.greet.flat[0] (line 347)
   P: Several lines are wrong for the time or place where they play. "Good afternoon" plays at the hotel bar at 22:00. "The basin is flat tonight" is tied to the quay, where Sacha stands from 07:00 to 19:00. "I saved you the shade" has no condition, so it also plays at night at the bar, and it repeats Hamad's greeting word for word (hamad.json: "There you are. I saved you the shade."). "Morning." in the follow block plays at the @bar row, 21:00 to 23:00.
   F: 7: "Hull, then plate. Nothing else." 86: "The basin is flat. Look at it. Free inspection." 105: "I saved you a mint lemonade. It's the only bribe I accept." (this ties to Sacha's treat). 347: "The tech line opens at eight. Not for you. Sadly."

14. [should] sacha.json :: race.dnf[0] (line 175), follow.race.dnf (line 368)
   P: "Which part? Tell me which part." is Anil's catchphrase (bible 5.1, and all three of anil.json's race.dnf lines). After a DNF the player hears the same words from both of them, which flattens two distinct voices.
   F: 175: "I saw it stop. I want to know why. I'm asking as a person." 368: "Don't tell me the part yet. Tell me you're all right. Then the part."

15. [should] sacha.json :: race.pod[1] (line 172), race.pts[0] (line 173)
   P: "Either way, I measured nothing wrong." and "I'll be checking." have Sacha inspecting your ski. These lines play on Sunday, after the Friday recusal that is the point of Sacha's arc, and the follow block's joke is that your ski is the one Sacha never checks.
   F: 172: "Third step, or second. My colleague found nothing wrong. I asked. Twice." 173: "Points. Next round, more. I'll be watching. Only watching."

16. [should] sacha.json :: dates sacha_d_souq scene[1].say (line 305)
   P: "...This is a lot of hulls." is lifted almost word for word from WRITING.md 2.7's placeholder example for the test town's Noa ("I draw hulls when I'm nervous. This is a lot of hulls."). The first half, "when a conversation needs a second subject", is clunky.
   F: "Three hulls since the bread came. Draw your own conclusions."

17. [should] sacha.json :: greet 3.down[1] (line 118)
   P: "I'm tired of being the only exact person in the Gulf." A European official calling a whole region sloppy aims the joke down at the host town, against GDD 1.3 (satire aims up) and the Doha care notes.
   F: "I'm tired of being the only exact person in this paddock."

18. [should] sacha.json :: greet 1.up[0] (line 52), 2.up[0] (line 76); joy.json greet 1.up[0] (line 52), 2.up[0] (line 76), 3.up[0] (line 102)
   P: "There you are" opens greetings six times across Doha (Faisal, Hamad twice, Joy twice, Sacha), and "You again" twice more. Sacha's "You again. Good. ..." is WRITING.md's Bram example almost word for word. The voices blur at the very first line of a greeting.
   F: Sacha 52: "Just in time. I had a question about your grate." Sacha 76: "Ah. I drew something. Don't laugh." Joy 52: "My night porter has a question about your ski. He has been rehearsing." Joy 76: "The night porter wants your autograph. I said no." Joy 102: "I saved you the quiet room on the high floor. I moved a golfer."

19. [should] joy.json :: chats joy_c_work.line (line 136)
   P: Ninety staff cannot run a 400-room hotel (a Gulf luxury hotel runs about one or more staff per room). "I run all of it" also overstates her job: a duty manager runs the hotel only on her shift.
   F: "Four hundred rooms, five hundred staff, a fountain that eats coins. On my shift, mine."

20. [should] joy.json :: chats joy_c_ledger.ask (line 167), joy_c_home.ask (line 145)
   P: Both questions presuppose secrets the player cannot know yet. "Ask what guests ask her to forget" gives away the trust-70 reveal (her private ledger) in the menu, before she tells it. "Ask who she calls at nine" opens at stage 1, but the nine o'clock call is only mentioned in a stage-3 greeting.
   F: 167: "Ask what a duty manager never writes down" (her answer, that she writes it all down, becomes the reveal). 145: "Ask who she keeps checking the clock for".

21. [should] street.json :: doh_st_falcon scene[1].say (line 26)
   P: Quinn's "I'll ask him first. I'm learning." answers the scene's second choice ("Ask the falconer first, for Quinn") before the player makes it, so the choice means nothing. "I'm learning" also assumes doh_st_photo has already played, but street encounters can come in any order.
   F: "Can I? He won't mind. Right?"

#### LENS lines kept 9 nits 2
22. [must] street.json :: doh_st_gahwa, scene[0].shot
   P: The shot has Faisal pouring into "a small cup held out toward the camera", and the caption ("Fourth cup, right hand, as you were shown") makes it the player's cup. The image model will draw the player's hand holding the cup at the bottom of the frame. GDD 8.2, bible 1.10, WRITING 3 and tour.json look.eyes all say the player never appears, not even a hand.
   F: Take the cup out of the player's hand. Replace the shot with: "Faisal under the yard's shade awning in the morning, raising a brass coffee pot toward the camera to pour again, smiling." The caption can stay as it is.

23. [must] sacha.json :: sacha_d_souq (dates[0]), scene[1].shot
   P: "...a plate of grilled fish between them" puts a second diner at the table. It invites exactly the failure CLAUDE.md records: a date panel that drew the player as a second person at the table. The camera is the player's eyes and nobody may sit where it is.
   F: Replace with: "Sacha sketches a boat hull on a paper napkin at a lantern-lit table in the evening, a plate of grilled fish beside the napkin."

24. [should] sacha.json :: sacha_precheck (beats[0]), scene[0].shot and scene[1].shot
   P: Both panels make the player's own ski their subject ("crouches at the stern of a race ski on a trailer... torch on the hull", "stands up beside the ski's stern"). GDD 1 and 8.2, bible 1.10 and WRITING 3: the player's ski appears only as bare handlebars in a POV panel. A generated ski would carry a livery that does not match the one the player created. Also, "torch" can be drawn as a flame.
   F: scene[0]: "Sacha crouches under a white canopy on the quay at dusk, a flashlight in one hand, writing on a clipboard balanced on one knee." scene[1]: "Sacha stands up under the canopy at dusk, pushing wire glasses up, clipboard in hand, looking toward the camera."

25. [should] sacha.json :: sacha_map_teo (beats[1]) scene[0] and scene[1]; sacha_map_any (beats[2]) scene[1]
   P: Three things are wrong here. A "setup sheet" lying face up is printed text, and no shot may hold readable text. It is laid "on a ski's seat", which is the player's ski, so it breaks the handlebars-only rule. And Joy's writer already uses the safe form for paper props ("a printed sheet of blurred columns") that this file should match.
   F: map_teo scene[0]: "Sacha leans on a toolbox under a work-lit canopy on the quay at dusk, a sheet of blurred figures on a clipboard." map_teo scene[1]: "Sacha photographs a sheet of blurred figures laid on a toolbox lid with a phone, under canopy work lights at dusk, the basin dark behind." map_any scene[1]: "Sacha holds a phone over a sheet of blurred figures laid on a toolbox lid, under canopy work lights at dusk, smiling slightly."

26. [should] sacha.json :: sacha_drive_con (beats[6]) scene[2]; sacha_drive_end (beats[7]) scene[3]
   P: These panels use bg "hotel", which city.json describes as the marble lobby inside, day and night. But the shot is a car stopped outside the hotel entrance. The first hotel panel's picture is built from the lobby photograph, so the place and the shot contradict each other. A hotel entrance also invites a name sign over the door.
   F: Change bg to "dhows" on both panels. Replace the shot with: "Sacha turned toward the camera from the driver's seat, parked at the Corniche kerb at night, glasses pushed up, the lit dhows behind." The "Not here" lines still read correctly.

27. [should] sacha.json :: dock[0]
   P: The panel declares "light": "night", but its shot says "at dusk". The light and the shot both feed the picture, so they ask for two different times.
   F: Change the shot to: "Sacha leans on a dock rail at night, glasses pushed up, holding up a folded paper napkin, calm water and lights behind." Or drop the light key and keep dusk.

28. [should] anil.json :: doh_karak (beats[1]), scene[0].shot
   P: "Anil hands a small glass of karak tea across a ... stall counter": handing implies someone taking it, and the model is likely to draw the player's hand reaching for the glass. Not even the player's hands may appear.
   F: Replace with: "Anil holds out a small glass of karak tea toward the camera across a lantern-lit stall counter at dusk, a phone tucked against his shoulder."

29. [should] street.json :: doh_st_heat, scene[0].shot
   P: The pose cannot be photographed: Rory is "holding out a full one-litre water bottle toward the camera, arms folded". Nobody can hold something out with arms folded. A bottled-water label also invites a brand.
   F: Replace with: "Rory in the shade of a white canopy in midday heat haze, holding out a plain unlabelled one-litre water bottle toward the camera, unsmiling."

30. [should] street.json :: doh_st_falcon scene[1]; doh_st_photo scene[0] and ch[0].then[0]
   P: Bible 3.4 gives Quinn a shoulder camera rig, but these shots give Quinn "a small camera". "Camera" is also used both for Quinn's camera and for the viewpoint ("camera raised and swinging away from the camera", "half-raises a small camera ... glancing toward the camera"). That invites the model to point Quinn's lens at the viewer and makes the shot unclear.
   F: Call it "the shoulder rig" and keep "camera" for the viewpoint only. falcon scene[1]: "Quinn half-lifts the shoulder rig in the lantern-lit lane at dusk, glancing toward the camera for permission, the falcon blurred in the foreground." photo scene[0]: "Quinn on the Corniche promenade in hazy afternoon light, the shoulder rig raised and aimed sideways at the waterfront, dhows moored behind." photo then[0]: "Quinn lowers the shoulder rig on the Corniche in afternoon haze, nodding toward the camera, a little embarrassed."

