# Holeshot

Side Hustle City and jet ski closed-course racing from behind your ski. The app opens in the city: a season of rent,
jobs, hustles and people, with a race weekend every five days, your ski built at Tommy's Garage, and one wallet for all
of it. The city is written for adults and asks once: crime, violence, drugs, strong language, and sexual themes. After hours
at the Low End brings bar gossip, late-night side encounters, and dates with choices that affect your relationships. For *The Waterline*,
find Remy at the Tide Room after 8 p.m. from Day 2. A cassette from the night the levee failed leads through the Low End
and back to the club, where what you decide with Seraphine changes who you see next. The city also has runs from Harbor
Patrol on the ski, product to move, a wanted level, and a man called Vance who wants the docks. Its places and people are photographs, made once by an
image model and kept, with drawings underneath for anywhere a photograph is missing. It's laid out for a phone: tabs for where you are, the
map, your hustles, the people and yourself, a phone with apps, and a recap every morning. Free play has the racing on its own: race, tour weekends with an award ceremony, drag ladder, garage, and two
arcade modes. Runs in the browser and installs to a phone's home screen as an app that works offline.

**Behind the Wheel** is a playable street getaway at the Docks, from 8 p.m. to 4 a.m. (the docks close at 4 a.m.).
Take the $180 delivery or pick up a second box for $360 under heavier pursuit. Tap directions or use the arrow keys to
drive one block at a time. The patrols react to your moves, and your payout, respect, and heat carry back into the city.

**Vesper Pier** is the adults-only strip club at the end of the map's boardwalk, open from 9 p.m. to 4 a.m. Catch Jules's
set, work a paid shift with Silas, or talk to Lydia about the old supper club. From Day 2 at 10 p.m., **The House Cut**
starts with a camera bag left by the door. Vesper Pier and its three new characters use hand-drawn game art.

## Work on it

Open this folder in Claude Code and describe the change. CLAUDE.md tells it how the game is put together and how to
test it.

## Play it on your computer

Needs Node.js 22 or newer (`node -v` to check; Claude Code can install it). From this folder:

    npm start

Then open http://localhost:8000. It also prints an address you can open on your phone while it's on the same Wi-Fi.

## Put it online and on your phone

The `dist` folder is the whole app. Upload it to any static https host:

- **Netlify Drop:** go to app.netlify.com/drop and drag the `dist` folder onto the page. You get a link right away.
- **Your own domain:** host `dist` and point a subdomain at it, for example holeshot.deanstrong.cc.

In Side Hustle City, tap a character and select **Say something in your own words** to type a line. On Netlify, Claude
writes the character's reply through AI Gateway, taking the scene and your relationship into account. Live dialogue uses
Netlify credits and is rate-limited. Set `HS_TALK=off` to disable it. The written conversations and story choices still work
offline and on static hosts without the live endpoint.

City photos use Gemini 3.1 Flash Image through Netlify AI Gateway and are saved in Netlify Blobs. The published site
fills missing images in the background, even with no players online, and images requested during a scene are also queued.
An existing photo is reused instead of being generated again. The daily generation limit defaults to 150; illustrations
stand in when photos aren’t available. `HS_ART=off` stops new generation without removing existing photos. The city’s
You tab shows progress, a Photos/Drawn switch, and a gallery of the ready photos. Free-play racing visuals are unchanged.

Then on the iPhone, open the link in Safari, tap Share, then Add to Home Screen. It opens full screen with its own
icon, and after the first visit it plays with no connection. Upload a new `dist` after changes; installed copies
update themselves.

## Side Hustle City cast references

At Vesper Pier from 10 p.m. to 4 a.m., choose **Rehearse the lights with Jules** to try the three-cue lighting rehearsal
or open the cast reference board. The rehearsal uses a still from the board; it doesn't change your shift pay or spend in-game time.

The three full-body references in `src/city/references/` inform the city's portrait wardrobe: gold stagewear at Vesper
Pier, sea-glass tones on the lakefront, and palm-print athletic layers on the boardwalk. Meet Odette at Vesper Pier
from 11 p.m.–3 a.m., Imani at the Lake from 7–11 a.m., or Celeste on the Boardwalk from 3–8 p.m. Each has a conversation
that plays out differently when you return a day later.

Playable portraits are 384×384 WebPs in `src/city/portraits/`, named for the character ID in `src/city/cast.json`.
They're bundled for offline play and used in routine conversations instead of the older mood-by-mood photos. The Drawn
setting still uses the illustrated cast. Story cinematics and the full-body rehearsal reference are separate assets.

## Add a racer's model

    npm run model -- path/to/their-ski.glb their-name

Then ask Claude Code to give that racer the model.
