// Side Hustle City's photographs: what each one shows, and the making and keeping of them.
//
// The city's places and people were drawn in code (src/city/art.js). This gives each of them a photograph instead. The
// pictures are made by an image model through Netlify's AI Gateway, which supplies the credentials, so there is no key in
// this repo. The scheduled fill or a player's screen requests a picture, which is kept in Netlify Blobs and from then
// on served like any other image. The drawn art stays as the fallback for anything not made yet.
//
// Guard rails, because making a picture spends the site owner's credits:
// - only the pictures listed in CATALOG can be made, and each is made once: the list is the whole bill
// - a lock stops two visitors paying for the same picture at the same moment
// - the making runs in a background function, which may take minutes, so a slow picture is never paid for and then lost
//   to a time limit
// - a picture that fails three times is left alone for a week, so a broken prompt cannot be retried forever
// - HS_ART=off stops all making; pictures already kept are still served
// - no more than HS_ART_DAILY new pictures a day (150 unless set; 0 for no limit)
//
// Both functions (art.mts serves, artmake.mts makes) and the test (tests/art-old.mjs) use this file. The store and the image
// model are passed in, so the logic runs in the test without Netlify or the network. The machinery (artMachine, below) takes
// its configuration as an argument, so the tour (tourart.mts) runs the same locks, strikes and daily count on its own
// catalog and store.
import { createHash } from "node:crypto";
import { GoogleGenAI, Modality, type GenerateContentParameters, type GenerateContentResponse } from "@google/genai";
// The story scenes, one picture each, written out by build.mjs from src/city/lines/*.json (see SCENES below).
import SCENES from "./scenes.json" with { type: "json" };
import {vegasText} from '../../src/vegas/edition.mjs';

// from: the picture this one is made from (an edit of it). refs: more pictures given to the model alongside it, so a scene
// can show the people of the city as they look in their own portraits. The rest is the tour's (tourart.mts): 3:4, imgs
// (reference renders read from files, for an anchor), lazy (made only when a player asks, never by the fill) and the
// catalog file the picture belongs to (c).
export type Spec = { ar: "16:9" | "1:1" | "3:4"; p: string; from?: string; refs?: string[]; imgs?: string[]; lazy?: boolean; c?: string };

// ---- how every picture should look ----
const LOOK = "A photorealistic documentary photograph that could pass for a real photo taken on location: full-frame camera, 28mm lens, eye level, natural available light, true-to-life color, deep shadows, fine film grain. Not a render and not an illustration.";
const WORLD = "Present-day greater Las Vegas, Nevada: a working city beyond the casino postcards, with dry desert light, stucco, sun-faded signs and mountains on the horizon.";
const RULES = "Wide 16:9 frame with the subject across the middle. No people close to the camera and nobody recognizable: at most small, distant figures. No brand names, logos, license plates or watermarks, and no readable text other than a sign named here.";
const PLOOK = "A photorealistic editorial casting portrait of an invented adult character from a lakeside neo-noir ensemble. Not a real person or celebrity lookalike. Give this character screen presence: flattering soft side light with a catchlight in each eye, intentional grooming that suits their work, a relaxed three-quarter turn and a specific, expressive gaze. Retain their individual features, age, skin texture, and build; no airbrushing, generic model face or plastic skin. Full-frame camera, 85mm at f/2, gentle highlight rolloff and fine film grain.";
const PRULES = "Square head-and-shoulders frame, eyes about two fifths of the way down, both shoulders inside the frame. No hands, text, logos, name tags or watermarks.";

const place = (what: string, light: string): Spec => ({ ar: "16:9", p: `${LOOK} ${WORLD} ${what} ${light} ${RULES}` });
// The same place seen again: later in the day, or with something going on. Made by editing the first picture, so the room,
// the street and the camera stay where they were.
const again = (from: string, change: string): Spec => ({ ar: "16:9", from, p: `Edit this photograph. Keep the same place, the same camera position and framing, and every fixed thing exactly where it is. ${change} Keep it photorealistic, like a second photo taken from the same spot. ${RULES}` });

