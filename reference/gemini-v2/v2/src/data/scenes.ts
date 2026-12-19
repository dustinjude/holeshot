import type { StoryScene } from "../types";

// Mature, alluring, high-stakes interactive Miami story scenes with real branching consequences
export const STORY_SCENES: StoryScene[] = [
  {
    id: "scene_marlo_chart",
    npcId: "marlo",
    title: "The Chart Table",
    kicker: "STAR ISLAND · THE LANTERN AFT DECK",
    location: "The Lantern Mega-Yacht",
    prose:
      "The aft Jacuzzi hums behind you, throwing turquoise ripples up Marlo's white officer shirt. Inside the open bridge hatch, you spot your old sun-bleached #01 helmet sticker tucked beneath the glass chart table—right next to a leather-bound guest ledger with Boyd's name underlined twice.",
    quote:
      "Copy. You weren't supposed to see the table. Two seasons ago you asked me to throw away my ticket for a ski that couldn't finish a moto. Tell me what you're actually here for tonight.",
    choices: [
      {
        label: "Pull Marlo toward the steaming Jacuzzi",
        tag: "+22 SPARK · REIGNITE EX",
        style: "rom",
        outcome:
          "Marlo exhales—half laugh, half surrender—and slides the aviators onto the onyx bar. 'Twenty minutes before Vos's tender comes back. Don't waste them.'",
        sparkDelta: 22,
        bondDelta: 14,
        trustDelta: 10,
        repDelta: 45,
        followUp: "date_yacht"
      },
      {
        label: "Snap Boyd's guest log for leverage",
        tag: "+$2,200 INTEL · +1★ HEAT",
        style: "hot",
        outcome:
          "Marlo catches your wrist, eyes sharp, then lets go. 'Careful—that ledger buys you two grand in silence or a midnight chase past Stiltsville.'",
        cashDelta: 2200,
        repDelta: 65,
        trustDelta: 8,
        heatDelta: 1,
        followUp: "talk"
      },
      {
        label: "Prove it on the water — 1,000-ft Drag Strip",
        tag: "LAUNCH DRAG RACE · $2,500",
        style: "go",
        outcome:
          "A slow, earned smile crosses Marlo's face. 'Take my tender out to the buoys. Let's see if your reaction time is still worth risking a career over.'",
        bondDelta: 10,
        sparkDelta: 10,
        followUp: "drag",
        followUpStake: 2500
      }
    ]
  },
  {
    id: "scene_camille_rib",
    npcId: "camille",
    title: "Taped Ribs at Sunset",
    kicker: "BAYFRONT MARINA · NORTHWAKE SLIP",
    location: "Bayfront Marina",
    prose:
      "You catch World Champ Camille #11 tightening athletic tape across her lower back behind the Northwake canopy, wincing for half a beat before snapping her race vest shut. Marisa is twenty yards away watching a stopwatch, completely blind to it.",
    quote:
      "Say one word to Marisa and I'll put your bow into buoy three in front of the whole broadcast. You want my crown? Earn it on the water—not in the paddock.",
    choices: [
      {
        label: "Keep her secret — step closer instead",
        tag: "+18 SPARK · +16 TRUST",
        style: "rom",
        outcome:
          "Camille holds your stare a beat too long, guarded tension shifting into something far hotter. 'Didn't peg you for honorable. Buy me a drink after the heat and we'll see.'",
        sparkDelta: 18,
        trustDelta: 16,
        bondDelta: 12,
        grudgeDelta: -10,
        followUp: "talk"
      },
      {
        label: "Put $3,500 cash on a no-cameras Grudge Heat",
        tag: "⚡ GRUDGE RACE · $3,500",
        style: "hot",
        outcome:
          "Camille's eyes flash. 'Finally someone on this pier with real nerve. Drop your ski—two laps, winner takes every dollar.'",
        grudgeDelta: 14,
        repDelta: 55,
        followUp: "grudge",
        followUpStake: 3500
      },
      {
        label: "Challenge her on the 1,000-ft Pro Drag Strip",
        tag: "🏁 PRO DRAG · $3,000",
        style: "go",
        outcome:
          "'Straight-line reaction, no excuses? Fine. Watch the ambers—I don't red-light.'",
        grudgeDelta: 8,
        bondDelta: 6,
        followUp: "drag",
        followUpStake: 3000
      }
    ]
  },
  {
    id: "scene_vale_velvet",
    npcId: "vale",
    title: "Velvet VIP After-Hours",
    kicker: "BAYFRONT · VELVET VIP LOUNGE",
    location: "Velvet VIP Lounge",
    prose:
      "Ice crackles in a silver magnum bucket under magenta neon. Vale leans back on the cream sofa, phone lighting her face with 1.6 million watching her story—while Nico slides two slips over trying to hijack her Star Island sponsor shoot.",
    quote:
      "Nico's promising front-row headlines, darling. Give me one good reason to keep my cameras locked on your ski tonight instead of his.",
    choices: [
      {
        label: "Out-charm Vale & claim the champagne table",
        tag: "+20 SPARK · +$1,800 SPONSOR",
        style: "rom",
        outcome:
          "Vale laughs softly, tilting her glass against yours while Nico scowls from the rail. 'Oh, you're trouble. Star Island stipend is yours—now don't disappear on me later.'",
        cashDelta: 1800,
        sparkDelta: 20,
        bondDelta: 14,
        repDelta: 50,
        followUp: "talk"
      },
      {
        label: "Settle it with Nico on the 1,000-ft Drag Strip",
        tag: "🏁 DRAG VS NICO · $2,800",
        style: "hot",
        outcome:
          "Vale lifts her phone camera, thrilled. 'Live to Brickell—winner gets the sponsor table AND the afterparty.'",
        repDelta: 60,
        sparkDelta: 12,
        followUp: "drag",
        followUpStake: 2800
      },
      {
        label: "Sweep Vale away to The Lantern Mega-Yacht",
        tag: "🥂 PRIVATE YACHT DATE",
        style: "rom",
        outcome:
          "Vale slips her heels into her bag with a wicked grin. 'Skip the barflies. Let's see if your ski rides as smooth as you talk.'",
        sparkDelta: 16,
        bondDelta: 12,
        followUp: "date_yacht"
      }
    ]
  },
  {
    id: "scene_nour_offair",
    npcId: "nour",
    title: "Red Light Dead",
    kicker: "CAPE FLORIDA · MOONLIT OVERLOOK",
    location: "Cape Florida Overlook",
    prose:
      "Nour clicks the broadcast belt-pack silent and drops onto the cedar overlook bench, kicking off her deck shoes as Miami's neon skyline shimmers across Biscayne Bay. Away from the cameras, the polished anchor voice melts into sharp, breathless honesty.",
    quote:
      "Yeah, nah—don't look at me like that, trouble. I signed a free freight deal two winters ago to save my crew, and now Boyd owns half my uplink. Nobody else on this tour knows.",
    choices: [
      {
        label: "Pull her close under the lighthouse beam",
        tag: "+24 SPARK · +18 TRUST",
        style: "rom",
        outcome:
          "Nour lets out that loud, real laugh—then quiets as she leans into your shoulder. 'Off the record? Best mistake I've made all season.'",
        sparkDelta: 24,
        trustDelta: 18,
        bondDelta: 14,
        followUp: "date_overlook"
      },
      {
        label: "Run Boyd's midnight drop to buy back her contract",
        tag: "🚤 MIDNIGHT RUN · $4,800",
        style: "hot",
        outcome:
          "Nour's eyes widen. 'You're actually insane. If Marine Patrol lights you up, cut under the Venetian Causeway—I'll keep the chopper off the feed.'",
        trustDelta: 14,
        bondDelta: 10,
        followUp: "run",
        followUpStake: 4800
      },
      {
        label: "Put on a Crate Smash stunt reel for her show",
        tag: "📦 CRATE SMASH · $3,200",
        style: "go",
        outcome:
          "'Righto—smash the bay crates off the wake ramps and I'll cut you a prime-time feature that pays double.'",
        repDelta: 55,
        bondDelta: 10,
        followUp: "crates",
        followUpStake: 3200
      }
    ]
  },
  {
    id: "scene_ari_reef",
    npcId: "ari",
    title: "Engines Off at Virginia Key",
    kicker: "CAPE FLORIDA · SEAGRASS REEF",
    location: "Cape Florida Overlook",
    prose:
      "The supercharger dies to a tick of cooling aluminum. In the sudden quiet, warm salt wind drifts across the turquoise shoal while Ari taps a clipboard against their knee—annoyed at how hard it is to stay angry once you actually cut the throttle.",
    quote:
      "Honestly? Half your tour treats Biscayne like an ashtray. You're the first rider all month who actually shut the engine down before the seagrass line.",
    choices: [
      {
        label: "Stay on the pier & watch the reef with Ari",
        tag: "+22 SPARK · +18 TRUST",
        style: "rom",
        outcome:
          "Ari's deadpan wall cracks into a sudden, bright laugh. 'Don't let it go to your head, racer. Sit down—Biscuit usually surfaces right past that piling at dusk.'",
        sparkDelta: 22,
        trustDelta: 18,
        bondDelta: 14,
        repDelta: 40,
        followUp: "date_overlook"
      },
      {
        label: "Donate $600 to the Virginia Key Reef Lab",
        tag: "-$600 · +30 BOND · +20 SPARK",
        style: "go",
        outcome:
          "Ari stares at the transfer, genuinely stunned. 'Y'all aren't all ego after all. Next time Marine Patrol sweeps this channel, you didn't hear the safe shoal depth from me.'",
        cashDelta: -600,
        bondDelta: 30,
        trustDelta: 22,
        sparkDelta: 20,
        repDelta: 90,
        followUp: "talk"
      },
      {
        label: "Run a clean no-wake Crate Smash outside the reef",
        tag: "📦 CRATE RUN · $2,600",
        style: "hot",
        outcome:
          "'Clear those floating debris crates out in the deep channel and dodge the old buoys—I'll sign off on your Basin pass myself.'",
        trustDelta: 12,
        followUp: "crates",
        followUpStake: 2600
      }
    ]
  },
  {
    id: "scene_teo_yoyi",
    npcId: "teo",
    title: "The $41,000 Shadow",
    kicker: "STILTSVILLE VELVET REEF DECK",
    location: "Stiltsville Velvet Deck",
    prose:
      "Hurricane lanterns swing over green casino felt as dark turquoise water laps the pilings below. Teo slides a cold rum across the mahogany dice table—and slips a folded ledger page showing Yoyi's Hialeah studio loan growing under Boyd's thumb.",
    quote:
      "My friend, Boyd grows greedy. Your beatmaker friend owes him forty-one thousand, and my containers sit waiting. Help me move tonight's bay envelopes—or beat my table—and we rewrite who owns Miami's night water.",
    choices: [
      {
        label: "Run Teo's Shadow Bay Envelopes tonight",
        tag: "🚤 SHADOW RUN · $5,200",
        style: "hot",
        outcome:
          "Teo bows politely, a cold smile glinting under the lantern. 'Fast hull, quiet tongue. Five thousand two hundred awaits on this deck when you return.'",
        trustDelta: 16,
        bondDelta: 10,
        followUp: "run",
        followUpStake: 5200
      },
      {
        label: "Take a $1,500 advance & double it on Reef Dice",
        tag: "+$1,500 · +1★ HEAT",
        style: "go",
        outcome:
          "'A gambler's nerve—I admire it. Step up to the Stiltsville dice table and make the reef pay.'",
        cashDelta: 1500,
        heatDelta: 1,
        repDelta: 45,
        followUp: "talk"
      },
      {
        label: "Refuse Boyd's terms & back Yoyi's studio straight up",
        tag: "+22 YOYI BOND · +80 REP",
        style: "rom",
        outcome:
          "Teo raises his glass in quiet respect. 'Loyalty is expensive in Miami, my friend. We shall see if your throttle pays for it.'",
        repDelta: 80,
        bondDelta: 14,
        trustDelta: 12,
        followUp: "talk"
      }
    ]
  }
];

export function getUnplayedSceneForNpc(npcId: string, played: string[]): StoryScene | null {
  return STORY_SCENES.find(s => s.npcId === npcId && !played.includes(s.id)) || null;
}
