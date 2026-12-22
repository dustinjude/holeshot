// The walkable Miami as a view of the one story (src/tour/town.js and app/), in a phone-sized headless Chrome. It builds
// the test copy and the app into it, starts a season with the real packs in Miami, steps into 3D, and checks that both
// sides show the same place, people, day and money: walking between decks, a talk in front of the 3D person, a job's
// pay, resting, the map to a place with no 3D and back, someone walking with you, the bay and a practice race, the frame
// going when a story race takes the screen and coming back after, a reload, and /n/ by itself. Screenshots go to
// tests/out/town-*.png.
//   node tests/town.mjs        (npm run test:town; CHROME=/path/to/chrome; TOWN_PORT=8795; TOWN_BUILD=0 keeps the copy that is there)
import {chromium} from 'playwright';
import {execFileSync} from 'node:child_process';
import {mkdirSync, readFileSync} from 'node:fs';
import {createServer} from 'node:http';
import {join, dirname, extname, normalize} from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), DIST = join(ROOT, 'dist-test'), OUT = join(ROOT, 'tests/out');
const PORT = Number(process.env.TOWN_PORT) || 8795;
mkdirSync(OUT, {recursive: true});
if (process.env.TOWN_BUILD !== '0') {
  execFileSync(process.execPath, [join(ROOT, 'build.mjs'), '--test'], {stdio: 'inherit'});
  execFileSync(join(ROOT, 'node_modules/.bin/vite'), ['build', '--config', 'app/vite.config.ts', '--outDir', join(DIST, 'n'), '--logLevel', 'warn'], {cwd: ROOT, stdio: 'inherit'});
}
const T0 = Date.now(), fail = [];
const log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1).padStart(6) + 's', ...a);
const ok = (c, msg, why = '') => { log(c ? 'ok  ' : 'FAIL', msg + (c || why === '' ? '' : ': ' + (typeof why === 'string' ? why : JSON.stringify(why)))); if (!c) fail.push(msg); };

const TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg'};
const server = createServer((q, r) => {
  let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
  try { const b = readFileSync(join(DIST, normalize(p))); r.writeHead(200, {'content-type': TYPES[extname(p)] || 'application/octet-stream'}).end(b); }
  catch { r.writeHead(404).end(); }
}).listen(PORT);
const exe = process.env.CHROME;
const browser = await chromium.launch({...(exe ? {executablePath: exe} : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox']});
const ctx = await browser.newContext({viewport: {width: 440, height: 956}, deviceScaleFactor: 1, hasTouch: true, isMobile: true, serviceWorkers: 'block'});
await ctx.route(/fonts\.g/, r => r.abort());
const page = await ctx.newPage(), errors = [];
page.on('pageerror', e => errors.push(e.message.slice(0, 200)));
await page.addInitScript(() => { window.__tourTest = 1; try { localStorage.setItem('tour.adult', '1'); } catch (e) {} });

const URL0 = `http://localhost:${PORT}/`;
const boot = async () => { await page.goto(URL0); await page.waitForFunction(() => window.CITY && CITY.t && CITY.t.S && window.__hs, null, {timeout: 30000}); };
const st = f => page.evaluate(f);
const T = () => page.evaluate(() => { const s = CITY.t.S, w = CITY.town.scene(); return {at: s.at, dn: s.dn, sl: s.sl, cash: s.cash, people: w && w.people.map(p => p.id), scene: w}; });
const W = f => page.frames().find(x => x.url().includes('/n/')).evaluate(f);
const until = async (f, ms = 20000) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await f()) return true; } catch {} await page.waitForTimeout(150); } return false; };
const click = sel => page.evaluate(s => { const b = document.getElementById('tour').shadowRoot.querySelector(s); if (b) b.click(); return !!b; }, sel);
const shot = n => page.screenshot({path: join(OUT, `town-${n}.png`)});
// Any scene or street encounter the walk rolled is answered with its first choice, so nothing here depends on chance.
const settle = () => page.evaluate(() => { const R = document.getElementById('tour').shadowRoot; for (let i = 0; i < 60; i++) { const m = R.querySelector('.sheet:not([hidden])'); if (!m) return true;
  const b = [...m.querySelectorAll('[data-skip]:not([hidden]),[data-nx]:not([hidden]),[data-ch]:not([disabled])')][0]; if (!b) return false; b.click(); } return false; });