const PLACES: Record<string, Spec> = {
  "vesper-night": place("Inside a restored lakeside supper club called Vesper Pier. A small brass-edged stage and burgundy velvet curtains, Art Deco fixtures, warm table lights, a worn mahogany bar with a brass bell, and broad windows over dark water. No people; a quiet room with a rich history.", "Warm amber practicals on the tables and cool blue reflections at the windows."),
  "vesper-day": again("vesper-night", "The club is closed in the daytime. Daylight off the lake reflects in the windows. The stage lights are off and there are no customers."),
  // home: the studio bare, the studio once there is furniture in it, the one-bedroom, the house on the lake
  "home0-day": place("Inside a cheap studio apartment above a laundromat: a bare mattress with a rumpled gray blanket on a scuffed wooden floor, two plastic milk crates used as a table with a takeout box on top, a duffel bag, an old cast-iron radiator under a tall window with bent blinds, stained plaster walls and a bare bulb on a cord. Through the window, flat rooftops and power lines.", "Late-morning sun slants through the blinds and stripes the floor."),
  "home0-night": again("home0-day", "Make it night: the bare bulb is on and warm, orange streetlight comes through the blinds, and the rooftops outside are dark with a few lit windows. No neon signs, shop signs or lettering of any kind are visible outside."),
  "home0f-day": again("home0-day", "The tenant has made some money. Replace the mattress on the floor with a real bed on a simple wooden frame with a blue blanket, and add a small flat television on a low stand, a white refrigerator in the corner and a floor lamp. The radiator, window, walls and floor stay as they are."),
  "home0f-night": again("home0f-day", "Make it night: the floor lamp is on and warm, the television glows blue, orange streetlight comes through the blinds, and the rooftops outside are dark with a few lit windows."),
  "home1-day": place("Inside a modest one-bedroom apartment over a corner store: a worn burgundy sofa, a low coffee table, a patterned rug, a tall potted plant, a bookshelf, and a big window that looks down on a fenced asphalt basketball court across the street. Clean and lived in, nothing fancy.", "Soft afternoon light fills the room."),
  "home1-night": again("home1-day", "Make it night: a table lamp is on and warm, and the window shows the court below under one floodlight and dark buildings with a few lit windows."),
  "home2-day": place("The view from the covered back deck of a small lake house: two wooden deck chairs, a railing, steps down to a private wooden dock running out into calm blue water, a jet ski under a gray cover tied beside the dock, and low brown hills on the far shore under a big sky.", "Bright, clear midday sun."),
  "home2-night": again("home2-day", "Make it night: a full moon over the hills lays a path of light on black water, one warm deck light is on, and a small lamp burns at the end of the dock."),

  "diner-day": place("Inside a small old American diner called Lucky's: a long counter with a row of red vinyl stools on chrome posts, a pass-through window to the grill, a glass pie case, two coffee pots on a burner, a black-and-white checkerboard floor, booths along big front windows, and a red neon sign on the wall behind the counter that reads LUCKY'S.", "Bright morning sun pours in through the front windows."),
  "diner-night": again("diner-day", "Make it night: the front windows are black with a few street lights in them, warm pendant lamps glow over the counter, and the red neon sign lights the wall."),

  "court-day": place("An outdoor public basketball court in a city neighborhood: cracked asphalt with faded painted lines, a steel pole and backboard with a chain net, a tall chain-link fence, a bench, and low stucco apartment blocks and power lines behind.", "Hard afternoon sun and short shadows."),
  "court-night": again("court-day", "Make it night: one tall floodlight throws a hard pool of light on the empty court, the apartment windows behind are lit, and the sky is black."),
  "court-party": again("court-night", "A block party has taken over the court: strings of warm bulbs run across the fence, a pickup truck with big speakers on its bed is parked at the edge, smoke rises from a barrel grill, and a crowd dances and stands around, seen from behind and from a distance so that no face can be made out."),

  // the bar is seen open at night first; by day it is shut
  "bar-night": place("Inside a dark neighborhood dive bar called the Low End: a long scarred wooden bar with worn stools, shelves of bottles lit from below, an old jukebox glowing in the corner, a pool table at the back, red vinyl booths, and a pink neon sign on the wall that reads THE LOW END. That is the only sign or lettering in the room: the other walls hold unlettered framed photographs, with no other neon, posters or notices.", "Nearly empty, with a few regulars far at the back seen from behind. Moody and hazy, lit only by neon and a few warm lamps."),
  "bar-day": again("bar-night", "It is the middle of the day and the bar is shut: the neon and the lamps are off, the same round bar stools stand upside down on the bar top, a mop and bucket are on the floor, and hard daylight comes in through the propped-open front door with fine dust motes drifting in the beam of light, and no smoke, steam or mist. Nobody is there."),

  "pawn-day": place("Inside a cramped pawn shop called Gold Line Pawn: glass display counters full of watches and gold jewelry, electric guitars hanging in a row on the wall, shelves of power tools and old stereos, a brass scale and a jeweler's loupe on the counter, a barred service window with plain glass and no lettering on it, and gold lettering on the back wall that reads GOLD LINE PAWN.", "Fluorescent tubes overhead and daylight from a barred front window."),
  "pawn-night": again("pawn-day", "Make it night, after closing: the overhead lights are off, one desk lamp and a small security monitor glow behind the counter, steel shutters are down over the front window, and the display cases are dark."),

  "garage-day": place("Inside a small marine repair garage called Tommy's: three bays with the roll-up doors open to bright daylight, a modern three-seat sit-down personal watercraft, long and sleek with a plain unmarked white hull, a padded seat and handlebars, its engine hatch open, up on a work stand in the middle bay, red tool chests, a cluttered workbench, a steel water test tank, an oil-stained concrete floor, and a hand-painted sign on the back wall that reads TOMMY'S.", "Daylight floods in through the open doors."),
  "garage-night": again("garage-day", "Make it night, after closing: the roll-up doors are shut, one fluorescent tube over the workbench is on, and the rest of the shop is in shadow."),

  // the docks are seen at night first, when they are working; by day they are empty
  "docks-night": place("A small freight dock at night: stacked steel shipping containers in faded colors, a yellow gantry crane, a corrugated cold-storage warehouse on the pier, wooden pilings, wet concrete, coiled rope and black water. There are no signs, posts with signs, stencilled numbers or lettering anywhere: plain unmarked containers and walls. Empty and a little menacing.", "Sodium lamps glow orange in a light fog."),
  "docks-day": again("docks-night", "Make it the middle of the day: flat hard sunlight, heat haze over the concrete, the lamps off, the water gray-green, and nobody around."),

  "gym-day": place("Inside an old boxing gym called the Iron Den: a ring with red and white ropes, heavy bags hanging on chains, a speed bag, cracked mirrors, a rack of gloves, worn mats, and brick walls with big hand-painted letters that read IRON DEN.", "Dusty daylight from high windows and a few fluorescent tubes."),
  "gym-night": again("gym-day", "Make it night: the high windows are black and the room is lit by fluorescent tubes, hard and a little green."),
  "gym-fight": place("The basement of a boxing gym on fight night: a boxing ring under one hard overhead light, a packed crowd in shadow pressed around it and seen from behind so that no face can be made out, hands in the air, haze hanging in the light. The ring is empty between bouts.", "Everything outside the ring light falls off into darkness."),

  "lake-day": place("A concrete boat launch ramp on a wide lake: a floating dock beside the ramp, an old unbadged pickup truck backed straight down the ramp with an empty jet ski trailer hitched in line behind it, its wheels at the water's edge, a line of orange racing buoys laid out across the water, low brown hills on the far shore and a big sky. There are no signs or lettering anywhere.", "Bright, clear late-morning sun and glitter on the water."),
  "lake-night": again("lake-day", "Make it night: moonlight on calm black water, one lamp on a pole at the top of the ramp, the truck gone, nobody there."),
  "lake-race": again("lake-day", "It is race day: pop-up canopy tents in bright colors line the shore, strings of pennant flags run between poles, jet skis sit on stands at the waterline, a checkered flag hangs from a pole, more buoys mark out a course, and a crowd watches from the shore, small and distant."),
  // places off the map, where dates and missions happen (SETS in src/city/cut.js)
  "pier-night": place("A long wooden fishing pier running out over dark water from a waterfront city: worn planks, a wooden railing, a few empty benches, and strings of warm bulbs on posts along the rail, with the city's lights across the water.", "Late evening, lit by the string lights and a low moon."),
  "rest-night": place("Inside a small family-run restaurant called Marisol's: a handful of tables with white cloths and candles in glass, a wine rack on a brick wall, a big front window onto a quiet street, and a small painted sign above the kitchen door that reads MARISOL'S.", "Evening, lit warm by candles and a few pendant lamps."),
  "truck-night": place("A white food truck with a red awning parked at a city curb, its serving window lit up, strings of bulbs running from the truck to a lamp post, two folding tables with plastic chairs on the sidewalk, and a sandwich board with no writing on it.", "Night, lit by the truck's window and the string lights."),
  "roof-night": place("The flat tar roof of an old apartment building: a low brick parapet, a wooden water tower, two folding chairs and a cooler, a string of bulbs, and the lit windows of the city spreading out below toward the water.", "Night, clear, a few stars."),
  "river-night": place("A wide, slow river under a steel railroad truss bridge: dark water with a long pale wake curving across it, concrete bridge piers, overgrown banks and a few distant lights.", "Night, moonlight on the water and one work light under the bridge."),
  "county-day": place("Inside a county jail holding cell: pale painted cinderblock walls, a steel bench bolted to the wall, a heavy barred door, and a scuffed concrete floor. Empty.", "Hard fluorescent light from a caged fixture."),
  "boat-night": place("Inside the cabin of an old wooden houseboat: wood-paneled walls, two round portholes, a narrow cot made up tight, a fold-down table with a desk lamp, a steel medical cabinet and a first-aid kit, a kettle on a two-burner stove, and books stacked everywhere.", "Night, lit by the lamp, with dark water outside the portholes."),
  "office-day": place("A worn city police squad room: rows of metal desks with old computer monitors, stacks of case folders, a coffee machine, tall windows with venetian blinds, a corkboard of pinned papers too small to read, and a water cooler. Nobody at the desks.", "Flat daylight through the blinds and fluorescent tubes."),
  "alley-night": place("A narrow city alley between brick buildings: a green dumpster, a rusted fire escape, puddles on cracked asphalt, steam from a grate, and one caged bulb over a back door.", "Night, wet, lit by the single bulb and a distant streetlight."),
  "apt-night": place("Inside a small, lived-in city apartment: a worn orange sofa with cushions, a record player on a crate of records, plants on the windowsill, a big window looking out over lit apartment windows, a floor lamp, and small lights pinned along a shelf.", "Night, warm lamp light."),
  "lake-boat": again("lake-day", "A boat show has set up: new speedboats and jet skis sit on trailers along the shore under white tents, strings of flags run overhead, and families walk between them, small and distant."),
  // the fourth pass: six more places. The club and the night market, like the bar, are seen open at night first.
  "wash-day": place("Inside an old neighborhood laundromat: a row of white front-loading washers along one wall, a bank of big steel dryers with round glass doors along the other, a long folding table down the middle, plastic baskets on wheels, a change machine, a row of orange plastic chairs, a cork notice board crowded with small paper slips too far away to read, a faint brown high-water line along one wall at chest height, and a big front window onto a street of narrow wooden shotgun houses with a live oak.", "Soft morning light through the front window; one dryer is turning."),
  "wash-night": again("wash-day", "Make it night: the front window is black with one streetlight in it, the long fluorescent tubes overhead are on, and two of the dryers are turning."),
  "scrap-day": place("A waterfront scrapyard in a hot Southern river city, shaded by one big live oak hung with moss: storm-wrecked speedboats, pontoon boats and jet skis stacked three high on steel racks, a rusty yellow crane with a hanging hook, piles of sorted scrap metal, a corrugated tin office shack with a dog bowl by its door, oil drums, and a chain-link gate.", "Dusty late-morning sun."),
  "scrap-night": again("scrap-day", "Make it night: one work lamp on a pole lights the ground in front of the shack, the shack window glows, and the stacked hulls are dark shapes against a deep blue sky."),
  "market-night": place("A night market under a concrete highway overpass: two rows of food stalls and folding tables under strings of bare bulbs, steam and smoke rising from woks, grills and big boiling pots of crawfish, plastic stools, crates of fruit, a brass sousaphone leaning against a pillar, plain red and yellow awnings with no lettering, and the big concrete pillars of the overpass going up into the dark.", "Night: warm bulbs, smoke in the light, and a small crowd far off seen from behind."),
  "market-day": again("market-night", "It is the middle of the day and the market is shut: the stalls are folded down and covered with blue tarps tied with rope, the bulbs are off, the plastic stools are stacked, and flat gray daylight comes in from both sides of the overpass. No smoke or steam. Nobody is there."),
  "club-night": place("Inside a dance club built in an old brick cannery in a Southern port city: a wide dance floor of polished concrete, a DJ booth on a low stage between two stacks of speakers, a trumpet, a trombone and a snare drum on stands at the side of the stage, old iron beams and pipes overhead, a long bar lit from underneath, and beams of purple and blue light cutting through haze.", "Night: dark and hazy, with a crowd dancing far back, seen only as silhouettes."),
  "club-day": again("club-night", "It is the middle of the day and the club is shut: the coloured lights are off and plain white work lights are on, the dance floor is empty with a mop and bucket standing on it, chairs are stacked on the bar, and cables lie coiled on the stage. No haze. Nobody is there."),
  "walk-day": place("A lakefront boardwalk in a hot Southern river city: wide weathered planks running along the water, old cast-iron lampposts, a wooden rail with a few fishing rods leaning on it, the open front of an old arcade with rows of game cabinets glowing inside, a small striped fortune-teller's booth, a food cart, benches, strings of bulbs overhead, and a wide flat lake and a long pier beyond.", "Bright afternoon sun, a few gulls."),
  "walk-night": again("walk-day", "Make it night: the strings of bulbs are lit, the arcade glows in many colours, the lake is black with a few distant lights on it, and the planks shine a little."),
  "marina-day": place("A private yacht club marina on a wide, flat lake in a hot Southern city, with live oaks behind the clubhouse: floating docks lined with white motor yachts and sailboats, a fuel dock, coiled lines and white fenders, a two-storey white clubhouse with a wide deck and blue umbrellas, a flagpole with a plain blue pennant, and calm green water.", "Clear morning light."),
  "marina-night": again("marina-day", "Make it night: the clubhouse windows and its deck are lit warm, small lamps glow along the docks, the yachts are pale shapes with a few cabin lights, and the water is black and still."),
  "pier-day": again("pier-night", "Make it daytime: sun glints off the lake, the string lights are off and the farther shoreline is clearly visible."),
  "rest-day": again("rest-night", "Make it daytime: sunlight filters through the windows onto the tablecloths and the candles are unlit."),
  "truck-day": again("truck-night", "Make it daytime: the street is lit by the sun, the serving window is open and the strings of bulbs are switched off."),
  "roof-day": again("roof-night", "Make it daytime: afternoon sun falls across the chairs and power lines are visible against the hazy sky."),
  "river-day": again("river-night", "Make it daytime: cool sunlight and reflected sky show the overgrown banks and the underside of the bridge."),
  "county-night": again("county-day", "It is after midnight. The cell is still empty, lit by a single caged light and a dim corridor beyond the door."),
  "boat-day": again("boat-night", "Make it daytime: moving patches of reflected water light come in through the portholes."),
  "office-night": again("office-day", "Make it night: the windows are dark and a few desk lamps light the quiet office."),
  "alley-day": again("alley-night", "Make it daytime: the pavement is still damp and reflected daylight brings out details in the brickwork."),
  "apt-day": again("apt-night", "Make it daytime: soft daylight filters through the windows, with the lamps switched off."),
};

