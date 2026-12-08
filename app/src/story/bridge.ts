// HOLESHOT Next (Step 1) — Miami Story, Cast Schedule & Seam-Ready Bridge
// Drives the exact written Miami opening sequence, 4-slot Day Clock (Morning/Afternoon/Evening/Night),
// character schedules, in-world everyday dialogue, and inland story scenes without mutating src/tour/*.
// Automatically interoperates with window.TOUR_BRIDGE once the src/tour/ control seam lands.

import { PARTS } from '../race/core.generated.js';

export type SlotId = 'm' | 'a' | 'e' | 'n';

export type HeroOutfitId =
  | 'hero-casual'
  | 'hero-race'
  | 'hero-club'
  | 'hero-m2'
  | 'hero-yacht'
  | 'hero-neon'
  | 'hero-f1'
  | 'hero-f2'
  | 'hero-f3'
  | 'hero-f4'
  | 'hero-f5'
  | 'hero-f6'
  | 'hero-f7'
  | 'hero-f8';

export interface HeroOutfitMeta {
  id: HeroOutfitId;
  label: string;
  vibe: string;
  gender: 'male' | 'female';
}

export const HERO_OUTFITS: readonly HeroOutfitMeta[] = [
  { id: 'hero-f7', label: 'Havana Curve', vibe: 'Voluptuous curls · Crimson cutout · Gold mesh', gender: 'female' },
  { id: 'hero-f8', label: 'Sunset Bombshell', vibe: 'Curvy copper redhead · Emerald bikini · Lace', gender: 'female' },
  { id: 'hero-f3', label: 'Velvet Lace Siren', vibe: 'Sheer black lace · Emerald bikini · Chain', gender: 'female' },
  { id: 'hero-f6', label: 'South Beach Crimson', vibe: 'Plunging crimson satin · Lace-up sides', gender: 'female' },
  { id: 'hero-f4', label: 'Haulover Gold', vibe: 'White crochet ring monokini · Sheer sarong', gender: 'female' },
  { id: 'hero-f5', label: 'Neon South Beach', vibe: 'Unzipped magenta-black vest · Micro shorts', gender: 'female' },
  { id: 'hero-f1', label: 'Turquoise Racer', vibe: 'Racing bikini · Open vest · Chain', gender: 'female' },
  { id: 'hero-f2', label: 'Coral Crochet', vibe: 'Cutout lace beach mini · Heels', gender: 'female' },
  { id: 'hero-yacht', label: 'Brickell Key Linen', vibe: 'Sheer white lace shirt · Cuban medallion', gender: 'male' },
  { id: 'hero-neon', label: 'Midnight Heat Rider', vibe: 'Holographic neon vest · Full ink sleeves', gender: 'male' },
  { id: 'hero-casual', label: 'South Beach Ombré', vibe: 'Open resort shirt · Teal trunks', gender: 'male' },
  { id: 'hero-race', label: 'Factory Cyan Vest', vibe: 'Unzipped race vest · Full sleeve', gender: 'male' },
  { id: 'hero-club', label: 'Velvet Midnight', vibe: 'Sheer black silk · Tailored shorts', gender: 'male' },
  { id: 'hero-m2', label: 'Gold Trim Pro', vibe: 'Black/red vest · Gold shorts', gender: 'male' },
] as const;

export interface SlotMeta {
  id: SlotId;
  label: string;
  hourLabel: string;
  short: string;
}

export const SLOTS: readonly SlotMeta[] = [
  { id: 'm', label: 'Morning', hourLabel: '7:00 AM', short: 'DAWN' },
  { id: 'a', label: 'Afternoon', hourLabel: '1:30 PM', short: 'NOON' },
  { id: 'e', label: 'Evening', hourLabel: '6:45 PM', short: 'SUNSET' },
  { id: 'n', label: 'Night', hourLabel: '11:15 PM', short: 'NIGHT' },
] as const;

export interface WaterfrontSpot {
  x: number;
  z: number;
  yaw: number;
  zone: 'basin' | 'bay7' | 'bar' | 'stage';
  zoneLabel: string;
  preferDance?: boolean;
}

export interface CastDef {
  id: string;
  name: string;
  fullName: string;
  role: string;
  gender: 'male' | 'female';
  height?: number;
  romance: boolean;
  accent: string;
  model3d: string;
  // Waterfront presence by time slot (null = off waterfront / inland or on bay)
  slots: Partial<Record<SlotId, WaterfrontSpot>>;
  offLocation: string;
  greetings: Record<SlotId, string>;
  replies: Array<{
    text: string;
    tone: 'bold' | 'cool' | 'honest' | 'playful' | 'flirt';
    response: string;
    bond?: number;
    trust?: number;
    spark?: number;
    cash?: number;
    spendSlot?: boolean;
  }>;
  hangout?: {
    label: string;
    sub: string;
    cost?: number;
    energy?: number;
    intro: string;
    response: string;
    bond: number;
    trust?: number;
    spark?: number;
    cash?: number;
  };
}

export type HomeTier = 1 | 2 | 3;

export interface HomeTierMeta {
  tier: HomeTier;
  name: string;
  badge: string;
  cost: number;
  freeWins: number;
  vibe: string;
}

export const HOME_TIERS: readonly HomeTierMeta[] = [
  {
    tier: 1,
    name: 'Bay 7 Boathouse Loft',
    badge: 'BOATHOUSE LOFT',
    cost: 0,
    freeWins: 0,
    vibe: 'Exposed brick & timber over your private #40 canal slip · Sectional couch, espresso bar & waterfront balcony',
  },
  {
    tier: 2,
    name: 'South Beach Neon Glass Loft',
    badge: 'GLASS LOFT',
    cost: 2200,
    freeWins: 3,
    vibe: 'White travertine & teak · Vice cyan/pink cove LEDs, marble cocktail island, vinyl DJ rig & balcony plunge pool',
  },
  {
    tier: 3,
    name: 'Plate One Championship Penthouse',
    badge: 'PENTHOUSE SUITE',
    cost: 5500,
    freeWins: 6,
    vibe: 'Obsidian marble & 24k gold trim · Illuminated championship trophy wall, champagne bar & infinity bay terrace',
  },
] as const;

export interface MapDestination {
  id: string;
  name: string;
  group: 'waterfront' | 'landing' | 'inland';
  location?: 'basin' | 'sandbar' | 'stiltsville' | 'home' | 'cruise';
  subtitle: string;
  walkSpot?: { x: number; z: number };
  raceSite?: string;
  storyBeatId?: string;
  description: string;
}

export interface StoryPanel {
  speaker?: string;
  speakerName?: string;
  role?: string;
  mood?: string;
  kind?: 'scene' | 'phone' | 'card' | 'insert';
  placeLabel?: string;
  caption?: string;
  line?: string;
}

export type WorldLocationId = 'basin' | 'sandbar' | 'stiltsville' | 'home';

export interface InboxReplyAction {
  type: 'open_beat' | 'meet_at_loft' | 'walk_to_sender' | 'book_duel' | 'advance_arc' | 'none';
  beatId?: string;
  arcId?: string;
  stage?: number;
  npcId?: string;
  duelId?: string;
  locationId?: WorldLocationId;
}

export interface InboxReplyOption {
  id: string;
  label: string;
  tone?: 'warm' | 'bold' | 'cool' | 'spicy';
  replyLine: string;
  followUp?: string;
  effects?: {
    cash?: number;
    clout?: number;
    heat?: number;
    energy?: number;
    bond?: Record<string, number>;
    trust?: Record<string, number>;
    spark?: Record<string, number>;
    grudge?: Record<string, number>;
    flag?: string;
  };
  action?: InboxReplyAction;
}

export interface InboxMessage {
  id: string;
  fromId: string;
  fromName: string;
  text: string;
  day: number;
  slot: SlotId;
  read: boolean;
  beatId?: string;
  arcId?: string;
  tone?: 'warm' | 'cold' | 'hype';
  replies?: InboxReplyOption[];
  repliedId?: string;
  repliedLabel?: string;
  followUpLine?: string;
}

export interface StoryChoice {
  label: string;
  tone?: 'bold' | 'cool' | 'honest' | 'funny' | 'wild' | 'warm';
  sub?: string;
  cost?: number;
  spendSlot?: boolean;
  launchDuel?: {
    rivalId: string;
    rivalName: string;
    siteId: string;
    laps: number;
    stake: number;
    winBeatId: string;
    loseBeatId: string;
  };
  effects?: {
    cash?: number;
    energy?: number;
    clout?: number;
    heat?: number;
    rumor?: string;
    gate?: { id: 'g1' | 'g2' | 'g4' | 'g5'; route: string };
    sponsor?: 'vos' | 'halyard' | 'boyd';
    flag?: string;
    arc?: { id: string; stage: number };
    tuneBoost?: number;
    bond?: Record<string, number>;
    trust?: Record<string, number>;
    spark?: Record<string, number>;
    grudge?: Record<string, number>;
    log?: string;
  };
  nextBeatId?: string;
  advanceSlotTo?: SlotId;
  markOpeningStep?: number;
  thenPanels?: StoryPanel[];
}

export interface StoryBeat {
  id: string;
  title: string;
  eyebrow: string;
  placeLabel: string;
  panels: StoryPanel[];
  choices: StoryChoice[];
}

export interface RelState {
  bond: number;
  trust: number;
  spark: number;
  grudge: number;
  met: boolean;
}

export interface StoryState {
  day: number;
  slot: SlotId;
  cash: number;
  energy: number;
  clout: number;
  heatBars: number;
  sponsor: 'vos' | 'halyard' | 'boyd' | null;
  heroOutfit: HeroOutfitId;
  openingStep: number;
  flags: Record<string, boolean>;
  rels: Record<string, RelState>;
  rumors: string[];
  lockouts: Record<string, { untilDay: number; reason: string }>;
  pushes: Record<string, number>;
  gates: Record<string, string>;
  log: string[];
  racesWon: number;
  racesRun: number;
  // Walkable 3D Home Loft & Shared Living Space
  homeTier: HomeTier;
  homeGuestId: string | null;
  scheduledHomeGuestId: string | null;
  homeMementos: string[];
  // Physical Race Trophies & World Win/Loss Impact
  trophies: string[];
  lastRacePlace: number | null;
  lastRaceSite: string | null;
  winStreak: number;
  lossStreak: number;
  hullCondition: number;
  pendingPostRaceWorldEvent: 'win' | 'podium' | 'loss' | null;
  pendingAutoHomeUpgrade?: HomeTier | null;
  // Bay 7 Ski Upgrades, Tuning Bench, Consequence Ultimatums & Phone Inbox
  parts?: number[];
  tune?: [number, number, number];
  tuneBoostRaces?: number;
  ultimatums?: Array<{ who: string; label: string; dueDay: number; demand: string }>;
  inbox?: InboxMessage[];
  arcs?: Record<string, number>;
  feedReactions?: Record<
    string,
    { stance: 'own' | 'clap' | 'cool'; youLine: string; replyFrom: string; replyLine: string }
  >;
}

export const MAP_DESTINATIONS: readonly MapDestination[] = [
  {
    id: 'home_loft',
    name: 'Your Home · Bay 7 Waterfront Loft (3D)',
    group: 'waterfront',
    location: 'home',
    subtitle: 'Your walkable 3D Miami pad · Invite guests over · Couch, wet bar, trophy wall, balcony & private #40 slip',
    walkSpot: { x: 0, z: -1.8 },
    description: 'Step inside your personal waterfront loft overlooking Biscayne Bay — upgrade from Boathouse Loft to Plate One Penthouse, mount your 3D race trophies, and share drinks, music, dinner, or the night with guests.',
  },
  {
    id: 'cruise_bay',
    name: 'Cruise Biscayne Bay · Free-Roam (3D)',
    group: 'waterfront',
    location: 'cruise',
    subtitle: 'Ride Miami #40 open-bay with a tandem passenger · Hit Big-Air wave ramps · Dock anywhere',
    description: 'Take #40 out onto open sunlit Biscayne Bay with a crew member riding tandem behind you, hit floating freestyle ramps, and dock live at Your Home Slip, The Basin, Haulover Sandbar, or Stiltsville.',
  },
  {
    id: 'haulover_sandbar',
    name: 'District 4 · Haulover Sandbar & Yacht (3D)',
    group: 'waterfront',
    location: 'sandbar',
    subtitle: 'Walkable 3D turquoise sandbar · Gold Coast 115 DJ stern · Floating cabanas & tiki bar',
    walkSpot: { x: 0, z: -9.8 },
    description: 'Knee-deep crystal-clear Miami turquoise sandbar anchored with the walkable 115ft Gold Coast superyacht, live DJ booth, floating cabanas, tiki bar boat, and Swim Week cast.',
  },
  {
    id: 'stiltsville_3d',
    name: "Stiltsville · Boyd's Offshore Deck (3D)",
    group: 'waterfront',
    location: 'stiltsville',
    subtitle: 'Walkable 3D historic stilt-house on pilings · High-roller poker lounge & offshore rum bar',
    walkSpot: { x: 0, z: -1.6 },
    description: 'Historic pastel-aqua Miami stilt-house hovering over turquoise seagrass flats with a floating launch dock, boarding stairs, emerald snook lights, and Boyd’s offshore poker deck.',
  },
  {
    id: 'basin',
    name: 'District 1 · The Basin & Bay 7',
    group: 'waterfront',
    location: 'basin',
    subtitle: 'Home pits, wrench bay, launch pier & Biscayne race course',
    walkSpot: { x: 0, z: 3.5 },
    description: 'Cantilevered concrete grandstand, Bay 7 roll-up shop, and the launch slip straight into the buoys.',
  },
  {
    id: 'window',
    name: 'District 2 · Calle Ocho & Velvet Deck',
    group: 'waterfront',
    location: 'basin',
    subtitle: 'Café Sereno colada window, sunset bar & rumor mill',
    walkSpot: { x: -9.8, z: -0.8 },
    description: 'Thimble cups of Cuban colada by morning, neon-lit rum cocktails and Miami gossip after sunset.',
  },
  {
    id: 'stage',
    name: 'District 3 · East Jetty Sound Stage',
    group: 'waterfront',
    location: 'basin',
    subtitle: 'Live DJ sets, Jali & Lux after-hours & dockside mic',
    walkSpot: { x: 9.6, z: -3.2 },
    description: 'Basslines rolling across Biscayne Bay where Yoyi, Jali, and Lux test tracks while yachts idle just off the pilings.',
  },
  {
    id: 'marina',
    name: 'Coconut Grove Marina',
    group: 'landing',
    subtitle: 'Ride across the bay · Marlo’s yacht & Lourdes’ parts dock',
    raceSite: 'lagoon',
    storyBeatId: 'landing_grove',
    description: 'Deep slips under live oaks where Marlo berths the Lantern and Lourdes deals honest Halyard Marine hardware.',
  },
  {
    id: 'tower',
    name: 'District 5 · The Thirty-Ninth (Brickell)',
    group: 'inland',
    subtitle: 'Gated Brickell rooftop penthouse · VOS Capital, Vale & Jali VIP',
    storyBeatId: 'inland_tower',
    description: 'Glass-and-chrome rooftop infinity pool thirty-nine floors above Brickell. Requires VOS Chrome, 5,000+ Clout, or beating Nico.',
  },
  {
    id: 'river',
    name: 'District 6 · Miami River Hull Yard',
    group: 'inland',
    subtitle: 'Sodium-amber underworld · Illegal tuning, midnight runs & hull resprays',
    storyBeatId: 'inland_river',
    description: 'Hidden upriver slip for black-market intake tuning (+$1,800 dirty run) and midnight resprays to clear patrol heat.',
  },
  {
    id: 'strip',
    name: 'District 7 · Speedboat Strip & Lowlight',
    group: 'inland',
    subtitle: 'Altamar rival HQ, Lux & Dante’s velvet rope & late-night paparazzi',
    storyBeatId: 'inland_strip',
    description: 'Neon-drenched showroom strip and The Lowlight after-hours velvet rope where Lux, Dante, and rival crews clash past midnight.',
  },
  {
    id: 'casa',
    name: "Chela's House (Westchester)",
    group: 'inland',
    subtitle: 'Family carport table · Sunday dinner & +30% Energy recovery',
    storyBeatId: 'inland_chela',
    description: 'Pale-green house under a mango tree with bougainvillea on the chain-link, black beans steaming, and zero secrets.',
  },
] as const;

export const CAST_ROSTER: readonly CastDef[] = [
  {
    id: 'nico',
    name: 'Nico',
    fullName: 'Nico Altamar',
    role: 'Factory Rival · Altamar Marine',
    gender: 'male',
    romance: true,
    accent: '#ff4252',
    model3d: 'nico',
    slots: {
      m: { x: 1.8, z: 7.4, yaw: -2.6, zone: 'basin', zoneLabel: 'Basin Launch Pier' },
      a: { x: 4.4, z: -4.2, yaw: -0.7, zone: 'basin', zoneLabel: 'East Paddock' },
      n: { x: -9.4, z: 0.6, yaw: 0.9, zone: 'bar', zoneLabel: 'Velvet Deck' },
    },
    offLocation: 'Altamar Marine Showroom',
    greetings: {
      m: 'Glass on the bay, and you finally dragged yourself out of Bay 7. Ready to see what real horsepower looks like?',
      a: 'Still wrenching on that garage hull? My father has two factory skis idling in the slip whenever you want a real lesson.',
      e: 'Golden hour looks good on the Basin. Shame you’re watching it from my wake.',
      n: 'Drinks are on me tonight — consider it advance sympathy for when the band drops.',
    },
    replies: [
      {
        text: '"Keep talking. You’re slower when you’re nervous."',
        tone: 'bold',
        response: 'Nico’s jaw ticks, then cracks into a sharp grin. "Careful. Talk like that makes me want to race you for pink slips."',
        bond: 2,
        spark: 4,
      },
      {
        text: '"Nice shirt. Didn’t know factory money bought sheer linen."',
        tone: 'flirt',
        response: 'He steps half a pace closer, eyes locking onto yours. "Wait till you see what I wear when I’m not on the clock."',
        bond: 3,
        spark: 7,
      },
      {
        text: '"Respect for showing up early. Most factory riders sleep till noon."',
        tone: 'honest',
        response: 'He softens a fraction, glancing out across Biscayne Bay. "Old man never lets me forget who owns the showroom. Water’s the only quiet place."',
        bond: 4,
        trust: 4,
      },
    ],
    hangout: {
      label: 'Run hot buoy laps with Nico',
      sub: '1 slot · Bond & Spark',
      energy: 10,
      intro: 'Nico tosses you a spare lanyard and grins toward the open channel. Two hot laps, tight turns, zero mercy.',
      response: 'Spray dries into salt on both your shoulders as you idle side by side. "Alright," Nico mutters, smiling sideways. "You actually hold an apex."',
      bond: 6,
      trust: 3,
      spark: 6,
    },
  },
  {
    id: 'rory',
    name: 'Rory',
    fullName: 'Rory Quintero',
    role: 'Crew Chief · Bay 7',
    gender: 'male',
    romance: false,
    accent: '#24d8e6',
    model3d: 'rory',
    slots: {
      m: { x: -3.2, z: -5.4, yaw: 0.35, zone: 'bay7', zoneLabel: 'Bay 7 Pit' },
      a: { x: -3.6, z: -4.8, yaw: 0.4, zone: 'bay7', zoneLabel: 'Bay 7 Pit' },
      e: { x: -8.6, z: -2.4, yaw: 1.1, zone: 'bar', zoneLabel: 'Café Sereno' },
    },
    offLocation: 'Bay 7 Loft',
    greetings: {
      m: 'Impeller’s clean, fuel’s fresh, and the chop’s flat. Don’t waste a dawn like this.',
      a: 'Checked the intake grate twice. Everything on #40 is tight — now we just need cash for freight.',
      e: 'One colada, then we check the plug gaps before tonight. You look sharp out there.',
      n: 'Go get some sleep before you burn out by Tuesday.',
    },
    replies: [
      {
        text: '"Check the trim tabs — feels crisp on the hard right."',
        tone: 'honest',
        response: 'Rory taps his wrench against the red toolbox, pleased. "Told you that quarter-degree shim would wake the chine up."',
        bond: 4,
        trust: 5,
      },
      {
        text: '"We’re making Doha. Quit staring at the rent sheet."',
        tone: 'bold',
        response: 'He lets out a dry laugh. "Easy to say when you’re the one holding the throttle. Fine. Let’s go win something."',
        bond: 4,
        trust: 3,
      },
      {
        text: '"First round at Sereno is on me once we cash a purse."',
        tone: 'playful',
        response: '"Careful making promises I write on the shop whiteboard," Rory grins.',
        bond: 5,
      },
    ],
    hangout: {
      label: 'Dial in #40 impeller & trim with Rory',
      sub: '1 slot · Trust +6 · Energy -8',
      energy: 8,
      intro: 'You and Rory pop the cowling under Bay 7’s bay light, dialing intake pitch and smoothing the sponsons.',
      response: 'Rory wipes grease on a rag and nods toward the water. "She’s gonna bite like a shark off the band now."',
      bond: 5,
      trust: 6,
    },
  },
  {
    id: 'vale',
    name: 'Vale',
    fullName: 'Valentina Cruz',
    role: 'Miami Model & Siren · 1.6M Followers',
    gender: 'female',
    romance: true,
    accent: '#22d38a',
    model3d: 'vale',
    slots: {
      m: { x: -9.6, z: 1.8, yaw: 1.35, zone: 'bar', zoneLabel: 'Café Sereno' },
      e: { x: -10.2, z: -0.4, yaw: 1.2, zone: 'bar', zoneLabel: 'Velvet Deck' },
      n: { x: 9.2, z: -2.6, yaw: -1.1, zone: 'stage', zoneLabel: 'East Stage', preferDance: true },
    },
    offLocation: 'The Thirty-Ninth',
    greetings: {
      m: 'Morning light at the Basin is unbeatable. Tell me you’re taking #40 out so I get a clean shot of the spray.',
      a: 'Too hot for downtown. The breeze off this pier is the only thing keeping Miami civilized.',
      e: 'Golden hour, emerald silk, and the fastest rider on Biscayne walking straight toward me. Coincidence?',
      n: 'The bass hits better right at the edge of the deck. Come dance for two minutes before everyone starts watching.',
    },
    replies: [
      {
        text: '"You always dress like you own the whole marina."',
        tone: 'flirt',
        response: 'Vale lets her dark gaze linger slowly over you, smiling. "Only when there’s someone worth stealing the spotlight for."',
        bond: 4,
        spark: 8,
      },
      {
        text: '"Hop on the back of #40 after sunset — I’ll show you real speed."',
        tone: 'bold',
        response: 'Her eyes light up. "Hold me to that. If you ruin my hair, you owe me dinner on Brickell."',
        bond: 5,
        spark: 7,
      },
      {
        text: '"How’s the shoot going? Sponsors treating you right?"',
        tone: 'honest',
        response: '"Half of them want plastic smiles," Vale sighs softly, stepping closer. "Out here on the dock, people actually have salt on their skin."',
        bond: 5,
        trust: 5,
      },
    ],
    hangout: {
      label: 'Sunset champagne on the Velvet Deck with Vale',
      sub: '1 slot · $40 · Spark +10',
      cost: 40,
      energy: 5,
      intro: 'Two chilled glasses at the edge of the timber pier while Biscayne turns pink and gold behind the yachts.',
      response: 'Vale leans her shoulder lightly against yours, voice low over the water. "Best view in Miami, and I’m not looking at the skyline."',
      bond: 7,
      trust: 4,
      spark: 10,
    },
  },
  {
    id: 'marlo',
    name: 'Marlo',
    fullName: 'Marlo Vega',
    role: 'First Officer · The Lantern (Your Ex)',
    gender: 'female',
    romance: true,
    accent: '#ffc62a',
    model3d: 'marlo',
    slots: {
      a: { x: 3.6, z: 5.4, yaw: -2.2, zone: 'basin', zoneLabel: 'South Yacht Slip' },
      e: { x: -11.55, z: 2.05, yaw: 1.0, zone: 'bar', zoneLabel: 'Velvet Deck' },
      n: { x: -8.6, z: 3.4, yaw: 1.5, zone: 'bar', zoneLabel: 'Velvet Deck' },
    },
    offLocation: 'Coconut Grove Marina (The Lantern)',
    greetings: {
      m: 'Early tide in the Grove. Didn’t expect to run into you before coffee.',
      a: 'We’re berthed in the Grove till spring. Don’t look at me like that — you’re the one who stopped texting after Havasu.',
      e: 'Same sunset, same pier, same dangerous smile. Tell me you’ve actually learned to slow down.',
      n: 'Chela still asks about you, by the way. And yes, I still remember how you take your rum.',
    },
    replies: [
      {
        text: '"I never stopped thinking about last summer, Marlo."',
        tone: 'flirt',
        response: 'Marlo bites back a smile, golden eyes catching the dock lanterns. "Dangerous line to drop when my tender’s tied ten feet away."',
        bond: 5,
        spark: 9,
      },
      {
        text: '"You look incredible. The Lantern suits you."',
        tone: 'playful',
        response: 'She adjusts her knotted white shirt with effortless poise. "Flattery’s a start. Let’s see if your actions keep up."',
        bond: 4,
        spark: 6,
      },
      {
        text: '"Come by Chela’s Sunday. No games."',
        tone: 'honest',
        response: 'Her expression softens completely. "Only if you save me a seat next to you under the mango tree."',
        bond: 6,
        trust: 6,
        spark: 5,
      },
    ],
    hangout: {
      label: 'Midnight walk along the yacht slips with Marlo',
      sub: '1 slot · Bond +8 · Spark +10',
      energy: 5,
      intro: 'Away from the crowd, just halyards clinking against aluminum masts and neon ripples under the hulls.',
      response: 'Marlo slips her fingers briefly into yours. "We’re terrible at staying strangers, aren’t we?"',
      bond: 8,
      trust: 5,
      spark: 10,
    },
  },
  {
    id: 'camille',
    name: 'Camille',
    fullName: 'Camille Laurent',
    role: 'Pro Circuit Racer · Works Contender',
    gender: 'female',
    romance: true,
    accent: '#ff5268',
    model3d: 'camille',
    slots: {
      m: { x: -2.6, z: 5.8, yaw: 2.5, zone: 'basin', zoneLabel: 'Basin Start Pier' },
      a: { x: 5.8, z: -6.3, yaw: -0.5, zone: 'basin', zoneLabel: 'East Pit Canopy' },
    },
    offLocation: 'Training offshore',
    greetings: {
      m: 'Wind’s out of the southeast at six knots. Good water for testing a late apex.',
      a: 'Caught your split on turn three. Clean exit — most Miami locals scrub five miles an hour there.',
      e: 'Off the hull for the day. Still got salt in my lashes.',
      n: 'Even racers take a breath after dark.',
    },
    replies: [
      {
        text: '"Want to compare lines before the Basin Revival?"',
        tone: 'honest',
        response: 'Camille’s eyes sharpen with genuine interest. "Only if you don’t hide your throttle markers."',
        bond: 5,
        trust: 6,
      },
      {
        text: '"That red-and-white racing kit is unfair distraction on the grid."',
        tone: 'flirt',
        response: 'She flashes a wicked, athletic grin. "Good. Keep looking at me and you’ll miss the band."',
        bond: 4,
        spark: 8,
      },
      {
        text: '"How’s Northwake handling Miami chop compared to Sardinia?"',
        tone: 'cool',
        response: '"Olbia’s honest ocean swell," Camille says, rolling her shoulder. "Miami’s boat wakes cross from three directions — keep your knees soft and charge through it."',
        bond: 4,
        trust: 5,
      },
    ],
    hangout: {
      label: 'Practice holeshot launches with Camille',
      sub: '1 slot · Bond +6 · Spark +6',
      energy: 10,
      intro: 'Side-by-side dead-engine starts off the Basin markers, trading spray and grinning through visors.',
      response: 'Camille pulls her gloves off on the pier, chest rising from the run. "Okay. You’re the real deal."',
      bond: 6,
      trust: 5,
      spark: 6,
    },
  },
  {
    id: 'lux',
    name: 'Lux',
    fullName: 'Lux Delacroix',
    role: 'High-Roller Promoter · After-Hours VIP',
    gender: 'female',
    romance: true,
    accent: '#e83868',
    model3d: 'lux',
    slots: {
      e: { x: -9.5, z: -4.4, yaw: 1.3, zone: 'bar', zoneLabel: 'Velvet Tide Bar' },
      n: { x: -9.5, z: -1.2, yaw: 1.2, zone: 'bar', zoneLabel: 'Velvet Tide Bar', preferDance: true },
    },
    offLocation: 'Brickell VIP Suite',
    greetings: {
      m: 'Sun’s barely up. You’re ambitious.',
      a: 'Too early for velvet, too late to pretend I’m innocent.',
      e: 'Every racer in Miami wants on my guest list. You didn’t even have to ask.',
      n: 'Crimson lace, warm bay air, and danger humming on the water. Tell me what you’re really chasing tonight.',
    },
    replies: [
      {
        text: '"I’m looking right at it."',
        tone: 'flirt',
        response: 'Lux tilts her chin, smoky dark eyes gleaming. "Bold answer. Let’s see if you can handle the after-party."',
        bond: 5,
        spark: 9,
      },
      {
        text: '"Who’s putting real money behind the Basin Revival?"',
        tone: 'cool',
        response: '"Half of Brickell, if you give them a show," Lux purrs. "Win loud, and doors open themselves."',
        bond: 4,
        trust: 4,
      },
      {
        text: '"Cut me in when high-rollers walk in — no handlers, just eye contact."',
        tone: 'bold',
        response: 'Lux’s slow smile widens. "Now that’s how a headliner talks. Wait till midnight on Velvet Deck."',
        bond: 5,
        trust: 4,
        spark: 6,
      },
    ],
    hangout: {
      label: 'Private booth cocktails with Lux',
      sub: '1 slot · $60 · Spark +11',
      cost: 60,
      energy: 4,
      intro: 'Candlelit corner table overlooking the dark yachts, Lux leaning in close over spiced mezcal.',
      response: 'Lux traces the rim of her glass, smiling low. "Don’t vanish on me when the tour leaves Miami."',
      bond: 7,
      spark: 11,
    },
  },
  {
    id: 'marisa',
    name: 'Marisa',
    fullName: 'Marisa Kell',
    role: 'Factory Team Principal · Works Talent Scout',
    gender: 'female',
    romance: true,
    accent: '#f0d8a8',
    model3d: 'marisa',
    slots: {
      a: { x: -1.2, z: -12.6, yaw: 0.1, zone: 'bay7', zoneLabel: 'Paddock Apron' },
      e: { x: 2.2, z: -1.5, yaw: -0.4, zone: 'basin', zoneLabel: 'Basin Promenade' },
    },
    offLocation: 'Works Team Hospitality',
    greetings: {
      m: 'Sharp water this morning. I watch how riders treat the buoys when nobody’s filming.',
      a: 'Still have my card from Lake Havasu? Top five after Daytona — or impress me sooner.',
      e: 'Ivory silk doesn’t belong near two-stroke oil, yet here I am at your pier.',
      n: 'Factory contracts get signed in rooms quieter than this.',
    },
    replies: [
      {
        text: '"I told you in October: top three, not top five."',
        tone: 'bold',
        response: 'Marisa’s ice-blue eyes glint with amused respect. "Confidence is cheap. Back it up on the Basin."',
        bond: 5,
        trust: 5,
        spark: 5,
      },
      {
        text: '"Didn’t expect a team principal to stop the whole pier in lace."',
        tone: 'flirt',
        response: 'A slow, poised smile crosses her lips. "It’s Miami. Even business should raise a pulse."',
        bond: 4,
        spark: 8,
      },
      {
        text: '"Tell me what separates a works rider from a loud privateer."',
        tone: 'honest',
        response: '"Lap two when the water goes sideways," Marisa murmurs. "Anyone can blast a holeshot. Few hold calm under three wakes."',
        bond: 5,
        trust: 6,
      },
    ],
    hangout: {
      label: 'Factory telemetry debrief over champagne with Marisa',
      sub: '1 slot · $50 · Trust +6 · Spark +9',
      cost: 50,
      energy: 5,
      intro: 'Corner waterside table with two chilled flutes and Marisa sliding timing sheets aside the moment you sit.',
      response: 'She sets her tablet face-down, silver necklace gleaming in the lantern glow. "Off the stopwatch, #40 — you’re dangerous when nobody’s looking."',
      bond: 7,
      trust: 6,
      spark: 9,
    },
  },
  {
    id: 'sienna',
    name: 'Sienna',
    fullName: 'Sienna Cross',
    role: 'Freestyle & Big-Air Rider',
    gender: 'female',
    romance: true,
    accent: '#ff7d6b',
    model3d: 'sienna',
    slots: {
      m: { x: 4.8, z: 2.0, yaw: -1.8, zone: 'basin', zoneLabel: 'East Pier Edge' },
      a: { x: 8.8, z: -0.6, yaw: -1.6, zone: 'stage', zoneLabel: 'East Overlook' },
    },
    offLocation: 'Haulover Inlet',
    greetings: {
      m: 'Caught six feet of air off a cruiser wake at dawn. You gotta try the south chop today!',
      a: 'Buoy racers stay way too glued to the water. Come launch off Haulover swell with me sometime.',
      e: 'Sunburn, denim cutoffs, cold beer — perfect Miami afternoon.',
      n: 'Still buzzing from the inlet!',
    },
    replies: [
      {
        text: '"Show me your best wake launch — I’ll match it."',
        tone: 'bold',
        response: 'Sienna grins wide, eyes sparkling. "Oh you’re on! Don’t cry when you soak your shoes."',
        bond: 6,
        spark: 6,
      },
      {
        text: '"Love the sleeve ink. Looks killer in this light."',
        tone: 'flirt',
        response: 'She laughs and bumps your shoulder. "Wait till you see the rest of it out on the sandbar."',
        bond: 5,
        spark: 8,
      },
      {
        text: '"Need a rider for your big-air video edit?"',
        tone: 'playful',
        response: '"Hell yes!" Sienna beams. "Two hulls crossing mid-air off a sixty-footer wake will shut down the Feed."',
        bond: 6,
        trust: 5,
        spark: 6,
      },
    ],
    hangout: {
      label: 'Sunset inlet wake-jumping session with Sienna',
      sub: '1 slot · Energy -10 · Spark +10 · Bond +7',
      energy: 10,
      intro: 'Chasing freighter rollers out near the channel bell, soaking wet and laughing through helmets.',
      response: 'Sienna drops back onto the pier breathing hard, hair dripping salt down her cheeks. "Alright, fast boy — you actually got hangtime."',
      bond: 7,
      trust: 5,
      spark: 10,
    },
  },
  {
    id: 'dalia',
    name: 'Renata',
    fullName: 'Renata "Dalia" Morales',
    role: 'Pro Recovery & Performance Physio',
    gender: 'female',
    romance: true,
    accent: '#d83a56',
    model3d: 'dalia',
    slots: {
      m: { x: -5.4, z: 1.4, yaw: 1.2, zone: 'basin', zoneLabel: 'West Pier Rail' },
      e: { x: -8.2, z: 4.4, yaw: 0.8, zone: 'bar', zoneLabel: 'Sunset Lounge' },
    },
    offLocation: 'South Beach Recovery Studio',
    greetings: {
      m: 'Your shoulders are tight from gripping too hard on chop. Breathe through the carve.',
      a: 'Hydrate twice as much in Miami humidity or your forearms lock up on lap three.',
      e: 'Off the table and in a beach sarong — even a physio clocks out for golden hour.',
      n: 'Late night means slow reflexes tomorrow, racer.',
    },
    replies: [
      {
        text: '"My shoulders actually are knotted up. Any quick fix?"',
        tone: 'flirt',
        response: 'Renata steps in with a warm, knowing smile. "Stop by my studio after your heat and I’ll work every knot out personally."',
        bond: 5,
        spark: 8,
      },
      {
        text: '"Good tip on the grip — felt way looser on the turns."',
        tone: 'honest',
        response: '"See? Loose hands, fast ski," she smiles warmly.',
        bond: 5,
        trust: 6,
      },
      {
        text: '"Nobody tells the sponsors no when riders get banged up — except you."',
        tone: 'cool',
        response: 'Her dark eyes steady on yours. "Steel breaks, hulls crack, knees tear. Somebody on this tour has to care about the person holding the bars."',
        bond: 5,
        trust: 7,
      },
    ],
    hangout: {
      label: 'Late recovery session & sunset wine with Renata',
      sub: '1 slot · $40 · Spark +10 · Restores grip',
      cost: 40,
      energy: 0,
      intro: 'Eucalyptus steam fading out to cool ocean air on her South Beach balcony while she works the tension out of your forearms.',
      response: 'Renata sets down the oil, resting a warm hand against your collarbone. "Next time don’t wait till after a crash to come find me."',
      bond: 7,
      trust: 7,
      spark: 10,
    },
  },
  {
    id: 'jali',
    name: 'Jali',
    fullName: 'Jali Nair',
    role: 'Rooftop DJ & Producer · The Thirty-Ninth',
    gender: 'female',
    romance: true,
    accent: '#c048c8',
    model3d: 'jali',
    slots: {
      e: { x: 9.8, z: -5.0, yaw: -1.4, zone: 'stage', zoneLabel: 'East Sound Stage', preferDance: true },
      n: { x: 9.1, z: -3.5, yaw: -1.6, zone: 'stage', zoneLabel: 'East Sound Stage', preferDance: true },
    },
    offLocation: 'The Thirty-Ninth Rooftop Booth',
    greetings: {
      m: 'Still awake from last night’s rooftop set.',
      a: 'Sampling turbo whistle off the race skis for my Friday drop.',
      e: 'Sound-checking the East Jetty rig before sunset. Come feel the sub-bass shake the boards.',
      n: 'The pier’s glowing, the yachts are lit up, and this beat is pure Miami heat. Stay by the booth!',
    },
    replies: [
      {
        text: '"Put #40’s rev limiter on your next track."',
        tone: 'playful',
        response: 'Jali laughs, gold bangles catching the stage cyan. "Deal — only if you dance front row when I drop it."',
        bond: 6,
        spark: 7,
      },
      {
        text: '"You own this whole waterfront when the sun goes down."',
        tone: 'flirt',
        response: 'She leans over the console with a sultry smile. "Wait till I pull you up to the rooftop pool at The Thirty-Ninth."',
        bond: 5,
        spark: 9,
      },
      {
        text: '"Indie crew sticks together — keep Brickell out of your booth."',
        tone: 'honest',
        response: '"Preach," Jali smiles, bumping knuckles over the faders. "Real sound, real riders. Nobody buys my setlist."',
        bond: 6,
        trust: 6,
      },
    ],
    hangout: {
      label: 'Midnight Brickell rooftop soundcheck with Jali',
      sub: '1 slot · Bond +7 · Spark +10',
      energy: 6,
      intro: 'Wind blowing 39 stories over the glowing harbor while Jali cues unreleased bass stems straight into the Miami night.',
      response: 'She slips one headphone over your ear, standing close by the rail. "Whole city down there, and I still only hear your ski out front."',
      bond: 7,
      trust: 6,
      spark: 10,
    },
  },
  {
    id: 'nour',
    name: 'Nour',
    fullName: 'Nour Haddad',
    role: 'International Tour Liaison',
    gender: 'female',
    romance: true,
    accent: '#18a878',
    model3d: 'nour',
    slots: {
      e: { x: 4.2, z: 3.4, yaw: -2.1, zone: 'basin', zoneLabel: 'Basin Overlook' },
      n: { x: -9.8, z: -3.2, yaw: 1.0, zone: 'bar', zoneLabel: 'Velvet Deck' },
    },
    offLocation: 'Tour Hotel Brickell',
    greetings: {
      m: 'Doha’s roster locks soon. Make sure your entry paperwork stays clean.',
      a: 'Miami is louder than the Mediterranean — I kind of love it.',
      e: 'Biscayne at sunset reminds me of home, only with better music and faster hulls.',
      n: 'Emerald silk and warm salt air. Tell me your favorite secret spot on this bay.',
    },
    replies: [
      {
        text: '"Hop on #40 at midnight and I’ll show you Stiltsville."',
        tone: 'flirt',
        response: 'Nour’s dark eyes linger warmly. "Now that sounds like an invitation worth breaking curfew for."',
        bond: 5,
        spark: 9,
      },
      {
        text: '"We’re bringing Bay 7 all the way to Doha."',
        tone: 'honest',
        response: '"I hope you do," Nour says softly. "The tour needs riders with real heart."',
        bond: 5,
        trust: 6,
      },
      {
        text: '"Tired of tour officials burying privateers under paperwork?"',
        tone: 'bold',
        response: 'She lowers her voice, smiling cleanly. "Sign early tomorrow before Brito stamps the manifest — I’ll keep Bay 7 stamped priority."',
        bond: 5,
        trust: 7,
        spark: 4,
      },
    ],
    hangout: {
      label: 'Late bayfront walk & mint tea with Nour',
      sub: '1 slot · $30 · Trust +6 · Spark +10',
      cost: 30,
      energy: 4,
      intro: 'Away from hotel briefings and manifests, talking softly beside moored sailboats while emerald lanterns ripple across the slip.',
      response: 'Nour tucks a dark curl behind her ear, smiling up at you. "When we hit Doha next month, find me before the players’ dinner."',
      bond: 7,
      trust: 6,
      spark: 10,
    },
  },
  {
    id: 'quinn',
    name: 'Quinn',
    fullName: 'Quinn Mercer',
    role: 'Tour Docuseries Director',
    gender: 'female',
    romance: true,
    accent: '#ff7048',
    model3d: 'quinn',
    slots: {
      a: { x: -1.8, z: 0.8, yaw: 0.4, zone: 'basin', zoneLabel: 'Basin Pier' },
      n: { x: 8.4, z: -1.0, yaw: -1.3, zone: 'stage', zoneLabel: 'East Jetty' },
    },
    offLocation: 'Editing Suite',
    greetings: {
      m: 'Golden light’s burning off fast — give me one real quote before you suit up.',
      a: 'Everyone wants to look polished on camera. You and Nico? That tension is pure cinema.',
      e: 'Camera’s packed away for the night. Off the record feels better anyway.',
      n: 'No mic, no lens, just bay breeze. Tell me the real story behind Bay 7.',
    },
    replies: [
      {
        text: '"Off the record? You’re the best frame on this whole dock."',
        tone: 'flirt',
        response: 'Quinn smirks, emerald eyes flashing. "Careful. I’m usually the one behind the lens, not blushing."',
        bond: 5,
        spark: 8,
      },
      {
        text: '"Film the Dawn Duel — let the water do the talking."',
        tone: 'cool',
        response: '"Love that," Quinn says. "Keep winning and you’re the whole season premiere."',
        bond: 5,
        trust: 5,
      },
      {
        text: '"Cut the glossy sponsor montage. Show the late wrenches and busted knuckles."',
        tone: 'honest',
        response: 'Quinn taps her slate pen with sudden respect. "Yes! That’s the only cut worth airing. Let’s shoot Bay 7 at dusk."',
        bond: 6,
        trust: 6,
        spark: 4,
      },
    ],
    hangout: {
      label: 'Midnight rough-cut screening in Quinn’s edit suite',
      sub: '1 slot · Spark +9 · +300 Clout trailer boost',
      energy: 5,
      intro: 'Warm glow of dual color-grading monitors in Brickell, raw spray footage paused on frame as Quinn pours two glasses.',
      response: 'She shuts down the timeline early, smiling across the armrest. "Your close-ups don’t even need color grading, #40."',
      bond: 7,
      trust: 5,
      spark: 9,
    },
  },
  {
    id: 'hap',
    name: 'Hap',
    fullName: 'Hap Boykin',
    role: '80s Offshore Legend · Keys Veteran',
    gender: 'male',
    romance: false,
    accent: '#4ea8de',
    model3d: 'hap',
    slots: {
      m: { x: 5.2, z: -1.2, yaw: -1.6, zone: 'basin', zoneLabel: 'Basin Rail' },
      a: { x: -8.8, z: -1.8, yaw: 1.1, zone: 'bar', zoneLabel: 'Café Sereno' },
    },
    offLocation: 'Haulover Inlet',
    greetings: {
      m: 'Tide’s turning in twenty minutes, kid. Watch the inner marker — chop stacks up quick there.',
      a: 'Best Cuban coffee on the water, right here. Boyd ever offers you a "free" favor, count your fingers after.',
      e: 'Thirty years on Biscayne and she still surprises me every sunset.',
      n: 'Even old dogs turn in before midnight.',
    },
    replies: [
      {
        text: '"What’s the real history between you and Boyd?"',
        tone: 'honest',
        response: 'Hap chuckles low behind his silver beard. "Nineteen eighty-eight, two hulls, one storm off Key Largo. Ask me again over rum."',
        bond: 5,
        trust: 6,
      },
      {
        text: '"Any secret to shaving half a second off the Basin hairpin?"',
        tone: 'cool',
        response: '"Feather off a beat early, let the chine bite deep, then pin it flat before the buoy clears your knee."',
        bond: 4,
        trust: 4,
      },
      {
        text: '"Tell me how my old man’s generation ran this inlet."',
        tone: 'playful',
        response: 'Hap grins through salt spray. "Flat-bottom fiberglass, zero telemetry, and a thermos of black coffee bolted next to the steering!"',
        bond: 6,
        trust: 5,
      },
    ],
    hangout: {
      label: 'Coffee & Old Florida swell clinic with Hap',
      sub: '1 slot · $20 · Trust +7 · Energy +8',
      cost: 20,
      energy: 0,
      intro: 'Tin cups at Sereno followed by a slow shoreline walk reading cross-chop winds off Key Biscayne.',
      response: 'Hap taps the side of his cap toward #40. "Keep that nose dry over two and nobody on this bay catches you, kid."',
      bond: 7,
      trust: 7,
    },
  },
  {
    id: 'yoyi',
    name: 'Yoyi',
    fullName: 'Yoyi Delgado',
    role: 'Beatmaker · Childhood Friend from Hialeah',
    gender: 'male',
    romance: false,
    accent: '#30e6d8',
    model3d: 'yoyi',
    slots: {
      a: { x: 9.6, z: -4.4, yaw: -1.4, zone: 'stage', zoneLabel: 'East Sound Stage' },
      n: { x: 8.6, z: -5.8, yaw: -1.2, zone: 'stage', zoneLabel: 'East Sound Stage', preferDance: true },
    },
    offLocation: 'Hialeah Beat Studio',
    greetings: {
      m: 'Bro, you actually up before ten? Chela must’ve thrown water on you.',
      a: 'Testing a new 808 bounce on the jetty speakers. Whole marina’s about to hear Hialeah!',
      e: 'Sunset crowd’s rolling in thick — watch the Velvet Deck fill up.',
      n: 'Tonight’s electric, fam! Whole crew’s out on the boards!',
    },
    replies: [
      {
        text: '"That new beat hits heavy. Drop it when I hit the finish gantry."',
        tone: 'playful',
        response: '"Say less! When #40 takes P1 I’m blowing the east speakers out!"',
        bond: 6,
        trust: 4,
      },
      {
        text: '"Don’t tell Chela I skipped breakfast at the carport."',
        tone: 'honest',
        response: 'Yoyi laughs loud. "Bro, she already texted me to bring you two pastelitos! Eat first or she’s calling both of us."',
        bond: 5,
        trust: 5,
      },
      {
        text: '"Brickell money’s circling Bay 7. Watch who’s whispering by the decks."',
        tone: 'cool',
        response: '"Copy that, fam. I got eyes on the soundstage rail — nobody sneaks a runner past us."',
        bond: 5,
        trust: 6,
      },
    ],
    hangout: {
      label: 'Midnight East Jetty beat session & pastelitos with Yoyi',
      sub: '1 slot · Bond +8 · Clout Boost',
      energy: 4,
      intro: 'Two folding chairs behind the East Stage amps, Hialeah pastelitos from Chela’s block, and basslines echoing off dark hulls.',
      response: 'Yoyi daps you up hard as the sub drops. "From racing milk crates in Hialeah alleys to Bay 7, fam. We’re really here."',
      bond: 8,
      trust: 6,
    },
  },
  {
    id: 'boyd',
    name: 'Boyd',
    fullName: 'Boyd Halvorsen',
    role: 'The Book · Stiltsville Fixer',
    gender: 'male',
    romance: false,
    accent: '#e2b857',
    model3d: 'boyd',
    slots: {
      n: { x: 3.4, z: 6.2, yaw: -2.4, zone: 'basin', zoneLabel: 'South Yacht Slip' },
    },
    offLocation: 'Stiltsville Stilt House',
    greetings: {
      m: 'Morning isn’t my hour, Captain.',
      a: 'Come out to Stiltsville if you want to talk numbers.',
      e: 'Yachts are idling. Odds are moving.',
      n: 'Good evening, Captain. The bay’s quiet tonight — my favorite time to make investments.',
    },
    replies: [
      {
        text: '"What’s in the trailer on the US legs, Boyd?"',
        tone: 'bold',
        response: 'Boyd smiles calmly, silver hair gleaming under the pier lamp. "Freight. And a very long memory for loyalty."',
        bond: 3,
        trust: 2,
      },
      {
        text: '"Keep my odds sharp for the Basin Revival."',
        tone: 'cool',
        response: '"Already moved you from six-to-one down to three-to-one after Havasu. Don’t make me look foolish."',
        bond: 4,
        trust: 4,
      },
      {
        text: '"Never lie to you, never snitch — that’s my only rule on your dock."',
        tone: 'honest',
        response: 'Boyd tilts his silver head slightly, satisfied. "Rare manners in modern Miami, Captain. Remember that when the heavy envelopes come out."',
        bond: 5,
        trust: 6,
      },
    ],
    hangout: {
      label: 'Private high-stakes card cut with Boyd',
      sub: '1 slot · +$220 house action · Trust +5',
      energy: 5,
      intro: 'Two crystal glasses of neat rum in the shade of the stilt porch, cards whispering over emerald felt while snook dart under the pilings.',
      response: 'Boyd slides a clean stack of bills across without counting. "Never gamble what you can’t carry out through the inlet, Captain."',
      bond: 5,
      trust: 5,
      cash: 220,
    },
  },
  {
    id: 'mateo',
    name: 'Mateo',
    fullName: 'Mateo Silva',
    role: 'Carbon Hull Fabricator',
    gender: 'male',
    romance: false,
    accent: '#8da4b8',
    model3d: 'mateo',
    slots: {
      m: { x: -5.4, z: -10.8, yaw: 0.6, zone: 'bay7', zoneLabel: 'West Apron' },
    },
    offLocation: 'River Yard',
    greetings: {
      m: 'Your gelcoat took a buoy kiss at Havasu. Bring #40 by the yard and I’ll shave four pounds off the sponsons.',
      a: 'Resin cures best in Miami heat.',
      e: 'Wrapping up a carbon intake scoop.',
      n: 'Long day in the glass dust.',
    },
    replies: [
      {
        text: '"Four pounds off the sponsons? Name your price."',
        tone: 'honest',
        response: '"Win the Basin first, then we talk carbon weave."',
        bond: 5,
        trust: 5,
      },
      {
        text: '"Keep watching Bay 7 cameras tonight — Altamar’s crew looks nervous."',
        tone: 'bold',
        response: 'Mateo taps his phone with a tight nod. "Motion alerts stay piped straight to my bench all night. Nobody touches #40 unseen."',
        bond: 5,
        trust: 6,
      },
      {
        text: '"Show me that vacuum-bagged intake scoop off the mold."',
        tone: 'cool',
        response: '"Cleanest carbon pull in Dade County," Mateo smiles, knocking on the hull. "Zero air pockets, sharp bite."',
        bond: 5,
        trust: 4,
      },
    ],
    hangout: {
      label: 'Sand & lay carbon hull strakes with Mateo',
      sub: '1 slot · Trust +7 · +$140 scrap shop split',
      energy: 8,
      intro: 'Dust masks down under amber shop lamps, wet sanding carbon chine rails until #40 slices water clean.',
      response: 'Mateo runs his palm smoothly down the strake edge. "Zero drag off that corner now, boss. Go eat."',
      bond: 6,
      trust: 7,
      cash: 140,
    },
  },
  {
    id: 'ari',
    name: 'Ari',
    fullName: 'Ari Lindqvist',
    role: 'Biscayne Marine Scientist',
    gender: 'male',
    romance: true,
    accent: '#2ec4b6',
    model3d: 'ari',
    slots: {
      m: { x: 2.8, z: -3.2, yaw: -0.9, zone: 'basin', zoneLabel: 'Basin Pier' },
    },
    offLocation: 'Seagrass Flats',
    greetings: {
      m: 'Stay inside the outer channel buoys today — seagrass beds are crystal clear at slack tide.',
      a: 'Just logged two manatees off Virginia Key.',
      e: 'Best water visibility all month.',
      n: 'Night tide’s coming in strong.',
    },
    replies: [
      {
        text: '"Deal — I’ll keep #40 clean in the deep channel."',
        tone: 'honest',
        response: 'Ari smiles, green eyes brightening. "Appreciate a racer who actually knows the bay."',
        bond: 5,
        trust: 6,
        spark: 4,
      },
      {
        text: '"You look way better out in sun spray than in lab reports."',
        tone: 'flirt',
        response: 'Ari laughs quietly, tucking a wet lock behind one ear. "Only because most racers never stick around after checkered flags to look."',
        bond: 5,
        spark: 8,
      },
      {
        text: '"Where’s the cleanest current line when wind picks up off Stiltsville?"',
        tone: 'cool',
        response: '"Two boat-lengths west of the pilings on a falling tide," Ari says warmly. "Saves ten percent chop."',
        bond: 4,
        trust: 6,
      },
    ],
    hangout: {
      label: 'Sunset skiff cruise across the seagrass shelf with Ari',
      sub: '1 slot · Bond +7 · Spark +8',
      energy: 5,
      intro: 'Drifting quietly over glowing turquoise flats past Stiltsville while silver stingrays glide underneath the clear skiff.',
      response: 'Ari pulls in the line as peach sunlight fades over Brickell. "You’re the first racer who ever knew when to cut the engine."',
      bond: 7,
      trust: 6,
      spark: 8,
    },
  },
  {
    id: 'teo',
    name: 'Teo',
    fullName: 'Teo Navarro',
    role: 'Tour Freight & Logistics Boss',
    gender: 'male',
    romance: true,
    accent: '#d8b482',
    model3d: 'teo',
    slots: {
      e: { x: 1.6, z: -11.4, yaw: -0.2, zone: 'bay7', zoneLabel: 'Team Hauler' },
    },
    offLocation: 'Port of Miami Freight Yard',
    greetings: {
      m: 'Containers leave Miami on time or not at all.',
      a: 'Checking manifests for the Doha air-freight crates.',
      e: 'Hauler’s staged on the rear apron. Make sure your crate weight stays honest.',
      n: 'One quiet espresso before the port shift.',
    },
    replies: [
      {
        text: '"Appreciate you holding a slot on the rig for Bay 7."',
        tone: 'honest',
        response: 'Teo gives a smooth, knowing nod. "Good racers are always worth making room for."',
        bond: 5,
        trust: 5,
      },
      {
        text: '"You stay this sharp under port lights every midnight?"',
        tone: 'flirt',
        response: 'Teo’s dark gaze lingers a second longer than business requires, mouth curving cleanly. "Only when the right rider stops by the rig."',
        bond: 4,
        spark: 8,
      },
      {
        text: '"Does Boyd think you’re taking over the river book?"',
        tone: 'bold',
        response: 'He keeps his voice calm, scanning the apron. "Boyd’s getting tired. Freight keeps moving cleanly — whoever signs the slip."',
        bond: 5,
        trust: 5,
        spark: 4,
      },
    ],
    hangout: {
      label: 'Late midnight espresso by the Port gantry with Teo',
      sub: '1 slot · Bond +6 · Spark +9',
      energy: 5,
      intro: 'Steam rising off fresh cafecito in the glow of towering Port of Miami cranes while ships hum out through Government Cut.',
      response: 'Teo taps the hood of his truck with quiet confidence. "Stay fast, keep your manifest clean, and nobody locks you out of Europe."',
      bond: 6,
      trust: 6,
      spark: 9,
    },
  },
  {
    id: 'yanet',
    name: 'Yanet',
    fullName: 'Yanet Morales',
    role: 'Sister · Bay 7 Ops & Ledger Boss',
    gender: 'female',
    romance: false,
    accent: '#ff7a8a',
    model3d: 'yanet',
    slots: {
      m: { x: -0.6, z: -6.4, yaw: -0.15, zone: 'bay7', zoneLabel: 'Bay 7 Apron' },
      a: { x: -5.8, z: -5.8, yaw: 0.7, zone: 'bay7', zoneLabel: 'Bay 7 Shop' },
      e: { x: -7.4, z: 0.4, yaw: 1.4, zone: 'bar', zoneLabel: 'Café Sereno' },
    },
    offLocation: 'Westchester & Bay 7 Books',
    greetings: {
      m: 'Don’t look at the checkered grid-girl fit — I can out-audit Vos Capital and still beat you to the colada window before eight.',
      a: 'I circled Clause 14 in red ink twice. If you sign something stupid because Elena showed up in black vinyl and lace, I’m telling Chela.',
      e: 'Golden hour, cold mojito, and half the marina staring at our pit bay. Tell me we actually made rent today.',
      n: 'Lock the toolbox before you go chasing trouble on Velvet Deck, hermanito.',
    },
    replies: [
      {
        text: '"Nobody reads a contract sharper than you, Yanet."',
        tone: 'honest',
        response: 'Yanet smirks, tapping her phone against your shoulder. "Damn right. Somebody in this family has to keep our hull out of repossession."',
        bond: 5,
        trust: 6,
      },
      {
        text: '"Quit worrying — I’ll clear the whole entry tab on the water."',
        tone: 'bold',
        response: 'She raises an eyebrow, half-smiling. "Put the purse on my desk first, hotshot. Then you can brag."',
        bond: 4,
        trust: 4,
      },
      {
        text: '"Bay 7 looks like a Swim Week pit grid when you show up."',
        tone: 'playful',
        response: 'Yanet spins her sunglasses on one finger. "South Beach rule number one: never look broke when negotiating with sharks."',
        bond: 6,
      },
    ],
    hangout: {
      label: 'Audit sponsor traps over colada with Yanet',
      sub: '1 slot · Trust +8 · +$150 fee rebate found',
      energy: 6,
      intro: 'Yanet spreads the Bay 7 invoices across a sunlit Sereno table and shreds every hidden marina surcharge with a red pen.',
      response: '"Found a hundred-fifty bucks in duplicate dock fees," she grins, sliding the cash across. "You race, I’ll keep the wolves fed."',
      bond: 6,
      trust: 8,
      cash: 150,
    },
  },
  {
    id: 'vos',
    name: 'VOS',
    fullName: 'Elena "VOS" Vance',
    role: 'Brickell Key Venture Shark · Clause 14',
    gender: 'female',
    romance: true,
    accent: '#e11d48',
    model3d: 'vos',
    slots: {
      a: { x: -9.2, z: 3.4, yaw: 1.2, zone: 'bar', zoneLabel: 'Velvet VIP Deck' },
      e: { x: 7.4, z: -0.6, yaw: -1.3, zone: 'stage', zoneLabel: 'East Yacht Overlook' },
      n: { x: -11.4, z: 4.0, yaw: 0.85, zone: 'bar', zoneLabel: 'Velvet Deck VIP' },
    },
    offLocation: 'Brickell Key Glass Villa',
    greetings: {
      m: 'I don’t wake up before ten unless a hull is breaking sixty knots.',
      a: 'You look even more dangerous off the ski. Still scared of Clause 14, or ready to see what my money buys?',
      e: 'Sunset on Biscayne makes everyone honest. Step closer — I only negotiate in whispers after six.',
      n: 'Black vinyl, French lace, and a fifteen-thousand-dollar wire waiting on one signature. Tempted yet?',
    },
    replies: [
      {
        text: '"Forget Clause 14 — what’s the clause that gets me past the Brickell Key gate?"',
        tone: 'flirt',
        response: 'Elena’s crimson lips curve into a slow, predatory smile. "Win two heats and stop knocking on the front gate. I’ll leave the private dock lit."',
        bond: 4,
        spark: 9,
      },
      {
        text: '"You buy racers like racehorses. I don’t wear anyone’s bridle."',
        tone: 'bold',
        response: 'Her eyes flash with genuine heat. "Good. Obedient riders bore me to tears. Keep fighting me — it’s half the thrill."',
        bond: 5,
        trust: 4,
        spark: 6,
      },
      {
        text: '"Tell me straight — what do you really want out of this tour?"',
        tone: 'honest',
        response: '"A champion who makes Altamar sweat," she murmurs, brushing a stray hair back. "And someone bold enough to match my pulse."',
        bond: 4,
        trust: 6,
        spark: 5,
      },
    ],
    hangout: {
      label: 'Private penthouse martini with Elena "VOS"',
      sub: '1 slot · $60 · Spark +11 · High-stakes',
      cost: 60,
      energy: 6,
      intro: 'Velvet booth in the back corner of the deck — top-shelf gin, ice clinking, and zero witnesses within earshot.',
      response: 'She traces the rim of her glass, leaning close enough for you to catch jasmine and smoke. "Careful," she breathes. "Most people who play my game never want out."',
      bond: 7,
      trust: 5,
      spark: 11,
    },
  },
  {
    id: 'soraya',
    name: 'Soraya',
    fullName: 'Soraya Del Mar',
    role: 'Haulover Superyacht Hostess · VIP Queen',
    gender: 'female',
    romance: true,
    accent: '#06d6d6',
    model3d: 'soraya',
    slots: {
      m: { x: 8.4, z: 0.8, yaw: -1.6, zone: 'stage', zoneLabel: 'East Jetty Overlook' },
      a: { x: 7.6, z: 1.6, yaw: -2.0, zone: 'stage', zoneLabel: 'East Jetty Overlook' },
      e: { x: -2.8, z: 6.2, yaw: 0.6, zone: 'basin', zoneLabel: 'South Yacht Slip' },
      n: { x: 7.4, z: 1.2, yaw: -1.7, zone: 'stage', zoneLabel: 'East Stage', preferDance: true },
    },
    offLocation: 'Haulover Sandbar Charter',
    greetings: {
      m: 'Salt air, liquid chrome, and the only racer in Miami who makes my heart race faster than twin-turbo yacht engines.',
      a: 'Haulover Sandbar party starts at three, but I’d skip the whole charter if you’ve got room behind you on #40.',
      e: 'Look at that sunset hitting the bay. Tell me you aren’t spending tonight alone in a grease pit.',
      n: 'Don’t just stand there watching me dance — come closer before the DJ drops the next track.',
    },
    replies: [
      {
        text: '"Chrome gold string bikini and diamond body chains? You’re wrecking the whole fleet."',
        tone: 'flirt',
        response: 'Soraya laughs low, stepping right into your space with amber-green eyes gleaming. "Not the whole fleet, baby. Just you."',
        bond: 5,
        spark: 10,
      },
      {
        text: '"Hop on #40 — I’ll beat the charter yacht back to Haulover."',
        tone: 'bold',
        response: 'She bites her glossy lip, thrilled. "Hold on tight? Please. I’m grabbing your waist and never letting go."',
        bond: 5,
        spark: 8,
      },
      {
        text: '"Who’s really dropping big money on the sandbar this week?"',
        tone: 'cool',
        response: '"Half of Brickell and two scouts watching your lap times," she whispers against your ear. "Stick close to me and I’ll introduce you to the right tables."',
        bond: 4,
        trust: 6,
        spark: 4,
      },
    ],
    hangout: {
      label: 'Midnight aft-deck swim & champagne with Soraya',
      sub: '1 slot · $50 · Spark +12',
      cost: 50,
      energy: 6,
      intro: 'Warm turquoise under-hull lights glow off the stern while Miami’s skyline shimmers across black glass water.',
      response: 'Soraya pulls you by the wrist into the warm salt breeze, laughing softly against your collarbone. "Best night on Biscayne all season — and we’re barely started."',
      bond: 8,
      trust: 4,
      spark: 12,
    },
  },
  {
    id: 'kendra',
    name: 'Kendra',
    fullName: 'Kendra "Viper" Cruz',
    role: 'Midnight Outlaw Racer · Nico’s Fiery Ex',
    gender: 'female',
    romance: true,
    accent: '#00f5d4',
    model3d: 'kendra',
    slots: {
      m: { x: -5.2, z: 7.8, yaw: 0.9, zone: 'basin', zoneLabel: 'West Launch Pier' },
      e: { x: 5.2, z: -3.2, yaw: -1.1, zone: 'basin', zoneLabel: 'East Pit Apron' },
      n: { x: -1.6, z: 7.4, yaw: 0.5, zone: 'basin', zoneLabel: 'Midnight Launch Slip' },
    },
    offLocation: 'Port Channel Outlaw Runs',
    greetings: {
      m: 'Heard you’re gunning for Nico’s crown. Good — someone needs to bruise that pretty ego.',
      a: 'Daylight’s for tourists. Come find me when the channel lights flicker on.',
      e: 'Crimson lace, cyan harness, fresh race gas in the tank. Ready to do something reckless tonight?',
      n: 'No buoys, no officials, just moonlight and throttle down the cut. You fast enough to keep up with me?',
    },
    replies: [
      {
        text: '"Nico’s loss is my favorite plot twist in Miami."',
        tone: 'flirt',
        response: 'Kendra grins like a razor, tracing a finger lightly down your sleeve. "Careful. Kissing Nico’s ex makes you public enemy number one — and I love an audience."',
        bond: 5,
        spark: 10,
      },
      {
        text: '"Give me the midnight buoy line — I’ll race you nose to nose."',
        tone: 'bold',
        response: 'Her cyan-lined eyes blaze. "Loser buys tequila and does whatever the winner dares. Deal?"',
        bond: 6,
        trust: 4,
        spark: 8,
      },
      {
        text: '"Why’d you really walk out on Altamar Racing?"',
        tone: 'honest',
        response: '"Because Nico wanted a trophy on the bow, not a rider who beat his split times," Kendra says quietly, softening when you don’t flinch.',
        bond: 5,
        trust: 7,
        spark: 5,
      },
    ],
    hangout: {
      label: 'Illegal moonlit channel blast with Kendra',
      sub: '1 slot · Energy -10 · Spark +11 · +$200 side pot',
      energy: 10,
      intro: 'Kill switches clipped, running lights dark, two supercharged hulls tearing past the causeway pilings at midnight.',
      response: 'Chest heaving and drenched in spray, Kendra laughs wildly and leans her forehead against yours on the dock. "God, I missed racing someone with actual nerve."',
      bond: 7,
      trust: 6,
      spark: 11,
      cash: 200,
    },
  },
  {
    id: 'dante',
    name: 'Dante',
    fullName: 'Dante Reyes',
    role: 'South Beach VIP Promoter · Boyd’s Fixer',
    gender: 'male',
    romance: true,
    accent: '#c026d3',
    model3d: 'dante',
    slots: {
      a: { x: -11.4, z: 1.8, yaw: 1.0, zone: 'bar', zoneLabel: 'Velvet Deck' },
      e: { x: -7.8, z: -6.2, yaw: 0.6, zone: 'bar', zoneLabel: 'West Apron VIP' },
      n: { x: -6.8, z: -1.6, yaw: 1.1, zone: 'bar', zoneLabel: 'Velvet Entrance' },
    },
    offLocation: 'South Beach Penthouse Club',
    greetings: {
      m: 'If you see me before noon, somebody owes Boyd a lot of money.',
      a: 'Sheer mesh unbuttoned, espresso cold, whole South Beach guestlist in my back pocket. Looking for an upgrade?',
      e: 'Velvet rope opens at nine, but for you there isn’t a rope in Miami that stays closed.',
      n: 'Tonight’s electric. Stay close to me and you’ll leave with a table, a purse, or my hotel key.',
    },
    replies: [
      {
        text: '"Unbuttoned sheer mesh and baroque gold at the docks — showing off for me?"',
        tone: 'flirt',
        response: 'Dante’s dark eyes drop slowly and lift with a wicked grin. "It’s ninety degrees in Miami, cariño. And you’re making it a hundred."',
        bond: 5,
        spark: 9,
      },
      {
        text: '"Tell Boyd I pay my debts on the water, not in back rooms."',
        tone: 'bold',
        response: 'He lets out a low, appreciative laugh. "I like fire. Makes my job way more entertaining when the racer bites back."',
        bond: 4,
        trust: 5,
        spark: 5,
      },
      {
        text: '"Put my name on the South Beach VIP list — I need sponsors watching."',
        tone: 'cool',
        response: '"Done. Front booth, bottle sparklers, cameras aimed right at you," Dante winks. "Just save me the last dance."',
        bond: 5,
        trust: 5,
        spark: 6,
      },
    ],
    hangout: {
      label: 'VIP rooftop bottle service & after-hours with Dante',
      sub: '1 slot · $45 · Spark +10 · Bond +7',
      cost: 45,
      energy: 6,
      intro: 'Neon reflections over South Beach, private balcony overlooking the ocean, bass vibrating through the floorboards.',
      response: 'Dante slides his hand smoothly along the railing beside yours, voice velvet-low. "Half this city chases clout. You actually live on the edge. Don’t go home yet."',
      bond: 7,
      trust: 5,
      spark: 10,
    },
  },
  {
    id: 'zara',
    name: 'Zara',
    fullName: 'Zara Solis',
    role: 'Swim Week Cover Star · Vale’s Rival',
    gender: 'female',
    romance: true,
    accent: '#c084fc',
    model3d: 'zara',
    slots: {
      m: { x: -8.2, z: -4.4, yaw: 1.0, zone: 'bar', zoneLabel: 'Café Sereno' },
      a: { x: -3.4, z: 5.6, yaw: 0.8, zone: 'basin', zoneLabel: 'Sun Pier' },
      e: { x: 0.8, z: 4.8, yaw: -0.4, zone: 'basin', zoneLabel: 'Basin Promenade' },
      n: { x: 10.6, z: -0.2, yaw: -1.8, zone: 'stage', zoneLabel: 'East Stage VIP', preferDance: true },
    },
    offLocation: 'Faena Beach Swim Week',
    greetings: {
      m: 'Don’t tell Valentina I’m drinking colada on her pier — actually, please do. She hates when I look better in sunrise light.',
      a: 'Holographic pink chrome, diamond chains, and zero shade on the pier. Come closer — photographers love a fast racer next to me.',
      e: 'Every guy on Brickell offers me yachts. You’re the only one who smells like race fuel and ocean spray.',
      n: 'The lights on East Stage hit just right. Dance with me so Vale sees who owns tonight.',
    },
    replies: [
      {
        text: '"Forget the Swim Week runway — you just stopped traffic on the Basin."',
        tone: 'flirt',
        response: 'Zara’s icy-blue eyes melt into pure allure, leaning in with a teasing smile. "Careful, babe. Talk like that and I’ll cancel my Milan flight."',
        bond: 5,
        spark: 10,
      },
      {
        text: '"You and Vale always this competitive?"',
        tone: 'playful',
        response: 'She tosses her platinum waves back, laughing. "Oh, honey, we compete over covers, yachts, and apparently… you."',
        bond: 5,
        spark: 8,
      },
      {
        text: '"Put your brand on my cowling — I’ll get you front-page spray shots."',
        tone: 'bold',
        response: '"Now you’re speaking my language," Zara purrs. "Win the next heat and I’ll shoot my cover spread right on your ski."',
        bond: 5,
        trust: 6,
        spark: 6,
      },
    ],
    hangout: {
      label: 'Sunset Swim Week private yacht shoot with Zara',
      sub: '1 slot · $40 · Spark +11 · +$180 promo bonus',
      cost: 40,
      energy: 6,
      intro: 'Golden light across Biscayne, crystal chains glittering in the sea wind, cameras clicking until Zara waves the whole crew off the deck.',
      response: 'Once it’s just the two of you on the sunpad, Zara smiles up at you through her lashes. "Way better without the cameras. Kiss me before sunset fades."',
      bond: 7,
      trust: 4,
      spark: 11,
      cash: 180,
    },
  },
  {
    id: 'paloma',
    name: 'Paloma',
    fullName: 'Paloma "La Jefa" Castillo',
    role: 'Little Havana Rum-Runner & VIP Queen',
    gender: 'female',
    height: 1.76,
    romance: true,
    accent: '#f59e0b',
    model3d: 'paloma',
    slots: {
      a: { x: -8.6, z: -6.2, yaw: 0.8, zone: 'bar', zoneLabel: 'Sereno VIP Lounge' },
      e: { x: -3.6, z: -1.8, yaw: 0.5, zone: 'basin', zoneLabel: 'Basin Promenade' },
      n: { x: -6.8, z: 4.8, yaw: 1.2, zone: 'bar', zoneLabel: 'Velvet Deck VIP' },
    },
    offLocation: 'Calle Ocho Private Lounge',
    greetings: {
      m: 'Queens don’t clock in before noon, mi amor.',
      a: 'Leopard lace in broad daylight and nobody in this marina dares look away. Come talk to a real woman.',
      e: 'Golden hour brings out every pretender on Brickell. Good thing you’re the real deal.',
      n: 'My booth’s already pouring aged rum and half of South Beach wants my attention. Lucky for you I’m bored with them.',
    },
    replies: [
      {
        text: '"You walk onto this pier like you own Biscayne Bay."',
        tone: 'flirt',
        response: 'Paloma’s smoky dark eyes lock onto yours, ruby lips curving slowly. "I own half of it, cariño. Come closer and maybe I’ll share the rest."',
        bond: 5,
        spark: 10,
      },
      {
        text: '"Boyd thinks he runs the docks. What’s your move?"',
        tone: 'bold',
        response: 'She lets out a rich, velvet laugh. "Boyd counts crates. I know who drinks with who after midnight. Win Saturday and I’ll back your freight."',
        bond: 5,
        trust: 6,
        spark: 6,
      },
      {
        text: '"Pour me a glass of the good stuff — I’ve earned it."',
        tone: 'cool',
        response: '"Bold. I like that," Paloma purrs, brushing gold-cuffed hair off her shoulder. "Let’s see if you can handle my pace."',
        bond: 5,
        spark: 7,
      },
    ],
    hangout: {
      label: 'Midnight Calle Ocho rum & salsa with Paloma',
      sub: '1 slot · $55 · Spark +12 · Trust +5',
      cost: 55,
      energy: 7,
      intro: 'Warm Cuban brass spilling out of a back-room terrace, velvet cushions, and Paloma pulling you straight onto the floor.',
      response: 'Her hands linger at the back of your neck as the song slows, breathless and smiling. "Finally someone in Miami who doesn’t flinch when the heat climbs."',
      bond: 8,
      trust: 5,
      spark: 12,
    },
  },
  {
    id: 'amara',
    name: 'Amara',
    fullName: 'Amara Okafor',
    role: 'Biscayne PWC Stunt Queen & DJ',
    gender: 'female',
    height: 1.75,
    romance: true,
    accent: '#facc15',
    model3d: 'amara',
    slots: {
      a: { x: 0.6, z: 8.6, yaw: -3.0, zone: 'basin', zoneLabel: 'Basin Launch Pier' },
      e: { x: 10.6, z: 1.2, yaw: -1.5, zone: 'stage', zoneLabel: 'East Sound Stage', preferDance: true },
      n: { x: 8.4, z: -3.2, yaw: -1.5, zone: 'stage', zoneLabel: 'East Stage Booth', preferDance: true },
    },
    offLocation: 'Wynwood Bass & Wave Park',
    greetings: {
      m: 'Wait till noon — I’m still spinning the sunrise after-party in Wynwood.',
      a: 'Flat water’s boring. Wait till the yacht wakes roll in — I’m throwing a full backflip off the pier swell.',
      e: 'Bassline’s live, neon’s popping, and the crowd’s already electric. Come dance by the speakers.',
      n: 'Checkered bikini, full volume, zero chill. You riding my wave tonight or watching from shore?',
    },
    replies: [
      {
        text: '"Neon eyeliner, gold braids, and backflips — nobody touches your energy."',
        tone: 'flirt',
        response: 'Amara flashes a dazzling, fearless grin and bumps her shoulder into yours. "Keep hyping me like that and you’re coming backstage after my set."',
        bond: 5,
        spark: 10,
      },
      {
        text: '"Show me that wake-launch trick on #40 — I’ll match it."',
        tone: 'bold',
        response: 'Her laugh rings across the dock. "Oh, you’ve got guts! If you land it dry, first three rounds at Velvet are mine."',
        bond: 6,
        trust: 5,
        spark: 7,
      },
      {
        text: '"Spin my walkout track before the Basin heat."',
        tone: 'playful',
        response: '"Deal! I’ll drop a bassline so loud Nico’s mirrors rattle on the starting line."',
        bond: 6,
        trust: 5,
      },
    ],
    hangout: {
      label: 'Freestyle wake jumps & sunset DJ booth with Amara',
      sub: '1 slot · Energy -9 · Spark +11 · +$160 crowd tip pot',
      energy: 9,
      intro: 'Big air off a passing yacht wake, salt spray glittering in the sunset, then straight up to the East Stage decks.',
      response: 'Amara slips her headphones over one ear and pulls you close behind the mixer, grinning wildly. "Best partner on water AND on the decks."',
      bond: 7,
      trust: 6,
      spark: 11,
      cash: 160,
    },
  },
  {
    id: 'chloe',
    name: 'Chloe',
    fullName: 'Chloe "Peaches" Delacroix',
    role: 'Haulover Bikini Legend · Sandbar Siren',
    gender: 'female',
    height: 1.61,
    romance: true,
    accent: '#f472b6',
    model3d: 'chloe',
    slots: {
      m: { x: 4.4, z: 8.2, yaw: -2.4, zone: 'basin', zoneLabel: 'South Sun Pier' },
      a: { x: -5.2, z: 2.8, yaw: 1.0, zone: 'basin', zoneLabel: 'West Sun Pier' },
      e: { x: 2.8, z: 8.4, yaw: -2.6, zone: 'basin', zoneLabel: 'South Yacht Slip' },
      n: { x: 1.6, z: 1.8, yaw: -0.6, zone: 'basin', zoneLabel: 'Neon Pier' },
    },
    offLocation: 'Haulover Sandbar Floating Bar',
    greetings: {
      m: 'Morning sunshine! Tell me you’re taking #40 out so I can hitch a ride to the sandbar before the yachts crowd it.',
      a: 'Pink lace, pearl chains, and ninety-two degrees — if I melt on this pier, you’re carrying me into the water.',
      e: 'Look at the sky matching my hair! Come hang out with me — I’m way more fun than engine specs.',
      n: 'Midnight swim? Don’t say no — my dimples always win eventually.',
    },
    replies: [
      {
        text: '"Those dimples and pink waves are a hazard to navigation."',
        tone: 'flirt',
        response: 'Chloe giggles, stepping right up on tiptoe in her lucite heels. "Good! Crash straight into me then, fast stuff."',
        bond: 5,
        spark: 10,
      },
      {
        text: '"Hop on #40 — I’ll drop you right in the middle of Haulover Sandbar."',
        tone: 'playful',
        response: 'She claps excitedly, leaning in close. "Yes!! Drive fast so I have an excuse to hold on really tight."',
        bond: 6,
        spark: 9,
      },
      {
        text: '"You really won Haulover’s crown three summers straight?"',
        tone: 'honest',
        response: '"Undefeated, baby," Chloe winks, twirling a pink curl. "Real curves and zero fake attitude win Miami every single time."',
        bond: 5,
        trust: 6,
        spark: 6,
      },
    ],
    hangout: {
      label: 'Sandbar rum punches & floating cabana with Chloe',
      sub: '1 slot · $35 · Spark +12 · Energy +8',
      cost: 35,
      energy: 0,
      intro: 'Waist-deep crystal turquoise water, pastel sunset reflecting off the bay, and Chloe laughing as she splashes you from a floating lounger.',
      response: 'Wrapped in a warm towel on the bow, Chloe rests her chin on your chest with a wicked dimpled smile. "Best day off the clock all year. Same time tomorrow?"',
      bond: 8,
      trust: 5,
      spark: 12,
    },
  },
  {
    id: 'hector',
    name: 'Hector',
    fullName: 'Hector "El Toro" Vargas',
    role: 'Outlaw Turbo Engine Builder · Bay Heavyweight',
    gender: 'male',
    height: 1.90,
    romance: true,
    accent: '#10b981',
    model3d: 'hector',
    slots: {
      m: { x: -2.4, z: -12.4, yaw: 0.3, zone: 'bay7', zoneLabel: 'Rear Paddock Rig' },
      a: { x: 2.2, z: -13.2, yaw: -0.4, zone: 'bay7', zoneLabel: 'Rear Paddock Rig' },
      e: { x: -4.4, z: -12.6, yaw: 0.4, zone: 'bay7', zoneLabel: 'Bay 7 Engine Bench' },
      n: { x: 4.6, z: -2.4, yaw: -1.0, zone: 'basin', zoneLabel: 'East Pit Apron' },
    },
    offLocation: 'Hialeah Supercharger Foundry',
    greetings: {
      m: 'Hear that supercharger whine? That’s forty more horsepower than Altamar’s shiny factory boys know how to tune.',
      a: 'Too hot for sleeves. Grab a wrench or a cold beer and tell me how #40 pulled off the beach.',
      e: 'Sun’s going down, engine blocks are cooling, and I smell cafecito. Come talk torque with El Toro.',
      n: 'Everybody’s flexing at Velvet Deck, and here you are smelling like race fuel. My kind of trouble.',
    },
    replies: [
      {
        text: '"Big arms, bigger boost pressure — teach me your secret."',
        tone: 'flirt',
        response: 'Hector rumbles a deep, warm laugh, broad tattooed chest shaking. "Careful, kid. Stick around my shop after dark and I’ll teach you a few things."',
        bond: 5,
        spark: 9,
      },
      {
        text: '"Can you squeeze five extra knots out of #40 before the next heat?"',
        tone: 'bold',
        response: 'He taps his scarred brow and grins wide. "Five? Give me an hour with your ECU and you’ll leave Nico choking on salt."',
        bond: 6,
        trust: 7,
      },
      {
        text: '"Respect, Hector — half the outlaw fleet runs your impellers."',
        tone: 'honest',
        response: '"Twenty years of busted knuckles and loud water," Hector nods warmly, clamping a massive hand on your shoulder. "You’ve got heart."',
        bond: 6,
        trust: 6,
        spark: 4,
      },
    ],
    hangout: {
      label: 'Midnight supercharger port & backyard grill with Hector',
      sub: '1 slot · Trust +8 · Spark +9 · +$150 spare parts bonus',
      energy: 6,
      intro: 'Sparks off a grinding wheel, Cuban pork sizzling on charcoal behind the paddock, and Hector laughing over cold lagers.',
      response: 'He wipes oil off his knuckles and flashes that dangerous warm grin. "Nobody messes with my favorite racer on this waterfront. You’re family — or more, whenever you say the word."',
      bond: 7,
      trust: 8,
      spark: 9,
      cash: 150,
    },
  },
] as const;

export const STORY_BEATS: Record<string, StoryBeat> = {
  open_dawn: {
    id: 'open_dawn',
    title: 'Glass',
    eyebrow: 'DAY 1 · DAWN AT THE BASIN',
    placeLabel: 'The Basin · Biscayne Bay',
    panels: [
      {
        kind: 'scene',
        placeLabel: 'The Basin · First Light',
        caption: 'Sunday, first light. Glass on Biscayne Bay, downtown pink behind the palms, and a crimson factory ski idling up beside the launch pier.',
      },
      {
        speaker: 'nico',
        speakerName: 'Nico Altamar',
        role: 'Altamar Marine · Rival',
        line: '"Last October at Havasu I put you in the buoy. Today I put you in the bay."',
      },
      {
        speaker: 'nico',
        speakerName: 'Nico Altamar',
        role: 'Altamar Marine · Rival',
        line: '"One lap around the lagoon. Two hundred dollars. You do have two hundred dollars?"',
      },
    ],
    choices: [
      {
        label: '"Line up." · 1-Lap Dawn Duel ($200)',
        tone: 'cool',
        sub: 'Launch straight onto the water vs Nico',
        launchDuel: {
          rivalId: 'nico',
          rivalName: 'Nico Altamar',
          siteId: 'lagoon',
          laps: 1,
          stake: 200,
          winBeatId: 'open_dawn_win',
          loseBeatId: 'open_dawn_lose',
        },
      },
      {
        label: '"Bring cash. I don’t take markers." · High Stakes ($350)',
        tone: 'bold',
        sub: '+10 Nico grudge · +250 Clout · Extra cash if you drop him',
        effects: {
          clout: 250,
          grudge: { nico: 10 },
          flag: 'mia_nico_high_stakes',
          log: 'Called Nico out for high-stakes cash ($350) at Dawn.',
        },
        launchDuel: {
          rivalId: 'nico',
          rivalName: 'Nico Altamar',
          siteId: 'lagoon',
          laps: 1,
          stake: 350,
          winBeatId: 'open_dawn_win',
          loseBeatId: 'open_dawn_lose',
        },
      },
    ],
  },
  open_dawn_win: {
    id: 'open_dawn_win',
    title: 'Cash on the Water',
    eyebrow: 'DAWN DUEL WON · +$400',
    placeLabel: 'The Basin Launch Slip',
    panels: [
      {
        speaker: 'nico',
        speakerName: 'Nico Altamar',
        role: 'Altamar Marine · Rival',
        caption: 'Nico idles his crimson ski in morning light, helmet off, peeling crisp bills from a gold clip without looking up.',
        line: '"Lucky water. Take it. Coño, take it before I change my mind. It’s the last of mine you’ll see."',
      },
      {
        kind: 'scene',
        caption: 'Your phone buzzes from Bay 7. Rory has the tour cost sheet laid out on the workbench.',
      },
    ],
    choices: [
      {
        label: 'Head to Bay 7 · Meet Rory',
        tone: 'cool',
        advanceSlotTo: 'a',
        markOpeningStep: 1,
        effects: {
          cash: 400,
          clout: 1400,
          grudge: { nico: 12 },
          bond: { nico: 3 },
          spark: { vale: 6, camille: 5 },
          flag: 'mia_nico_dawn_won',
          rumor: 'Miami Feed: Bay 7 privateer #40 dropped Nico Altamar in a dawn sprint — Brickell VIP doors just cracked open.',
          log: 'Beat Nico in the Dawn Duel (+$400, +1,400 Clout, Penthouse VIP unlocked). Head to Bay 7 to pick your faction lane.',
        },
      },
    ],
  },
  open_dawn_lose: {
    id: 'open_dawn_lose',
    title: 'In the Bay',
    eyebrow: 'DAWN DUEL · MOTIVATION',
    placeLabel: 'The Basin Launch Slip',
    panels: [
      {
        speaker: 'nico',
        speakerName: 'Nico Altamar',
        role: 'Altamar Marine · Rival',
        caption: 'Nico laughs on the crimson ski in morning light, waving your bills away as his hull drifts.',
        line: '"In the bay, like I said. Keep your two hundred. I’ll remind you all year."',
      },
      {
        kind: 'scene',
        caption: 'Your phone buzzes from Bay 7. Rory wants to go over the season funding sheet.',
      },
    ],
    choices: [
      {
        label: 'Head to Bay 7 · Meet Rory',
        tone: 'bold',
        advanceSlotTo: 'a',
        markOpeningStep: 1,
        effects: {
          clout: 250,
          grudge: { nico: 4 },
          flag: 'mia_nico_owe200',
          rumor: 'Miami Feed: Nico Altamar clipped #40 at dawn and posted the helmet cam before breakfast.',
          log: 'Nico took the Dawn Duel. Head to Bay 7 to pick your faction lane with Rory.',
        },
      },
    ],
  },
  open_bay7: {
    id: 'open_bay7',
    title: 'Gate 1 · Pick Your Faction Lane',
    eyebrow: 'DAY 1 · IRREVERSIBLE FACTION COMMITMENT',
    placeLabel: 'Bay 7 Shop',
    panels: [
      {
        speaker: 'rory',
        speakerName: 'Rory Quintero',
        role: 'Crew Chief · Bay 7',
        caption: 'Rory leans on the ski stand, holding up a sheet of handwritten freight and entry figures.',
        line: '"Full tour, freight, entries, two of us. Fifty-eight grand. We have six."',
      },
      {
        kind: 'phone',
        speaker: 'yanet',
        speakerName: 'Yanet (Phone)',
        role: 'Sister & Accountant',
        line: '"Racer. I read your three offers. Locking into one shuts doors on the others. Watch Clause 14."',
      },
      {
        speaker: 'rory',
        speakerName: 'Rory Quintero',
        role: 'Crew Chief · Bay 7',
        caption: 'Rory spreads three things on the workbench: a chrome card from Vos, a parts receipt from Lourdes, and a folded napkin from Boyd.',
        line: '"Three lanes out of Miami. Chrome corporate, street independent, or Boyd’s river syndicate. Pick who you owe."',
      },
    ],
    choices: [
      {
        label: 'VOS CHROME LANE: +$15,000 · Brickell Penthouse Open · Clause 14 Leash',
        tone: 'wild',
        sub: 'Opens District 5 Penthouse · Locks Miami River at night · Antagonizes Boyd',
        advanceSlotTo: 'e',
        markOpeningStep: 2,
        effects: {
          cash: 15000,
          clout: 1800,
          sponsor: 'vos',
          gate: { id: 'g1', route: 'vos' },
          flag: 'mia_vos_signed',
          bond: { vos: 10, vale: 6 },
          grudge: { boyd: 18 },
          rumor: 'Miami Feed: #40 wrapped in VOS Capital chrome — Brickell cheers, river crew calls it a leash.',
          log: 'Committed to VOS CHROME lane (+$15,000, +1,800 Clout, District 5 Penthouse open). Head to Chela’s for dinner.',
        },
        thenPanels: [
          {
            speaker: 'rory',
            speakerName: 'Rory Quintero',
            role: 'Crew Chief · Bay 7',
            line: '"Chrome. Great. Try not to read clause fourteen before dinner — Chela’s waiting at Westchester."',
          },
        ],
      },
      {
        label: 'STREET INDIE LANE: +$3,000 Clean Parts · Own Bay 7 Outright',
        tone: 'honest',
        sub: 'Full crew loyalty · Both VOS and Boyd try to squeeze your budget',
        advanceSlotTo: 'e',
        markOpeningStep: 2,
        effects: {
          cash: 3000,
          clout: 900,
          sponsor: 'halyard',
          gate: { id: 'g1', route: 'indie' },
          flag: 'mia_halyard_signed',
          bond: { rory: 8, jali: 6 },
          trust: { rory: 10, yanet: 8 },
          rumor: 'Miami Feed: Bay 7 turned down Brickell suits and river cash — #40 rides independent.',
          log: 'Committed to STREET INDIE lane (+$3,000 parts, Bay 7 stays yours). Head to Chela’s house for Sunday dinner.',
        },
        thenPanels: [
          {
            speaker: 'rory',
            speakerName: 'Rory Quintero',
            role: 'Crew Chief · Bay 7',
            line: '"Our name on the hood, nobody else’s. Go eat at Chela’s — I’ll lock up the bay."',
          },
        ],
      },
      {
        label: 'BOYD RIVER SYNDICATE: +$8,000 Dirty Freight · River Yard Open · +1 Heat',
        tone: 'bold',
        sub: 'Opens District 6 River Yard & Stiltsville perks · Locks Brickell Penthouse · Patrol watch',
        advanceSlotTo: 'e',
        markOpeningStep: 2,
        effects: {
          cash: 8000,
          clout: 700,
          heat: 1,
          sponsor: 'boyd',
          gate: { id: 'g1', route: 'boyd' },
          flag: 'mia_boyd_freight',
          trust: { rory: -4, yanet: -4 },
          bond: { boyd: 12, hap: 5 },
          grudge: { vos: 16 },
          rumor: 'Whisper at Velvet Deck: #40 moved onto Boyd’s river ledger — patrol skiffs already took the hull number.',
          log: 'Committed to BOYD RIVER lane (+$8,000, District 6 River Yard open, Heat +1). Head to Chela’s for Sunday dinner.',
        },
        thenPanels: [
          {
            speaker: 'rory',
            speakerName: 'Rory Quintero',
            role: 'Crew Chief · Bay 7',
            line: '"I’m driving the rig. I’m not asking. Go see Chela before the rice gets cold."',
          },
        ],
      },
    ],
  },
  open_chela: {
    id: 'open_chela',
    title: "Sunday at Chela's",
    eyebrow: 'DAY 1 · EVENING IN WESTCHESTER',
    placeLabel: "Chela's House · Carport Table",
    panels: [
      {
        speaker: 'chela',
        speakerName: 'Chela Ruiz',
        role: 'Abuela',
        caption: 'Under the mango tree at dusk, rice and black beans steaming on a long folding table. Yanet, Hap, and Ronny crowd around.',
        line: '"Sit. You look like a racer, which is not a compliment."',
      },
      {
        kind: 'scene',
        caption: 'Your phone buzzes face down beside your plate. The whole table recognizes that ringtone.',
      },
      {
        speaker: 'chela',
        speakerName: 'Chela Ruiz',
        role: 'Abuela',
        line: '"Marlo. On a Sunday. At my table."',
      },
      {
        speaker: 'hap',
        speakerName: 'Hap Boykin',
        role: 'Offshore Veteran',
        line: '"Answer it or don’t, kid. Either way the rice gets cold."',
      },
    ],
    choices: [
      {
        label: 'Answer Marlo right at the table',
        tone: 'bold',
        advanceSlotTo: 'n',
        markOpeningStep: 3,
        effects: {
          spark: { marlo: 8 },
          bond: { marlo: 5 },
          flag: 'mia_marlo_answered',
          log: 'Answered Marlo at Chela’s table — she’s docked in the Grove till spring.',
        },
        thenPanels: [
          {
            kind: 'phone',
            speaker: 'marlo',
            speakerName: 'Marlo (Phone)',
            role: 'First Officer · The Lantern',
            line: '"You’re home. I’m docked in the Grove till spring. Don’t make it weird — find me on the Velvet Deck."',
          },
        ],
      },
      {
        label: 'Let it buzz & eat with family',
        tone: 'cool',
        advanceSlotTo: 'n',
        markOpeningStep: 3,
        effects: {
          energy: 15,
          flag: 'mia_marlo_buzzed',
          log: 'Let Marlo’s call buzz and earned a second plate of Chela’s cooking.',
        },
        thenPanels: [
          {
            speaker: 'chela',
            speakerName: 'Chela Ruiz',
            role: 'Abuela',
            line: '"Good. Eat. You need weight on you for the bay."',
          },
        ],
      },
      {
        label: 'Hand the phone straight to Chela',
        tone: 'funny',
        advanceSlotTo: 'n',
        markOpeningStep: 3,
        effects: {
          spark: { marlo: 6 },
          bond: { marlo: 4 },
          flag: 'mia_marlo_sunday',
          log: 'Chela invited Marlo to Sunday dinner at 7 with homemade flan.',
        },
        thenPanels: [
          {
            speaker: 'chela',
            speakerName: 'Chela Ruiz',
            role: 'Abuela',
            line: '"Marlo, corazón. Next Sunday, seven o’clock. Bring flan. Not the store kind."',
          },
        ],
      },
    ],
  },
  open_hook: {
    id: 'open_hook',
    title: 'Lights Off',
    eyebrow: 'DAY 1 · MIDNIGHT TEXTS',
    placeLabel: 'Bay 7 Loft · Biscayne Night',
    panels: [
      {
        kind: 'phone',
        speaker: 'yanet',
        speakerName: 'Yanet (Text)',
        role: 'Sister & Accountant',
        line: '"Abuela says you didn’t eat enough. Also your Basin entry clears tomorrow."',
      },
      {
        kind: 'phone',
        speaker: 'boyd',
        speakerName: 'Boyd (Text)',
        role: 'Stiltsville · The Book',
        line: '"Thursday night. The bay. Lights off. Keep your phone on, Captain."',
      },
    ],
    choices: [
      {
        label: 'Text Boyd: "How do you know Hap?"',
        tone: 'bold',
        markOpeningStep: 4,
        effects: {
          bond: { boyd: 3 },
          flag: 'mia_opening_done',
          log: 'Opening complete! Full Miami waterfront & season free-roam unlocked.',
        },
        thenPanels: [
          {
            kind: 'phone',
            speaker: 'boyd',
            speakerName: 'Boyd (Text)',
            role: 'Stiltsville · The Book',
            line: '"Since before you were born. Ask Hap. He tells it worse. Sleep well, Captain."',
          },
        ],
      },
      {
        label: 'Turn the phone face down · Rest (+15 Energy)',
        tone: 'cool',
        markOpeningStep: 4,
        effects: {
          energy: 15,
          flag: 'mia_opening_done',
          log: 'Opening complete! Full Miami waterfront & season free-roam unlocked.',
        },
      },
    ],
  },
  // Inland & Landing repeatable story vignettes
  inland_chela: {
    id: 'inland_chela',
    title: "Chela's Carport Table",
    eyebrow: 'WESTCHESTER · HOME COOKING',
    placeLabel: "Chela's House",
    panels: [
      {
        speaker: 'chela',
        speakerName: 'Chela Ruiz',
        role: 'Abuela',
        caption: 'Warm light under the mango tree, black beans and sweet plantains steaming, a domino game clacking nearby.',
        line: '"Sit down before the wind blows you off that ski. Tell me who’s causing trouble at the Basin."',
      },
    ],
    choices: [
      {
        label: 'Eat a full plate & recharge (+30 Energy · 1 slot)',
        tone: 'honest',
        spendSlot: true,
        effects: { energy: 30, log: 'Recharged at Chela’s table (+30 Energy).' },
      },
      {
        label: 'Head back to the Waterfront',
        tone: 'cool',
      },
    ],
  },
  inland_tower: {
    id: 'inland_tower',
    title: 'The Thirty-Ninth',
    eyebrow: 'BRICKELL · ROOFTOP POOL CLUB',
    placeLabel: 'The Thirty-Ninth · 39th Floor',
    panels: [
      {
        kind: 'scene',
        caption: 'Blue infinity water glowing high above Brickell, bass throbbing across linen cabanas, and Biscayne Bay shimmering black below.',
      },
      {
        speaker: 'vale',
        speakerName: 'Vale & Jali',
        role: 'VIP Cabana',
        line: '"Look who finally traded saltwater for skyline views. Stay for one set — half the tour sponsors are watching the deck."',
      },
    ],
    choices: [
      {
        label: 'Work the VIP deck ($80 · Bond & Spark with Vale + Jali)',
        tone: 'bold',
        cost: 80,
        effects: {
          cash: -80,
          bond: { vale: 5, jali: 5 },
          spark: { vale: 6, jali: 5 },
          log: 'Made waves at The Thirty-Ninth VIP deck with Vale & Jali.',
        },
      },
      {
        label: 'Return to the Basin Waterfront',
        tone: 'cool',
      },
    ],
  },
  landing_grove: {
    id: 'landing_grove',
    title: 'Coconut Grove Marina',
    eyebrow: 'BAY LANDING · SOUTH CHANNEL',
    placeLabel: 'Coconut Grove Marina',
    panels: [
      {
        kind: 'scene',
        caption: 'You idle #40 into the quiet Grove slips under live oaks. The Lantern’s white hull gleams at Pier C while Lourdes’ parts dock smells of fresh epoxy.',
      },
      {
        speaker: 'marlo',
        speakerName: 'Marlo Vega',
        role: 'First Officer · The Lantern',
        line: '"Smooth docking. Stay for a drink on the aft deck or run a quick lagoon sprint back to the Basin?"',
      },
    ],
    choices: [
      {
        label: 'Sprint the Lagoon Channel (Playable Race)',
        tone: 'bold',
        launchDuel: {
          rivalId: 'nico',
          rivalName: 'Grove Open Field',
          siteId: 'lagoon',
          laps: 2,
          stake: 0,
          winBeatId: 'landing_race_win',
          loseBeatId: 'landing_race_done',
        },
      },
      {
        label: 'Share an espresso on the Lantern (+Bond & Spark with Marlo)',
        tone: 'cool',
        effects: { bond: { marlo: 6 }, spark: { marlo: 7 }, log: 'Visited Marlo aboard the Lantern in Coconut Grove.' },
      },
    ],
  },
  landing_haulover: {
    id: 'landing_haulover',
    title: 'Cutline Dock at Haulover',
    eyebrow: 'BAY LANDING · INLET SWELL',
    placeLabel: 'Haulover Inlet',
    panels: [
      {
        kind: 'scene',
        caption: 'Standing ebb-tide waves roll green through the rock jetties. Sienna waves from the floating dock while Hap watches the swell.',
      },
      {
        speaker: 'sienna',
        speakerName: 'Sienna Cross',
        role: 'Freestyle Rider',
        line: '"Standing waves are six feet out past the jetty! Drop in for a fast ocean-chop heat?"',
      },
    ],
    choices: [
      {
        label: 'Run the Daytona Chop Heat (Playable Race)',
        tone: 'bold',
        launchDuel: {
          rivalId: 'camille',
          rivalName: 'Inlet Chop Field',
          siteId: 'daytona',
          laps: 2,
          stake: 0,
          winBeatId: 'landing_race_win',
          loseBeatId: 'landing_race_done',
        },
      },
      {
        label: 'Pick up a rental shift (+$220 · -15 Energy)',
        tone: 'honest',
        effects: { cash: 220, energy: -15, bond: { hap: 4, sienna: 4 }, log: 'Worked a quick Haulover dock shift (+$220).' },
      },
    ],
  },
  landing_stiltsville: {
    id: 'landing_stiltsville',
    title: 'Stiltsville Flats',
    eyebrow: 'BAY LANDING · OFFSHORE PILINGS',
    placeLabel: 'Boyd’s Stilt House',
    panels: [
      {
        kind: 'scene',
        caption: 'Salt-bleached timber porches hover above turquoise seagrass flats. Boyd pours iced espresso from the shaded deck.',
      },
      {
        speaker: 'boyd',
        speakerName: 'Boyd Halvorsen',
        role: 'The Book',
        line: '"Quiet out here, isn’t it? Run the tight mangrove buoys clean and I’ll put five hundred on your hull."',
      },
    ],
    choices: [
      {
        label: 'Run the Mangrove Bayou Sprint ($500 Purse)',
        tone: 'wild',
        launchDuel: {
          rivalId: 'nico',
          rivalName: 'Stiltsville Run',
          siteId: 'bayou',
          laps: 2,
          stake: 0,
          winBeatId: 'landing_race_win',
          loseBeatId: 'landing_race_done',
        },
      },
      {
        label: 'Head back to the Basin',
        tone: 'cool',
      },
    ],
  },
  landing_race_win: {
    id: 'landing_race_win',
    title: 'P1 on the Bay',
    eyebrow: 'BAY HEAT VICTORY · +$500',
    placeLabel: 'The Basin Slip',
    panels: [
      {
        kind: 'scene',
        caption: 'Clean victory across the bay. The dock erupts as #40 glides back into the Basin slip.',
      },
    ],
    choices: [
      {
        label: 'Collect $500 Purse & Dock',
        tone: 'bold',
        effects: { cash: 500, log: 'Won a Miami Bay Heat (+$500).' },
      },
    ],
  },
  landing_race_done: {
    id: 'landing_race_done',
    title: 'Back at the Basin',
    eyebrow: 'BAY HEAT COMPLETE · +$150',
    placeLabel: 'The Basin Slip',
    panels: [
      {
        kind: 'scene',
        caption: 'Good seat time in live chop. Rory notes the top-end RPM as you tie #40 off at Bay 7.',
      },
    ],
    choices: [
      {
        label: 'Dock at the Basin (+$150 appearance · +250 Clout)',
        tone: 'cool',
        effects: { cash: 150, clout: 250, log: 'Logged live bay heat seat time (+$150, +250 Clout).' },
      },
    ],
  },
  inland_river: {
    id: 'inland_river',
    title: 'Miami River Hull Yard',
    eyebrow: 'DISTRICT 6 · SODIUM-AMBER UNDERWORLD',
    placeLabel: 'Upriver Slip · West of Brickell',
    panels: [
      {
        kind: 'scene',
        caption: 'Sodium lamps hum over dark river water. Unmarked hulls sit on cradles behind chain-link while Kiko wipes grease off a cut impeller.',
      },
      {
        speaker: 'boyd',
        speakerName: 'Boyd Halvorsen',
        role: 'River Syndicate',
        line: '"No cameras upriver, Captain. Need dirty cash tonight, or need a fresh hull coat so the patrol forgets your number?"',
      },
    ],
    choices: [
      {
        label: 'Run a Midnight River Drop (+$1,800 Cash · +1 Patrol Heat)',
        tone: 'wild',
        effects: {
          cash: 1800,
          heat: 1,
          energy: -15,
          bond: { boyd: 5 },
          trust: { yanet: -3 },
          rumor: 'Whisper on the River: #40 ran dark past the drawbridge after midnight.',
          log: 'Completed midnight river run (+$1,800, Patrol Heat +1).',
        },
      },
      {
        label: 'Midnight Hull Respray (-$400 · Clears -2 Patrol Heat)',
        tone: 'cool',
        cost: 400,
        effects: {
          cash: -400,
          heat: -2,
          log: 'Fresh hull coat at the Miami River yard (-$400, Patrol Heat -2).',
        },
      },
      {
        label: 'Slip back to the Basin clean',
        tone: 'honest',
      },
    ],
  },
  inland_strip: {
    id: 'inland_strip',
    title: 'Speedboat Strip & The Lowlight',
    eyebrow: 'DISTRICT 7 · RIVAL HQ & VELVET ROPE',
    placeLabel: 'The Lowlight · Back Booth',
    panels: [
      {
        kind: 'scene',
        caption: 'Neon bleeds across wet asphalt outside The Lowlight velvet rope. Inside, rival mechanics and Brickell promoters trade paddock secrets over bass.',
      },
      {
        speaker: 'lux',
        speakerName: 'Lux Delacroix',
        role: 'Velvet Rope · The Lowlight',
        line: '"Half Brickell is outside begging for a wristband. Make noise tonight and the whole Feed knows your number by sunrise."',
      },
    ],
    choices: [
      {
        label: 'Hold court in the VIP booth (-$120 · +950 Clout · +Spark with Lux & Dante)',
        tone: 'bold',
        cost: 120,
        effects: {
          cash: -120,
          clout: 950,
          bond: { lux: 5, dante: 4 },
          spark: { lux: 6, dante: 5 },
          rumor: 'Lowlight Blind Item: #40 took over Lux & Dante’s back booth till three a.m.',
          log: 'Held court at The Lowlight (+950 Clout, +Spark with Lux & Dante).',
        },
      },
      {
        label: 'Scout Altamar rival telemetry with Mateo (+Trust & +400 Clout)',
        tone: 'cool',
        effects: {
          clout: 400,
          trust: { mateo: 6, rory: 4 },
          log: 'Picked up rival hull trim intel on the Speedboat Strip (+400 Clout).',
        },
      },
      {
        label: 'Back to the Waterfront',
        tone: 'honest',
      },
    ],
  },
  gate2_sabotage: {
    id: 'gate2_sabotage',
    title: 'Gate 2 · The Cut Fuel Line',
    eyebrow: 'IRREVERSIBLE STORY GATE · PIT SABOTAGE',
    placeLabel: 'Bay 7 Shop · Dawn Inspection',
    panels: [
      {
        speaker: 'rory',
        speakerName: 'Rory Quintero',
        role: 'Crew Chief · Bay 7',
        caption: 'Rory holds up a sliced braided intake hose under the work lamp. Mateo stands by the roll-up door with a timestamped dock clip on his phone.',
        line: '"Clean razor cut, right behind the clamp. One lap at full boost and #40 would’ve seized mid-channel. Mateo caught Nico’s runner near our slip at two a.m."',
      },
    ],
    choices: [
      {
        label: 'EXPOSE LIVE ON FEED: Burn Nico publicly (+1,600 Clout · Media War)',
        tone: 'bold',
        sub: 'Shuts District 7 rival HQ · Spikes clout & Nico grudge',
        effects: {
          clout: 1600,
          gate: { id: 'g2', route: 'expose' },
          grudge: { nico: 28 },
          trust: { rory: 6, nour: 6, quinn: 6 },
          rumor: 'BREAKING FEED: Bay 7 drops security clip of pit sabotage — paddock erupts!',
          log: 'Gate 2 committed: EXPOSED pit sabotage live (+1,600 Clout).',
        },
      },
      {
        label: 'QUIET BLACKMAIL: Shake down Altamar for $2,500 hush cash',
        tone: 'cool',
        sub: 'Dirty leverage · Keeps media quiet, freezes romance with Nico',
        effects: {
          cash: 2500,
          clout: 450,
          gate: { id: 'g2', route: 'leverage' },
          grudge: { nico: 15 },
          bond: { boyd: 5, vos: 5 },
          rumor: 'Paddock Whisper: Someone holds a razor-cut hose over Altamar’s head.',
          log: 'Gate 2 committed: Held BLACKMAIL leverage (+$2,500 hush cash).',
        },
      },
      {
        label: 'MIDNIGHT SANDBAR RETALIATION: Settle it on the water ($1,500 Grudge Race)',
        tone: 'wild',
        sub: 'Launches live 3D Daytona Chop race · Massive street clout + Patrol Heat',
        launchDuel: {
          rivalId: 'nico',
          rivalName: 'Nico Altamar (Grudge)',
          siteId: 'daytona',
          laps: 2,
          stake: 1500,
          winBeatId: 'gate2_water_win',
          loseBeatId: 'gate2_water_lose',
        },
      },
    ],
  },
  gate2_water_win: {
    id: 'gate2_water_win',
    title: 'Sandbar Payback',
    eyebrow: 'GATE 2 · SETTLED ON THE WATER',
    placeLabel: 'Haulover Inlet · Midnight Chop',
    panels: [
      {
        speaker: 'rory',
        speakerName: 'Rory Quintero',
        role: 'Crew Chief · Bay 7',
        caption: 'Headlights flash from twenty parked trucks along the causeway as you leave Nico’s crimson hull wallowing in your wash.',
        line: '"Whole sandbar saw that! Fifteen hundred cash and nobody touches Bay 7’s lines again."',
      },
    ],
    choices: [
      {
        label: 'Pocket $1,500 & +2,200 Street Clout (+1 Heat)',
        tone: 'wild',
        effects: {
          cash: 1500,
          clout: 2200,
          heat: 1,
          gate: { id: 'g2', route: 'water' },
          spark: { jali: 7, sienna: 8, lux: 6, camille: 5 },
          rumor: 'Miami Feed: #40 settled a cut fuel line at Haulover in six-foot chop — pure street royalty.',
          log: 'Gate 2 committed: Settled sabotage on the water (+$1,500, +2,200 Clout).',
        },
      },
    ],
  },
  gate2_water_lose: {
    id: 'gate2_water_lose',
    title: 'Rough Inlet',
    eyebrow: 'GATE 2 · GRUDGE HEAT COMPLETE',
    placeLabel: 'Haulover Inlet',
    panels: [
      {
        kind: 'scene',
        caption: 'Heavy ocean rollers threw your bow wide, but showing up in dark chop still earned street respect across the docks.',
      },
    ],
    choices: [
      {
        label: 'Return to Bay 7 (+800 Street Clout · +1 Heat)',
        tone: 'bold',
        effects: {
          clout: 800,
          heat: 1,
          gate: { id: 'g2', route: 'water' },
          rumor: 'Miami Feed: #40 and Nico went bar-to-bar in dark Haulover rollers.',
          log: 'Gate 2 committed: Fought Nico in midnight Haulover chop (+800 Clout).',
        },
      },
    ],
  },
  gate4_book: {
    id: 'gate4_book',
    title: "Gate 4 · Boyd's $40,000 Fixed Moto",
    eyebrow: 'IRREVERSIBLE CLIMAX GATE · THE DIRTY BOOK',
    placeLabel: 'Stiltsville Deck · Dusk',
    panels: [
      {
        speaker: 'boyd',
        speakerName: 'Boyd Halvorsen',
        role: 'The Book · Stiltsville',
        caption: 'Boyd sets a thick canvas envelope on the card table beside two espressos. Teo watches the channel with binoculars.',
        line: '"Forty thousand cash, Captain. All you do is lift off the throttle before buoy four and finish off the podium. Or cross me, and see how small this bay gets."',
      },
    ],
    choices: [
      {
        label: 'REFUSE CLEAN: Keep your spine & chase Plate One straight',
        tone: 'honest',
        sub: 'Rory & Camille respect +10 · Unlocks Clean Crown of Biscayne ending',
        effects: {
          clout: 1500,
          gate: { id: 'g4', route: 'clean' },
          trust: { rory: 12, yanet: 10, camille: 8 },
          spark: { vale: 6, camille: 7, dalia: 6 },
          rumor: 'Paddock Word: #40 walked away from forty grand on Stiltsville to race straight.',
          log: 'Gate 4 committed: REFUSED the $40k fix clean (+1,500 Clout, crew loyalty locked).',
        },
      },
      {
        label: 'DOUBLE-CROSS BOYD: Take the line & RACE TO WIN ANYWAY!',
        tone: 'wild',
        sub: 'Launches live 3D Title Heat · Win +$5,000 & +3,000 Clout · Shuts Miami River!',
        launchDuel: {
          rivalId: 'camille',
          rivalName: 'Camille Laurent (Title Heat)',
          siteId: 'havasu',
          laps: 3,
          stake: 5000,
          winBeatId: 'gate4_cross_win',
          loseBeatId: 'gate4_cross_lose',
        },
      },
      {
        label: 'TAKE THE $40,000 FIX: Pocket the envelope & lift in Moto 2',
        tone: 'cool',
        sub: '+$40,000 instant cash · Rory trust -20 · +2 Patrol Heat · Phantom Kingpin path',
        effects: {
          cash: 40000,
          heat: 2,
          gate: { id: 'g4', route: 'fix' },
          trust: { rory: -20, yanet: -15, camille: -12 },
          bond: { boyd: 14 },
          rumor: 'Telemetry Leak: #40 lifted off wide-open throttle before buoy four — Rory slammed the Bay 7 door.',
          log: 'Gate 4 committed: TOOK THE $40,000 FIX (+$40,000 cash, Rory furious, Heat +2).',
        },
      },
    ],
  },
  gate4_cross_win: {
    id: 'gate4_cross_win',
    title: 'Burned the Book!',
    eyebrow: 'GATE 4 · DOUBLE-CROSS VICTORY',
    placeLabel: 'Finish Gantry · Biscayne Podium',
    panels: [
      {
        speaker: 'camille',
        speakerName: 'Camille Laurent',
        role: 'European Champion',
        caption: 'You hold wide-open throttle straight past buoy four, shattering Boyd’s ticket in front of forty thousand screaming fans.',
        line: '"You crossed the book and beat me on open water. Reckless. Dangerous. Meet me after the podium."',
      },
    ],
    choices: [
      {
        label: 'Claim $5,000 Purse & +3,000 Clout (Boyd locks Miami River!)',
        tone: 'wild',
        effects: {
          cash: 5000,
          clout: 3000,
          gate: { id: 'g4', route: 'cross' },
          grudge: { boyd: 45 },
          trust: { rory: 8, camille: 10 },
          spark: { camille: 10, vale: 8, sienna: 8 },
          rumor: 'HEADLINE: #40 double-crossed the offshore book and took P1 — Boyd shut the river slips!',
          log: 'Gate 4 committed: DOUBLE-CROSSED Boyd & won (+$5,000, +3,000 Clout, District 6 River locked).',
        },
      },
    ],
  },
  gate4_cross_lose: {
    id: 'gate4_cross_lose',
    title: 'Broke the Deal',
    eyebrow: 'GATE 4 · DOUBLE-CROSS FALLOUT',
    placeLabel: 'The Basin Paddock',
    panels: [
      {
        kind: 'scene',
        caption: 'You rode flat-out and burned Boyd’s band, even though Camille held the inside buoy.',
      },
    ],
    choices: [
      {
        label: 'Stand your ground (+1,200 Clout · Boyd shuts Miami River)',
        tone: 'bold',
        effects: {
          clout: 1200,
          gate: { id: 'g4', route: 'cross' },
          grudge: { boyd: 35 },
          rumor: 'Paddock Feed: #40 refused to lift for Boyd’s book — river protection canceled.',
          log: 'Gate 4 committed: Crossed Boyd’s book (+1,200 Clout, River locked).',
        },
      },
    ],
  },
  gate5_finale: {
    id: 'gate5_finale',
    title: 'Gate 5 · Your Biscayne Endgame',
    eyebrow: 'SEASON FINALE · FOUR DISTINCT ENDINGS',
    placeLabel: 'Bay 7 Pier · Sunset Over Biscayne',
    panels: [
      {
        speaker: 'rory',
        speakerName: 'Rory Quintero',
        role: 'Crew Chief · Bay 7',
        caption: 'Golden light hits the #40 hull. Every faction deal, cut line, river run, and podium trophy comes due on this dock.',
        line: '"Season’s on the table, boss. Plate One, the marina deed, a clean buyout, or a midnight hull out past the reef. How does our story end?"',
      },
    ],
    choices: [
      {
        label: 'CROWN OF BISCAYNE: Rule clean with Plate One & expand Bay 7',
        tone: 'honest',
        sub: 'Clean Legend Ending · +$10,000 Title Bonus · +4,000 Clout',
        effects: {
          cash: 10000,
          clout: 4000,
          heat: -3,
          gate: { id: 'g5', route: 'crown' },
          rumor: 'CHAMPION HEADLINE: #40 claims Crown of Biscayne Bay — Bay 7 expands across the pier!',
          log: 'ENDING UNLOCKED: CROWN OF BISCAYNE BAY (Clean Legend)! Free-roam continues.',
        },
      },
      {
        label: 'PHANTOM OF THE CUT: Buy out the marina with offshore river cash',
        tone: 'cool',
        sub: 'Underground Kingpin Ending · +$25,000 Syndicate Cut · +2 Heat',
        effects: {
          cash: 25000,
          clout: 2500,
          heat: 2,
          gate: { id: 'g5', route: 'phantom' },
          rumor: 'MIAMI WHISPER: A silent syndicate just bought the Basin slips — #40 runs the water.',
          log: 'ENDING UNLOCKED: PHANTOM OF THE CUT (Underground Kingpin)! Free-roam continues.',
        },
      },
      {
        label: 'CASH THE DEED & WALK: Sell Bay 7 to Northwake & Exit Rich',
        tone: 'funny',
        sub: 'Bittersweet Clean Break Ending · +$35,000 Buyout · Clears all Heat',
        effects: {
          cash: 35000,
          clout: 1800,
          heat: -5,
          gate: { id: 'g5', route: 'fall' },
          trust: { rory: -6, yanet: 8 },
          rumor: 'PADDOCK WIRE: #40 sold the Bay 7 slip lease and paid off Chela’s roof in one wire.',
          log: 'ENDING UNLOCKED: THE CLEAN BUYOUT (Walked Rich · Abuela’s roof paid)! Free-roam continues.',
        },
      },
      {
        label: 'BURN THE BOATS: Cash out the purse & vanish past Haulover at midnight',
        tone: 'wild',
        sub: 'Outlaw Runaway Finale · +$15,000 Cash-Out · Clears all Patrol Heat',
        effects: {
          cash: 15000,
          clout: 3200,
          heat: -5,
          gate: { id: 'g5', route: 'burn' },
          rumor: 'MISSING AT DAWN: #40 vanished past Haulover jetty at two a.m. with the season purse.',
          log: 'ENDING UNLOCKED: BURN THE BOATS (Midnight Runaway Finale)! Free-roam continues.',
        },
      },
    ],
  },
  arc_vale_1: {
    id: 'arc_vale_1',
    title: 'Cover Call Sheet',
    eyebrow: 'CHARACTER ARC · VALE & ZARA · I/III',
    placeLabel: 'Haulover Sandbar · Yacht Deck',
    panels: [
      {
        speaker: 'vale',
        speakerName: 'Valentina "Vale" Reyes',
        role: 'Dockside Lens',
        caption: 'Vale shields her 35mm camera from the salt spray while Zara Voss waves a glossy Vice Current dummy issue across the sandbar.',
        line: '"Zara wants chrome studio lighting and fake champagne. I want you coming out of a 55 mph hole shot with bay spray on your visor."',
      },
      {
        speaker: 'zara',
        speakerName: 'Zara Voss',
        role: 'Vice Current Editor',
        caption: 'Zara drops her sunglasses, checking both you and Vale.',
        line: '"Make up your mind, #40. Raw dock grit or South Beach platinum — who owns your first cover story?"',
      },
    ],
    choices: [
      {
        label: 'Shoot raw at sunrise with Vale — salt on the hull',
        tone: 'honest',
        sub: '+Vale Bond & Spark · +$250 · +250 Clout · Advances Cover War',
        effects: {
          cash: 250,
          clout: 250,
          bond: { vale: 8, zara: 2 },
          spark: { vale: 7 },
          trust: { vale: 8 },
          arc: { id: 'vale_zara', stage: 1 },
          log: 'Cover War I/III: Picked Vale’s sunrise wet-hull lens over the studio script.',
        },
      },
      {
        label: 'Pitch Zara the double-spread yacht feature',
        tone: 'cool',
        sub: '+Zara Bond & Spark · +$400 · +320 Clout · Advances Cover War',
        effects: {
          cash: 400,
          clout: 320,
          bond: { zara: 8, vale: 2 },
          spark: { zara: 7 },
          trust: { zara: 7 },
          arc: { id: 'vale_zara', stage: 1 },
          log: 'Cover War I/III: Booked Zara’s high-gloss Vice Current feature.',
        },
      },
      {
        label: 'Split-screen shoot: let both lenses duel on Biscayne',
        tone: 'wild',
        sub: '+Both Bonds · +360 Clout · -8 Energy · Advances Cover War',
        effects: {
          clout: 360,
          energy: -8,
          bond: { vale: 6, zara: 6 },
          spark: { vale: 5, zara: 5 },
          arc: { id: 'vale_zara', stage: 1 },
          log: 'Cover War I/III: Set Vale & Zara head-to-head shooting your bay wake.',
        },
      },
    ],
  },
  arc_vale_2: {
    id: 'arc_vale_2',
    title: 'Sunset Proof Sheets',
    eyebrow: 'CHARACTER ARC · VALE & ZARA · II/III',
    placeLabel: 'Haulover Sandbar · Lagoon',
    panels: [
      {
        speaker: 'zara',
        speakerName: 'Zara Voss',
        role: 'Vice Current Editor',
        caption: 'An offshore syndicate blog leaked half-edited proof sheets trying to pin a staged crash rumor on you.',
        line: '"My publisher wants to pull the spread before Friday unless we shoot a real wake stunt tonight to shut the rumor mill down."',
      },
    ],
    choices: [
      {
        label: 'Throw a clean sunset spray turn for the finale frame',
        tone: 'bold',
        sub: '+$500 · +480 Clout · +Vale & Zara Trust · Advances Cover War',
        effects: {
          cash: 500,
          clout: 480,
          trust: { vale: 8, zara: 8 },
          bond: { vale: 6, zara: 6 },
          arc: { id: 'vale_zara', stage: 2 },
          log: 'Cover War II/III: Nailed the sunset spray shot — proof sheets cleared print.',
        },
      },
      {
        label: 'Cut an exclusive dock confession with Vale',
        tone: 'honest',
        sub: '+$350 · +420 Clout · +Vale Spark +8 · Advances Cover War',
        effects: {
          cash: 350,
          clout: 420,
          bond: { vale: 9, zara: 4 },
          spark: { vale: 8 },
          arc: { id: 'vale_zara', stage: 2 },
          log: 'Cover War II/III: Killed the leak with an unfiltered Vale dockside portrait.',
        },
      },
    ],
  },
  arc_vale_3: {
    id: 'arc_vale_3',
    title: 'Newsstand Crown',
    eyebrow: 'CHARACTER ARC · VALE & ZARA · III/III FINALE',
    placeLabel: 'Marina Sound Stage',
    panels: [
      {
        speaker: 'vale',
        speakerName: 'Valentina "Vale" Reyes',
        role: 'Dockside Lens',
        caption: 'Fresh stacks of Vice Current hit the Marina bar — your teal cowl splitting a four-foot Biscayne wake fills the entire cover.',
        line: '"Zara kept my darkroom grain and gave you the back foldout too. Every sponsor on South Beach knows #40 now."',
      },
    ],
    choices: [
      {
        label: 'Sign the print proofs — claim Cover Star perk!',
        tone: 'wild',
        sub: 'PERK UNLOCKED: +25% Race & Stunt Clout · +$1,200 · +900 Clout',
        effects: {
          cash: 1200,
          clout: 900,
          bond: { vale: 12, zara: 10 },
          spark: { vale: 8, zara: 8 },
          trust: { vale: 10, zara: 10 },
          flag: 'perk_cover_star',
          arc: { id: 'vale_zara', stage: 3 },
          rumor: 'NEWSSTANDS: #40 leads the Vice Current double cover — sponsor clout surges +25%!',
          log: 'Cover War III/III Complete: Unlocked COVER STAR PERK (+25% Race & Stunt Clout).',
        },
      },
    ],
  },

  arc_rory_1: {
    id: 'arc_rory_1',
    title: 'Late Light in Bay 7',
    eyebrow: 'CHARACTER ARC · RORY · I/III',
    placeLabel: 'Basin Bay 7 Pit',
    panels: [
      {
        speaker: 'rory',
        speakerName: 'Rory Callahan',
        role: 'Lead Mechanic',
        caption: 'Under a humming halogen drop-light, Rory unrolls a salt-stained impeller blueprint signed in faded blue grease pencil.',
        line: '"Your old man sketched this scoop angle twenty years ago. Never got the bronze wear-ring machined before he hung it up. Want to build it?"',
      },
    ],
    choices: [
      {
        label: 'Clear the bench & blueprint it tonight with Rory',
        tone: 'honest',
        sub: '+Rory Trust & Bond · +1 Tune Boost · Advances Bay 7 Blueprint',
        effects: {
          clout: 220,
          tuneBoost: 1,
          trust: { rory: 10 },
          bond: { rory: 9 },
          arc: { id: 'rory_bay7', stage: 1 },
          log: 'Bay 7 Blueprint I/III: Pulled the vintage intake drawings with Rory (+1 Tune Boost).',
        },
      },
      {
        label: 'Push full race spec — strip every ounce of dead weight',
        tone: 'bold',
        sub: '+$250 Sponsor Prep · +1 Tune Boost · -10 Energy · Advances Arc',
        effects: {
          cash: 250,
          energy: -10,
          tuneBoost: 1,
          trust: { rory: 8 },
          bond: { rory: 8 },
          arc: { id: 'rory_bay7', stage: 1 },
          log: 'Bay 7 Blueprint I/III: Stripped the hull for clean top-end (+1 Tune Boost).',
        },
      },
    ],
  },
  arc_rory_2: {
    id: 'arc_rory_2',
    title: 'Impeller Tolerance',
    eyebrow: 'CHARACTER ARC · RORY · II/III',
    placeLabel: 'Basin Bay 7 Pit',
    panels: [
      {
        speaker: 'rory',
        speakerName: 'Rory Callahan',
        role: 'Lead Mechanic',
        caption: 'Lathe shavings glitter across the rubber mat as Rory gauges the clearance down to three thousandths of an inch.',
        line: '"If we run too tight, salt grit locks the pump. Run it right on the edge and #40 hooks out of the starting gate like a railgun."',
      },
    ],
    choices: [
      {
        label: 'Pull an all-night hand-lap on the bronze wear ring',
        tone: 'bold',
        sub: '+Rory Trust +10 · +400 Clout · -10 Energy · Advances Bay 7 Blueprint',
        effects: {
          clout: 400,
          energy: -10,
          trust: { rory: 10 },
          bond: { rory: 8 },
          arc: { id: 'rory_bay7', stage: 2 },
          log: 'Bay 7 Blueprint II/III: Hand-lapped the bronze pump ring with Rory.',
        },
      },
      {
        label: 'Use shop crane spare titanium shims cleanly',
        tone: 'cool',
        sub: '+$300 Stipend Refund · +Rory Trust +8 · Advances Bay 7 Blueprint',
        effects: {
          cash: 300,
          clout: 300,
          trust: { rory: 8 },
          bond: { rory: 7 },
          arc: { id: 'rory_bay7', stage: 2 },
          log: 'Bay 7 Blueprint II/III: Shimmed the nozzle cone cleanly to zero wobble.',
        },
      },
    ],
  },
  arc_rory_3: {
    id: 'arc_rory_3',
    title: 'Dialed Past Zero',
    eyebrow: 'CHARACTER ARC · RORY · III/III FINALE',
    placeLabel: 'Basin Bay 7 Pit',
    panels: [
      {
        speaker: 'rory',
        speakerName: 'Rory Callahan',
        role: 'Lead Mechanic',
        caption: 'Rory torques the final titanium head nut, wipes his knuckles on a red rag, and tosses you the #40 lanyard.',
        line: '"Fourteen thousand RPM steady on the water dyno. Your dad would grin ear to ear. Go hunt the bay, kid."',
      },
    ],
    choices: [
      {
        label: 'Fire the Bay 7 Spec Hull — claim Blueprint perk!',
        tone: 'bold',
        sub: 'PERK UNLOCKED: +3 Tune Boost Races & Full Rest · +$800 · +750 Clout',
        effects: {
          cash: 800,
          clout: 750,
          energy: 40,
          tuneBoost: 3,
          trust: { rory: 14 },
          bond: { rory: 12 },
          flag: 'perk_bay7_blueprint',
          arc: { id: 'rory_bay7', stage: 3 },
          rumor: 'BAY 7: Rory’s legacy intake spec woke up #40 — rivals are checking hole-shot times.',
          log: 'Bay 7 Blueprint III/III Complete: Unlocked BAY 7 BLUEPRINT (+3 Tune Boost races & fresh hull).',
        },
      },
    ],
  },

  arc_marlo_1: {
    id: 'arc_marlo_1',
    title: 'Lantern Slip Manifest',
    eyebrow: 'CHARACTER ARC · MARLO · I/III',
    placeLabel: 'The Basin · Velvet Pier',
    panels: [
      {
        speaker: 'marlo',
        speakerName: 'Marlo Vance',
        role: 'Velvet Hostess',
        caption: 'Marlo sits on an overturned crate behind the Lantern Bar with two damp clipboards, rubbing tired eyes under amber string lights.',
        line: '"Dock wholesalers jacked slip ice and bar tabs 40% overnight. They think nobody notices a quiet pier crew getting squeezed out."',
      },
    ],
    choices: [
      {
        label: 'Back Marlo’s invoice audit & put your #40 stamp on the lease',
        tone: 'honest',
        sub: '+Marlo Bond & Trust +9 · +280 Clout · Advances Old Tide, New Wake',
        effects: {
          clout: 280,
          bond: { marlo: 9 },
          trust: { marlo: 9 },
          spark: { marlo: 6 },
          arc: { id: 'marlo_lantern', stage: 1 },
          log: 'Old Tide I/III: Put #40’s paddock weight behind Marlo’s pier lease.',
        },
      },
      {
        label: 'Pay down a chunk of the ice ledger upfront',
        tone: 'warm',
        sub: 'Cost $150 · +Marlo Bond +12 & Spark +9 · Advances Arc',
        cost: 150,
        effects: {
          cash: -150,
          clout: 340,
          bond: { marlo: 12 },
          trust: { marlo: 11 },
          spark: { marlo: 9 },
          arc: { id: 'marlo_lantern', stage: 1 },
          log: 'Old Tide I/III: Covered Marlo’s slip ice invoice cleanly.',
        },
      },
    ],
  },
  arc_marlo_2: {
    id: 'arc_marlo_2',
    title: 'Haulover Cove Quiet',
    eyebrow: 'CHARACTER ARC · MARLO · II/III',
    placeLabel: 'Haulover Sandbar · Cove',
    panels: [
      {
        speaker: 'marlo',
        speakerName: 'Marlo Vance',
        role: 'Velvet Hostess',
        caption: 'Beyond the party speakers, calm emerald shallow water laps against the hulls while Marlo lets her shoulders drop.',
        line: '"Everyone out here asks what I’m pouring or who’s winning. You’re the only person in Miami who actually stayed after closing time."',
      },
    ],
    choices: [
      {
        label: 'Promise her a quiet dinner away from the paddock noise',
        tone: 'warm',
        sub: '+Marlo Spark +11 · +Bond +9 · +360 Clout · Advances Arc',
        effects: {
          clout: 360,
          bond: { marlo: 9 },
          trust: { marlo: 9 },
          spark: { marlo: 11 },
          arc: { id: 'marlo_lantern', stage: 2 },
          log: 'Old Tide II/III: Shared the quiet cove sunset with Marlo.',
        },
      },
      {
        label: 'Toast to building a real Basin crew together',
        tone: 'cool',
        sub: '+Marlo Trust +11 · +$350 Tip Split · +320 Clout · Advances Arc',
        effects: {
          cash: 350,
          clout: 320,
          bond: { marlo: 8 },
          trust: { marlo: 11 },
          spark: { marlo: 7 },
          arc: { id: 'marlo_lantern', stage: 2 },
          log: 'Old Tide II/III: Locked in the Velvet Pier alliance with Marlo.',
        },
      },
    ],
  },
  arc_marlo_3: {
    id: 'arc_marlo_3',
    title: 'Keys to Lantern Slip',
    eyebrow: 'CHARACTER ARC · MARLO · III/III FINALE',
    placeLabel: 'Your Home Loft · Balcony',
    panels: [
      {
        speaker: 'marlo',
        speakerName: 'Marlo Vance',
        role: 'Velvet Hostess',
        caption: 'Marlo sets a warm takeaway box and a hammered brass Lantern House card onto your loft kitchen counter.',
        line: '"Wholesalers backed off once Velvet hit record dock nights. As far as Lantern House is concerned, your table never sees a check again."',
      },
    ],
    choices: [
      {
        label: 'Take the Brass Lantern Pass — pull her close',
        tone: 'warm',
        sub: 'PERK UNLOCKED: $0 Dinner Dates Forever · +$700 · +700 Clout',
        effects: {
          cash: 700,
          clout: 700,
          bond: { marlo: 14 },
          trust: { marlo: 14 },
          spark: { marlo: 14 },
          flag: 'perk_lantern_pass',
          arc: { id: 'marlo_lantern', stage: 3 },
          rumor: 'VELVET PIER: Marlo cleared the pier squeeze — #40 holds the brass Lantern Pass.',
          log: 'Old Tide III/III Complete: Unlocked LANTERN PASS ($0 home dinner dates).',
        },
      },
    ],
  },

  arc_boyd_1: {
    id: 'arc_boyd_1',
    title: 'Waterline Marker',
    eyebrow: 'CHARACTER ARC · BOYD · I/III',
    placeLabel: 'Stiltsville · Stilt Porch',
    panels: [
      {
        speaker: 'boyd',
        speakerName: 'Boyd Mercer',
        role: 'Stiltsville Broker',
        caption: 'Boyd taps a waterproof ledger against the bleached timber railing as snook circle under the yellow floodlights.',
        line: '"Everybody brings me bravado on this porch, #40. What I respect is a rider who knows when to run dark across the flats."',
      },
    ],
    choices: [
      {
        label: 'Run a quiet night buoy courier run for Boyd',
        tone: 'cool',
        sub: '+$450 · +Heat +1 · +Boyd Trust +9 · Advances Stiltsville Pressure',
        effects: {
          cash: 450,
          heat: 1,
          clout: 280,
          bond: { boyd: 7 },
          trust: { boyd: 9 },
          arc: { id: 'boyd_ledger', stage: 1 },
          log: 'Stiltsville I/III: Cleared Boyd’s shallow-flats marker run cleanly.',
        },
      },
      {
        label: 'Hold the porch & play straight poker with his captains',
        tone: 'honest',
        sub: '+$300 · Heat +0 · +Boyd Bond +8 · Advances Stiltsville Pressure',
        effects: {
          cash: 300,
          clout: 240,
          bond: { boyd: 8 },
          trust: { boyd: 7 },
          arc: { id: 'boyd_ledger', stage: 1 },
          log: 'Stiltsville I/III: Won clean seat credit at Boyd’s stilt table.',
        },
      },
    ],
  },
  arc_boyd_2: {
    id: 'arc_boyd_2',
    title: 'Channel Sweep',
    eyebrow: 'CHARACTER ARC · BOYD · II/III',
    placeLabel: 'Stiltsville · Channel Dock',
    panels: [
      {
        speaker: 'boyd',
        speakerName: 'Boyd Mercer',
        role: 'Stiltsville Broker',
        caption: 'A patrol spotlight sweeps across the shoal markers two hundred yards west while Boyd’s lookouts kill the deck lanterns.',
        line: '"Patrol’s tagging hulls leaving Stiltsville. We either scrub their buoy log quietly or draw their wake North."',
      },
    ],
    choices: [
      {
        label: 'Decoy patrol away through the finger shoals at 60 mph',
        tone: 'wild',
        sub: '+$650 · +520 Clout · Heat -1 · +Boyd Trust +10 · Advances Arc',
        effects: {
          cash: 650,
          clout: 520,
          heat: -1,
          bond: { boyd: 8 },
          trust: { boyd: 10 },
          arc: { id: 'boyd_ledger', stage: 2 },
          log: 'Stiltsville II/III: Lost the patrol cutter in the finger flats.',
        },
      },
      {
        label: 'Go dark beside Boyd’s pilings & let them pass',
        tone: 'cool',
        sub: '+$400 · Heat -2 · +Boyd Bond +9 · Advances Arc',
        effects: {
          cash: 400,
          clout: 340,
          heat: -2,
          bond: { boyd: 9 },
          trust: { boyd: 8 },
          arc: { id: 'boyd_ledger', stage: 2 },
          log: 'Stiltsville II/III: Rode silent under the pilings (-2 Patrol Heat).',
        },
      },
    ],
  },
  arc_boyd_3: {
    id: 'arc_boyd_3',
    title: 'Ghost Slip Charter',
    eyebrow: 'CHARACTER ARC · BOYD · III/III FINALE',
    placeLabel: 'Stiltsville · Backroom',
    panels: [
      {
        speaker: 'boyd',
        speakerName: 'Boyd Mercer',
        role: 'Stiltsville Broker',
        caption: 'Boyd slides a laminated offshore dock registry across the card felt and drops a heavy envelope beside it.',
        line: '"My lawyers handle every channel citation from Key Biscayne to Haulover now. Consider your patrol fees cut in half for good."',
      },
    ],
    choices: [
      {
        label: 'Pocket the Charter — claim Boyd Cover perk!',
        tone: 'cool',
        sub: 'PERK UNLOCKED: 50% Reduced Patrol Fee · +$1,400 · Heat -2 · +700 Clout',
        effects: {
          cash: 1400,
          clout: 700,
          heat: -2,
          bond: { boyd: 12 },
          trust: { boyd: 12 },
          flag: 'perk_boyd_cover',
          arc: { id: 'boyd_ledger', stage: 3 },
          rumor: 'STILTSVILLE: #40 holds Boyd Mercer’s Ghost Slip Charter — patrol fines halved!',
          log: 'Stiltsville III/III Complete: Unlocked BOYD COVER (50% lower patrol fees).',
        },
      },
    ],
  },

  arc_nico_1: {
    id: 'arc_nico_1',
    title: 'Carbon Cowl Inspection',
    eyebrow: 'CHARACTER ARC · NICO ALTAMAR · I/III',
    placeLabel: 'The Basin · Paddock Slip',
    panels: [
      {
        speaker: 'nico',
        speakerName: 'Nico Altamar',
        role: 'Defending Champion',
        caption: 'Nico snaps the hood off his #1 Altamar factory hull, revealing a mirror-polished carbon intake plenum.',
        line: '"Look close, rookie. Most challengers think it’s money. Look at the water line — it’s weight balance after mile three. Think you can touch it?"',
      },
    ],
    choices: [
      {
        label: 'Respect the engineering — compare choppy trim notes',
        tone: 'cool',
        sub: '+Nico Bond & Trust +8 · +320 Clout · Advances Altamar R&D',
        effects: {
          clout: 320,
          bond: { nico: 8 },
          trust: { nico: 8 },
          arc: { id: 'nico_rematch', stage: 1 },
          log: 'Altamar R&D I/III: Traded factory trim geometry notes with Nico.',
        },
      },
      {
        label: 'Call out the carbon flash — beat you on stock fiberglass',
        tone: 'bold',
        sub: '+420 Clout · +$250 Side Bet · +Grudge · Advances Altamar R&D',
        effects: {
          cash: 250,
          clout: 420,
          bond: { nico: 5 },
          grudge: { nico: 5 },
          arc: { id: 'nico_rematch', stage: 1 },
          log: 'Altamar R&D I/III: Needle-checked Nico Altamar right in front of his pit crew.',
        },
      },
    ],
  },
  arc_nico_2: {
    id: 'arc_nico_2',
    title: 'Stopwatch Stake',
    eyebrow: 'CHARACTER ARC · NICO ALTAMAR · II/III',
    placeLabel: 'The Basin · Start Pontoon',
    panels: [
      {
        speaker: 'nico',
        speakerName: 'Nico Altamar',
        role: 'Defending Champion',
        caption: 'Nico holds up two brass stopwatches at dusk while the Basin gantry lights reflect in black bay water.',
        line: '"Sector two sweepers separate tourists from title contenders. Put your name on a split time with me right now."',
      },
    ],
    choices: [
      {
        label: 'Throw down a full-throttle timed split in traffic',
        tone: 'wild',
        sub: '+$550 · +540 Clout · +Nico Bond +7 · Advances Altamar R&D',
        effects: {
          cash: 550,
          clout: 540,
          bond: { nico: 7 },
          trust: { nico: 7 },
          arc: { id: 'nico_rematch', stage: 2 },
          log: 'Altamar R&D II/III: Matched Nico’s Sector 2 stopwatch split to the hundredth.',
        },
      },
      {
        label: 'Trade GPS lines over cold espresso on the pontoon',
        tone: 'honest',
        sub: '+$350 · +420 Clout · +Nico Trust +10 · Advances Altamar R&D',
        effects: {
          cash: 350,
          clout: 420,
          bond: { nico: 9 },
          trust: { nico: 10 },
          arc: { id: 'nico_rematch', stage: 2 },
          log: 'Altamar R&D II/III: Decoded Nico’s buoy entry apex cleanly.',
        },
      },
    ],
  },
  arc_nico_3: {
    id: 'arc_nico_3',
    title: 'Peer on Biscayne',
    eyebrow: 'CHARACTER ARC · NICO ALTAMAR · III/III FINALE',
    placeLabel: 'Basin Main Pier · Champions Slip',
    panels: [
      {
        speaker: 'nico',
        speakerName: 'Nico Altamar',
        role: 'Defending Champion',
        caption: 'Nico walks down the center plank without his crew, stopping shoulder-to-shoulder beside your #40 transom.',
        line: '"No more rookie talk, #40. You earn this water every heat. When the #1 plate’s on the line, I want nobody beside me except you."',
      },
    ],
    choices: [
      {
        label: 'Shake Nico’s hand — Giant Killer unlocked!',
        tone: 'bold',
        sub: 'PERK UNLOCKED: Giant Killer · +$1,800 · +1,100 Clout · +1 Tune Boost',
        effects: {
          cash: 1800,
          clout: 1100,
          tuneBoost: 1,
          bond: { nico: 14 },
          trust: { nico: 14 },
          flag: 'perk_giant_killer',
          arc: { id: 'nico_rematch', stage: 3 },
          rumor: 'TITLE ROW: Nico Altamar called #40 an equal on the Main Pier — Giant Killer status!',
          log: 'Altamar R&D III/III Complete: Unlocked GIANT KILLER (+$1,800, +1,100 Clout, +1 Tune Boost).',
        },
      },
    ],
  },

  arc_camille_1: {
    id: 'arc_camille_1',
    title: 'Turn Three Exit Speed',
    eyebrow: 'CHARACTER ARC · CAMILLE · I/III',
    placeLabel: 'The Basin · East Pit Canopy',
    panels: [
      {
        speaker: 'camille',
        speakerName: 'Camille Laurent',
        role: 'Pro Circuit Works Contender',
        caption: 'Camille sets two waterproof telemetry tablets side-by-side on an overturned fuel drum, wind whipping her red-and-white kit.',
        line: '"Everyone in Miami trims the nose high for straight-line bragging rights. Look at your turn-three trace — you carry five extra knots if you trust the chine."',
      },
    ],
    choices: [
      {
        label: 'Share #40’s raw GPS splits — learn European apex discipline',
        tone: 'honest',
        sub: '+Camille Trust +10 & Bond +8 · +300 Clout · Advances Late Apex Protocol',
        effects: {
          clout: 300,
          trust: { camille: 10 },
          bond: { camille: 8 },
          spark: { camille: 6 },
          arc: { id: 'camille_apex', stage: 1 },
          log: 'Late Apex I/III: Traded open-book telemetry with Camille Laurent.',
        },
      },
      {
        label: 'Tease her: "Beat me to buoy three first, then lecture my chine"',
        tone: 'wild',
        sub: '+Camille Spark +9 · +$300 Side Split · +340 Clout · Advances Arc',
        effects: {
          cash: 300,
          clout: 340,
          bond: { camille: 7 },
          spark: { camille: 9 },
          arc: { id: 'camille_apex', stage: 1 },
          log: 'Late Apex I/III: Challenged Camille’s works-team split on the Basin flats.',
        },
      },
    ],
  },
  arc_camille_2: {
    id: 'arc_camille_2',
    title: 'Cross-Chop Wind Read',
    eyebrow: 'CHARACTER ARC · CAMILLE · II/III',
    placeLabel: 'Haulover Sandbar · Outer Cut',
    panels: [
      {
        speaker: 'camille',
        speakerName: 'Camille Laurent',
        role: 'Pro Circuit Works Contender',
        caption: 'Past the Haulover markers, three-foot southeast rollers stack against the outgoing tide while Camille idles right beside your rail.',
        line: '"In Marseille, rough chop breaks half the grid before lap two. Ride off my hip through this cut — feel where the water goes soft."',
      },
    ],
    choices: [
      {
        label: 'Lock wing-to-wing through the Haulover rollers at 58 mph',
        tone: 'bold',
        sub: '+Camille Spark +10 & Trust +8 · +480 Clout · -8 Energy · Advances Arc',
        effects: {
          clout: 480,
          energy: -8,
          bond: { camille: 9 },
          trust: { camille: 8 },
          spark: { camille: 10 },
          arc: { id: 'camille_apex', stage: 2 },
          log: 'Late Apex II/III: Carved the Haulover outer rollers wing-to-wing with Camille.',
        },
      },
      {
        label: 'Pause in the turquoise lee & study the swell rhythm together',
        tone: 'warm',
        sub: '+Camille Spark +11 & Bond +9 · +360 Clout · Advances Arc',
        effects: {
          clout: 360,
          bond: { camille: 9 },
          trust: { camille: 9 },
          spark: { camille: 11 },
          arc: { id: 'camille_apex', stage: 2 },
          log: 'Late Apex II/III: Read the emerald lee current with Camille.',
        },
      },
    ],
  },
  arc_camille_3: {
    id: 'arc_camille_3',
    title: 'Works-Spec Handshake',
    eyebrow: 'CHARACTER ARC · CAMILLE · III/III FINALE',
    placeLabel: 'The Basin · Start Pier',
    panels: [
      {
        speaker: 'camille',
        speakerName: 'Camille Laurent',
        role: 'Pro Circuit Works Contender',
        caption: 'Camille clips a brushed-aluminum European works transponder onto your #40 steering column and leans in close enough to smell ocean salt.',
        line: '"My factory engineer thinks I’m crazy giving a privateer our split mapping. Don’t waste it — put both of us on the front row."',
      },
    ],
    choices: [
      {
        label: 'Lock in Works Telemetry — claim +$200 Podium Bonus perk!',
        tone: 'bold',
        sub: 'PERK UNLOCKED: +$200 Bonus Purse on P1–P3 Finishes · +1 Tune Boost · +$900',
        effects: {
          cash: 900,
          clout: 850,
          tuneBoost: 1,
          bond: { camille: 14 },
          trust: { camille: 14 },
          spark: { camille: 12 },
          flag: 'perk_works_telemetry',
          arc: { id: 'camille_apex', stage: 3 },
          rumor: 'PADDOCK BUZZ: Camille Laurent shared European works telemetry directly with #40!',
          log: 'Late Apex III/III Complete: Unlocked WORKS TELEMETRY (+$200 bonus purse on P1–P3 & +1 Tune Boost).',
        },
      },
    ],
  },

  arc_dante_1: {
    id: 'arc_dante_1',
    title: 'Behind the Velvet Rope',
    eyebrow: 'CHARACTER ARC · DANTE · I/III',
    placeLabel: 'The Basin · Velvet Deck VIP',
    panels: [
      {
        speaker: 'dante',
        speakerName: 'Dante Reyes',
        role: 'South Beach VIP Promoter',
        caption: 'Gold chains catching neon magenta, Dante slides past two velvet stanchions and drops an embossed black wristband into your palm.',
        line: '"Half these yacht brokers spend fifty grand just to get their logo photographed near a fast hull. Stand next to me for ten minutes and let ’em bid."',
      },
    ],
    choices: [
      {
        label: 'Work the VIP rail with Dante — turn charm into sponsor buzz',
        tone: 'cool',
        sub: '+$450 Promoter Split · +360 Clout · +Dante Bond & Spark · Advances Arc',
        effects: {
          cash: 450,
          clout: 360,
          bond: { dante: 9 },
          spark: { dante: 8 },
          trust: { dante: 7 },
          arc: { id: 'dante_velvet', stage: 1 },
          log: 'Velvet Rope I/III: Worked the VIP deck alongside Dante Reyes (+$450).',
        },
      },
      {
        label: 'Pull Dante off the rail: "Skip the brokers — pour us two cold ones"',
        tone: 'warm',
        sub: '+Dante Spark +11 · +Bond +9 · +280 Clout · Advances Arc',
        effects: {
          clout: 280,
          bond: { dante: 9 },
          spark: { dante: 11 },
          trust: { dante: 8 },
          arc: { id: 'dante_velvet', stage: 1 },
          log: 'Velvet Rope I/III: Stole Dante away from the VIP crowd for private drinks.',
        },
      },
    ],
  },
  arc_dante_2: {
    id: 'arc_dante_2',
    title: 'Gold Coast Bottle Coup',
    eyebrow: 'CHARACTER ARC · DANTE · II/III',
    placeLabel: 'Haulover Sandbar · Gold Coast 115',
    panels: [
      {
        speaker: 'dante',
        speakerName: 'Dante Reyes',
        role: 'South Beach VIP Promoter',
        caption: 'Altamar’s PR crew tried to buy out the Gold Coast stern cabana right before sunset — Dante grins while holding the DJ’s aux line.',
        line: '"Nico’s people paid double to freeze #40 off the yacht deck. Watch how fast South Beach flips when you roll up beside me."',
      },
    ],
    choices: [
      {
        label: 'Pop magnum sparklers on the stern & steal the whole yacht crowd',
        tone: 'wild',
        sub: '+$600 Sponsor Tip · +560 Clout · +Dante Spark +9 · Advances Arc',
        effects: {
          cash: 600,
          clout: 560,
          bond: { dante: 9 },
          spark: { dante: 9 },
          grudge: { nico: 4 },
          arc: { id: 'dante_velvet', stage: 2 },
          log: 'Velvet Rope II/III: Hijacked the Gold Coast 115 sunset deck with Dante.',
        },
      },
      {
        label: 'Broker a quiet promoter truce & lock in VIP yacht passes',
        tone: 'cool',
        sub: '+$500 · +420 Clout · +Dante Trust +10 · Advances Arc',
        effects: {
          cash: 500,
          clout: 420,
          bond: { dante: 8 },
          trust: { dante: 10 },
          spark: { dante: 6 },
          arc: { id: 'dante_velvet', stage: 2 },
          log: 'Velvet Rope II/III: Locked in permanent VIP yacht access through Dante.',
        },
      },
    ],
  },
  arc_dante_3: {
    id: 'arc_dante_3',
    title: 'Black Card on Biscayne',
    eyebrow: 'CHARACTER ARC · DANTE · III/III FINALE',
    placeLabel: 'Stiltsville · High-Roller Porch',
    panels: [
      {
        speaker: 'dante',
        speakerName: 'Dante Reyes',
        role: 'South Beach VIP Promoter',
        caption: 'Under Stiltsville lanterns, Dante flips a heavy obsidian VIP card across the felt and taps two fingers against your collar.',
        line: '"Every tiki bar tab at Haulover runs on my house account now, and Boyd bumped your poker table rake 20%. You run South Beach after dark, cariño."',
      },
    ],
    choices: [
      {
        label: 'Claim the Obsidian Velvet VIP Pass!',
        tone: 'wild',
        sub: 'PERK UNLOCKED: $0 Sandbar Rounds & +20% Poker Payout · +$1,100 · +800 Clout',
        effects: {
          cash: 1100,
          clout: 800,
          bond: { dante: 13 },
          trust: { dante: 12 },
          spark: { dante: 13 },
          flag: 'perk_velvet_vip',
          arc: { id: 'dante_velvet', stage: 3 },
          rumor: 'SOUTH BEACH VIP: Dante Reyes handed #40 the Obsidian Pass — tabs comped from Velvet to Haulover!',
          log: 'Velvet Rope III/III Complete: Unlocked VELVET VIP ($0 Sandbar rounds & +20% poker payouts).',
        },
      },
    ],
  },

  arc_kendra_1: {
    id: 'arc_kendra_1',
    title: 'Moonlight Cut Line',
    eyebrow: 'CHARACTER ARC · KENDRA · I/III',
    placeLabel: 'The Basin · Midnight Launch Slip',
    panels: [
      {
        speaker: 'kendra',
        speakerName: 'Kendra "Viper" Cruz',
        role: 'Midnight Outlaw Racer',
        caption: 'Cyan harness glowing under sodium pier lamps, Kendra leans over your #40 throttle lever with a razor-sharp smile.',
        line: '"Nico always lifts half a breath before the port channel piling. He hated when I didn’t. Want to see the line he never figured out?"',
      },
    ],
    choices: [
      {
        label: 'Follow Kendra dark down the cut — flat-out past the pilings',
        tone: 'wild',
        sub: '+Kendra Spark +11 · +$350 Outlaw Pot · +360 Clout · Heat +1 · Advances Arc',
        effects: {
          cash: 350,
          clout: 360,
          heat: 1,
          bond: { kendra: 9 },
          spark: { kendra: 11 },
          grudge: { nico: 3 },
          arc: { id: 'kendra_viper', stage: 1 },
          log: 'Midnight Cut I/III: Ran the dark port channel flat-out behind Kendra.',
        },
      },
      {
        label: 'Ask Kendra about walking away from Altamar Racing first',
        tone: 'honest',
        sub: '+Kendra Trust +10 & Spark +8 · +280 Clout · Advances Arc',
        effects: {
          clout: 280,
          bond: { kendra: 8 },
          trust: { kendra: 10 },
          spark: { kendra: 8 },
          arc: { id: 'kendra_viper', stage: 1 },
          log: 'Midnight Cut I/III: Heard Kendra’s real break from Altamar Racing.',
        },
      },
    ],
  },
  arc_kendra_2: {
    id: 'arc_kendra_2',
    title: 'No-Buoy Flats Sprint',
    eyebrow: 'CHARACTER ARC · KENDRA · II/III',
    placeLabel: 'Stiltsville · Outer Channel',
    panels: [
      {
        speaker: 'kendra',
        speakerName: 'Kendra "Viper" Cruz',
        role: 'Midnight Outlaw Racer',
        caption: 'Two twin-hull outlaw runners flash green strobe sticks off Stiltsville pilings while Kendra idles beside you, laughing into the spray.',
        line: '"Quarter-mile dead-stop drag across the moonlight flats. Take this purse and half the bay stops talking about Altamar."',
      },
    ],
    choices: [
      {
        label: 'Pin the kill switch & launch nose-to-nose with Viper',
        tone: 'bold',
        sub: '+$650 Drag Pot · +520 Clout · +Kendra Spark +10 · -10 Energy · Advances Arc',
        effects: {
          cash: 650,
          clout: 520,
          energy: -10,
          bond: { kendra: 9 },
          spark: { kendra: 10 },
          trust: { kendra: 8 },
          arc: { id: 'kendra_viper', stage: 2 },
          log: 'Midnight Cut II/III: Swept the Stiltsville moonlight drag sprint with Kendra.',
        },
      },
      {
        label: 'Split the ignition timing trick before the strobe drops',
        tone: 'cool',
        sub: '+$450 · +1 Tune Boost · +Kendra Trust +10 · Advances Arc',
        effects: {
          cash: 450,
          clout: 380,
          tuneBoost: 1,
          bond: { kendra: 8 },
          trust: { kendra: 10 },
          spark: { kendra: 7 },
          arc: { id: 'kendra_viper', stage: 2 },
          log: 'Midnight Cut II/III: Tuned Viper’s launch map onto #40 (+1 Tune Boost).',
        },
      },
    ],
  },
  arc_kendra_3: {
    id: 'arc_kendra_3',
    title: 'Viper Ignition Key',
    eyebrow: 'CHARACTER ARC · KENDRA · III/III FINALE',
    placeLabel: 'The Basin · West Launch Pier',
    panels: [
      {
        speaker: 'kendra',
        speakerName: 'Kendra "Viper" Cruz',
        role: 'Midnight Outlaw Racer',
        caption: 'Right in view of Nico’s paddock hauler, Kendra plugs her custom titanium rev-map chip into #40 and hooks a finger into your jacket.',
        line: '"My custom hole-shot timing map — zero hesitation off the elastic band. Go embarrass my ex in front of all of Miami, #40."',
      },
    ],
    choices: [
      {
        label: 'Flash Viper’s Launch Map — claim +2 Tune Boost & $1,400!',
        tone: 'wild',
        sub: 'PERK UNLOCKED: Viper Launch (+2 Tune Boost Heats) · +$1,400 · +900 Clout',
        effects: {
          cash: 1400,
          clout: 900,
          tuneBoost: 2,
          bond: { kendra: 14 },
          trust: { kendra: 12 },
          spark: { kendra: 14 },
          grudge: { nico: 6 },
          flag: 'perk_viper_launch',
          arc: { id: 'kendra_viper', stage: 3 },
          rumor: 'MIDNIGHT WIRE: Kendra "Viper" Cruz flashed her outlaw launch map onto #40 right past Nico’s hauler!',
          log: 'Midnight Cut III/III Complete: Unlocked VIPER LAUNCH (+2 Tune Boost heats & +$1,400 pot).',
        },
      },
    ],
  },

  arc_yanet_1: {
    id: 'arc_yanet_1',
    title: 'Red Ink on Bay 7',
    eyebrow: 'CHARACTER ARC · YANET · I/III',
    placeLabel: 'The Basin · Bay 7 Apron',
    panels: [
      {
        speaker: 'yanet',
        speakerName: 'Yanet Morales',
        role: 'Sister · Bay 7 Ledger Boss',
        caption: 'Yanet slaps a stack of pink harbor invoices onto the workbench beside two steaming colada cups.',
        line: '"Marina management slipped a thirty-day back-rent surcharge onto Bay 7 right when Vos Capital started asking questions. Sit down — we’re fixing our books."',
      },
    ],
    choices: [
      {
        label: 'Audit every line with Yanet & catch the double-billed slip fee',
        tone: 'honest',
        sub: '+$350 Refund Recovered · +Yanet Trust +10 & Bond +9 · Advances Bay 7 Books',
        effects: {
          cash: 350,
          clout: 260,
          bond: { yanet: 9 },
          trust: { yanet: 10 },
          arc: { id: 'yanet_ledger', stage: 1 },
          log: 'Bay 7 Books I/III: Audited the harbor billing errors with Yanet (+$350 recovered).',
        },
      },
      {
        label: 'Promise Yanet your next podium purse goes straight to the bay',
        tone: 'bold',
        sub: '+Yanet Bond +10 · +320 Clout · +Energy +10 · Advances Arc',
        effects: {
          clout: 320,
          energy: 10,
          bond: { yanet: 10 },
          trust: { yanet: 8 },
          arc: { id: 'yanet_ledger', stage: 1 },
          log: 'Bay 7 Books I/III: Pledged your racing winnings to keep Bay 7 independent.',
        },
      },
    ],
  },
  arc_yanet_2: {
    id: 'arc_yanet_2',
    title: 'Harbor Lease Counter-Offer',
    eyebrow: 'CHARACTER ARC · YANET · II/III',
    placeLabel: 'The Basin · Café Sereno',
    panels: [
      {
        speaker: 'yanet',
        speakerName: 'Yanet Morales',
        role: 'Sister · Bay 7 Ledger Boss',
        caption: 'Yanet taps a neat binder across the café marble while parts distributors wave from the marina gate.',
        line: '"With #40 pulling crowds every weekend, wholesale suppliers suddenly want our shop logo on their crates. Ready to squeeze them for family pricing?"',
      },
    ],
    choices: [
      {
        label: 'Sign the Bay 7 Co-Op parts deal Yanet negotiated',
        tone: 'cool',
        sub: '+$500 Rebate · +400 Clout · +Yanet Trust +10 · Advances Bay 7 Books',
        effects: {
          cash: 500,
          clout: 400,
          bond: { yanet: 9 },
          trust: { yanet: 10 },
          arc: { id: 'yanet_ledger', stage: 2 },
          log: 'Bay 7 Books II/III: Closed the wholesale parts co-op deal with Yanet.',
        },
      },
      {
        label: 'Bring Rory in too so Bay 7 shares the tooling discount',
        tone: 'honest',
        sub: '+$350 · +Yanet & Rory Trust +9 · +380 Clout · Advances Arc',
        effects: {
          cash: 350,
          clout: 380,
          bond: { yanet: 9, rory: 6 },
          trust: { yanet: 9, rory: 9 },
          arc: { id: 'yanet_ledger', stage: 2 },
          log: 'Bay 7 Books II/III: Locked in co-op shop pricing for Yanet and Rory.',
        },
      },
    ],
  },
  arc_yanet_3: {
    id: 'arc_yanet_3',
    title: 'Bay 7 Paid In Full',
    eyebrow: 'CHARACTER ARC · YANET · III/III FINALE',
    placeLabel: 'Your Home Loft · Above Bay 7',
    panels: [
      {
        speaker: 'yanet',
        speakerName: 'Yanet Morales',
        role: 'Sister · Bay 7 Ledger Boss',
        caption: 'Yanet raises a tiny porcelain cafecito cup in your loft kitchen and slides the stamped, debt-free Bay 7 shop deed across the counter.',
        line: '"Zero liens, hermanito. Nobody in Miami can squeeze our family pit again — and every part you bolt onto #40 is 20% off wholesale from here out."',
      },
    ],
    choices: [
      {
        label: 'Toast Bay 7 Family Ownership — claim 20% Parts Discount!',
        tone: 'warm',
        sub: 'PERK UNLOCKED: 20% Off All Bay 7 Ski Parts Forever · +$1,000 · +750 Clout',
        effects: {
          cash: 1000,
          clout: 750,
          energy: 30,
          bond: { yanet: 14, rory: 8 },
          trust: { yanet: 14, rory: 8 },
          flag: 'perk_family_ledger',
          arc: { id: 'yanet_ledger', stage: 3 },
          rumor: 'BAY 7 PAID OFF: Yanet Morales cleared the family slip deed — wholesale parts rolling straight into #40!',
          log: 'Bay 7 Books III/III Complete: Unlocked FAMILY LEDGER (20% off all Bay 7 ski parts).',
        },
      },
    ],
  },

  arc_quinn_1: {
    id: 'arc_quinn_1',
    title: 'Hot Mic on the Apron',
    eyebrow: 'CHARACTER ARC · QUINN · I/III',
    placeLabel: 'The Basin · Main Pier',
    panels: [
      {
        speaker: 'quinn',
        speakerName: 'Quinn Mercer',
        role: 'Tour Docuseries Director',
        caption: 'Quinn clips a tiny matte-black lav mic to your collar while her boom operator frames Bay 7 behind you.',
        line: '"Network execs wanted Episode One to follow Nico’s factory hauler. Give me sixty seconds of unfiltered truth and I’ll cut the whole premiere around #40."',
      },
    ],
    choices: [
      {
        label: 'Speak raw about privateer grit — no polished sponsor lines',
        tone: 'honest',
        sub: '+Quinn Trust +10 & Spark +7 · +400 Clout · Advances Biscayne Cut',
        effects: {
          clout: 400,
          bond: { quinn: 9 },
          trust: { quinn: 10 },
          spark: { quinn: 7 },
          arc: { id: 'quinn_premiere', stage: 1 },
          log: 'Biscayne Cut I/III: Gave Quinn an unscripted privateer cold-open.',
        },
      },
      {
        label: 'Look straight into her lens: "Tell Altamar we’re filming his sunset"',
        tone: 'bold',
        sub: '+480 Clout · +Quinn Spark +9 · +Nico Grudge +3 · Advances Arc',
        effects: {
          clout: 480,
          bond: { quinn: 8 },
          spark: { quinn: 9 },
          grudge: { nico: 3 },
          arc: { id: 'quinn_premiere', stage: 1 },
          log: 'Biscayne Cut I/III: Dropped a viral rivalry soundbite for Quinn’s camera.',
        },
      },
    ],
  },
  arc_quinn_2: {
    id: 'arc_quinn_2',
    title: 'Sunset Chase Reel',
    eyebrow: 'CHARACTER ARC · QUINN · II/III',
    placeLabel: 'Haulover Sandbar · Chase Boat',
    panels: [
      {
        speaker: 'quinn',
        speakerName: 'Quinn Mercer',
        role: 'Tour Docuseries Director',
        caption: 'A low-slung cinema drone hovers ten feet off the emerald wake as Quinn leans over the chase boat gunwale grinning.',
        line: '"Golden hour’s got four minutes left! Carve right under the lens so the spray catches fire — then come sit beside me off the record."',
      },
    ],
    choices: [
      {
        label: 'Lay #40 on its rail & paint the drone lens with sunset spray',
        tone: 'wild',
        sub: '+$500 Appearance Fee · +580 Clout · +Quinn Spark +10 · Advances Arc',
        effects: {
          cash: 500,
          clout: 580,
          bond: { quinn: 9 },
          spark: { quinn: 10 },
          trust: { quinn: 8 },
          arc: { id: 'quinn_premiere', stage: 2 },
          log: 'Biscayne Cut II/III: Nailed the golden-hour chase reel for Quinn.',
        },
      },
      {
        label: 'Cut the engine early & spend golden hour off-camera with Quinn',
        tone: 'warm',
        sub: '+Quinn Spark +12 & Bond +10 · +420 Clout · Advances Arc',
        effects: {
          clout: 420,
          bond: { quinn: 10 },
          spark: { quinn: 12 },
          trust: { quinn: 9 },
          arc: { id: 'quinn_premiere', stage: 2 },
          log: 'Biscayne Cut II/III: Traded the drone shot for quiet golden hour with Quinn.',
        },
      },
    ],
  },
  arc_quinn_3: {
    id: 'arc_quinn_3',
    title: 'Season Premiere Cut',
    eyebrow: 'CHARACTER ARC · QUINN · III/III FINALE',
    placeLabel: 'The Basin · East Jetty Screening',
    panels: [
      {
        speaker: 'quinn',
        speakerName: 'Quinn Mercer',
        role: 'Tour Docuseries Director',
        caption: 'Projector light flickers across a white sail hung on East Jetty — the title card slams onto screen: HOLESHOT · MIAMI #40.',
        line: '"Network greenlit six episodes before the credits even rolled. Everywhere you dock from now on, the cameras — and the clout — follow you."',
      },
    ],
    choices: [
      {
        label: 'Roll Credits with Quinn — claim Docuseries Star (+15% Clout)!',
        tone: 'wild',
        sub: 'PERK UNLOCKED: +15% Bonus Clout Everywhere · +$1,200 · +1,000 Clout',
        effects: {
          cash: 1200,
          clout: 1000,
          bond: { quinn: 14 },
          trust: { quinn: 13 },
          spark: { quinn: 13 },
          flag: 'perk_docuseries_star',
          arc: { id: 'quinn_premiere', stage: 3 },
          rumor: 'STREAMING #1: Quinn Mercer’s Biscayne Cut premiere made #40 an overnight Miami star (+15% Clout)!',
          log: 'Biscayne Cut III/III Complete: Unlocked DOCUSERIES STAR (+15% Clout across races & hangouts).',
        },
      },
    ],
  },

  grp_bay7_colada: {
    id: 'grp_bay7_colada',
    title: 'Bay 7 Wrench & Colada',
    eyebrow: 'LIVE 3D CREW HANGOUT · BAY 7',
    placeLabel: 'The Basin · Bay 7 Apron',
    panels: [
      {
        speaker: 'rory',
        speakerName: 'Rory Callahan',
        role: 'Lead Mechanic',
        caption: 'Rory cracks open a fresh sleeve of tiny plastic cafecito cups while Yanet leans against #40’s transom and Marlo laughs across the hoist.',
        line: '"Four cups of Cuban rocket fuel and a fresh intake check — this is how championships actually get built, kid."',
      },
      {
        speaker: 'yanet',
        speakerName: 'Yanet Morales',
        role: 'Bay 7 Ledger Boss',
        caption: 'Yanet holds up her cup with a proud smirk.',
        line: '"Just don’t spill espresso on my invoice clipboard. Tell the crew what we’re gunning for next!"',
      },
    ],
    choices: [
      {
        label: 'Toast Bay 7: "Plate One stays in this shop!"',
        tone: 'bold',
        sub: '+320 Clout · +Rory, Yanet & Marlo Bond +5 · Energy +20% · Hull 100%',
        effects: {
          clout: 320,
          energy: 20,
          bond: { rory: 5, yanet: 5, marlo: 5 },
          trust: { rory: 5, yanet: 5 },
          rumor: 'BAY 7 CREW: Rory, Yanet, Marlo & #40 locked in over morning colada at the Basin hoist.',
          log: 'Crew Hangout (Bay 7): Shared cafecito & hull prep with Rory, Yanet & Marlo.',
        },
      },
      {
        label: 'Keep it humble: "Wouldn’t even be on the water without you three"',
        tone: 'honest',
        sub: '+260 Clout · +Trust +7 across crew · +Bond +6 · Energy +25%',
        effects: {
          clout: 260,
          energy: 25,
          bond: { rory: 6, yanet: 6, marlo: 6 },
          trust: { rory: 7, yanet: 7, marlo: 5 },
          log: 'Crew Hangout (Bay 7): Tightened family trust across the Bay 7 crew.',
        },
      },
    ],
  },
  grp_velvet_table: {
    id: 'grp_velvet_table',
    title: 'Velvet Deck Champagne Table',
    eyebrow: 'LIVE 3D CREW HANGOUT · VELVET DECK',
    placeLabel: 'The Basin · Velvet Deck VIP',
    panels: [
      {
        speaker: 'dante',
        speakerName: 'Dante Reyes',
        role: 'South Beach VIP Promoter',
        caption: 'Sparklers hiss over the corner table as Vale lifts her 35mm lens, Zara swirls chilled rosé, and Marlo slides fresh glasses across.',
        line: '"Look around, #40 — every sponsor rep on the boardwalk is trying to get a seat at YOUR booth tonight."',
      },
      {
        speaker: 'vale',
        speakerName: 'Valentina "Vale" Reyes',
        role: 'Dockside Lens',
        caption: 'Vale catches your eye over the rim of her glass.',
        line: '"Give us a toast worth printing, hotshot."',
      },
    ],
    choices: [
      {
        label: 'Raise the magnum: "To fast hulls and louder Miami nights!"',
        tone: 'wild',
        sub: '+480 Clout · +Spark +6 & Bond +5 with Vale, Marlo, Dante & Zara',
        effects: {
          clout: 480,
          bond: { vale: 5, marlo: 5, dante: 5, zara: 5 },
          spark: { vale: 6, marlo: 6, dante: 6, zara: 6 },
          rumor: 'VELVET VIP: #40 held court with Vale, Marlo, Dante & Zara under bottle sparklers on Velvet Deck!',
          log: 'Crew Hangout (Velvet Deck): Lit up the VIP booth with Vale, Marlo, Dante & Zara.',
        },
      },
      {
        label: 'Keep the booth intimate & trade real dock stories all night',
        tone: 'warm',
        sub: '+360 Clout · +Trust +6 & Spark +7 across the table',
        effects: {
          clout: 360,
          bond: { vale: 6, marlo: 6, dante: 5, zara: 4 },
          trust: { vale: 6, marlo: 6, dante: 6, zara: 5 },
          spark: { vale: 7, marlo: 7, dante: 6 },
          log: 'Crew Hangout (Velvet Deck): Deepened sparks & trust at the Velvet VIP table.',
        },
      },
    ],
  },
  grp_sandbar_flotilla: {
    id: 'grp_sandbar_flotilla',
    title: 'Haulover Yacht Flotilla',
    eyebrow: 'LIVE 3D CREW HANGOUT · HAULOVER SANDBAR',
    placeLabel: 'Haulover Sandbar · Gold Coast 115',
    panels: [
      {
        speaker: 'quinn',
        speakerName: 'Quinn Mercer',
        role: 'Tour Docuseries Director',
        caption: 'Bass thumps off turquoise shallows while Vale, Quinn, Camille, and Kendra lounge along the sunpad tossing cold limes across the rail.',
        line: '"Four of the sharpest women on Biscayne on one yacht stern — and somehow #40 is holding center court."',
      },
      {
        speaker: 'camille',
        speakerName: 'Camille Laurent',
        role: 'Works Contender',
        caption: 'Camille laughs, squinting against the Atlantic glare while Kendra grins beside her.',
        line: '"Enjoy the music now — tomorrow morning I still take the inside buoy."',
      },
    ],
    choices: [
      {
        label: 'Lead a cannonball & wake-splash challenge off the stern!',
        tone: 'wild',
        sub: '+580 Clout · +Spark +7 & Bond +6 with Vale, Quinn, Camille & Kendra',
        effects: {
          clout: 580,
          energy: 10,
          bond: { vale: 6, quinn: 6, camille: 6, kendra: 6 },
          spark: { vale: 7, quinn: 7, camille: 7, kendra: 7 },
          rumor: 'HAULOVER FLOTILLA: #40 turned Gold Coast 115 into a private party with Vale, Quinn, Camille & Kendra!',
          log: 'Crew Hangout (Haulover): Hosted the Gold Coast 115 yacht flotilla.',
        },
      },
      {
        label: 'Swap championship stories under the cabana shade',
        tone: 'cool',
        sub: '+440 Clout · +Trust +7 & Bond +6 across crew · Energy +20%',
        effects: {
          clout: 440,
          energy: 20,
          bond: { vale: 6, quinn: 6, camille: 6, kendra: 6 },
          trust: { vale: 6, quinn: 7, camille: 7, kendra: 6 },
          spark: { vale: 5, quinn: 5, camille: 5, kendra: 5 },
          log: 'Crew Hangout (Haulover): Built respect and sparks on the Gold Coast deck.',
        },
      },
    ],
  },
  grp_stiltsville_felt: {
    id: 'grp_stiltsville_felt',
    title: 'Stiltsville Late-Night Felt',
    eyebrow: 'LIVE 3D CREW HANGOUT · STILTSVILLE',
    placeLabel: 'Stiltsville · Boyd’s Offshore Porch',
    panels: [
      {
        speaker: 'boyd',
        speakerName: 'Boyd Mercer',
        role: 'Stiltsville Broker',
        caption: 'Lantern light ripples across salt-worn cards as Boyd deals smoothly to Dante, Kendra, and a stony-eyed Nico across the green baize.',
        line: '"No cameras out past the shoals. Put your nerve on the felt and let’s see who owns the bay after midnight."',
      },
      {
        speaker: 'kendra',
        speakerName: 'Kendra "Viper" Cruz',
        role: 'Midnight Outlaw Racer',
        caption: 'Kendra slides two chips forward with a wicked sideways glance at Nico.',
        line: '"Careful, Nico — #40 doesn’t blink on the water or at the table."',
      },
    ],
    choices: [
      {
        label: 'Push all-in on a cold bluff straight into Nico’s stare',
        tone: 'wild',
        sub: '+$380 Side Pot · +520 Clout · +Boyd, Dante & Kendra Bond +6 · Nico Grudge +4',
        effects: {
          cash: 380,
          clout: 520,
          bond: { boyd: 6, dante: 6, kendra: 6 },
          trust: { boyd: 7, dante: 5 },
          spark: { kendra: 6, dante: 5 },
          grudge: { nico: 4 },
          rumor: 'STILTSVILLE FELT: #40 bluffed Nico off a late-night pot right under Boyd’s yellow porch lamps!',
          log: 'Crew Hangout (Stiltsville): Cleared the offshore card table (+$380, +520 Clout).',
        },
      },
      {
        label: 'Play disciplined & trade offshore harbor intel with Boyd',
        tone: 'cool',
        sub: '+$240 · Heat -1 · +Trust +8 with Boyd, Dante & Nico',
        effects: {
          cash: 240,
          clout: 340,
          heat: -1,
          bond: { boyd: 6, dante: 5, kendra: 5, nico: 4 },
          trust: { boyd: 8, dante: 6, nico: 5 },
          log: 'Crew Hangout (Stiltsville): Cooled Patrol Heat (-1) and earned offshore table respect.',
        },
      },
    ],
  },
};

export interface CastArcDef {
  id: string;
  title: string;
  castId: string;
  castName: string;
  perkId: string;
  perkLabel: string;
  stageBeats: readonly [string, string, string];
  stageLocations: readonly [WorldLocationId, WorldLocationId, WorldLocationId];
}

export const CAST_ARC_DEFS: readonly CastArcDef[] = [
  {
    id: 'vale_zara',
    title: 'Cover War',
    castId: 'vale',
    castName: 'Vale & Zara',
    perkId: 'perk_cover_star',
    perkLabel: '+25% Race & Stunt Clout',
    stageBeats: ['arc_vale_1', 'arc_vale_2', 'arc_vale_3'],
    stageLocations: ['sandbar', 'sandbar', 'basin'],
  },
  {
    id: 'rory_bay7',
    title: 'Bay 7 Blueprint',
    castId: 'rory',
    castName: 'Rory Callahan',
    perkId: 'perk_bay7_blueprint',
    perkLabel: '+3 Tune Boost & Fresh Hull',
    stageBeats: ['arc_rory_1', 'arc_rory_2', 'arc_rory_3'],
    stageLocations: ['basin', 'basin', 'basin'],
  },
  {
    id: 'marlo_lantern',
    title: 'Old Tide, New Wake',
    castId: 'marlo',
    castName: 'Marlo Vance',
    perkId: 'perk_lantern_pass',
    perkLabel: '$0 Lantern Dinner Dates',
    stageBeats: ['arc_marlo_1', 'arc_marlo_2', 'arc_marlo_3'],
    stageLocations: ['basin', 'sandbar', 'home'],
  },
  {
    id: 'boyd_ledger',
    title: 'Stiltsville Pressure',
    castId: 'boyd',
    castName: 'Boyd Mercer',
    perkId: 'perk_boyd_cover',
    perkLabel: '50% Lower Patrol Fee',
    stageBeats: ['arc_boyd_1', 'arc_boyd_2', 'arc_boyd_3'],
    stageLocations: ['stiltsville', 'stiltsville', 'stiltsville'],
  },
  {
    id: 'nico_rematch',
    title: 'Altamar R&D',
    castId: 'nico',
    castName: 'Nico Altamar',
    perkId: 'perk_giant_killer',
    perkLabel: 'Giant Killer Status + $1,800',
    stageBeats: ['arc_nico_1', 'arc_nico_2', 'arc_nico_3'],
    stageLocations: ['basin', 'basin', 'basin'],
  },
  {
    id: 'camille_apex',
    title: 'Late Apex Protocol',
    castId: 'camille',
    castName: 'Camille Laurent',
    perkId: 'perk_works_telemetry',
    perkLabel: '+$200 Podium Purse Bonus',
    stageBeats: ['arc_camille_1', 'arc_camille_2', 'arc_camille_3'],
    stageLocations: ['basin', 'sandbar', 'basin'],
  },
  {
    id: 'dante_velvet',
    title: 'Velvet Rope Syndicate',
    castId: 'dante',
    castName: 'Dante Reyes',
    perkId: 'perk_velvet_vip',
    perkLabel: '$0 Sandbar Rounds & +20% Poker',
    stageBeats: ['arc_dante_1', 'arc_dante_2', 'arc_dante_3'],
    stageLocations: ['basin', 'sandbar', 'stiltsville'],
  },
  {
    id: 'kendra_viper',
    title: 'Midnight Cut',
    castId: 'kendra',
    castName: 'Kendra "Viper" Cruz',
    perkId: 'perk_viper_launch',
    perkLabel: 'Viper Launch (+2 Tune Boost)',
    stageBeats: ['arc_kendra_1', 'arc_kendra_2', 'arc_kendra_3'],
    stageLocations: ['basin', 'stiltsville', 'basin'],
  },
  {
    id: 'yanet_ledger',
    title: 'Bay 7 Books',
    castId: 'yanet',
    castName: 'Yanet Morales',
    perkId: 'perk_family_ledger',
    perkLabel: '20% Off All Bay 7 Parts',
    stageBeats: ['arc_yanet_1', 'arc_yanet_2', 'arc_yanet_3'],
    stageLocations: ['basin', 'basin', 'home'],
  },
  {
    id: 'quinn_premiere',
    title: 'Biscayne Cut',
    castId: 'quinn',
    castName: 'Quinn Mercer',
    perkId: 'perk_docuseries_star',
    perkLabel: '+15% Clout Everywhere',
    stageBeats: ['arc_quinn_1', 'arc_quinn_2', 'arc_quinn_3'],
    stageLocations: ['basin', 'sandbar', 'basin'],
  },
];

export interface GroupHangoutDef {
  id: string;
  title: string;
  location: WorldLocationId;
  locLabel: string;
  castIds: readonly string[];
  castLabel: string;
  cost: number;
  vipFree?: boolean;
  beatId: string;
  bubbleLine: string;
  sub: string;
}

export const GROUP_HANGOUT_DEFS: readonly GroupHangoutDef[] = [
  {
    id: 'bay7_colada',
    title: 'Bay 7 Wrench & Colada',
    location: 'basin',
    locLabel: 'Basin · Bay 7',
    castIds: ['rory', 'yanet', 'marlo'],
    castLabel: 'Rory · Yanet · Marlo',
    cost: 0,
    beatId: 'grp_bay7_colada',
    bubbleLine: '"Fresh Cuban cafecito at Bay 7!"',
    sub: 'Free · Restores Hull 100% + Energy + Crew Trust',
  },
  {
    id: 'velvet_table',
    title: 'Velvet Deck VIP Table',
    location: 'basin',
    locLabel: 'Basin · Velvet',
    castIds: ['vale', 'marlo', 'dante', 'zara'],
    castLabel: 'Vale · Marlo · Dante · Zara',
    cost: 80,
    vipFree: true,
    beatId: 'grp_velvet_table',
    bubbleLine: '"Sparklers up for #40’s VIP booth!"',
    sub: '+480 Clout · +Spark & Bond across 4 crew',
  },
  {
    id: 'sandbar_flotilla',
    title: 'Haulover Yacht Flotilla',
    location: 'sandbar',
    locLabel: 'Haulover Sandbar',
    castIds: ['vale', 'quinn', 'camille', 'kendra'],
    castLabel: 'Vale · Quinn · Camille · Kendra',
    cost: 90,
    vipFree: true,
    beatId: 'grp_sandbar_flotilla',
    bubbleLine: '"Turn Gold Coast 115 up for #40!"',
    sub: '+580 Clout · +Spark across the stern deck',
  },
  {
    id: 'stiltsville_felt',
    title: 'Stiltsville Late-Night Felt',
    location: 'stiltsville',
    locLabel: 'Stiltsville Porch',
    castIds: ['boyd', 'dante', 'kendra', 'nico'],
    castLabel: 'Boyd · Dante · Kendra · Nico',
    cost: 100,
    beatId: 'grp_stiltsville_felt',
    bubbleLine: '"Cards on the baize — #40’s in!"',
    sub: 'High-stakes side pot OR cool Patrol Heat -1',
  },
];

export interface PhaseCCastMeta {
  agenda: string;
  gate: {
    stat: 'clout' | 'wins' | 'bond' | 'cash';
    min: number;
    label: string;
    refusal: string;
  };
  morning?: {
    caption: string;
    line: string;
    choices: Array<{ t: string; r: string; spark?: number; bond?: number; clout?: number; energy?: number }>;
  };
}

export const PHASE_C_CAST: Record<string, PhaseCCastMeta> = {
  vale: {
    agenda: 'Launch own Brickell swim-line after Havasu & break free of brand handlers.',
    gate: { stat: 'clout', min: 5000, label: '5,000 Clout (or VOS Lane)', refusal: '"Cute ski, rookie. Get five thousand eyes on your number — or VOS chrome — then find me."' },
    morning: {
      caption: 'Ten a.m., Brickell high floor. Vale in your #40 team tee, sunglasses on indoors, phone face-down.',
      line: '"My manager called nine times. Tell me what beats breakfast right now."',
      choices: [
        { t: 'Dare Vale to wear your #40 tee through the lobby', r: 'By noon three Miami gossip feeds post the elevator shot (+600 Clout, +7 Spark).', spark: 7, clout: 600 },
        { t: 'Keep both phones off & order espresso on the terrace', r: 'Zero cameras, salt wind off the bay (+6 Bond, +15% Energy).', bond: 6, energy: 15 },
      ],
    },
  },
  camille: {
    agenda: 'Take Plate One back to Europe without losing her nerve to Northwake politics.',
    gate: { stat: 'wins', min: 1, label: '1 Race Win', refusal: '"Beat me through buoy four first, American. Save the charm for winners."' },
    morning: {
      caption: 'Early sun through hotel blinds. Camille is already dressed, two dark coffees poured.',
      line: '"Six thirty. You sleep like someone who thinks they own buoy four."',
      choices: [
        { t: 'Tell Camille you race faster on zero sleep', r: 'Camille sets down her cup, eyes gleaming. "Prove it at noon." (+8 Spark, +400 Clout)', spark: 8, clout: 400 },
        { t: 'Dissect buoy-four lines over the second cup', r: 'Ten quiet minutes of razor-sharp honesty before the paddock wakes (+6 Bond, +12% Energy).', bond: 6, energy: 12 },
      ],
    },
  },
  nico: {
    agenda: 'Crush the tour under Altamar crimson & bury anyone riding out of Bay 7.',
    gate: { stat: 'wins', min: 1, label: '1 Race Win', refusal: '"Do not walk up to my table smelling like third place. Win a heat first."' },
    morning: {
      caption: 'Bright sun on hotel sheets. Nico ties trainers fast, glancing at the clock.',
      line: '"Altamar briefing in twenty. Do not make me explain why I am late."',
      choices: [
        { t: 'Walk into the hotel lobby together & let the paddock stare', r: 'Two rival riders exiting one elevator freezes the whole room (+750 Clout, +7 Spark).', spark: 7, clout: 750 },
        { t: 'Pull Nico back & make Altamar wait ten minutes', r: 'Nico drops the laces with a crooked grin (+8 Spark, +4 Bond).', spark: 8, bond: 4 },
      ],
    },
  },
  marlo: {
    agenda: "Earn captain's stripes on the Lantern & never bet on a losing rider again.",
    gate: { stat: 'wins', min: 1, label: '1 Race Win', refusal: '"Win a round first. I already watched you chase wake for two years."' },
    morning: {
      caption: 'First light in the loft. Marlo, already in crisp yacht whites, laces a deck shoe slowly.',
      line: '"Watch starts at seven. Tell me to leave before I miss the launch."',
      choices: [
        { t: 'Catch Marlo by the collar — five more minutes', r: 'Marlo tosses the watch onto the bunk with a soft laugh (+7 Spark, +5 Bond).', spark: 7, bond: 5 },
        { t: 'Read the Biscayne tide chart together over hot mugs', r: 'Old rhythm, steady quiet (+6 Bond, +15% Energy).', bond: 6, energy: 15 },
      ],
    },
  },
  lux: {
    agenda: 'Rule the tour midnight after-parties & take Miami bass global.',
    gate: { stat: 'clout', min: 4500, label: '4,500 Clout', refusal: '"My booth opens for headliners, baby, not opening acts. Make noise on the water first."' },
    morning: {
      caption: 'Noon. Two cold espressos. Lux in your #40 hoodie, watching promoter phones buzz on the counter.',
      line: '"Three velvet-rope requests before breakfast. Tell me we lock the deadbolt."',
      choices: [
        { t: 'Flip the deadbolt & shut out Brickell till sunset', r: 'Lux drops her phone under a pillow with a slow grin (+8 Spark, +5 Bond).', spark: 8, bond: 5 },
        { t: 'Confirm the VIP terrace set & put #40 on the poster', r: 'Your number headlines tonight’s flyer (+700 Clout, +5 Spark).', spark: 5, clout: 700 },
      ],
    },
  },
  jali: {
    agenda: 'Cut an independent Miami record & play it off a roof nobody can shut down.',
    gate: { stat: 'bond', min: 16, label: '16+ Bond (or Indie Lane)', refusal: '"Don’t ask for my booth while you’re still chasing Brickell’s permission."' },
  },
  sienna: {
    agenda: 'Film the wildest big-air edit on the tour & never play safe on camera.',
    gate: { stat: 'clout', min: 3000, label: '3,000 Clout', refusal: '"You ride too polite for my lens. Hit a big-air ramp or win chop first."' },
  },
  dalia: {
    agenda: 'Run tour medical with authority to pull injured riders — zero sponsor veto.',
    gate: { stat: 'bond', min: 16, label: '16+ Bond', refusal: '"You won’t even ice a shoulder properly. Earn my clinic trust first."' },
  },
  vos: {
    agenda: 'Turn a Miami hull into a viral chrome billboard while keeping the task force blind.',
    gate: { stat: 'clout', min: 4000, label: '4,000 Clout (or VOS Lane)', refusal: '"Come back when the Feed cares who you are. My terrace isn’t charity."' },
  },
  boyd: {
    agenda: 'Own the fastest privateer on the bay & keep the Miami River quiet.',
    gate: { stat: 'cash', min: 2000, label: '$2,000 Bankroll (or Boyd Lane)', refusal: '"Don’t climb my porch with empty pockets and loud speeches. Come ready."' },
  },
  paloma: {
    agenda: 'Headline Swim Week on the Gold Coast 115 stern deck.',
    gate: { stat: 'clout', min: 3200, label: '3,200 Clout', refusal: '"VIP stern deck is for names lighting up the Miami Feed. Make some noise first."' },
  },
  chloe: {
    agenda: 'Book the Brickell luxury resort campaign & own Haulover sunset.',
    gate: { stat: 'clout', min: 2800, label: '2,800 Clout', refusal: '"Win a sprint or pop a Sandbar round first — everybody talks big on the dock."' },
  },
  amara: {
    agenda: 'Curate the sharpest midnight table between Velvet Deck and Haulover.',
    gate: { stat: 'clout', min: 3500, label: '3,500 Clout', refusal: '"My table watches winners, not warm-up laps. Show me 3,500 clout first."' },
  },
  kendra: {
    agenda: 'Beat Altamar crimson on open water & own the midnight Port channel runs.',
    gate: { stat: 'wins', min: 1, label: '1 Race Win', refusal: '"Don’t talk channel lines with me till you’ve hung a real checkered flag on your bow."' },
  },
  dante: {
    agenda: 'Broker South Beach high-roller tables & Boyd’s book without federal heat.',
    gate: { stat: 'clout', min: 2500, label: '2,500 Clout', refusal: '"Half of Miami wants a booth, cariño. Put 2,500 eyes on #40, then walk up."' },
  },
  zara: {
    agenda: 'Dethrone Vale as Miami’s top water-sport cover star with her Key Biscayne drop.',
    gate: { stat: 'clout', min: 2800, label: '2,800 Clout', refusal: '"My lens doesn’t waste battery on extras, babe. Make noise on the bay first."' },
  },
  hector: {
    agenda: 'Build the fastest privateer supercharger on Biscayne to bury Altamar Racing.',
    gate: { stat: 'bond', min: 14, label: '14+ Bond', refusal: '"You smell like fresh gelcoat, kid. Burn some fuel and talk real wrenching first."' },
  },
};

const WORLD_SAVE_KEY = 'holeshot.next.world1';

function defaultState(): StoryState {
  const rels: Record<string, RelState> = {};
  for (const c of CAST_ROSTER) {
    rels[c.id] = {
      bond: c.id === 'rory' ? 28 : c.id === 'yoyi' ? 25 : c.id === 'marlo' ? 18 : 8,
      trust: c.id === 'rory' ? 30 : c.id === 'hap' ? 20 : 10,
      spark: c.id === 'marlo' ? 22 : c.id === 'vale' ? 12 : 4,
      grudge: c.id === 'nico' ? 18 : 0,
      met: ['nico', 'rory', 'hap', 'marlo', 'yoyi', 'marisa'].includes(c.id),
    };
  }
  return {
    day: 1,
    slot: 'm',
    cash: 6000,
    energy: 100,
    clout: 1800,
    heatBars: 0,
    sponsor: null,
    heroOutfit: 'hero-casual',
    openingStep: 0,
    flags: {},
    rels,
    rumors: ['Miami Feed: Bay 7 rolls #40 onto the apron — Nico Altamar waiting at the south launch pier.'],
    lockouts: {},
    pushes: {},
    gates: {},
    log: ['Day 1 · Dawn at the Basin. Nico Altamar is waiting down at the south launch pier.'],
    racesWon: 0,
    racesRun: 0,
    homeTier: 1,
    homeGuestId: null,
    scheduledHomeGuestId: null,
    homeMementos: [],
    trophies: [],
    lastRacePlace: null,
    lastRaceSite: null,
    winStreak: 0,
    lossStreak: 0,
    hullCondition: 100,
    pendingPostRaceWorldEvent: null,
    pendingAutoHomeUpgrade: null,
    parts: new Array(PARTS.length).fill(0),
    tune: [0, 0, 0],
    tuneBoostRaces: 0,
    ultimatums: [],
    arcs: {},
    feedReactions: {},
    inbox: [
      {
        id: 'init_rory_d1',
        fromId: 'rory',
        fromName: 'Rory',
        text: 'Dawn glass on Biscayne. Nico Altamar is already running his mouth on the Basin Pier — line up #40 and shut him up.',
        day: 1,
        slot: 'm',
        read: false,
        beatId: 'open_dawn',
        tone: 'hype',
        replies: [
          {
            id: 'rory_d1_bay7',
            label: 'Meet me at Bay 7',
            tone: 'bold',
            replyLine: 'Walk down to #40 slip — I’m coming to the Basin Pier now.',
            followUp: 'Bay 7 hoist is humming. Walk right over when you hit the dock.',
            effects: { trust: { rory: 3 }, clout: 40 },
            action: { type: 'walk_to_sender', npcId: 'rory', locationId: 'basin' },
          },
          {
            id: 'rory_d1_callout',
            label: 'Tell Nico I’m taking #1',
            tone: 'spicy',
            replyLine: 'Tell Altamar to frame that #1 cowl — today it’s mine.',
            followUp: 'Haha! Just saw him scowl across the pier. Opening scene is live!',
            effects: { clout: 75, grudge: { nico: 2 } },
            action: { type: 'open_beat', beatId: 'open_dawn' },
          },
          {
            id: 'rory_d1_warm',
            label: 'Thanks Chief — prepping first',
            tone: 'cool',
            replyLine: 'Copy Chief. Checking my wetsuit and fuel mix first.',
            followUp: 'Smart. Ping me or tap Bay 7 anytime you want tuning.',
            effects: { bond: { rory: 3 } },
          },
        ],
      },
    ],
  };
}

export interface ExternalTourSeam {
  present?: () => string[];
  advanceSlot?: () => void;
}

export interface CityApiState {
  town: string;
  at: string;
  day: number;
  slot: SlotId;
  cash: number;
  energy: number;
  open: boolean;
  over: boolean;
}

export interface CityApi {
  ready(): boolean;
  state(): CityApiState | null;
  present(at?: string): string[];
  person(k: string): { id: string; name: string; mood: string; at: string; met: boolean } | null;
  places(): Array<{ id: string; name: string }>;
  talkMenu(k: string): Array<{ i: number; label: string; disabled: boolean }>;
  chatsFor(k: string): Array<{ id: string; ask: string }>;
  placeActs(at?: string): Array<{ i: number; label: string; sub: string; ok: boolean; hot: number; id: string | null }>;
  doAct(i: number, at?: string): boolean;
  talkTo(k: string): boolean;
  playBeat(id: string): boolean;
  go(x: string): boolean;
  scene(): { title: string; more: boolean; choices: Array<{ i: number; label: string; disabled: boolean }> } | null;
  next(): boolean;
  hasNext(): boolean;
  pickChoice(i: number): boolean;
  onSceneClosed(fn: (state: CityApiState | null) => void): () => void;
  onChange(fn: (state: CityApiState | null) => void): () => void;
  headless(on?: boolean): boolean;
  isHeadless(): boolean;
  // Phase A Story Rehaul v2 forward-compatible hooks (docs/tour/STORY_REHAUL_V2.md)
  worldState?: () => {
    faction?: string | null;
    heatBars?: number;
    wantedDesc?: string;
    activeGate?: string;
    lockedDistricts?: string[];
  } | null;
  rumors?: (limit?: number) => Array<{ id: string; text?: string; tag?: string; who?: string }>;
  ultimatums?: () => Array<{ id: string; who: string; label: string; dueDay: number; dueSlot: SlotId; stakes?: string }>;
  lockouts?: () => Record<string, { untilDay: number; reason?: string; banned?: boolean }>;
  districts?: () => Array<{ id: string; name: string; locked?: boolean; lockReason?: string; heatRisk?: number; present?: string[] }>;
}

export interface LiveTalkReply {
  ok: boolean;
  say: string;
  bond?: number;
  trust?: number;
  spark?: number;
  grudge?: number;
  mood?: string;
  action?: string;
  stake?: number;
  actionTitle?: string;
  demand?: string;
  walkedOut?: boolean;
  offline?: boolean;
}

declare global {
  interface Window {
    TOUR_BRIDGE?: ExternalTourSeam;
    CITY?: { api?: CityApi };
  }
}

const TOUR_PACK_IDS = new Set(['nico', 'camille', 'rory', 'sienna', 'quinn', 'mateo', 'nour', 'lux', 'marisa', 'teo']);

export class StoryBridge {
  public state: StoryState;
  private listeners = new Set<() => void>();
  private sceneCloseListeners = new Set<(beatId: string) => void>();
  private inboxListeners = new Set<(msg: InboxMessage) => void>();
  private cityUnsubChange: (() => void) | null = null;
  private cityUnsubClose: (() => void) | null = null;
  private talkHistory = new Map<string, Array<{ r: 'me' | 'npc'; t: string }>>();

  constructor() {
    this.state = this.load();
    this.attachCityApi();
  }

  public onInboxMessage(fn: (msg: InboxMessage) => void): () => void {
    this.inboxListeners.add(fn);
    return () => this.inboxListeners.delete(fn);
  }

  public pushInbox(
    fromId: string,
    text: string,
    opts?: {
      id?: string;
      beatId?: string;
      arcId?: string;
      tone?: 'warm' | 'cold' | 'hype';
      silent?: boolean;
      replies?: InboxReplyOption[];
    }
  ): InboxMessage | null {
    const clean = text.trim();
    if (!clean) return null;
    if (!this.state.inbox) this.state.inbox = [];
    if (opts?.id && this.state.inbox.some(m => m.id === opts.id)) return null;
    if (this.state.inbox.some(m => m.fromId === fromId && m.text === clean)) return null;
    const c = this.getCast(fromId);
    const msg: InboxMessage = {
      id: opts?.id || `sms_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      fromId,
      fromName: c?.name || fromId.toUpperCase(),
      text: clean,
      day: this.state.day,
      slot: this.state.slot,
      read: false,
      beatId: opts?.beatId,
      arcId: opts?.arcId,
      tone: opts?.tone,
      replies: opts?.replies,
    };
    this.state.inbox.unshift(msg);
    if (this.state.inbox.length > 18) this.state.inbox.length = 18;
    this.save();
    if (!opts?.silent) {
      for (const fn of this.inboxListeners) fn(msg);
    }
    return msg;
  }

  public pendingReplyInboxCount(): number {
    return (this.state.inbox || []).filter(m => !m.read || Boolean(m.replies?.length && !m.repliedId)).length;
  }

  public unreadInboxCount(): number {
    return (this.state.inbox || []).filter(m => !m.read).length;
  }

  public markInboxRead(id?: string): void {
    if (!this.state.inbox?.length) return;
    let changed = false;
    for (const m of this.state.inbox) {
      if ((!id || m.id === id) && !m.read) {
        m.read = true;
        changed = true;
      }
    }
    if (changed) this.save();
  }

  public getCityApi(): CityApi | null {
    const api = window.CITY?.api;
    return api && typeof api.present === 'function' ? api : null;
  }

  public isCityApiLive(): boolean {
    const api = this.getCityApi();
    return Boolean(api && api.ready());
  }

  /** Attaches headless mode + live state listeners to Claude's window.CITY.api seam when present. */
  public attachCityApi(): boolean {
    const api = this.getCityApi();
    if (!api) return false;
    if (!this.cityUnsubChange) {
      this.cityUnsubChange = api.onChange(st => {
        if (st) this.syncFromCityState(st);
      });
    }
    if (!this.cityUnsubClose) {
      this.cityUnsubClose = api.onSceneClosed(st => {
        if (st) this.syncFromCityState(st);
        this.notifySceneClosed('city_api_scene');
      });
    }
    if (api.ready()) {
      try {
        api.headless(true);
      } catch {}
      const st = api.state();
      if (st) this.syncFromCityState(st);
    }
    return true;
  }

  private syncFromCityState(st: CityApiState): void {
    let changed = false;
    if (typeof st.day === 'number' && st.day + 1 !== this.state.day) {
      this.state.day = Math.max(1, st.day + 1);
      changed = true;
    }
    if (st.slot && st.slot !== this.state.slot) {
      this.state.slot = st.slot;
      changed = true;
    }
    if (typeof st.cash === 'number' && st.cash !== this.state.cash) {
      this.state.cash = Math.max(0, Math.round(st.cash));
      changed = true;
    }
    if (typeof st.energy === 'number' && st.energy !== this.state.energy) {
      this.state.energy = Math.max(0, Math.min(100, Math.round(st.energy)));
      changed = true;
    }
    if (changed) this.save();
  }

  public isLockedOut(npcId: string): { locked: boolean; reason?: string; untilDay?: number } {
    const api = this.getCityApi();
    const lockMap = api?.ready() && api.lockouts ? api.lockouts() : null;
    const entry = lockMap?.[npcId];
    if (entry && (entry.banned || entry.untilDay >= this.state.day)) {
      return { locked: true, reason: entry.reason || 'Cold shoulder — give them space.', untilDay: entry.untilDay };
    }
    const localLock = this.state.lockouts?.[npcId];
    if (localLock && localLock.untilDay >= this.state.day) {
      return { locked: true, reason: localLock.reason, untilDay: localLock.untilDay };
    }
    if (this.state.flags[`lockout_${npcId}_d${this.state.day}`]) {
      return { locked: true, reason: 'Walked out on you today.', untilDay: this.state.day };
    }
    return { locked: false };
  }

  public pushRumor(text: string): void {
    if (!this.state.rumors) this.state.rumors = [];
    if (this.state.rumors[0] !== text) {
      this.state.rumors.unshift(text);
      if (this.state.rumors.length > 14) this.state.rumors.length = 14;
    }
  }

  public factionLabel(): { code: 'vos' | 'boyd' | 'indie' | 'none'; badge: string; name: string } {
    if (this.state.sponsor === 'vos') return { code: 'vos', badge: 'VOS CHROME', name: 'VOS Capital (Clause 14)' };
    if (this.state.sponsor === 'boyd') return { code: 'boyd', badge: 'BOYD RIVER', name: 'River Syndicate (Boyd)' };
    if (this.state.sponsor === 'halyard') return { code: 'indie', badge: 'BAY 7 INDIE', name: 'Street Royalty (Bay 7)' };
    return { code: 'none', badge: 'UNSIGNED', name: 'Unsigned · Bay 7 Privateer' };
  }

  public checkGate(npcId: string): { open: boolean; agenda?: string; label?: string; refusal?: string } {
    const meta = PHASE_C_CAST[npcId];
    if (!meta) return { open: true };
    const g = meta.gate;
    const rel = this.getRel(npcId);
    if ((npcId === 'vale' || npcId === 'vos') && this.state.sponsor === 'vos') {
      return { open: true, agenda: meta.agenda, label: g.label };
    }
    if (npcId === 'boyd' && this.state.sponsor === 'boyd') {
      return { open: true, agenda: meta.agenda, label: g.label };
    }
    if (npcId === 'jali' && this.state.sponsor === 'halyard') {
      return { open: true, agenda: meta.agenda, label: g.label };
    }
    let val = 0;
    if (g.stat === 'clout') val = this.state.clout;
    else if (g.stat === 'wins') val = this.state.racesWon;
    else if (g.stat === 'bond') val = rel.bond;
    else if (g.stat === 'cash') val = this.state.cash;
    return {
      open: val >= g.min,
      agenda: meta.agenda,
      label: g.label,
      refusal: g.refusal,
    };
  }

  public checkDistrictDoor(destId: string): { open: boolean; badge?: string; reason?: string } {
    const st = this.state;
    if (destId === 'tower') {
      const ok = st.sponsor === 'vos' || st.clout >= 5000 || Boolean(st.flags['mia_nico_dawn_won']);
      return ok
        ? { open: true, badge: 'VIP OPEN' }
        : {
            open: false,
            badge: 'LOCKED · 5K',
            reason: 'The Thirty-Ninth security checks the list: need VOS Chrome lane, 5,000+ Clout, or a win over Nico.',
          };
    }
    if (destId === 'river') {
      if (st.gates?.g4 === 'cross') {
        return {
          open: false,
          badge: 'SHUT · BOYD',
          reason: 'Chain across the slip: Boyd shut the Miami River yard after you double-crossed his $40,000 book.',
        };
      }
      if (st.sponsor === 'vos' && st.slot === 'n') {
        return {
          open: false,
          badge: 'NIGHT LOCK',
          reason: 'River watch turns VOS chrome hulls away after dark. Come in daylight or run Boyd’s lane.',
        };
      }
      return { open: true, badge: st.heatBars > 0 ? `HEAT ${st.heatBars}/5` : 'OPEN' };
    }
    if (destId === 'strip') {
      if (st.gates?.g2 === 'expose' && st.sponsor === 'vos') {
        return {
          open: false,
          badge: 'SHUT · FEUD',
          reason: 'Altamar security barred VOS riders from the Strip after you aired the pit sabotage clip live.',
        };
      }
      return { open: true, badge: 'VELVET OPEN' };
    }
    return { open: true };
  }

  public getDynamicGreeting(npcId: string): string {
    const cast = this.getCast(npcId);
    if (!cast) return '';
    const st = this.state;
    const wonNico = Boolean(st.flags['mia_nico_dawn_won']) || st.racesWon > 0;
    const rel = this.getRel(npcId);
    const activeUlt = (st.ultimatums || []).find(u => u.who === npcId);
    if (activeUlt) {
      return `"Don't act like we don't have unfinished business, #40. ${activeUlt.label}."`;
    }
    if (rel.grudge >= 55) {
      return `"Say whatever you walked over here to say and keep it short, #40."`;
    }
    if (npcId === 'vale') {
      if (st.sponsor === 'vos') return '"Chrome looks sharp on #40. Just never let Vos hold your keys."';
      if (st.sponsor === 'boyd') return '"Boyd on your ledger? Careful who shoots us in the same frame."';
      if (wonNico) return '"Whole bay watched you drop Nico. Drinks are on Brickell tonight."';
    }
    if (npcId === 'camille') {
      if (st.gates?.g4 === 'clean') return '"Word reached Europe you turned down forty grand to race straight. Respect."';
      if (st.gates?.g4 === 'cross') return '"You crossed the book and kept your foot down. Reckless. Good."';
      if (st.racesWon > 0) return '"You took a checkered flag. Good — now buoy four gets interesting."';
    }
    if (npcId === 'nico') {
      if (st.gates?.g2 === 'expose') return '"Running to the Feed over pit work? Enjoy the target on your hull."';
      if (st.flags['mia_nico_dawn_won']) return '"One lucky dawn sprint doesn’t make you king of the Basin, privateer."';
    }
    if (npcId === 'rory') {
      if ((st.hullCondition ?? 100) < 92) return `"#40's intake took a beating — only running ${st.hullCondition}%. Let's wrench it back to 100 before you line up."`;
      if (st.gates?.g4 === 'fix') return '"You took Boyd’s forty grand to lift. Stay out of my bay until you remember how to race."';
      if (st.sponsor === 'boyd') return '"Dirty freight cash floats the transom, boss. Just keep patrol boats off our slip."';
      if (st.winStreak >= 2) return `"${st.winStreak} straight flags, boss! Bay 7 is buzzing — check the trophy shelf."`;
    }
    if (npcId === 'yanet') {
      if (st.heatBars >= 3) return `"Patrol's flagging our hull number (${st.heatBars}/5 Heat). Sleep low or hit Miami River for a respray."`;
      if (st.gates?.g5 === 'fall') return `"Northwake wire cleared. Chela’s roof is finally dry for good, hermanito."`;
      if (st.gates?.g5 === 'crown') return `"Champions' names in ink, receipts stacked in Chrome — guess we actually made it."`;
    }
    if (npcId === 'marlo') {
      if (st.flags['mia_marlo_sunday']) return '"Still saving Sunday at Chela’s for 7 o’clock — and yes, I’m baking that flan myself."';
      if (st.flags['mia_marlo_buzzed']) return '"Left me buzzing at Abuela’s table, huh? Bold strategy, Captain."';
      if (st.winStreak >= 2) return `"${st.winStreak} wins deep and suddenly you look serious out there. Try not to let it go to your head."`;
      if (rel.spark >= 30) return '"Everyone on Velvet Deck knows how I look at you, Captain. Keep earning it."';
    }
    if (npcId === 'boyd') {
      if (st.gates?.g4 === 'cross') return '"You burned my ticket on live water. Keep your eyes on the canal."';
      if (st.sponsor === 'boyd') return '"My river money floats #40 now, Captain. Mind the tide."';
      if (st.sponsor === 'vos') return '"Vos dressed you in chrome and sent you south? Cute."';
    }
    if (npcId === 'vos') {
      if (st.gates?.g5 === 'crown') return '"Crown champion under Brickell glass. Nobody owns Biscayne louder than us."';
      if (st.sponsor === 'vos') return '"Our chrome hull owns the cameras this week. Just remember who holds Clause 14."';
      if (st.heatBars >= 3) return '"Sloppy heat draws federal eyes, darlin’. Clean up your hull before stepping into The Thirty-Ninth."';
    }
    if (npcId === 'lux') {
      if (st.gates?.g5 === 'phantom') return '"Ten wins and zero cameras — Brickell loves a ghost story more than a billboard."';
      if (st.clout >= 4500) return '"Your number is lighting up Brickell Tonight — skip the velvet rope, booth’s yours."';
    }
    if (npcId === 'kendra') {
      if (st.gates?.g5 === 'burn') return '"You torched Altamar’s whole rulebook on live feed — now THAT’S my kind of outlaw."';
      if (wonNico) return '"Saw you put Nico in your wash. Careful — he cries to his showroom lawyers next."';
    }
    if (npcId === 'amara' && st.winStreak >= 2) {
      return '"Whole Haulover stern saw that streak! Ready to throw #40 off a yacht wake?"';
    }
    if (npcId === 'chloe' && st.clout >= 3200) {
      return '"Okay hotshot, whole sandbar’s talking about #40 today! Take me out on the bay!"';
    }
    if (npcId === 'hector' && (st.parts || []).some(l => l > 0)) {
      return '"Hear that impeller spin? Bay 7 hardware is actually waking up now."';
    }
    if (npcId === 'paloma' && st.gates?.g4 === 'cross') {
      return '"You clipped Boyd’s book in front of everybody, mi amor. Respect on Calle Ocho just doubled."';
    }
    if (npcId === 'marisa' && st.racesWon >= 2) {
      return '"Two checkered flags already? Works scouts are sharpening their pens, #40."';
    }
    if (npcId === 'sienna' && st.winStreak >= 2) {
      return '"Back-to-back flags? Next time celebrate with a full barrel roll off my wake!"';
    }
    if (npcId === 'dalia' && (st.hullCondition ?? 100) < 88) {
      return '"I hear your hull shuddering from the pier — take care of your shoulders AND #40 before lining up."';
    }
    if (npcId === 'jali' && st.sponsor === 'halyard') {
      return '"Street Indie stays pure. Drop by the East Booth — I clipped a fresh track for Bay 7."';
    }
    if (npcId === 'nour' && st.racesWon >= 3) {
      return '"Three wins on the ledger — Doha’s charter plane already has Bay 7 stenciled on a crate."';
    }
    if (npcId === 'quinn' && st.gates?.g2 === 'expose') {
      return '"That pit sabotage tape broke forty thousand views before lunch. Best season opener I’ve cut."';
    }
    if (npcId === 'hap' && st.gates?.g4 === 'fix') {
      return '"Boyd’s cash burns hot, kid. Stay out of the deep pockets next heat."';
    }
    if (npcId === 'yoyi' && st.racesWon > 0) {
      return '"Hialeah group chat’s blowing up! Whole block’s rocking #40 stickers now, bro!"';
    }
    if (npcId === 'mateo' && (st.parts || []).some(l => l >= 2)) {
      return '"Stage 2 hardware humming on #40! Feels like she’s finally cutting water like carbon."';
    }
    if (npcId === 'ari' && st.heatBars >= 3) {
      return '"Patrol boats have been sweeping the seagrass channel — keep your wake calm near the markers."';
    }
    if (npcId === 'teo' && st.racesWon >= 2) {
      return '"Container space’s ready whenever Bay 7 punches the Europe manifest."';
    }
    if (npcId === 'soraya' && st.clout >= 3600) {
      return '"Haulover charters keep dropping your name on the bow — get out on the water!"';
    }
    if (npcId === 'dante' && st.cash >= 10000) {
      return '"Five figures sitting in your pocket — Lowlight bottle service just got way more interesting, cariño."';
    }
    if (npcId === 'zara' && st.racesWon > 0) {
      return '"Winning looks way hotter on you than garage grease, #40. Don’t make Vale hog the front row."';
    }
    return cast.greetings[st.slot] || cast.greetings.a;
  }

  public getMorningBeat(npcId: string): StoryBeat | null {
    const cast = this.getCast(npcId);
    if (!cast || !cast.romance) return null;
    const homeMeta = this.homeTierMeta();
    const m = PHASE_C_CAST[npcId]?.morning || {
      caption: `Pink Biscayne dawn pours across your ${homeMeta.name} glass wall while espresso cools on the table and ${cast.name} leans into the morning breeze.`,
      line: `"Best sunrise in Miami, #40. Last night was trouble — ready to make today worse?"`,
      choices: [
        { t: `Pull ${cast.name} close by the terrace`, spark: 7, bond: 5, energy: 10, r: `Shared a quiet sunrise on the balcony with ${cast.name}.` },
        { t: `Double-shot cafecito & hit the water (+Energy · +Clout)`, spark: 4, bond: 4, clout: 220, energy: 25, r: `Started dawn refreshed alongside ${cast.name}.` },
      ],
    };
    return {
      id: `morning_${npcId}`,
      title: `Morning After · ${cast.name}`,
      eyebrow: `DAY ${this.state.day} · SUNRISE AFTER-HOURS`,
      placeLabel: `${homeMeta.name} · Biscayne Dawn`,
      panels: [
        {
          speaker: npcId,
          speakerName: cast.fullName,
          role: cast.role,
          caption: m.caption,
          line: m.line,
        },
      ],
      choices: m.choices.map(c => ({
        label: c.t,
        tone: 'bold' as const,
        effects: {
          spark: c.spark ? { [npcId]: c.spark } : undefined,
          bond: c.bond ? { [npcId]: c.bond } : undefined,
          clout: c.clout,
          energy: c.energy,
          rumor: c.clout ? `Miami Blind Item: #40 and ${cast.name} spotted on the Bay 7 terrace at sunrise.` : undefined,
          log: c.r,
        },
      })),
    };
  }

  /** Sends a player-typed line to /api/tour-talk (live Gemini character dialogue + Phase A consequence actions). */
  public async sendLiveTalk(npcId: string, playerLine: string, placeLabel = 'The Basin'): Promise<LiveTalkReply> {
    const text = playerLine.trim().slice(0, 240);
    if (!text) return { ok: false, say: '' };
    const cast = this.getCast(npcId);
    if (!cast) return { ok: false, say: '' };

    const rel = this.getRel(npcId);
    const hist = this.talkHistory.get(npcId) || [];
    const pack = TOUR_PACK_IDS.has(npcId) ? 'tr' : 'mia';
    const stage = rel.grudge >= 55 ? -1 : rel.bond >= 65 ? 3 : rel.bond >= 38 ? 2 : rel.bond >= 16 ? 1 : 0;
    const sm = this.slotMeta();
    const hourMap: Record<SlotId, number> = { m: 7, a: 13, e: 18, n: 23 };
    const fac = this.factionLabel();
    const gateInfo = this.checkGate(npcId);
    const obj = this.getObjective();

    let facOwn = 0;
    if (fac.code === 'vos') {
      facOwn = npcId === 'vos' || npcId === 'vale' ? 1 : npcId === 'boyd' || npcId === 'dante' || npcId === 'rory' ? -1 : 0;
    } else if (fac.code === 'boyd') {
      facOwn = npcId === 'boyd' || npcId === 'dante' ? 1 : npcId === 'vos' || npcId === 'vale' || npcId === 'yanet' ? -1 : 0;
    } else if (fac.code === 'indie') {
      facOwn = npcId === 'rory' || npcId === 'yanet' || npcId === 'jali' || npcId === 'mateo' ? 1 : npcId === 'vos' || npcId === 'boyd' || npcId === 'nico' ? -1 : 0;
    }

    const rum: Array<{ t: string; o?: string }> = [];
    if (this.state.lastRacePlace === 1) rum.push({ t: 'win' });
    else if (this.state.lastRacePlace != null && this.state.lastRacePlace <= 3) rum.push({ t: 'podium' });
    else if (this.state.lastRacePlace != null && this.state.lastRacePlace >= 4) rum.push({ t: 'loss' });
    if (this.state.heatBars >= 2) rum.push({ t: 'heat' });
    else if (fac.code !== 'none') rum.push({ t: 'faction' });

    const mem = this.state.log
      .filter(l => l.includes(cast.name) || l.includes('Gate ') || l.includes('ENDING'))
      .slice(0, 4)
      .map(l => l.slice(0, 90));

    const ults = (this.state.ultimatums || []).slice(0, 3).map(u => ({
      own: u.who === npcId,
      t: u.demand === 'pay' ? 'pay' : u.demand === 'drop' ? 'drop' : 'beat',
      o: u.who,
      left: Math.max(1, (u.dueDay - this.state.day) * 4),
    }));

    try {
      const resp = await fetch('/api/tour-talk', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          c: pack,
          who: npcId,
          say: text,
          at: placeLabel.slice(0, 12),
          town: 'mia',
          day: this.state.day,
          hour: hourMap[this.state.slot],
          clock: sm.hourLabel,
          stage,
          bond: rel.bond,
          trust: rel.trust,
          spark: cast.romance ? rel.spark : 0,
          mood: rel.grudge >= 50 ? 'cold' : rel.bond >= 40 ? 'up' : 'flat',
          fac: fac.code !== 'none' ? { f: fac.code, own: facOwn } : undefined,
          rel: { heat: this.state.heatBars || 0 },
          rum: rum.slice(0, 2),
          ults: ults.length ? ults : undefined,
          mem: mem.length ? mem : undefined,
          push: (this.state.pushes?.[npcId] || 0) > 0,
          gate: !gateInfo.open,
          activeMissionTitle: obj.label.slice(0, 56),
          hist: hist.slice(-6),
          rv: rel.grudge > 0 ? { g: rel.grudge, r: rel.trust } : undefined,
          race:
            this.state.racesRun > 0
              ? {
                  p: this.state.lastRacePlace || undefined,
                  band:
                    this.state.lastRacePlace === 1
                      ? 'win'
                      : (this.state.lastRacePlace ?? 9) <= 3
                        ? 'pod'
                        : 'back',
                  leg: 'mia',
                  wins: this.state.racesWon,
                  streak: this.state.winStreak,
                }
              : undefined,
          caps: {
            date: cast.romance,
            race: true,
            walk: true,
            inv: cast.romance,
            neg: ['walk_out', 'revoke_access', 'spread_rumor', 'issue_ultimatum', 'tip_heat', 'defect_or_betray'],
            dem: ['pay', 'beat'],
          },
        }),
      });
      if (!resp.ok) {
        let errCode = '';
        try {
          const ej = (await resp.json()) as { error?: string };
          errCode = ej.error || '';
        } catch {}
        const msg =
          resp.status === 503 || errCode === 'off'
            ? 'Live AI lines are offline right now — use the choices above.'
            : resp.status === 429 || errCode === 'rate_limited'
              ? 'Slow down a beat on the radio — try again in a few seconds.'
              : 'Signal dropped on the bay — try again or pick a choice above.';
        return { ok: false, offline: true, say: msg };
      }
      const data = (await resp.json()) as {
        say?: string;
        bond?: number;
        trust?: number;
        spark?: number;
        grudge?: number;
        mood?: string;
        note?: string;
        action?: string;
        stake?: number;
        actionTitle?: string;
        demand?: string;
        heat?: number;
      };
      const say = (data.say || '').trim();
      if (!say) return { ok: false, offline: true, say: 'No reply came through — try a quick choice.' };

      rel.met = true;
      if (typeof data.bond === 'number') rel.bond = Math.max(0, Math.min(100, rel.bond + data.bond));
      if (typeof data.trust === 'number') rel.trust = Math.max(0, Math.min(100, rel.trust + data.trust));
      if (cast.romance && typeof data.spark === 'number') rel.spark = Math.max(0, Math.min(100, rel.spark + data.spark));
      if (typeof data.grudge === 'number' && data.grudge !== 0) {
        rel.grudge = Math.max(0, Math.min(100, rel.grudge + data.grudge));
      } else if (typeof data.bond === 'number' && data.bond < 0) {
        rel.grudge = Math.min(100, rel.grudge + Math.abs(data.bond) * 3);
      }
      if (data.note) this.pushLog(`${cast.name}: ${data.note}`);

      hist.push({ r: 'me', t: text }, { r: 'npc', t: say });
      if (hist.length > 8) hist.splice(0, hist.length - 8);
      this.talkHistory.set(npcId, hist);

      let walkedOut = false;
      if (data.action === 'walk_out' || data.action === 'defect_or_betray' || data.action === 'revoke_access') {
        walkedOut = true;
        this.state.lockouts[npcId] = { untilDay: this.state.day + 1, reason: `${cast.name} froze you out for 2 days.` };
        this.pushRumor(`Miami Feed: ${cast.name} walked out on #40 cold at ${placeLabel}.`);
        this.pushLog(`${cast.name} shut you out and froze contact for 2 days.`);
      } else if (data.action === 'spread_rumor') {
        this.pushRumor(`Blind Item: ${cast.name} leaked word about #40 across the Basin.`);
        this.pushLog(`Feed Blind Item: Word from ${cast.name} is spreading across the Basin.`);
      } else if (data.action === 'tip_heat') {
        this.state.heatBars = Math.min(5, (this.state.heatBars || 0) + 1);
        this.pushRumor(`Patrol Tip: Marine Patrol just logged a sighting of #40 (${this.state.heatBars}/5 Heat).`);
        this.pushLog(`${cast.name} tipped off Marine Patrol (+1 Heat)!`);
      } else if (data.action === 'issue_ultimatum') {
        const demand = data.demand === 'pay' || data.demand === 'drop' ? data.demand : 'beat';
        const label = data.actionTitle || (demand === 'pay' ? `Pay ${cast.name}` : `Beat ${cast.name} on the water`);
        this.state.ultimatums = (this.state.ultimatums || []).filter(u => u.who !== npcId);
        this.state.ultimatums.unshift({ who: npcId, label, dueDay: this.state.day + 2, demand });
        this.pushLog(`Ultimatum from ${cast.name}: ${label} (due Day ${this.state.day + 2}).`);
      } else if (data.action === 'secret_invite') {
        this.inviteOverToHome(npcId, false, true);
      } else if (data.action === 'free_repair') {
        this.state.hullCondition = 100;
        this.state.lossStreak = 0;
        this.pushLog(`${cast.name} wrenched #40 hull intake back to 100%!`);
      } else if (data.action === 'tune_boost') {
        this.state.tuneBoostRaces = Math.max(this.state.tuneBoostRaces || 0, 2);
        this.pushLog(`${cast.name} dialed in a +2.5% impeller tune for your next 2 races!`);
      } else if (data.action === 'sponsor_deal') {
        const pay = Math.max(250, Math.min(2500, data.stake || 500));
        this.state.cash += pay;
        this.state.clout += 350;
        this.pushRumor(`Paddock Wire: ${cast.name} fronted #40 a $${pay.toLocaleString()} deal.`);
        this.pushLog(`Signed paddock deal with ${cast.name} (+$${pay.toLocaleString()}, +350 Clout).`);
      }
      this.save();

      return {
        ok: true,
        say,
        bond: data.bond,
        trust: data.trust,
        spark: data.spark,
        grudge: data.grudge,
        mood: data.mood,
        action: data.action,
        stake: data.stake,
        actionTitle: data.actionTitle,
        demand: data.demand,
        walkedOut,
      };
    } catch {
      return { ok: false, offline: true, say: 'Signal dropped on the bay — try again or use a quick choice above.' };
    }
  }

  private load(): StoryState {
    const base = defaultState();
    try {
      const raw = localStorage.getItem(WORLD_SAVE_KEY);
      if (!raw) return base;
      const parsed = JSON.parse(raw) as Partial<StoryState>;
      return {
        ...base,
        ...parsed,
        clout: typeof parsed.clout === 'number' ? parsed.clout : base.clout,
        heatBars: typeof parsed.heatBars === 'number' ? parsed.heatBars : base.heatBars,
        flags: { ...base.flags, ...(parsed.flags || {}) },
        rels: { ...base.rels, ...(parsed.rels || {}) },
        rumors: Array.isArray(parsed.rumors) && parsed.rumors.length ? parsed.rumors.slice(0, 14) : base.rumors,
        lockouts: { ...(parsed.lockouts || {}) },
        pushes: { ...(parsed.pushes || {}) },
        gates: { ...(parsed.gates || {}) },
        log: Array.isArray(parsed.log) && parsed.log.length ? parsed.log.slice(0, 24) : base.log,
        homeTier: parsed.homeTier === 2 || parsed.homeTier === 3 ? parsed.homeTier : 1,
        homeGuestId: typeof parsed.homeGuestId === 'string' ? parsed.homeGuestId : null,
        scheduledHomeGuestId: typeof parsed.scheduledHomeGuestId === 'string' ? parsed.scheduledHomeGuestId : null,
        homeMementos: Array.isArray(parsed.homeMementos) ? parsed.homeMementos : [],
        trophies: Array.isArray(parsed.trophies) ? parsed.trophies : [],
        lastRacePlace: typeof parsed.lastRacePlace === 'number' ? parsed.lastRacePlace : null,
        lastRaceSite: typeof parsed.lastRaceSite === 'string' ? parsed.lastRaceSite : null,
        winStreak: typeof parsed.winStreak === 'number' ? parsed.winStreak : 0,
        lossStreak: typeof parsed.lossStreak === 'number' ? parsed.lossStreak : 0,
        hullCondition: typeof parsed.hullCondition === 'number' ? parsed.hullCondition : 100,
        pendingPostRaceWorldEvent: parsed.pendingPostRaceWorldEvent ?? null,
        pendingAutoHomeUpgrade:
          parsed.pendingAutoHomeUpgrade === 2 || parsed.pendingAutoHomeUpgrade === 3
            ? parsed.pendingAutoHomeUpgrade
            : null,
        parts:
          Array.isArray(parsed.parts) && parsed.parts.length === PARTS.length
            ? parsed.parts.map(v => Math.max(0, Math.min(3, Math.round(Number(v) || 0))))
            : base.parts,
        tune:
          Array.isArray(parsed.tune) && parsed.tune.length === 3
            ? [
                Math.max(-2, Math.min(2, Math.round(Number(parsed.tune[0]) || 0))),
                Math.max(-2, Math.min(2, Math.round(Number(parsed.tune[1]) || 0))),
                Math.max(-2, Math.min(2, Math.round(Number(parsed.tune[2]) || 0))),
              ]
            : [0, 0, 0],
        tuneBoostRaces: typeof parsed.tuneBoostRaces === 'number' ? Math.max(0, parsed.tuneBoostRaces) : 0,
        ultimatums: Array.isArray(parsed.ultimatums) ? parsed.ultimatums.slice(0, 4) : [],
        inbox: Array.isArray(parsed.inbox) ? parsed.inbox.slice(0, 18) : base.inbox,
        arcs: parsed.arcs && typeof parsed.arcs === 'object' ? { ...parsed.arcs } : {},
        feedReactions:
          parsed.feedReactions && typeof parsed.feedReactions === 'object' ? { ...parsed.feedReactions } : {},
      };
    } catch {
      return base;
    }
  }

  public save(): void {
    try {
      localStorage.setItem(WORLD_SAVE_KEY, JSON.stringify(this.state));
    } catch {}
    for (const fn of this.listeners) fn();
  }

  public subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  public onSceneClose(fn: (beatId: string) => void): () => void {
    this.sceneCloseListeners.add(fn);
    return () => this.sceneCloseListeners.delete(fn);
  }

  public notifySceneClosed(beatId: string): void {
    for (const fn of this.sceneCloseListeners) fn(beatId);
  }

  public resetStory(): void {
    this.talkHistory.clear();
    this.state = defaultState();
    this.save();
  }

  public slotMeta(): SlotMeta {
    return SLOTS.find(s => s.id === this.state.slot) || SLOTS[0];
  }

  public setHeroOutfit(outfit: HeroOutfitId): void {
    this.state.heroOutfit = outfit;
    this.pushLog(`Switched look to ${HERO_OUTFITS.find(o => o.id === outfit)?.label || outfit}.`);
    this.save();
  }

  public pushLog(entry: string): void {
    this.state.log.unshift(entry);
    if (this.state.log.length > 24) this.state.log.length = 24;
  }

  public getRel(id: string): RelState {
    if (!this.state.rels[id]) {
      this.state.rels[id] = { bond: 8, trust: 8, spark: 4, grudge: 0, met: false };
    }
    return this.state.rels[id];
  }

  public getCast(id: string): CastDef | undefined {
    return CAST_ROSTER.find(c => c.id === id);
  }

  public getObjective(): {
    label: string;
    targetLocation?: 'basin' | 'sandbar' | 'stiltsville' | 'home';
    targetNpcId?: string;
    targetSpot?: { x: number; z: number };
    beatId?: string;
    actionLabel?: string;
  } {
    const api = this.getCityApi();
    if (api?.ready() && api.ultimatums) {
      const ults = api.ultimatums();
      if (Array.isArray(ults) && ults.length > 0) {
        const u = ults[0];
        const c = this.getCast(u.who);
        const sp = c?.slots[this.state.slot] || c?.slots.m || c?.slots.e;
        return {
          label: `ULTIMATUM · ${u.label}`,
          targetLocation: 'basin',
          targetNpcId: u.who,
          targetSpot: sp ? { x: sp.x, z: sp.z } : { x: 0, z: 3.5 },
          actionLabel: c ? `Face ${c.name} ★` : 'Respond ★',
        };
      }
    }

    const st = this.state;
    const step = st.openingStep;
    if (step === 0) {
      return {
        label: 'Meet Nico at the Basin Pier · Dawn Duel',
        targetLocation: 'basin',
        targetNpcId: 'nico',
        targetSpot: { x: 1.8, z: 7.4 },
        beatId: 'open_dawn',
        actionLabel: 'Talk to Nico ★',
      };
    }
    if (step === 1) {
      return {
        label: 'Gate 1 · Pick Faction Lane (Vos / Indie / Boyd)',
        targetLocation: 'basin',
        targetNpcId: 'rory',
        targetSpot: { x: -3.6, z: -4.8 },
        beatId: 'open_bay7',
        actionLabel: 'Pick Faction ★',
      };
    }
    if (step === 2) {
      return {
        label: "Sunday Dinner at Chela's House",
        targetLocation: 'basin',
        targetSpot: { x: -9.8, z: -0.8 },
        beatId: 'open_chela',
        actionLabel: "Go to Chela's ★",
      };
    }
    if (step === 3) {
      return {
        label: 'Check Midnight Texts · Bay 7',
        targetLocation: 'basin',
        targetSpot: { x: -3.6, z: -4.8 },
        beatId: 'open_hook',
        actionLabel: 'Read Texts ★',
      };
    }

    // Active Live AI / Rivalry Ultimatum
    const activeUlts = (st.ultimatums || []).filter(u => u.dueDay >= st.day);
    if (activeUlts.length > 0) {
      const u = activeUlts[0];
      const c = this.getCast(u.who);
      const sp = c?.slots[st.slot] || c?.slots.m || c?.slots.e;
      return {
        label: `ULTIMATUM · ${u.label} (Due D${u.dueDay})`,
        targetLocation: 'basin',
        targetNpcId: u.who,
        targetSpot: sp ? { x: sp.x, z: sp.z } : { x: 0, z: 3.5 },
        actionLabel: c ? `Face ${c.name} ★` : 'Respond ★',
      };
    }

    // Paced Phase B Story Gates 2 -> 4 -> 5 live progression across days & wins!
    if (!st.gates?.g2) {
      const g2Ready = st.day >= 2 || st.racesRun >= 2 || st.clout >= 3200;
      if (!g2Ready) {
        return {
          label: 'Build Momentum · Race, Cruise Haulover, or Rest in Loft for Day 2',
          targetLocation: 'basin',
          targetSpot: { x: 0, z: 9.2 },
          actionLabel: 'Hit the Water ★',
        };
      }
      return {
        label: 'Gate 2 · Cut Fuel Line Crisis at Bay 7',
        targetLocation: 'basin',
        targetNpcId: 'rory',
        targetSpot: { x: -3.6, z: -4.8 },
        beatId: 'gate2_sabotage',
        actionLabel: 'Inspect Sabotage ★',
      };
    }
    if (!st.gates?.g4) {
      const g4Ready = st.day >= 3 || st.racesWon >= 2 || st.clout >= 5500;
      if (!g4Ready) {
        return {
          label: 'Build Clout · Win 2 Heats or Hit 5,500 Clout to Face Boyd at Stiltsville',
          targetLocation: 'basin',
          targetSpot: { x: 0, z: 9.2 },
          actionLabel: 'Race the Tour ★',
        };
      }
      return {
        label: "Gate 4 · Meet Boyd on Stiltsville Deck ($40k Offer)",
        targetLocation: 'stiltsville',
        targetNpcId: 'boyd',
        targetSpot: { x: -3.2, z: 4.9 },
        beatId: 'gate4_book',
        actionLabel: 'Go to Stiltsville ★',
      };
    }
    if (!st.gates?.g5) {
      const g5Ready = st.day >= 4 || st.racesWon >= 3 || st.clout >= 8000;
      if (!g5Ready) {
        return {
          label: 'Road to Finale · Reach Day 4, 3 Wins, or 8,000 Clout',
          targetLocation: 'basin',
          targetSpot: { x: 0, z: 9.2 },
          actionLabel: 'Race for Crown ★',
        };
      }
      return {
        label: 'Gate 5 · Claim Your Biscayne Season Ending',
        targetLocation: 'basin',
        targetNpcId: 'rory',
        targetSpot: { x: -3.6, z: -4.8 },
        beatId: 'gate5_finale',
        actionLabel: 'Choose Ending ★',
      };
    }

    const endingTag = st.gates.g5.toUpperCase();
    return {
      label: `Day ${st.day} · ${endingTag} · Free-Roam Miami, Sandbar & Stiltsville`,
      targetLocation: 'basin',
      targetSpot: { x: 0, z: 9.2 },
      actionLabel: 'Drop the Band',
    };
  }

  /** Characters physically standing on the 3D Home Waterfront for the current Time Slot. */
  public presentOnWaterfront(): Array<{ cast: CastDef; spot: WaterfrontSpot; isObjective: boolean }> {
    const slot = this.state.slot;
    const obj = this.getObjective();
    const api = this.getCityApi();
    const cityPresentIds = api?.ready() ? new Set(api.present()) : null;
    const basinObjId = !obj.targetLocation || obj.targetLocation === 'basin' ? obj.targetNpcId : undefined;
    const out: Array<{ cast: CastDef; spot: WaterfrontSpot; isObjective: boolean }> = [];

    for (const cast of CAST_ROSTER) {
      const isObj = basinObjId === cast.id;
      if (!isObj && this.state.homeGuestId === cast.id) continue;
      if (!isObj && cast.id === 'boyd' && this.state.gates?.g4 === 'cross') continue;
      const spot = cast.slots[slot];
      if (!spot) continue;
      if (cityPresentIds && cityPresentIds.size > 0 && !cityPresentIds.has(cast.id) && !isObj) {
        continue;
      }
      out.push({ cast, spot, isObjective: isObj });
    }
    if (cityPresentIds && out.length < 4) {
      for (const id of cityPresentIds) {
        if (out.some(x => x.cast.id === id)) continue;
        const c = this.getCast(id);
        if (!c) continue;
        const fallbackSpot =
          c.slots.m || c.slots.a || c.slots.e || c.slots.n || { x: 0, z: 3, yaw: 0, zone: 'basin' as const, zoneLabel: 'The Basin' };
        out.push({ cast: c, spot: fallbackSpot, isObjective: basinObjId === c.id });
      }
    }
    if (basinObjId && !out.some(x => x.cast.id === basinObjId)) {
      const c = this.getCast(basinObjId);
      if (c) {
        const fallbackSpot =
          c.slots.m || c.slots.a || c.slots.e || c.slots.n || { x: 0, z: 3, yaw: 0, zone: 'basin' as const, zoneLabel: 'The Basin' };
        out.unshift({ cast: c, spot: fallbackSpot, isObjective: true });
      }
    }
    // Every entry below exists in that slot's cast.slots[slot], and the 4-slot union guarantees 28/28 cast reachable on The Basin.
    const FEATURED_BY_SLOT: Record<SlotId, string[]> = {
      m: ['nico', 'rory', 'mateo', 'ari', 'hap', 'vale', 'yanet', 'camille', 'sienna', 'dalia', 'kendra', 'hector'],
      a: ['nico', 'rory', 'marlo', 'marisa', 'quinn', 'yoyi', 'hap', 'camille', 'sienna', 'yanet', 'vos', 'amara'],
      e: ['teo', 'rory', 'vale', 'marlo', 'jali', 'nour', 'lux', 'marisa', 'dalia', 'yanet', 'paloma', 'zara'],
      n: ['boyd', 'nico', 'vale', 'jali', 'nour', 'quinn', 'yoyi', 'lux', 'kendra', 'dante', 'soraya', 'chloe'],
    };
    const rank = FEATURED_BY_SLOT[slot] || [];
    out.sort((a, b) => {
      if (a.isObjective !== b.isObjective) return a.isObjective ? -1 : 1;
      const ra = rank.indexOf(a.cast.id);
      const rb = rank.indexOf(b.cast.id);
      const pa = ra >= 0 ? ra : 999;
      const pb = rb >= 0 ? rb : 999;
      return pa - pb;
    });

    return out.slice(0, 12);
  }

  /** Returns an active story beat if talking to this NPC triggers one right now. */
  public storyBeatForNpc(npcId: string, loc?: WorldLocationId): StoryBeat | null {
    const obj = this.getObjective();
    if ((!loc || !obj.targetLocation || obj.targetLocation === loc) && obj.targetNpcId === npcId && obj.beatId && STORY_BEATS[obj.beatId]) {
      return STORY_BEATS[obj.beatId];
    }
    const arcs = this.getCastArcStatuses();
    for (const arc of arcs) {
      if (!arc.readyBeatId) continue;
      const matchesNpc = arc.def.castId === npcId || (arc.def.id === 'vale_zara' && npcId === 'zara');
      if (!matchesNpc) continue;
      if (loc && arc.readyLoc && arc.readyLoc !== loc) continue;
      if (STORY_BEATS[arc.readyBeatId]) return STORY_BEATS[arc.readyBeatId];
    }
    return null;
  }

  private enforceOverdueUltimatums(): void {
    const cur = this.state.ultimatums || [];
    if (!cur.length) return;
    const overdue = cur.filter(u => u.dueDay < this.state.day);
    if (!overdue.length) return;
    this.state.ultimatums = cur.filter(u => u.dueDay >= this.state.day);
    for (const u of overdue) {
      const c = this.getCast(u.who);
      const rel = this.getRel(u.who);
      rel.grudge = Math.min(100, rel.grudge + 18);
      this.state.heatBars = Math.min(5, (this.state.heatBars || 0) + 1);
      this.state.lockouts[u.who] = {
        untilDay: this.state.day + 2,
        reason: `Missed Day ${u.dueDay} deadline (${u.label}).`,
      };
      this.pushRumor(`Dock Fallout: #40 ducked ${c?.name || u.who}'s ultimatum — Marine Patrol heat ticked up.`);
      this.pushLog(`MISSED ULTIMATUM (${c?.name || u.who}): +1 Patrol Heat, +18 Grudge, frozen out 2 days.`);
      this.pushInbox(
        u.who,
        `Deadline passed, #40. Word's already around the Basin — don't bother knocking till things cool off.`,
        { tone: 'cold' }
      );
    }
  }

  private checkGateReadyTexts(): void {
    const st = this.state;
    if (st.openingStep < 4) return;
    if (!st.gates?.g2 && !st.flags['sms_g2_ready']) {
      const g2Ready = st.day >= 2 || st.racesRun >= 2 || st.clout >= 3200;
      if (g2Ready) {
        st.flags['sms_g2_ready'] = true;
        this.pushInbox(
          'rory',
          'Get back to Bay 7 fast — somebody snuck in before dawn and sliced #40’s fuel line.',
          { beatId: 'gate2_sabotage', tone: 'cold' }
        );
      }
    }
    if (st.gates?.g2 && !st.gates?.g4 && !st.flags['sms_g4_ready']) {
      const g4Ready = st.day >= 3 || st.racesWon >= 2 || st.clout >= 5500;
      if (g4Ready) {
        st.flags['sms_g4_ready'] = true;
        this.pushInbox(
          'boyd',
          'Meet me on the Stiltsville porch, Captain. Forty grand on the table if we see eye to eye.',
          { beatId: 'gate4_book', tone: 'hype' }
        );
      }
    }
    if (st.gates?.g4 && !st.gates?.g5 && !st.flags['sms_g5_ready']) {
      const g5Ready = st.day >= 4 || st.racesWon >= 3 || st.clout >= 8000;
      if (g5Ready) {
        st.flags['sms_g5_ready'] = true;
        this.pushInbox(
          'rory',
          'Season Finals ledger is open at Bay 7. Step up and pick how #40 closes Miami.',
          { beatId: 'gate5_finale', tone: 'hype' }
        );
      }
    }
  }

  /** Context-aware overheard 3D speech bubble as you walk past NPCs on Basin, Sandbar, or Stiltsville. */
  public getAmbientBark(
    npcId: string,
    opts: { companionId?: string | null; location: WorldLocationId }
  ): { text: string; tone: 'warm' | 'cold' | 'hype' } | null {
    const cast = this.getCast(npcId);
    if (!cast) return null;
    const st = this.state;
    const rel = this.getRel(npcId);

    const activeUlt = (st.ultimatums || []).find(u => u.who === npcId && u.dueDay >= st.day);
    if (activeUlt) {
      return { text: `"Tick-tock on our deal, #40 — ${activeUlt.label}."`, tone: 'cold' };
    }
    if (rel.grudge >= 50) {
      return { text: `"Keep rolling past my slip, #40."`, tone: 'cold' };
    }

    const comp = opts.companionId && opts.companionId !== npcId ? this.getCast(opts.companionId) : null;
    if (comp) {
      if (npcId === 'zara' && comp.id === 'vale') {
        return { text: `"Seriously, Valentina? Dragging your favorite racer around the boardwalk?"`, tone: 'cold' };
      }
      if (npcId === 'vale' && comp.id === 'zara') {
        return { text: `"Didn't see your cover contract out on the bay, Zara."`, tone: 'cold' };
      }
      if (npcId === 'nico' && comp.id === 'kendra') {
        return { text: `"Playing pit-lane tour guide for my ex, privateer?"`, tone: 'cold' };
      }
      if (npcId === 'kendra' && comp.id === 'nico') {
        return { text: `"Trading trash talk with Nico now? Cute."`, tone: 'warm' };
      }
      if (cast.romance && rel.spark >= 18) {
        return { text: `"Already claimed #40's time slot, ${comp.name}?"`, tone: 'warm' };
      }
    }

    if ((st.hullCondition ?? 100) < 75 && (npcId === 'rory' || npcId === 'mateo' || npcId === 'hector' || npcId === 'dalia')) {
      return {
        text:
          npcId === 'rory'
            ? `"Intake grate's sitting at ${st.hullCondition}% — bring #40 up to Bay 7!"`
            : `"That hull sounds rough off chop! Let Bay 7 wrench it."`,
        tone: 'hype',
      };
    }
    if (st.heatBars >= 3 && (npcId === 'yanet' || npcId === 'boyd' || npcId === 'ari' || npcId === 'vos')) {
      return {
        text:
          npcId === 'boyd'
            ? `"River Yard can wipe that ${st.heatBars}/5 patrol ping for four hundred."`
            : `"Marine Patrol's watching #40 closely (${st.heatBars}/5 Heat) — stay clean."`,
        tone: 'cold',
      };
    }
    if (st.winStreak >= 2 && (npcId === 'nico' || npcId === 'soraya' || npcId === 'chloe' || npcId === 'yoyi')) {
      return {
        text:
          npcId === 'nico'
            ? `"${st.winStreak} flags and counting? Let's run it on the lagoon right now."`
            : `"🔥 ${st.winStreak} straight wins on Biscayne! Whole pier's talking #40!"`,
        tone: npcId === 'nico' ? 'cold' : 'hype',
      };
    }
    if (opts.location === 'sandbar' && (npcId === 'amara' || npcId === 'chloe' || npcId === 'paloma')) {
      return {
        text:
          npcId === 'amara'
            ? `"Bass is live on the stern! Come grab the mic or hit the water!"`
            : `"Haulover sun hits different — come squeeze into the cabana!"`,
        tone: 'warm',
      };
    }
    if (opts.location === 'stiltsville' && (npcId === 'boyd' || npcId === 'camille' || npcId === 'sienna')) {
      return {
        text:
          npcId === 'boyd'
            ? `"Clear water out to Key Biscayne. Step onto the porch, Captain."`
            : `"Clean sunset lines over the flats — come join us at the rail."`,
        tone: 'warm',
      };
    }
    if (st.rumors?.[0] && Math.random() < 0.4) {
      const feedLine = st.rumors[0].replace(/^[^:]+:\s*/, '');
      return {
        text: `"Heard the Feed? ${feedLine.slice(0, 56)}${feedLine.length > 56 ? '…' : ''}"`,
        tone: 'warm',
      };
    }
    const g = cast.greetings[st.slot] || cast.greetings.a;
    return { text: `"${g.slice(0, 58)}${g.length > 58 ? '…' : ''}"`, tone: rel.bond >= 20 ? 'warm' : 'hype' };
  }

  /** Distinct in-character passenger reaction lines while riding tandem on Miami #40 across Biscayne Bay. */
  public getCruiseQuip(
    npcId: string,
    kind: 'launch' | 'big_air' | 'turbo' | 'dock',
    feet = 12
  ): string {
    const cast = this.getCast(npcId);
    const name = (cast?.name || npcId).toUpperCase();
    const quips: Record<string, Partial<Record<'launch' | 'big_air' | 'turbo' | 'dock', string>>> = {
      nico: {
        launch: `NICO: "Alright privateer, show me what #40's hull really pulls."`,
        big_air: `NICO: "${feet} FEET OFF THAT WAKE! OKAY, YOU GOT NERVE!"`,
        turbo: `NICO: "SEVENTY-FIVE PLUS! DON'T BLINK ON MY LINE!"`,
        dock: `NICO: "Smooth touchdown. Still faster on my crimson rig."`,
      },
      vale: {
        launch: `VALE: "Hold steady — ruining my gloss was NOT part of this deal!"`,
        big_air: `VALE: "OH MY GOD — ${feet} FT AIR! TELL ME CAMERAS CAUGHT THAT!"`,
        turbo: `VALE: "FAST AS HELL! HANG ON BEFORE WE LAUNCH OVER BRICKELL!"`,
        dock: `VALE: "Salt in my hair and adrenaline at max — best ride in Miami."`,
      },
      camille: {
        launch: `CAMILLE: "Pin the trim level — let's run clean across the chop!"`,
        big_air: `CAMILLE: "${feet} FT LANDED FLAT! PROPER HULL CONTROL!"`,
        turbo: `CAMILLE: "SHE RUNS LIKE A WORKS HULL ON FULL BOOST!"`,
        dock: `CAMILLE: "Sharp dock entry. Ready for two real heats now?"`,
      },
      sienna: {
        launch: `SIENNA: "HUNT THOSE RAMPS! LET'S THROW #40 SKY-HIGH!"`,
        big_air: `SIENNA: "YEAHH! ${feet} FEET! DO IT AGAIN OFF THE BIG SWELL!"`,
        turbo: `SIENNA: "PIN IT! THAT'S HAULOVER FREESTYLE SPEED!"`,
        dock: `SIENNA: "Wildest ride on the bay! Same time tomorrow!"`,
      },
      chloe: {
        launch: `CHLOE: "WHEEE!! DO NOT LET GO OF THAT THROTTLE, #40!"`,
        big_air: `CHLOE: "${feet} FEET IN THE SKY!! I'M HANGING ON TIGHT!"`,
        turbo: `CHLOE: "PINK SPRAY EVERYWHERE — GO FASTER!!"`,
        dock: `CHLOE: "Best chauffeur in South Beach — come buy me a punch!"`,
      },
      amara: {
        launch: `AMARA: "TURN THIS BAY INTO OUR OWN PRIVATE STAGE!"`,
        big_air: `AMARA: "${feet} FT! FELT THAT BEAT DROP RIGHT IN MY CHEST!"`,
        turbo: `AMARA: "PURE ADRENALINE! THIS SKI SCREAMS ON BOOST!"`,
        dock: `AMARA: "Back on the deck hot — whole crowd saw us tearing across the bay!"`,
      },
      marlo: {
        launch: `MARLO: "Just like last summer on the Grove channel… lean into it."`,
        big_air: `MARLO: "${feet} FEET! STILL RECKLESS AS EVER, CAPTAIN!"`,
        turbo: `MARLO: "HOLDING MY BREATH AND MY GRIP — DON'T EASE UP NOW!"`,
        dock: `MARLO: "Missed tearing up open water with you, #40."`,
      },
      rory: {
        launch: `RORY: "Listen to that impeller hook up — clean bite right off the slip!"`,
        big_air: `RORY: "${feet} FT CLEAR AND CLEAN RE-ENTRY! NICE HULL TRIM!"`,
        turbo: `RORY: "THAT TUNE IS SINGING — SEVENTY-EIGHT MPH ON GLASS!"`,
        dock: `RORY: "Brought her back in one piece, boss."`,
      },
      boyd: {
        launch: `BOYD: "Smooth hand on the bars, Captain. Keep us out of shallow seagrass."`,
        big_air: `BOYD: "Dramatic. ${feet} feet off Biscayne chop — glad I own a good tailor."`,
        turbo: `BOYD: "Clean smuggling pace, if a man ever needed government-cut speed."`,
        dock: `BOYD: "Quiet arrival. Just how Stiltsville prefers it."`,
      },
    };
    const hit = quips[npcId]?.[kind];
    if (hit) return hit;
    if (kind === 'big_air') {
      return cast?.romance
        ? `${name}: "${feet} FEET IN THE AIR! HANGING ON TO YOU WITH EVERYTHING!"`
        : `${name}: "CLEAN ${feet} FT JUMP! #40 SLICES BISCAYNE CHOP LIKE BUTTER!"`;
    }
    if (kind === 'turbo') {
      return cast?.romance
        ? `${name}: "FULL BOOST! DON'T LET OFF NOW, #40!"`
        : `${name}: "WIDE OPEN ACROSS THE BAY — THIS SKI FLIES!"`;
    }
    if (kind === 'dock') {
      return `${name}: "Best run across Biscayne today — let's step ashore!"`;
    }
    return `${name}: "Biscayne looks unbeatable behind #40!"`;
  }

  public advanceSlot(restBonus = 0): void {
    const order: SlotId[] = ['m', 'a', 'e', 'n'];
    const idx = order.indexOf(this.state.slot);
    if (idx === order.length - 1) {
      this.state.day += 1;
      this.state.slot = 'm';
      this.state.pushes = {};
      this.state.energy = Math.min(100, Math.max(80, this.state.energy + 45 + restBonus));
      this.pushLog(`Day ${this.state.day} · Dawn breaks over Biscayne Bay.`);
      this.enforceOverdueUltimatums();
    } else {
      this.state.slot = order[idx + 1];
      if (restBonus > 0) this.state.energy = Math.min(100, this.state.energy + restBonus);
    }
    if (this.state.scheduledHomeGuestId) {
      const g = this.getCast(this.state.scheduledHomeGuestId);
      if (g) {
        this.pushInbox(
          g.id,
          `Already upstairs at your ${this.homeTierMeta().name} — door's unlocked. Pour something when you get here.`,
          { tone: 'warm' }
        );
      }
    }
    if (window.TOUR_BRIDGE?.advanceSlot) {
      try {
        window.TOUR_BRIDGE.advanceSlot();
      } catch {}
    }
    this.checkGateReadyTexts();
    this.checkCastArcTriggers();
    this.save();
  }

  public setSlot(slot: SlotId): void {
    this.state.slot = slot;
    this.checkGateReadyTexts();
    this.checkCastArcTriggers();
    this.save();
  }

  public buySandbarRound(presentIds: string[]): { ok: boolean; msg: string } {
    const vipFree = Boolean(this.state.flags?.['perk_velvet_vip']);
    const cost = vipFree ? 0 : 45;
    if (cost > 0 && this.state.cash < cost) {
      return { ok: false, msg: `Need $${cost} cash for a champagne round at the Floating Tiki Bar.` };
    }
    if (cost > 0) this.state.cash -= cost;
    const cloutGain = this.state.flags?.['perk_docuseries_star'] ? Math.round(420 * 1.15) : 420;
    this.state.clout += cloutGain;
    this.state.energy = Math.min(100, this.state.energy + 15);
    for (const id of presentIds) {
      const r = this.getRel(id);
      r.bond += 3;
      r.spark += 5;
    }
    this.pushRumor('Haulover Feed: #40 popped bottles at the Floating Tiki Bar — Gold Coast stern deck turned up.');
    this.pushLog(
      `Bought a Haulover Tiki Bar champagne round (${cost === 0 ? 'Velvet VIP $0' : `-$${cost}`}, +${cloutGain} Clout) · Spark +5!`
    );
    this.save();
    return {
      ok: true,
      msg: `Champagne round popped! ${cost === 0 ? 'Velvet VIP ($0) · ' : ''}+${cloutGain} Clout · Spark +5 with ${presentIds.length} crew · Energy +15%.`,
    };
  }

  public playStiltsvillePoker(presentIds: string[]): { ok: boolean; msg: string } {
    const wager = 150;
    if (this.state.cash < wager) {
      return { ok: false, msg: `Need $${wager} cash to cut cards at Boyd's Stiltsville high-roller table.` };
    }
    this.state.cash -= wager;
    const win = Math.random() < 0.62;
    const basePayout = 340;
    const payout = win ? (this.state.flags?.['perk_velvet_vip'] ? Math.round(basePayout * 1.2) : basePayout) : 0;
    if (win) {
      this.state.cash += payout;
      this.state.clout += this.state.flags?.['perk_docuseries_star'] ? Math.round(300 * 1.15) : 300;
    }
    for (const id of presentIds) {
      const r = this.getRel(id);
      r.bond = Math.min(100, r.bond + (win ? 4 : 2));
      if (id === 'boyd') r.trust = Math.min(100, r.trust + (win ? 5 : 3));
    }
    const msg = win
      ? `Pulled an Ace at Boyd's Stiltsville table! Won +$${payout - wager} net${this.state.flags?.['perk_velvet_vip'] ? ' (VIP +20%)' : ''} · Bond +4.`
      : `Boyd took the $${wager} pot with a quiet grin — earned +2 Bond & +3 Trust for backing your nerve.`;
    this.pushLog(msg);
    this.save();
    return { ok: true, msg };
  }

  public awardCruiseStunt(feet: number, cash: number): void {
    this.state.cash += cash;
    const baseClout = Math.round(feet * 18);
    const mult =
      (this.state.flags?.['perk_cover_star'] ? 1.25 : 1) * (this.state.flags?.['perk_docuseries_star'] ? 1.15 : 1);
    const cloutGain = Math.round(baseClout * mult);
    this.state.clout += cloutGain;
    this.pushLog(
      `Biscayne Big Air (${feet} ft off the wave ramp) · +$${cash} · +${cloutGain} Clout${mult > 1 ? ' (Media Boost)' : ''}!`
    );
    this.save();
  }

  public recordCruiseRide(passengerId: string | null, dockLabel: string): string | null {
    if (!passengerId) return null;
    const c = this.getCast(passengerId);
    if (!c) return null;
    const r = this.getRel(passengerId);
    r.met = true;
    r.bond = Math.min(100, r.bond + 4);
    if (c.romance) r.spark = Math.min(100, r.spark + 5);
    this.state.clout += 220;
    const msg = `Docked at ${dockLabel} with ${c.name}! +220 Clout · Bond +4${c.romance ? ' · Spark +5' : ''}`;
    this.pushLog(msg);
    this.save();
    return msg;
  }

  public applyChoice(choice: StoryChoice): void {
    if (choice.cost && this.state.cash < choice.cost) return;
    const fx = choice.effects;
    if (fx) {
      if (fx.cash) this.state.cash = Math.max(0, this.state.cash + fx.cash);
      if (fx.energy) this.state.energy = Math.max(0, Math.min(100, this.state.energy + fx.energy));
      if (fx.clout) this.state.clout = Math.max(0, this.state.clout + fx.clout);
      if (fx.heat) this.state.heatBars = Math.max(0, Math.min(5, (this.state.heatBars || 0) + fx.heat));
      if (fx.rumor) this.pushRumor(fx.rumor);
      if (fx.gate) {
        this.state.gates = this.state.gates || {};
        this.state.gates[fx.gate.id] = fx.gate.route;
      }
      if (fx.sponsor) this.state.sponsor = fx.sponsor;
      if (fx.flag) {
        this.state.flags[fx.flag] = true;
        if (fx.flag === 'mia_nico_dawn_won' && this.state.flags['mia_nico_high_stakes']) {
          this.state.cash += 350;
          this.pushLog('Collected the $350 high-stakes side pot from Nico!');
        } else if (fx.flag === 'mia_nico_owe200' && this.state.flags['mia_nico_high_stakes']) {
          const paid = Math.min(this.state.cash, 350);
          this.state.cash -= paid;
          this.pushLog(`Settled $${paid} high-stakes dawn duel side pot with Nico.`);
        } else if (fx.flag === 'perk_bay7_blueprint') {
          this.state.hullCondition = 100;
          this.state.lossStreak = 0;
          this.state.energy = 100;
        }
      }
      if (fx.tuneBoost) {
        this.state.tuneBoostRaces = (this.state.tuneBoostRaces || 0) + fx.tuneBoost;
      }
      if (fx.arc) {
        this.state.arcs = this.state.arcs || {};
        this.state.arcs[fx.arc.id] = Math.max(this.state.arcs[fx.arc.id] || 0, fx.arc.stage);
      }
      if (fx.bond) {
        for (const [k, v] of Object.entries(fx.bond)) {
          const r = this.getRel(k);
          r.met = true;
          r.bond = Math.max(0, Math.min(100, r.bond + v));
        }
      }
      if (fx.trust) {
        for (const [k, v] of Object.entries(fx.trust)) {
          const r = this.getRel(k);
          r.met = true;
          r.trust = Math.max(0, Math.min(100, r.trust + v));
        }
      }
      if (fx.spark) {
        for (const [k, v] of Object.entries(fx.spark)) {
          const r = this.getRel(k);
          r.met = true;
          r.spark = Math.max(0, Math.min(100, r.spark + v));
        }
      }
      if (fx.grudge) {
        for (const [k, v] of Object.entries(fx.grudge)) {
          const r = this.getRel(k);
          r.met = true;
          r.grudge = Math.max(0, Math.min(100, r.grudge + v));
        }
      }
      if (fx.log) this.pushLog(fx.log);
    }
    if (choice.markOpeningStep != null && choice.markOpeningStep > this.state.openingStep) {
      this.state.openingStep = choice.markOpeningStep;
    }
    if (choice.advanceSlotTo) {
      this.state.slot = choice.advanceSlotTo;
    }
    if (choice.spendSlot) {
      this.advanceSlot();
    }
    if (fx?.gate) {
      if (fx.gate.id === 'g1' && fx.gate.route === 'vos') {
        this.pushInbox(
          'yanet',
          'Clause 14 on that VOS deal stays live until Doha — stay sharp and do NOT give Vos leverage.',
          { tone: 'cold' }
        );
      } else if (fx.gate.id === 'g1' && fx.gate.route === 'boyd') {
        this.pushInbox(
          'rory',
          'River cash fixes today’s bills, not tomorrow’s patrol radar. Keep the hull cool at night.',
          { tone: 'cold' }
        );
      } else if (fx.gate.id === 'g2' && fx.gate.route === 'expose') {
        this.pushInbox(
          'quinn',
          'That Bay 7 clip just blew up the Feed. Watch your slip — Altamar lawyers are fuming.',
          { tone: 'hype' }
        );
      } else if (fx.gate.id === 'g4' && fx.gate.route === 'cross') {
        this.pushInbox(
          'boyd',
          'You burned my book in front of Biscayne Bay, Captain. Stay out of Miami River Yard.',
          { tone: 'cold' }
        );
      }
    }
    this.checkGateReadyTexts();
    this.save();
  }

  public recordDialogueReply(
    npcId: string,
    reply: CastDef['replies'][number]
  ): { rel: RelState; response: string; refused?: boolean; lockedOut?: boolean; note?: string } {
    const rel = this.getRel(npcId);
    const cast = this.getCast(npcId);
    rel.met = true;

    // Phase A + Phase C Anti-Compliance Gate Check & 2-Push Freeze-Out!
    if (reply.tone === 'flirt' || reply.tone === 'bold') {
      const gate = this.checkGate(npcId);
      if (!gate.open) {
        this.state.pushes = this.state.pushes || {};
        const count = (this.state.pushes[npcId] || 0) + 1;
        this.state.pushes[npcId] = count;
        rel.bond = Math.max(0, rel.bond - 1);
        rel.grudge = Math.min(100, rel.grudge + 5);
        if (count >= 2) {
          const untilDay = this.state.day + 2;
          const reason = `Froze you out until Day ${untilDay} — pushed twice under gate (${gate.label}).`;
          this.state.lockouts[npcId] = { untilDay, reason };
          if (cast) {
            this.pushRumor(`Dock Whisper: ${cast.name} froze #40 out cold after getting pushed twice.`);
            this.pushLog(`${cast.name} froze you out for 2 days! Earn ${gate.label} first.`);
          }
          this.save();
          return {
            rel,
            refused: true,
            lockedOut: true,
            response: `"That’s twice. Don’t call, don’t crowd my slip — come back in two days when you’ve earned ${gate.label || 'it'}."`,
            note: `FROZEN OUT 2 DAYS · Needs ${gate.label}`,
          };
        }
        this.save();
        return {
          rel,
          refused: true,
          lockedOut: false,
          response: gate.refusal || '"Earn your spot on the water first. Push again today and we’re done talking."',
          note: `REFUSED · Gate: ${gate.label} (Push 1/2)`,
        };
      }
    }

    if (reply.bond) rel.bond = Math.min(100, rel.bond + reply.bond);
    if (reply.trust) rel.trust = Math.min(100, rel.trust + reply.trust);
    if (reply.spark) rel.spark = Math.min(100, rel.spark + reply.spark);
    if (reply.cash) this.state.cash = Math.max(0, this.state.cash + reply.cash);
    if (reply.spendSlot) this.advanceSlot();
    else this.save();
    return {
      rel,
      response: reply.response,
      note: [
        reply.bond ? `Bond +${reply.bond}` : '',
        reply.spark ? `Spark +${reply.spark}` : '',
        reply.trust ? `Trust +${reply.trust}` : '',
      ]
        .filter(Boolean)
        .join(' · '),
    };
  }

  public runHangout(npcId: string): { ok: boolean; msg: string; morningBeat?: StoryBeat | null } {
    const cast = this.getCast(npcId);
    const h = cast?.hangout;
    if (!cast || !h) return { ok: false, msg: 'No hangout available.' };
    const gate = this.checkGate(npcId);
    if (!gate.open) {
      return { ok: false, msg: gate.refusal || `Gate locked — earn ${gate.label} first.` };
    }
    if (h.cost && this.state.cash < h.cost) return { ok: false, msg: `Need $${h.cost} cash.` };
    if (h.energy && this.state.energy < h.energy) return { ok: false, msg: 'Low energy — rest or eat at Chela’s.' };
    if (h.cost) this.state.cash -= h.cost;
    if (h.energy) this.state.energy = Math.max(0, this.state.energy - h.energy);
    if (cast.id === 'hap' || cast.id === 'chloe') {
      this.state.energy = Math.min(100, this.state.energy + 8);
    }
    if (h.cash) this.state.cash += h.cash;
    const cloutGain = cast.id === 'quinn' ? 300 : 260;
    this.state.clout += cloutGain;
    const rel = this.getRel(npcId);
    rel.met = true;
    rel.bond = Math.min(100, rel.bond + h.bond);
    if (h.trust) rel.trust = Math.min(100, rel.trust + h.trust);
    if (h.spark) rel.spark = Math.min(100, rel.spark + h.spark);
    this.pushLog(`${h.label} (+${h.bond} Bond${h.spark ? `, +${h.spark} Spark` : ''}, +${cloutGain} Clout).`);
    this.advanceSlot();
    const morningBeat = this.state.slot === 'm' && cast.romance && rel.spark >= 22 ? this.getMorningBeat(npcId) : null;
    return { ok: true, msg: h.response, morningBeat };
  }

  public homeTierMeta(tier: HomeTier = this.state.homeTier): HomeTierMeta {
    return HOME_TIERS.find(t => t.tier === tier) || HOME_TIERS[0];
  }

  public upgradeHome(): { ok: boolean; tier: HomeTier; msg: string } {
    const cur = this.state.homeTier || 1;
    if (cur >= 3) {
      return { ok: false, tier: 3, msg: 'Your Plate One Championship Penthouse is already maxed out.' };
    }
    const nextTier = (cur + 1) as HomeTier;
    const meta = this.homeTierMeta(nextTier);
    const totalWins = this.state.racesWon || 0;
    const earnedFree = totalWins >= meta.freeWins;
    if (!earnedFree && this.state.cash < meta.cost) {
      return {
        ok: false,
        tier: cur,
        msg: `Need $${meta.cost.toLocaleString()} cash (or ${meta.freeWins} Race Wins) to unlock ${meta.name}.`,
      };
    }
    if (!earnedFree) this.state.cash -= meta.cost;
    this.state.homeTier = nextTier;
    this.state.clout += nextTier === 3 ? 850 : 450;
    const msg = earnedFree
      ? `Championship Upgrade Unlocked! Moved up to ${meta.name} (+${nextTier === 3 ? 850 : 450} Clout)!`
      : `Renovated living space to ${meta.name} (-$${meta.cost.toLocaleString()}, +${nextTier === 3 ? 850 : 450} Clout)!`;
    this.pushRumor(`Miami Living: #40 upgraded Bay 7 living quarters into the ${meta.name}.`);
    this.pushLog(msg);
    this.save();
    return { ok: true, tier: nextTier, msg };
  }

  public inviteToDinner(npcId: string): {
    ok: boolean;
    refused?: boolean;
    msg: string;
    openingLine: string;
  } {
    const cast = this.getCast(npcId);
    if (!cast) return { ok: false, msg: 'Not available.', openingLine: '' };
    const lock = this.isLockedOut(npcId);
    if (lock.locked) {
      return {
        ok: false,
        refused: true,
        msg: lock.reason || 'Frozen out.',
        openingLine: `"Dinner? Don't make me laugh. Give me space."`,
      };
    }
    const rel = this.getRel(npcId);
    const gate = this.checkGate(npcId);
    if (!gate.open && rel.bond < 16) {
      return {
        ok: false,
        refused: true,
        msg: `LOCKED · Earn ${gate.label || 'more Bond'} before taking ${cast.name} to dinner.`,
        openingLine: gate.refusal || `"Win something on the water first — then you can buy me dinner."`,
      };
    }
    const lanternFree = !!this.state.flags?.['perk_lantern_pass'];
    const cost = lanternFree ? 0 : 45;
    if (cost > 0 && this.state.cash < cost) {
      return {
        ok: false,
        msg: `Need $${cost} cash to cover a waterfront dinner table for two.`,
        openingLine: `"Check your wallet first, captain — Sereno doesn't run tabs."`,
      };
    }
    if (cost > 0) this.state.cash -= cost;
    this.state.energy = Math.min(100, this.state.energy + 25);
    rel.met = true;
    rel.bond = Math.min(100, rel.bond + 5);
    if (cast.romance) rel.spark = Math.min(100, rel.spark + 5);
    else rel.trust = Math.min(100, rel.trust + 5);
    this.state.clout += 180;
    this.pushRumor(`Spotted: #40 and ${cast.name} at a candlelit waterfront table overlooking Biscayne Bay.`);
    this.pushLog(
      `Sat down for waterfront dinner with ${cast.name} (${cost === 0 ? 'Lantern Pass $0' : `-$${cost}`}, +5 Bond, Energy +25%).`
    );
    this.save();
    const openingLine = cast.romance
      ? `"Best table on the water," ${cast.name} smiles across the lantern glow, fingers brushing her glass. "Alright, #40 — impress me."`
      : `${cast.name} leans across the waterfront table as the lantern flickers off the bay. "Good call getting off the loud pier. What's on your mind?"`;
    return {
      ok: true,
      msg: `Seated for dinner with ${cast.name} · ${cost === 0 ? 'Lantern Pass ($0)' : `-$${cost}`} · +180 Clout`,
      openingLine,
    };
  }

  public completeDinnerCourse(
    npcId: string,
    course: 'order' | 'toast' | 'realtalk' | 'invite_home'
  ): {
    line: string;
    note: string;
    acceptedHome?: boolean;
  } {
    const cast = this.getCast(npcId);
    if (!cast) return { line: '', note: '' };
    const rel = this.getRel(npcId);
    const gate = this.checkGate(npcId);

    if (course === 'order') {
      this.state.energy = 100;
      rel.bond = Math.min(100, rel.bond + 4);
      if (cast.romance) rel.spark = Math.min(100, rel.spark + 4);
      this.save();
      return {
        line: cast.romance
          ? `Grilled Biscayne snapper and chilled champagne hit the table. ${cast.name} takes a bite and looks up through the candlelight. "Okay, you definitely know how to pick a spot."`
          : `Fresh stone crab, plantains, and cold drinks land between you. ${cast.name} nods in approval. "Real Miami fuel. Beats wrench grease by a mile."`,
        note: `Energy 100% · Bond +4${cast.romance ? ' · Spark +4' : ''}`,
      };
    }

    if (course === 'toast') {
      rel.bond = Math.min(100, rel.bond + 4);
      rel.trust = Math.min(100, rel.trust + 4);
      if (cast.romance) rel.spark = Math.min(100, rel.spark + 5);
      this.state.clout += 120;
      this.save();
      return {
        line: `${cast.name} clinks glasses with yours over the candle lantern. "To #40 — and to everybody on this bay who still doesn't see us coming."`,
        note: `Clinked Glasses · +120 Clout · Bond +4${cast.romance ? ' · Spark +5' : ' · Trust +4'}`,
      };
    }

    if (course === 'realtalk') {
      rel.trust = Math.min(100, rel.trust + 6);
      rel.bond = Math.min(100, rel.bond + 5);
      if (cast.romance) rel.spark = Math.min(100, rel.spark + 6);
      const agenda = gate.agenda || 'leave a real mark on Biscayne water';
      this.save();
      return {
        line: `${cast.name} sets the glass down and leans closer across the table. "Truth? Everybody here plays an angle. Mine is simple: ${agenda} And right now, you're the only one I actually trust with it."`,
        note: `Deep Talk · Trust +6 · Bond +5${cast.romance ? ' · Spark +6' : ''}`,
      };
    }

    // course === 'invite_home'
    const homeMeta = this.homeTierMeta();
    const readyForHome = gate.open || rel.bond >= 18 || (cast.romance && rel.spark >= 14);
    if (!readyForHome) {
      this.save();
      return {
        line: `"Easy," ${cast.name} laughs softly, tapping your knuckles across the table. "Dinner was great — win one more heat or build what we have first, then show me that loft."`,
        note: `Not ready yet · Needs ${gate.open ? '18+ Bond / 14+ Spark' : gate.label || 'open gate'}`,
        acceptedHome: false,
      };
    }
    this.state.homeGuestId = npcId;
    this.state.scheduledHomeGuestId = npcId;
    this.recordHomeMemento(npcId);
    rel.bond = Math.min(100, rel.bond + 5);
    if (cast.romance) rel.spark = Math.min(100, rel.spark + 7);
    this.advanceSlot();
    this.pushLog(`Brought ${cast.name} back to your ${homeMeta.name} after dinner.`);
    return {
      line: cast.romance
        ? `${cast.name}'s eyes hold yours across the candle flame before standing up with a slow smile. "Thought you'd never ask. Let's go see your ${homeMeta.name}."`
        : `${cast.name} grins and pushes the chair back. "Yeah, let's get out of the crowd — pour one more up at your ${homeMeta.name}."`,
      note: `Heading to ${homeMeta.badge} together!`,
      acceptedHome: true,
    };
  }

  /** Invites a character to come over to your 3D Home Loft (either walking in right now OR waiting there next!). */
  public inviteOverToHome(
    npcId: string,
    goNow: boolean,
    bypassGate = false
  ): { ok: boolean; refused?: boolean; line: string; note: string } {
    const cast = this.getCast(npcId);
    if (!cast) return { ok: false, line: '', note: '' };
    const lock = this.isLockedOut(npcId);
    if (lock.locked) {
      return {
        ok: false,
        refused: true,
        line: `"Your place? Not a chance. Walk away."`,
        note: `FROZEN OUT · ${lock.reason}`,
      };
    }
    const rel = this.getRel(npcId);
    const gate = this.checkGate(npcId);
    if (!bypassGate && !gate.open && rel.bond < 18) {
      return {
        ok: false,
        refused: true,
        line: gate.refusal || `"Show me ${gate.label || 'a real win'} on the bay before inviting me up to your loft."`,
        note: `LOCKED · ${gate.label || 'Build Bond 18+ first'}`,
      };
    }

    const homeMeta = this.homeTierMeta();
    rel.met = true;
    rel.bond = Math.min(100, rel.bond + 4);
    if (cast.romance) rel.spark = Math.min(100, rel.spark + 5);
    this.recordHomeMemento(npcId);

    if (goNow) {
      this.state.homeGuestId = npcId;
      this.state.scheduledHomeGuestId = null;
      this.pushLog(`Invited ${cast.name} up to your ${homeMeta.name}.`);
      this.save();
      return {
        ok: true,
        line: cast.romance
          ? `"Your ${homeMeta.name}? Lead the way — I want to see the view from your balcony."`
          : `"Let's head up to your ${homeMeta.name} — beats shouting over dock engines."`,
        note: `Heading to ${homeMeta.badge} together`,
      };
    } else {
      this.state.scheduledHomeGuestId = npcId;
      this.pushLog(`${cast.name} promised to meet you at your ${homeMeta.name} next.`);
      this.save();
      return {
        ok: true,
        line: cast.romance
          ? `"Leave your door unlocked," ${cast.name} murmurs with a warm look. "Go handle your business — I'll be upstairs at your ${homeMeta.name} waiting for you."`
          : `"Count me in. Next time you head up to your ${homeMeta.name}, I'll already be there with drinks ready."`,
        note: `WAITING AT YOUR HOME NEXT · ${homeMeta.badge}`,
      };
    }
  }

  private recordHomeMemento(npcId: string): void {
    if (!this.state.homeMementos) this.state.homeMementos = [];
    if (!this.state.homeMementos.includes(npcId)) {
      this.state.homeMementos.push(npcId);
    }
  }

  /** Promotes any scheduled houseguest into an active physical guest inside your 3D Home when you step through the door! */
  public activateScheduledHomeGuest(): { guest: CastDef | null; justArrived: boolean } {
    let justArrived = false;
    if (this.state.scheduledHomeGuestId) {
      const id = this.state.scheduledHomeGuestId;
      this.state.scheduledHomeGuestId = null;
      if (!this.isLockedOut(id).locked) {
        this.state.homeGuestId = id;
        this.recordHomeMemento(id);
        justArrived = true;
        this.save();
      }
    }
    if (this.state.homeGuestId && this.isLockedOut(this.state.homeGuestId).locked) {
      this.state.homeGuestId = null;
      this.save();
    }
    const guest = this.state.homeGuestId ? this.getCast(this.state.homeGuestId) || null : null;
    return { guest, justArrived };
  }

  public setHomeGuest(npcId: string | null): void {
    this.state.homeGuestId = npcId;
    if (npcId) this.recordHomeMemento(npcId);
    this.save();
  }

  public runHomeActivity(
    activity: 'couch' | 'drinks' | 'music' | 'balcony' | 'sleep'
  ): { msg: string; guestLine?: string; morningBeat?: StoryBeat | null; wokeAtDawn?: boolean } {
    const guest = this.state.homeGuestId ? this.getCast(this.state.homeGuestId) || null : null;
    const rel = guest ? this.getRel(guest.id) : null;
    const homeMeta = this.homeTierMeta();
    const trophyCount = (this.state.trophies || []).length;
    const rivalMementoId = guest?.romance
      ? (this.state.homeMementos || []).find(id => id !== guest.id && this.getCast(id)?.romance)
      : undefined;
    const rivalMemento = rivalMementoId ? this.getCast(rivalMementoId) : undefined;

    if (activity === 'couch') {
      this.state.energy = Math.min(100, this.state.energy + 18);
      if (guest && rel) {
        rel.bond = Math.min(100, rel.bond + 5);
        if (guest.romance) rel.spark = Math.min(100, rel.spark + 6);
        this.pushLog(`Lounged on the ${homeMeta.name} sectional with ${guest.name} (+5 Bond).`);
        this.save();
        const guestLine = rivalMemento
          ? `"Nice sectional… though whose ${rivalMemento.name} keepsake is that glowing on your shelf, #40?"`
          : homeMeta.tier >= 3
            ? `"A whole private Penthouse above Biscayne, and all those cups shining on the wall… dangerous company, #40."`
            : guest.romance
              ? `"Could stay right here in your ${homeMeta.name} watching the bay lights all night."`
              : `"Man, having your own quiet spot above Bay 7 changes everything."`;
        return {
          msg: `Lounging with ${guest.name} · Bond +5${guest.romance ? ' · Spark +6' : ''} · Energy +18%`,
          guestLine,
        };
      }
      this.save();
      return { msg: `Relaxed on your ${homeMeta.name} couch overlooking Biscayne Bay (Energy +18%).` };
    }

    if (activity === 'drinks') {
      this.state.energy = Math.min(100, this.state.energy + 20);
      if (guest && rel) {
        rel.bond = Math.min(100, rel.bond + 4);
        rel.trust = Math.min(100, rel.trust + 5);
        if (guest.romance) rel.spark = Math.min(100, rel.spark + 5);
        this.pushLog(`Poured drinks at your loft bar with ${guest.name} (+4 Bond, +5 Trust).`);
        this.save();
        const guestLine =
          this.state.slot === 'm'
            ? `"Best Cuban cafecito on Biscayne — right in your ${homeMeta.name}."`
            : trophyCount >= 2
              ? `"Cheers to ${trophyCount} trophies on the oak wall — and nobody catching #40 next heat."`
              : `"Top-shelf pour and zero paparazzi. Cheers to #40."`;
        return {
          msg: `Loft Bar Toast with ${guest.name} · Bond +4 · Trust +5`,
          guestLine,
        };
      }
      this.save();
      return { msg: `Brewed a fresh double espresso at your loft bar (Energy +20%).` };
    }

    if (activity === 'music') {
      this.state.clout += 90;
      if (guest && rel) {
        rel.bond = Math.min(100, rel.bond + 5);
        if (guest.romance) rel.spark = Math.min(100, rel.spark + 7);
        this.pushLog(`Dropped vinyl and danced with ${guest.name} in your ${homeMeta.name}.`);
        this.save();
        return {
          msg: `Living-Room Vinyl Set with ${guest.name} · Bond +5${guest.romance ? ' · Spark +7' : ''}`,
          guestLine: guest.romance
            ? `"Turn that sunset bass up — nobody watching inside ${homeMeta.name} except the bay."`
            : `"That vinyl bassline hits clean right off the glass!"`,
        };
      }
      this.save();
      return { msg: `Dropped a Miami bass vinyl on your loft turntable (+90 Clout).` };
    }

    if (activity === 'balcony') {
      if (guest && rel) {
        rel.bond = Math.min(100, rel.bond + 4);
        if (guest.romance) rel.spark = Math.min(100, rel.spark + 6);
        this.save();
        return {
          msg: `Bay Terrace Overlook with ${guest.name} · Bond +4${guest.romance ? ' · Spark +6' : ''}`,
          guestLine: rivalMemento
            ? `"Look at #40 right below us… make sure I'm the only name you bring back up here next week."`
            : `"Look at #40 floating right below your balcony… whole bay feels like ours from up here."`,
        };
      }
      this.save();
      return { msg: `Stepped out onto your private terrace above #40 and Biscayne Bay.` };
    }

    // activity === 'sleep' — Sleep through to Dawn (Day + 1)! If a guest stayed over, wake up with them at sunrise!
    this.state.day += 1;
    this.state.slot = 'm';
    this.state.pushes = {};
    this.state.energy = 100;
    const cooledHeat = (this.state.heatBars || 0) > 0;
    if (cooledHeat) this.state.heatBars = Math.max(0, (this.state.heatBars || 0) - 1);
    const heatNote = cooledHeat ? ` · Patrol Heat cooled (${this.state.heatBars}/5)` : '';
    this.enforceOverdueUltimatums();
    this.checkGateReadyTexts();
    this.checkCastArcTriggers();
    if (guest && rel) {
      rel.bond = Math.min(100, rel.bond + 7);
      if (guest.romance) {
        rel.spark = Math.min(100, rel.spark + 9);
        this.state.clout += 280;
        this.recordHomeMemento(guest.id);
        this.pushRumor(`Sunrise Whisper: ${guest.name}'s ski stayed tied below #40's Bay 7 Loft till dawn.`);
        this.pushLog(`${guest.name} stayed the night at your ${homeMeta.name} — woke up to Day ${this.state.day} sunrise!${heatNote}`);
        this.save();
        const morningBeat = rel.spark >= 20 ? this.getMorningBeat(guest.id) : null;
        return {
          msg: `Day ${this.state.day} Dawn · ${guest.name} stayed over! Energy 100% · Spark +9${heatNote}`,
          guestLine: `"Morning, sleepyhead… sunrise off your balcony looks unreal."`,
          morningBeat,
          wokeAtDawn: true,
        };
      }
      this.pushLog(`Crashed till Dawn Day ${this.state.day} — ${guest.name} brewed morning cafecito at your loft.${heatNote}`);
      this.save();
      return {
        msg: `Day ${this.state.day} Dawn · Energy 100% · ${guest.name} made morning coffee${heatNote}`,
        guestLine: `"Rise and shine, #40 — glass water out on the bay right now."`,
        wokeAtDawn: true,
      };
    }
    this.pushLog(`Slept at your ${homeMeta.name} · Day ${this.state.day} Dawn · Energy 100%.${heatNote}`);
    this.save();
    return {
      msg: `Woke up refreshed at your ${homeMeta.name} · Day ${this.state.day} Dawn (Energy 100%)${heatNote}`,
      wokeAtDawn: true,
    };
  }

  public wrenchHullAtBay7(): { ok: boolean; msg: string } {
    const wasRough = (this.state.hullCondition ?? 100) < 92 || (this.state.lossStreak ?? 0) > 0;
    this.state.hullCondition = 100;
    this.state.lossStreak = 0;
    const rory = this.getRel('rory');
    rory.bond = Math.min(100, rory.bond + 4);
    rory.trust = Math.min(100, rory.trust + 5);
    const msg = wasRough
      ? `Rory & you retuned #40's impeller and hull intake back to 100% — slump cleared! (Rory Trust +5)`
      : `Checked #40's supercharger & trim tabs with Rory — hull dialed at 100% (+4 Bond).`;
    this.pushLog(msg);
    this.save();
    return { ok: true, msg };
  }

  public buyPart(partIdx: number): { ok: boolean; msg: string } {
    const part = PARTS[partIdx];
    if (!part) return { ok: false, msg: 'Unknown Bay 7 part.' };
    if (!this.state.parts || this.state.parts.length !== PARTS.length) {
      this.state.parts = new Array(PARTS.length).fill(0);
    }
    const cur = this.state.parts[partIdx] || 0;
    if (cur >= 3) {
      return { ok: false, msg: `${part.name} is already Stage 3 Pro-spec on #40.` };
    }
    const rawPrice = part.cost[cur];
    const hasFamilyDiscount = Boolean(this.state.flags?.['perk_family_ledger']);
    const price = hasFamilyDiscount ? Math.round(rawPrice * 0.8) : rawPrice;
    if (this.state.cash < price) {
      return { ok: false, msg: `Need $${price.toLocaleString()} cash to bolt on ${part.name} Stage ${cur + 1}.` };
    }
    this.state.cash -= price;
    this.state.parts[partIdx] = cur + 1;
    this.state.clout += 120;
    const msg = `Bolted ${part.name} Stage ${cur + 1} onto #40 (-$${price.toLocaleString()}${hasFamilyDiscount ? ' · Bay 7 -20%' : ''}, +120 Clout)!`;
    this.pushLog(msg);
    this.save();
    return { ok: true, msg };
  }

  public setTune(tuneIdx: 0 | 1 | 2, val: number): void {
    if (!this.state.tune || this.state.tune.length !== 3) {
      this.state.tune = [0, 0, 0];
    }
    const clamped = Math.max(-2, Math.min(2, Math.round(val)));
    this.state.tune[tuneIdx] = clamped;
    this.save();
  }

  public payUltimatum(npcId: string, amount = 500): { ok: boolean; msg: string } {
    const cast = this.getCast(npcId);
    const active = (this.state.ultimatums || []).find(u => u.who === npcId);
    if (!active) return { ok: false, msg: 'No active ultimatum to settle.' };
    if (this.state.cash < amount) {
      return { ok: false, msg: `Need $${amount.toLocaleString()} cash to square things with ${cast?.name || npcId}.` };
    }
    this.state.cash -= amount;
    this.state.ultimatums = (this.state.ultimatums || []).filter(u => u.who !== npcId);
    const rel = this.getRel(npcId);
    rel.grudge = Math.max(0, rel.grudge - 15);
    rel.trust = Math.min(100, rel.trust + 4);
    const msg = `Squared ultimatum with ${cast?.name || npcId} (-$${amount.toLocaleString()}, Grudge -15).`;
    this.pushLog(msg);
    this.save();
    return { ok: true, msg };
  }

  public replyToInbox(
    msgId: string,
    replyId: string
  ): {
    ok: boolean;
    msg?: InboxMessage;
    reply?: InboxReplyOption;
    deltas: string[];
    chime: 'sms' | 'cash' | 'bond' | 'warn' | 'click';
    action?: InboxReplyAction;
  } {
    const msg = (this.state.inbox || []).find(m => m.id === msgId);
    if (!msg || !msg.replies?.length || msg.repliedId) {
      return { ok: false, deltas: [], chime: 'click' };
    }
    const rep = msg.replies.find(r => r.id === replyId);
    if (!rep) return { ok: false, deltas: [], chime: 'click' };

    msg.read = true;
    msg.repliedId = rep.id;
    msg.repliedLabel = rep.replyLine;
    msg.followUpLine = rep.followUp;

    const deltas: string[] = [];
    let chime: 'sms' | 'cash' | 'bond' | 'warn' | 'click' = 'sms';
    const eff = rep.effects;
    if (eff) {
      if (eff.cash) {
        this.state.cash = Math.max(0, this.state.cash + eff.cash);
        deltas.push(`${eff.cash > 0 ? '+' : '-'}$${Math.abs(eff.cash)}`);
        chime = 'cash';
      }
      if (eff.clout) {
        this.state.clout += eff.clout;
        deltas.push(`+${eff.clout} Clout`);
      }
      if (eff.energy) {
        this.state.energy = Math.max(0, Math.min(100, this.state.energy + eff.energy));
        deltas.push(`Energy ${eff.energy > 0 ? `+${eff.energy}` : eff.energy}%`);
      }
      if (eff.heat) {
        this.state.heatBars = Math.max(0, Math.min(5, (this.state.heatBars || 0) + eff.heat));
        deltas.push(`Heat ${eff.heat > 0 ? `+${eff.heat}` : eff.heat}`);
        if (eff.heat > 0) chime = 'warn';
      }
      if (eff.flag) {
        this.state.flags = this.state.flags || {};
        this.state.flags[eff.flag] = true;
      }
      const addRel = (rec: Record<string, number> | undefined, field: 'bond' | 'trust' | 'spark' | 'grudge', label: string) => {
        if (!rec) return;
        for (const [id, v] of Object.entries(rec)) {
          const r = this.getRel(id);
          r[field] = Math.max(0, Math.min(100, r[field] + v));
          const c = this.getCast(id);
          deltas.push(`${c?.name.split(' ')[0] || id} ${label} ${v > 0 ? `+${v}` : v}`);
          if (v > 0 && (field === 'bond' || field === 'spark' || field === 'trust')) chime = 'bond';
          if (field === 'grudge' && v > 0) chime = 'warn';
        }
      };
      addRel(eff.bond, 'bond', 'Bond');
      addRel(eff.trust, 'trust', 'Trust');
      addRel(eff.spark, 'spark', 'Spark');
      addRel(eff.grudge, 'grudge', 'Grudge');
    }

    if (rep.action?.type === 'advance_arc' && rep.action.arcId && rep.action.stage) {
      this.state.arcs = this.state.arcs || {};
      this.state.arcs[rep.action.arcId] = Math.max(this.state.arcs[rep.action.arcId] || 0, rep.action.stage);
    }

    this.pushLog(`Texted ${msg.fromName}: "${rep.replyLine}"${deltas.length ? ` (${deltas.join(' · ')})` : ''}`);
    this.save();
    return {
      ok: true,
      msg,
      reply: rep,
      deltas,
      chime,
      action: rep.action,
    };
  }

  private isArcStageReady(def: CastArcDef, stage: 1 | 2 | 3): boolean {
    const r = this.state.racesRun || 0;
    const w = this.state.racesWon || 0;
    const d = this.state.day || 1;
    switch (def.id) {
      case 'vale_zara':
        if (stage === 1) return r >= 1 || d >= 2;
        if (stage === 2) return r >= 2 || this.state.clout >= 3200 || d >= 2;
        return w >= 2 || r >= 3;
      case 'rory_bay7':
        if (stage === 1) return r >= 1 || this.getRel('rory').trust >= 36 || d >= 2;
        if (stage === 2) return r >= 2 || d >= 2;
        return w >= 2 || r >= 4;
      case 'marlo_lantern':
        if (stage === 1) return r >= 1 || this.getRel('marlo').bond >= 24 || d >= 2;
        if (stage === 2) return r >= 2 || this.getRel('marlo').bond >= 30 || d >= 2;
        return w >= 2 || this.getRel('marlo').spark >= 34 || d >= 3;
      case 'boyd_ledger':
        if (stage === 1) return r >= 1 || (this.state.heatBars || 0) >= 1 || d >= 2;
        if (stage === 2) return r >= 2 || d >= 3;
        return w >= 2 || r >= 4;
      case 'nico_rematch':
        if (stage === 1) return w >= 1 || r >= 2;
        if (stage === 2) return w >= 2 || r >= 3;
        return w >= 3 || r >= 5;
      case 'camille_apex':
        if (stage === 1) return r >= 1 || this.getRel('camille').bond >= 14 || d >= 2;
        if (stage === 2) return r >= 2 || this.getRel('camille').trust >= 18 || d >= 2;
        return w >= 2 || r >= 4;
      case 'dante_velvet':
        if (stage === 1) return r >= 1 || this.getRel('dante').bond >= 14 || d >= 2;
        if (stage === 2) return r >= 2 || this.state.clout >= 3000 || d >= 2;
        return w >= 2 || r >= 4;
      case 'kendra_viper':
        if (stage === 1) return r >= 1 || this.getRel('kendra').spark >= 14 || d >= 2;
        if (stage === 2) return r >= 2 || (this.state.heatBars || 0) >= 1 || d >= 3;
        return w >= 2 || r >= 4;
      case 'yanet_ledger':
        if (stage === 1) return r >= 1 || this.getRel('yanet').trust >= 16 || d >= 2;
        if (stage === 2) return r >= 2 || d >= 2;
        return w >= 2 || r >= 3 || d >= 3;
      case 'quinn_premiere':
        if (stage === 1) return r >= 1 || this.state.clout >= 2600 || d >= 2;
        if (stage === 2) return r >= 2 || this.state.clout >= 3800 || d >= 2;
        return w >= 2 || r >= 4;
      default:
        return false;
    }
  }

  public checkCastArcTriggers(): void {
    const arcs = this.state.arcs || {};
    const prompts: Record<
      string,
      Record<
        1 | 2 | 3,
        {
          fromId: string;
          tone: 'warm' | 'cold' | 'hype';
          text: string;
          goLabel: string;
          passLabel: string;
          passReply: string;
          passFollowUp: string;
        }
      >
    > = {
      vale_zara: {
        1: {
          fromId: 'vale',
          tone: 'warm',
          text: 'Zara Voss is holding a Vice Current cover slot at Haulover Sandbar — she wants gloss, I want salt spray. Pick a side?',
          goLabel: 'Head to Sandbar Cover Call',
          passLabel: 'Save me a Sunset Frame',
          passReply: 'Save me the sunset frame — finishing dock business first.',
          passFollowUp: 'Holding the roll for you at the Sandbar yacht deck. Tap Go ★ on Cover War whenever you pull up.',
        },
        2: {
          fromId: 'zara',
          tone: 'cold',
          text: 'Someone leaked half-cut proof sheets of your #40 turn at Haulover. Meet us on the lagoon to shut the rumor mill down.',
          goLabel: 'Launch Sunset Shoot',
          passLabel: 'Tell Vale keep rolling',
          passReply: 'Tell Vale keep the shutter warm — nobody stages my wake.',
          passFollowUp: 'Vale’s grinning. Come claim the Sunset Proof Sheets scene on the Sandbar.',
        },
        3: {
          fromId: 'vale',
          tone: 'hype',
          text: 'First box of Vice Current magazines just dropped by the Marina Sound Stage! Your cowl fills the cover.',
          goLabel: 'Claim Magazine Cover',
          passLabel: 'Frame one for Bay 7',
          passReply: 'Save the first print for Bay 7 — swinging by shortly!',
          passFollowUp: 'Keeping two fresh issues under the counter. Come sign proofs for your Cover Star perk.',
        },
      },
      rory_bay7: {
        1: {
          fromId: 'rory',
          tone: 'warm',
          text: 'Pulled an old roll out of your dad’s locker in Bay 7. Think I found two extra mph hiding inside the intake scoop.',
          goLabel: 'Check Blueprint in Bay 7',
          passLabel: 'Pour the cafecito',
          passReply: 'Keep that blueprint open Chief — grabbing wrench gloves.',
          passFollowUp: 'On the lathe right now under the drop light. Open Bay 7 Blueprint whenever you’re by the Basin.',
        },
        2: {
          fromId: 'rory',
          tone: 'hype',
          text: 'Bronze pump ring is on the mandrel now. Need your eye on clearances before we lock the tolerance at .003.',
          goLabel: 'Dial Tolerance Now',
          passLabel: 'Set it dead-tight',
          passReply: 'Cut it dead-tight Chief, I want instant launch.',
          passFollowUp: 'Haha my kind of answer. Swing into Bay 7 to sign off Stage II.',
        },
        3: {
          fromId: 'rory',
          tone: 'hype',
          text: 'Fourteen grand RPM steady on the water dyno. Titanium heads torqued — Bay 7 Spec #40 is waiting for you.',
          goLabel: 'Fire Bay 7 Spec Now',
          passLabel: 'See you on the hoist',
          passReply: 'Legend, Chief. On my way to claim that tune.',
          passFollowUp: 'Lanyard’s hanging on the wheel. Tap Go ★ for your +3 Tune Boost perk!',
        },
      },
      marlo_lantern: {
        1: {
          fromId: 'marlo',
          tone: 'warm',
          text: 'Lantern Slip distributors bumped pier ice and slip fees 40% overnight. Could use #40’s signature on our co-op sheet at the Basin.',
          goLabel: 'Back Marlo at Pier',
          passLabel: 'On your corner tonight',
          passReply: 'Nobody squeezes Velvet Pier while #40’s docked here.',
          passFollowUp: 'Needed to hear that, captain. Meet me on the Velvet deck anytime.',
        },
        2: {
          fromId: 'marlo',
          tone: 'warm',
          text: 'Brought calm thermos tea out to the far side of Haulover Sandbar. Come get away from dock rumors for ten minutes?',
          goLabel: 'Meet Marlo at Cove',
          passLabel: 'Save a seat in the stern',
          passReply: 'Hold a spot on the sandbar stern — rolling out soon.',
          passFollowUp: 'Sand’s warm and speakers are far away. Pull up to Haulover whenever you’re free.',
        },
        3: {
          fromId: 'marlo',
          tone: 'warm',
          text: 'Got good news from Lantern House and something brass for your kitchen counter. Meet me up at your loft?',
          goLabel: 'See Marlo at Loft',
          passLabel: 'Door’s unlocked for you',
          passReply: 'Door’s open for you, Marlo — heading up right behind you.',
          passFollowUp: 'Brought warm pastels and a Lantern Pass. Come collect upstairs.',
        },
      },
      boyd_ledger: {
        1: {
          fromId: 'boyd',
          tone: 'cold',
          text: 'Word on Stiltsville porch is #40 knows how to read shallow markers in the dark. Come pour a drink and earn a real mark.',
          goLabel: 'Meet Boyd at Stiltsville',
          passLabel: 'I run any shoal cleanly',
          passReply: 'Name the buoy marker, Boyd. #40 doesn’t scrape.',
          passFollowUp: 'Cool head. Step onto Stiltsville porch when you want real action.',
        },
        2: {
          fromId: 'boyd',
          tone: 'cold',
          text: 'Patrol cutter’s sweeping Stiltsville pilings tonight. Need a fast ski to draw their wake north cleanly.',
          goLabel: 'Run Channel Sweep',
          passLabel: 'Watch my taillight disappear',
          passReply: 'Keep dock lights dark — I’ll rattle their radar.',
          passFollowUp: 'Slick. Step onto Stiltsville deck to pick your play.',
        },
        3: {
          fromId: 'boyd',
          tone: 'warm',
          text: 'My channel attorneys stamped your registration. Come by Stiltsville backroom and cut your harbor patrol fines in half permanently.',
          goLabel: 'Claim Ghost Charter',
          passLabel: 'Cleanest paper in Miami',
          passReply: 'Appreciated, Boyd — coming across the flats now.',
          passFollowUp: 'Charter’s waiting beside a cold rum on the back felt.',
        },
      },
      nico_rematch: {
        1: {
          fromId: 'nico',
          tone: 'hype',
          text: 'Got the carbon cowl off #1 over at Basin North Slip. Come look at what separates Altamar R&D from garage builds.',
          goLabel: 'Inspect #1 with Nico',
          passLabel: 'Paint don’t win turns',
          passReply: 'Carbon’s cute, Altamar. Wait till you see Bay 7’s hull.',
          passFollowUp: 'Big talk for a yellow-plate hull. Walk over to North Slip when you’re brave.',
        },
        2: {
          fromId: 'nico',
          tone: 'hype',
          text: 'Two stopwatches sitting on the Basin start pontoon. Let’s put our Sector 2 times side-by-side.',
          goLabel: 'Line Up Stopwatch',
          passLabel: 'Zero lift through buoys',
          passReply: 'Click both watches — I’m running wide open.',
          passFollowUp: 'Right answer. Hit the start pontoon for Stage II.',
        },
        3: {
          fromId: 'nico',
          tone: 'warm',
          text: 'Meet me alone at the Champions Slip end of Main Pier. Time we settle what #40 means to Biscayne Bay.',
          goLabel: 'Meet Nico on Main Pier',
          passLabel: 'Always ready, Champion',
          passReply: 'Walking the Main Pier right now, Nico.',
          passFollowUp: 'Respect. Let’s talk face to face before Plate One.',
        },
      },
      camille_apex: {
        1: {
          fromId: 'camille',
          tone: 'warm',
          text: 'Caught your turn-three GPS trace at the Basin. Bring #40 to East Pit Canopy — I can find you five knots on exit.',
          goLabel: 'Study Telemetry w/ Camille',
          passLabel: 'Save the trace for me',
          passReply: 'Hold the tablet, Camille — grabbing water first.',
          passFollowUp: 'Waiting by East Pit Canopy. Tap Go ★ on Late Apex Protocol anytime.',
        },
        2: {
          fromId: 'camille',
          tone: 'hype',
          text: 'Southeast chop is stacking past Haulover markers. Come ride off my hip and feel how works hulls slice rollers.',
          goLabel: 'Ride Outer Cut w/ Camille',
          passLabel: 'Meet you past the buoys',
          passReply: 'Keep your throttle warm — rolling out to Haulover soon.',
          passFollowUp: 'Emerald water’s calling. Launch Late Apex II/III whenever you arrive.',
        },
        3: {
          fromId: 'camille',
          tone: 'warm',
          text: 'Got a spare factory split-transponder with #40’s name on it at Start Pier. Come claim it before my engineer notices.',
          goLabel: 'Claim Works Telemetry',
          passLabel: 'Front row is ours',
          passReply: 'On my way down Start Pier right now, Camille.',
          passFollowUp: 'Transponder’s ready — unlocks +$200 bonus purse on every podium!',
        },
      },
      dante_velvet: {
        1: {
          fromId: 'dante',
          tone: 'warm',
          text: 'Yacht brokers are asking who owns #40 on Velvet Deck. Step behind the velvet rope with me and turn heads into cash.',
          goLabel: 'Hit Velvet VIP w/ Dante',
          passLabel: 'Hold my wristband',
          passReply: 'Keep that black wristband ready — swinging by soon.',
          passFollowUp: 'Front booth stays open for you, cariño. Tap Go ★ on Velvet Rope Syndicate.',
        },
        2: {
          fromId: 'dante',
          tone: 'hype',
          text: 'Altamar’s PR crew tried buying out Gold Coast 115 before sunset. Come steal the stern cabana back with me.',
          goLabel: 'Crash Gold Coast w/ Dante',
          passLabel: 'Queue the DJ drop',
          passReply: 'Tell the DJ to save the drop — pulling up to Haulover.',
          passFollowUp: 'Bottles are iced. Launch Stage II on the Sandbar whenever you’re ready.',
        },
        3: {
          fromId: 'dante',
          tone: 'warm',
          text: 'Holding an Obsidian VIP Card for you on Stiltsville porch — comped Haulover rounds and +20% poker payout.',
          goLabel: 'Claim Obsidian VIP Pass',
          passLabel: 'Always run Miami dark',
          passReply: 'Crossing the flats to Stiltsville now, Dante.',
          passFollowUp: 'Card’s sitting beside chilled glasses on the porch.',
        },
      },
      kendra_viper: {
        1: {
          fromId: 'kendra',
          tone: 'hype',
          text: 'Want to see the dark port-channel cut Nico always lifts off on? Meet me at Midnight Launch Slip.',
          goLabel: 'Run the Cut w/ Kendra',
          passLabel: 'Save the moonlight line',
          passReply: 'Don’t start without me, Viper — on my way.',
          passFollowUp: 'Running lights off by West Pier. Tap Go ★ on Midnight Cut anytime.',
        },
        2: {
          fromId: 'kendra',
          tone: 'hype',
          text: 'Outlaw strobe drag across the Stiltsville flats tonight. Bring #40 and let’s clear the whole pot.',
          goLabel: 'Line Up Outlaw Sprint',
          passLabel: 'Kill switch ready',
          passReply: 'Keep the strobe warm — coming out to Stiltsville.',
          passFollowUp: 'Love that nerve. Launch Midnight Cut II/III when you dock.',
        },
        3: {
          fromId: 'kendra',
          tone: 'warm',
          text: 'Brought my custom titanium launch-map chip to West Launch Pier — right where Nico can watch us flash #40.',
          goLabel: 'Flash Viper Launch Map',
          passLabel: 'Zero hesitation off green',
          passReply: 'Walking to West Pier right now, Kendra.',
          passFollowUp: 'Chip unlocks +2 Tune Boost heats & $1,400 pot — let’s light him up.',
        },
      },
      yanet_ledger: {
        1: {
          fromId: 'yanet',
          tone: 'cold',
          text: 'Marina management tacked a bogus surcharge onto Bay 7. Get over to the apron — two cafecitos and red ink waiting.',
          goLabel: 'Audit Bay 7 w/ Yanet',
          passLabel: 'Save me a colada',
          passReply: 'Pour my cup, sis — walking over to Bay 7 right now.',
          passFollowUp: 'Don’t make me come drag you off Velvet Deck. Tap Go ★ on Bay 7 Books.',
        },
        2: {
          fromId: 'yanet',
          tone: 'warm',
          text: 'Parts distributors suddenly want #40’s logo on their crates. Meet me at Café Sereno to squeeze wholesale pricing.',
          goLabel: 'Close Parts Deal w/ Yanet',
          passLabel: 'Family pricing only',
          passReply: 'You’re the sharpest closer in Miami, Yanet — on my way.',
          passFollowUp: 'Binder’s open at Sereno. Launch Bay 7 Books II/III anytime.',
        },
        3: {
          fromId: 'yanet',
          tone: 'warm',
          text: 'Just picked up the stamped, debt-free Bay 7 deed! Meet me upstairs in your loft to celebrate 20% off parts forever.',
          goLabel: 'Celebrate Deed at Loft',
          passLabel: 'Bay 7 belongs to us!',
          passReply: 'Heading up to the loft right now, sis!',
          passFollowUp: 'Cafecito’s hot upstairs — come claim your permanent 20% parts discount!',
        },
      },
      quinn_premiere: {
        1: {
          fromId: 'quinn',
          tone: 'warm',
          text: 'Network wants Episode One about Nico. Give me sixty seconds on a hot mic at Basin Pier and I’ll build the whole show around #40.',
          goLabel: 'Mic Up w/ Quinn',
          passLabel: 'Keep the lens rolling',
          passReply: 'Zero scripts, pure salt — catch you on Main Pier.',
          passFollowUp: 'Crew’s waiting on the planks. Launch Biscayne Cut I/III anytime.',
        },
        2: {
          fromId: 'quinn',
          tone: 'hype',
          text: 'Four minutes of golden hour left at Haulover Sandbar and my chase-boat cinema drone is airborne. Paint the lens!',
          goLabel: 'Shoot Chase Reel',
          passLabel: 'Save me golden hour',
          passReply: 'Rolling out to the Sandbar right now, Quinn!',
          passFollowUp: 'Drone’s humming over the shallows. Tap Go ★ on Biscayne Cut II/III.',
        },
        3: {
          fromId: 'quinn',
          tone: 'hype',
          text: 'Rough cut of HOLESHOT · MIAMI #40 is projecting onto the sail at East Jetty tonight. Come take your bow!',
          goLabel: 'Watch Premiere w/ Quinn',
          passLabel: 'Save front-row deck chairs',
          passReply: 'Walking down to East Jetty right now, director.',
          passFollowUp: 'Season greenlit — claim your permanent +15% Docuseries Star clout perk!',
        },
      },
    };

    let pushed = 0;
    for (const def of CAST_ARC_DEFS) {
      if (pushed >= 2) break;
      const cur = arcs[def.id] || 0;
      if (cur >= 3) continue;
      const next = (cur + 1) as 1 | 2 | 3;
      if (!this.isArcStageReady(def, next)) continue;
      const smsId = `arc_sms_${def.id}_${next}`;
      if ((this.state.inbox || []).some(m => m.id === smsId)) continue;
      const p = prompts[def.id]?.[next];
      if (!p) continue;
      const beatId = def.stageBeats[next - 1];
      const loc = def.stageLocations[next - 1];
      this.pushInbox(p.fromId, p.text, {
        id: smsId,
        arcId: def.id,
        beatId,
        tone: p.tone,
        replies: [
          {
            id: `${smsId}_go`,
            label: p.goLabel,
            tone: 'bold',
            replyLine: p.goLabel,
            followUp: `See you there — launching ${def.title} (${next}/3).`,
            effects: { bond: { [p.fromId]: 2 }, clout: 40 },
            action: { type: 'open_beat', beatId, locationId: loc, npcId: p.fromId, arcId: def.id, stage: next },
          },
          {
            id: `${smsId}_later`,
            label: p.passLabel,
            tone: 'warm',
            replyLine: p.passReply,
            followUp: p.passFollowUp,
            effects: { trust: { [p.fromId]: 2 } },
          },
        ],
      });
      pushed += 1;
    }
  }

  public getCastArcStatuses(): Array<{
    def: CastArcDef;
    stage: number;
    total: 3;
    completed: boolean;
    perkActive: boolean;
    readyBeatId: string | null;
    readyLoc: WorldLocationId | null;
    nextTitle: string;
  }> {
    const arcs = this.state.arcs || {};
    return CAST_ARC_DEFS.map(def => {
      const stage = Math.max(0, Math.min(3, arcs[def.id] || 0));
      const completed = stage >= 3;
      const perkActive = Boolean(this.state.flags?.[def.perkId]);
      const nextIdx = stage as 0 | 1 | 2;
      let readyBeatId: string | null = null;
      let readyLoc: WorldLocationId | null = null;
      if (!completed) {
        const nextNum = (stage + 1) as 1 | 2 | 3;
        const smsId = `arc_sms_${def.id}_${nextNum}`;
        const unlocked =
          this.isArcStageReady(def, nextNum) || Boolean((this.state.inbox || []).some(m => m.id === smsId));
        if (unlocked) {
          readyBeatId = def.stageBeats[nextIdx];
          readyLoc = def.stageLocations[nextIdx];
        }
      }
      const nextBeat = !completed ? STORY_BEATS[def.stageBeats[nextIdx]] : null;
      return {
        def,
        stage,
        total: 3,
        completed,
        perkActive,
        readyBeatId,
        readyLoc,
        nextTitle: completed ? def.perkLabel : nextBeat?.title || `Stage ${stage + 1}`,
      };
    });
  }

  public getGroupHangoutStatuses(): Array<{
    def: GroupHangoutDef;
    doneToday: boolean;
    effectiveCost: number;
    canAfford: boolean;
  }> {
    const day = this.state.day || 1;
    const vip = Boolean(this.state.flags?.['perk_velvet_vip']);
    return GROUP_HANGOUT_DEFS.map(def => {
      const doneToday = Boolean(this.state.flags?.[`grp_d${day}_${def.id}`]);
      const effectiveCost = def.vipFree && vip ? 0 : def.cost;
      return {
        def,
        doneToday,
        effectiveCost,
        canAfford: this.state.cash >= effectiveCost,
      };
    });
  }

  public startGroupHangout(id: string): {
    ok: boolean;
    msg: string;
    def?: GroupHangoutDef;
    costPaid?: number;
  } {
    const def = GROUP_HANGOUT_DEFS.find(g => g.id === id);
    if (!def) return { ok: false, msg: 'Unknown crew hangout.' };
    const day = this.state.day || 1;
    const flagKey = `grp_d${day}_${def.id}`;
    if (this.state.flags?.[flagKey]) {
      return { ok: false, msg: `Already ran ${def.title} today — come back tomorrow!` };
    }
    const vip = Boolean(this.state.flags?.['perk_velvet_vip']);
    const cost = def.vipFree && vip ? 0 : def.cost;
    if (cost > 0 && this.state.cash < cost) {
      return { ok: false, msg: `Need $${cost} cash for ${def.title}.` };
    }
    if (cost > 0) this.state.cash -= cost;
    this.state.flags = this.state.flags || {};
    this.state.flags[flagKey] = true;
    if (def.id === 'bay7_colada') {
      this.state.hullCondition = 100;
      this.state.lossStreak = 0;
    }
    if (this.state.flags?.['perk_docuseries_star']) {
      this.state.clout += 90;
    }
    this.save();
    return {
      ok: true,
      msg: `Gathering ${def.castLabel} for ${def.title}!`,
      def,
      costPaid: cost,
    };
  }

  public reactToRumor(
    rumorText: string,
    stance: 'own' | 'clap' | 'cool'
  ): {
    ok: boolean;
    deltas: string[];
    chime: 'bond' | 'warn' | 'click';
    reaction?: { stance: 'own' | 'clap' | 'cool'; youLine: string; replyFrom: string; replyLine: string };
  } {
    const key = rumorText.trim();
    if (!key) return { ok: false, deltas: [], chime: 'click' };
    this.state.feedReactions = this.state.feedReactions || {};
    if (this.state.feedReactions[key]) return { ok: false, deltas: [], chime: 'click' };

    const deltas: string[] = [];
    const docMult = this.state.flags?.['perk_docuseries_star'] ? 1.15 : 1;
    let chime: 'bond' | 'warn' | 'click' = 'bond';
    let youLine = '';
    let replyFrom = 'Vale';
    let replyLine = '';

    if (stance === 'own') {
      const cg = Math.round(120 * docMult);
      this.state.clout += cg;
      const topFlameId =
        CAST_ROSTER.filter(c => c.romance)
          .sort((a, b) => this.getRel(b.id).spark - this.getRel(a.id).spark)[0]?.id || 'vale';
      const flame = this.getCast(topFlameId);
      const r = this.getRel(topFlameId);
      r.spark = Math.min(100, r.spark + 3);
      r.bond = Math.min(100, r.bond + 2);
      youLine = 'Let ’em talk — #40 owns every frame on Biscayne.';
      replyFrom = flame?.name || 'Vale';
      replyLine = 'Screenshotted that. Half the marina just hit repost.';
      deltas.push(`+${cg} Clout`, `${replyFrom} Spark +3`);
      chime = 'bond';
    } else if (stance === 'clap') {
      const cg = Math.round(150 * docMult);
      this.state.clout += cg;
      const nico = this.getRel('nico');
      nico.grudge = Math.min(100, nico.grudge + 4);
      const quinn = this.getRel('quinn');
      quinn.bond = Math.min(100, quinn.bond + 3);
      youLine = 'Tell the rumor mill to bring cash to the start buoy next time.';
      replyFrom = 'Nico';
      replyLine = 'Big caption for a privateer. See you on the inside line.';
      deltas.push(`+${cg} Clout`, 'Nico Grudge +4');
      chime = 'warn';
    } else {
      const cg = Math.round(75 * docMult);
      this.state.clout += cg;
      const hadHeat = (this.state.heatBars || 0) > 0;
      if (hadHeat) this.state.heatBars = Math.max(0, (this.state.heatBars || 0) - 1);
      this.getRel('rory').trust = Math.min(100, this.getRel('rory').trust + 3);
      this.getRel('yanet').trust = Math.min(100, this.getRel('yanet').trust + 3);
      youLine = 'Zero noise. Let the stopwatch settle everything on the bay.';
      replyFrom = 'Rory';
      replyLine = 'Smart head, kid. Keeps patrol off Bay 7 and sponsors smiling.';
      deltas.push(`+${cg} Clout`, hadHeat ? 'Heat -1' : 'Rory/Yanet Trust +3');
      chime = 'bond';
    }

    const reaction = { stance, youLine, replyFrom, replyLine };
    this.state.feedReactions[key] = reaction;
    this.pushLog(`Miami Feed (${stance.toUpperCase()}): "${youLine}" (${deltas.join(' · ')})`);
    this.save();
    return { ok: true, deltas, chime, reaction };
  }

  public checkDockDrama(ctx: {
    loc: WorldLocationId;
    companionId?: string | null;
    guestId?: string | null;
    npcsHere: string[];
    force?: boolean;
  }): { initiatorId: string; walkUp: boolean; walkLine: string; beat: StoryBeat } | null {
    const flags = (this.state.flags ||= {});
    const day = this.state.day || 1;

    // 1. Loft Jealousy — bringing someone home while another romance memento/spark lingers
    if (ctx.loc === 'home' && ctx.guestId) {
      const guest = this.getCast(ctx.guestId);
      const dramaKey = `drama_d${day}_loft_jealousy_${ctx.guestId}`;
      if (guest?.romance && !flags[dramaKey]) {
        const otherMemento = (this.state.homeMementos || []).find(
          id => id !== guest.id && Boolean(this.getCast(id)?.romance)
        );
        const otherSparkId = Object.entries(this.state.rels || {}).find(
          ([id, r]) => id !== guest.id && Boolean(this.getCast(id)?.romance) && r.spark >= 24
        )?.[0];
        const rivalId = otherMemento || otherSparkId;
        const rival = rivalId ? this.getCast(rivalId) : null;
        if (rival || ctx.force) {
          const rivalName = rival?.name || 'half the Basin paddock';
          return {
            initiatorId: guest.id,
            walkUp: false,
            walkLine: 'Hold on — whose is that?',
            beat: {
              id: `drama_loft_jealousy_${guest.id}`,
              title: `${guest.name} Notices Something`,
              eyebrow: 'LOFT CONFRONTATION · JEALOUSY',
              placeLabel: `${this.homeTierMeta().name} · Above Bay 7`,
              panels: [
                {
                  speaker: guest.id,
                  speakerName: guest.name,
                  role: guest.role,
                  caption: `${guest.name} pauses beside your oak display shelf, fingers brushing the edge of a spare helmet visor and a salt-faded laminate.`,
                  line: `"Funny," ${guest.name} murmurs, turning back toward you with half a smile. "Saw ${rivalName} checking your wake on the dock — and now I’m standing in your loft. Tell me straight: where do I actually stand?"`,
                },
              ],
              choices: [
                {
                  label: `"Right here with me, ${guest.name.split(' ')[0]} — nobody else holds that key."`,
                  tone: 'warm',
                  sub: `+${guest.name.split(' ')[0]} Spark +10 · Trust +8 · Bond +6`,
                  effects: {
                    spark: { [guest.id]: 10 },
                    trust: { [guest.id]: 8 },
                    bond: { [guest.id]: 6 },
                    flag: dramaKey,
                    rumor: `LOFT WORD: ${guest.name} and #40 closed the balcony curtains over clear terms.`,
                    log: `Loft Moment: Reassured ${guest.name} clearly (+10 Spark, +8 Trust).`,
                  },
                },
                {
                  label: `"I keep it real on the water and honest up here — one day at a time."`,
                  tone: 'honest',
                  sub: `+Trust +6 · +220 Clout · Keeps both bonds balanced`,
                  effects: {
                    trust: { [guest.id]: 6 },
                    bond: { [guest.id]: 4 },
                    clout: 220,
                    flag: dramaKey,
                    log: `Loft Talk: Kept things honest with ${guest.name} (+220 Clout).`,
                  },
                },
                {
                  label: `"Only ring I’m chasing right now is Plate One out on the bay."`,
                  tone: 'cool',
                  sub: `${guest.name.split(' ')[0]} Spark -3 · +260 Clout · Heat cools drama`,
                  effects: {
                    spark: { [guest.id]: -3 },
                    clout: 260,
                    flag: dramaKey,
                    log: `Loft Exchange: Stayed locked on Plate One with ${guest.name} (+260 Clout).`,
                  },
                },
              ],
            },
          };
        }
      }
    }

    // 2. Pier Love-Triangle — walking Basin or Sandbar with a romance companion while another romantic flame watches
    if ((ctx.loc === 'basin' || ctx.loc === 'sandbar') && ctx.companionId) {
      const comp = this.getCast(ctx.companionId);
      const dramaKey = `drama_d${day}_pier_triangle`;
      if (comp?.romance && !flags[dramaKey]) {
        const otherId = ctx.npcsHere.find(id => {
          if (id === comp.id) return false;
          const c = this.getCast(id);
          if (!c?.romance) return false;
          const r = this.getRel(id);
          return ctx.force || r.spark >= 12 || r.bond >= 14;
        });
        const other = otherId ? this.getCast(otherId) : null;
        if (other) {
          return {
            initiatorId: other.id,
            walkUp: true,
            walkLine: `Hey, #40 — hold up a second.`,
            beat: {
              id: `drama_pier_triangle_${other.id}`,
              title: 'Crossed Wakes on the Pier',
              eyebrow: 'LIVE 3D DOCK DRAMA · LOVE TRIANGLE',
              placeLabel: ctx.loc === 'sandbar' ? 'Haulover Sandbar Yacht Deck' : 'The Basin Main Pier',
              panels: [
                {
                  speaker: other.id,
                  speakerName: other.name,
                  role: other.role,
                  caption: `${other.name} cuts cleanly across the planks just as ${comp.name} laughs beside your elbow.`,
                  line: `"Whoa — slow cruise, #40," ${other.name} says, eyes flickering from your wrist straight to ${comp.name}. "Didn’t realize I was already yesterday’s heat."`,
                },
                {
                  speaker: comp.id,
                  speakerName: comp.name,
                  role: comp.role,
                  caption: `${comp.name} lifts an eyebrow, crossing arms loosely while waiting for you to call the shot.`,
                  line: `"Alright, captain — handle your deck."`,
                },
              ],
              choices: [
                {
                  label: `Back ${comp.name.split(' ')[0]}’s hand right here on the planks`,
                  tone: 'bold',
                  sub: `${comp.name.split(' ')[0]} Spark +9 · ${other.name.split(' ')[0]} Spark -4 & Grudge +3`,
                  effects: {
                    spark: { [comp.id]: 9, [other.id]: -4 },
                    bond: { [comp.id]: 6 },
                    grudge: { [other.id]: 3 },
                    clout: 240,
                    flag: dramaKey,
                    rumor: `DOCK SPARKS: ${comp.name} walked right down the pier beside #40 under ${other.name}’s stare.`,
                    log: `Pier Confrontation: Stood beside ${comp.name} against ${other.name}.`,
                  },
                },
                {
                  label: `Calm both & tell ${other.name.split(' ')[0]} "we’re talking races, step in"`,
                  tone: 'cool',
                  sub: `+Both Bond +4 · +Trust +4 · +200 Clout`,
                  effects: {
                    bond: { [comp.id]: 4, [other.id]: 4 },
                    trust: { [other.id]: 4 },
                    clout: 200,
                    flag: dramaKey,
                    log: `Pier Confrontation: Kept peace cleanly between ${comp.name} and ${other.name}.`,
                  },
                },
                {
                  label: `Flirt straight through it: "Relax — biscuits are hotter out on the bay"`,
                  tone: 'wild',
                  sub: `+320 Clout · Spark +4/+4 · Spicy Dock Whisper`,
                  effects: {
                    clout: 320,
                    spark: { [comp.id]: 4, [other.id]: 4 },
                    flag: dramaKey,
                    log: `Pier Confrontation: Owned the triangle rumor across the boardwalk (+320 Clout).`,
                  },
                },
              ],
            },
          };
        }
      }
    }

    // 3. Rival Pier Ambush — Nico or Boyd cutting across your slip on Basin
    const dramaKey = `drama_d${day}_rival_ambush`;
    if (ctx.loc === 'basin' && (this.state.racesRun >= 1 || ctx.force) && !flags[dramaKey]) {
      const nicoHere = ctx.npcsHere.includes('nico') && !this.isLockedOut('nico').locked;
      const boydHere = ctx.npcsHere.includes('boyd') && !this.isLockedOut('boyd').locked;
      const nicoTrig = nicoHere && (this.getRel('nico').grudge >= 8 || (this.state.winStreak || 0) >= 1 || this.state.racesWon >= 1 || ctx.force);
      const boydTrig = !nicoTrig && boydHere && ((this.state.heatBars || 0) >= 2 || Boolean(this.state.gates?.g2));
      const rivalId = nicoTrig ? 'nico' : boydTrig ? 'boyd' : null;
      const rival = rivalId ? this.getCast(rivalId) : null;
      if (rival) {
        const isNico = rival.id === 'nico';
        return {
          initiatorId: rival.id,
          walkUp: true,
          walkLine: isNico ? 'Hold up, #40.' : 'Minute of your time, kid.',
          beat: {
            id: `drama_rival_ambush_${rival.id}`,
            title: isNico ? 'Nico Blocks the Apron' : 'Boyd Drops a Quiet Warning',
            eyebrow: 'LIVE 3D DOCK AMBUSH',
            placeLabel: 'The Basin · Concrete Slip',
            panels: [
              {
                speaker: rival.id,
                speakerName: rival.name,
                role: rival.role,
                caption: `${rival.name} steps out from the fuel canopy straight into your lane, dock lanyard looped tight around two fingers.`,
                line: isNico
                  ? `"Everybody on Biscayne keeps saying #40 caught a fluke tailwind. Let’s see how loud your impeller sounds when nobody’s drafting for you."`
                  : `"Harbor Patrol’s sniffing slip tags since yesterday’s heat. Either you play smart with Stiltsville cover or they chain your transom."`,
              },
            ],
            choices: [
              {
                label: isNico ? `"Line #1 up on the buoys right now — no excuses."` : `"Tell patrol #40 pays zero tribute — let ’em chase."`,
                tone: 'wild',
                sub: `+360 Clout · Grudge +5 · Paddock buzz surges`,
                effects: {
                  clout: 360,
                  grudge: { [rival.id]: 5 },
                  flag: dramaKey,
                  rumor: `PIER STANDOFF: #40 went chest-to-chest with ${rival.name} under the Basin gantry!`,
                  log: `Dock Ambush: Backed down zero inches against ${rival.name} (+360 Clout).`,
                },
              },
              {
                label: isNico ? `"Keep talking — my trophy shelf’s getting heavy."` : `"Appreciated, Boyd — keep the flats quiet tonight."`,
                tone: 'cool',
                sub: `+260 Clout · Trust +5 · ${isNico ? 'Nico Bond +4' : 'Heat -1'}`,
                effects: {
                  clout: 260,
                  trust: { [rival.id]: 5 },
                  bond: { [rival.id]: 4 },
                  heat: isNico ? 0 : -1,
                  flag: dramaKey,
                  log: `Dock Ambush: Read ${rival.name} cleanly on the apron.`,
                },
              },
              {
                label: `"Out of the lane — got water to run."`,
                tone: 'honest',
                sub: `Energy +10 · Rory Trust +5 · +180 Clout`,
                effects: {
                  energy: 10,
                  clout: 180,
                  trust: { rory: 5 },
                  flag: dramaKey,
                  log: `Dock Ambush: Shrugged off ${rival.name} and saved stamina for the bay.`,
                },
              },
            ],
          },
        };
      }
    }

    return null;
  }

  public getRaceRadioLine(ctx: {
    phase: 'prestart' | 'holeshot' | 'rub' | 'white_flag' | 'finish_win' | 'finish_loss';
    rivalId?: string;
    siteName?: string;
    leadDelta?: number;
    place?: number;
  }): { from: string; line: string } {
    const rid = (ctx.rivalId || 'nico').toLowerCase();
    const roryStreak = this.state.winStreak || 0;
    const rel = this.getRel(rid);
    const cast = this.getCast(rid);
    const site = ctx.siteName || 'Biscayne Bay';

    const rivalLines: Record<
      string,
      Partial<Record<'prestart' | 'holeshot' | 'rub' | 'white_flag' | 'finish_win' | 'finish_loss', string>>
    > = {
      nico: {
        prestart:
          rel.grudge >= 15
            ? '"Stay out of my spray zone, #40 — today you eat wake."'
            : '"Show me that Bay 7 holeshot off the green flag, kid."',
        holeshot: '"Not bad off the mat — let’s see you hold it through chop!"',
        rub: '"Rubbing hulls at sixty?! Keep your elbows inside the rail, rookie!"',
        white_flag: '"White flag! Everything on the pin right here on Biscayne!"',
        finish_win: '"Damn... clean pass at the gantry. Plate One’s watching you now."',
        finish_loss: '"Altamar factory power, baby! Meet me back at the Basin for a rematch."',
      },
      camille: {
        prestart: '"European sprint rules won’t save you on open bay swells — show me precision."',
        holeshot: '"Clean launch! Let’s dance around buoy three together."',
        rub: '"Mon dieu — bold line, #40! Keep your keel clean."',
        white_flag: '"Final lap — nose to nose till the lighthouse!"',
        finish_win: '"Magnifique! Nobody slices choppy wakes faster than you."',
        finish_loss: '"Tight apex beats pure horsepower — come study my wake line tonight."',
      },
      boyd: {
        prestart: '"Book’s open across Stiltsville flats, kid — don’t lift off the trigger."',
        holeshot: '"Hot jump! Half the yacht betting rail just leaned forward."',
        rub: '"Trade fiberglass on your own nickel, #40 — keep my paint whole!"',
        white_flag: '"Money lap! Watch that inside channel wake!"',
        finish_win: '"Well I’ll be damned — paying every ticket on #40 tonight."',
        finish_loss: '"House always takes the last quarter mile, rookie. Double or nothing next time."',
      },
      dante: {
        prestart: '"Stay off my chine — I brake for zero marshals out here."',
        holeshot: '"Fast jump won’t save you when I slam inside at Turn Two!"',
        rub: '"Boom! That’s South Beach contact — hold your rail if you can!"',
        white_flag: '"One lap! Wide open throttle or step off the bay!"',
        finish_win: '"Ha! Kid’s got teeth after all — respect the hit!"',
        finish_loss: '"Ate my wake wall! Hit Bay 7 and tighten up your hull!"',
      },
      vale: {
        prestart: '"Stay wide around buoy two — I want clean frame light on our wake!"',
        holeshot: '"Ooh look at that roost off #40 — killer shot!!"',
        rub: '"Whoa, elbows up!! Keeping that close call for the magazine!"',
        white_flag: '"White flag! Give me full spray down the gantry straight!"',
        finish_win: '"P1!! Hold that fist up at the finish buoy for the camera!"',
        finish_loss: '"Beat you to the slip, hotshot — espresso on you back at Velvet Pier."',
      },
      zara: {
        prestart: '"VIP yachts are timing our split right now — keep up with platinum spec."',
        holeshot: '"Impressive launch, darling — catch me if you can."',
        rub: '"Excuse me?! Watch the satin carbon trim!"',
        white_flag: '"Final lap — front cover or runner-up, #40!"',
        finish_win: '"Ruthless speed. Meet me after trophies — headline’s yours."',
        finish_loss: '"Style beats noise every time. Better polish Bay 7’s tune."',
      },
      kendra: {
        prestart: '"Every drag tree light belongs to me — catch that trigger finger."',
        holeshot: '"Zero-zero reaction?! Who calibrated your finger?!"',
        rub: '"Watch the twin sponson wakes — tight quarter!"',
        white_flag: '"White flag sprint! Let’s see what fourteen grand RPM sounds like!"',
        finish_win: '"Cleanest tree-to-flag drive I’ve seen all season!"',
        finish_loss: '"Nobody pulls Kendra on the straights. Rematch anytime."',
      },
      marlo: {
        prestart: '"Careful out there, captain — just promise you’ll beat me back to Velvet Slip."',
        holeshot: '"Look at you fly across the glass!"',
        rub: '"Hey! Easy on my starboard gelcoat, #40!"',
        white_flag: '"Final lap across Biscayne — bring it home clean!"',
        finish_win: '"Champion of the bay! Drinks are waiting at Lantern Slip!"',
        finish_loss: '"Told you I know these shoals blindfolded — dinner’s still on though."',
      },
    };

    const spec = rivalLines[rid]?.[ctx.phase];
    const fromRival = spec && (ctx.phase === 'prestart' || ctx.phase === 'rub' || ctx.phase === 'finish_win' || ctx.phase === 'finish_loss' || Math.random() < 0.6);
    if (fromRival && spec) {
      return { from: `${(cast?.name || rid).toUpperCase()} · RADIO`, line: spec };
    }

    if (ctx.phase === 'prestart') {
      return {
        from: 'RORY · BAY 7',
        line:
          (this.state.tuneBoostRaces || 0) > 0
            ? `Bay 7 boost armed (${this.state.tuneBoostRaces} heats left) — pin it on green at ${site}!`
            : roryStreak >= 2
              ? `${roryStreak}-win streak on the transom, kid! Nail that green flag at ${site}!`
              : `Trigger clean off the tree — hug the inside buoy and breathe over the wakes!`,
      };
    }
    if (ctx.phase === 'holeshot') {
      return {
        from: 'RORY · BAY 7',
        line: 'HOLESHOT CLEAN!! #40 is hooked up like a slingshot — pin that elbow down into Turn 1!',
      };
    }
    if (ctx.phase === 'rub') {
      return {
        from: 'RORY · BAY 7',
        line: 'Paint swap!! Keep the nose light across that chop — don’t give them an inch of Apex!',
      };
    }
    if (ctx.phase === 'white_flag') {
      const leadStr =
        ctx.leadDelta !== undefined && ctx.leadDelta > 0.35
          ? `You got +${ctx.leadDelta.toFixed(1)}s breathing room — bring P1 home clean!`
          : `Dead even at the flag!! Tuck down and empty the trigger!!`;
      return { from: 'RORY · BAY 7', line: `WHITE FLAG · FINAL LAP! ${leadStr}` };
    }
    if (ctx.phase === 'finish_win') {
      return {
        from: 'RORY · BAY 7',
        line: roryStreak >= 1
          ? `P1 ON ${site.toUpperCase()}!! That’s ${roryStreak + 1} straight — Marina pier is erupting!!`
          : `CHECKERED FLAG P1!! Welcome to the front of the pack, #40!!`,
      };
    }
    return {
      from: 'RORY · BAY 7',
      line: `Flag’s down (P${ctx.place || 2}). Bring #40 back to Bay 7 — we’ll wrench her sharper for the next run.`,
    };
  }

  public consumePostRaceWorldEvent(): {
    kind: 'win' | 'podium' | 'loss';
    place: number;
    winStreak: number;
    lossStreak: number;
    newTrophy?: string;
    autoHomeUpgrade?: HomeTierMeta;
  } | null {
    const kind = this.state.pendingPostRaceWorldEvent;
    if (!kind) return null;
    this.state.pendingPostRaceWorldEvent = null;
    const upg = this.state.pendingAutoHomeUpgrade;
    this.state.pendingAutoHomeUpgrade = null;
    const place = this.state.lastRacePlace || (kind === 'win' ? 1 : kind === 'podium' ? 2 : 6);
    this.save();
    return {
      kind,
      place,
      winStreak: this.state.winStreak || 0,
      lossStreak: this.state.lossStreak || 0,
      newTrophy: kind === 'win' ? this.state.lastRaceSite || 'havasu' : undefined,
      autoHomeUpgrade: upg ? this.homeTierMeta(upg) : undefined,
    };
  }

  public recordRaceResult(
    place: number,
    isStoryRace: boolean,
    siteId = 'havasu',
    trophyKeyOverride?: string,
    rivalId?: string
  ): { purse: number; patrolFee?: number } {
    this.state.racesRun += 1;
    this.state.lastRacePlace = place;
    const trophyKey = trophyKeyOverride || siteId;
    this.state.lastRaceSite = trophyKey;
    if (!this.state.trophies) this.state.trophies = [];
    if ((this.state.tuneBoostRaces || 0) > 0) {
      this.state.tuneBoostRaces = Math.max(0, (this.state.tuneBoostRaces || 0) - 1);
    }

    if (place === 1) {
      this.state.racesWon += 1;
      this.state.winStreak = (this.state.winStreak || 0) + 1;
      this.state.lossStreak = 0;
      this.state.hullCondition = 100;
      this.state.pendingPostRaceWorldEvent = 'win';

      const isNewTrophy = !this.state.trophies.includes(trophyKey);
      if (isNewTrophy) this.state.trophies.push(trophyKey);

      const cloutMult = this.state.flags?.['perk_cover_star'] ? 1.25 : 1;
      const streakBonus = Math.min(600, (this.state.winStreak - 1) * 200);
      const winClout = Math.round((950 + streakBonus) * cloutMult);
      this.state.clout += winClout;
      this.pushRumor(
        `CHAMPION FEED: #40 dominates P1 (${this.state.winStreak > 1 ? `${this.state.winStreak}-WIN STREAK!` : 'Gold Cup mounted at Bay 7 Loft'})!`
      );
      for (const id of ['vale', 'camille', 'sienna', 'lux', 'paloma', 'chloe', 'soraya', 'zara', 'vos']) {
        const r = this.getRel(id);
        r.spark = Math.min(100, r.spark + 5);
        r.bond = Math.min(100, r.bond + 3);
      }
      const nico = this.getRel('nico');
      nico.grudge = Math.min(100, nico.grudge + 12);

      if ((this.state.ultimatums || []).length > 0) {
        const prevLen = this.state.ultimatums!.length;
        this.state.ultimatums = this.state.ultimatums!.filter(
          u => !(u.demand === 'beat' && (!rivalId || u.who === rivalId))
        );
        if (this.state.ultimatums.length < prevLen) {
          this.pushLog('Answered the water challenge — active beat ultimatum cleared!');
        }
      }

      // Earned Championship Loft Auto-Upgrade at 3 wins (Glass Loft) & 6 wins (Penthouse)!
      const totalWins = this.state.racesWon;
      if (totalWins >= 6 && (this.state.homeTier || 1) < 3) {
        this.state.homeTier = 3;
        this.state.pendingAutoHomeUpgrade = 3;
        this.pushLog('🏆 6 Race Wins! Unlocked the Plate One Championship Penthouse Suite for free!');
        this.pushInbox(
          'vale',
          'Six flags and a Penthouse Suite overlooking Biscayne Bay? Leave my door key under the espresso machine tonight.',
          {
            tone: 'warm',
            replies: [
              {
                id: 'vale_p6_loft',
                label: 'Door’s open — meet me up there',
                tone: 'warm',
                replyLine: 'Just left the Penthouse unlocked — beat you to the balcony.',
                followUp: 'Omw upstairs right now with cold champagne, champion.',
                effects: { spark: { vale: 5 }, bond: { vale: 4 } },
                action: { type: 'meet_at_loft', npcId: 'vale' },
              },
              {
                id: 'vale_p6_deck',
                label: 'Drinks at Velvet first',
                tone: 'cool',
                replyLine: 'Let Velvet Pier toast #40 first — saving the key for later.',
                followUp: 'Smart move — saving my brightest lipstick for the celebration.',
                effects: { clout: 60, bond: { vale: 3 } },
              },
            ],
          }
        );
      } else if (totalWins >= 3 && (this.state.homeTier || 1) < 2) {
        this.state.homeTier = 2;
        this.state.pendingAutoHomeUpgrade = 2;
        this.pushLog('🏆 3 Race Wins! Unlocked the South Beach Neon Glass Loft upgrade for free!');
        this.pushInbox(
          'rory',
          'Three checkered flags! Landlord handed over the Neon Glass Loft keys above Bay 7 — go mount those cups.',
          {
            tone: 'hype',
            replies: [
              {
                id: 'rory_p3_walk',
                label: 'See you on the hoist Chief',
                tone: 'bold',
                replyLine: 'Could not have touched 3 flags without Bay 7 tuning, Chief.',
                followUp: 'You earned every bolt of it, kid. Walk over when you hit the dock.',
                effects: { trust: { rory: 4 }, bond: { rory: 3 } },
                action: { type: 'walk_to_sender', npcId: 'rory', locationId: 'basin' },
              },
              {
                id: 'rory_p3_toast',
                label: 'First pour upstairs is yours',
                tone: 'warm',
                replyLine: 'First cold beer in the Neon Glass Loft has your name on it.',
                followUp: 'Be up after I scrub grease off these knuckles!',
                effects: { bond: { rory: 5 } },
              },
            ],
          }
        );
      } else if (this.state.winStreak >= 2) {
        this.pushInbox(
          'nico',
          `${this.state.winStreak} flags straight? Enjoy the Feed hype while my father pulls crates out of Altamar R&D.`,
          {
            tone: 'cold',
            replies: [
              {
                id: 'nico_stk_clap',
                label: 'Bring all that carbon to Biscayne',
                tone: 'spicy',
                replyLine: 'Send Altamar’s invoice to P2 — stock #40 takes factory hardware all week.',
                followUp: 'Save that line for Turn One, rookie. You just bought yourself a war.',
                effects: { clout: 80, grudge: { nico: 3 } },
              },
              {
                id: 'nico_stk_dock',
                label: 'Meet me on Basin Pier',
                tone: 'bold',
                replyLine: 'Stop texting from the hauler and step onto the Basin planks.',
                followUp: 'Right behind you at #1 slip.',
                effects: { clout: 40 },
                action: { type: 'walk_to_sender', npcId: 'nico', locationId: 'basin' },
              },
            ],
          }
        );
      } else if (this.state.racesWon === 1) {
        this.pushInbox(
          'vale',
          'Watched that P1 run from the marina rail — stop by Velvet Deck tonight and brag in person.',
          {
            tone: 'warm',
            replies: [
              {
                id: 'vale_w1_walk',
                label: 'Walking to Velvet Deck now',
                tone: 'warm',
                replyLine: 'Coming down Velvet Pier right now — save me the corner stool.',
                followUp: 'Right here beside the orange buoys — hurry up, champion.',
                effects: { spark: { vale: 4 }, bond: { vale: 3 } },
                action: { type: 'walk_to_sender', npcId: 'vale', locationId: 'basin' },
              },
              {
                id: 'vale_w1_loft',
                label: 'Come see my Bay 7 loft instead',
                tone: 'spicy',
                replyLine: 'Skip the crowd — come celebrate upstairs at my Bay 7 loft.',
                followUp: 'Bold move right after your first win! Wait for me upstairs.',
                effects: { spark: { vale: 6 }, bond: { vale: 4 } },
                action: { type: 'meet_at_loft', npcId: 'vale' },
              },
            ],
          }
        );
      }
    } else if (place <= 3) {
      const cloutMult = this.state.flags?.['perk_cover_star'] ? 1.25 : 1;
      this.state.winStreak = 0;
      this.state.lossStreak = 0;
      this.state.hullCondition = Math.max(82, (this.state.hullCondition ?? 100) - 8);
      this.state.pendingPostRaceWorldEvent = 'podium';
      if (!this.state.trophies.includes('podium')) this.state.trophies.push('podium');
      const podClout = Math.round(400 * cloutMult);
      this.state.clout += podClout;
      this.pushRumor(`RACE FEED: #40 battles onto the P${place} podium — crowd watching Bay 7.`);
      this.pushInbox(
        'rory',
        `Solid P${place} hardware! Swing by Bay 7 to dial trim or grab an impeller upgrade and steal P1 next heat.`,
        {
          tone: 'hype',
          replies: [
            {
              id: `rory_pod_${this.state.racesRun}`,
              label: 'Dial trim with me at Bay 7',
              tone: 'bold',
              replyLine: 'Walking to Bay 7 right now — let’s wake up the mid-range.',
              followUp: 'Propeller puller’s already on the bench. Meet me there.',
              effects: { trust: { rory: 3 } },
              action: { type: 'walk_to_sender', npcId: 'rory', locationId: 'basin' },
            },
            {
              id: `rory_pod_p1_${this.state.racesRun}`,
              label: 'Taking P1 next heat',
              tone: 'cool',
              replyLine: 'Podium was warmup — next flag belongs to #40.',
              followUp: 'That’s what I want to hear. Keep that trigger pinned.',
              effects: { clout: 40, bond: { rory: 2 } },
            },
          ],
        }
      );
    } else {
      // Visible World Consequence for Losing (P4–P10)!
      this.state.winStreak = 0;
      this.state.lossStreak = (this.state.lossStreak || 0) + 1;
      this.state.hullCondition = Math.max(42, (this.state.hullCondition ?? 100) - 34);
      this.state.pendingPostRaceWorldEvent = 'loss';
      this.state.clout = Math.max(400, this.state.clout - 180);
      this.pushRumor(
        `SLUMP FEED: #40 washed out in P${place} — Nico Altamar holding court on the Basin Pier while Bay 7 inspects hull damage.`
      );
      this.pushLog(`Tough P${place} finish (-180 Clout, Hull ${this.state.hullCondition}% — wrench #40 with Rory at Bay 7!).`);
      this.pushInbox(
        'rory',
        `P${place} rattled the intake grate down to ${this.state.hullCondition}%. Hit Bay 7 right now so we can wrench #40 back to 100%.`,
        {
          tone: 'cold',
          replies: [
            {
              id: `rory_fix_${this.state.racesRun}`,
              label: 'Walking to Bay 7 hoist now',
              tone: 'bold',
              replyLine: 'Coming to the hoist Chief — let’s inspect the wear ring.',
              followUp: 'Got the impact gun warm. Step right up to Bay 7.',
              effects: { trust: { rory: 4 } },
              action: { type: 'walk_to_sender', npcId: 'rory', locationId: 'basin' },
            },
            {
              id: `rory_fix_grit_${this.state.racesRun}`,
              label: 'Never lifting off next heat',
              tone: 'cool',
              replyLine: 'Salt wash won’t shake me — fix the intake and queue us back.',
              followUp: 'That’s my rider. Hull’ll be tight in twenty.',
              effects: { bond: { rory: 3 } },
            },
          ],
        }
      );
    }

    const basePurse = isStoryRace ? 0 : place === 1 ? 750 : place <= 3 ? 340 : 90;
    const worksBonus = !isStoryRace && place <= 3 && this.state.flags?.['perk_works_telemetry'] ? 200 : 0;
    const rawPurse = basePurse + worksBonus;
    const rawFee = rawPurse > 0 && (this.state.heatBars || 0) >= 3 ? Math.round(rawPurse * 0.25) : 0;
    const patrolFee = this.state.flags?.['perk_boyd_cover'] ? Math.round(rawFee * 0.5) : rawFee;
    const purse = Math.max(0, rawPurse - patrolFee);
    if (this.state.flags?.['perk_docuseries_star'] && place <= 3) {
      this.state.clout += place === 1 ? 140 : 60;
    }
    if (purse > 0) {
      this.state.cash += purse;
      if (place <= 3) {
        const mediaMult =
          (this.state.flags?.['perk_cover_star'] ? 1.25 : 1) *
          (this.state.flags?.['perk_docuseries_star'] ? 1.15 : 1);
        const cloutShown = Math.round((place === 1 ? 950 : 400) * mediaMult);
        this.pushLog(
          `Finished P${place} on the bay (+$${purse}${worksBonus ? ' · Works +$200' : ''}, +${cloutShown} Clout).`
        );
      }
    }
    if (patrolFee > 0) {
      this.pushLog(
        `Patrol Heat docked -$${patrolFee} citation fee from race purse (${this.state.heatBars}/5 Heat${this.state.flags?.['perk_boyd_cover'] ? ' · Boyd Cover 50% off' : ''}).`
      );
    }
    this.checkGateReadyTexts();
    this.checkCastArcTriggers();
    this.save();
    return patrolFee > 0 ? { purse, patrolFee } : { purse };
  }
}
