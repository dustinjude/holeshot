# C3 and C4 notes: Miami places, family and hearts (`mia`)

Writer session on branch `plate-one-mia`. Files: `mia/city.json`, `mia/people.json`, `mia/street.json`,
`mia/lines/{chela,yanet,hap,ronny,nadege,ari,marlo,yoyi,reese,vale}.json`.

## Slice 1: city, people, street

### Calls made (and why)

- **The club's name.** GDD 5.6, 7.2 and §12 say "the Lowlight"; bible C26 says "Floodgate"; tech 8.1 asked for one
  name before this file. GDD outranks the bible and §12 settles it, so the place is **named "the Lowlight"**. Its **id
  stays `floodgate`**, because C2's Lux rows (`mia:floodgate`) and Yoyi's row already use it, and ids are never shown.
  The photo text is the bible's (a brick pumping station on the river), which fits "a warehouse club on the Miami River".
- **Trip sets** (`stilts`, `rockpit`, `fireboat`) and the R8 fallback venue (`stpier`) are places in `city.json` with
  `kind:"trip"`. Only the Basin is `venue:true` (the checker allows one). `stpier` has no roles; the engine moves R8's
  pits there when `mia_vote_fail` holds.
- **Drink places:** `tower` (The Thirty-Ninth), `floodgate`, `marina` (the yacht party, the launch is at the tower), and
  `riveryard` (the fish house). Chela's table is not a drink place.
- **Washes** (Bay 7 invoices, Yoyi's royalties, Vos's fund) are not acts: tech §1 gives washing to `money.js`, and the
  effect vocabulary has no wash. The respray and the river-yard parts are acts with `dirty` costs.
- **`lang.safe`** holds the Spanish and French words the bible itself writes for Miami (corazón, cariño, mi vida, mi
  cielo, colada, cafecito, cortadito, pastelito, croqueta, abuela, dale, pana, Noche Buena, mon cœur, Pez, bodega,
  guayabera, mojo, lechón, flan, tostada). **Head writer: these still need the speaker's check the rule asks for.** No
  Kreyòl word yet (Ronny's and Nadège's wait for a speaker).
- **Vale's look** is bible 4.16's portrait prompts word for word (both castings), and her `wear` has the six kits it
  lists. "Swimwear" and the brand name are kept out of every prompt field; `role` says "the eyewear brand's campaign
  face". `refs` lists only `vale-face.jpg` and `vale-34.jpg`.
- **Starting meters** have no `people.json` key: Marlo starts as your ex (state 4, bond 30, trust 25), Yoyi at bond 55,
  trust 50, Ari at bond 5, trust 30, Vale at bond 0, trust 25. `sp0` is set; **the rest is for the engine (K3) or the
  opening (C14)**. Vale's `hid:1` from the start has no key either.
- **Invented street encounters** beyond bible 4.19: `mia_st_hellob` (Boyd's hello at 2+ bars, the bible's "or" split in
  two), `mia_st_bridge` (the river drawbridge and a freighter for Port-au-Prince: background and dignity, per the care
  notes), `mia_st_kingtide` (R8), `mia_st_coladas` (Chela sends you for twelve).
- `mia_st_fan` waits for 5,000 followers so a fan is plausible.
- `mia_a_coach` (coaching at the rock pit) opens from round 3 (L4), as the bible says "from L4".

### Checker after slice 1

`node tools/pack-check.mjs src/tour/packs`: 25 errors, none in these three files:
- 17 `[MIN] mia/people.json <id>: no lines file`: the ten lines files still to write here, and C5's seven
  (vos, boyd, brito, lourdes, rafael, lionel, kerr; `mallory` is a cameo).
- 8 `[SEAM]` for R8's home-round seams (`!arrive`, `!vote`, `!shutters`, `!storm`, `!feast`, `!summons`, `!resolve`,
  `!depart`): C5's R8 beats (and the arrival).
