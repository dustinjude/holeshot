# C5 and C14 notes: Miami money, law, the home round, and the opening (`mia`)

Writer session on branch `plate-one-mia`. Files: `mia/lines/{open,vos,boyd,brito,lourdes,rafael,lionel,kerr,mallory}.json`,
`mia/runs.json`.

## The opening (`open.json`)

- **Owns all of L0 day 1** (head writer's call, 1 Dec): the flash-forward, the freeze card, "Last October", the dawn race
  (`nico_dawn`'s lines on the "Line up." branch are the tr writer's, as shown to Dustin), Bay 7 (`rory_sheet`,
  `yanet_clause`), the three offers (Vos, Lourdes, `boyd_offer`), Sunday at Chela's with Marlo's call, and the hook
  (`yanet_hook`, Boyd's text). Their owners drop their own versions and read these flags: `mia_nico_dawn_won`,
  `mia_nico_owe200`, `mia_vos_signed`, `mia_halyard_signed`, `mia_boyd_freight`, `rory_knows_boyd`, `mia_marlo_sunday`,
  and new **`mia_marlo_buzzed`** ("Let it buzz": Marlo's `marlo_coward` text should read it).
- Dustin approved it ("good") on 1 Dec.
- `open_chela` sets Marlo to ex (`romk marlo 4`). Starting meters (Marlo bond 30 / trust 25, Yoyi 55/50, Ari 5/30,
  Vale 0/25) are left to the engine: an fx can only add, and the default starting value is the engine's.
- The dawn duel: `ride:{mode:"duel", rival:"nico", site:"lagoon", laps:1}`, `cost` 200; win pays 400 (stake back plus
  his); lose refunds 200 because Nico waves it off, so you owe him (`mia_nico_owe200`), which is what the bible says.
- "Coño" (Nico, the tr writer's line) is not on `mia` `lang.safe`. The checker waives it today as a pending capitalised
  word; `--complete` will refuse it. **Head writer:** add it to `lang.safe` after a speaker's check, or change the line.
- Invented: the flash-forward's four panels (Rory teaching the shake), Marisa's "Call me in May" on the bold choice,
  Boyd's "A friend of Hap's, from before you were born" on the hook's third choice.

## Runs (`runs.json`)

- `mia_r_flash` (L0 wd5 Night, fixed): one row for both versions of the flash-forward's payoff, Boyd's run
  (`boyd_l0run`) and Ronny's case (`ronny_case`, the `mia_flash` group's catch-all). Pay $2,000 dirty; Ronny's version
  should pay nothing (the engine or the beat should waive it: open point).
- `mia_r_inlet` (L4 wd4 Night, fixed, `when debt`): $3,000–12,000.
- Repeatable (no `fixed`): `mia_r_crew` (if you took Boyd's freight) and `mia_r_crewdebt` (if you owe him but didn't),
  the river mouth to the lee of Virginia Key on `river`, $1,500–3,000; `mia_r_pickup` (a pickup past Stiltsville on
  `lagoon` reversed, $3,000–6,000, until R8); `mia_r_hot` (a decoy chase, nothing aboard, from round 4). The bible's
  "+$500 per run done" and "refused three times, the crew stops asking" are engine rules (`law.js`), not data.

## Mallory

- Cameo, no greetings: `mallory_yacht` (a conversation in `vos_party`, followers +5,000, sets `mia_mallory_lesson`) and
  `mallory_lesson` (L4 wd4 Afternoon at the rock pit: followers +10,000, sponsor mood +3; the second choice keeps his
  secret for less).