// ---- the people ----
// Each is invented, and an adult with a stated age. who is what the camera sees; face is how they look when nothing much is
// going on; behind is what is out of focus at their back. The eight people of the city (those in cast.json) also get a picture
// for each of the other three moods, made by editing the first so the face stays the same person.
type Sitter = { who: string; g: "her" | "him"; face?: string; behind: string; moods?: boolean; up?: string };
const PEOPLE: Record<string, Sitter> = {
  rosa: { g: "her", moods: true, who: "a woman of 58 with warm brown skin, dark hair with one gray streak pulled back in a bun, reading glasses, small gold stud earrings, and a cream apron over a red blouse", face: "level and no-nonsense, with the hint of a dry half-smile", behind: "the counter and red stools of a diner in warm light" },
  nia: { g: "her", moods: true, who: "a Black woman of 28 with a full head of natural dark curls, gold hoop earrings, a black T-shirt and a white bar towel over one shoulder", behind: "a dim bar with pink and amber neon" },
  dex: { g: "him", moods: true, who: "a white man of 58, bald on top with short gray hair at the sides, a gray mustache, wire-rimmed glasses, a dark green button-up shirt open at the collar and a thin gold chain", behind: "the back booth of a dim bar" },
  marcus: { g: "him", moods: true, who: "a Black man of 25 with a short fade haircut, a goatee and one small stud earring, wearing a blue long-sleeved race jersey with white shoulders and no lettering", behind: "a boat ramp and a lake in bright sun" },
  sal: { g: "him", moods: true, who: "a man of 62 with olive skin, slicked-back dark hair going gray at the temples, clean-shaven, in a charcoal suit, white shirt and dark gold tie", behind: "the shelves of a pawn shop" },
  june: { g: "her", moods: true, who: "a woman of 41 with a lean, strong boxer's build, straight black hair in a tight ponytail and a thin old scar through her left eyebrow, wearing a purple athletic tank top", behind: "a boxing gym with heavy bags" },
  // his first smiling picture barely smiled, so his asks for more
  tommy: { g: "him", moods: true, up: "a broad, open grin with the teeth showing and deep crinkles at the eyes, unmistakably happy, as if an old friend has just walked in", who: "a white man of 68 with a weathered face and a gray beard, a faded plain blue ball cap, and a gray mechanic's work shirt with a red shop rag over one shoulder", behind: "a marine repair garage" },
  kow: { g: "him", moods: true, who: "a white man of 51 with a tired, decent face and a brown mustache, wearing a dark navy police uniform shirt and a peaked police cap with a plain metal badge that has no words on it", behind: "a city street in morning light" },
  lena: { g: "her", moods: true, who: "a woman of 31 with light brown skin, dark hair shaved short on one side and longer on top, small gold hoop earrings, and a worn black leather jacket over a gray T-shirt", behind: "a marina at dusk with boats tied up" },
  fitz: { g: "him", moods: true, who: "a white man of 44 with a freckled face, messy copper-red hair going thin, a quick crooked grin, and a faded green hooded sweatshirt", behind: "a city basketball court in afternoon sun" },
  pike: { g: "her", moods: true, who: "a woman of 57 with tan skin, graying brown hair pinned up in a neat bun, rimless reading glasses, small pearl stud earrings, and a dark plum suit jacket over a white blouse", behind: "a busy diner counter" },
  theo: { g: "him", moods: true, who: "a Black man of 33 with short twisted hair, a neat short beard, a sun-faded teal T-shirt, and a lanyard with no writing on it", behind: "a floating dock on a lake in bright sun" },
  benny: { g: "him", moods: true, who: "a Latino man of 39, broad and round-faced, with a thick black mustache, a red cap worn backwards, and a white apron over a dark green T-shirt", behind: "the lit serving window of a food truck at night" },
  hale: { g: "him", moods: true, who: "a white man of 57 with a trimmed gray beard, short gray hair, wire reading glasses pushed up on his head, and a rumpled blue-gray button-up shirt with the sleeves rolled", behind: "the cabin of an old wooden houseboat with a lamp" },
  winnie: { g: "her", moods: true, who: "a Black woman of 67 with short silver-gray curls, round glasses on a beaded chain, small gold earrings, and a lavender cardigan over a white blouse", face: "shrewd and amused, one eyebrow slightly raised, mouth closed", behind: "a row of front-loading washing machines in a laundromat" },
  ozzie: { g: "him", moods: true, who: "a Filipino man of 46 with a shaved head, a short black goatee going gray, a weathered, gentle face, and a faded denim work shirt with the sleeves rolled", behind: "the coloured lights of old arcade machines" },
  wren: { g: "her", moods: true, who: "a white woman of 27 with auburn hair in a loose ponytail, freckles, a small silver hoop in one ear, a mustard-yellow T-shirt, and the strap of a guitar over one shoulder", face: "alert and a little wry, mouth closed", behind: "a wooden boardwalk rail with a wide lake beyond it" },
  lu: { g: "her", moods: true, who: "a Chinese woman of 58 with black hair in a bun with one gray streak, a round, strong face, and a white apron over a red short-sleeved shirt", face: "level and appraising, mouth closed", behind: "steam and hanging bulbs at a night market food stall" },
  hutch: { g: "him", moods: true, who: "a white man of 61 with a big gray beard, a sunburned face, a rust-orange cap with no lettering on it, and a brown canvas work jacket", behind: "stacked wrecked boat hulls in a scrapyard" },
  ines: { g: "her", moods: true, who: "a woman of 38 with brown skin, dark hair in a neat ponytail, a calm, level gaze, and a white polo shirt with a navy collar", behind: "white yachts tied along a dock" },
  crane: { g: "him", moods: true, who: "a white man of 54 with swept-back silver hair, a tanned, clean-shaven face, and a navy blazer over a white open-collared shirt", face: "pleasant and measuring, with a small practiced smile", behind: "the deck of a yacht club with white masts beyond it" },
  cass: { g: "him", moods: true, who: "a South Asian man of 30 with a sharp fade haircut, a short trimmed beard, one small stud earring, and a black T-shirt with a thin silver chain", behind: "purple and blue stage lights in a dark nightclub" },
  sera: { g: "her", moods: true, who: "a woman of 33 with deep brown skin, close-cropped natural hair dyed copper, gold eye makeup, small gold hoop earrings, and a high-collared emerald green stage jacket with gold embroidery, buttoned to the neck", face: "composed and faintly amused, chin lifted, mouth closed", behind: "purple stage lights and haze in a dark dance club" },
  remy: { g: "him", moods: true, who: "a big, heavyset man of 45 with light brown skin, a shaved head, a thick black handlebar mustache, and a purple brocade vest over a black shirt", face: "a showman's knowing look, one eyebrow up, mouth closed", behind: "a red velvet rope and the lit doorway of a nightclub at night" },
  dell: { g: "him", moods: true, who: "a wiry white man of 38 with a sandy buzz cut, pale gray eyes, a nose that was broken once, two days of stubble, and a gray suit jacket over a white undershirt", face: "still and watchful, giving nothing away", behind: "the bare bulbs of a night market, far out of focus" },
  amos: { g: "him", moods: true, who: "a Black man of 56 with a short graying beard, tired, kind eyes behind wire-rimmed glasses, and a worn denim jacket over a gray henley shirt", behind: "the side of an old camper van parked in a scrapyard" },
  lydia: { g: "her", moods: true, who: "a confident woman of 47 with warm brown skin, a precise dark bob with a silver streak, gold studs, and a tailored plum jacket over a cream blouse", face: "composed, with a trace of dry amusement", behind: "the amber table lamps and dark wood at Vesper Pier" },
  jules: { g: "her", moods: true, who: "a magnetic woman of 29 with copper-brown curls, freckles, small gold hoops, and a finely tailored berry jacket over a black crew neck", face: "alert and playful, as if deciding whether to let you in on a joke", up: "a quick, crooked grin that reaches her eyes", behind: "the soft blue light at the stage door at Vesper Pier" },
  silas: { g: "him", moods: true, who: "a quietly charismatic Black man of 53 with a shaved head, closely kept goatee, and a deep teal work shirt", face: "steady, with an almost imperceptible smile", behind: "the dark lake and brass railing at Vesper Pier" },
  reyes: { g: "her", moods: true, who: "a Latina woman of 34 with dark hair in a low bun under a peaked police cap with a plain metal badge that has no words on it, wearing a dark navy police uniform shirt", face: "stern and by the book", behind: "a city street at dusk with red and blue lights" },
  vance: { g: "him", who: "a pale white man of 48 with neat dark hair, clean-shaven, wearing a camel overcoat over a black turtleneck", face: "calm and cold, faintly amused", behind: "a foggy freight dock at dusk" },
  carol: { g: "her", moods: true, who: "a white woman of 61 with a gray bob haircut, wearing a white dress shirt, a black bow tie and a burgundy vest, the clothes of a card dealer", face: "stony, giving nothing away", behind: "a dim back room and a green felt card table" },
  ia: { g: "her", who: "a woman of 45 with a dark chin-length bob, wearing a gray suit jacket, a white shirt and a dark tie", face: "guarded and professional", behind: "a plain gray office" },
  // the crew is nobody in particular: a hood, a streetlight, and most of the face left in shadow
  crew: { g: "him", who: "a man of 27 in a dark hoodie with the hood up, lit from above by one streetlight so that hard shadow hides most of his face and only the jaw, the mouth and a glint of the eyes catch the light", face: "set and unfriendly", behind: "a city alley at night" },
};
export const MOODS: Record<string, string> = {
  up: "a warm, easy smile that reaches the eyes, as if a friend has just walked in",
  down: "worried and worn out: brow drawn, lips pressed together, tired eyes",
  cold: "cold and unwelcoming: a hard flat stare, jaw set, no trace of a smile",
};

