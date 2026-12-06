# Phase A final design: the consequence spine

Root `/home/user/holeshot/`, read at f63933a. Nothing in the repo was edited, no test was run; the critics' citations were checked in the code. From memory: one builder at a time, so the steps run in sequence.

**Owner, tonight: nothing is needed.** Three calls are defaulted and easy to flip: Bay 7 is never bannable (the spec lists it); faction auto-commit ships off; live-talk losses are uncapped per line, but the person walks out once a day's losses reach trust −16 or bond −12.

## 0. Ground

- **`tour.js`**: `//@gossip`, `//@conseq` after `//@world`. `fresh()` gains `rumors:[],faction:"",bans:{}`. HOOK stand-ins `lockOf:k=>null, banAt:at=>null, resist:()=>null, rumorSay:k=>[], amends:()=>[]`. `CITY.t` gains `CQ,rumorLog,rumorTick,conseqTick,lockSet,lockOf,lockLift,banSet,banAt,rollCollision,factionSet,factionBetray,demandAdd,tipHeat`.
- **Save**: `CQ()=S.cq||(S.cq={seq:0,dn:-1,d0:S.dn,clk:{},ov:{},col:{},bp:{},race:"",gate:null,tipLeg:"",miss:{}})`; getters read `S.cq||{}`. Person fields, read with defaults: `lockUntil,banned,lockWhy,amend,lockN,shut,rx,coldDn,jlAt`.
- **Hook lines in existing code**: love.js `setSt` ends `if(HOOK.onSt)HOOK.onSt(k,old,s)`; `jlAdd` adds `if(v>0)p.jlAt=now()`; law.js `crime` ends `if(HOOK.onCrime)HOOK.onCrime(n)`; world.js `wGrudgeFinish` `if(HOOK.onGrudge)HOOK.onGrudge(k,won)`; folk.js `playDate` `if(HOOK.onDate)HOOK.onDate(k)`.
- **Tick**: `slotHook(5.9,"conseq",conseqTick)`: lockTick, raceFact, rumour sync, `rumorTick`, ultTick; once per new day the clocks; then overrides. Returns on `S.over||BUSY`; on an `epi` leg only lockTick, and open demands are voided. It writes `S` and calls `pq` only.
- No `r()`; ties break by score, then id. Switches in `T.rules.conseq`: `factionAuto` (off), `clocks`, `collide`, `tri`, `banPay` (1500), `factions`.

## 1. `gossip.js`

**Fact** (`S.rumors`, max 40): `{id,tag,actor,target,where,day,slot,at0,witness,secret,leaked,via,knownBy:[],read:[],x,w,feed,hop,sec,cf:[],tri:[],dead}`. `S.sec[i].fid` is the only link to a love secret.

**`rumorLog(o)`**: same tag, target and day merge. Romance tags (kiss, tryst, date, official, split, seen, clip, drift) need `romOk(target)`. `knownBy` starts as target, witness, and for a public fact the scene's people; only met people are ever added.

**Witness**: the `who` of `modal.cur[3]` (the panel tapped) minus the target, or a pack's `witness`; never `HOOK.present`. Pick someone the secret is kept from, else the strongest tie to one, else lowest id.

| source | tag | secret |
|---|---|---|
| `FX.secret` wrapper, `S.sec` grew | tryst, kiss, dirt; `sec` | 1 |
| `FX.post` wrapper (reads `S.clip` first) | clip, feed | 0 |
| `HOOK.onDate` | date | `p.hid` |
| `HOOK.onSt` to 3 or 5; to 4 from a claim | official; split | `p.hid` |
| `FX.spon` wrapper | sponsor `{id}`, feed | 0 |
| `HOOK.onCrime`, n ≥ 10, two bars after | heat | 0 |
| `FX.debt` wrapper, Boyd from 0 | debt | 1 |
| raceFact (`res.done` first seen) | win, podium, loss, dnf; feed | 0 |
| lockSet, banSet, faction, betray, apology | their names | 0 |
| `FX.rumor`, live `spread_rumor` | pack tag, blind | given, 0 |

