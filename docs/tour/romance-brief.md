# Romance and relationships

Design brief for the Holeshot tour game: a season-long pro jet ski tour with a Miami home base, a week in a real race town each round, and a Miami crime story. December 1, 2026.

This is design only. Nothing here is built, played or tuned. Every name is an invented placeholder. Every number is a starting guess for the season bots. The brief draws on two research reports (romance in games, and a relationship design written against the current engine) and a read of `src/city/folk.js`. Its sources are listed at the end.

---

## The pitch

You come home to Miami between rounds, and somebody is waiting for you, or isn't. Each race week is a new town and a new face, with a clock on it. The same few rivals travel with you all season, and one of them puts you into the wall on Saturday and knocks on your door on Sunday. The crime story puts the people you love in harm's way, or makes one of them the danger.

Everyone you could love wants something of their own. They can say no. They get jealous, they find out, and they forgive you or they don't. On screen the heat goes as far as a kiss, a closing door and the morning after. What is at stake goes much further.

"Push it as far as it can go" means **as much feeling and as much at stake as possible**, not as much shown. The scenes that make romance exciting run on tension, risk, timing and consequence, and all of those fit inside the content line (section 10).

---

## 1. Principles

1. **Romance is wanted by someone who could say no.** The partners players love act for themselves: they say "not yet", set terms, have plans, get jealous and leave for their own reasons. Players called partners who agree with everything "shallow", with "no substance" (Dragon Age: The Veilguard).
2. **Tension, risk and payoff, never a vending machine.** "Keep talking to me and eventually we'll have sex" is the oldest complaint about game romance (Kotaku; the Escapist). No relationship opens because a meter filled. A meter can open the door, but a scene with a choice has to walk you through it.
3. **Three feelings, not one.** Bond is closeness, trust is safety, spark is wanting. They move separately, so "exciting" and "good for you" can be different people, which is where the drama is.
4. **The tour is already a romance structure.** Miami is home, where someone waits. The road is the temptation, like Love Island's Casa Amor. Race weekend is the payoff: who is in the stands, and who runs to you at the podium. The finale at Havasu is where everyone comes together.
5. **Danger counts as a date.** A night ride with the lights off, a getaway with a passenger, a race you both have money on. Shared danger raises spark most. Quiet nights build trust.
6. **Getting caught comes from evidence, not dice.** Every secret leaves a trail: a friend, a posted clip, a rival, the fling, a partner who flies in unannounced. Nobody is caught by a random roll.
7. **Honesty is the cheaper path in the long run.** Confessing first always costs less than being found out. The game rewards the hard conversation.
8. **Commitment opens new story, not the end of it.** After the wedding in Stardew Valley and after the questlines in Cyberpunk 2077, players found partners went flat. Here "Together" and "All in" bring their own arcs: meeting the family, their career crisis, the ultimatum, the keys.
9. **Every race result gives someone something new to say** (the Hades lesson). Wins, crashes and DNFs land differently on each person.
10. **The payoff is the first kiss, the confession, the choice and the morning after.** Baldur's Gate 3's lead writer: sex "is not the goal". A night together can be where the story starts. Cut to black at the door, then make the morning its own scene, with choices.
11. **Signal clearly.** Romantic choices carry a small heart, and every scene has a friendly way out, so nobody romances someone by accident (a Baldur's Gate 3 complaint).
12. **Play to the tropes readers want most.** In a survey of about 2,000 US romance readers, forbidden romance (45%), friends to lovers (44%) and enemies to lovers (42%) led the list, and love triangles (23%) came near the bottom (ThriftBooks / Talker Research). Harlequin's own survey put enemies to lovers first. So the cast is built on forbidden, friends to lovers, enemies to lovers and second chance. Triangles happen because of what the player does, never as a set-up for its own sake.
13. **Romance is free.** Romance scenes and romantic choices are never sold. Paying for them is the most hated thing in Choices and Love Island: The Game.
14. **Stay original.** GTA VI (reviewed November 2026) is a Miami-style crime game built around a couple, and reviewers call their relationship its high point. This game shares the city and the genre, so its spine stays different: one racer, many possible ties, and a partner who is a person with a life of their own, not a co-lead. Do not use Vice City iconography, those characters, or "Bonnie and Clyde" as the frame.

---

## 2. The relationship model

### 2.1 What each person feels about you

| Meter | Key | Range | What it is | How it moves | Shown as |
|---|---|---|---|---|---|
| Bond | `b` (exists) | 0-100 | Closeness, liking, history | slow | pop-up numbers, as now |
| Trust | `t` (exists, with `cap` and scars) | 0-100 | Safety, reliability, how much they bet on you. Scars lower the ceiling for good | slow | pop-up numbers, as now |
| **Spark** | `sp` (new) | 0-100 | Wanting, chemistry, tension | quick to rise, fades | **tells, not numbers** |
| **Jealousy** | `jl` (new) | 0-100 | Only for someone who has a claim on you, or a crush | spikes, then fades | behavior: texts, questions, showing up |
| **Worry** | `wo` (new) | 0-100 | Fear for you: crashes, heat, the company you keep | builds, drains slowly | behavior: calls after crashes, ultimatums |

Bond, trust and spark line up with Sternberg's intimacy, commitment and passion. The balance between them gives each relationship its character:

- **Best friends with no spark**, like Jonah your crew chief (high bond and trust, spark 5), until a crash lights it.
- **An ex with the spark still burning**: low trust, high spark. Dangerous, and exciting.
- **Enemies to lovers**: low bond, high spark. Chris Dahlen's "rivalry and respect" and Dragon Age II's rivalry track, where disagreeing can still lead to romance.
- **A long relationship** trades spark for trust, and has to be kept alive with new plans, new cities and danger shared.

**Spark as tells.** Spark is shown as a line on the person's card that changes at thresholds, never as a number:

- 20: "Keeps finding reasons to be near you"
- 40: "Looks at you a beat too long"
- 60: "Texts you after midnight"
- 80: "Can't keep it off their face"
- falling: "Cooling"

**Spark rises with:**
- a flirt in a tone they like: +4 to +8
- a date plan you have never done with them: +6 (a repeat: +2)
- shared danger: +8 to +15 (a night ride, a getaway together, a near miss they saw)
- winning while they watch: +5, or +10 if their danger stance is thrill or cold
- being apart, when you answered their messages: +1 a day on the road, up to +7 (absence makes the heart grow fonder, but only with contact)
- seeing someone else want you: +3, with jealousy +10
- **the adrenaline window**: for 6 hours after a race or a chase, every spark gain is x1.5

**Spark falls with:**
- -1 a day spent together after 3 days with nothing new
- -5 after a fight
- a tone they dislike: -3

The floor rises with commitment: an All in partner never drops below 25.

### 2.2 Who each person is (new fields in `cast.json`)

| Field | Values | Use |
|---|---|---|
| `age` | number | **25 or older for anyone with `rom`.** The checker enforces it, and photo prompts state it |
| `style` | `secure`, `anxious`, `avoidant`, `volatile` | How jealousy works for them (6.2). A writing aid, not a psychology claim |
| `dz` | `fear`, `thrill`, `proud`, `cold` | How racing and danger land on them (5.2) |
| `tones` | `{love:[2 tones], hate:[1 tone]}` from `bold`, `sweet`, `funny`, `honest`, `cool`, `wild` | A flirt in a loved tone adds spark, a hated one costs it. Reading someone is the skill, not choosing "the nice answer" |
| `home` | `mia`, `circuit`, or a round id | Where they live |
| `open` | true/false | Whether they would ever propose or accept an agreement (6.8) |
| `ambition` | text, plus a beat id | What they want with or without you. It moves forward on its own clock |
| `wait` | `{round, sp}` | When they stop waiting: if your spark with them is under `sp` by that round, they start seeing someone else (2.5) |
| `sp0` | number | Starting spark |

### 2.3 States

Numbers 0-4 keep their meaning, so the vocabulary carries over. Two labels change: "Dating" becomes "Seeing" and "Serious" becomes "Together".

| # | State | A claim on you? | How in | How out |
|---|---|---|---|---|
| 0 | None | no | | a flirt |
| 1 | Flirting | no | a flirt with spark 20+ and bond 28+ | ask them out; spark under 15 sends them back to 0 |
| 2 | Seeing | mild: jealousy, but no scar unless they asked | the first date | "the talk"; a breakup; found out |
| 3 | Together | **yes**: exclusive (`excl`) or by agreement (`open`) | "the talk" beat | "the keys"; a break; an ex |
| 4 | Ex | no, but they remember | breakup, found out, ultimatum lost | one second chance, earned as an arc (4.4) |
| 5 | All in | yes, the strongest | "the keys" beat | a break or an ex, with the heaviest scars |
| 6 | Fling | only if they asked "is there someone?" and you lied | a road week, spark 45+, bond 20+ | the week ends, one of five ways (4.2) |
| 7 | Far | soft | a fling that stays in touch, or a partner who moved away | visiting, a reunion at Havasu, or it fades |
| 8 | On a break | frozen, with no breakup clock | ultimatum unmet, a leak you confessed to, strain | the next homecoming beat: back to 3, or to 4 |

**Modifiers on a relationship**, not states of their own:
- `hid`: kept secret from the world (the boss's sister, a rival whose team forbids it, an agent, someone married)
- `excl`: you said "just you"
- `open`: an agreement (if Dustin wants agreements in the game)
- `trav`: they travel with you

A hidden relationship still moves through the states. Going public is a scene of its own.

`dating()` covers states 2, 3, 5 and 6, plus 7 for texts and calls. Labels: `["","Flirting","Seeing","Together","Ex","All in","Fling","Far","On a break"]`.

**Lock-in.** "The talk" is the commitment point. Saying "just you" sets `excl`. From then on any romance with someone else creates a heavy secret. Nothing locks you out mechanically: you can still cheat, and the game remembers that you did.

### 2.4 Gates

| Moment | Gate |
|---|---|
| Flirt is offered | `rom` character; bond 28+ or spark 15+ |
| Ask out | bond 35+ and spark 35+ |
| A kiss beat | state 1+, spark 45+ |
| An overnight (cut to black) | state 2, 3, 5 or 6; spark 55+; trust 40+; and the person's own `when` (some never on a first date, some only on the last night in town) |
| The talk | bond 60+, trust 50+, spark 40+, three or more dates |
| The keys | bond 80+, trust 70+, Together for two rounds or more, one homecoming |
| A fling | road week, spark 45+, bond 20+ |

Every gate opens an option, never an outcome. The scene still asks, and they can still say no.

### 2.5 Their side: saying no, setting terms, moving on

- **"Not yet."** Any kiss or overnight choice can meet a "not tonight" if their spark or trust is short. It is written warm and costs the player nothing. Waiting is rewarded: the next night they knock (scene 17).
- **Terms.** In "the talk", they say what they need: "Call me after every race, win or lose." That becomes a standing promise (`promise`), kept or broken every round.
- **Not everyone is available.** Of the two locals in each town, usually one is into you, and the other has a complication: engaged, sworn off racers, or after something you have. Some of the season cast are never romanceable at all. David Gaider warns that a cast where everyone is available and instantly interested turns them into objects.
- **They move on.** Each season-long character has a `wait` point. If you never lit the spark, they start seeing someone by then: another cast member (Jonah and Immy, Malik and Mateo) or someone off-screen. You can still try. Now there is a third person in it, and they can choose either of you. This is Veilguard's "won't wait around for you".
- **Their ambition moves on its own clock.** Jonah gets a factory offer in round 6. Dani is up for lieutenant. Malik's club opens. You are part of it, or you are not.

---

## 3. Who you can fall for, and where

| Where | Romanceable | Why that many |
|---|---|---|
| **Miami**, all season | **5**: three deep leads, two lighter arcs | More than one season can hold, so it replays. Each deep lead carries a thread of the crime story |
| **Travellers**, at every round | **5**: your crew chief, two rival pros, a rival team's boss, the tour photographer | The only people who see both home and the road, which is where the best jealousy comes from |
| **Each road town** | **2 locals**, plus a non-romance local or two tied to them | A race week has about three free evenings, so two locals is a real choice without spreading thin |
| **Havasu finale** | **0 new** | It is the reunion. Whoever is still in your story ends up there |

With 8 road rounds that is 16 town romances and 10 season-long ones, **26 in all**, about half women and half men.

**Recommended:** every romanceable character is open to every player. The player is never in shot, so this costs no art. It is Dustin's call.

**Real people.** No real racer on the roster is romanceable or appears in a romance scene. The rivals here are invented for exactly that reason. Romance writing always says "you", never "Dustin", even though a new player rides as Dustin on the water.

### Miami (season-long)

| Who | Age | Role | style / dz | Tones (love / hate) | Trope | Crime thread |
|---|---|---|---|---|---|---|
| **Dani Ferrer** | 31 | Fireboat paramedic | secure / fear | honest, sweet / wild | The steady one who hates the danger | She is on the call when your night ends badly |
| **Ximena Vidal** | 29 | Runs a gallery; younger sister of the crime boss, Vidal | volatile / thrill | bold, wild / cool | Forbidden, hidden by necessity | If her brother learns, it is life or death, not heartbreak |
| **Celia Ortega** | 33 | "Marine insurance adjuster", really an undercover federal agent | avoidant / thrill | cool, funny / sweet | The lover who is lying to you | She courts you to get to Vidal; the reveal comes in the rain |
| **Malik Sutton** | 30 | Promoter and DJ who lives in public | anxious / proud | funny, sweet / cool | Love out loud | His feed is the most likely way anything you do gets out |
| **Luca Benedetti** | 36 | Yacht broker; **your ex from before the season**; launders for Vidal | avoidant / cold | cool, bold / honest | Second chance | He wants a winner, and he wants your trailer to carry things |

### Travellers

| Who | Age | Role | style / dz | Trope |
|---|---|---|---|---|
| **Jonah Pryce** | 34 | Your crew chief, from Miami, at every round | secure / proud | Friends to lovers, the slowest burn in the game (spark 5) |
| **Sloane Rourke** | 28 | Rival pro, invented #27 | volatile / thrill | Enemies to lovers |
| **Mateo Lisboa** | 30 | Factory rider | secure (on the surface) / cold | The charmer who is feeding your setup and your trailer's whereabouts to someone |
| **Tessa Ashby** | 38 | Runs the team of her husband Cole, a veteran rival | avoidant / proud | Forbidden: a rival's wife, with the whole paddock watching |
| **Immy Park** | 32 | Tour photographer | secure / thrill | A slow burn, and she holds every photo |

Cole Ashby, Vidal, Dani's grandmother and brother, and Jonah's crew are part of the story but not romanceable.

### Road towns

Two locals each, drawn from types and given a town's own flavor. The round list is the tour brief's call. Illustrations from the race towns already researched:

- **The dare.** The fuel-dock owner who races you lights-off to the buoy.
- **The one who is engaged**, whose wedding is the same weekend as the race.
- **The deputy.** Forbidden, and they know your plate.
- **The one who wants out of town**, and asks to ride in your trailer.
- **The fan who is not a fan**: a rival team's spy, or a courier using your trailer.
- **A rival's ex.**
- **The bartender** who has watched every racer pass through and is unimpressed.
- **The boat captain.**
- **The musician.**
- **The single parent** with no time for a racer.
- **The lifeguard** on an Atlantic surf round, where the rip currents are real.
- **The storm chaser** in tornado country.
- **The dive-boat captain** or **checkpoint marshal** on an island round.
- **The one with a past in your crime story.**

---

## 4. Arc shapes

### 4.1 Miami, season-long: four phases

Gwen Hayes's *Romancing the Beat* moves a love story through four phases, with a "dark moment" before the end. Mapped onto a nine-round season:

| Phase | Rounds | What happens | Beats per deep lead |
|---|---|---|---|
| 1. Meet and resist | pre-season, rounds 1-2 | A meeting, attraction, and a reason it is a bad idea | 2-3 |
| 2. Fall | rounds 3-5 | Dates, the first kiss, "the talk", the road tests it | 3-4 |
| 3. Retreat | rounds 6-7 | **The dark moment**, rooted in a character's wound rather than a misunderstanding; the crime story collides with it | 2 |
| 4. Fight for it | round 8 and Havasu | **The grand gesture**, tied to the same wound; the end of the dock | 2 |

Writing guides agree that a dark moment should come from the characters' own wounds rather than coincidence, and that the grand gesture has to answer that wound. Readers are tiring of breakups caused only by miscommunication. Time in Miami is scarce: there are only a few evenings between rounds, and who gets an evening is the choice (the Persona lesson). Nobody can play every arc in one season.

| Lead | Wants | Wound | Dark moment | Grand gesture |
|---|---|---|---|---|
| **Dani** | A life that is not waiting by the radio | She pulled a rider out of the bay who did not make it | She is on the fireboat when your getaway ends in the bay, or your hard crash plays on every screen in the station | You take her to Stiltsville and hand her your kill-switch lanyard: "You decide when I stop" |
| **Ximena** | Out from her brother's shadow | Everyone who loved her was afraid of him, or using her to reach him | She learns you run for her brother and decides you were using her too | You go public in front of him, or put her in your trailer to the next round |
| **Celia** | To close the case | She has lied for a living so long she cannot tell which parts were real | The badge, in the rain (scene 9) | She blows her own cover to warn you, or you choose her side in the climax |
| **Malik** | To be seen | He was cheated on in public | He posts the two of you without asking, and someone recognizes who else was in your last clip | After the final, you post him yourself, on your own feed |
| **Luca** | To win, at anything | His father lost the family boatyard; he cannot stand losing | He sells your Thursday route to Vidal's people | He burns his ledger, or you refuse him for good |

### 4.2 A road week: one complete romance, with a clock

| Day | Race week | Romance |
|---|---|---|
| 1 | Arrive, set up the pits | **Meet-cute A** somewhere you have to be anyway: the fuel dock, the launch, the hotel bar. **B** comes in sideways: a local with a problem |
| 2 | Practice | First flirt. Your Miami partner's first call of the week |
| 3 | Sponsor or local day | **First date**, on a plan only this town has |
| 4 | Complication | **The twist**: their life (an engagement, a debt, a town secret, a thread of your crime story). The rival meddles |
| 5 | Friday | **The big night**: a kiss, or an overnight that cuts to black. A Miami partner may fly in (5.1) |
| 6 | Qualifying, paddock party | The most exposed day: phones out, Immy's camera, the rival watching |
| 7 | Race day | Podium or crash beats. The adrenaline window that evening |
| 8 | Travel morning | **The ending.** A tail is queued for later |

The person's card shows the clock: "Leaves Sunday", or "You leave Monday".

**Five endings**

| Ending | When | State after | Tail |
|---|---|---|---|
| **A clean fling** | You were honest, and they wanted the week | 0, with a memory and a keepsake | A photo in You, a postcard text two rounds later, an epilogue line |
| **Heartbreak** | A lie came out (yours or theirs), or they chose their town | 4, with a scar | A 2 a.m. text; their name comes up when the tour returns |
| **They follow you** | Bond 50+, spark 60+, and you asked | 2 or 3, with `trav` | They are in the paddock from the next round, and they will meet your Miami partner at the next homecoming |
| **See you at Havasu** | One of you promised | 7 Far, with `hv_<k>` | The finale checks whether you are both still free |
| **It was a con** | They were a courier, a spy, or a fan with a camera | 4, a scar, a crime flag | The secret leaks, heat rises, and the crime story picks it up |

### 4.3 Travellers, across the season

These arcs advance on race results, so they use the result's finishing order and falls (section 11).

- **Sloane: enemies to lovers.**
  - Rounds 1-3: contact on the water. Spark rises on close finishes, bond does not.
  - Round 4: something makes her vulnerable (her sponsor drops her: scene 17).
  - Round 5: the hallway (scene 3).
  - Rounds 6-7: hidden, because her team boss forbids it. Going public brings sponsor reactions in Clout; some sponsors love a power couple.
  - Havasu: the title is between the two of you. The race and the romance resolve together.
- **Mateo: the charmer, and a clue track.**
  - Small wrong details in his panels: he knows your jetting before you told him.
  - Spot three and the reveal is a choice: turn him, feed him false data, or expose him.
  - Miss them and the reveal costs a round's money.
- **Tessa: the rival's wife.**
  - Slow, adult, and watched by the whole paddock. Every secret with her starts at weight 40.
  - If Cole finds out, he races you dirty from then on (through a rival pace flag, never the physics).
- **Immy: the slow burn who holds the photos.**
  - High bond and trust: she buries what she shoots. Low: she sells it.
  - Romancing her means she stops being neutral.
- **Jonah: friends to lovers.**
  - Spark 5 for most of the season, until a crash, a storm hold or the med tent lights it (scenes 6 and 22).
  - His factory offer comes in round 6, whatever you do.
- **Followers.** A fling who follows you joins the travellers from the next round, and their arc continues on the road.

### 4.4 Second chances

Every breakup is a scene with a reason. Exes stay in the world: they react, date other people, gossip, and turn up on a rival's arm (scene 15). Getting back together is an arc, not a button: rebuild friendship first (trust 40+ and two chats), then one scene asks if you mean it (the Mass Effect 3 Ashley lesson). Luca starts the season in this arc.

---

## 5. What feeds the romance

### 5.1 The road

- **Distance and contact.** Texts, calls and video calls keep Miami alive (section 7). How often you answer them decides whether distance brings you closer or ends it.
- **Temptation.** Every road week offers at least one **kiss you can stop**: a panel six inches from someone's face, and three choices.
  - Lean in: creates a secret.
  - Pull back: trust up with your partner, spark down with the local.
  - "There's someone": sets `told`.

  Telling the truth early never closes the scene. Some locals back off and become friends, some do not care, and some fall harder for the honesty.
- **The partner flies out.**
  - **Invited:** a ticket ($400 to $900 in game). They arrive Friday and stay through race day. Meeting them at arrivals is a promise; miss it and the promise breaks.
  - **A surprise:** rolled when bond is 70+ and either they are anxious with jealousy 40+, or a 15% romantic roll comes up. A text: "Look up." If you are with a fling at that hour, it is a triage scene (scene 7).
- **The other side of distance.** A partner who has never been to a race knows you only through the phone. The first time they see the paddock, they meet everyone who has seen you all season.

### 5.2 The racing

Romance never changes the ski or the physics. It changes money, Clout, sponsors and the story.

| Result | fear | thrill | proud | cold |
|---|---|---|---|---|
| Win | bond +2 (relief) | spark +10 | bond +5 | spark +12 |
| Podium | bond +2 | spark +6 | bond +4 | spark +6 |
| Mid-pack | none | none | bond +1 | spark -4 |
| DNF, no crash | bond +3 (comfort) | none | bond +3 (comfort) | spark -8 |
| Crash, rode on | worry +15 | spark +5 | bond +2 | none |
| Hard crash (two or more falls, or a DNF from a crash) | worry +25, **a call** | spark +8 if you are all right | bond +6, **comes to the med tent** | spark -10 |
| You beat a rival they like | jealousy +5 | spark +4 | none | spark +6 |

- **A kiss for luck.** Before the main event, whoever in the paddock has the highest spark may come to the start pontoon. You can take it, wave them off, or kiss them in front of everyone, which posts to Clout.
- **The podium.** You choose who comes up (scene 5). It posts to Clout automatically, so everyone else with a claim on you gets the photo.
- **The med tent** after a hard crash. Whoever has the highest bond plus spark among those present arrives first. A Miami partner calls on video (scene 6).
- **The adrenaline window** (`adr`): spark gains are x1.5 for 6 hours after a race or a chase, and some beats are offered only then. This dramatizes Dutton and Aron's shaky-bridge study, where arousal from fear was mistaken for attraction. The study assumed the arousal rather than measuring it, so treat it as a design idea, not settled science.
- **Rivals on the water.** Beating Sloane raises her spark. Putting her into the wall raises her spark and costs bond. Losing to the factory charmer while your partner watches from his team's tent costs you with a cold partner.
- **Every result gets lines.** A `react` section per person holds lines for win, podium, mid-pack, DNF and crash, chosen by conditions the way greetings are now.

### 5.3 The crime story

**A lover in danger.** It always follows from your own choices: heat, debts, a betrayal. It is never automatic. An early Baldur's Gate 3 plan had a villain always kidnap whoever you romanced, and players disliked it.

- Vidal uses your partner as leverage: "Throw the final, or run the load." Your partner may not know.
- Their apartment is tossed. A car follows them. On the darkest path, they are taken, and the rescue is a run with them on speakerphone (scene 10).
- They are stopped holding your bag, and the interrogation room choice is who takes the fall.
- **A partner never dies by default.** At most it sits at the end of a dark path the player walked on purpose (Dustin's call). Partners also get to save you sometimes.

**A lover who is the danger.**

- **Celia, the agent.** Walk away, work with her (an informant path: heat falls, risk from Vidal rises), or tell Vidal (she is in danger, and you put her there).
- **Ximena, the boss's sister.** Exposure is lethal, so her secrets carry the highest weight in the game.
- **Luca, the launderer.** He wants your trailer to carry things between race towns.
- **The road-town courier.** A fling has been using your trailer, and you find out at a checkpoint (scene 19).

**Partner as accomplice, or as the law.** A partner with high trust can be asked in: a passenger on your ski in a getaway (big spark), shared heat, shared risk of jail. Dani's brother is a cop. Celia is a fed. The law can come from inside your relationships.

**Trust decides the climax** (the Mass Effect 2 loyalty lesson). In the crime climax, everyone with a claim on you is checked:

- High trust comes through: an alibi, a warning, a boat waiting with the engine running.
- Low trust may flip or testify.

**The plot can end a romance** (Cassandra in Dragon Age: Inquisition). Celia's case closes and she is transferred. Vidal sends Ximena abroad. Dani makes lieutenant on the condition that she is not seen with you.

---

## 6. Jealousy, exclusivity and getting caught

### 6.1 Claims

A person has a claim on you when they are Seeing (2), Together (3) or All in (5), or a Fling (6) whom you told "there's nobody". Only people with a claim, or a crush (spark 50+), feel jealousy.

### 6.2 Jealousy

| What raises it | Amount (x their style) |
|---|---|
| They see you with someone | +35 |
| A friend tells them (the `TIES` weight x 20) | +8 to +20 |
| A posted clip with someone else in shot | +20 |
| A rival insinuates something | +15 |
| Someone else's text shows on screen during a video call | +25 |
| A missed call or a late reply | +5 |
| Someone flirts with you in front of them | +10 (and spark +3) |

It falls by -5 a day spent together and -3 for each message answered. "You're the one" choices take off 10, but only at trust 50+. Below that they read as lip service and add 5.

| Style | Jealousy gain | At 50 |
|---|---|---|
| secure | x0.7 | A calm question. Forgives a confession more often |
| anxious | x1.5, fades at half speed | Needs more contact; may fly out unannounced; "can I see your phone?" |
| avoidant | x1.0 | Withdraws: bond drops instead of a confrontation; ultimatums push them further away |
| volatile | x1.3 | Confronts you. Making up adds spark +8 |

**Thresholds:**
- **30:** a pointed text
- **50:** the "who's that?" call (volatile: a confrontation)
- **65:** a confrontation beat
- **85:** they act: they show up, ask for your phone, flirt with your rival in front of you, or end it

Jealousy is never written as charming when it controls someone. Checking a phone is played as a failure of trust, never as cute.

### 6.3 Exclusivity: "the talk"

Scene 13 asks the question outright: "Are we exclusive, or am I something you come home to?"

- "Just you" sets `excl` and moves to Together.
- "Let's say what we are out loud" proposes an agreement, offered only to `open` characters.
- "I don't know what I'll be in a week" is honest. Trust goes up, spark goes down, and the state stays at Seeing.
- You can also tell them about the last road town now, which is the cheapest confession there is.

They set terms too (2.5). Persona's rank 9 and the Witcher's "I love you" lines show that one clear line, chosen on purpose, carries more weight than any meter.

### 6.4 The paper trail (replaces the random "caught" roll)

Today a random 25% roll each day while you date two people can end both. Replace it with **secrets**:

`S.sec = [{k, o, w, kind, day, src}]`: a secret about k (whom you were with), kept from o, with weight w. `kind` is `love` or `crime`, because lying to Dani about Vidal is a secret too. The new effect `secret: [o, w]` creates one. `o` can be `"*"`, meaning everyone who has a claim on you.

Each morning every open secret leaks with a chance of `w/100 x (0.05 + sources)`, capped at 40%:

| Source | Adds | How it leaks |
|---|---|---|
| A friend in common (a `TIES` link between k and o) | +0.5 a link: high in Miami, about 0 in a road town | "Rosa's cousin saw you" |
| A posted clip with k in it | +0.8 for 3 days | Your partner screenshots it |
| A rival who knows | +0.5, doubled on a race day you beat them | A text from an unknown number |
| The fling, if it ended badly or they are jealous | +0.6 | They text your partner themselves |
| An anxious partner with jealousy 50+ | no roll: scene 21 instead | You hand the phone over, or you don't |
| Immy has the shot | no roll: she decides, on her bond and trust with you | She buries it, or sells it |

Weight falls 2 a week once the road week is over, unless something stirs it up again. Distance protects you; phones, posts and rivals expose you.

### 6.5 The confrontation

When a secret leaks, or jealousy reaches 65, there is a confrontation scene. Choices:

- **Confess** (`reveal`): trust -10, a small scar (5/5), jealousy +30, and the secret is gone. Secure partners often forgive. Volatile ones throw your phone into the bay and come back the next night.
- **Lie** (`lie`): odds of base 0.3, plus 0.05 per charm level, plus 0.004 per point of trust.
  - If it works, the secret stays and its weight goes up by half: it will be worse later.
  - If it fails, the outcome is one step more severe than the truth would have been.
- **Blame circumstance** ("we'd just won, it meant nothing"): offered only when the secret is a kiss, not a night. Secure partners half accept it.
- **Propose an agreement**: offered only with `open` characters, and never after you have already broken an `excl`.
- **Say nothing and leave**: they decide.

The existing doorway scene, "both of them in the doorway", stays as the worst outcome: two partners who both find out on the same day. Persona 5's Valentine's confrontation is remembered because the game lets you try, then makes it a scene. Here the scene is earned, not rolled.

### 6.6 How bad it is

| Your state with o | Found out | Confessed first |
|---|---|---|
| Seeing (2) | "We never said exclusive." Jealousy +20, bond -5, no scar unless they had asked | Jealousy +10, and often respect |
| Together (3) | Scar 30/20, then a break (8) or an ex (4), depending on style | Scar 10/5, then a break or a hard night |
| All in (5) | Scar 45/30. They move out | Scar 20/10, then a break. They decide at the next homecoming |
| Fling you lied to (6) | Heartbreak ending, plus a text to your partner | They end the week early, or shrug |

### 6.7 They can stray too

Partners are people. If you answered under half their messages two weeks running, their spark with you is under 30, and someone is working on them (Mateo, an ex, a local), they may start a secret of their own. You find out through Immy, a friend or a clip, and you get the same choices they would have had: forgive, end it, or fight for it. It always grows out of neglect, never out of a dice roll.

### 6.8 Agreements (optional; Dustin's call)

An adult couple can agree that what happens on the road stays on the road. Only an `open`, secure character can propose it. Secrets with road-town people stop being secrets, and jealousy rises at half rate. It still breaks if it is someone in Miami, any traveller, or anyone you bring home. Leave it out if it does not suit the game.

### 6.9 Ultimatums

`ult: [demand, days]`. At most two per person per season.

| Demand | From | Met | Not met |
|---|---|---|---|
| "Stop running for Vidal" (heat under 20 and no new crime flags by the due date) | fear or secure | bond +10, trust +10, up a state | a break or an ex |
| "Skip round N: my sister's wedding" | anyone All in | trust +15, and **you forfeit the round** | scar 20, a break |
| "Her or me" | jealousy 85 | the other becomes an ex | they become an ex |
| "After Havasu, you stop racing" | Dani | Sets the epilogue: she is in the stands at the finale | She watches the finale alone on TV |
| "Move in or move on" | Together for 3+ rounds | All in | an ex |

---

## 7. Texts and calls as cutscenes

The phone is the romance's main stage between scenes. It learns from two lessons. Mystic Messenger's calls felt like real life, but critics called them intrusive. GTA IV's nagging calls became a joke.

| Channel | How it plays |
|---|---|
| **Text** | The existing `texts`, with choices. One or two per partner on each road day. **They wait in the inbox and never expire**, unless they are tied to a time ("Call me before your moto?" expires at the start) |
| **Photo text** | A picture panel: the bay from her balcony, your hoodie on his chair. It uses the photo pipeline |
| **Voice note** | One panel, one line, one reply. Cheap, frequent and intimate |
| **Call** (new `calls`) | Rings over the screen with their photo: Answer, Decline, or "Can't talk" (a text back). A ten-second countdown, then voicemail you can play later. A setting turns the countdown off |
| **Video call** (`calls` with `vc`) | Full screen: a photo of them at home at night (`v-<k>-<mood>`) in a phone frame, a few panels, then choices. **Your camera is always off**, and they tease you about it ("witness protection"), which fits the rule that the player is never in shot. They fall asleep mid-sentence. Someone knocks on your hotel door |

**Rules**
- Calls ring only at moments the game chooses, in game time. Never in real time, never during a race, a run or another scene, unless that scene was written around the call.
- At most one unprompted call per person per day.
- Declining costs nothing unless you promised to call.
- No push notifications for romance.
- **A call while you are with someone else** is the best tension device a phone game has.
  - Step outside: the fling's jealousy +10.
  - Answer in front of them: the fling learns about your partner, and trust moves either way.
  - Decline: your partner's jealousy +5, and a voicemail you will have to listen to.
- Text threads are kept per person and are evidence. Lines you sent can carry a `risky` mark, and a phone check (scene 21) reads them.

**The bid ledger.** Every message a partner sends is a bid for attention, and answering it is turning toward them. In Gottman's study of newlyweds, couples still married six years later had turned toward bids 86% of the time; those who divorced, 33%. For each partner, each road week, the ledger records messages asked and answered. When the week ends:

| Answered | Effect |
|---|---|
| 80% or more | Bond +4, trust +2, spark +4. Distance helped: in Jiang and Hancock's study, long-distance couples reported more intimacy, through more self-disclosure and idealizing each other |
| 50-80% | No change |
| Under 50% | Bond -6, jealousy +10, a nag |
| Under 30% two weeks running | On a break, or a breakup for avoidant people |

**The contact clock** replaces the away clock. Today being away for 6 days ends a relationship, which would dump every Miami partner on the first road trip. Instead, count days since the last contact. On the road, 3 days without contact brings a nag and 5 brings a breakup *roll* (not a certainty), weighted by style.

**Homecoming.** Each return to Miami queues a homecoming beat for each partner, shaped by the week:
- **Idealized** (you answered nearly everything): they are at arrivals, run the last ten feet, and kiss you there.
- **Strangers** (you answered little): "You look different." Small talk at dinner. A date restarts it.
- **Suspicious** (jealousy 50+): the phone check (scene 21).
- **The idealization gap** (spark well above bond): the first night back is wonderful, and the second morning is a fight about the dishes. Long-distance idealization meets real life.

---

## 8. The epilogue

The epilogue plays after the Havasu weekend and the end of the crime story. Every romance flag the season set is read here, so nothing "remembers" without paying off (the Telltale lesson).

1. **The End of the Dock** (scene 24): the finale choice. One person is waiting at the end of the dock, decided by your choices and the meters. The others are in the crowd, and you see their faces. You can still turn back to someone else: the last chance to change your answer.
2. **Six Months Later** (scene 25): a short party in Miami that you play through, after Baldur's Gate 3's Patch 5 epilogue. Who hosts depends on where you ended up. Everyone still in your story comes: the partner, exes with new people, flings who fly in or send a postcard, the rival, Immy with a print of the photo she never sold. Each is one panel and one choice.
3. **Cards**, one per romance you started, after Fire Emblem's paired endings: a photograph and two lines, varied by final state, trust and crime ending. The one you committed to arrives, like the partner at the Witcher's vineyard. The one who got away is shown too, like Mary at Arthur's grave in Red Dead Redemption 2: celebrating, or grieving.

**The crime ending changes the frame:**
- **Free in Miami:** the party.
- **In prison:** visiting day. Who comes, and who doesn't, is the ending.
- **Gone:** a beach somewhere else, and whoever came with you.
- **The worst endings** (if the crime story allows them): who comes down to the water.

**Alone is a real ending**, written warm: a sunrise ride, Jonah with two coffees, a postcard from a fling.

**Keepsakes** (a hose clamp, a key, a hoodie) sit on a shelf in You for the whole season and appear in the epilogue.

---

## 9. Twenty-five scenes

Each scene gives: where, who and what unlocks it; what happens; the choices and their effects; and where it cuts. A ♥ marks a romantic choice. Every scene also has a choice without one. Keys marked new are in section 11.

**1. Stiltsville.** Biscayne Bay at night. Dani. *Unlock* `{"rom":[1,2],"sp":40,"h":[20,2]}`.
- Engines off among the stilt houses, lightning far out over the water. She tells you about the rider she pulled from the bay last spring who didn't make it.
- *Choices:*
  - "I'll stop before you ever have to pull me out." `{"t":6,"flag":"dani_promise"}`. A later hard crash plays "You promised."
  - "I can't promise that." `{"t":4,"sp":6,"wo":5}`. This is the honest tone, which she loves.
  - ♥ Kiss her instead of answering. `{"sp":12,"t":-2,"rom":2}`. She kisses back, then: "You didn't answer."
- *Cut:* the POV kiss, black, then dawn at the dock with her helmet hooked on your handlebar.

**2. The Fuel Dock, 2 a.m.** A road town, days 1-2. A local (the dare). *Unlock* `{"rnd":"<town>","wkd":[1,2],"notseen":"<id>"}`.
- She is sitting on your trailer fender eating your trail mix. She fixes your sweating fuel line with a hose clamp and a hair tie, then points at a buoy blinking a mile out: "My dad's old ski against your fancy one. Lights off. Loser buys breakfast."
- *Choices:*
  - Race her (odds on driving). Win: `{"b":6,"sp":14,"adr":1,"mem":"Beat her to the buoy with no lights"}`. Lose: `{"b":4,"sp":10,"adr":1}`, and "Breakfast's on you. Six. I eat a lot."
  - "Is there someone back home?" Tell her (only with a claim at home): `{"t":8,"sp":-4,"told":1}`. "Okay. Then it's just breakfast." She doesn't sound sure, and neither are you.
  - "Not tonight." She tosses you the trail mix: "It's yours anyway."

**3. Room 412.** Hotel hallway, race night. Sloane. *Unlock* `{"road":true,"res":{"beat":"sloane"},"adr":true}`.
- She bangs on your door about the pass in turn three. The argument backs you both down the hallway until you are a foot apart and neither of you is talking.
- *Choices:*
  - ♥ Kiss her. `{"sp":20,"rom":2,"hid":1,"secret":["*",35]}`. Then a second threshold: her room or not. Below spark 60 she says, "Not tonight. Don't make it weird on the water."
  - "Get out of my hallway." `{"sp":8,"b":-2}`. The rivalry stays hot.
  - Record her admitting her intake is illegal. `{"flag":"sloane_tape","t":-10}`. Her romance is closed while you hold the tape (section 10).
- *Cut:* her hand flat on the door frame, the door closing, black. In the morning she is gone, and so is your team cap.

**4. Video Call, 1:12 a.m.** A hotel on a road week. A Miami partner, and a fling in town. *Unlock* `{"road":true,"romany":[3,5]}` plus a fling at state 6 who is `here`.
- Dani is falling asleep on video, telling you about her shift. There is a knock. Through the peephole: the fling, holding two coffees.
- *Choices:*
  - Say goodnight to Dani and open the door. `{"secret":["dani",30]}`.
  - Keep talking and let it knock. The fling: `{"jl":15,"sp":-5}`. Dani: `{"b":4}`.
  - Turn the phone around and open the door with Dani still on the call. `reveal`, and a three-way scene in which everyone finds out at once.
- *Cut:* none. The knock is the scene.

**5. Champagne.** The podium. *Unlock* `{"res":{"px":3}}` with two or more people who have a claim and are `here`.
- A partner who flew in is at the left rail, the fling at the right. The announcer hands you the bottle.
- *Choices:*
  - ♥ Pull your partner up and kiss them. `{"b":8,"sp":8,"post":1}`. The fling: jealousy +25, and the week heads for heartbreak.
  - ♥ Pull the fling up. The post goes out, and your partner sees it from the stands. A confrontation tonight.
  - Spray the crowd and go to nobody. `{"rep":3}`, and jealousy +10 for both. Safe, and a little cowardly.

**6. Med Tent.** After a hard crash. *Unlock* `{"res":{"fall":2}}`.
- An ice pack and a cut eyebrow. Jonah is arguing with the medic. Your phone lights up: Dani on video. She has seen the replay.
- *Choices:*
  - Answer and let her yell. `{"wo":15,"b":4,"t":3}`.
  - Let Jonah answer. Jonah: `{"sp":15}`, the first time it has moved ("He held the phone like it was you"). Dani: jealousy +5.
  - Decline and text "I'm fine." Dani: `{"wo":20,"t":-4}`. This seeds an ultimatum.

**7. Look Up.** Friday night of a road week, a bar. Malik, and Tessa. *Unlock* `EV.surprise`.
- A text: "Look up." Malik is in the doorway with flowers. You are in a booth with Tessa.
- *Choices:*
  - Introduce her as "Cole's team boss" (charm odds). Win: he buys a round. Lose: jealousy +35. It is true, but if you have a secret with her it is not the whole truth.
  - Go to him and leave without explaining. Tessa: `{"jl":20}`.
  - Tell him the truth on the sidewalk. `reveal`, `{"t":-10}`, and the hardest, best conversation of the season.

**8. No Phones.** A yacht in Biscayne Bay. Ximena. *Unlock* `{"st":1,"sp":30}`.
- Her party. She drops your phone in the ice bucket: "Now nobody can find you." Then a tender pulls alongside with her brother aboard.
- *Choices:*
  - Hide in the wheelhouse. `{"sp":10,"flag":"xi_lied"}`. She lies to him for you, and now you owe her.
  - Meet Vidal face to face. `{"heat":5,"flag":"vidal_met"}`. He likes you, which is worse.
  - ♥ Take her off the stern on the tender's ski. `{"sp":15,"adr":1}`. She laughs all the way to the dock.
- *Cut:* sunset on the stern, her head on your shoulder, black. In the morning your phone is at your door, dried out in a box of rice, with a note in her handwriting.

**9. Rain on the Rickenbacker.** Celia's car on the causeway. *Unlock* `{"flag":"celia_clue3"}`, or late in the season.
- The wipers are going. She shows you a badge, and a photo of you at Vidal's marina. "I'm not sorry I lied. I'm sorry it was you."
- *Choices:*
  - Get out of the car in the rain. `{"rom":4,"scar":[30,20]}`.
  - "What do you need?" The informant path: `{"heat":-20,"flag":"celia_ci","t":10,"hid":1}`. The romance is now hidden from both sides.
  - Tell Vidal. `{"flag":"celia_burned"}`. She is in danger, and you did it (a dark path).
- *Cut:* none. The rain does the work.

**10. Speakerphone.** The bay at night. *Unlock* only on a dark path you walked: `{"flag":"vidal_leverage"}`, set by your debts or a betrayal.
- Vidal has your partner. Run a load across the bay against the clock. They are on speaker the whole way, steady, reading your distance off the tracker.
- It plays as a run: `HS.open({mode:'run', run:{type:'drop', ...}})`.
- *Win:* the embrace on the dock. `{"b":15,"sp":15,"t":10,"wo":30}`.
- *Lose:* they got themselves out. "I didn't need you to save me. I needed you not to put me here." `{"t":-15}`, and an ultimatum.

**11. Last Night in Town.** A rooftop or a pier, the fling's goodbye. *Unlock* `{"rom":6,"wkd":[7,8]}`.
- The town's lights and a borrowed bottle. "Don't ask me to come."
- *Choices:*
  - ♥ Ask anyway, with odds on bond. Win: `{"trav":1,"rom":2}`, and next round they are in the paddock with a pass from Immy. Lose: "Ask me at Havasu." `{"rom":7,"flag":"hv_<k>"}`.
  - Let go. `{"rom":0,"keep":"<keepsake>","flag":"<k>_memory"}`.
  - "Havasu. If you're there, you're there." `{"rom":7,"flag":"hv_<k>"}`.
- *Cut:* the last kiss, black, then a morning panel: the empty rooftop and two cups.

**12. Sunday at Abuela's.** Dominoes in a Little Havana park, then lunch. Dani. *Unlock* `{"rom":3,"b":65}`.
- Meeting the family. Her grandmother asks what a racer earns. Her brother, a cop, asks about the man with the yacht you have been seen with.
- *Choices:*
  - Win at dominoes (odds). `{"bk":{"abuela":6}}`.
  - Lose on purpose. Her grandmother sees it, and approves twice as much.
  - The brother's question:
    - Tell the truth. `{"t":6,"wo":10}`.
    - Lie. `{"lie":1,"secret":["dani",20]}`, a crime secret.

**13. What Are We.** Her balcony, the night before you fly out. Any lead. *Unlock* the talk gate.
- "Are we exclusive, or am I something you come home to?"
- *Choices:*
  - ♥ "Just you." `{"rom":3,"excl":1}`. The lock-in. She names her terms: `{"promise":"call_after_race"}`.
  - "Let's say what we are, out loud." Offered only with `open` characters: `{"rom":3,"open":1}`.
  - "I don't know what I'll be in a week." `{"t":6,"sp":-6}`. Honest; the state stays at Seeing.
  - Tell her about the last road town. `reveal`, early, which costs less and builds trust.

**14. Gate 22.** The airport, the day an ultimatum is due. Malik. *Unlock* `{"ult":"skip","ultdue":true}`.
- At the security line: "If you get on that plane, don't call me from it."
- *Choices:*
  - Skip the round. `{"skip":1}`. A real loss of points, on the path to All in.
  - Get on the plane. `{"rom":8}`, or an ex if he is anxious and the ledger was bad.
  - ♥ "Come with me." Only if you can afford a second ticket: `{"fly":"now"}`.

**15. Your Ex, My Rival.** A waterfront gala in Miami. *Unlock* an ex at state 4, and Mateo met.
- Your ex arrives on Mateo's arm. On the dance floor Mateo murmurs that he knows where your trailer sleeps on Thursdays, and you realize you never told him.
- *Choices:*
  - ♥ Cut in on the dance. The ex: `{"sp":12}`. Mateo: jealousy up.
  - Take Mateo outside. A fight, on fight-skill odds.
  - Feed Mateo a false Thursday. `{"flag":"mateo_fed"}`, the start of turning him.

**16. Truth or Dare at the Hauler.** Saturday night in the paddock. The travellers. *Unlock* `{"road":true,"wkd":6}`.
- Twelve racers and a bottle spinning. The cooler stays shut because practice is at seven. The bottle points at Immy: "Kiss whoever you'd pick if nobody was watching."
- *Choices:*
  - ♥ She picks you (her spark 40+). `{"sp":15}`. The phones come out, and the secret starts at weight 40.
  - Take the dare in her place and kiss her on the cheek. `{"b":6}`, and the paddock howls.
  - Pocket the bottle: "Game over, kids." `{"rep":2}`. Sloane: `{"spk":{"sloane":5}}`.

**17. Rain Delay.** A motel lobby on a weather hold. Sloane. *Unlock* `{"flag":"sloane_dropped"}`.
- Her sponsor dropped her by email an hour ago. Vending-machine dinner on the lobby carpet, with the TV on mute.
- *Choices:*
  - Listen. `{"b":10,"t":6}`.
  - Offer to have Jonah look at her pump. `{"t":10,"bk":{"jonah":-2}}`. Jonah grumbles.
  - ♥ Kiss her. "Not like this. Not tonight." `{"t":4}`. The next night she knocks.
- *Cut:* on the second night only: the hallway, black.

**18. Keys on the Start Line.** Race morning. A partner who flew in. *Unlock* `{"rom":3,"b":80,"t":70,"here":true}`.
- They press a key into your glove and walk away before you can say anything. You hold it through the start.
- *After the race:*
  - ♥ Put it on your chain. `{"rom":5,"keep":"Their key"}`.
  - "Not yet." `{"t":-4,"sp":-4}`. They will ask again at Havasu.
  - If you lost it in a crash: a search in the shallows at dusk, flashlights, both of you. Find it (odds): `{"sp":15,"rom":5}`.

**19. The Dog.** A checkpoint on the drive to the next round. A courier fling. *Unlock* `{"flag":"courier_<k>"}`.
- A sniffer dog circles your trailer. The fling, in the passenger seat, goes very still.
- *Choices:*
  - Take the fall. `{"heat":20,"b":20}`. They owe you everything.
  - Give them up. `{"heat":-10,"rom":4,"rep":-5}`.
  - Run. A getaway; big spark if you make it.

**20. Two Coffees.** The morning after any overnight. A kitchen or a balcony. *Unlock* follows every `night` panel, written per person.
- Two coffees, their shirt on your chair, your phone face down and buzzing. Each person's morning reveals one thing: a scar story, a fear, their ambition, a photo on the fridge.
- *Choices* (per person):
  - Stay for breakfast. Bond up, and you miss the riders' meeting (a fine).
  - Turn the phone over. Whose call is it?
  - ♥ Ask about the photo on the fridge. This opens their arc.

**21. Can I See Your Phone?** A homecoming. *Unlock* `{"jl":50}` with an anxious style, or a leak.
- They hold out their hand.
- *Choices:*
  - Hand it over. Every `risky` line in your threads is read.
    - Clean: `{"t":10}`, and they apologize.
    - Not clean: the matching secret surfaces now.
  - Refuse. `{"jl":15,"t":-5}`. A secure partner respects it: "Okay. Then tell me."
  - Confess first. `reveal`, the cheaper way.

**22. The Hauler in the Storm.** A storm hold at a road round. Jonah. *Unlock* `{"sp":30}` with Jonah (lit by scene 6 or a near miss).
- You and Jonah are sleeping in the hauler, rain hammering the roof. Six seasons together, and the first time neither of you knows what to say.
- *Choices:*
  - ♥ "Jonah." `{"sp":15,"rom":1}`. Friends to lovers.
  - "Tell me about the girl in Tampa." `{"b":6}`. He laughs, and the moment passes.
  - Go to sleep. Nothing changes. "Night, boss."
- *Cut* (after the kiss): the hauler's dome light clicks off, black. In the morning he has already changed your plugs and won't meet your eye.

**23. Second Chance.** The shuttered marine stadium on the bay, its grandstand covered in graffiti. Luca, your ex. *Unlock* `{"rom":4,"day":3}` (the season opens with him as an ex).
- He left when you were losing. He came back when you started winning. He is also on Vidal's books.
- *Choices:*
  - ♥ "Why now?" An honest answer opens the second-chance arc: `{"flag":"luca_rebuild"}`. Trust has to be rebuilt first.
  - Walk away. `{"sp":-10}`. He will try again at the gala.
  - "Prove it." He asks for a favor back: something in your trailer to the next round. `{"flag":"luca_favor","secret":["*",15]}`, a crime secret.

**24. The End of the Dock.** Lake Havasu, after the last moto. *Unlock* `{"rounds":9}`.
- Everyone still in your story is there: the Far people who promised Havasu, the follower, the Miami partner, and the rival who is still a rival. One of them is waiting at the end of the dock.
- *Choices:* walk to them, or turn back to someone else.
- *Cut:* the last POV kiss of the season, black, then the epilogue.

**25. Six Months Later.** Miami: a party, a visiting room or a far beach, depending on the crime ending.
- One panel and one choice with each person still in your story, then the cards (section 8).
- The last panel is the morning after the party: two coffees, or one, and the bay.

---

## 10. The writers' content line

**In:**
- Attraction, flirting, sharp innuendo, tension, longing and jealousy.
- Kisses, including passionate ones, and embraces.
- Waking up in their shirt, fully dressed. The morning after.
- Infidelity, breakups, exes, affairs with married adults.
- Danger shared, and partners at risk in the crime story.

**Out:**
- **No explicit sexual content in words or pictures.** No anatomy, no description of sex acts. Undressing goes no further than "her jacket on the floor."
- **No nudity, no lingerie, no sexualized framing**, and no bed as the subject of a shot.
- **No minors, and nothing that reads young.** Everyone is an adult. Anyone romanceable is 25 or older, with their age in `cast.json` and in every photo prompt. No school settings or youthful descriptions in a romantic context.
- **No coercion.** No sex or romance as payment, leverage or a debt. No sexualized threat anywhere, including the crime story. No romance progresses while one person holds leverage over the other (the Sloane tape in scene 3).
- **No progress with anyone drunk or high.** A kiss or a night never happens when either person is impaired. The existing line, "I'm not going home with anybody tonight," is the right instinct.
- **No romanticized abuse.** Jealousy can be messy and loud. It is never stalking, violence or control played as love.
- **No real people.** No real racer is romanceable or appears in a romance scene. The player is "you".
- **No GTA VI overlap.** No names, couple framing or Vice City imagery from it. Real Miami places are fine as public settings. Real businesses are never named.

**The cut, in four panels:**
1. **The threshold is a choice.** Before any kiss or night, the player leans in, stops, or says the true thing first. Characters can say no and mean it.
2. **The POV kiss.** Their face close to the lens, eyes closing, leaning in.
3. **The detail.** A hand on a door frame, a key turning, a phone face down and buzzing, the bay lights going out.
4. **Black, one line of text, then morning.** Two coffees, a note on the pillow, six missed calls from Miami.

**Photographs** (rules to add to the panel prompts in `netlify/lib/art.mts`):
- Glamorous, romantic and cinematic: golden hour, rain, rooftops, boats, faces close.
- Fully clothed; never sexualized; every person clearly an adult, with ages stated.
- Kiss panels show faces and shoulders.
- Morning-after panels show both people dressed: in a kitchen, on a balcony, on a dock.
- Nobody stands where the camera is.
- Review every romance prompt against OpenAI's usage policies before it is sent (CLAUDE.md requires this), and against Apple's guideline 1.1.4, which bars explicit sexual material "intended to stimulate erotic rather than aesthetic or emotional feelings". A cut to black stays on the emotional side. The game's rating will likely be 18+, set by the crime, drugs and gambling more than by the romance.

**Live lines** (`talk.mts`): pass the state, spark and jealousy, so replies flirt or bristle in character. Add to the prompt: "Romance and flirting are welcome. Kisses and implication are fine. Anything further cuts away." It still follows Anthropic's usage policy.

**Money:** no romance scene, choice or character is ever sold.

---

## 11. What the engine needs

What exists (from `whenOk` and `fxDo` in `src/city/folk.js`):

- **Conditions:** `st`, `stx`, `b`, `bx`, `t`, `tx`, `rom`, `know`, `mood`, `day`, `dayx`, `h`, `at`, `heat`, `heatx`, `cash`, `rep`, `repx`, `pmood`, `flag`, `noflag`, `since`, `met`, `notmet`, `with`, `seen`, `notseen`, `q`, `lvl`, `sto`, `stox`, `romo`, `gar`, `car`, `chop`, `piece`, `kowGone`, `dexDead`, `booked`, `nurse`, `dove`, `v`, `pad`, `hap`, `rounds`, `mwins`, `bribes`, `chance`.
- **Effects:** `b`, `t`, `scar`, `bk`, `tk`, `cash`, `heat`, `rep`, `mood`, `en`, `food`, `pmood`, `flag`, `unflag`, `mem`, `memk`, `gossip`, `rom`, `xp`, `log`, `news`, `did`, `meet`, `hrs`/`sleep`.

The keys below are additions. None of them reuses an existing name.

### 11.1 New conditions (`whenOk`)

| Key | True when |
|---|---|
| `sp` / `spx` | Spark with k is at least / at most n |
| `jl` / `jlx` | Jealousy is at least / at most n |
| `wo` / `wox` | Worry is at least / at most n |
| `spo` | `{other: n}`: another person's spark is at least n |
| `jlo` | `{other: n}`: another person's jealousy is at least n |
| `romany` | **Anyone** is in these states ("has a partner") |
| `romn` | The number of people with a claim on you is at least n |
| `claim` | k has a claim on you (true or false) |
| `excl` / `hid` / `open` / `trav` | The modifier is set on k (true or false) |
| `road` | You are on a road week (true or false) |
| `home` | You are in Miami (true or false) |
| `rnd` | The current round's id (a string or a list) |
| `wkd` | The day of the race week, 1-8 (a number, list or range) |
| `here` | k is in the same city as you (flew in, travels with you, or lives there) |
| `saw` | k watched the last race in person |
| `adr` | You are inside the adrenaline window |
| `res` | The last race result: `{p, px, dnf, fall, beat, lost}`. `px` means p at most; `beat` and `lost` name a rival you finished ahead of or behind |
| `sec` | There is an open secret about k, at weight n or more |
| `secfrom` | There is an open secret kept from k, at weight n or more |
| `lied` | You have lied to k at least n times |
| `told` | You told k about someone else |
| `bidr` | You answered at least this share of k's messages this week (0-1) |
| `cxa` | At least n days since your last contact with k |
| `ult` | An ultimatum from k is open (`true`, or its demand id) |
| `ultdue` | That ultimatum is due today |
| `style` | k's style is one of these |
| `dz` | k's danger stance is one of these |
| `taken` | k is seeing someone else (an NPC pair, or off-screen) |
| `keep` | You hold this keepsake |
| `promise` | k's standing promise is kept (true) or broken (false) this round |

### 11.2 New effects (`fxDo`)

| Key | Does |
|---|---|
| `sp`, `jl`, `wo` | Change a meter for k (x1.5 for spark in the adrenaline window; jealousy x style) |
| `spk`, `jlk`, `wok` | `{other: n}`: change a meter for someone else |
| `romk` | `{other: state}`: set someone else's state |
| `excl`, `hid`, `open`, `trav` | Set or clear a modifier on k (`trav:1` is "follows you") |
| `secret` | `[o, w, kind?]`: a secret about k, kept from o (or `"*"`, everyone with a claim), with weight w; kind is `love` (the default) or `crime` |
| `reveal` | Confess every secret about k (or `{o}`: those kept from o). Runs the confession costs in 6.5 |
| `leak` | Make a secret surface now, for written exposures |
| `lie` | You lied to k. Adds one, and raises the weight of the matching secret by half |
| `fly` | `"next"` or `"now"`: k flies out. Costs a ticket and queues the arrival as a promise |
| `call` | `[hour, id, vc?]`: queue a call or video call from k |
| `text` | Queue a written text by id |
| `post` | Make a Clout clip with k in shot (needs `w` in `clip()`) |
| `keep` | Add a keepsake |
| `promise` | Set a standing promise from k's terms (e.g. `call_after_race`) |
| `ult` | `[demand, days]`: start an ultimatum |
| `adr` | Open the adrenaline window for 6 hours |
| `skip` | Forfeit the next round, through `HS.skip()` |
| `pair` | `[a, b]`: two other people start seeing each other (sets `taken`) |
| `cx` | Counts as contact with k (resets the contact clock; adds to the ledger) |
| `epi` | Choose the variant of k's epilogue card |

### 11.3 New keys on choices and panels

| Where | Key | Does |
|---|---|---|
| choice | `heart` | Shows a small heart. The checker requires at least one choice without it in the same scene |
| choice | `tone` | One of the six tones. Moves spark by the person's `tones` |
| panel | `night` | Marks the threshold of an overnight. The checker requires a `black` panel and then a morning panel after it |
| panel | `kiss` | Applies the kiss image rules to that panel's prompt |
| panel | `vc` | Draws the video-call frame |
| panel | `ring` | The incoming-call panel, with its countdown |
| text line | `risky` | Read by the phone check |

### 11.4 Data

- **Per person** (`mkp` in city.js): `sp`, `jl`, `wo`, `cx` (the day of last contact), `bid: [asked, answered]`, `lied`, `excl`, `hid`, `open`, `trav`, `prom`, `taken`.
- **The save:** `road`, `rnd`, `wkd`, `adr`, `sec: []`, `ult: []`, `keeps: []`. Following the project's convention, the save key changes rather than the save being migrated.
- **Lines files** gain sections:
  - `calls` (with `vc`)
  - `react` (race results)
  - `home` (homecomings)
  - `morning` (the morning after)
  - `leak` (each person's confrontation variants)
  - `ult` (ultimatum scenes)

  Road-town locals live in `lines/road/<round>.json`. `PLANS` gains entries keyed by round, with the eight existing plans as the fallback.

### 11.5 Code changes

- **`newDay`:**
  - Replace the away clock with the contact clock (section 7).
  - Replace the random caught roll with the paper-trail roll (6.4), and the weekly weight decay.
  - Settle the bid ledger when each road week ends.
  - Spark fading; the `wait` clocks; their own secrets (6.7).
- **`romActs`:**
  - The new gates (2.4).
  - Spark and tone on flirts.
  - `dating()` covers 2, 3, 5 and 6.
- **`EV`:** `surprise`, `leak`, `ult`, `home`, `call` (the ringing dialog), `vcall`.
- **`bridge.js`:** add `ord` (the finishing order, by racer index) and `falls` to the race result. `raceDone` runs the `react` lines for everyone present, and opens the adrenaline window.
- **`clip()` in hustle.js:** add `w`, who is in shot, so a post can leak a secret.
- **`jail()`:** already loops over `dating()`, so it keeps working.

### 11.6 Checker (`tools/lines-check.mjs`)

- Accept the new keys and states, and refuse anything else, as now.
- `age` of 25 or more for every `rom` character.
- A content word list refused in captions and lines.
- After a `night` panel: a black panel, then a morning panel.
- Every scene with a `heart` choice has a choice without one.
- **Every romance flag or memory that is set must be read by some `when` or epilogue card.** The checker warns when one is not, which enforces the Telltale lesson: a reaction that promises to remember has to pay off.

### 11.7 Photos

- Video-call portraits, `v-<k>-<mood>`: the 10 season-long characters x 4 moods = 40.
- Panels, roughly:
  - Miami deep leads: about 90 each
  - Lighter arcs and travellers: about 45-60 each
  - Locals: about 30 each

  That is about 1,100 to 1,200 new pictures, or about 8 days at the current cap of 150 a day. It spends Netlify credits, so it is Dustin's call.

### 11.8 Bots (`test:season`)

Play seasons with a Miami partner and a fling per town, and report breakups, leaks, ultimatums and the states reached. Starting targets:

- Answering 70% or more of messages, with at most one leak, keeps a Miami partner through 9 rounds about 60% of the time.
- A secret of weight 30 leaks within 3 rounds about half the time.
- A fling can reach its big night with the race still on day 7.
- No partner ever leaves without a scene.

---

## 12. Decisions for Dustin

1. **Open romance for every player** (recommended), or tied to the player's gender?
2. **More than one partner at once:** allowed with consequences (recommended), or blocked?
3. **Agreements** (6.8): in or out?
4. **Can a partner die?** Recommended: never by default; at most at the end of a dark path the player chose.
5. **Real people:** confirm that no real racer is ever romanceable, and that romance scenes say "you".
6. **Photo budget:** about 1,100 or more new pictures.
7. **Rating:** plan for 18+.
8. **Names:** every name here is a placeholder.

---

## Sources

**Games and players**
- Romance as a commodity: [Kotaku](https://kotaku.com/sex-as-a-commodity-women-as-achievements-5348445) · [The Escapist, "The BioWare Romance Trap"](https://escapistmagazine.com/the-bioware-romance-trap)
- Veilguard: [OpenCritic/TheGamer](https://opencritic.com/news/9060/dragon-age-the-veilguard-players-think-the-romances-have-no-substance-) · [GamesRadar](https://gamesradar.com/games/dragon-age/dragon-age-the-veilguard-romances-feel-like-a-step-back-from-inquisition-despite-the-success-of-baldurs-gate-3) · [PC Gamer: won't wait around](https://pcgamer.com/games/rpg/dragon-age-the-veilguard-s-romanceable-companions-won-t-just-wait-around-for-you-to-woo-them-also-they-re-all-canonically-pansexual)
- Dragon Age II friendship and rivalry: [Destructoid](https://www.destructoid.com/keep-your-friends-close-character-interaction-in-dragon-age-ii/) · Inquisition: [TheGamer](https://www.thegamer.com/dragon-age-inquisition-romance/)
- Baldur's Gate 3: [PC Gamer: sex is not the goal](https://www.pcgamer.com/baldurs-gate-3s-lead-writer-on-romances-sex-is-not-the-goal-its-just-sex) · [PC Gamer: the kidnap plan](https://www.pcgamer.com/a-villain-in-baldurs-gate-3-was-originally-guaranteed-to-kidnap-whoever-you-romanced-which-wasnt-very-popular) · [VideoGamer: accidental romance](https://www.videogamer.com/news/baldurs-gate-3-accidental-relationships/) · [GamesRadar: the epilogue](https://www.gamesradar.com/the-new-baldurs-gate-3-epilogue-has-some-of-the-most-complex-writing-in-the-game-with-nearly-3600-lines-in-its-final-goodbye)
- Mass Effect: [Wikipedia: Suicide Mission](https://en.wikipedia.org/wiki/Suicide_Mission_(Mass_Effect_2)) · [Screen Rant: Ashley](https://screenrant.com/mass-effect-3-ashley-williams-romance-guide/) · [GamePressure: Andromeda](https://www.gamepressure.com/masseffectandromeda/5-tips-about-romancing/za98fc)
- Persona 5: [TheGamer: romance](https://www.thegamer.com/persona-5-royal-romance-options-p5r-romance-guide/) · [TheGamer: Valentine's](https://www.thegamer.com/persona-5-royal-cut-valentines-day-harem-scene-bad-ending/)
- Fire Emblem endings: [Fire Emblem Wiki](https://www.fireemblemwiki.org/wiki/Multiple_endings) · The Witcher 3: [Game8](https://game8.co/games/Witcher3/archives/281343) · [GamePressure](https://www.gamepressure.com/thewitcher3bloodandwine/important-information-about-endings/z28f13)
- Cyberpunk 2077: [Kotaku: 2.1 hangouts](https://kotaku.com/cyberpunk-2077-romance-2-1-update-kerry-judy-panam-1851078052) · Red Dead Redemption 2: [Red Dead Wiki](https://reddead.fandom.com/wiki/Arthur_Morgan/Relationships)
- GTA: [GTABoom: the Edge interview on GTA VI](https://www.gtaboom.com/edge-interview-breaks-down-how-the-gta-6-romance-works-f036) · [SVG: GTA VI review](https://www.svg.com/2320008/gta-6-review/) · [The Xbox Hub: GTA IV bowling](https://www.thexboxhub.com/looking-back-at-10-years-of-gta-iv-do-you-want-to-go-bowling/)
- Stardew Valley: [forums](https://forums.stardewvalley.net/threads/the-problems-with-the-romance-system.51412/latest) · The Sims 4: [PC Gamer: jealousy settings](https://www.pcgamer.com/games/the-sims/the-sims-4-latest-patch-notes-open-the-doors-to-polyamorous-relationships-and-a-life-free-of-jealousy)
- Mystic Messenger: [Vice](https://www.vice.com/en/article/mystic-messenger-review) · [Medium critique](https://medium.com/the-history-philosophy-and-ethics-of-design/simulating-emotional-connection-mystic-messenger-critique-a75f8fe46f7a) · Love and Deepspace: [Automaton](https://automaton-media.com/en/column/love-and-deepspace-is-designed-to-make-players-love-themselves-and-the-male-lead-more-producer-explains-the-romance-sims-unorthodox-design-choices-and-r/)
- Choices: [App Store reviews](https://apps.apple.com/app/id1071310449) · Love Island: The Game: [Pocket Gamer](https://www.pocketgamer.com/love-island-the-game/double-trouble-season) · Casa Amor: [USA Network](https://www.usanetwork.com/usa-insider/love-island-usa-what-is-casa-amor)
- Hades: [ScreenHub: Greg Kasavin](https://www.screenhub.com.au/news-article/features/digital/jini-maxwell/hades-greg-kasavin-breaks-down-supergiants-unique-approach-to-narrative-262459) · Telltale: [Game Informer](https://www.gameinformer.com/b/features/archive/2015/02/03/why-your-choices-dont-matter-in-telltale-games.aspx)

**Design writing**
- [David Gaider (PC Gamer)](https://pcgamer.com/dragon-age-lead-writer-on-romances-too-many-options-would-lend-itself-towards-their-objectification)
- [Chris Dahlen, rivalry and respect (Game Developer)](https://gamedeveloper.com/design/using-rivalry-and-respect-to-push-video-game-romances-forward)
- [Sande Chen, The Love Triangle](https://gamedeveloper.com/design/the-love-triangle)
- [Alexander Freed](https://www.alexanderfreed.com/2016/08/05/writing-romance-in-non-romance-games-branching-romances/)
- Romancing the Beat: [Plottr](https://plottr.com/romancing-the-beat-template/)
- Dark moment and grand gesture: [Writing Workshops](https://writingworkshops.com/en-ca/blogs/news/romance-novel-structure-guide) · [Meeghan Reads](https://meeghanreads.com/why-third-act-breakups-can-fail-in-romance/) · [Book Riot](https://bookriot.com/?p=556156)
- [Elan Ruskin, dynamic dialog (Valve)](https://cdn.fastly.steamstatic.com/apps/valve/2012/GDC2012_Ruskin_Elan_DynamicDialog.pdf) · [Emily Short, storylets](https://emshort.blog/2019/11/29/storylets-you-want-them/)

**Readers and relationships**
- Tropes readers want: [ThriftBooks / Talker Research survey](https://www.thriftbooks.com/blog/romance-revealed-survey-infographic) · [Talker Research](https://talkerresearch.com/study-reveals-men-bigger-fans-of-romance-than-women/) · [Harlequin's Love Lowdown (Culturess)](https://culturess.com/2023/08/30/see-love-lowdown-study-harlequin-interview-stacy-boyd)
- [Sternberg's triangular theory of love](https://en.wikipedia.org/wiki/Triangular_theory_of_love)
- [Gottman: turning toward bids](https://www.gottman.com/blog/turn-toward-instead-of-away/)
- [Jiang and Hancock 2013, long-distance intimacy](https://sml.stanford.edu/publications/2013/absence-makes-communication-grow-fonder-geographic-separation-interpersonal-media)
- Misattribution of arousal: [Wikipedia](https://en.wikipedia.org/wiki/Misattribution_of_arousal) · [Scientific American](https://www.scientificamerican.com/blog/psysociety/fear-and-love-on-a-shaky-bridge/)

**Platform**
- [Apple App Review Guidelines, 1.1.4](https://developer.apple.com/app-store/review/guidelines/) · [Apple age ratings](https://developer.apple.com/help/app-store-connect/reference/age-ratings)

---

## What this rests on

- **The research was done by web search.** The source sessions could not open full pages on pcgamer.com, kotaku.com, gamedeveloper.com and some blogs, so several quotes come from search excerpts and headlines.
- **Some game details come from fan wikis and guides**, and sources conflict on them: Persona 5 Royal's penalties, the Witcher's "both" ending, GTA VI's breakup rules.
- **The reader-trope survey numbers come from press coverage** of a ThriftBooks / Talker Research poll. Its date is reported as both January 2024 and January 2025.
- **The engine vocabulary was read from `src/city/folk.js`** on branch `city-v3-a99k5y` on December 1, 2026. That branch's latest commits replace the original city with a Las Vegas edition while CLAUDE.md still describes the New Orleans city, so confirm the engine's current shape before building.
- **Nothing here has been played.** Every threshold and percentage is a first guess for the season bots to tune.