// ---- the story scenes ----
// A cutaway in the city (src/city/cut.js) is a run of panels. Each story beat and each date gets one photograph: the place
// (its own photograph, given as the first picture) with the people in it (their portraits, given after it), doing what the
// panel says. build.mjs picks the panel and writes scenes.json: {key: {from, who: [[person, mood]], what, night}}. The player
// is never in the picture: the camera is their eyes.
const SLOOK = "A photorealistic film still from a crime drama, shot on location: full-frame cinema camera, 35mm lens, eye level, natural available light, true-to-life color, deep shadows, fine film grain. Not a render and not an illustration.";
const CUTLOOK = "A photorealistic still from a lakeside neo-noir film: motivated practical lighting, carefully composed depth, fine film grain and readable faces. Frame for the scene's focal action, not a cast lineup. Capture a specific gesture or exchange of looks. No visible titles, captions, or watermarks.";
const COVERAGE = ["Use a medium reaction shot from a plausible position, focusing on the person whose expression changes.", "Frame the exchange with a medium two-shot if there are two people; otherwise use a close profile with the location still legible behind it.", "Favor a low, wide frame or a detail in the foreground that matters to this beat; keep the characters in context."];
const SRULES = "Wide 16:9 frame.";
const LEGACY_SCENE_SUFFIX = "Everyone in the picture is an invented adult, fully clothed, and nothing in it is sexual or suggestive. Not a real person and not a lookalike of anyone famous. No brand names, logos, license plates or watermarks, and no readable text other than a sign already in the place. Wide 16:9 frame.";
const FEEL: Record<string, string> = { up: "warm and smiling", flat: "calm, a little guarded", down: "worried and worn out", cold: "cold and hostile" };
type Scene = { from: string; of?: string; who: [string, string][]; what: string; night: boolean };
const SC = SCENES as unknown as Record<string, Scene>;
const EYES = `The camera is the eyes of the person they are with, who is not in the picture: where the words say "you", that is the camera. Do not draw that person at all: no face, no hands, no arms, no back of a head, and nobody sitting or standing where the camera is. The seat or the spot facing them is empty, because that is where the camera stands. A date or a talk between "you" and one person shows that one person only.`;