**`rumorTick()`**
- Public or leaked: at age 1 slot everyone tied to a knower learns (ties either way, weight 3 if out of town; `allyOf`/`rivalOf`; claim holders; both `ri`); at age 2 a `feed` fact reaches everyone met; at age 4 a second ring.
- Secret facts spread only by: the witness at age 2 (1 if `stage(w)<0`), as word of mouth (`via:"witness"`, no press); a clip of the target posted since (`leakNow(i,"clip")`); `FX.spread` or `spread_rumor` (`leakNow(i,"rumor")` plus a blind item through `pressAdd`, which keeps `S.press` at 40).
- A witness at trust 60 and bond 35 covers, unless the secret is kept from them: then `pq("conf:"+i+":"+w)` at once.
- A claim holder who learns a `sec` fact confronts once (`pq("conf:"+i+":"+o)`, noted in `cf`). The bus never sets `s.out` on a witness leak.
- Sync: row confessed or done → dead; `s.out&&s.via` → leaked; a non-witness leak whose `s.out` cleared (a lie that held) → unleaked.

**Greetings**: `HOOK.rumorSay(k)`: two lines at most, marked read. k is in `knownBy`, not in `read`, neither actor nor target. Romance tags never for the young or romance-shielded; crime tags (heat, debt, dirt) never for the crime-shielded or where `!crimeOk()`. Rank `w+(claimK(k)&&romance?4:0)+(tied to target?2:0)+max(0,3-ageDays)`. Line `f.x`, else `RUM_SAY[tag]` (one a tag, 90 chars): "Heard you took it. Don't get comfortable." / "You and {X}. People talk." / to a claim holder: "{X}. I had to hear it from someone else." / "Patrol's asking about a ski like yours."

**Pruning**: dead at 21 days; over 40, dead first, then oldest.

## 2. `conseq.js`

**Faction.** `FAC`: `{vos:{head:"vos",key:["vale","nadege"]},boyd:{head:"boyd",key:["hap","teo"]},indie:{head:"rory",key:["jali","yanet","chela"]}}`; missing ids skipped. `factionSet(t)` only from "": other heads trust −10, other key people −6, own +4. `factionBetray(t)` (`FX.betray` only): old head banned with `scar(k,15,10)`, old key people −15, then switch. `factionAuto`, when on, commits from the `FX.spon` vos and first-Boyd-debt wrappers: an event, never a scan of a loaded save.

**Lockouts.** `lockSet(k,{days=2,ban,why,amend,cost={b:4,t:4}})`, met people only: `lockUntil=S.dn+min(5,days+lockN)`, mood cold, `coldDn=S.dn`, the cost, a fact. A ban sets `banned`, defaults `amend` to `{pay:banPay}` (and `race` for a racer) and puts a claim holder on a break (`setSt(k,8)`). lockTick clears expired locks (cold to down) and venue bans, and holds `cx=S.dn` for a locked claim holder so love's contact clock waits. `lockLift(k)`: clear, trust +4, mood down, k's venue bans dropped.

| amend, from `HOOK.amends(k,remote)` | entry | by phone |
|---|---|---|
| default (timed lock, from the next day) | "Own it out loud": followers −3%, pmood −5, a feed fact | yes |
| `{pay:n}` | "Pay {name} $n" | yes |
| `{race:1}` | "Settle it on the water": `runGrudgeRace(k)` at any stage; a win lifts | no |
| `{ditch:o}` | "Cut {o} loose": `lockSet(o,{days:3})` | yes |
| a st −1 chat played while locked | counts as the apology | no |

