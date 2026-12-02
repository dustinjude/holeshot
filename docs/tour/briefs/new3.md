## Your package: three new Miami people from Dustin's models. Branch `plate-one-new3`.

Dustin made three more 3D models on 2 Dec 2026 and asked for "new story lines" for them. The season is already written and merged, so these are **additions**: nothing already written may change meaning. One writer (you) writes all three, one after another.

**The three** (ids are fixed; the names are my defaults, change one only if it collides with a name anywhere in the packs):

| id | Who | Age | From the model (their face references are `src/tour/refs/<id>-face.jpg` and `<id>-34.jpg`; look at them) | The story line |
|---|---|---|---|---|
| `sunny` | **Sunny Vandeleur**, VIP host: she runs the rope and the table list at a South Beach club | 28 | Voluminous blonde waves, dramatic winged eye make-up, strong brows, pink hoops, pink lips | **The List.** She sells access and she is very good at it. She wants your rising name for her night; what she wants for herself is out of the owner's contract and a room of her own. The joke is on the people who buy the tables, never on her. Runs on fame and on what you will and won't be seen doing. Romance: for the cameras first, then real, and she is the one who notices when it stops being an act. |
| `jali` | **Jali Ramdeen**, a DJ with a pool-party residency (Miami Gardens, a Trinidadian family; no written dialect) | 27 | Long glossy black hair with a clip at one temple, warm light-brown skin, red lips, big headphones round the neck, an iridescent jacket | **The Drop.** She records the paddock and builds a track out of your ski. Someone with money wants to buy it outright and take her name off it. Runs on money now against rights later, and on whether you back her when it costs you. Romance: a night owl's, slow; dates at the wrong hours, breakfast at dawn. |
| `dalia` | **Dalia Serrano**, sports physiotherapist who runs the recovery room at a beach resort | 33 | Long dark-brown hair in a side part, warm tan skin, a wide easy smile, long gold leaf earrings | **The Table.** She puts racers back together and tells them the truth about their bodies. She left a pro cycling team rather than look away from what its doctor was doing (keep it vague and non-technical; no substances named, no methods). Now a big team wants her on the road, away from Miami. Runs on your energy and injuries, on rest against one more session, and on whether you ask her to stay. Romance: grounded, adult, slow to start and steady. |

All three are romanceable (♥), 25 or older, written for both castings like every love interest (`cast: {"design":"w","both":true}`, a `look.m` for the other casting, `{he:id}` tokens). Use `mia/lines/vale.json` and Vale's entry in `mia/people.json` as your model for shape, and bible 4.16 as the model for the write-up.

**Size. This is a budget, not a target to exceed.** Per person:
- at most **45 `shot`s** in all (every shot is a paid picture), at most 12 beats, 4 or 5 chats, a first date and two more, the greetings the checker needs, `react`/`race` lines, 3 to 5 texts, `dock` and `epi` (so the endings can choose them: read `tr/endings.json` and how Vale's `dock` and `epi` are written);
- about 40 KB of JSON. Vale's file is 115 KB with 114 shots: yours are a third of that, and should feel complete at that size. A compact arc: meet, two turns, a choice that costs something, an ending each way.

**Additive rules (the checker will not catch all of these; you must):**
- New files only: `src/tour/packs/mia/lines/sunny.json`, `jali.json`, `dalia.json`. In `mia/people.json` **add** three entries and touch nothing else. No edits to any other pack file, to `tr/inserts.json` (use no new inserts) or to engine code.
- **No new places and no new sets.** Read `mia/city.json` and use the places and travel sets that exist; a club, a pool deck or a recovery room that is not a place yet is shown through an existing place or set that fits, or is talked about, not visited.
- Only the conditions and effects in `docs/tour/tech.md` and `docs/tour/WRITING.md`. No new vocabulary; if you need the engine to do something new, don't: write around it.
- New flags are yours alone and start `mia_sunny_`, `mia_jali_`, `mia_dalia_`. You may **read** existing flags (the vote, the roof, sides, fame, `lastdnf`, the hospital seam's results) and you must not set or clear any existing flag.
- No fixed beat on an engine seam, and nothing on a leg, day and slot where a fixed beat already plays (lessons 44, 45). Prefer beats that wait at a place and hour, and `ev` beats. Spread the three across the Miami legs (L0, L2, L4, L7 and the home round R8) so they don't all land in one week, and so a player can meet each without a guide.
- Love gates (lesson 47) and reachable bond (lesson 46): count what a player can actually reach before you gate on it.
- They are not in anyone else's scenes, and nobody already written mentions them. Don't write lines for existing people.

**Git.**
- `git fetch origin plate-one-engine city-v3-a99k5y && git checkout -b plate-one-new3 origin/plate-one-engine && git checkout origin/city-v3-a99k5y -- src/tour/refs/sunny-face.jpg src/tour/refs/sunny-34.jpg src/tour/refs/jali-face.jpg src/tour/refs/jali-34.jpg src/tour/refs/dalia-face.jpg src/tour/refs/dalia-34.jpg`
- Read `git show origin/city-v3-a99k5y:docs/tour/reviews/lessons.md` (47 mistake classes), `docs/tour/WRITING.md` whole, and the sections of `tech.md` and `bible.md` you need (bible 1, 2, 4.16, 6, 7.2). Don't read the whole bible.
- Commit **only**: the three lines files, `mia/people.json`, the six reference pictures, and `docs/tour/notes/new3.md` (your notes: a bible-style entry for each of the three in the format of 4.16, their flags, and open points). Never commit `dist/` or `netlify/lib/`. Push only to `plate-one-new3`, retried up to 4 times with backoff. No PRs, no other branches, no force pushes. No model names in commits.

**Working cheaply (Dustin is paying for usage by the token this week).**
- Write the three yourself, in order. At most one helper agent at a time, and only for one review pass: when all three are written, have ONE other agent read them against lessons.md, the additive rules and the hard lines, then fix what it finds. No workflows.
- Run `node tools/pack-check.mjs src/tour/packs` and `node tools/pack-check.mjs src/tour/packs --complete`: 0 errors that are yours. Run them when a file is done, not after every edit.
- Don't message other sessions except me, and only for the hand-in or a real blocker. I am the orchestrator and head writer: session `session_014XCMHWgLnT2oNeb9kGR3MV` (claude-code-remote `send_message`).

**Hard lines (no exceptions):**
- Romance and heat as high as the season's, but **no explicit sexual content**. Nights cut to black.
- Photographs (`shot`) are glamorous, never sexualised, never nude or partly dressed, never in bed, never swimwear as the subject: at a pool or a club they are dressed for work or for the evening. The clothes in a shot follow your `wear` text, not the models' outfits.
- No text or logos in pictures, and never "wet". No screen facing the camera. Paper is never readable.
- The player is never in shot: no hand of the player's, no second diner, never the player's own ski.
- No real people, clubs, labels, teams, brands or songs. The nine real racers appear only in results. Nothing from GTA or any other game. Never "jet ski".
- The player has no mother or father in their life; their grandmother Chela raised them.
- A scene shows at most 3 choices. Satire aims up.

**Hand-in: one message to me, at the end.** The hash; for each of the three, the beat list in one line each (id, leg, where, what happens) and one scene pasted in full that you think is their best; the picture count per person; pack-check's last lines; and open points. I show it to Dustin.
