// HOLESHOT Next (Step 1) — Miami Story, Cast Schedule & Seam-Ready Bridge
// Drives the exact written Miami opening sequence, 4-slot Day Clock (Morning/Afternoon/Evening/Night),
// character schedules, in-world everyday dialogue, and inland story scenes without mutating src/tour/*.
// Automatically interoperates with window.TOUR_BRIDGE once the src/tour/ control seam lands.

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

export interface MapDestination {
  id: string;
  name: string;
  group: 'waterfront' | 'landing' | 'inland';
  location?: 'basin' | 'sandbar' | 'stiltsville' | 'cruise';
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

export interface StoryChoice {
  label: string;
  tone?: 'bold' | 'cool' | 'honest' | 'funny' | 'wild';
  sub?: string;
  cost?: number;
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
    sponsor?: 'vos' | 'halyard' | 'boyd';
    flag?: string;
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
  sponsor: 'vos' | 'halyard' | 'boyd' | null;
  heroOutfit: HeroOutfitId;
  // Opening progression:
  // 0 = Dawn Duel vs Nico at Basin Pier
  // 1 = Bay 7 with Rory & Yanet + Backer Offers
  // 2 = Sunday at Chela's House (Evening)
  // 3 = Midnight Hook texts (Night)
  // 4 = Season Free-Roam Open!
  openingStep: number;
  flags: Record<string, boolean>;
  rels: Record<string, RelState>;
  log: string[];
  racesWon: number;
  racesRun: number;
}

export const MAP_DESTINATIONS: readonly MapDestination[] = [
  {
    id: 'cruise_bay',
    name: 'Cruise Biscayne Bay · Free-Roam (3D)',
    group: 'waterfront',
    location: 'cruise',
    subtitle: 'Ride Miami #40 open-bay with a tandem passenger · Hit Big-Air wave ramps · Dock anywhere',
    description: 'Take #40 out onto open sunlit Biscayne Bay with a crew member riding tandem behind you, hit floating freestyle ramps, and dock live at The Basin, Haulover Sandbar, or Stiltsville.',
  },
  {
    id: 'haulover_sandbar',
    name: 'Haulover Sandbar & Party Yacht (3D)',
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
    name: 'The Basin',
    group: 'waterfront',
    location: 'basin',
    subtitle: 'Home pits, launch pier & Biscayne race course',
    walkSpot: { x: 0, z: 3.5 },
    description: 'Cantilevered concrete grandstand, flat turquoise Biscayne water, and the launch slip straight into the buoys.',
  },
  {
    id: 'bay7',
    name: 'Bay 7 Shop',
    group: 'waterfront',
    location: 'basin',
    subtitle: 'Your pit bay, wrench bench & docked Miami #40',
    walkSpot: { x: -4.2, z: -5.2 },
    description: 'Roll-up door, red toolbox with Chela’s prayer card, and your #40 Miami hull tied up right beside the concrete apron.',
  },
  {
    id: 'window',
    name: 'Café Sereno & Velvet Deck',
    group: 'waterfront',
    location: 'basin',
    subtitle: 'Colada window, sunset bar & waterfront lounge',
    walkSpot: { x: -9.8, z: -0.8 },
    description: 'Thimble cups of Cuban colada by morning, neon-lit rum cocktails and South Beach gossip after sunset.',
  },
  {
    id: 'stage',
    name: 'East Jetty Stage',
    group: 'waterfront',
    location: 'basin',
    subtitle: 'Live sets, sunset overlook & dockside mic',
    walkSpot: { x: 9.6, z: -3.2 },
    description: 'Basslines rolling across Biscayne Bay where Yoyi and Jali test tracks while yachts idle just off the pilings.',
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
    id: 'dock',
    name: 'Ride to Haulover Sandbar (3D)',
    group: 'landing',
    location: 'sandbar',
    subtitle: 'Walkable 3D Sandbar, Floating Cabanas, Tiki Bar & Superyacht Party Deck',
    walkSpot: { x: 0, z: -9.8 },
    raceSite: 'daytona',
    description: 'Drop straight into Haulover Sandbar in live 3D — wade through crystal shallows, climb aboard Gold Coast 115, and dance on the stern.',
  },
  {
    id: 'stilt',
    name: 'Ride to Stiltsville Stilt-House (3D)',
    group: 'landing',
    location: 'stiltsville',
    subtitle: 'Walkable 3D Offshore Stilt-House · Boyd’s High-Roller Table & Snook Lights',
    walkSpot: { x: 0, z: -1.6 },
    raceSite: 'bayou',
    description: 'Weathered timber pilings standing in shallow green bay water a mile offshore — climb aboard Boyd’s stilt-house deck in live 3D.',
  },
  {
    id: 'casa',
    name: "Chela's House",
    group: 'inland',
    subtitle: 'Westchester carport table · Sunday dinner & family',
    storyBeatId: 'inland_chela',
    description: 'Pale-green house under a mango tree with bougainvillea on the chain-link, black beans steaming, and zero secrets.',
  },
  {
    id: 'tower',
    name: 'The Thirty-Ninth',
    group: 'inland',
    subtitle: 'Brickell rooftop pool club · Vale, Jali & sponsors',
    storyBeatId: 'inland_tower',
    description: 'Glass-and-chrome rooftop infinity pool glowing blue thirty-nine floors above Brickell and the causeway lights.',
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
      e: { x: -10.8, z: 2.8, yaw: 1.0, zone: 'bar', zoneLabel: 'Velvet Deck' },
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
      a: { x: 4.8, z: -7.2, yaw: -0.5, zone: 'basin', zoneLabel: 'East Pit Canopy' },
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
      e: { x: -11.4, z: -4.2, yaw: 1.3, zone: 'bar', zoneLabel: 'Velvet Tide Bar' },
      n: { x: -10.6, z: -1.4, yaw: 1.2, zone: 'bar', zoneLabel: 'Velvet Tide Bar', preferDance: true },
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
    ],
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
    ],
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
    ],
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
      n: { x: 10.2, z: -4.2, yaw: -1.6, zone: 'stage', zoneLabel: 'East Sound Stage', preferDance: true },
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
    ],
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
    ],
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
    ],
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
    ],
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
    ],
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
    ],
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
    ],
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
    ],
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
    ],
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
        label: '"Bring cash. I don’t take markers." · Duel ($200)',
        tone: 'bold',
        sub: 'Extra grudge & respect on the line',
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
          grudge: { nico: 8 },
          bond: { nico: 3 },
          flag: 'mia_nico_dawn_won',
          log: 'Beat Nico in the Dawn Duel (+$400). Head to Bay 7 to review tour funding with Rory.',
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
          grudge: { nico: 4 },
          flag: 'mia_nico_owe200',
          log: 'Nico took the Dawn Duel. Head to Bay 7 to talk funding with Rory.',
        },
      },
    ],
  },
  open_bay7: {
    id: 'open_bay7',
    title: 'Who You Owe First',
    eyebrow: 'DAY 1 · AFTERNOON AT BAY 7',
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
        line: '"Racer. I read your three offers. One of them is a trap. Clause fourteen."',
      },
      {
        speaker: 'rory',
        speakerName: 'Rory Quintero',
        role: 'Crew Chief · Bay 7',
        caption: 'Rory spreads three things on the workbench: a chrome card from Vos, a parts receipt from Lourdes, and a folded napkin from Boyd.',
        line: '"Three ways to get to Doha. None of them is free. Pick who you owe."',
      },
    ],
    choices: [
      {
        label: 'Vos Capital: +$15,000 tonight · Chrome wrap · Clause 14',
        tone: 'wild',
        sub: 'Fast cash with strings attached',
        advanceSlotTo: 'e',
        markOpeningStep: 2,
        effects: {
          cash: 15000,
          sponsor: 'vos',
          flag: 'mia_vos_signed',
          log: 'Signed with Vos Capital (+$15,000, Clause 14). Chela expects you for Sunday dinner tonight.',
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
        label: 'Lourdes (Halyard): +$3,000 parts · Clean podium money',
        tone: 'honest',
        sub: 'Zero clauses, honest wrench money',
        advanceSlotTo: 'e',
        markOpeningStep: 2,
        effects: {
          cash: 3000,
          sponsor: 'halyard',
          flag: 'mia_halyard_signed',
          bond: { rory: 5 },
          trust: { rory: 6 },
          log: 'Signed clean parts deal with Lourdes (+$3,000). Head to Chela’s house for Sunday dinner.',
        },
        thenPanels: [
          {
            speaker: 'rory',
            speakerName: 'Rory Quintero',
            role: 'Crew Chief · Bay 7',
            line: '"Honest money’s slow money. I can do slow. Go eat at Chela’s — I’ll lock up the bay."',
          },
        ],
      },
      {
        label: 'Boyd: Freight all season via Teo · Owe him a favour',
        tone: 'bold',
        sub: 'Trailer carries what Boyd says on US legs',
        advanceSlotTo: 'e',
        markOpeningStep: 2,
        effects: {
          sponsor: 'boyd',
          flag: 'mia_boyd_freight',
          trust: { rory: -4 },
          bond: { boyd: 6 },
          log: 'Took Boyd’s freight deal via Teo. Rory insists on driving. Head to Chela’s house for Sunday dinner.',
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
        label: 'Dock at the Basin (+$150 appearance)',
        tone: 'cool',
        effects: { cash: 150, log: 'Logged live bay heat seat time (+$150).' },
      },
    ],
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
    sponsor: null,
    heroOutfit: 'hero-casual',
    openingStep: 0,
    flags: {},
    rels,
    log: ['Day 1 · Dawn at the Basin. Nico Altamar is waiting down at the south launch pier.'],
    racesWon: 0,
    racesRun: 0,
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
  mood?: string;
  action?: string;
  stake?: number;
  actionTitle?: string;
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
  private cityUnsubChange: (() => void) | null = null;
  private cityUnsubClose: (() => void) | null = null;
  private talkHistory = new Map<string, Array<{ r: 'me' | 'npc'; t: string }>>();

  constructor() {
    this.state = this.load();
    this.attachCityApi();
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

  public isLockedOut(npcId: string): { locked: boolean; reason?: string } {
    const api = this.getCityApi();
    const lockMap = api?.ready() && api.lockouts ? api.lockouts() : null;
    const entry = lockMap?.[npcId];
    if (entry && (entry.banned || entry.untilDay >= this.state.day)) {
      return { locked: true, reason: entry.reason || 'Cold shoulder — give them space.' };
    }
    if (this.state.flags[`lockout_${npcId}_d${this.state.day}`]) {
      return { locked: true, reason: 'Walked out on you today.' };
    }
    return { locked: false };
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
          hist: hist.slice(-6),
          rv: rel.grudge > 0 ? { g: rel.grudge, r: rel.trust } : undefined,
          race: this.state.racesRun > 0 ? { wins: this.state.racesWon } : undefined,
          caps: {
            date: cast.romance,
            race: true,
            walk: true,
            inv: cast.romance,
            neg: ['walk_out', 'spread_rumor', 'issue_ultimatum', 'defect_or_betray'],
            dem: ['beat'],
          },
        }),
      });
      if (!resp.ok) {
        return { ok: false, offline: true, say: 'Live AI chat unavailable right now — use the quick choices above.' };
      }
      const data = (await resp.json()) as {
        say?: string;
        bond?: number;
        trust?: number;
        spark?: number;
        mood?: string;
        note?: string;
        action?: string;
        stake?: number;
        actionTitle?: string;
        demand?: string;
      };
      const say = (data.say || '').trim();
      if (!say) return { ok: false, offline: true, say: 'No reply came through — try a quick choice.' };

      rel.met = true;
      if (typeof data.bond === 'number') rel.bond = Math.max(0, Math.min(100, rel.bond + data.bond));
      if (typeof data.trust === 'number') rel.trust = Math.max(0, Math.min(100, rel.trust + data.trust));
      if (cast.romance && typeof data.spark === 'number') rel.spark = Math.max(0, Math.min(100, rel.spark + data.spark));
      if (typeof data.bond === 'number' && data.bond < 0) {
        rel.grudge = Math.min(100, rel.grudge + Math.abs(data.bond) * 3);
      }
      if (data.note) this.pushLog(`${cast.name}: ${data.note}`);

      hist.push({ r: 'me', t: text }, { r: 'npc', t: say });
      if (hist.length > 8) hist.splice(0, hist.length - 8);
      this.talkHistory.set(npcId, hist);

      let walkedOut = false;
      if (data.action === 'walk_out' || data.action === 'defect_or_betray' || data.action === 'revoke_access') {
        walkedOut = true;
        this.state.flags[`lockout_${npcId}_d${this.state.day}`] = true;
        this.pushLog(`${cast.name} shut you out and walked off.`);
      } else if (data.action === 'spread_rumor') {
        this.pushLog(`Feed Blind Item: Word from ${cast.name} is spreading across the Basin.`);
      } else if (data.action === 'issue_ultimatum') {
        this.pushLog(`Ultimatum from ${cast.name}: ${data.actionTitle || data.demand || 'prove it on the water'}`);
      } else if (data.action === 'secret_invite') {
        this.pushLog(`Private Invite from ${cast.name} — find them later tonight.`);
      }
      this.save();

      return {
        ok: true,
        say,
        bond: data.bond,
        trust: data.trust,
        spark: data.spark,
        mood: data.mood,
        action: data.action,
        stake: data.stake,
        actionTitle: data.actionTitle,
        walkedOut,
      };
    } catch {
      return { ok: false, offline: true, say: 'Live AI chat offline — use the quick choices above.' };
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
        flags: { ...base.flags, ...(parsed.flags || {}) },
        rels: { ...base.rels, ...(parsed.rels || {}) },
        log: Array.isArray(parsed.log) && parsed.log.length ? parsed.log.slice(0, 24) : base.log,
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
    targetNpcId?: string;
    targetSpot?: { x: number; z: number };
    beatId?: string;
    actionLabel?: string;
  } {
    // If Claude's Phase A ultimatums are live on window.CITY.api, surface the urgent deadline first!
    const api = this.getCityApi();
    if (api?.ready() && api.ultimatums) {
      const ults = api.ultimatums();
      if (Array.isArray(ults) && ults.length > 0) {
        const u = ults[0];
        const c = this.getCast(u.who);
        const sp = c?.slots[this.state.slot] || c?.slots.m || c?.slots.e;
        return {
          label: `ULTIMATUM · ${u.label}`,
          targetNpcId: u.who,
          targetSpot: sp ? { x: sp.x, z: sp.z } : { x: 0, z: 3.5 },
          actionLabel: c ? `Face ${c.name} ★` : 'Respond ★',
        };
      }
    }

    const step = this.state.openingStep;
    if (step === 0) {
      return {
        label: 'Meet Nico at the Basin Pier · Dawn Duel',
        targetNpcId: 'nico',
        targetSpot: { x: 1.8, z: 7.4 },
        beatId: 'open_dawn',
        actionLabel: 'Talk to Nico ★',
      };
    }
    if (step === 1) {
      return {
        label: 'Meet Rory at Bay 7 · Pick Your Backer',
        targetNpcId: 'rory',
        targetSpot: { x: -3.6, z: -4.8 },
        beatId: 'open_bay7',
        actionLabel: 'Meet Rory ★',
      };
    }
    if (step === 2) {
      return {
        label: "Sunday Dinner at Chela's House",
        targetSpot: { x: -9.8, z: -0.8 },
        beatId: 'open_chela',
        actionLabel: "Go to Chela's ★",
      };
    }
    if (step === 3) {
      return {
        label: 'Check Midnight Texts · Bay 7',
        targetSpot: { x: -3.6, z: -4.8 },
        beatId: 'open_hook',
        actionLabel: 'Read Texts ★',
      };
    }
    return {
      label: `Day ${this.state.day} ${this.slotMeta().label} · Explore the Waterfront or Drop the Band`,
      targetSpot: { x: 0, z: 9.2 },
    };
  }

  /** Characters physically standing on the 3D Home Waterfront for the current Time Slot. */
  public presentOnWaterfront(): Array<{ cast: CastDef; spot: WaterfrontSpot; isObjective: boolean }> {
    const slot = this.state.slot;
    const obj = this.getObjective();
    const api = this.getCityApi();
    const cityPresentIds = api?.ready() ? new Set(api.present()) : null;
    const out: Array<{ cast: CastDef; spot: WaterfrontSpot; isObjective: boolean }> = [];

    for (const cast of CAST_ROSTER) {
      const spot = cast.slots[slot];
      if (!spot) continue;
      // When CITY.api is attached & live, prioritize who the story engine places here right now
      if (cityPresentIds && cityPresentIds.size > 0 && !cityPresentIds.has(cast.id) && obj.targetNpcId !== cast.id) {
        continue;
      }
      out.push({ cast, spot, isObjective: obj.targetNpcId === cast.id });
    }
    // If CITY.api placed cast here who weren't in default slot map, assign them their nearest landmark spot
    if (cityPresentIds && out.length < 4) {
      for (const id of cityPresentIds) {
        if (out.some(x => x.cast.id === id)) continue;
        const c = this.getCast(id);
        if (!c) continue;
        const fallbackSpot =
          c.slots.m || c.slots.a || c.slots.e || c.slots.n || { x: 0, z: 3, yaw: 0, zone: 'basin' as const, zoneLabel: 'The Basin' };
        out.push({ cast: c, spot: fallbackSpot, isObjective: obj.targetNpcId === c.id });
      }
    }
    // Guarantee the active objective NPC is ALWAYS present at their landmark spot
    if (obj.targetNpcId && !out.some(x => x.cast.id === obj.targetNpcId)) {
      const c = this.getCast(obj.targetNpcId);
      if (c) {
        const fallbackSpot =
          c.slots.m || c.slots.a || c.slots.e || c.slots.n || { x: 0, z: 3, yaw: 0, zone: 'basin' as const, zoneLabel: 'The Basin' };
        out.unshift({ cast: c, spot: fallbackSpot, isObjective: true });
      }
    }
    // Prioritize objective NPC + curated slot headliners (ensuring all new Swim Week & Curvy cast appear live in 3D!)
    const FEATURED_BY_SLOT: Record<SlotId, string[]> = {
      m: ['nico', 'rory', 'vale', 'yanet', 'kendra', 'hector', 'chloe', 'camille', 'dalia', 'soraya', 'marisa'],
      a: ['nico', 'chloe', 'soraya', 'paloma', 'zara', 'dante', 'amara', 'yanet', 'camille', 'jali', 'lux'],
      e: ['nico', 'paloma', 'chloe', 'zara', 'vos', 'kendra', 'soraya', 'dante', 'amara', 'vale', 'camille'],
      n: ['nico', 'amara', 'hector', 'vos', 'kendra', 'paloma', 'dante', 'zara', 'soraya', 'chloe', 'lux'],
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

    // Cap active simultaneous waterfront characters to 11 on phone (25k objective/focus + 12k ambient LODs)
    return out.slice(0, 11);
  }

  /** Returns an active story beat if talking to this NPC triggers one right now. */
  public storyBeatForNpc(npcId: string): StoryBeat | null {
    const obj = this.getObjective();
    if (obj.targetNpcId === npcId && obj.beatId && STORY_BEATS[obj.beatId]) {
      return STORY_BEATS[obj.beatId];
    }
    return null;
  }

  public advanceSlot(restBonus = 0): void {
    const order: SlotId[] = ['m', 'a', 'e', 'n'];
    const idx = order.indexOf(this.state.slot);
    if (idx === order.length - 1) {
      this.state.day += 1;
      this.state.slot = 'm';
      this.state.energy = Math.min(100, Math.max(80, this.state.energy + 45 + restBonus));
      this.pushLog(`Day ${this.state.day} · Dawn breaks over Biscayne Bay.`);
    } else {
      this.state.slot = order[idx + 1];
      if (restBonus > 0) this.state.energy = Math.min(100, this.state.energy + restBonus);
    }
    if (window.TOUR_BRIDGE?.advanceSlot) {
      try {
        window.TOUR_BRIDGE.advanceSlot();
      } catch {}
    }
    this.save();
  }

  public setSlot(slot: SlotId): void {
    this.state.slot = slot;
    this.save();
  }

  public buySandbarRound(presentIds: string[]): { ok: boolean; msg: string } {
    const cost = 45;
    if (this.state.cash < cost) {
      return { ok: false, msg: `Need $${cost} cash for a champagne round at the Floating Tiki Bar.` };
    }
    this.state.cash -= cost;
    this.state.energy = Math.min(100, this.state.energy + 15);
    for (const id of presentIds) {
      const r = this.getRel(id);
      r.bond += 3;
      r.spark += 5;
    }
    this.pushLog(`Bought a Haulover Tiki Bar champagne round (-$${cost}) · Spark +5 with everyone on the Sandbar!`);
    this.save();
    return {
      ok: true,
      msg: `Champagne round popped at the Floating Tiki Bar! Spark +5 with ${presentIds.length} crew · Energy +15%.`,
    };
  }

  public playStiltsvillePoker(presentIds: string[]): { ok: boolean; msg: string } {
    const wager = 150;
    if (this.state.cash < wager) {
      return { ok: false, msg: `Need $${wager} cash to cut cards at Boyd's Stiltsville high-roller table.` };
    }
    this.state.cash -= wager;
    const win = Math.random() < 0.62;
    const payout = win ? 320 : 0;
    if (win) this.state.cash += payout;
    for (const id of presentIds) {
      const r = this.getRel(id);
      r.bond = Math.min(100, r.bond + (win ? 4 : 2));
      if (id === 'boyd') r.trust = Math.min(100, r.trust + (win ? 5 : 3));
    }
    const msg = win
      ? `Pulled an Ace at Boyd's Stiltsville table! Won +$${payout - wager} net · Bond +4 with ${presentIds.length} offshore crew.`
      : `Boyd took the $${wager} pot with a quiet grin — still earned +2 Bond & +3 Trust for backing your nerve.`;
    this.pushLog(msg);
    this.save();
    return { ok: true, msg };
  }

  public awardCruiseStunt(feet: number, cash: number): void {
    this.state.cash += cash;
    this.pushLog(`Biscayne Big Air (${feet} ft off the wave ramp) · +$${cash} crowd pot!`);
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
    const msg = `Docked at ${dockLabel} with ${c.name}! Bond +4${c.romance ? ' · Spark +5' : ''}`;
    this.pushLog(msg);
    this.save();
    return msg;
  }

  public applyChoice(choice: StoryChoice): void {
    const fx = choice.effects;
    if (fx) {
      if (fx.cash) this.state.cash = Math.max(0, this.state.cash + fx.cash);
      if (fx.energy) this.state.energy = Math.max(0, Math.min(100, this.state.energy + fx.energy));
      if (fx.sponsor) this.state.sponsor = fx.sponsor;
      if (fx.flag) this.state.flags[fx.flag] = true;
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
    this.save();
  }

  public recordDialogueReply(
    npcId: string,
    reply: CastDef['replies'][number]
  ): { rel: RelState; response: string } {
    const rel = this.getRel(npcId);
    rel.met = true;
    if (reply.bond) rel.bond = Math.min(100, rel.bond + reply.bond);
    if (reply.trust) rel.trust = Math.min(100, rel.trust + reply.trust);
    if (reply.spark) rel.spark = Math.min(100, rel.spark + reply.spark);
    if (reply.cash) this.state.cash = Math.max(0, this.state.cash + reply.cash);
    if (reply.spendSlot) this.advanceSlot();
    else this.save();
    return { rel, response: reply.response };
  }

  public runHangout(npcId: string): { ok: boolean; msg: string } {
    const cast = this.getCast(npcId);
    const h = cast?.hangout;
    if (!cast || !h) return { ok: false, msg: 'No hangout available.' };
    if (h.cost && this.state.cash < h.cost) return { ok: false, msg: `Need $${h.cost} cash.` };
    if (h.energy && this.state.energy < h.energy) return { ok: false, msg: 'Low energy — rest or eat at Chela’s.' };
    if (h.cost) this.state.cash -= h.cost;
    if (h.energy) this.state.energy = Math.max(0, this.state.energy - h.energy);
    if (h.cash) this.state.cash += h.cash;
    const rel = this.getRel(npcId);
    rel.met = true;
    rel.bond = Math.min(100, rel.bond + h.bond);
    if (h.trust) rel.trust = Math.min(100, rel.trust + h.trust);
    if (h.spark) rel.spark = Math.min(100, rel.spark + h.spark);
    this.pushLog(`${h.label} (+${h.bond} Bond${h.spark ? `, +${h.spark} Spark` : ''}).`);
    this.advanceSlot();
    return { ok: true, msg: h.response };
  }

  public recordRaceResult(place: number, isStoryRace: boolean): { purse: number } {
    this.state.racesRun += 1;
    if (place === 1) this.state.racesWon += 1;
    const purse = isStoryRace ? 0 : place === 1 ? 600 : place <= 3 ? 300 : 120;
    if (purse > 0) {
      this.state.cash += purse;
      this.pushLog(`Finished P${place} on the bay (+$${purse}).`);
    }
    this.save();
    return { purse };
  }
}
