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
  },
  // ── 6 NEWLY ACTIVATED RIGGED 3D MIAMI CAST (STAR ISLAND, STILTSVILLE, LIGHTHOUSE & MARINA) ──
  {
    id: "marlo",
    name: "Marlo",
    pack: "mia",
    role: "Your Ex · First Officer, The Lantern",
    color: "#ff5c8a",
    rom: true,
    racer: false,
    ex: true,
    pitch: 1.03,
    rate: 0.99,
    home: [88.6, 135.8, -0.55], // Aboard The Lantern Mega-Yacht off Star Island!
    zone: "yacht",
    defaultAct: "lookout",
    greet: "Copy. You still pull into a yacht slip way too hot. Don't tell me you came out to Star Island just for the view.",
    flirt: "Don't start with that voice. Your old helmet sticker is still under my chart table—don't make me regret keeping it.",
    taunt: "You asked me to trade my ticket for a broken season. Show me you're actually winning this time.",
    banter: [
      "Charter guests leave half-drunk champagne and full confessions on this aft deck.",
      "Boyd's people come aboard after midnight. Keep your head down if you stay late."
    ],
    quickPrompts: [
      { label: "⚓ Unfinished Business", line: "You kept my helmet sticker under your chart table. Tell me we're actually done.", style: "rom" },
      { label: "🥂 Aft Deck Champagne", line: "Clock out for twenty minutes. Pour two glasses by the Jacuzzi and forget the guest log.", style: "hot" }
    ]
  },
  {
    id: "nour",
    name: "Nour",
    pack: "tr",
    role: "Pro Tour Live Host · Off-Air Trouble",
    color: "#f472b6",
    rom: true,
    racer: false,
    pitch: 1.09,
    rate: 1.05,
    home: [4.8, 5.8, -2.35], // Bayfront Marina Promenade (also meets you at Cape Florida Overlook!)
    zone: "marina",
    defaultAct: "lookout",
    greet: "Mic's off, trouble. You looked dangerous out past the gantry—want to tell me the version I can't put on air?",
    flirt: "Yeah, nah—keep leaning in like that while the cameras are down and I'm blowing off the late rundown.",
    taunt: "Give me a real headline on the water or I'm giving Camille the whole cold open.",
    banter: [
      "I call every moto back in my hotel room after midnight—yours are the ones worth watching.",
      "Free freight is the most expensive favour on this tour. Don't ask me how I know."
    ],
    quickPrompts: [
      { label: "🎙 Off-Air Confession", line: "Turn the belt pack off. Tell me what you really think when the red light dies.", style: "rom" },
      { label: "🌙 Lighthouse Escape", line: "Ditch the broadcast truck with me—let's run out to Cape Florida Overlook before midnight.", style: "hot" }
    ]
  },
  {
    id: "ari",
    name: "Ari",
    pack: "mia",
    role: "Virginia Key Bay Scientist · Reef Guard",
    color: "#2dd4bf",
    rom: true,
    racer: false,
    pitch: 0.96,
    rate: 1.0,
    home: [172.0, 248.5, 0.45], // Cape Florida Lighthouse Headland!
    zone: "lighthouse",
    defaultAct: "lookout",
    greet: "Honestly? Every time I hear a supercharger whine near this seagrass bed I want to revoke y'all's permits. Why'd you dock here?",
    flirt: "Don't try to charm your way out of a reef violation—it's annoying how close it is to working.",
    taunt: "Cut your throttle fifty yards earlier next time. Biscuit and Lupe feed right past that shoal.",
    banter: [
      "Best view of Miami's whole neon skyline is right off this lighthouse pier.",
      "Most racers never stop long enough to hear the water when the engines die."
    ],
    quickPrompts: [
      { label: "🌊 Prove Me Wrong", line: "Engine's off. Show me this reef at sunset—I'm actually listening tonight.", style: "rom" },
      { label: "🔥 Enemies to Heat", line: "You glare at me like you want to throw me off the pier—or pull me closer.", style: "hot" }
    ]
  },
  {
    id: "yoyi",
    name: "Yoyi",
    pack: "mia",
    role: "Hialeah Beatmaker · River Yard Studio",
    color: "#c084fc",
    rom: true,
    racer: false,
    pitch: 1.01,
    rate: 1.04,
    home: [8.4, -7.8, -1.15], // East Sound Stage VIP back-deck
    zone: "stage",
    defaultAct: "stage",
    greet: "Pez! Wait—run that back, did you just walk up looking like you own half of Biscayne? I saved a new bassline for you.",
    flirt: "Stop looking at me like that or I'm gonna double-text you at 2 a.m. and pretend I didn't.",
    taunt: "Win me enough purse to get Boyd's $41K shadow off my studio door, yeah?",
    banter: [
      "I still got every voice memo you sent since we were fourteen. Don't make me play 'em on Jali's subs.",
      "Lux's first big hook? My four bars in a hot container studio off the river."
    ],
    quickPrompts: [
      { label: "🎧 Late-Night Studio", line: "After this crowd clears, let's disappear to the dock and play what you wouldn't send me.", style: "rom" },
      { label: "💸 Clear Boyd's Debt", line: "Tell me the real number Boyd's holding over your studio—I'll race for it tonight.", style: "hot" }
    ]
  },
  {
    id: "marisa",
    name: "Marisa",
    pack: "tr",
    role: "Northwake Factory Team Principal",
    color: "#fbbf24",
    rom: false,
    racer: true,
    pitch: 0.97,
    rate: 1.01,
    home: [6.4, -14.2, -0.55], // Bayfront Pit Row Factory Tent
    zone: "pits",
    defaultAct: "wrench",
    greet: "Two tenths off apex speed in sector two. Impress my stopwatch and we can discuss a factory wildcard bonus.",
    flirt: "Save charm for the VIP lounge. Numbers are the only language I speak.",
    taunt: "Camille delivers titles. You deliver headlines. Let's see which holds up in rough chop.",
    banter: [
      "I read water like Finnish gravel notes—every swell has a line.",
      "Two seasons without a championship and the Northwake board clears the paddock."
    ],
    quickPrompts: [
      { label: "🏁 Factory Trial", line: "Put $2,500 on the stopwatch—let's run a grudge heat right now and see my numbers.", style: "hot" },
      { label: "🔎 Ask About Camille", line: "Everyone sees Camille favoring her back off the ski. How long before you need a new #1?", style: "go" }
    ]
  },
  {
    id: "teo",
    name: "Teo",
    pack: "tr",
    role: "Port Fixer · Boyd's Shadow Routes",
    color: "#fb7185",
    rom: false,
    racer: false,
    underworld: true,
    pitch: 0.83,
    rate: 0.95,
    home: [-153.2, 166.5, 2.35], // Stiltsville Velvet Reef Boardwalk!
    zone: "stiltsville",
    defaultAct: "bar",
    greet: "Ah, my friend. Few riders find the Stiltsville boardwalk without scraping a piling. Care for rum—or a very profitable evening?",
    flirt: "Flattering, my friend, truly. But tonight let us discuss paperwork and fast hulls.",
    taunt: "Boyd grows careless. Soon his routes will need a rider with cleaner nerves.",
    banter: [
      "Out on these wooden pilings, Marine Patrol cruisers sit three feet too deep to follow.",
      "Paperwork is like Miami weather—quiet until it swallows your boat."
    ],
    quickPrompts: [
      { label: "💼 Shadow Bay Run", line: "Skip Boyd. Give me your highest-paying midnight bay run tonight.", style: "hot" },
      { label: "🎲 Reef High Stakes", line: "Tell me who's really on Marlo's guest log aboard The Lantern.", style: "go" }
    ]
  }
];
