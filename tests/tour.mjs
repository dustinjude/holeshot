// The story's screens in a phone-sized headless Chrome (docs/tour/tech.md 6.2, tests/tour.mjs, the UI part; §7 K4). It builds
// the test copy (node build.mjs --test), and serves it with the checker's fixture packs (tests/packs-fixture/good) in place of
// the real ones, compiled the way the build compiles packs, and js/tour.js assembled with the fixture's pack hashes. Then it
// plays: the adults-only gate, the first session's top bar (only the clock, cash and the phone), the five tabs, a scene in
// the cutscene sheet (.sheet.cine.full, the picture 3:4), holding to fast-forward and a reload resuming on its panel, a
// greeting, a chat, the map, a call that waits for a scene and rings at the start of a slot, a text from the phone, a date,
// "Skip to …" reaching the next fixed beat, the cut layout at 440×956, Safari's roughly 800 pt and 390×780 (the picture
// takes the height the text bands leave), nothing scrolling sideways, and Free play and back. Screenshots go to
// tests/out/tour-*.png. K5 adds the race week to this file.
//   node tests/tour.mjs        (CHROME=/path/to/chrome to choose the browser; TOUR_PORT=8791 for another port)
import {chromium} from 'playwright';
import {execFileSync, execSync} from 'node:child_process';
import {readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync, existsSync} from 'node:fs';
import {createServer} from 'node:http';
import {join, dirname, extname, normalize} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {compile} from '../tools/packs.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'tests', 'out');
const PORT = Number(process.env.TOUR_PORT) || 8791;
const TMP = mkdtempSync(join(tmpdir(), 'tour-ui-'));
mkdirSync(OUT, {recursive: true});
const T0 = Date.now(), fail = [];
const log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1).padStart(6) + 's', ...a);
const check = (ok, msg, why = '') => { log(ok ? 'ok  ' : 'FAIL', msg + (ok || !why ? '' : ': ' + why)); if (!ok) fail.push(msg); return ok; };

// ---------- the build and the fixture ----------
execFileSync(process.execPath, [join(ROOT, 'build.mjs'), '--test'], {stdio: 'inherit'});
const {packv} = compile({dir: join(ROOT, 'tests/packs-fixture/good'), out: join(TMP, 'packs'), lib: join(TMP, 'lib'),
  checkOpts: {rivals: [{id: 'vela', ri: 10}], proTour: [{c: 'kel'}]}});
// Marin's first beat gets four panels (the fixture's scenes have one), so holding and resuming have something to show.
{
  const f = join(TMP, 'packs/mia.json'), m = JSON.parse(readFileSync(f, 'utf8'));
  const b = m.lines.marin.beats.find(x => x.id === 'marin_arrive'), p0 = b.scene[0];
  b.scene = [p0, {...p0, cap: 'The second panel.'}, {...p0, who: [['marin', 'up']], say: [['marin', 'Third panel. Hold on.']], cap: undefined},
    {...p0, cap: 'The fourth panel, with the choices.'}];
  writeFileSync(f, JSON.stringify(m));
}
// A second copy of Miami with an opening in it (the fixture has none, so its seasons start as the kernel starts them): a
// page opened with ?open=1 is served this one, and plays "Four days earlier.", the entry form and "Last October" (K7).
{
  const m = JSON.parse(readFileSync(join(TMP, 'packs/mia.json'), 'utf8'));
  m.lines.open = {beats: [{id: 'open_freeze', ev: 'open', scene: [{kind: 'card', cap: 'Four days earlier.'}]},
    {id: 'open_october', ev: 'open', title: 'Last October', scene: [{kind: 'card', cap: 'Last October.'}], ch: [{t: 'Take the card', fx: {mood: 1}}]}]};
  mkdirSync(join(TMP, 'open/packs'), {recursive: true});
  writeFileSync(join(TMP, 'open/packs/mia.json'), JSON.stringify(m));
}
const read = p => readFileSync(join(ROOT, 'src', p), 'utf8').replace(/\n+$/, '');
let tourJs = read('tour/tour.js') + '\n';
for (const k of [...tourJs.matchAll(/^\/\/@([\w-]+)[ \t]*$/gm)].map(m => m[1])) tourJs = tourJs.replace('//@' + k + '\n', () => read(`tour/${k}.js`) + '\n');
tourJs = tourJs.replace('/*@packv*/null', () => JSON.stringify(packv));

const TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.css': 'text/css',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json'};
const DIST = join(ROOT, 'dist-test');
const server = createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  let body = null;
  if (p === '/js/tour.js') body = tourJs;
  // no service worker here: the fixture packs must not be cached against the real ones
  else if (p === '/sw.js') { res.writeHead(404).end(); return; }
  else {
    const opening = p === '/packs/mia.json' && /[?&]open=1/.test(req.headers.referer || '');
    const f = p.startsWith('/packs/') ? normalize(join(TMP, opening ? 'open' : '', p)) : normalize(join(DIST, p));
    if ((f.startsWith(TMP) || f.startsWith(DIST)) && existsSync(f)) body = readFileSync(f);
  }
  if (body == null) { res.writeHead(404).end('not found'); return; }
  res.writeHead(200, {'content-type': TYPES[extname(p)] || 'application/octet-stream', 'cache-control': 'no-store'}).end(body);
});
await new Promise(ok => server.listen(PORT, ok));

