import type { CastDef } from "../types";

// 100% Real Rigged 3D glTF Cast (ZERO primitive box/cylinder characters)
export const CAST: CastDef[] = [
  {
    id: "camille",
    name: "Camille",
    pack: "tr",
    role: "Pro Rival #11 · World Champ",
    color: "#ff5a36",
    rom: true,
    racer: true,
    pitch: 1.06,
    rate: 1.02,
    home: [2.8, 3.6, -2.5],
    zone: "marina",
    defaultAct: "lookout",
    greet: "Glass out past buoy two. Think your hull can hold my wake today?",
    flirt: "Careful—keep smiling like that on my dock and I might let you draft me.",
    taunt: "Cute paint job. Still half a boat length slow out of turn three.",
    banter: [
      "Biscayne wind always turns nasty after five.",
      "Half these riders talk fast until the band drops."
    ]
  },
  {
    id: "nico",
    name: "Nico",
    pack: "tr",
    role: "Pro Rival #7 · Altamar",
    color: "#35e2f5",
    rom: true,
    racer: true,
    pitch: 0.90,
    rate: 1.04,
    home: [-5.8, -14.2, 0.45],
    zone: "pits",
    defaultAct: "wrench",
    greet: "You're late to pit row. My pump's already shimmed for the chop.",
    flirt: "Don't look at me like that in front of the whole paddock.",
    taunt: "Put cash on the buoy line or keep your ski on the trailer.",
    banter: [
      "Fresh impeller blades, fresh race gas—that's Miami.",
      "Heard Marine Patrol's running two interceptors by the causeway tonight."
    ]
  },
  {
    id: "sienna",
    name: "Sienna",
    pack: "tr",
    role: "Freestyle Stunt Rider",
    color: "#ff4fa3",
    rom: true,
    racer: true,
    pitch: 1.14,
    rate: 1.06,
    home: [9.4, -1.2, -1.2],
    zone: "stage",
    defaultAct: "lookout",
    greet: "Did you see the ramp out by the channel? I'm sending a backflip off it at sunset.",
    flirt: "Hop on the bay with me and show me if you've actually got nerve.",
    taunt: "Race lines are boring—let's see who clears the big wake ramp higher.",
    banter: [
      "Best sunset light in the city hits right off this jetty.",
      "Cameras are rolling whenever someone clears 30 feet of air."
    ]
  },
  {
    id: "mateo",
    name: "Mateo",
    pack: "tr",
    role: "Carbon Hull Fabricator",
    color: "#ffb84d",
    rom: true,
    racer: true,
    pitch: 0.94,
    rate: 0.98,
    home: [-3.8, -7.8, 0.3],
    zone: "pits",
    defaultAct: "wrench",
    greet: "Bring that ski by the bench—I can shave two tenths off your hole shot.",
    flirt: "You always smell like salt spray and race fuel. Somehow it works.",
    taunt: "I built half the hulls on this pier. Don't bet against my tuning.",
    banter: [
      "Salt water eats stock bearings alive in Miami.",
      "Carbon sponsons bite twice as hard when you lean into the apex."
    ]
  },
  {
    id: "rory",
    name: "Rory",
    pack: "tr",
    role: "Crew Chief · Pit Boss",
    color: "#ffd15c",
    rom: true,
    racer: false,
    pitch: 0.88,
    rate: 0.97,
    home: [2.4, -11.5, -0.35],
    zone: "pits",
    defaultAct: "wrench",
    greet: "Engine's warm, fuel's topped. Your ski's floating in slip one whenever you're ready.",
    flirt: "Fifteen percent of the purse, hundred percent of my attention. Don't waste it.",
    taunt: "Don't bring my hull back cracked off the sandbar.",
    banter: [
      "Check the tide before you cut inside buoy four.",
      "Keep your head cool if the blue lights light up tonight."
    ]
  },
  {
    id: "vale",
    name: "Vale",
    pack: "mia",
    role: "Miami Model · 1.6M Reach",
    color: "#ff6fa3",
    rom: true,
    racer: false,
    pitch: 1.10,
    rate: 1.0,
    home: [-9.2, -1.8, 1.45],
    zone: "bar",
    defaultAct: "bar",
    greet: "Everyone in Brickell is watching the bay tonight. Buy me a drink before you vanish.",
    flirt: "Tell me you're taking me out to the sandbar after the crowd clears.",
    taunt: "Don't get water on the lenses—win something worth posting.",
    banter: [
      "Neon hits the water just right from this bar deck.",
      "Half the yachts out there belong to people who owe Boyd money."
    ]
  },
  {
    id: "dalia",
    name: "Renata",
    pack: "mia",
    role: "Pro Sports Physio · Key Biscayne",
    color: "#4de3c1",
    rom: true,
    racer: false,
    pitch: 1.02,
    rate: 0.98,
    home: [-9.8, 2.4, 0.9],
    zone: "bar",
    defaultAct: "bar",
    greet: "Your shoulders look tight from fighting chop. Sit down and breathe for five minutes.",
    flirt: "You're reckless on the water. Good thing I know how to patch you up.",
    taunt: "Land one more crooked jump and I'm benching you myself.",
    banter: [
      "People forget how brutal rough-water landings are on your knees.",
      "Best breeze on the bay hits right past the palm rail."
    ]
  },
  {
    id: "jali",
    name: "Jali",
    pack: "mia",
    role: "DJ & Producer · The Thirty-Ninth",
    color: "#a86bff",
    rom: true,
    racer: false,
    pitch: 1.08,
    rate: 1.03,
    home: [9.8, -5.0, -1.7],
    zone: "stage",
    defaultAct: "stage",
    greet: "Yo—hear how the bass bounces straight across the slips? Pull up to the mic.",
    flirt: "Stay by the booth after the set. I saved a track just for you.",
    taunt: "Hit the throttle past the jetty so I can sample that supercharger whine.",
    banter: [
      "Subwoofers on a wooden pier hit different at night.",
      "Lux is about to pull up and shut down the whole waterfront."
    ]
  },
  {
    id: "lux",
    name: "Lux",
    pack: "tr",
    role: "Pop-Rap Headliner · Hialeah",
    color: "#ff4fa3",
    rom: true,
    racer: false,
    pitch: 1.12,
    rate: 1.04,
    home: [10.4, -3.4, -1.9],
    zone: "stage",
    defaultAct: "stage",
    greet: "Look who finally showed up. Whole bay's lit up tonight—let's make a scene.",
    flirt: "Win the bay circuit and maybe I'll ride behind you out to the sandbar.",
    taunt: "Make some noise out there or I'm giving your VIP table to Nico.",
    banter: [
      "Miami nights don't start till the neon reflects on the bay.",
      "Everybody's got a camera out—give 'em a show."
    ]
  },
  {
    id: "quinn",
    name: "Quinn",
    pack: "tr",
    role: "Wake Line Docuseries Director",
    color: "#69c8ff",
    rom: true,
    racer: false,
    pitch: 1.04,
    rate: 1.01,
    home: [-2.8, 5.2, 0.3],
    zone: "marina",
    defaultAct: "lookout",
    greet: "Good—don't look at the lens. Give me one honest line about Camille before you launch.",
    flirt: "Off the record? You're easily the most dangerous story on this pier.",
    taunt: "Rivalry sells episodes. Go buzz Nico's bow on lap one.",
    banter: [
      "Golden hour off Biscayne makes every shot look like a movie.",
      "Keep the drama loud—my edit bay loves a good feud."
    ]
  },
  {
    id: "boyd",
    name: "Boyd",
    pack: "mia",
    role: "The Book · Midnight Bay Runs",
    color: "#ff495c",
    rom: false,
    racer: false,
    underworld: true,
    pitch: 0.78,
    rate: 0.94,
    home: [-11.0, -5.8, 1.3],
    zone: "bar",
    defaultAct: "bar",
    greet: "Three waterproof drops waiting out by the causeway. Fast ski, no questions, $4,500 cash.",
    flirt: "Save the charm for the barflies. We talk envelopes.",
    taunt: "Marine Patrol spots you, don't lead 'em back to my slip.",
    banter: [
      "Patrol boats can't cut tight through the causeway pylons.",
      "Clean money buys parts. Fast money buys the whole marina."
    ]
  },
  {
    id: "hap",
    name: "Hap",
    pack: "mia",
    role: "Old-School Offshore Legend",
    color: "#7dd3fc",
    rom: false,
    racer: false,
    underworld: true,
    pitch: 0.80,
    rate: 0.92,
    home: [148, 128, -2.2], // Out on the Sandbar Party Island!
    zone: "sandbar",
    defaultAct: "lookout",
    greet: "You actually made it out to the sandbar. Best spot in Biscayne to lose blue lights and read the tide.",
    flirt: "Haha, save it kid—I'm here for the salt air and quiet water.",
    taunt: "Lean your weight into the trough, not the crest. You'll pick up five knots.",
    banter: [
      "Water's waist-deep right here—patrol cruisers can't follow you onto the shoal.",
      "Ran this channel before half these kids were born."
    ]
  }
];