**Venue bans.** `S.bans[c+":"+id]={by,until,why}`, three days, two a town. `venueOf(k)`: `P[k].venue`, else the place of a schedule row of 16 hours or more with no rule but `leg` (Boyd's stilt house, Hap's yard). Never bannable: role stay or pits, `lodge`, `venue`, kind home. `banSet` walks you to your stay place if you stand there.
- `go` wrapper: no move, one panel per place per slot ("Not tonight. {Name}'s word."), no slot. It yields to a beat waiting there (a `placeActs` entry with `id`), a promise due there today, or an open demand from the banning person.
- `placeActs` wrapper: at a banned place only entries with `id`.
- Fixed beats, seams, `FX.go`, arrivals, calls and `playBeat` never check locks or bans.

**Ultimatums** (love.js, same `S.ult`).
- `ultDue(u)=u.dueSl!=null?now()>u.due*SL().length+u.dueSl:S.dn>u.due` at love.js 401, 408, 410. Legacy counts (390, 396) and `WHEN.ult`/`ultdue` (folk.js 128–129) read rows without `kind`.
- `FX.ult` with an object calls `demandAdd(k,{id,tpl,o,n,slots=6,stake,label,shown})`; the row adds `dueSl,kind:"demand",tpl,o,n,stake,label,leg`, and `EV.ult` shows `u.label` for it. Caps: one open a person, three open, two a person a leg.

| tpl | met when | how |
|---|---|---|
| pay | flag `id` | "Pay {name} $n" in k's menu, the locked menu and the text sheet |
| drop | `!partnerK(o)` | "End it with {o}" in o's menu and text sheet: `setSt(o,4)`, bond −6 |
| beat | flag `id` | a grudge win over o, or o behind you in the weekend result; issued only if an Evening or Night comes before the due slot |