// ---- everyday conversations ----
// Walking up to someone where they usually are: one wide photograph of them there, looking at you, and one for each mood
// made by editing it, so the room and the person hold still while the face changes. from is the place's photograph at the
// hours they keep; doing is what they are in the middle of. The city shows these in an ordinary conversation at that place.
const TALK: Record<string, { from: string; doing: string }> = {
  rosa: { from: "diner-day", doing: "standing behind the diner counter with a glass coffee pot in one hand" },
  kow: { from: "diner-day", doing: "sitting alone in a booth with a mug of coffee and a folded newspaper in front of him" },
  nia: { from: "bar-night", doing: "standing behind the bar drying a glass with a white towel" },
  dex: { from: "docks-night", doing: "standing by a stack of crates with a clipboard under one arm" },
  marcus: { from: "lake-day", doing: "leaning on the tailgate of a pickup truck at the top of the boat ramp with his arms folded" },
  sal: { from: "pawn-day", doing: "standing behind the glass counter with a jeweler's loupe in his hand" },
  june: { from: "gym-day", doing: "leaning on the ropes of the boxing ring with hand wraps on" },
  tommy: { from: "garage-day", doing: "wiping his hands on a shop rag beside a workbench" },
  lena: { from: "docks-night", doing: "sitting on a mooring bollard with her boots up on a crate" },
  fitz: { from: "court-day", doing: "sitting on the bench at the edge of the court with a paper cup in his hand" },
  carol: { from: "bar-night", doing: "sitting at a small table at the back, squaring a deck of playing cards" },
  reyes: { from: "diner-day", doing: "standing at the counter writing in a small notebook, a paper coffee cup beside her" },
  pike: { from: "diner-day", doing: "sitting in a booth with open case files spread on the table and a plate of pie pushed aside" },
  theo: { from: "lake-day", doing: "crouching on the dock coiling a rope, a small video camera beside him" },
  benny: { from: "court-day", doing: "standing in the foreground in front of his small white food truck, which is parked at the edge of the court behind him, wiping his hands on his apron" },
  hale: { from: "docks-night", doing: "sitting on a folding chair on the dock beside an old houseboat, with a worn leather doctor's bag at his feet" },
  winnie: { from: "wash-day", doing: "standing at the folding table with a stack of folded towels in front of her" },
  ozzie: { from: "walk-day", doing: "standing in the open front of the arcade with a canvas apron of tokens at his waist" },
  wren: { from: "walk-day", doing: "sitting on a small amplifier by the boardwalk rail with an acoustic guitar across her knees and an open guitar case at her feet" },
  lu: { from: "market-night", doing: "standing behind the counter of a noodle stall with a ladle in her hand, steam rising from a big pot" },
  hutch: { from: "scrap-day", doing: "leaning on the fender of a wrecked pickup truck with a three-legged brown dog sitting at his feet" },
  ines: { from: "marina-day", doing: "standing on the dock with a clipboard in one hand and a handheld radio clipped to her belt" },
  crane: { from: "marina-day", doing: "standing at the rail of the clubhouse deck with a glass in his hand" },
  cass: { from: "club-night", doing: "leaning on the DJ booth with headphones around his neck" },
  sera: { from: "club-night", doing: "standing at the edge of the low stage with a large python resting across her shoulders" },
  remy: { from: "club-night", doing: "sitting on a tall stool beside a red velvet rope just inside the door, with a hand clicker and a clipboard" },
  dell: { from: "market-night", doing: "sitting alone at a folding table at the edge of the market with a paper cup of coffee, his back to a concrete pillar" },
  amos: { from: "scrap-day", doing: "sitting on the step of an old white camper van with a welding mask pushed up on his head and a closed black book on his knee" },
  lydia: { from: "vesper-night", doing: "closing a worn ledger at the mahogany bar, the brass bell near her elbow" },
  jules: { from: "vesper-night", doing: "sitting just offstage with a paper notebook of routines, marking a break with two fingers" },
  silas: { from: "vesper-night", doing: "resting beside the door with a screwdriver on the table, checking the latch he just repaired" },
};

const vegasLocations: Record<string,string> = {
  'home0-day':'Inside Room 17 at a modest weekly motel near Fremont Street. Milk crates, bare mattress, small kitchenette, motel parking lot visible through sun-bent blinds.',
  'diner-day':'Dot’s Graveyard Grill on East Fremont. Red vinyl stools, a stainless griddle and a motel vacancy sign visible across the asphalt.',
  'wash-day':'Suds & Slots. Rows of battered commercial dryers below a weekly motel office. Detergent dispenser, folding table and a single vintage video poker cabinet.',
  'court-day':'Huntridge neighborhood basketball court, sun-bleached asphalt, shade cloth, desert landscaping and the low Las Vegas skyline.',
  'lake-day':'Lake Mead public launch, dramatic pale mineral bathtub rings on red desert mountains, a jet ski pit tent and starting buoys on blue water.',
  'market-night':'A small Las Vegas Chinatown night bazaar, steam rising from noodle stalls between costume racks and folding tables in a strip mall parking lot.',
  'club-night':'Inside the Velvet Mile casino showroom on the Strip. Black lacquer stage, a vocal mic, amber footlights, the sound booth and a red velvet rope beside a bank of gaming tables.',
  'bar-night':'The Split Rail, a dark Las Vegas neighborhood bar beside an all-night wedding chapel. Cracked leather booth, jukebox and a chapel glow through the blinds.',
  'walk-day':'Fremont Street pedestrian arcade beneath the long vaulted LED canopy, old casino facades and a street performer’s empty amp. No water or piers.',
  'scrap-day':'A Las Vegas sign boneyard with retired marquee letters, dusty jet ski hulls, a crane and a camper under an improvised metal shade canopy.',
  'docks-night':'Boulder Freight at a desert reservoir service yard. Trucks, marine trailers and a small loading dock under sodium floodlights; dry rocky slopes behind.',
  'vesper-night':'Black Satin, a late-night Vegas cabaret in a converted wedding showroom. Brass-edged stage, ivory arches, faded velvet curtains and mahogany bar.',
};
for(const [key,description] of Object.entries(vegasLocations))PLACES[key]=place(description,key.endsWith('-night')?'After dark.':'Daytime.');
export const CATALOG: Record<string, Spec> = { ...PLACES };
for (const [k, s] of Object.entries(PEOPLE)) {
  CATALOG[k + "-flat"] = { ar: "1:1", p: `${PLOOK} The subject is ${s.who}. Expression: ${s.face || "neutral and watchful, mouth closed"}. Behind ${s.g}, out of focus: ${s.behind}. ${PRULES}` };
  if (s.moods) for (const [m, look] of Object.entries(MOODS))
    CATALOG[k + "-" + m] = { ar: "1:1", from: k + "-flat", p: `Edit this portrait. It must stay the same invented person: the same face, age, skin, hair, clothes, background, framing and light. Change only the expression: ${m === "up" && s.up || look}. Keep it photorealistic, like the next frame from the same camera. ${PRULES}` };
}
for (const [k, t] of Object.entries(TALK)) {
  const s = PEOPLE[k], they = s.g === "her" ? "she" : "he", their = s.g === "her" ? "her" : "his";
  CATALOG["t-" + k + "-flat"] = { ar: "16:9", from: t.from, refs: [k + "-flat"],
    p: `${SLOOK} ${WORLD} The place is the one in the first picture: keep it the same place, seen from a natural angle, ${/-night$/.test(t.from) ? "at night" : "by day"}. The person is the one in picture 2: keep exactly the same face, age, skin, hair and clothes. ${they[0].toUpperCase() + they.slice(1)} is ${t.doing}, seen from the waist up a few steps away, and has just looked up at the camera. The camera is the eyes of someone who has walked up to talk, who is not in the picture. ${their[0].toUpperCase() + their.slice(1)} expression is ${s.face || "neutral and watchful, mouth closed"}. Nobody else is close by. ${SRULES}` };
  for (const [m, look] of Object.entries(MOODS))
    CATALOG["t-" + k + "-" + m] = { ar: "16:9", from: "t-" + k + "-flat", p: `Edit this film still. It must stay the same place and the same invented person: the same face, age, skin, hair, clothes, pose, framing and light. Change only the expression: ${m === "up" && s.up || look}. Keep it photorealistic, like the next frame from the same camera. ${SRULES}` };
}
CATALOG["stage-blue"] = { ar: "16:9", from: "vesper-night", refs: ["jules-flat"],
  p: `${CUTLOOK} Wide opening shot of the stage from the middle of the room in picture one. The adult performer in picture two, Jules, holds still in a cold blue spotlight as a trumpeter waits in the wings. Keep her face and copper curls; she wears a berry sequined jacket over a black fitted dance top and tailored trousers. No visible audience faces. ${SRULES}` };