const quiet = () => st(() => { CITY.t.S.sst = CITY.t.now(); });

try {
  await boot();
  await st(() => { const t = CITY.t; t.S = Object.assign(t.fresh(), {made: 1, at: 'basin', dn: 3, sl: 1, cash: 4321, en: 80, c: 'mia'}); t.S.sst = t.now(); t.S.pend = []; t.render(); });
  await settle();
  ok(await st(() => !!document.getElementById('tour').shadowRoot.querySelector('#here-walk3')), 'the Basin offers one way into 3D');
  ok(await st(() => [...document.getElementById('tour').shadowRoot.querySelectorAll('.hub-hero,#go3dLink')].length === 1), 'and only one');
  await shot('here');
  await click('#here-walk3');
  ok(await until(() => st(() => !!document.getElementById('town3'))), 'the frame opens');
  ok(await until(async () => (await st(() => document.getElementById('tour').classList.contains('town3d'))) && (await W(() => !!window.__town)), 60000), 'the city comes up under the story');
  await page.waitForTimeout(6000);
  const a = await T(), sc = await W(() => ({s: window.__nextWorld.scene(), l: window.__nextWorld.lodSummary(), loc: window.__nextWorld.location()}));
  ok(sc.loc === 'basin' && sc.s.at === a.at && sc.s.day === a.dn, 'both stand in the same place on the same day', [a.at, sc.s.at, sc.loc]);
  const drawn = sc.l.npcs.map(n => n.id);
  ok(a.people.length > 0 && a.people.every(k => drawn.includes(k)), 'everyone the story has there is drawn', {story: a.people, drawn});
  await shot('basin');

  // a talk, in front of the 3D person
  const who = a.scene.people.find(p => p.at === 'basin' && !p.beat) || a.scene.people[0];
  await W(`window.__nextWorld.engageNpc(${JSON.stringify(who.id)})`);
  ok(await until(() => st(() => CITY.t.open())), 'tapping someone opens the story\'s own talk', who.id);
  await page.waitForTimeout(2500);
  const see = await st(() => document.getElementById('tour').shadowRoot.querySelector('.sheet').classList.contains('see3d'));
  log('     played in front of 3D:', see);
  await shot('talk'); await settle();
  ok((await st(() => CITY.t.pp ? !!CITY.t.pp(Object.keys(CITY.t.S.pp)[0]) : true)) && !(await st(() => CITY.t.open())), 'and closes back to the city');

  // walking to another deck
  await quiet(); await W(() => window.__nextWorld.teleport(-8, 0.6));
  ok(await until(() => st(() => CITY.t.S.at === 'window'), 15000), 'standing at the café a moment is going to Café Sereno'); await settle();
  await quiet(); await W(() => window.__nextWorld.engageHotspot('bay7'));
  await page.waitForTimeout(600);
  ok(await st(() => CITY.t.S.at === 'bay7' && CITY.t.open()), 'Bay 7 opens Ski & setup there'); await shot('ski'); await st(() => { CITY.t.HOOK.shut(); CITY.t.render(); });

  // money and time are one
  await st(() => { CITY.t.S.cash = 987; CITY.t.render(); });
  const sl0 = await st(() => CITY.t.now());
  await W(() => window.__nextWorld.engageHotspot('home_door')); await page.waitForTimeout(2500);
  ok(await W(() => window.__nextWorld.location() === 'home'), 'the loft is upstairs'); await shot('loft');
  await W(() => window.__nextWorld.engageHotspot('home_bed')); await page.waitForTimeout(500);
  const sl1 = await st(() => CITY.t.now());
  ok(sl1 === sl0 + 1, 'the bed rests one part of the day, in the story', [sl0, sl1]); await settle();
  ok(await until(async () => { const [x, y] = [await T(), await W(() => window.__nextWorld.scene())]; return x.scene.slot === y.slot && x.dn === y.day; }), 'and the light in 3D follows');

  // to do, map, a place without 3D
  await quiet(); await click('.t3next'); await page.waitForTimeout(400); await shot('todo');
  ok(await st(() => !!document.getElementById('tour').shadowRoot.querySelector('.t3sheet')), 'the strip opens what there is to do'); await click('.t3next');
  await click('[data-tab="map"]'); await page.waitForTimeout(400); await shot('map');
  ok(await st(() => document.getElementById('town3').style.visibility === 'hidden'), 'the map covers the city, which stops drawing');
  await st(() => { CITY.t.go('casa'); CITY.t.render(); }); await click('[data-tab="here"]'); await settle();
  ok(await st(() => !document.getElementById('tour').classList.contains('town3d')), 'a place with no 3D is its photograph'); await shot('casa');
  await quiet(); await click('#here-walk3'); await settle();
  ok(await st(() => CITY.t.S.at === 'basin' && document.getElementById('tour').classList.contains('town3d')), 'and its button walks you to the Basin and back into 3D');
  for (const [at, loc] of [['dock', 'sandbar'], ['stilt', 'stiltsville'], ['basin', 'basin']]) {
    await quiet(); await st(`CITY.t.S.at='${at}';CITY.t.render()`); await settle(); await page.waitForTimeout(loc === 'basin' ? 1500 : 5000);
    ok(await until(() => W(`window.__nextWorld.location()==='${loc}'`)), `${at} is the ${loc}`); await shot(loc + '2');
  }

  // someone walks with you
  await st(() => { const k = CITY.town.scene().people.find(p => !p.cold); if (k) { CITY.t.pp(k.id).met = 1; window.__k = k.id; CITY.town.follow(k.id); } });
  ok(await st(() => !!window.__k && CITY.town.scene().comp === window.__k), 'someone met can walk with you');

  // the bay and a practice race: the app's own screens, and nothing in the story moves
  const s0 = JSON.stringify(await st(() => [CITY.t.S.cash, CITY.t.now(), CITY.t.S.at]));
  await W(() => window.__nextWorld.engageHotspot('launch')); await page.waitForTimeout(400); await shot('skimenu'); await W(() => window.__nextWorld.closeSheet());
  await W(() => window.__nextWorld.enterCruise()); await page.waitForTimeout(3000); await shot('bay');
  ok(await st(() => document.getElementById('tour').classList.contains('town3full')), 'the bay has the whole screen');
  await W(() => window.__nextWorld.enterRace()); await page.waitForTimeout(3000); await shot('practice');
  await W(() => window.__nextWorld.enterWaterfront()); await page.waitForTimeout(1200);
  ok(JSON.stringify(await st(() => [CITY.t.S.cash, CITY.t.now(), CITY.t.S.at])) === s0, 'neither spends time or money');
  ok(await st(() => !document.getElementById('tour').classList.contains('town3full')), 'and the story\'s bars are back');

  // the racing takes the screen, and gives it back
  await st(() => { document.getElementById('tour').hidden = true; });
  ok(await until(() => st(() => !document.getElementById('town3')), 4000), 'a race on screen takes the city off the page');
  await st(() => { document.getElementById('tour').hidden = false; });
  ok(await until(() => st(() => document.getElementById('tour').classList.contains('town3d')), 60000), 'and it comes back after');

  // sideways scroll, a reload, and the page by itself
  ok(await st(() => document.documentElement.scrollWidth <= innerWidth), 'nothing scrolls sideways');
  await boot(); await st(() => { CITY.t.begin(); }); await settle();
  ok(await until(() => st(() => !!document.getElementById('town3')), 5000), 'a reload comes back to the 3D view');
  await page.goto(URL0 + 'n/'); ok(await until(() => page.url() === URL0, 15000), '/n/ by itself is the story, in 3D', page.url());
  ok(errors.length === 0, 'no page errors', errors.slice(0, 4).join(' | '));
} catch (e) { ok(false, 'the test ran to the end', String(e && e.message).slice(0, 400)); await shot('stuck').catch(() => {}); log(errors.slice(0, 4).join(' | ')); }
await browser.close(); server.close();
log(fail.length ? 'FAILED ' + fail.length : 'all passed'); process.exit(fail.length ? 1 : 0);