// ---------- one headless Chrome at a time on this machine ----------
// Only the browser's own processes count (matched by process name, never by command line, so the shell that started
// this test never matches): Chrome, Chromium and the headless shell.
const busy = () => { try { execSync("pgrep -x 'chrome|chromium|chromium-browse|headless_shell|chrome-headless'", {stdio: 'pipe'}); return true; } catch { return false; } };
for (let i = 0; busy() && i < 120; i++) { if (!i) log('waiting for another headless Chrome to finish'); await new Promise(r => setTimeout(r, 5000)); }
const exe = process.env.CHROME || (existsSync(chromium.executablePath()) ? undefined : '/opt/pw-browsers/chromium_headless_shell');
const browser = await chromium.launch({executablePath: exe,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])]});

const URL0 = `http://localhost:${PORT}/`;
async function newPage(w, h) {
  const ctx = await browser.newContext({viewport: {width: w, height: h}, deviceScaleFactor: 3, hasTouch: true, isMobile: true});
  // the test hooks (CITY.t), and street encounters held off (they roll under 0.3) so a move never meets one by chance
  await ctx.addInitScript(() => { window.__tourTest = 1; Math.random = () => 0.42; });
  const page = await ctx.newPage();
  page.setDefaultTimeout(20000);
  page.on('pageerror', e => check(false, 'page error: ' + e.message));
  return page;
}
// Reads from the story's shadow root.
const Q = (page, fn, arg) => page.evaluate(([src, arg]) => {
  const R = document.getElementById('tour').shadowRoot, t = window.CITY && window.CITY.t;
  const m = R.getElementById('sheet'), open = !!m && !m.hidden;
  const lab = b => b.getAttribute('aria-label') || b.textContent;
  return (0, eval)('(' + src + ')')({R, t, m, open, lab}, arg);
}, [fn.toString(), arg]);
const where = page => Q(page, ({t}) => `${t.S.leg} wd${t.wdNow()} ${t.slotId(t.S.sl)}`);
const sheet = page => Q(page, ({R, m, open}) => open ? {cls: m.className, title: m.querySelector('.ttl').textContent,
  body: [...m.querySelectorAll('.slate b, .words')].map(e => e.textContent).join(' ').trim(),
  labels: [...m.querySelectorAll('[data-ch]')].map(b => b.textContent), dots: m.querySelector('.dots').textContent,
  next: !m.querySelector('[data-nx]').hidden} : null);
const tap = (page, sel) => page.locator(sel).first().click();
async function next(page) { await tap(page, '#sheet [data-nx]:not([hidden])'); }
async function toEnd(page) { for (let g = 0; g < 30 && (await sheet(page))?.next; g++) await next(page); }
async function choose(page, re) {
  await toEnd(page);
  const s = await sheet(page);
  const i = re ? s.labels.findIndex(l => re.test(l)) : 0;
  if (i < 0) throw new Error(`no choice ${re} in "${s.title}": ${s.labels.join(' | ')}`);
  await tap(page, `#sheet [data-ch="${i}"]`);
}
// Closing scenes takes the first choice, except an optional ride (race.js's ride, dawn and practice seams), which would
// hand the page to the racing: the skip beside it is taken instead.
const NORIDE = /^(?!Ride it$|Ride the dawn lap$|Ride a lap$)/;
async function closeAll(page, max = 12) { for (let i = 0; i < max && await sheet(page); i++) await choose(page, NORIDE); }
// A button on the story's screen by its name (aria-label or text).
async function hit(page, re) {
  // marked first, then clicked as a person would, so the click lands on exactly the button found
  const found = await Q(page, ({R, lab}, src) => { const re = new RegExp(src);
    for (const b of R.querySelectorAll('[data-hit]')) b.removeAttribute('data-hit');
    const b = [...R.querySelectorAll('#phonev:not([hidden]) button'), ...(R.getElementById('phonev').hidden ? R.querySelectorAll('#kview button') : [])].find(b => re.test(lab(b)) && !b.disabled && !b.closest('[hidden]'));
    if (b) b.setAttribute('data-hit', '1'); return !!b; }, re.source);
  if (!found) throw new Error('no button ' + re + ' on the screen');
  if (process.env.TOUR_DEBUG) log('tap', re.source, await Q(page, ({R}) => { const b = R.querySelector('[data-hit]'); return b && [b.outerHTML.slice(0, 200), b.closest('[hidden]')?.id, getComputedStyle(b).display, b.getBoundingClientRect().height]; }));
  await page.locator('[data-hit="1"]').click();
}
const tab = (page, id) => tap(page, `#tabs [data-tab="${id}"]`);
const noSideways = (page, what) => Q(page, ({R}) => {
  const w = innerWidth, over = [...R.querySelectorAll('*')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > w + 1 || r.left < -1) && !e.closest('.cpic,.scene,.lays'); });
  return {doc: document.documentElement.scrollWidth, w, main: R.getElementById('main').scrollWidth, mainW: R.getElementById('main').clientWidth, over: over.slice(0, 3).map(e => e.className || e.tagName)};
}).then(r => check(r.doc <= r.w && r.main <= r.mainW && !r.over.length, `nothing scrolls sideways: ${what}`, JSON.stringify(r)));
// Every visible button is a tap target of at least 44 × 44.
const targets = (page, what) => Q(page, ({R, lab}) => [...R.querySelectorAll('button')].filter(b => { const r = b.getBoundingClientRect();
  return r.width && r.height && !b.closest('[hidden]') && getComputedStyle(b).visibility !== 'hidden'; })
  .map(b => { const r = b.getBoundingClientRect(); return [lab(b).trim().slice(0, 24), Math.round(r.width), Math.round(r.height)]; }).filter(([, w, h]) => w < 44 || h < 44))
  .then(bad => check(!bad.length, `every button is at least 44 × 44: ${what}`, JSON.stringify(bad)));