CATALOG["stage-amber"] = { ar: "16:9", from: "stage-blue", refs: ["jules-flat"],
  p: `${CUTLOOK} Medium-wide shot from a slightly lower seat in the same room a few seconds later. Jules finishes a dance turn on one heel under amber light. Her sequined jacket is sliding across the stage, and she is wearing the same black dance top and tailored trousers as in the opening shot. Keep her face and hair consistent with picture two. ${SRULES}` };
CATALOG["stage-bow"] = { ar: "16:9", from: "stage-amber", refs: ["jules-flat"],
  p: `${CUTLOOK} A waist-up reaction shot from a front-row seat in the same room. The performer from picture two in the same dance clothes lets out a crooked grin and sweeps a small bow as the warm house lights come up. The applause is implied by the out-of-focus silhouettes at the edges. ${SRULES}` };
const person = ([k, m]: [string, string], i: number) => `The ${["first", "second", "third"][i]} person is the one in picture ${i + 2}: keep exactly the same face, age, skin, hair and clothes; here ${PEOPLE[k].g === "her" ? "she" : "he"} looks ${FEEL[m] || FEEL.flat}.`;
// establishing shots first, so that every picture comes after the one it is made from
for (const [key, sc] of Object.entries(SC).sort((a, b) => +!!a[1].of - +!!b[1].of)) {
  // the crew is nobody in particular, so its portrait is not given: strangers are drawn as the words describe them
  const who = sc.who.filter(([k]) => PEOPLE[k] && k !== "crew").slice(0, 3);
  if (!CATALOG[sc.from] || sc.of && !SC[sc.of]) continue;
  const people = who.map(person).join(" ") || "None of the city's regulars is in this shot.";
  const refs = who.map(([k]) => k + "-flat");
  const coverage = COVERAGE[parseInt(key.slice(2), 16) % COVERAGE.length];
  // the establishing shot of a scene is made from the place; a later panel is made from that shot, so the scene holds together
  CATALOG[key] = !sc.of
    ? { ar: "16:9", from: sc.from, refs,
      p: `${CUTLOOK} ${WORLD} Establish the geography in a wide or medium-wide shot, with the place in the first picture seen from a natural angle ${sc.night ? "at night" : "by day"}. ${people} ${EYES} Anyone else the words mention is drawn as they describe. What is happening: ${sc.what} ${SRULES}` }
    : { ar: "16:9", from: sc.of, refs,
      p: `${CUTLOOK} Make another shot from the same scene as the first picture, a little later: the same place, the same time of day and light, and anyone who appears in both wearing the same clothes. Change camera distance or angle from the first picture. ${coverage} ${people} ${EYES} Anyone else the words mention is drawn as they describe. Someone who is in the first picture but not in these words has left. What is happening now: ${sc.what} ${SRULES}` };
}

// ---- the machinery, given its configuration ----
// Everything below works on a configuration: the catalog, the version that goes into every tag, the daily cap's default and
// the name of the Blobs store the functions open. Today's game uses OLD (further down) and its functions call the same
// exports as before. The tour (tourart.mts) builds its own configuration from the compiled catalog and adds what only it
// needs: reference pictures read from files, pins, lazy pictures and its own fill order.
export type Img = { type: string; data: Uint8Array; model?: string };
export type Gen = (spec: Spec, base?: Img, refs?: Img[]) => Promise<Img>;
type Env = (k: string) => string | undefined;
type Out = { status: number; body: Record<string, unknown> };
// What manifest() reports, and what a fill order is given.
export type Status = { on: boolean; total: number; ready: Record<string, string>; rest: string[]; busy: string[]; gone: string[]; today?: { n: number; max: number }; note?: { key: string; why: string; ago: number } };
export type ArtConfig = {
  store: string;                       // the Blobs store the functions open
  ver: string;                         // goes into every tag, so changing it remakes everything
  catalog: Record<string, Spec>;
  dailyDefault: number;                // the daily cap when HS_ART_DAILY is not set; 0 is no limit
  // The prompt a tag hashes, when it is not the prompt itself (today's scenes keep the tags of an older suffix).
  tagText?: (key: string, spec: Spec) => string;
  // More things a tag hashes, after the prompt and the tags of what it is made from (the tour's reference files).
  tagExtra?: (key: string, spec: Spec) => string[];
  // Pictures sent with a spec that are not in the store: the tour's reference renders for an anchor, read from files.
  files?: (key: string, spec: Spec) => Promise<Img[]>;
  // True for a picture that may only be used by others once it is pinned (the tour's anchors and their mood edits).
  needsPin?: (key: string) => boolean;
  // The order the scheduled fill considers pictures in. Without it: first, then whatever is left in catalog order.
  first?: string[];
  order?: (status: Status, store: any, now: number) => Promise<string[]>;
};

// Thrown by a Gen. soft means the attempt cost nothing and says nothing about the prompt (the gateway was busy, away, or
// refused the request outright), so it is not counted against the picture. What is counted is an answer that was paid for
// and had no picture in it.
export class GenError extends Error {
  soft: boolean; wait: number;
  constructor(msg: string, soft = false, wait = 0) { super(msg); this.soft = soft; this.wait = wait; }
}

