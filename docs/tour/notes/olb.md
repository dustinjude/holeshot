# Olbia (`olb`), R5 "Maestrale": writer's notes (C10)

Leg R5, Mon 14 – Sun 20 Jun 2027. Week template `std` (tour.json). Pack `crime: true`, `limit: normal`.
Places: `quay` (pits, venue), `piers` (work, water), `corso` (eat, bar; evening only), `tender` (Venturi's launch),
`lantern` (party), `cove` (beach, water), `hotel` (stay, teamhotel; added: the bible has no place to sleep).
Drinks are served at `corso`, `lantern`, `tender`. Date plans: `olb_freedive` (cove, m, $50, en -20) and
`olb_aperitivo` (corso, e, $30, en -5).

## The week: who owns which slot

| Slot | Item | File | Notes |
|---|---|---|---|
| wd1 m (fixed, `!arrive`) | `olb_wind` | bastianu | Nico towed in by the harbour patrol. Choices: laugh (grudge nico +3) · help (respect nico +3) · ask Bastianu (b +4) |
| wd1 a | `ride` seam | (engine) | Bastianu said two o'clock; it drops |
| wd1 e (fixed, corso) | `olb_corso`, host | andrea | Camille's `camille_home` is its part (1 choice). Host keeps 2 choices: Join them (`meet:andrea`, Camille bk +4) · Leave them to it |
| wd2 m (`dawn` seam) | — | (engine) | |
| wd2 a (offered, piers) | `efisio_lines` | efisio | haul lines, bond +6 |
| wd2 e (offered, corso) | `olb_marta` | marta | trial (`olb_marta_trial`, edge launch +0.01 until R5) · "Next season." (b +2) |
| wd2 e (offered, piers at dusk) | `bastianu_tavolara` | bastianu | the pilot boat to see Tavolara; b +6 |
| wd3 m (text, no slot) | `efisio_t_help` | efisio | Efisio asks for hands before the wind at 13:00. Yes sets `olb_efisio_help` |
| wd3 a (fixed, `!turn`) | `olb_tender` var group | aurelio | `olb_tender_lines` (when `olb_efisio_help`): on the piers with Efisio, Efisio bk +10, the tender passes. Catch-all `olb_tender`: lunch on the tender, the offer, 3 choices: Take (`tr_throw_r5`, `band:{vs:"camille",moto:2,fee:40000}`) · Take and double-cross (`tr_throw_r5_dx`, same band) · Refuse (`olb_refused`) |
| wd3 n (text) | `aurelio_t_offer` | aurelio | when `olb_efisio_help`: the colder offer by text, same three answers plus leave on read |
| wd4 a (fixed, `!duel`) | `olb_efisio` | efisio | match race round the mussel floats; win: b +4 (`olb_duel_won`); lose: b +8 and you haul at dawn |
| wd4 e | **left free** | — | Vale's `vale_render` at the cove (Miami writer) |
| wd4 n (fixed, `!twist`) | `olb_oneam` | marta | watch (`olb_watched`, t +6) · tell Quinn (`olb_quinn_clip`) · leave it |
| wd5 e (fixed hub, slots ["e"], max 1) | `olb_party` hub opening | bastianu | one conversation: Lux `lux_olbia`, Nour `nour_buyers`, Camille `camille_teamorders` (tr), Venturi `aurelio_stern` (aurelio, only if no answer given), the chef `margaux_galley` (bastianu file, k margaux) |
| wd5 n (fixed, `!set`) | `olb_show` | bastianu | the show, fx `show:"olb_lantern_set"` (defined in city.json `shows`), `cue:"marlo_log"`: Marlo's bridge scene (Miami writer, same slot, not fixed) always follows. Engine's ruling, 1 Dec |
| wd5 n (text) | `aurelio_t_midnight` | aurelio | if still no answer after the party |
| wd6 e | **left free** | — | Nour's `nour_riser` (press seam) |
| wd6 n (offered, cove at dusk) | `andrea_big` | andrea | kiss at the cove; overnight at spark 55+ |
| wd6 n | Camille's `camille_412` (hallway) also possible | tr | |
| wd7 e (fixed, `!resolve`) | `olb_res` var group | bastianu | five bands × Camille ahead/behind; Efisio, Andrea, Marta a line each |
| wd7 n (offered) | `andrea_last`, `marta_join` | andrea, marta | `marta_join` gives `olb_card_marta` (trial + bond 40) |
| wd7 n (`ev:"travel"`) | `olb_fine` | bastianu | when `olb_shells`: the airport fine, before Nour's `nour_gate` |

## Flags (set → read)

| Flag | Set by | Read by |
|---|---|---|
| `olb_shells` | street `olb_st_shells` | `olb_fine`, Bastianu's greeting, resolution variant |
| `olb_shells_left` | street `olb_st_shells` (leave them) | Bastianu greeting: "Good." |
| `olb_marta_trial` | `olb_marta` | Marta's schedule, `marta_join`, resolution |
| `olb_efisio_help` | `efisio_t_help` | `olb_tender` var, `aurelio_t_offer` |
| `tr_throw_r5`, `tr_throw_r5_dx` | `olb_tender`, `aurelio_t_offer`, `aurelio_stern`, `aurelio_t_midnight` | resolution, other packs (bible 7.2) |
| `olb_refused` | the same | resolution, Venturi's greeting |
| `olb_duel_won` / `olb_duel_lost` | `olb_efisio` | Efisio's greeting, resolution |
| `olb_watched`, `olb_quinn_clip` | `olb_oneam` | resolution podium (Camille finds out) |
| `olb_andrea_con` | `andrea_ask` (the ignored clue: answering without asking who wants to know) | Andrea's con ending, Venturi's lines |
| `olb_andrea_asked` | `andrea_ask` ("Who's asking?") | closes the con |
| `olb_andrea_memory` | Andrea's clean-fling ending | epi |
| `olb_andrea_sea` | `andrea_last_sea` (spark 24 or less: Andrea chose the sea, no lie) | epi |
| `olb_andrea_broke`, `olb_andrea_lie`, `olb_andrea_follow` | Andrea's endings | epi, texts |
| `olb_card_marta` (card) | `marta_join` | Havasu |

## Open points (for the head writer)

1. **One card per town (lesson 10).** Marlo's `marlo_log` gives `olb_card_log` on wd5 Night; `marta_join` (wd7 Night)
   gives `olb_card_marta`. With the log card already held, `marta_join` offers no card: hire Marta as holder
   (`holder:"marta"`) without the card, or a reference. Is there an effect to swap a card?
2. **Throw flags.** Bible 7.2 names them `tr_throw_r5` and `tr_throw_r5_dx` (Olbia is crime:true and the offer is Venturi's,
   not Teo's town beat). Kept as the bible names them.
3. **Four choices at the tender** (bible 5.5: take, refuse, double-cross, help Efisio). Split: Efisio's call for help is a
   morning text; helping him plays the tender slot on the piers and the offer comes by text.
4. **Words.** `Maestrale` and `maestrale` are in `allow` (the wind's and the trophy's name). "Aperitivo" is not checked,
   so lines say aperitif or spritz.
5. **Invented:** the harbour hotel (`hotel`, teamhotel); Efisio's duel ski (#33, yellow and navy); the Tuesday text from Efisio.

## Head writer's answers (1 Dec)

1. Holding the log: Marta joins as holder with no card. No swap.
2. Throw flags stay `tr_throw_r5` / `tr_throw_r5_dx`.
3. Efisio's wd3 morning text and Venturi's offer by text: approved.
4. Use "aperitivo" (on `lang.safe`, speaker-check list).
5. `marlo_log` is R5 wd5 n, not fixed, cued by `olb_show`.
6. Andrea: "chose the sea" is its own heartbreak route (`andrea_last_sea`); the con adds a crime secret.
7. Budget +20 approved (asked of the engine).

## Hand-in (1 Dec)

All six files written, each drafted by one agent and reviewed and fixed by another: andrea, bastianu, efisio, aurelio,
marta (Margaux's one panel is `olb_galley` in bastianu.json), plus city, people and street.
- `pack-check src/tour/packs`: 0 errors; no warnings in olb files (the rest are PENDING waivers for other packs).
- `--complete` over this branch plus `plate-one-tr` and `plate-one-mia`: 0 errors in olb files (244 elsewhere).
- Pictures: 184 of 230.

Flags added beyond the table above: `olb_dawn_haul` (Efisio's dawn text, read by the resolution), `olb_wind_called`,
`olb_bastianu_brother`, `olb_marta_crew`, `olb_marta_ref`. Band: `{moto:2, behind:"camille", fee:40000}` (engine, 1 Dec).
Ids beyond the bible: `olb_res_andrea` (Andrea's text in the resolution, a part, only if met), `andrea_last_sea`,
`olb_tender_lines`, `aurelio_stern`, `aurelio_t_offer`, `aurelio_t_midnight`, `efisio_t_help`, `marta_join_log`, `marta_join_bye`.

Still open:
1. Venturi needs a real sensitivity read (bible 7.3); the review did a first pass (no mafia, honour or food-pushing shorthand).
2. Efisio's duel offers "Not today" (bond -3, no flag); the bible has only win or lose. Head writer's call.
3. Lesson 22 and result text: two choice results ("his hand is warm and dry", "pours you more wine") put something
   in the player's hand in words only, not in a picture. Left as they are.
4. Bastianu stands on the quay by his pilot boat in the party's opening shot, refusing to board.

Head writer's answers to the hand-in (1 Dec): Venturi's sensitivity and name read goes on the gate list (bible 7.3);
Efisio's "Not today" stays; lesson 22 covers pictures only, so result text may mention a hand; Bastianu on the quay stays.
