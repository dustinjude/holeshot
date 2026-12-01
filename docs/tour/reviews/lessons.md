# Lessons from the first reviews (head writer, 1 Dec 2026)

Every writer: check your files against this list before you hand in. Each item was a real finding in a reviewed pack.

## Canon
1. **The player has no mother or father in their life.** Chela, their grandmother, raised them from age twelve (bible 4.4). Nobody asks after the player's mother. People who ask after family ask after the grandmother.
2. **A person's look in a `shot` must match their look in the bible and people.json.** Teo is a pale-blue guayabera with a leather folder, never a linen suit. Faisal wears a thobe, so his shot never says "shirt". The picture is made from the shot, and a wrong outfit makes a different person.
3. **A signature beat must not be spoiled earlier.** If a scene's payoff is "X laughs for the first time", nothing before it has X laugh: make the earlier ones smiles.
4. **A voice rule in the bible is binding.** If it says "never talks about Teo directly", he deflects every time.
5. **Real-world detail must be right.** Gulf dhows took dates out and brought timber home. An older captain says Bombay. If you are not sure of a local fact, leave it out.

## Mechanics
6. **Every effect has a cost.** Check what an fx key does in tech.md before using it. `rental:true` is a turning −0.01 for the whole leg, not a borrowed ski for one ride.
7. **A gate at or below the starting value does nothing.** Town people start at trust 50, and one week can't reach 70. In a town week, read the bible's trust-70 tier as 60.
8. **"X will remember that" is a promise.** Some line or variant must read the flag the choice sets. Otherwise, don't set `remember`.
9. **The same gate means the same condition in every file.** If the text checks `noflag: doh_card_anil`, the beat's choice must check it too.
10. **One card per town.** If two are earned, the player chooses between them once, in one place.
11. **Never name a day in a greeting** ("Saturday", "Friday"). Greetings play on any day, so it will be wrong on some of them.
12. **Don't offer a choice the scene never set up.** If a choice accepts an offer, a panel must make that offer under the choice's own condition.
13. **A result line must fit every result.** If a line assumes you lost the drag, gate it, or vary it for the win.
14. **Ties are leak weights from 1 to 3, as the bible gives them.** Never negative.

## Pictures and panels
15. **Variants (`v`) must fit the same picture.** A caption or line may not put someone in frame who isn't in the shot and `who`.
16. **No screen faces the camera.** A phone or monitor shown to the lens invites text and might show the player. Show the glow on a face instead.
17. **Inserts and cards must fit the person and their faith.** Don't use the Catholic prayer card insert for a Muslim family's ending.

## Voice
18. **Two people never share a line.** Near-twins ("Not today." / "Not today, please.") count. Give each their own words.
19. **Don't repeat a signature line within the same hour of play** (the race reaction, then the evening scene).
20. **Captions are prose, not stage directions.** Write "Nobody makes a speech. Faisal pats the empty cushion and pours.", not "Quiet respect. Tea."
21. **Menace must fit the character.** A formal, courteous man doesn't say "I know where to find you."

## Added after the second round of reviews (Doha's other half and Miami)

### The camera is the player's eyes
22. **No hand of the player's in frame.** Nothing is handed to the player or taken by them. "Hands a glass across the counter" or "a cup held out" invites the player's hand. Instead, the person "holds out toward the camera" or "raises the pot to pour again".
23. **Nobody sits where the camera is.** At a table, no "plate between them" and no second place setting. The person sits across with their own plate.
24. **The player's own ski is never the subject of a shot.** Its livery is the player's choice, so a generated ski would be wrong. It appears only as bare handlebars in a POV panel. Inspect a "ski on a trailer" by showing the inspector, the clipboard and the canopy.
25. **Paper is never readable.** Setup sheets, forms and menus become "a sheet of blurred figures". Bottles, cups and caps are "plain" or "unlabelled".
26. **Use "camera" only for the viewpoint.** Name a person's camera by what it is ("the shoulder rig", "a phone").

