# Holeshot

**The Velvet Mile** is the main game: a Las Vegas life sim with 16 destinations, a scheduled ensemble, weekly rent, home upgrades, paid shifts, romance, street heat and a race weekend every five days. Start in Room 17 with $200 and a bare ski. Use **Map** to travel, **Hustles** to find work, **People** to keep track of relationships and the phone for leads. Garage bills and groceries come out of the same wallet. The adults-only welcome screen also offers standalone racing.

For **The Missing Encore**, visit the Velvet Mile showroom after 10 p.m. Pick Ruby or Orrin, follow up at the Split Rail on a later day, and race Kit at Lake Mead. Finish or retire, then decide who gets the recording on Fremont Walk. For **No Vacancy**, read the offer on your motel door starting on day two. Your decision at the laundry can unlock a new source of income or damage your landlady’s trust. Neither storyline ends your life or suspends the daily schedule.

The city saves automatically in the browser for offline play. On Netlify, a private browser cookie identifies its database backup; it does not create an account or transfer saves between devices. Vegas does not import or erase the original city save. The old city address redirects to Vegas.

**Behind the Wheel** is a playable street getaway at Boulder Freight, from 8 p.m. to 4 a.m.
Take the $180 delivery or pick up a second box for $360 under heavier pursuit. Tap directions or use the arrow keys to
drive one block at a time. The patrols react to your moves, and your payout, respect, and heat carry back into the city.

**Black Satin** is the adults-only cabaret, open from 9 p.m. to 4 a.m. Catch Jules's
set, work a paid shift with Silas, or talk to Lydia about the old supper club. From Day 2 at 10 p.m., **The House Cut**
starts with a camera bag left by the door.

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

In The Velvet Mile, tap a character and select **Say something in your own words** to type a line. On Netlify, Claude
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

## Vegas cast references

At Black Satin from 10 p.m. to 4 a.m., choose **Rehearse the lights with Jules** to try the three-cue lighting rehearsal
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