// Scenes made up on the spot, to push the bands: a 90-character caption, 90 wide characters, a caption and a line, seven
// long choices with ♥ and prices, a black panel with someone in it, and Skip on an untitled two-panel call.
const LONG = 'The rain comes in sideways off the bay and you tell yourself you will be fine, again, tonight.';
const WIDE = 'WWWWWWW MMMMMMM WWWWWWW MMMMMMM WWWWWWW MMMMMMM WWWWWWW MMMMMMM WWWWWWW MMMMMMM WWWWWWW MMMWW.';
async function bands(page, name) {
  const cutNow = (panels, ch, o) => page.evaluate(([panels, ch, o]) => { window.CITY.t.cut('Test', panels, ch.map(c => [c, 0]), o); }, [panels, ch, o]);
  for (const [k, pn] of [['a 90-character caption', {cap: LONG}], ['90 wide characters', {cap: WIDE}], ['a caption and a spoken line', {cap: LONG, say: [['marin', LONG]]}]]) {
    await cutNow([{bg: 'bay7', who: [['marin', 'flat']], ...pn}], ['Go on'], {});
    const r = await layout(page, `${name}, ${k}`);
    check(await Q(page, ({m}) => { const b = m.querySelector('.cband'); return b.scrollHeight <= b.clientHeight + 1 || b.classList.contains('clip'); }), `${name}, ${k}: the words fit the band`);
    await closeAll(page);
  }
  const many = ['Ask about the long night at the marina and the boat', 'Listen', 'Take Marin out: Stilt houses at sunset past the old pier · $80 ♥',
    'Flirt ♥', 'Buy a cafecito for the road and one for later · $4', 'Say something in your own words, carefully', 'Leave'];
  await cutNow([{bg: 'bay7', who: [['marin', 'up']], say: [['marin', 'Well?']]}], many, {});
  await layout(page, `${name}, seven long choices`);
  const ch = await Q(page, ({m}) => { const band = m.querySelector('.chs').getBoundingClientRect();
    return {scroll: m.querySelector('.chs').scrollHeight > m.querySelector('.chs').clientHeight, labels: [...m.querySelectorAll('[data-ch]')].map(b => b.textContent),
      bad: [...m.querySelectorAll('.ch')].map(b => { const r = b.getBoundingClientRect(), tl = b.querySelector('.tl'), t = tl && tl.getBoundingClientRect(), ct = b.querySelector('.ct');
        return {h: r.height, tail: !t || (t.right <= r.right + 0.5 && t.left >= r.left - 0.5 && t.width > 0), lines: Math.round(ct.getBoundingClientRect().height / parseFloat(getComputedStyle(ct).lineHeight)), label: b.textContent}; })
        .filter(x => x.h > 46.5 || !x.tail || x.lines > 2)}; });
  check(!ch.bad.length && ch.scroll && ch.labels.join('|') === many.join('|'), `${name}: past three choices the band scrolls; no label past two lines, every ♥ and price in view`, JSON.stringify(ch));
  await shot(page, `choices-${name}`);
  await closeAll(page);
  await cutNow([{bg: 'black', kind: 'black', who: [['marin', 'flat']], cap: 'Later.'}], ['Go on'], {});
  check(await Q(page, ({m}) => !m.querySelector('.face')), `${name}: a black panel shows no face`);
  await closeAll(page);
  await page.evaluate(() => window.CITY.t.cut('Call from Zed', [{kind: 'vc', who: [['marin', 'flat']], cap: 'One.'}, {kind: 'vc', who: [['marin', 'flat']], cap: 'Two.'}], [['Hang up', 0]], {src: 'zz'}));
  await tap(page, '#sheet [data-skip]');
  check(await Q(page, ({t}) => t.S.bl.includes('(Skipped) Call from Zed')), `${name}: Skip leaves a line in the backlog for a scene with no summary`);
  await closeAll(page);
}
const shot = (page, name) => page.screenshot({path: join(OUT, `tour-${name}.png`)});
// The cut layout (tech 4.11): the bands at their heights, the picture the height that is left, at most 587 and 3:4 of the width.
async function layout(page, name) {
  const r = await Q(page, ({m}) => {
    const h = s => { const e = m.querySelector(s); return e ? Math.round(e.getBoundingClientRect().height * 10) / 10 : -1; };
    const pic = m.querySelector('.cpic').getBoundingClientRect(), art = m.querySelector('.cpic .layer svg, .cpic .layer img');
    return {vh: innerHeight, vw: innerWidth, pic: Math.round(pic.height * 10) / 10, picW: pic.width, top: Math.round(pic.top), slate: h('.slate'), cap: h('.cband'), chs: h('.chs'), row: h('.row'),
      sh: m.scrollHeight, ch: m.clientHeight, vb: art && art.getAttribute('viewBox'), cls: m.className};
  });
  const bands = r.slate + r.cap + r.chs + r.row, want = Math.min(587, Math.min(r.vw, 440) * 4 / 3, r.vh - bands);
  check(/\bsheet\b.*\bcine\b.*\bfull\b/.test(r.cls) && r.slate === 32 && r.cap === 52 && r.chs === 156 && r.row === 44,
    `${name}: the bands are 32, 52, 156 and 44`, JSON.stringify(r));
  check(Math.abs(r.pic - want) <= 1 && r.sh <= r.ch && r.pic + bands <= r.vh + 1, `${name}: the picture takes the height left (${r.pic} of ${r.vh})`, JSON.stringify({want, ...r}));
  return r;
}

