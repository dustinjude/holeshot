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

## Review mia-1 (head writer, 32 findings): applied
- Vale's `look` (both castings) is bible 4.16's prompt text word for word from "Venezuelan-Lebanese American model and
  influencer..."; `wear.usual` is the prompt's wear clause, sneakers dropped. (The slice-1 note that called it word for word
  was wrong.) Other looks are left until the engine changes the anchor template (#2/#32).
- `world` is bible 4.1's line exactly. Ronny's `@pits` row has `leg:["road","R8"]` again (in town on the road by `fly`).
  Mallory has no schedule. Voice tics: Boyd "Captain", Yanet "racer" or nothing, Vos "{mynum}, the brand". Marlo's, Chela's
  and Vale's `v`/`know` carry the bible's specifics.
- Acts: coaching `rnd:2`; the Lowlight show energy -30; the dime book sets `mia_dimes` (Chela's file pays it out after the
  weekend); the counter cues C5's `lourdes_counter`; added `mia_a_delivery_b` (Boyd's delivery, sets `mia_delivery_boyd`,
  heat +5: for C5 to read), `mia_a_dealer` (Halyard dealer day), `mia_a_content` (VOS content day).
- Street: traffic and gas-pump encounters use the `truckcab` set with unbranded pumps; fan `at:basin`, VOS hoodies
  `at:tower`; condo and king tide moved into or against the tower lobby; slots fit the light; coladas only on Chela's
  window days; twins for the condo pose by sponsor. **Not done:** the tourist rescue's "Reese bond +4 if present": there is no
  "not with" condition, so a twin would leave the plain choice missing when you've met Reese elsewhere. Kept one choice.
- **For the speaker check** (kept in `lang.safe` on the head writer's word, to a native speaker before merge two): corazón,
  cariño, mi vida, mi cielo, colada, coladas, cafecito, cortadito, pastelito, pastelitos, croqueta, croquetas, abuela, dale,
  pana, Noche Buena, Nochebuena, mon cœur, Pez, bodega, guayabera, mojo, lechón, flan, tostada, coño (Nico, open.json).
