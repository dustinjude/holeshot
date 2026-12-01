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