const IMAGE_MODEL = "gemini-3.1-flash-image";
export const gateway = (env: Env) => !!(env("NETLIFY_AI_GATEWAY_URL") && env("NETLIFY_AI_GATEWAY_KEY"));
export const enabled = (env: Env) => gateway(env) && (env("HS_ART") || "").toLowerCase() !== "off";
// A day's limit shared by queued photos and direct player requests. HS_ART_DAILY sets it; 0 means no limit; otherwise the
// configuration's default. The day is UTC.
export const capOf = (env: Env, dflt: number) => { const n = parseInt(env("HS_ART_DAILY") || "", 10); return Number.isFinite(n) && n >= 0 ? n : dflt; };
const dayKey = (now: number) => "day/" + new Date(now).toISOString().slice(0, 10);
const spent = async (store: any, now: number): Promise<number> => +((await store.get(dayKey(now), { type: "json" }))?.n || 0);
async function changeSpent(store: any, now: number, delta: 1 | -1, cap = 0) {
  const key = dayKey(now);
  for (let attempt = 0; attempt < 8; attempt++) {
    const current = await store.getWithMetadata(key, { type: "json" });
    const count = Math.max(0, Number(current?.data?.n) || 0);
    if (delta > 0 && cap && count >= cap) return "capped";
    if (delta < 0 && !count) return "ok";
    const opts = current ? { onlyIfMatch: current.etag } : { onlyIfNew: true };
    if ((await store.setJSON(key, { n: count + delta }, opts)).modified) return "ok";
  }
  return "busy";
}

export function imageGenerator(env: Env, generate?: (params: GenerateContentParameters) => Promise<GenerateContentResponse>): Gen {
  return async (spec, base, refs) => {
    const images = [...(base ? [base] : []), ...(refs || [])].map(image => ({
      inlineData: { mimeType: image.type, data: Buffer.from(image.data).toString("base64") },
    }));
    let response: GenerateContentResponse;
    try {
      const models = generate ? undefined : new GoogleGenAI({
        apiKey: env("NETLIFY_AI_GATEWAY_KEY"),
        httpOptions: { baseUrl: env("NETLIFY_AI_GATEWAY_URL")?.replace(/\/+$/, ""), timeout: 120_000 },
      }).models;
      response = await (generate || ((params) => models!.generateContent(params)))({
        model: IMAGE_MODEL,
        contents: [{ role: "user", parts: [{ text: spec.p }, ...images] }],
        config: { responseModalities: [Modality.IMAGE], imageConfig: { aspectRatio: spec.ar, imageSize: "1K" } },
      });
    } catch (error) {
      const status = Number((error as { status?: number })?.status);
      if (status === 429) throw new GenError("the gateway is rate-limited", true, 60);
      if (status >= 400 && status < 600) throw new GenError(`gateway ${status} from ${IMAGE_MODEL}`, true, status < 500 ? 600 : 120);
      throw new GenError("no answer from the gateway", true, 30);
    }
    const picture = response.candidates?.flatMap(candidate => candidate.content?.parts || []).find(part => part.inlineData?.data)?.inlineData;
    if (!picture?.data) throw new GenError("no picture came back from the gateway");
    const data = Buffer.from(picture.data, "base64");
    const jpeg = data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff;
    const png = data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    if (data.length < 2000 || !(jpeg || png)) throw new GenError("the gateway returned an invalid image");
    return { type: jpeg ? "image/jpeg" : "image/png", data, model: IMAGE_MODEL };
  };
}

// ---- keeping them ----
// store is a Netlify Blobs store (or the test's stand-in). Pictures are kept under img/, locks under lock/, and a note of
// failed attempts under fail/, each named by picture and tag. A pin (the tour's only) is pin/<picture>, holding the tag
// that was approved.
const LOCK_MS = 150_000;         // longer than one picture is allowed to take, so a lock left by a crash clears itself
const STRIKES = 3, REST_MS = 7 * 864e5;
const out = (status: number, body: Record<string, unknown>): Out => ({ status, body });
type MakeOpts = { store: any; gen: Gen; on: boolean; now?: number; cap?: number };

