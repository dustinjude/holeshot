# Holeshot

**The Velvet Mile** is the main game: a Las Vegas life sim with 16 destinations, a scheduled ensemble, weekly rent, home upgrades, paid shifts, romance, street heat and a race weekend every five days. Start in Room 17 with $200 and a bare ski. Use **Map** to travel, **Hustles** to find work, **People** to keep track of relationships and the phone for leads. Garage bills and groceries come out of the same wallet. The adults-only welcome screen also offers standalone racing.

**The Night Shift** follows sixteen original Vegas residents through eight three-chapter stories. Start **The 4:13 That Never Came** with Alma Quill at Room 17. Visit the Letter Yard for **A Letter That Casts Two Shadows**, or meet hydrophone pilot Farah Moss at Lake Mead for **The Quiet Hundred**. Dispatch tracks every lead, opening time and destination. Each ending changes what the residents remember and unlocks a different paid shift.

The city saves automatically in the browser for offline play. On Netlify, a private browser cookie identifies its database backup; it does not create an account or transfer saves between devices. Vegas does not import or erase the original city save. The old city address redirects to Vegas.

**Behind the Wheel** is a playable street getaway at Boulder Freight, from 8 p.m. to 4 a.m.
Take the $180 delivery or pick up a second box for $360 under heavier pursuit. Tap directions or use the arrow keys to
drive one block at a time. The patrols react to your moves, and your payout, respect, and heat carry back into the city.

**Black Satin** is the adults-only cabaret, open from 9 p.m. to 4 a.m. Meet shadow puppeteer Lev Arcos, work the booth, or bring him a lead from the Letter Yard.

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

Venue photos use Netlify AI Gateway and are saved in Netlify Blobs. The published site fills missing location images in the background; illustrations stand in offline. `HS_ART=off` stops new generation without removing existing photos. The You tab can switch venue photos off. Residents use bundled, original polygon models, not the photo service.

Then on the iPhone, open the link in Safari, tap Share, then Add to Home Screen. It opens full screen with its own
icon, and after the first visit it plays with no connection. Upload a new `dist` after changes; installed copies
update themselves.

## Vegas residents

Open **People**, select a local and choose **Inspect character model** to rotate their full-length figure or download its GLB. Portraits, full-body views and GLBs come from the same geometry in `src/vegas/models.mjs`. The playable roster and live dialogue use `src/vegas/locals.mjs`; authored scenes, leads and alternate endings live in `src/vegas/stories.mjs`. Existing Vegas lives retain their wallet, clock, home improvements and racing progress. The new residents begin with fresh relationships and story files.

## Add a racer's model

    npm run model -- path/to/their-ski.glb their-name

Then ask Claude Code to give that racer the model.