### The picture must match its place and time
27. **A panel's `bg` must be where the shot is.** If the place's photo is a lobby interior, a shot "outside the entrance" contradicts it. Change the bg (or use a travel set such as `truckcab` for the road), or move the moment inside.
28. **`light` and the shot's time words agree.** Don't pair "light: night" with "at dusk". The slot sets the light: Evening is after dark in winter.
29. **A street encounter with a place in its picture needs `at`.** Otherwise it fires anywhere.
30. **A shot is one photographable moment.** Nobody "holds out a bottle, arms folded".

### Lines must fit every time they can play
31. **A greeting fits every hour of that person's schedule.** No "Good evening" from someone on shift from 07:00, and no "tonight" at a 07:00–19:00 place. Gate time-bound lines with `slot`.
32. **Lines meant only for hotel guests are gated on `lodge`.** Key handovers and pillow notes only make sense if the player sleeps there.
33. **A catchphrase belongs to one person.** Don't let a second character say it (Anil's "Which part?"). Across a pack, vary how greetings open: no six "There you are"s.
34. **A choice menu never gives away a reveal.** "Ask what guests ask her to forget" spoils the trust-70 secret.
35. **A line can't answer a choice the player hasn't made yet.**
36. **Satire aims up** (GDD 1.3). No joke at the host region's expense.
37. **Write trade detail a professional would accept.** A wooden one-masted boat has no sponsons. Hotel staffing, freight terms and race procedure should be plausible.

### Romance mechanics (romance brief 4.2)
38. **Endings carry their full payload.** Heartbreak sets state 4 with a `scar`. A con sets state 4, a scar and a crime flag. A clean fling sets state 0 with a `keep` (keepsake) and a `<k>_memory` flag.
39. **A con follows from the ignored clue, not from attending a scene.** Set its flag at the choice where the player ignores the clue.
40. **Every path a bible ending needs must be reachable** without an optional date the player may skip.
41. **Postcards and later-leg texts from a town person** are written as ordinary texts in that person's own lines file, with a later `leg` (e.g. `"leg":"R5"`) and a `when` that reads **flags only**, never that person's live meters. The engine carries them past the town (a `later` table in epi.json), and pack-check enforces the flags-only `when`.
42. **An epilogue or dock panel must not assume an optional scene happened.** Its props must exist on every route that reaches it.

## Process
43. **Keepsake inserts** (a fling's keepsake, an epi card's picture) live in tr/inserts.json, a shared file the engine owns. Don't edit it. Message the engine session (session_014XCMHYqv4Cbf8VaJT6Fhtx) with the insert id and a one-sentence picture: an object, no people, no readable text. It adds the insert the same day, and you use `"pic":"<id>"` meanwhile.
44. **A fixed beat on an engine seam plays first, and then the seam runs** (the engine's rule since 1 Dec). Only `hosp` and `press` are replaced by a pack beat. So a scene meant to come *after* moto 1 must be `ev:"between"` with leg, wd and slot, and not fixed. A fixed one would play before the race it describes.
45. **Texts whose `when` names a slot arrive at the start of that slot**, every one whose condition holds (the engine's fix since 1 Dec). Sunday-night texts ({wd:7, slot:"n"}) work as written.
46. **Count the reachable bond before you gate on it.** Town people start at bond 5, and in one week the free slots and chats reach about 30–35. A bible bond tier of 40 or 50 in a town week usually needs reading down, as trust 70 reads as 60.
47. **A ♥ choice is hidden unless its love gate holds.** A choice whose `then` has a night panel (night:true) needs state 2+ (Seeing or more), spark 55 and trust 40. A kiss needs state 1+ and spark 45. Check that the romance can actually reach that state before the scene. If nothing moves the person to Seeing, make it a kiss (and set `rom:1` earlier if the romance opens there), and put the night in a later beat.