export function artMachine(cfg: ArtConfig) {
  const CAT = cfg.catalog, TAGS: Record<string, string> = {};
  function tagOf(key: string): string {
    if (!Object.hasOwn(CAT, key)) throw new Error("no such picture: " + key);
    if (TAGS[key]) return TAGS[key];
    const s = CAT[key];
    const text = cfg.tagText ? cfg.tagText(key, s) : s.p;
    return (TAGS[key] = createHash("sha256").update([cfg.ver, s.ar, text, s.from ? tagOf(s.from) : "", ...(s.refs || []).map(tagOf), ...(cfg.tagExtra ? cfg.tagExtra(key, s) : [])].join("|")).digest("hex").slice(0, 10));
  }
  const idOf = (key: string) => key + "." + tagOf(key);
  const deps = (key: string) => [CAT[key].from, ...(CAT[key].refs || [])].filter(Boolean) as string[];
  const dailyCap = (env: Env) => capOf(env, cfg.dailyDefault);

  // A picture is pinned when pin/<picture> holds its current tag. P2's pin function writes it, as the tag itself or as
  // {tag}; both are read.
  async function pinned(store: any, key: string): Promise<boolean> {
    if (!Object.hasOwn(CAT, key)) return false;
    const v = await store.get("pin/" + key);
    if (v == null) return false;
    let tag: unknown = v;
    if (typeof v === "string") { try { tag = JSON.parse(v); } catch { tag = v; } }
    if (tag && typeof tag === "object") tag = (tag as { tag?: unknown }).tag;
    return tag === tagOf(key);
  }

  // Where things stand: ready is every picture that exists, as {picture: tag}; rest is every one that does not; busy is those
  // being made right now (a picture counts as busy while the one it is edited from is being made); gone is those that have
  // failed too often, and anything edited from them; note is the latest failure. only, when given, limits the answer to the
  // pictures it says yes to (the tour's answer for one town).
  async function manifest(store: any, on: boolean, now = Date.now(), cap = 0, only?: (key: string) => boolean): Promise<Status> {
    const ready: Record<string, string> = {}, locked: string[] = [], failed: string[] = [];
    const { blobs } = await store.list();   // pictures, locks and failure notes together
    for (const b of blobs) {
      const name = String(b.key), slash = name.indexOf("/"), dot = name.lastIndexOf("."), key = name.slice(slash + 1, dot);
      if (slash < 0 || dot < slash || !Object.hasOwn(CAT, key) || tagOf(key) !== name.slice(dot + 1)) continue;
      const kind = name.slice(0, slash);
      if (kind === "img") ready[key] = tagOf(key); else if (kind === "lock") locked.push(key); else if (kind === "fail") failed.push(key);
    }
    const live = new Set<string>(), dead = new Set<string>();
    for (const key of locked) { const l = await store.get("lock/" + idOf(key), { type: "json" }); if (l && now - (l.t || 0) < LOCK_MS) live.add(key); }
    for (const key of failed) { const f = await store.get("fail/" + idOf(key), { type: "json" }); if (f && f.n >= STRIKES && now - f.t < REST_MS) dead.add(key); }
    const up = (key: string, set: Set<string>): boolean => set.has(key) || deps(key).some(k => up(k, set));
    const keys = only ? Object.keys(CAT).filter(only) : Object.keys(CAT);
    if (only) for (const k of Object.keys(ready)) if (!only(k)) delete ready[k];
    const rest = keys.filter(k => !ready[k]);
    const note = await store.get("note", { type: "json" });   // the latest failure, if it is from the last hour
    // today: how many pictures have been made today against the day's limit, when there is one
    const today = cap ? { n: await spent(store, now), max: cap } : undefined;
    return { on, total: keys.length, ready, rest, ...(today ? { today } : {}), busy: rest.filter(k => up(k, live)), gone: rest.filter(k => up(k, dead)),
      ...(note && now - note.t < 36e5 ? { note: { key: String(note.key), why: String(note.why), ago: Math.round((now - note.t) / 1000) } } : {}) };
  }

  // The next picture the scheduled fill should ask for: the first, in the configuration's order, that is still to make, is
  // not lazy, busy or given up on, was not the last failure in the past five minutes, and has everything it is made from,
  // with every pinned-only picture among those pinned.
  async function nextPhoto(store: any, now: number, cap: number): Promise<string | undefined> {
    if (cap && await spent(store, now) >= cap) return;
    const note = await store.get("note", { type: "json" });
    if (note?.retryAt > now) return;
    const status = await manifest(store, true, now);
    const pending = new Set(status.rest), unavailable = new Set([...status.busy, ...status.gone]);
    const order = cfg.order ? await cfg.order(status, store, now) : [...(cfg.first || []), ...status.rest];
    const pins: Record<string, Promise<boolean>> = {};
    const pinOk = (k: string) => !cfg.needsPin?.(k) ? Promise.resolve(true) : (pins[k] ||= pinned(store, k));
    for (const key of order) {
      if (!pending.has(key) || unavailable.has(key)) continue;
      if (note?.key === key && now - note.t < 5 * 60_000) continue;
      const spec = CAT[key];
      if (spec.lazy) continue;
      if (!((!spec.from || status.ready[spec.from]) && (spec.refs || []).every(ref => status.ready[ref]))) continue;
      let ok = true;
      for (const d of deps(key)) if (!(await pinOk(d))) { ok = false; break; }
      if (ok) return key;
    }
  }

  // One picture, for the address /api/art/<tag>/<picture>. Null if there is no such picture or it has not been made.
  async function fetchImg(store: any, tag: string, key: string): Promise<{ data: ReadableStream; type: string } | null> {
    if (!Object.hasOwn(CAT, key) || tagOf(key) !== tag) return null;
    const hit = await store.getWithMetadata("img/" + idOf(key), { type: "stream" });
    return hit ? { data: hit.data, type: String(hit.metadata?.type || "image/png") } : null;
  }

  // Makes one picture if it has not been made. What it answers:
  //   {ok:true, key, tag}            it exists now (made is true if this call made it)
  //   {ok:false, again:true, ...}    the picture it is edited from had to be made first and now exists (key and tag are that one's)
  //   {ok:false, wait:seconds}       someone else is making it, or the gateway is busy
  //   {ok:false, wait:3600, pin:true} it is made from a picture that has not been pinned yet (the tour only)
  //   {error:"gone"}                 it has failed too often; leave it alone
  //   {error:"off"}                  making is switched off
  // makeAll below is what the function calls: it keeps going until the picture asked for exists or cannot be made.
  async function make(key: string, d: MakeOpts): Promise<Out> {
    if (typeof key !== "string" || !Object.hasOwn(CAT, key)) return out(400, { error: "unknown picture" });
    const { store } = d, now = d.now ?? Date.now(), spec = CAT[key], tag = tagOf(key), id = idOf(key);
    if (await store.getMetadata("img/" + id)) return out(200, { ok: true, key, tag });
    if (!d.on) return out(503, { error: "off" });
    // what it is made from, and its references: any that do not exist yet are made first, one per call, and the city asks again
    const need: Img[] = [];
    for (const dep of deps(key)) {
      const got = await store.getWithMetadata("img/" + idOf(dep), { type: "arrayBuffer" });
      if (!got) {
        const r = await make(dep, d);
        return r.body.ok ? out(200, { ok: false, again: true, key: r.body.key, tag: r.body.tag }) : r;
      }
      if (cfg.needsPin?.(dep) && !(await pinned(store, dep))) return out(200, { ok: false, wait: 3600, pin: true });
      need.push({ type: String(got.metadata?.type || "image/png"), data: new Uint8Array(got.data) });
    }
    const base = spec.from ? need.shift() : undefined;
    if (cfg.files) need.push(...await cfg.files(key, spec));
    const fail = await store.get("fail/" + id, { type: "json" });
    if (fail && fail.n >= STRIKES && now - fail.t < REST_MS) return out(410, { error: "gone" });
    // one maker at a time: the lock is taken only if nobody holds it, or if the holder is long past the time a function may run
    const mine = { t: now };
    let took = (await store.setJSON("lock/" + id, mine, { onlyIfNew: true })).modified;
    if (!took) {
      const cur = await store.getWithMetadata("lock/" + id, { type: "json" });
      if (cur && now - (cur.data?.t || 0) < LOCK_MS) return out(200, { ok: false, wait: 8 });
      took = cur ? (await store.setJSON("lock/" + id, mine, { onlyIfMatch: cur.etag })).modified : (await store.setJSON("lock/" + id, mine, { onlyIfNew: true })).modified;
      if (!took) return out(200, { ok: false, wait: 8 });
    }
    let reserved = false;
    try {
      if (await store.getMetadata("img/" + id)) return out(200, { ok: true, key, tag });
      const reservation = await changeSpent(store, now, 1, d.cap);
      if (reservation !== "ok") return reservation === "capped"
        ? out(200, { ok: false, wait: 3600, capped: true }) : out(200, { ok: false, wait: 8 });
      reserved = true;
      const img = await d.gen(spec, base, need.length ? need : undefined);
      const bytes = img.data.buffer.slice(img.data.byteOffset, img.data.byteOffset + img.data.byteLength) as ArrayBuffer;   // Blobs takes an ArrayBuffer
      await store.set("img/" + id, bytes, { metadata: { type: img.type, model: img.model || "", at: new Date(now).toISOString() }, onlyIfNew: true });
      return out(200, { ok: true, key, tag, made: true });
    } catch (e: any) {
      if (!reserved) throw e;
      const soft = e instanceof GenError && e.soft;
      console.error("art: " + key + " failed:", e?.message || e);
      // the latest failure is kept where the list of pictures can show it, so a fault can be read without the function logs
      await store.setJSON("note", { t: now, key, why: String(e?.message || e).slice(0, 200), ...(soft ? { retryAt: now + (e.wait || 60) * 1000 } : {}) }).catch(() => {});
      if (soft) {
        await changeSpent(store, now, -1).catch(() => {});
        return out(200, { ok: false, wait: e.wait || 60 });
      }
      const n = fail && now - fail.t < REST_MS ? fail.n + 1 : 1;
      await store.setJSON("fail/" + id, { n, t: now, why: String(e?.message || e).slice(0, 200) });
      return n >= STRIKES ? out(410, { error: "gone" }) : out(200, { ok: false, wait: 20 * n });
    } finally {
      await store.delete("lock/" + id).catch(() => {});
    }
  }

  // Makes a picture and, first, whatever it is made from: a scene needs its place and up to three portraits, each of which may be
  // an edit itself, so it keeps going for up to eight pictures in one call.
  async function makeAll(key: string, d: MakeOpts): Promise<Out> {
    let r = await make(key, d);
    for (let i = 0; i < 8 && r.body.again; i++) r = await make(key, d);
    return r;
  }

  return { cfg, store: cfg.store, catalog: CAT, tagOf, idOf, deps, dailyCap, pinned, manifest, nextPhoto, fetchImg, make, makeAll };
}

// ---- today's configuration ----
// Tags follow the individual picture's prompt and references. Preserve existing tags across the global scene suffix change
// so already paid-for photos still load. VER changes every tag at once.
const VER = "2";
for(const spec of Object.values(CATALOG))spec.p=vegasText(spec.p);
export const OLD = artMachine({
  store: "art", ver: VER, catalog: CATALOG, dailyDefault: 150,
  tagText: (key, s) => (key.startsWith("t-") || Object.hasOwn(SC, key)) && s.p.endsWith(SRULES) ? s.p.slice(0, -SRULES.length) + LEGACY_SCENE_SUFFIX : s.p,
  first: ["vesper-night", "jules-flat", "stage-blue", "stage-amber", "stage-bow", "lydia-flat", "silas-flat"],
});
// Today's functions (art.mts, artmake.mts, art-fill.mts) and tests/art-old.mjs call these, exactly as before the machinery
// took its configuration.
export const { tagOf, manifest, nextPhoto, fetchImg, make, makeAll, dailyCap } = OLD;