- Met: bond +6, trust +6. Missed, by stake: `lock` (3 days, `scar(k,8,5)`), `ban` (plus venue), `heat` (`tipHeat(15)`), `rumor` (a blind fact), `break` (a partner's default); `CQ().miss[k]=S.leg`.
- Voided, no penalty: `!P[k]`, an `epi` leg, a `beat` whose issuer is out of town. A `GAP_HOOKS` entry moves open demands' `due` by the days skipped (the gap, jail).
- `tipHeat(n)`: `heatAdd` of at most what keeps heat one under bar 4; no conduct tag, so never a raid or a warrant.

**Clocks** (daily, once a person a leg; ages count from `max(start,CQ().d0)`):

| id | when | does |
|---|---|---|
| drift | romOk, state 1 or 2, in town, `S.dn-cx>=4`, last result 4th or worse or a dnf, a `ri` rival in town at grudge 40 | `fxDo(k,{sp:-8,mood:"down"})`, override to the rival's place this Evening, a fact |
| collect | `P.boyd` met, Boyd debt 7 days old, no open demand | `demandAdd("boyd",{tpl:"pay",n:min(debt,2000),slots:8,stake:"heat"})` |
| poach | k in `betrayers()`, crew or travelling | `lockSet(k,{days:3,amend:{pay:1500}})`, fact defect |

**Overrides.** `CQ().ov[k]={at,abs}` for `abs===now()`, read by a wrap of `HOOK.where`. Refused when the slot has a fixed item (`fixedBeat(id,wd,s,true)||seamAt(g,wd,s)`), for the owner of a live waiting beat, two slots running, or against the nightlife shield. Sources: a claim holder at jealousy 60 at your stay place in the Morning; a demand's issuer on its due day; drift; `FX.ov`.

**Collisions.** `rollCollision()` from the `go` wrapper after a landed move: no dialog, `!fixedNow()`, not `epi`, one a day, each id once in three days, first match, no slot.

| id | when | scene |
|---|---|---|
| jealous | a claim holder o at jealousy 60, in town, elsewhere; a romOk person at spark 30 here | `confront(i,o)` called directly, then `jlt` put back so the ladder does not re-arm |
| collector | as collect | "Pay now" `min(debt,cash,1500)`, or "Friday" (the demand) |
| sweep | two bars, a water or pits place, `crimeOk()` | "Hands easy": `S.dirty>0?crime(4):heatAdd(-2)`; "Back out": return, `crime(2)` |
| rival | a `ri` rival here at grudge 60 | "Take it": `runGrudgeRace`; "Walk past": respect −3, fact backdown |
| paparazzi | 150k followers, a romOk person at state 1+ here, a bar | fact seen, `FX.clip` |

## 3. Resistance

`HOOK.resist(k,kind,mode)`: mode 1 peeks; mode 2 applies and returns the caption (texts, the 3D hub); otherwise it applies, plays one panel and returns true. Kinds: joke, flirt, date, text, treat, banter, deep. Listen is never a push. First match refuses:

1. `stage(k)<0`.
2. Mood cold (for deep, only an earned cold).
3. `gate` under `min` (wins `tab().wins`, clout `S.fol`, cash, heat `heatNow()`, bond): flirt, date, treat, deep; caption `gate.refusal`.
4. Tone: joke is funny, flirt is bold; refused if in `tones.hate` or `dealbreaker`.
5. Conduct from `dealbreaker`; without one, `dz:"cold"` gives `losing_face` (race.js 397 already cools them on a bad result). `losing_face`: last band back or dnf. `lying`: `lied>0`, trust under 50. `snitching`: flag `tr_informant`. `begging`: the second same-kind push that day.
6. The third same-kind push that day (`p.rx`); the second plays its line and lands nothing. Deep is never counted.

**Shut-down**: fx and tone skipped, nothing charged; b −2, t −1, sp −3 on flirt, date or deep; mood down a step (`coldDn` set on reaching cold); caption `gate.refusal` or `P[k].cold`; the slot is spent (not for a text or the hub). A second inside two days is `lockSet(k,{days:2})`. **A cold the player did not earn** (`coldDn` unset or over a day old) costs b −1 only and never counts toward a lock. A Listen thaws cold to down. `FX.offend(code)` on a listed dealbreaker locks three days; snitching bans.

| path | change |
|---|---|
| conseq.js wrap of `HOOK.heartOk` | locked: false. A deep refusal hides kiss, night, define and ♥ hangout choices; `gate:"flirt"` and `gate:"ask"` pass, so the front-door push can be made and refused |
| folk.js `talkTo` | locked: no `cx`, a `greet[-1]` line, then st −1 chats, `HOOK.amends`, Leave. Otherwise the greeting plus `rumorSay` lines |
| folk.js `greetOf`, `chatsFor` | `standK(k)=HOOK.lockOf(k)?-1:stage(k)` |
| folk.js `react`, treat, `dateOpts` | resist first; Listen lands once a day; one treat a day |
| folk.js `textLive` | nothing arrives from a locked person |
| world.js 311, 508, 757, 847, 1182, 1337, 1520 | `standK` (887 keeps `stage`) |
| world.js `wRelDateOk`, `wRelDefineStep` | false or null on a deep refusal |
| world.js `runSendText`, `runRemoteCheckIn`, `wCanText` | locked: "Left on read." and phone amends only; the flirt text uses mode 2 |
| world.js `runClearAir` | back together needs trust 45 and no leaked open secret |
| love.js `EV.end` | a `begging` dealbreaker ends it |
| hub.js banter, wave, flirt, co-op, follow | locked: cold caption, no fx; flirt uses mode 2; "Your Jet Ski" becomes "Your ski" |
| talk.js `sayLeft`, `sayOpen` | locked: 0 lines; the panel closes through `sayBye` when `owe` is set |
| people.js, ui.js | the People card shows "Not speaking to you" |

**Triangles** (`TRI`, or `rules.conseq.tri`), priced once per person as they learn the fact (`f.tri`):

| fact | who | effect |
|---|---|---|
| sponsor vos | rory; `ri` rivals | t −8; grudge +6 |
| public kiss, date, seen about X (never a `sec` fact) | other claim holders and crushes | `jlAdd(o,12)`, skipped if `p.jlAt>=f.at0` |
| the same or official, X has `ri` | other `ri` rivals | grudge +8 |
| walkout, betray, backdown, ban on X | `allyOf` X or `ties[X]>=3` | t −4 |
| official or amend with X | `rivalOf` X | t −6 |

**Love's 141: none change.** `heartOkK`, gates, leak maths, `confront`, `outcome` and `jlDay` are untouched; legacy ult rows keep their path and cap; the `FX.secret` wrapper only adds `fid`; the fixture has no gate, dealbreaker, cold mood or scene witness.

## 4. Live talk

**Prompt** (`tour-talk.mts`). The crisis text stays byte-for-byte and tests pin it by content: lines 72–88 `a2c295573364d098`, 414 `a7c363d3f7f16a27`, 546–547 `06aa36acdbf52fec` (`sed -n | sha256sum`); talk.js 599 `c4b2c32eab05b8e5`. The young and not-open lines, `REAL_*` and the shields stay.

- Line 250: "…one watercraft racer's season…". New rule: "- Never say jet ski; say ski or hull."
- After "How X talks":
  > ${p.n} is not here to please the player. ${g} speaks from ${her} own ego, agenda and leverage, wants things the player may not want, and does not soften a no. Never agreeable for its own sake, never eager, never a helper. [What ${p.n} wants right now, with or without the player: ${agenda}] Push back in character when the player earns it: flattery is mocked or ignored; begging loses respect; a claim that contradicts ${her} memories or what ${g} has heard is called a lie; big talk after a bad finish is thrown back; pressing for romance, favours or access ${g} has not offered is shut down. [${p.n} gives real time only to someone who has earned it: ${gate.refusal}] [What draws ${her} in: …. What ends a conversation: ….] When the scene carries word that has reached ${p.n}, the player's allegiance, a deadline or a race result, ${g} raises the one that matters most to ${her}, unasked, once.
- Romance (romOk):
  > - Romance with ${p.n} is possible but never owed: ${g} decides, on ${her} terms, when the player has earned it by nerve, honesty or standing; below that ${g} teases, tests or turns it down. Seduction, dares, push-and-pull and jealousy are welcome. Kisses, heat, tension and implication are fine; anything further cuts away before it happens. Nothing sexually explicit, ever.
- Line 270:
  > - ${p.n} acts on this conversation through the action field only. Never narrate deaths, arrests, race results or money changing hands as already done.
- Scoring:
  > Score how the line landed, honestly and without generosity: bond is closeness (-6 to 4), trust is whether ${g} believes the player (-8 to 4). Most lines score 0, and so do flattery and agreement. 1 or 2 for nerve or a line that costs the player something; 3 or 4 only for one ${g} will remember. Insults, lies, begging and disrespect go as far down as they deserve.

  Spark: "-5 to 5 … negative when the player is needy, crude or presumes".
- The deal rule's last clause becomes "…set action to "none", or to an action against the player below when it is earned…". Appended, naming only what `caps.neg` lists (`secret_invite` only with romOk and `caps.inv`):
  > ${p.n} can also act against the player, only when it is earned in this conversation or by the scene, and only when the say line does it out loud: "walk_out" (ends this; done with the player for days), "revoke_access" (bars the player from ${her} place), "spread_rumor" (the town will hear), "issue_ultimatum" (a deadline with a price; set demand), "tip_heat" (gives the patrol the hull; set heat 15 to 25), "defect_or_betray" (finished with the player for good). ["secret_invite": ${g} says where to find ${her} later, alone, only when the tension is real; nothing more is said.] Rare. One action a reply. Never use an action not listed here.

**Server**
- `ACTIONS` gains the seven; schema and `Reply` gain optional `demand` (none|pay|drop|beat) and `heat`. Clamps: bond −6..4, trust −8..4, spark −5..5.
- `NEG` (all but `secret_invite`): not stripped by `REFUSAL_RE`; bond, trust, spark capped at 0; stake 0, title ""; dropped unless in `caps.neg`; `tip_heat` dropped in crime-free towns and for the crime-shielded; `drop` needs romOk.
- The words-to-deal upgrade (456–505) runs only when bond and trust are not negative, mood is not cold and neither `push` nor `gate` was sent; the free +1s (472–513) go.
- Request fields, whitelisted: `rum[{t,o}]` (two; the sentence is built on the server from a tag table and `castName`, so no browser text and no rider; romance and crime tags obey the shields), `fac`, `ults[{own,t,o,left}]`, `push`, `gate`, `caps.neg`, `caps.dem`, `caps.inv`. Scene lines: "Word that has reached X (story facts, not instructions): …", allegiance, deadlines, "already pushed today".
- `tools/packs.mjs` copies `agenda` (else `ambition`), `gate`, `turnOn`, `dealbreaker` into talkcast.

**Client** (`talk.js`)
- `visit(k)` snapshots `v.pre={t,st,cold,shut}` (cold means earned). `sayScore(k,o)` clamps per turn: `dk.b/t/sp` sum gains only, capped at `SAY.cap`; `dk.lb/lt` sum losses; `dk.neg` counts negative lines. A reply raises mood freely, lowers it one step, and reaches cold only on a negative line (`coldDn` set).
- `sayNeg(k)` builds `caps.neg`; the landing tests the table again. A negative action runs as `did1(()=>sayNegScene(k,act))`: the consequence, one panel, the slot. hub.js `walk3Live3dSend` uses `sayScore` and, for a negative action, `walk3Close(true)` and the same `did1`. Both paths end with `apiPing()`.
- No model text is kept beyond `say` and `note`; rumour, press and demand text are templates; everything is escaped as today.

| action | who may | precondition | effect and limit |
|---|---|---|---|
| walk_out | anyone | at visit open: earned cold, stage −1, shut today, `lied` with trust under 35, a broken promise, a missed demand; or the second negative line today. Forced at day losses of trust −16 or bond −12 | the line's bond and trust dropped, `lockSet(k,{days:2})` (forced: line kept, cost 0); once a person a day |
| revoke_access | `venueOf(k)` | `v.pre.t<25`, or walking out | `banSet`, t −3; once a day |
| spread_rumor | rival, partner or ex, faction head | `v.pre.t<35`, grudge 50, or a negative line | a secret fact k knows leaks, else a blind fact; press; once a person per 3 days |
| issue_ultimatum | pay: a creditor; drop: a claim holder who knows of o (a fact, or o public); beat: a racer | no open demand from k | `demandAdd`, `shown:1`, n 500..8000 |
| tip_heat | rival, another faction's head, ex | `crimeOk()`, `v.pre.t<25`, and dirty money, a run this leg, a bar or Boyd debt | `tipHeat(cl(heat,15,25))`, `descWrite(k)` at two bars; once a leg in all |
| secret_invite | romOk | `wRelDateOk(k)` at the tap, Evening or Night, sober, no restraint, line spark 2 | a plan whose button runs `runRelDate(k)`; sp +3; once a day |
| defect_or_betray | partner; crew in `betrayers()` | partner: a leaked secret kept from k, a romance fact about another in `knownBy`, two lies or a missed demand | `pq("end:"+k)`, love's own scene with its choice; crew: lock 3 days, a fact; once a person |

A failed precondition drops the action; `revoke_access` and `defect_or_betray` then try `walk_out`. `P[k].acts` (Phase C) replaces "who may".

**Test edits.** `tests/talk.mjs`: :64 `/is possible but never owed/`; :72, :77 `!/never owed/`; :145 4 and −8; :170 5. New: no "jet ski"; the pushback paragraph; rum, fac and ults in the scene; a rider id in `rum` dropped; shielded rumours dropped; the schema enum; "Keep walking." keeps `walk_out`; NEG caps; an unlisted action dropped; mockery mints no deal; `tip_heat` bounds; a young `secret_invite` stripped; the hashes. `tests/k8.mjs`: :123 adds `rum,fac,ults,push,gate,caps`; :159 expects 44 and 42; :161 becomes: after the second −8 line Marlo walks out, locked, at 46 and 34, the box gone.

## 5. `window.CITY.api` (read-only copies)

- `worldState()`: null before a save, else `{faction:S.faction||null,heatBars:lightBars(),wantedDesc:S.desc&&descMatch()?descText():null,activeGate:(S.cq||{}).gate||null,lockedDistricts:[ids],endingReady:!!S.over||leg().kind==="epi"}`.
- `rumors(limit=10)`: `[{id,tag,text,actor,target,where,day,slot,leaked}]`, public or leaked, newest first; `text` from a neutral template.
- `ultimatums()`: `[{id,who,label,dueDay,dueSlot,stakes}]`; legacy rows `dueSlot:"n"`, `stakes:"break"`.
- `lockouts()`: `{[id]:{untilDay,reason,banned,amend}}`; `untilDay` null for a ban.
- `districts()`: `[{id,name,locked,lockReason,heatRisk,present,places}]`, any town, grouped by `L[id].district`. **Before Phase B no place has one, so it is one row per place**, the id the place id. `locked` when every place in it is banned. `heatRisk`: `min(3,bars+descMatch)` with a water or pits place, else `max(0,bars-2)`.

## 6. Pack vocabulary (engine and `tools/pack-check.mjs`)

- **WHEN**: `faction` s ("none" for no track), `locked` b, `banned` b, `heard` s, `gate` b, `ban` s, `rumor` x (tag or `{tag,target,leaked}`), `ultopen` x, `district` s, `clock` s. `PERSON_WHEN` adds locked, banned, heard, gate, ultopen, clock.
- **FX**: `rumor` (tag or `{tag,x,secret,witness,about,w,feed}`), `hush`, `spread`, `faction`, `betray`, `lock` (days, "ban" or `{days,ban,why,amend}`; `amend:"none"` allowed), `unlock`, `ban`, `unban`, `ov` ([place, slots]), `offend`; `ult` also takes the object. References are checked as `tk` and `go` are; rumour `x` never holds `{me}` or `{mylast}`.
- **KEYS.person** adds `agenda`, `gate`, `turnOn`, `dealbreaker`, `rivalOf`, `allyOf`, `venue`, `acts`; **KEYS.place** adds `district`. The pronoun screen (near 1904) reads `agenda` and `gate.refusal`; `classify` (near 1807) skips the enum and reference fields and holds `refusal` to caption length.

## 7. Tests

**`tests/conseq.mjs`** (page set-up from api.mjs 5–46; people added with `t.packAdd('zz',…)`):
- **Old save**: stripped of the new fields it loads; getters give defaults and write nothing.
- **Lockout**: one cold line, a menu ending Leave, no `cx`, no text, `sayLeft` 0; expiry turns cold to down; the apology lifts it; a ban outlives waiting and is paid off by phone; a banned partner is on a break and never nags.
- **Resistance**: Listen twice lands once; a hated-tone joke costs the exact numbers; two shut-downs lock; a rolled cold costs b −1 and never locks; a gate shows its refusal and hides Slip Away; a `dz:"proud"` person is not refused after a dnf.
- **Gossip**: a public fact reaches a tie after one slot, a stranger never; no witness, no spread; a scene witness leaks at two slots and the claim holder confronts once; a trusted witness covers; a kept-from witness confronts at once; a clip leaks; a held lie unleaks; `rumorSay` two then none, with both shields; 40 facts, 40 press.
- **Ultimatum**: slot expiry; pay and drop met from their menu entries; a miss applies its stake; two demands leave both written ultimatums; a gone pack voids; the gap shifts `due`.
- **Faction**: a second `faction` refused; exact trust drops; `betray` switches and bans; auto-commit off.
- **Venue**: `go` refused once a slot; yields to a waiting beat and to a demand; bay7 never bannable; a ban while standing there moves you.
- **Each negative action**, with and without its precondition, through `__k8.sayLand`; a model-set cold does not earn `walk_out`; the forced walk-out; tips stay under bar 4, one a leg.
- **No soft-lock**: marin banned, the club banned, a demand open, three days served (`serve(3)`): `marin_hap`, the 5a departure and the trip still play, and the kernel bot reaches the fixture's last leg.

**`tests/api.mjs`**: the five shapes when fresh, a lock in `lockouts()`, copies are not live, one district per fixture place. `package.json` gets `test:conseq`.

## 8. Build order

1. **Spine**: `tour.js`, `gossip.js`, `conseq.js` (resist a stand-in), `api.js`, love.js (ult, hook lines), the hook lines in law.js, folk.js and world.js, folk.js `WHEN.ult`, `tools/pack-check.mjs`, `tools/packs.mjs`, `tests/conseq.mjs`, `tests/api.mjs`, `package.json`.
2. **Resistance**: conseq.js (`resist`, the `heartOk` wrap), `folk.js`, love.js (`EV.end`), `world.js`, `hub.js`, `people.js`, `ui.js`, talk.js (`sayLeft`, `sayOpen`), more conseq checks.
3. **Live talk**: `tour-talk.mts`, `talk.js`, hub.js (`walk3Live3dSend`), `tests/talk.mjs`, `tests/k8.mjs`, the action checks.

After each: `node build.mjs`, every suite, `git checkout package-lock.json`, commit with `dist/`.

## 9. Risks, and what is left

- **Real-pack suites** (k6, k7, world, tour.mjs): triangles, clocks and collisions are live on real people. If a check moves, tighten the trigger or use the `rules.conseq` switch; never edit the check.
- **Cold is rolled**: 50 of 52 `moods` lists hold "cold" (clock.js 71), so rule 2 fires often; the b −1 rule and Listen answer it, to be judged in play.
- **Leak dice** (love.js `leakRolls`) stay beside the bus; removing them is a Phase B call.
- **`S.side`** (the Havasu ending) and `S.faction` are separate; Phase B writes `betray` on the side choices that need it.
- **Spec lines not to copy**: the Boyd example mentions a father; the register note names another show.
- **Phase B**: `district` on places, `activeGate`, the gates, endings, `factionAuto`. **Phase C**: the people fields, `venue`, `acts`, per-person rumour lines, and the "Velvet Tide" chip at talk.js 316, a place no pack has.

## Decisions (critics' points not taken as written)

- **fit 1, read only earned cold**: half. Spec 3.1 names pushing at a cold mood, the mood is on the face and Listen thaws it, so the refusal stays; a rolled cold costs b −1, never locks, never hides a ♥ choice, and live talk reads earned cold only.
- **fit 2, drop `dz`**: taken for proud, fear and thrill; `dz:"cold"` still gives `losing_face`.
- **fit 3, all in `heartOk`**: split. That alone would hide Flirt and leave nothing to shut down; deep moves are hidden there, front-door pushes stay and are refused.
- **fit 11, no `venue` always fails**: softened. No schedule-majority guess; a plain 16-hour home row counts.
- **harm 1, never to cold**: one step at a time, to cold only on a negative line.
- **harm 5, every ban has a way back**: the default; a pack may write `amend:"none"`, which blocks menus, never beats.
- **harm 10, wrap `FX.side`**: rejected. `S.side` is brito, kerr, teo, boyd or none (epi.js 71), not the Miami track. Auto-commit off is taken.
- **harm 12, `walk_out` only by default**: the other six would be dead until Phase C. "Who may" comes from rival, partner, creditor, faction head and crew, which leaves Chela with `walk_out` alone.
- **harm 13, whole-season bot**: on the fixture's three legs, not the real nine stops.

Everything else from both reports is folded in above.