try {
  // ---------- 440 × 956, Dustin's phone ----------
  const page = await newPage(440, 956);
  await page.goto(URL0);
  await page.waitForFunction(() => window.CITY && window.CITY.t);
  check(await Q(page, ({R}) => !R.getElementById('gate').hidden && window.CITYON === true), 'the app opens in the story, on the adults-only gate');
  await shot(page, 'gate');
  await tap(page, '#adult');
  await page.waitForFunction(() => { const b = document.getElementById('tour').shadowRoot.getElementById('begin'); return b && !b.hidden; });
  await tap(page, '#begin');
  await page.waitForFunction(() => !document.getElementById('tour').shadowRoot.getElementById('sheet').hidden);
  // every pop-up as it appears: its words, whether a scene was open, how many showed, and which meters the bar had
  const watchToasts = () => page.evaluate(() => { const R = document.getElementById('tour').shadowRoot, box = R.getElementById('toasts'); window.__toasts = [];
    new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) window.__toasts.push({x: n.textContent, open: !R.getElementById('sheet').hidden,
      n: box.children.length, ids: [...R.querySelectorAll('#hud [id]')].map(e => e.id), at: performance.now()}); }).observe(box, {childList: true}); });
  await watchToasts();

  // the first session's top bar: only the clock, cash and the phone
  const hud = await Q(page, ({R}) => ({ids: [...R.querySelectorAll('#hud [id]')].map(e => e.id), text: R.getElementById('hud').textContent}));
  check(['clock', 'cash', 'phone'].every(i => hud.ids.includes(i)) && !['energy', 'mood', 'bag', 'bars', 'desc'].some(i => hud.ids.includes(i)),
    'the first session\'s top bar shows only the clock, cash and the phone', hud.ids.join(','));

  // the first scene, in the sheet: four panels, a tap advances, holding fast-forwards
  let s = await sheet(page);
  check(s && /sheet cine full/.test(s.cls) && s.title === 'Marin' && s.dots === '1 / 4' && s.next && !s.labels.length, 'L0\'s first beat plays in the cutscene sheet, panel 1 of 4, no choices yet', JSON.stringify(s));
  await shot(page, 'cut-440x956');
  await layout(page, '440x956 (installed)');
  await targets(page, 'a panel with Backlog, Skip and Next');
  await page.locator('#sheet .cpic').click();
  s = await sheet(page);
  check(s.dots === '2 / 4' && /second panel/.test(s.body), 'a tap on the picture advances', s.dots + ' ' + s.body);

  // a reload resumes the scene on its panel (S.cut)
  await page.reload();
  await page.waitForFunction(() => { const R = document.getElementById('tour').shadowRoot; return R.getElementById('sheet') && !R.getElementById('sheet').hidden; });
  await watchToasts();
  s = await sheet(page);
  check(s && s.title === 'Marin' && s.dots === '2 / 4', 'a reload resumes the scene on the panel it was on', JSON.stringify(s));

  const box = await page.locator('#sheet .cpic').boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(1300);
  await page.mouse.up();
  s = await sheet(page);
  check(s.dots === '4 / 4' && s.labels.join('|') === 'Stay a while|Not now', 'holding fast-forwards to the panel with the choices, and stops there', s.dots + ' ' + s.labels);
  await shot(page, 'choices');
  // Skip and the backlog
  check(await Q(page, ({m}) => m.querySelector('[data-skip]').hidden && !m.querySelector('[data-bl]').hidden), 'on the last panel Skip is gone and the backlog stays');
  await tap(page, '#sheet [data-bl]');
  check(await Q(page, ({m}) => /second panel/.test(m.querySelector('.blog').textContent)), 'the backlog holds the panels already seen');
  await tap(page, '#sheet [data-bl]');
  await choose(page, /Stay a while/);

  // Bay 7's seam card, then the first free slot: energy appears with its line
  s = await sheet(page);
  check(s && /Bay 7/.test(s.title), 'L0 wd1 Afternoon plays the bay7 seam card', JSON.stringify(s));
  await choose(page);
  check(await where(page) === 'L0 wd1 e' && !await sheet(page), 'then the Evening is a free slot', await where(page));
  const hud2 = await Q(page, ({R}) => ({ids: [...R.querySelectorAll('#hud [id]')].map(e => e.id), toasts: R.getElementById('toasts').textContent}));
  check(hud2.ids.includes('energy') && /Energy:/.test(hud2.toasts), 'energy joins the top bar once a slot has spent it, with one line saying what it is', JSON.stringify(hud2));

  // the five tabs
  const tabs = await Q(page, ({R}) => [...R.querySelectorAll('#tabs [data-tab]')].map(b => b.textContent.trim()));
  check(tabs.join(',') === 'Here,Map,Tour,People,You', 'five tabs: Here, Map, Tour, People, You', tabs.join(','));
  const here = await Q(page, ({R}) => ({next: R.getElementById('next')?.textContent, skip: R.getElementById('skipto')?.getAttribute('aria-label'), scene: !R.getElementById('scene').hidden,
    rest: [...R.querySelectorAll('#tabv button')].some(b => b.getAttribute('aria-label') === 'Rest')}));
  check(here.scene && /days to the line/.test(here.next) && /^Skip to /.test(here.skip) && here.rest, 'Here: the place, the Next line with the days to the line, Rest and "Skip to …"', JSON.stringify(here));
  const miami = page.locator('#here-walk3');
  await miami.click({trial: true});
  check(await miami.isVisible(), 'the 3D view is reachable from Here (tests/town.mjs goes in)');
  await shot(page, 'here');
  await noSideways(page, 'Here at 440');
  await targets(page, 'Here');
  await bands(page, '440x956');
  for (const id of ['map', 'tour', 'people', 'you']) {
    await tab(page, id);
    const ok = await Q(page, ({R}, id) => R.getElementById('kview').dataset.tab === id && R.querySelector(`#tabs [data-tab="${id}"]`).classList.contains('on'), id);
    check(ok, `the ${id} tab opens`);
    await shot(page, id);
    await noSideways(page, `${id} at 440`);
    await targets(page, `the ${id} tab`);
  }
  await tab(page, 'map');
  check(await Q(page, ({R}) => [...R.querySelectorAll('#map [data-go]')].some(b => b.getAttribute('aria-label') === 'Go to the club') && !!R.querySelector('#map .pin.me')),
    'the map shows the town\'s places, and where you are');
  await hit(page, /^Go to the club$/);
  check(await Q(page, ({R, t}) => t.S.at === 'club' && R.getElementById('kview').dataset.tab === 'here'), 'tapping a place on the map moves you there and shows Here');

  // a greeting: the face chip, the sheet, the picture 3:4
  await page.evaluate(() => Object.assign(window.CITY.t.pp('marin'), {b: 40, sp: 40}));
  await hit(page, /^Talk to Marin$/);
  s = await sheet(page);
  const art = await Q(page, ({m}) => { const r = m.querySelector('.cpic').getBoundingClientRect(), a = m.querySelector('.cpic .layer svg'); return {w: r.width, h: r.height, vb: a && a.getAttribute('viewBox'), par: a && a.getAttribute('preserveAspectRatio')}; });
  check(s && /^sheet cine full/.test(s.cls) && s.title === 'Marin' && /^Marin/.test(s.body), 'a greeting plays as .sheet.cine.full', JSON.stringify(s));
  check(art.vb === '0 0 300 400' && /slice/.test(art.par) && Math.abs(art.h / art.w - 4 / 3) < 0.01, 'its picture is 3:4, full width (440 × 587), cropped to cover', JSON.stringify(art));
  check(s.labels.some(l => /Ask about the work/.test(l)) && s.labels.includes('Listen') && s.labels.includes('Leave') && /\bmore\b/.test(s.cls),
    'the greeting carries the talk menu (past three choices, the rest scroll inside the band)', s.labels.join(' | '));
  await targets(page, 'the greeting\'s choices');
  await shot(page, 'greet');
  // a chat
  await choose(page, /Ask about the work/);
  s = await sheet(page);
  check(/Long hours, honest pay/.test(s.body), 'a chat plays its line', s.body);
  await choose(page, /Listen/);
  check(await where(page) === 'L0 wd1 n' && !await sheet(page), 'the chat\'s choice uses the slot', await where(page));

  // a call never rings during a scene: queued for tomorrow morning, where Marin's fixed beat plays, it waits for the scene
  await page.evaluate(() => window.CITY.t.S.calls.push({id: 'marin_call_r1', leg: 'L0', wd: 2, slot: 'm'}));
  await hit(page, /^Rest$/);
  s = await sheet(page);
  const pend = await Q(page, ({t}) => t.S.pend.slice());
  check(s && s.title === 'Marin' && !/k-ring/.test(s.cls) && pend.includes('call:marin_call_r1'), 'at the slot\'s start the call is queued, and the fixed scene plays: no ring during it', JSON.stringify({s, pend}));
  await choose(page, /Not now/);
  // the morning recap waits behind the scene too, as a card
  s = await sheet(page);
  if (s && /morning/.test(s.title)) {
    check(/k-card/.test(s.cls) && /Money/.test(s.body) && /Today/.test(s.body), 'the morning recap is one card: money, today', s.body);
    await shot(page, 'recap');
    await choose(page);
    s = await sheet(page);
  }
  check(s && /k-ring/.test(s.cls) && s.title === 'Call from Marin' && s.labels.join('|') === "Answer|Decline|Can't talk", 'once the scene is over the call rings: Answer, Decline, Can\'t talk', JSON.stringify(s));
  await shot(page, 'call');
  await choose(page, /Answer/);
  s = await sheet(page);
  check(s && /k-vc/.test(s.cls) && /Tell me everything/.test(s.body), 'answered, the call plays on video, your camera off', JSON.stringify(s));
  await shot(page, 'vc');
  await choose(page, /Tell it all/);
  // and a call due at a free slot rings at that slot's start
  await page.evaluate(() => { const t = window.CITY.t; t.S.bt.marin_call_r1 = undefined; delete t.S.bt.marin_call_r1; t.S.calls.push({id: 'marin_call_r1', leg: 'L0', wd: 2, slot: 'e'}); });
  await closeAll(page);
  const w0 = await where(page);
  if (w0 === 'L0 wd2 a') {
    check(!await sheet(page), 'nothing rings before the call\'s slot');
    await hit(page, /^Rest$/);
    s = await sheet(page);
    check(await where(page) === 'L0 wd2 e' && s && s.title === 'Call from Marin', 'a call due at a free slot rings as that slot starts', (await where(page)) + ' ' + JSON.stringify(s));
    await choose(page, /Decline/);
    check(await Q(page, ({t}) => t.S.clog && t.S.clog[0].st === 'dec' && t.S.clog[0].vm === 1), 'a declined call leaves a voicemail in Calls');
  } else check(false, 'the free slot after the morning is L0 wd2 a', w0);

  // a text, read from the phone
  await closeAll(page);
  const inbox = await Q(page, ({t}) => t.S.inbox.map(m => m.id));
  check(inbox.includes('marin_t_miss'), 'a text from Marin is waiting', inbox.join(','));
  const badge = await Q(page, ({R}) => R.querySelector('#phone .badge')?.textContent);
  check(+badge >= 1, 'the phone in the top bar carries a badge', String(badge));
  await tap(page, '#phone');
  const apps = await Q(page, ({R}) => [...R.querySelectorAll('#phonev [data-app]')].map(b => b.dataset.app).filter(Boolean));
  check(['messages', 'calls', 'feed', 'radio', 'bank'].every(a => apps.includes(a)) && !apps.includes('burner') && !apps.includes('lionel'),
    'the phone: Messages, Calls, Feed, Radio, Bank (no Burner, no Lionel yet)', apps.join(','));
  await shot(page, 'phone');
  await targets(page, 'the phone (Close)');
  await tap(page, '#phonev [data-app="calls"]');
  check(await Q(page, ({R}) => /Declined/.test(R.getElementById('phonev').textContent)), 'Calls lists the declined call');
  await targets(page, 'the phone\'s Calls (Back, Voicemail)');
  await tap(page, '#phonev [data-app=""]');
  await tap(page, '#phonev [data-app="messages"]');
  await hit(page, /^Text from Marin$/);
  s = await sheet(page);
  check(s && /k-phone/.test(s.cls) && /quiet without you/.test(s.body), 'a text plays as a phone panel', JSON.stringify(s));
  check(await Q(page, ({m}) => /quiet without you/.test(m.querySelector('.phonef .bub.txt')?.textContent || '')), 'the drawn thread shows the message in its bubble');
  await shot(page, 'text');
  await choose(page, /Same here/);
  check(await Q(page, ({t}) => !t.S.inbox.length && t.S.bt.marin_t_miss != null), 'answering it clears it, and takes no slot');
  await tap(page, '#phonev [data-app=""]');
  await tap(page, '#phonev [data-app="close"]');

  // a date: Marin is at the club in the evening; the stilt houses are an evening plan
  await closeAll(page);
  if (await where(page) !== 'L0 wd2 e') await page.evaluate(() => { const t = window.CITY.t; t.S.sl = 2; t.render(); });
  await tab(page, 'map');
  if (await Q(page, ({t}) => t.S.at !== 'club')) await hit(page, /^Go to the club$/);
  await tab(page, 'here');
  await page.evaluate(() => Object.assign(window.CITY.t.pp('marin'), {b: 40, sp: 40}));
  await hit(page, /^Talk to Marin$/);
  s = await sheet(page);
  const di = s.labels.findIndex(l => /Take Marin out: Stilt houses/.test(l));
  check(di >= 0, 'the greeting offers a date', s.labels.join(' | '));
  if (di >= 0) {
    await tap(page, `#sheet [data-ch="${di}"]`);
    s = await sheet(page);
    check(s && /Stilt houses at sunset/.test(s.title) && /Engines off/.test(s.body) && (await Q(page, ({t}) => t.S.at)) === 'dock', 'the date plays at its place', JSON.stringify(s));
    await shot(page, 'date');
    await choose(page, /Stay out late/);
  }
  await closeAll(page);

  // "Skip to …" reaches the next fixed beat
  await tab(page, 'here');
  const sk = await Q(page, ({R, t}) => ({lab: R.getElementById('skipto')?.getAttribute('aria-label'), nf: t.nextFixed()}));
  await hit(page, /^Skip to /);
  for (let i = 0; i < 12; i++) { s = await sheet(page); if (!s || s.title === sk.nf.label) break; await choose(page); }
  const at = await Q(page, ({t}) => t.S.dn * 4 + t.S.sl);
  check(s && s.title === sk.nf.label && at === sk.nf.abs, `"Skip to …" reaches the next fixed beat (${sk.lab})`, JSON.stringify({s, at, nf: sk.nf}));
  await shot(page, 'skipto');

  // ---------- Safari's roughly 800 pt, and 390 × 780 ----------
  for (const [w, h, name] of [[440, 800, 'safari'], [390, 780, '390x780']]) {
    await page.setViewportSize({width: w, height: h});
    await page.waitForTimeout(100);
    await layout(page, `${w}x${h}`);
    await shot(page, `cut-${name}`);
  }
  // the flight, the gap and the arrival: travel finishes once the next town's pack is in memory
  for (let i = 0; i < 6; i++) { await closeAll(page); await page.waitForTimeout(300); }
  await page.waitForFunction(() => { const t = window.CITY.t; return !t.S.trip && t.S.leg === 'R1'; });
  await closeAll(page);
  if (process.env.TOUR_DEBUG) log(await where(page), JSON.stringify(await sheet(page)), await Q(page, ({R, t}) => [R.getElementById('kview').hidden, t.S.pend, !!t.S.trip, JSON.stringify(t.S.trip), (() => { const b = R.querySelector('#tabs [data-tab="here"]'); const r = b.getBoundingClientRect(); return [r.x, r.y, r.width, r.height, getComputedStyle(R.getElementById('kview')).display, document.elementFromPoint(r.x + 5, r.y + 5)?.id]; })()]));
  for (const id of ['here', 'map', 'tour', 'people', 'you']) { await tab(page, id); await noSideways(page, `${id} at 390`); await targets(page, `the ${id} tab at 390`); }
  await tab(page, 'here');
  await bands(page, '390x780');
  await shot(page, 'here-390');

  // ---------- Free play and back ----------
  await page.setViewportSize({width: 440, height: 956});
  await tab(page, 'you');
  await tap(page, '#tabv [data-free]');
  const fp = await page.evaluate(() => ({host: document.getElementById('tour').hidden, on: window.CITYON, setup: !document.getElementById('start').hidden}));
  check(fp.host && fp.on === false && fp.setup, 'Free play hands the page to the racing\'s setup', JSON.stringify(fp));
  await shot(page, 'free');
  await page.locator('#toCity').click();
  const back = await page.evaluate(() => ({host: document.getElementById('tour').hidden, on: window.CITYON}));
  check(!back.host && back.on === true && await Q(page, ({R}) => !R.getElementById('kview').hidden), '"Back to the tour" brings the story back', JSON.stringify(back));
  // the pop-ups, all run long
  const ts = await page.evaluate(() => window.__toasts);
  const meter = {Energy: 'energy', Mood: 'mood', Dirty: 'bag', Heat: 'bars'};
  check(ts.length > 0 && !ts.some(x => x.open), 'no pop-up appears while a scene is open', JSON.stringify(ts.filter(x => x.open).slice(0, 3)));
  check(!ts.some(x => x.n > 2), 'at most two pop-ups show at once', JSON.stringify(ts.filter(x => x.n > 2).slice(0, 3)));
  check(!ts.some(x => { const k = x.x.split(' ')[0]; return meter[k] && /[+-]\d/.test(x.x) && !x.ids.includes(meter[k]); }), 'no pop-up for a meter the top bar does not show yet',
    JSON.stringify(ts.filter(x => meter[x.x.split(' ')[0]] && !x.ids.includes(meter[x.x.split(' ')[0]])).slice(0, 3)));
  check(!ts.some((x, i) => ts.some((y, j) => j > i && y.x === x.x && y.at - x.at < 5)), 'changes to the same thing are merged into one pop-up');

  // ---------- the opening and the entry form (K7), at 440 × 956 ----------
  {
    const po = await newPage(440, 956);
    await po.goto(URL0 + '?open=1');
    await tap(po, '#adult');
    await po.waitForFunction(() => { const b = document.getElementById('tour').shadowRoot.getElementById('begin'); return b && !b.hidden; });
    await tap(po, '#begin');
    const s0 = await sheet(po);
    check(s0 && /Four days earlier/.test(s0.body) && await Q(po, ({R, t}) => t.S.made === 0 && R.getElementById('kview').hidden), 'Begin plays the opening first, before the season is made', JSON.stringify(s0));
    await choose(po);
    await po.waitForTimeout(500);
    const mk = await Q(po, ({R}) => {
      const host = document.getElementById('tour'), box = id => { const r = R.getElementById(id).getBoundingClientRect(); return {t: Math.round(r.top), b: Math.round(r.bottom), l: Math.round(r.left), r: Math.round(r.right)}; };
      const hud = document.getElementById('hud').getBoundingClientRect(), top = R.querySelector('.mk-top').getBoundingClientRect();
      return {up: !R.getElementById('mk').hidden, cls: host.className, on: window.CITYON, kind: window.__hs.state().kind, bg: getComputedStyle(host).backgroundImage,
        win: box('mk-win'), form: box('mkf'), hud: Math.round(hud.bottom), top: Math.round(top.bottom), over: document.elementFromPoint(220, 20) === host, vw: innerWidth, doc: document.documentElement.scrollWidth,
        first: R.getElementById('mk-first').value, num: R.getElementById('mk-num').value, miami: R.querySelector('#mk [data-ski="miami"]').classList.contains('on')};
    });
    check(mk.up && /\bmk\b/.test(mk.cls) && mk.on === false && mk.kind === 'preview', 'the entry form is up over the racing\'s turntable', JSON.stringify(mk));
    check(mk.bg === 'none' && mk.win.b - mk.win.t >= 120 && mk.form.t >= mk.win.b - 1 && mk.form.b <= 957, 'the layer is see-through in the window between the top band and the form', JSON.stringify(mk));
    check(mk.over && mk.top >= mk.hud - 14, 'the top band covers the race page\'s header', JSON.stringify({hud: mk.hud, top: mk.top}));
    check(mk.first === 'Dustin' && mk.num === '40' && mk.miami && mk.doc <= mk.vw, 'it opens on Dustin Charrier #40 and the Miami ski; nothing scrolls sideways', JSON.stringify(mk));
    await targets(po, 'the entry form');
    await shot(po, 'create');
    await po.locator('#mk-num').fill('116');
    await tap(po, '#mk-go');
    check(await Q(po, ({R}) => !R.getElementById('mk').hidden && /taken/.test(R.getElementById('mk-err').textContent)), 'a roster number is refused on the form');
    await po.locator('#mk-first').fill('Ana'); await po.locator('#mk-last').fill('Reyes'); await po.locator('#mk-num').fill('77');
    await po.keyboard.press('ArrowUp'); await po.keyboard.press('Escape');
    check(await po.evaluate(() => { const s = window.__hs.state(); return s.mode === 'idle' && !s.paused && window.CITYON === false; }), 'keys typed on the form are not the racing\'s');
    await tap(po, '#mk [data-ski="paint"]');
    await po.waitForTimeout(600);
    await shot(po, 'create-paint');
    await tap(po, '#mk-go');
    const me = await po.evaluate(() => ({me: window.HS.racer().me, on: window.CITYON, cls: document.getElementById('tour').className}));
    check(me.me.full === 'Ana Reyes' && me.me.num === 77 && !me.me.model && me.on === true && !/\bmk\b/.test(me.cls), 'signing saves the racer through HS.racer (a painted ski: no model) and puts the turntable away', JSON.stringify(me));
    const s1 = await sheet(po);
    check(s1 && s1.title === 'Last October', '"Last October" follows the form', JSON.stringify(s1));
    await choose(po, /Take the card/);
    check(await Q(po, ({t}) => t.S.made === 1 && t.S.op == null && t.S.me.num === 77 && t.S.bt['#L0|1|m'] != null), 'the opening ends with the season made and day one\'s arrive seam filled');
    await closeAll(po);
    // the People tab's empty state, the map's labels, and a pop-up put away by the next tap
    await tab(po, 'people');
    check(await Q(po, ({R}) => !!R.querySelector('#tabv [data-person]') || /People you meet show up here/.test(R.getElementById('tabv').textContent)), 'the People tab lists who you know, or says nobody yet');
    await shot(po, 'people-day1');
    await tab(po, 'map');
    const pins = await Q(po, ({R}) => { const mp = R.getElementById('map').getBoundingClientRect();
      return [...R.querySelectorAll('#map .pn')].map(e => { const r = e.getBoundingClientRect(); return {x: e.textContent, in: r.left >= mp.left - 1 && r.right <= mp.right + 1 && r.bottom <= mp.bottom + 1, lines: Math.round(r.height / parseFloat(getComputedStyle(e).lineHeight))}; })
        .filter(x => !x.in || x.lines > 2); });
    check(!pins.length, 'every map label is inside the map, on at most two lines', JSON.stringify(pins));
    await Q(po, ({t}) => { t.HOOK.toast(['A note that stays six seconds']); });
    await po.waitForTimeout(600);
    const has = () => Q(po, ({R}) => [...R.getElementById('toasts').children].some(e => /six seconds/.test(e.textContent)));
    // Earlier pop-ups may still be on screen, so this one can wait its turn: give it up to ten seconds to come out.
    let up = await has();
    for (let i = 0; !up && i < 20; i++) { await po.waitForTimeout(500); up = await has(); }
    await po.waitForTimeout(450);
    await tab(po, 'here');
    check(up && !(await has()), 'a pop-up is put away by the next tap', 'showing before the tap: ' + up);
    await po.context().close();
  }
} catch (e) {
  check(false, 'the run: ' + String(e.stack || e).split('\n').slice(0, process.env.TOUR_DEBUG ? 30 : 3).join(' '));
} finally {
  await browser.close();
  server.close();
  rmSync(TMP, {recursive: true, force: true});
}
console.log(`\n${fail.length ? fail.length + ' failed' : 'all passed'} in ${((Date.now() - T0) / 1000).toFixed(0)} s; screenshots in tests/out/tour-*.png`);
process.exit(fail.length ? 1 : 0);
