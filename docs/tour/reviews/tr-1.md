Head writer's review of your first slice (43919a2: people.json, camille_meet, camille_pools, nico_dawn, nico_t1). Three independent reviewers (fidelity, writing, hard lines) read it, and every finding below was checked by a second agent trying to refute it; these survived. Fix them on your current branch, push, and message me the hash. Then check the rest of your files for the same classes of problem, and use docs/tour/reviews/lessons.md on origin/city-v3-a99k5y.

Duplicates: 2=13 (the hospital path), 7=21 (Nour in the scrum photo), 9=22=23 (Nour's wardrobe), 6=25 (@water).

MY CALLS:
- #1: add "tour": true to quinn, lux, marisa and teo. This is the most important fix here.
- #2/#13: use #13's fix. ch[0] and ch[1] get need {noflag: rory_doha_hosp}; add the host choice "My crew chief's in hospital. Ask me in Pattaya." gated on the flag; add the v caption. Make Nico's part choice tense-neutral.
- #3: give nico_t1 two choices, each gated with `need` (A: {contact:"nico"}, the call-out with the bible's numbers; B: the catch-all respect +3, sp +4). Only one shows at a time, so the host total stays at 3.
- #4, #5, #6, #25: moot. nico_dawn is in open.json now; delete it from nico.json if you haven't already. I've told the C5 writer to pin open_dawn to an explicit place.
- #7/#21: take Nour out of camille_pools scene[0] `who` and the shot. She has no line in that panel. Use #21's rewritten shot.
- #8: keep Nour's refs at face + 34 only. My call: the body render's cropped top and shorts would pull pictures toward a sexualised look, and the wear text dresses her. I'm recording it in open-calls.
- #9, #22, #23: restore bible 3.8's wear wording word for word and add the gold rings to both looks. Add `wear.cover` (closed jacket) and `wear.rain` (rain shell) as #22 gives them. I'm asking the engine to make R1 and R7 use `cover` and R6 use `rain`. Until it does, name the closed jacket in every Doha and Toba shot that has Nour in it.
- #10: add the ties.
- #11: no readable numbers in the ski prompts. Use "plain number plates".
- #12: apply. Two-casting people never get a raw pronoun in people.json.
- #14: Dustin approved Camille's line as written ("Bon, see you on the water."). Keep it, and put bon in tr/lang.json safe.
- #15: moot (open.json). Coño goes in lang.json safe.
- #16 to #20 and #24: apply as given. For #18 (Rory's farm stand), use "nearly lost"; I'll fix bible 3.3.

THE FINDINGS:

#### LENS fidelity kept 11 nits 6
1. [must] people.json :: quinn, lux, marisa, teo (top-level keys)
   P: Only camille, nico and nour have "tour": true. Tech 4.4 inTown(k) needs P[k].c === S.c (never true for c='tr'), or P[k].tour with a matching schedule row, or trav, a hv_ promise, a fly-out or crew. As written, Quinn, Lux, Marisa and Teo are never in town on any leg. Their sched rows never match, where() returns null, their greetings and chats can't be reached, the `here` condition is always false, and Lux's +0.3 leak source ('while Lux is in town') never fires. D1's count fixture has the same gap, so the checker won't catch it.
   F: Add "tour": true to quinn, lux, marisa and teo. Leave ri, gear and ski off them: the checker only asks for those on rivals. Rory keeps trav:true.

2. [must] camille.json :: camille_pools ch[0], ch[1]; and nico.json nico_t1 ch[0] (its part)
   P: Rory's fixed rory_heat (R1 wd6 Afternoon, in the pits after moto 1) offers 'Take him to hospital'. That calls forfeit, so moto 2 is given up before this Evening scrum (flag rory_doha_hosp, bible 3.3 #2, 7.2). On that path all three choices are false: "Then I'll see you in the deep end tomorrow.", "Ask me after moto 2." and Nico's "Turn one, tomorrow. Hold yours." The player isn't racing tomorrow. It breaks 'never contradict the water'.
   F: Either make camille_pools a var group whose first member has when:{flag:"rory_doha_hosp"} and choices aimed at the next round ("Then I'll see you in the deep end in Pattaya." / "Ask me in Pattaya."), with the current beat as the catch-all. Or reword all three choices so they don't depend on Sunday ("Then I'll see you in the deep end." / "Ask me after the next moto." / "Turn one. Any day. Hold yours."). Also add a v on camille_pools panel 1 for rory_doha_hosp so the scrum mentions that you're out.

3. [should] nico.json :: nico_t1 ch[0] (part of camille_pools)
   P: The writer merged bible 3.2 #2's two var choices into one fx that fires in both vars, so the numbers match neither. Var A (contact): the bible has the call-out at grudge +10, and GDD 6.4 and tour.json rules.rivals.events.callout say the same. This file gives +6 and adds respect +3 and sp +4. Var B (no contact): the bible gives only respect +3 and sp +4. This file also adds grudge +6, fol +1000 and sets nico_war, so the 'press war' flag is set even though nobody called anyone out.
   F: Split it into two parts with one choice each, in a var group (e.g. var:"nico_t1"). First, nico_t1_hit with when:{contact:"nico"} and the A line: "Call him out", fx {grudge:{nico:10}, fol:1000, flag:"nico_war"}. Then nico_t1 as the catch-all with the B line: "See you in turn one tomorrow.", tone bold, fx {respect:{nico:3}, sp:4}. PARTWARN currently adds up every part's choices and would count 4. Ask D1 to count only one member of a part var group, or have the head writer confirm the split.

4. [should] nico.json :: nico_dawn ch[0].fx.ride.bet and ch[0].win.fx.cash
   P: The stake appears twice: ride.bet:200 (an HS.open duel key) and win.fx.cash:200. The city code this engine is lifted from settles a ride's bet in the story layer: cash += bet on a win, cash -= bet on a loss (city.js dragDone, lines 466-468). If race.js does the same, a win pays $400, and a loss takes $200, which contradicts bible 3.2 #1 / GDD 2.2: 'you owe $200 (mia_nico_owe200); he never collects'.
   F: Remove bet from ride and keep cash:200 in win.fx, with lose setting only the flag. Or keep bet only if the engine confirms it's display-only (the strip), and note that in tech 3.5.

5. [should] nico.json :: nico_dawn ch[0].win / ch[0].lose
   P: Tech 2.5 lists win/lose as choice keys that go with odds. Nothing in the spec says they resolve from a ride's report. The duel report is {win, margin, contact} (tech 3.4). If the engine rolls odds, or leaves win/lose alone when there is no odds, neither branch applies. Then mia_nico_dawn_won / mia_nico_owe200, which Nico reads all season (bible 7.2), are never set. The writer's notes raise this, but it's still open.
   F: Have K5/R2 confirm that a choice whose fx has a ride takes win/lose from that report's win, and add the sentence to tech 2.5. Until then, don't build other beats on these flags.

6. [should] nico.json :: nico_dawn at and every scene[].bg / then[].bg ("@water")
   P: In Miami three places carry the water role: dock (Cutline Rentals at Haulover), basin and marina (bible 4.2). So @water is ambiguous, and none of them is the open bay (lagoon) that the shots describe: 'glassy bay water at dawn, the city's towers pale and far behind'. The place photo the picture is built on may be a rental dock lined with rental skis.
   F: Name the place. The head writer allows a mia place for this opening beat (mia:basin, whose day photo is flat water with the skyline across the bay, comes closest), or defines which place @water resolves to in Miami.

7. [should] camille.json :: camille_pools scene[0].shot
   P: The shot puts 'Nour Wassef at the edge of the riser with a handheld mic' in the photograph. Bible 3.8 (standing part S), 5.1 and tech C6 say that in camille_pools she is a face chip only. People.json gives her one wardrobe, the sleeveless broadcast vest, but in Doha bible 3.8 dresses her in the kit's black zip jacket closed over the vest. So the picture would also break Doha's dress rule. Having her in the photo also doubles the panel's casting combinations.
   F: Cut her from the shot: 'Camille at the press rail on the quay at night, phones and microphones held out toward her.' Keep Nour only as the face chip.

8. [should] people.json :: nour.refs
   P: Two refs are listed. Bible 3.8, WRITING 4.3 and tech 2.4 all list three for Nour: face, 34 and body. (Vale is the one the bible limits to two.) The writer's note explains the omission, but the bible does call for the body render.
   F: Add "refs/nour-body.jpg", or get the head writer's written call to drop it and note it in open-calls.md.

9. [should] people.json :: nour.wear.usual, nour.look.w / look.m
   P: The wear text loses words the bible put in on purpose ('The prompts, as sent', 3.8): 'tucked into the waistband' (the bible's change from the render's cropped top), 'a stand-up collar' and 'a thin white stripe'. Neither look has 'two thin gold rings on the left index and middle fingers', a continuity mark in both castings. There is also no covered variant for Doha and Toba (the kit's black zip jacket closed over the vest) or for Győr (a rain shell). That matters because R1 is the first town to be proved.
   F: Restore the bible's wording word for word: '...with a stand-up collar, green and yellow side panels with a thin white stripe and gold piping, zipped to the collarbone and tucked into the waistband...'. Add the rings to both looks. Agree a covered-wear key with D1 (e.g. wear.cover) for R1, R7 and the rain.

10. [should] people.json :: camille.ties, nico.ties, teo.ties
   P: Every tie to a town person in the bible is missing. Camille needs andrea 1 (3.1), Nico jordan 1 (3.2), and Teo ying 2, aurelio 2, bence 2 and clive 1 (3.7). Tech 4.5 says ties are shared across packs, and an out-of-town tie counts at 0.1. Their leak and gossip weights are lost.
   F: Add "andrea":1 to Camille, "jordan":1 to Nico, and "ying":2, "aurelio":2, "bence":2, "clive":1 to Teo. Until those packs exist the checker only gives PENDING warnings.

11. [should] people.json :: camille.ski, nico.ski
   P: The ski prompts ask for readable numbers ('the number 11 in petrol on silver plates', 'the number 7 on the plates'). GDD 8.2 says 'No text, logos or insignia in any photograph', and the guard clause sent with every prompt says 'no ... readable text'. The model gets two instructions that contradict each other.
   F: "a silver hull with petrol trim and plain silver number plates" / "a crimson hull with chrome-white trim and plain number plates". The colours alone identify the skis.

#### LENS writing kept 9 nits 5
12. [must] people.json :: nico.role, nico.v, nico.mood.flat, nico.mood.down
   P: Nico has two castings, but his entry uses raw pronouns: role "Altamar Racing, his father's money", v "mano only to his mechanics", mood.flat "one eye on his phone". These fields go to the live-lines model through talkcast.json, so a woman-cast Nico is described as "his". The checker misses this because it doesn't pronoun-check people.json. The workaround the writer used elsewhere also reads badly: v "brags about the father, then about Nico" and mood.down "when the father comes up".
   F: role: "Rival #7 for Altamar Racing, bankrolled by Rafael's dealership; rules the Florida series and sneers at the tour". v: "...(coño, dale, qué pena; mano only to the Altamar mechanics, never to you)... brags about Rafael, then about Nico's own riding...". mood.flat: "Cocky on autopilot, one eye on the phone." mood.down: "Jokes that stop halfway; eyes go flat when Rafael comes up."

13. [must] camille.json :: camille_pools ch[0], ch[1] (and nico.json nico_t1 ch[0])
   P: rory_heat (R1 wd6 Afternoon, the slot just before this scrum) can set rory_doha_hosp, which forfeits moto 2. Every choice in the scrum then promises a race the player will not ride: "see you in the deep end tomorrow", "Ask me after moto 2." and Nico's "Turn one, tomorrow." The scene contradicts what just happened.
   F: Add "need":{"noflag":"rory_doha_hosp"} to ch[0] and ch[1]. Add a host choice {"t":"\"My crew chief's in hospital. Ask me in Pattaya.\"","tone":"honest","need":{"flag":"rory_doha_hosp"},"fx":{"respect":{"camille":3}}}. On scene[0] add v [{"when":{"flag":"rory_doha_hosp"},"cap":"Rory's on a drip across town. A reporter asks Camille about you."}]. Make Nico's part choice tense-neutral (see the nico_t1 ch[0] finding).

14. [must] camille.json :: camille_meet ch[0].then[0].say
   P: "First. In the sea. The sea is bigger. Bon, see you on the water." Under --complete (the merge gate) this is ERROR [LANG] for "Bon": tr has no lang.safe, and "bon" is in LANG_DENY. The tail is also the weakest part of the line. "See you on the water" is a stock sign-off and blunts the best comeback in the scene. Camille praises by silence and stops short.
   F: Say: "First. In the sea. The sea is bigger." Separately, ask the head writer to get Camille's bible words (bon, allez, c'est tout, pas mal) speaker-checked and put on a list tr reads (tour.json en, since tr has no city.json). Use "Bon." only after that.

15. [must] nico.json :: nico_dawn ch[0].win.then[0].say
   P: "Lucky water. Take it. Coño, take it before I change my mind." Under --complete this is ERROR [LANG] for "Coño" (not English, and tr has no checked list). "Dale" in scene[2] passes only by accident, because "dale" is an English word for a valley, so nobody has checked the Spanish use. Nico's Spanglish needs the bible 1.7 speaker check too.
   F: Until coño, dale, qué and pena are speaker-checked and listed for tr, say: "Lucky water. Take it. Quick, before my father hears." (52 chars). It keeps the swagger and plants Rafael, who controls everything (Nico's trust-30 reveal). Ask the head writer to add Nico's three bible words to the tr-readable list.

16. [should] nico.json :: nico_t1 scene[1].say and v
   P: Two problems. (1) The catch-all "You held your line in turn one, privateer. Annoying. Very annoying." copies Camille's "Very flat, very blue. Very nice." from two panels earlier. 'Very X' understatement is Camille's register, so the two rivals sound alike in their first shared scene. (2) The catch-all assumes a turn-one battle, but it also plays when you finished far behind Nico or when Nico DNF'd. Var A's "Turn one?" assumes contact was logged at turn one, but contact can happen at any buoy.
   F: Catch-all: "You held your line in turn one, privateer. Annoying. Don't make it a habit." A: "Contact? That's racing, privateer. Look it up." Add v entries above the catch-all: {"when":{"rdnf1":"nico"},"say":[["nico","The ski quit, privateer. Not me. Write that down."]]} and {"when":{"mbehind":"nico"},"say":[["nico","Saw you in my mirrors, privateer. For about a second."]]}.

17. [should] people.json :: camille.know[0], nico.know[0..2], rory.know[0], rory.know[2], nour.know[0], nour.know[1]
   P: To avoid gendered pronouns the writer wrote "The mother ran a cafe", "The father picks everything", "the father left a boat unguarded", "The father drove the 3 a.m. bus". That reads as translated English, and the live-lines model will copy the register ('the father'). Some of the bible's subtext was also cut. Nour's "The first TV crew put Nour on the infield for the hair" drops "that heard her" and "Her mother did that hair in the garage for every school photo", which together are the reveal's sting. know[1] drops "She knows whose."
   F: Use names in the possessive: "Camille's mother ran a café on the old port"; "Rafael picks everything..."; "At fourteen Rafael sent Nico through Haulover inlet... Nico rolled under; a stranger pulled Nico out"; "Rafael's debt to Boyd... Rafael never learns that Nico knows"; "Rory's father left a boat unguarded"; "Nour's father drove the 3 a.m. bus, and Nour rode along, which is how Nour learned to talk to anyone. The first TV crew that heard Nour call a race put Nour on the infield, for the hair. Nour's mother did that hair in the garage for every school photo." For know[1], add "Nour knows whose favour it is." and restore the contraction in "Free's the most expensive word in freight."

18. [should] people.json :: rory.know[0] vs rory.know[2]
   P: know[0] says the 1999 boat loss lost "the family farm stand with it". know[2] says Rory turned down Northwake at 25 "to keep the father's stand open". The live model is given both and will contradict itself (the contradiction is inherited from bible 3.3).
   F: know[0]: "...left a boat unguarded one night and lost it, and nearly the family farm stand with it." Tell the head writer so bible 3.3 trust 30 gets the same change.

19. [should] people.json :: camille.v, nour.v
   P: The voice briefs for the live-lines model leave out the bible's guard against caricature. Bible 3.1 says Camille's English is "never spelled as an accent", and bible 3.8 says Nour's western Sydney is "carried in rhythm rather than slang... Never spell the accent". Without those words the model is free to write zee/ze French and mate/arvo Strine.
   F: camille.v: after "Careful, correct English" add "never an accent spelled out". nour.v: change "Off air: western Sydney, flat and fast" to "Off air: western Sydney carried in rhythm, not slang (no mate, no spelled accent): flat and fast".

20. [should] people.json :: teo.v, marisa.v
   P: teo.v ends "Born in Valparaíso, Miami for twenty years." and marisa.v ends "Dutch-born; careful English." Bible 3.7 says Teo's origin is "description, never character". Putting origin in the voice brief tells the live model to perform it, which invites Chilean or Dutch caricature.
   F: Remove both sentences from v. Put the origin in role instead: teo.role "Valparaíso-born freight forwarder, Miami-based for twenty years; Boyd's man abroad...". For Marisa, add "Dutch-born" to role. Keep v to how they talk: "Warm, courteous, unhurried..." and "Clipped, exact, never unkind, never warm...".

#### LENS lines kept 5 nits 4
21. [must] camille.json :: camille_pools, scene[0] (who + shot)
   P: Nour is in the panel's `who` and named in the shot ("Nour Wassef at the edge of the riser with a handheld mic"), so she is photographed. Bible 3.8 (standing part S) and tech §7 (C6 row) say that in camille_pools she is a face chip only, not in the picture. Photographing her here causes three problems. (1) The build dresses her from people.json `wear.usual`, which is the sleeveless broadcast vest, in Doha, but bible 3.8 says that in Doha she wears the kit's black zip jacket closed over the vest. (2) The establishing shot gets two two-casting people, so it needs 4 casting chains instead of 2. (3) The shot is 27 words, over WRITING §3's "about 25 words" guide, and "phones and microphones held out" does not say who holds them, so hands could come in from where the camera stands.
   F: Take ["nour","flat"] out of scene[0].who. Rewrite the shot as: "Camille at the press rail on the quay at night under canopy work lights, reporters beside the rail holding phones and microphones toward Camille." Ask the head writer or the engine how to mark a face-chip-only presence. If `who` feeds the picture refs, Nour cannot be listed there.

22. [must] people.json :: nour.wear
   P: `wear` has only `usual` (the sleeveless vest) and `off`. Bible 3.8 requires the kit's black zip jacket closed over the vest in Doha and at Toba, and a black rain shell in Győr. Bible 3.8 'Kits' lists a Nour `@pits` day kit at every venue, Doha and Toba included. A kit prompt is dressed only from `wear` (tech 5.4) and has no shot, so the Doha and Toba kits will be made in the sleeveless vest, against the bible's rule for those two restraint towns. No line in a lines file can correct a kit.
   F: Add a covered wardrobe, e.g. "cover": "the broadcast kit with its black zip jacket closed to the collar over the vest, high-waisted black tailored trousers with green-and-yellow side stripes, white trainers, a clear earpiece wire, a belt pack with a small red light, a handheld microphone with a blank flag", plus "rain": "a black rain shell over the broadcast kit". Raise it with the head writer and the engine so that R1 and R7 kits and panels use `cover` and R6 uses `rain`. Until that works, every Doha or Toba shot with Nour in it names the closed jacket.

23. [should] people.json :: nour.wear.usual and nour.look.w / look.m
   P: The vest text leaves out "tucked into the waistband", "a stand-up collar" and "a thin white stripe", which are in bible 3.8's "prompts, as sent". The waistband clause is one of the two cover changes the bible made on purpose, because the source render is a cropped top. Without it a "fitted sleeveless vest" can come out cropped. Both looks also leave out "two thin gold rings on the left index and middle fingers", which the bible's prompt includes to keep her consistent from picture to picture.
   F: Use bible 3.8's wording: "a fitted black sleeveless zip-front broadcast vest with a stand-up collar, green and yellow side panels with a thin white stripe and gold piping, zipped to the collarbone and tucked into the waistband, ...". Add "two thin gold rings on the left index and middle fingers" to look.w and look.m. Make this change before the anchors are made, because changing `wear` changes the tag.

24. [should] camille.json :: camille_pools, scene[0], scene[1], scene[2] (shot vs light); also nico.json nico_t1 scene[0], scene[1]
   P: All five scrum shots say "at dusk", but the panels carry `light: "night"` and sit in the Evening slot (18:00) on Sat 28 Nov in Doha, where the sun sets at about 16:45. By 18:00 it is full dark, and the Doha `quay` night picture is "work lights on the canopies, the basin black". The model is sent both "dusk" and night light, which contradict each other.
   F: In all five shots, replace "at dusk" with "at night under the canopy work lights", e.g. "Nico Altamar leans on the quay press rail at night under the canopy work lights and grins straight at the camera, a gold chain catching the lights."

25. [should] nico.json :: nico_dawn, `at` and every panel's `bg` (scene[0]-[3], win.then[0], lose.then[0])
   P: The beat is set at `@water` on a Miami leg. In bible 4.2, Miami's `water` role belongs to three places: `dock` (Haulover rental dock, with the inlet's standing waves and condo towers close behind), `basin` and `marina`. Each panel is made from the place's photograph, so `@water` could resolve to Haulover, which contradicts the shot ("glassy bay water ... the city's towers pale and far behind") and the caption ("flat as a plate"). The bible names `lagoon` here, but that is a course id, not a place.
   F: Replace `@water` with an explicit Miami place whose picture matches the shot, for example `mia:basin` (bible 4.2: flat green water, the downtown skyline across the bay). Have the head writer confirm which place stands for the `lagoon` course.

