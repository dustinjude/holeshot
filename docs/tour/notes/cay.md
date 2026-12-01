# C8 Grand Cayman (`cay`): writer's notes

Branch `plate-one-cay`. Bible 5.3. Files: `src/tour/packs/cay/{city,people,street}.json`, `lines/{verna,deroy,jody,clive,marlon}.json`.

## The week as built

| wd | Morning | Afternoon | Evening | Night |
|---|---|---|---|---|
| 1 Tue | **`cay_camp1`** (Verna, fixed, camp) | ride (engine) | `jody_meet` (eastend) · `cay_clive` (gtbar, wd1–2) | free |
| 2 Wed | dawn (engine) | `marlon_ride` (sevenmile) | `cay_clive` · a date | free |
| 3 Thu | `cay_fuel` (sevenmile, wd3–4) | **`cay_reef`** (Deroy, fixed, sound) → cues `cay_scout` (Deroy) or `cay_meeting` (Verna) | free | free |
| 4 Fri | `cay_fuel` | **`cay_sprint`** (Deroy hosts; Nico's `nico_sound` is a part) | free | **`cay_envelope`** (Clive's file, `k:"teo"`, gtbar) |
| 5 Sat | meeting (engine) | practice (engine) | hosp (engine) | `jody_big` (Jody) · Nour's `nour_crew` at `cay:sevenmile` |
| 6 Sun | **`verna_easter`** (Verna, `!camp`) | **`cay_forecast`** (Deroy, `!forecast`, camp) | `cay_env` (Clive, fixed, cottages, only with `cay_run`) | **`cay_lantern`** group (Clive hosts; Marlo's `marlo_anchor` is a part) |
| 7 Mon | morning (engine) | moto (engine) | **`cay_res`** group (Verna; `deroy_sunset` is its `back` member) | `jody_last`; card texts from Verna |

## Flags

| Flag | Set by | Read by |
|---|---|---|
| `cay_camp_help`, `cay_camp_photo` | `cay_camp1` | Verna greetings, `cay_res` |
| `cay_clive_vos` | `cay_clive` (let him talk) | `cay_envelope` variant, Clive greetings |
| `cay_scout_go`, `cay_meet_go` | `cay_reef` | gates of the cued `cay_scout` and `cay_meeting` |
| `cay_reefline`, `cay_deep` | `cay_scout` | `cay_forecast`, `cay_res` (Deroy's toast), Deroy race lines |
| `cay_peace`, `cay_loud` | `cay_meeting` | `cay_res`, Verna's card texts, Verna greetings |
| `cay_fuel_safe`, `cay_fuel_lean` | `cay_fuel` | `cay_res`, Marlon |
| `cay_marlon_rode` | `marlon_ride` | Marlon, Verna, `cay_res` |
| `cay_sprint_won` | `cay_sprint` win | Deroy, `cay_res` |
| `cay_forecast_read` | `cay_forecast` | `cay_res` |
| `cay_grace` | `verna_easter` | Verna, `cay_res` |
| `cay_run`, `cay_opened`, `cay_refused` | `cay_envelope` | `cay_env`, `cay_lantern`, Marlon's fuel line, Jody |
| `cay_kept`, `cay_evid` | `cay_env` (keep; or copy the pages before delivering) | `cay_lantern` group, Verna's card texts, Clive's epilogue |
| `cay_told_marlo` | `cay_lantern_run` | Clive, epilogue |
| `cay_card_envelope`, `cay_card_verna` | Verna's card texts (one card per town) | Havasu |
| `cay_jody_asked`, `cay_jody_condo` | `jody_bar` | Jody's endings (the con) |
| `cay_jody_memory`, `cay_jody_con`, `hv_jody` | `jody_last` | epilogue, Havasu |

## Decisions and inventions (for the head writer)

1. **Sleeping:** `cottages`, Seagrape Cottages (invented), `stay`, lodge `teamhotel`.
2. **`beach` role:** only `camp`, so Camille's `@beach` parts in `cay_res` land at Verna's camp. `sevenmile` is `pits` only.
3. **`sevenmile` hours:** `[6,24]`, not the bible's 06–19, so Nour's Saturday-night crew barbecue there (`nour_crew`) is open. `sevenmile` is in `drink` for that scene's cooler.
4. **`cay_reef`, two obligations:** the fixed beat offers the two obligations; each cues a follow-up with its own two choices (`cay_scout` in deroy.json: hug the reef or run wide; `cay_meeting` in verna.json: broker the peace or side loudly). One choice set per scene, at most 3.
5. **`!forecast`** (`cay_forecast`, Deroy, camp, wd6 Afternoon): written here, as the brief asks.
6. **Keep it moves to Sunday evening.** The bible gives `cay_lantern` four choices with the envelope (truth, lie, hand to Marlo, keep). `cay_env` (wd6 Evening, cottages, fixed, only with `cay_run`) is where you sit with the envelope: deliver it, or keep it (`cay_kept`, `cay_evid`, Teo trust -20, Boyd's debt +$5,000). If you chose `cay_opened`, it is opened here, and delivering means copying the pages first (`cay_evid`). The lantern host (var group `cay_lantern`; member `cay_lantern_run` when `cay_run` and not `cay_kept`; `cay_lantern_kept`; catch-all id `cay_lantern`, no choice) offers one choice, "Deliver it, tell Marlo the truth"; Marlo's part (C4) holds two: the lie (`lie` acts on its owner) and "Hand Marlo the envelope". Asked of the head writer, 1 Dec.
7. **One card per town:** `cay_evid` (opened or kept) earns the evidence card, `cay_peace` or Verna's bond 50+ the ally card. Both are given only in Verna's wd7 Night texts; if both are earned, one text asks you to pick.
8. **The con:** Jody's third date plan, `cay_condo` (drinks at the condo's beach bar, at `sevenmile`), is `jody_bar`. Asking "Why here again?" sets `cay_jody_asked`; saying yes again sets `cay_jody_condo`. The con ending needs `cay_jody_condo` without `cay_jody_asked`.
9. **Quinn aboard the Lantern** (`quinn_holds` on any delivery): left for Quinn's writer, as a part or a flag read; this pack cannot see whether Quinn is aboard.
11. **The condo's beach bar** (`condobar`, no role, in `drink`): Jody's `jody_bar` date (plan `cay_condo`) plays there, not at the race start. Two place pictures.
12. **Flags added by the writers:** `cay_jody_hurt` (both heartbreak endings; epi and the R4 postcard), `cay_jody_trav` (the follow ending; its epi card).
13. **`cay_env`** is a var group (`cay_env_opened` on `cay_opened`, catch-all `cay_env`), both with `vgate: {flag: cay_run}`, so the opened path gets its own picture of the pages.
10. **Energy:** "no sleep if you ran the envelope" is `en:-30` on the delivery choices.

## Open items

- Checker: 0 errors on this branch. `--complete` over this branch plus `plate-one-tr`, `plate-one-mia` and `plate-one-doh`: 0 errors in cay files (the tr branch's older `inserts.json` lacks `ironshore`; the engine's has it).
- Pictures: 181 of 210.
- Waiting on others: Marlo's part `marlo_anchor` (C4: the lie, with dirty 5000 and en -30, and "Hand Marlo the envelope"); Quinn's `quinn_t_lantern` reading `cay_run` without `cay_kept`; Nour's `nour_crew` at `cay:sevenmile`.
- Jody's `dock` panel is set at East End as a memory; the head writer may prefer a Havasu place.
- Verna's DNF variant reads the engine's `cay_jody_met`.
