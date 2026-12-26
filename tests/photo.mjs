// Plate One's photographs in the client (docs/tour/tech.md 4.14, §6.2 tests/photo.mjs, §7 P3), in a phone-sized headless
// Chrome against a stand-in for the server: /api/tour-art (which pictures exist, scoped by ?c=), a maker that takes a
// moment (/api/tour-art-make), the pictures as labelled placeholders (/api/tour-art/<tag>/<key> and the Image CDN's
// /.netlify/images), and the pin endpoint (/api/tour-art-pin), all on localhost. It builds the test copy, serves it with
// the checker's fixture packs (tests/packs-fixture/good) the way tests/tour.mjs does, and checks: nothing is asked for
// before the 18+ answer; ?c= names the town; the right kit for a person, place, light, mood and casting; a two-casting
// panel never shows another casting's picture (its own, else its own casting's establishing shot, else the place photo
// with face chips); people cut out of their portraits standing in the place, one or two, on a call, and their whole
// portrait where the place has no photograph; a picture made while its panel is open dissolves in; a non-♥ call shows the anchor in the call's mood;
// the drawn stand-in by place kind; the 3:4 and 1:1 sizes and the fallbacks (the original, then the drawing); two asks at
// a time, a pause after a failure, nothing asked while the story is hidden; the Photos/Drawn switch; the wall, with
// Approve and Reject only once the pin token is typed, and the token sent only as x-pin-token to /api/tour-art-pin; and,
// with the real service worker, pictures kept offline in tour-art-1 and pruned for a town you have left, keeping a
// follower's, an hv_ holder's and epi.json's. Every request off localhost is refused (the page's web fonts are the only
// ones allowed to have been tried), so it says nothing about the real pictures.
//   node tests/photo.mjs        (CHROME=/path/to/chrome to choose the browser; PHOTO_PORT=8792 for another port)
import {chromium} from 'playwright';
import {execFileSync, execSync} from 'node:child_process';
import {readFileSync, readdirSync, mkdirSync, mkdtempSync, rmSync, existsSync} from 'node:fs';
import {createServer} from 'node:http';
import {createHash} from 'node:crypto';
import {join, dirname, extname, normalize} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {compile} from '../tools/packs.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'tests', 'out');
const PORT = Number(process.env.PHOTO_PORT) || 8792;
const TMP = mkdtempSync(join(tmpdir(), 'tour-photo-'));
mkdirSync(OUT, {recursive: true});
const T0 = Date.now(), fail = [];
const log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1).padStart(6) + 's', ...a);
const check = (ok, msg, why = '') => { log(ok ? 'ok  ' : 'FAIL', msg + (ok || !why ? '' : ': ' + why)); if (!ok) fail.push(msg); return ok; };
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ---------- the build and the fixture ----------
execFileSync(process.execPath, [join(ROOT, 'build.mjs'), '--test'], {stdio: 'inherit'});
const {packv} = compile({dir: join(ROOT, 'tests/packs-fixture/good'), out: join(TMP, 'packs'), lib: join(TMP, 'lib'),
  checkOpts: {rivals: [{id: 'vela', ri: 10}], proTour: [{c: 'kel'}]}});
const read = p => readFileSync(join(ROOT, 'src', p), 'utf8').replace(/\n+$/, '');
let tourJs = read('tour/tour.js') + '\n';
for (const k of [...tourJs.matchAll(/^\/\/@([\w-]+)[ \t]*$/gm)].map(m => m[1])) tourJs = tourJs.replace('//@' + k + '\n', () => read(`tour/${k}.js`) + '\n');
tourJs = tourJs.replace('/*@packv*/null', () => JSON.stringify(packv));
// Pictures of people that ship with the app, as build.mjs lists them: lise and bram cut out, omar's whole portrait.
const PPL = {cut: {'kel-lise-flat': 'c1c1c1c1', 'kel-bram-flat': 'c2c2c2c2'}, face: {'kel-omar-flat': 'f1f1f1f1'}, tall: ['kel-bram-flat']};
if (tourJs.split('/*@people*/null').length !== 2) throw new Error('photo.js needs exactly one /*@people*/null');
tourJs = tourJs.replace('/*@people*/null', () => JSON.stringify(PPL));
const PK = c => JSON.parse(readFileSync(join(TMP, 'packs', c + '.json'), 'utf8'));
const KEL = PK('kel');

// ---------- the stand-in server ----------
// The catalog the compiler wrote, by catalog file; ?c= answers for that town plus tr, mia and epi, as tour-art.mts does.
const CAT = {};
for (const f of readdirSync(join(TMP, 'lib', 'catalog'))) if (f !== 'index.json') CAT[f.replace('.json', '')] = JSON.parse(readFileSync(join(TMP, 'lib', 'catalog', f), 'utf8'));
const ALL = Object.assign({}, ...Object.values(CAT));
const scope = c => Object.keys(Object.assign({}, CAT[c] || {}, CAT.tr, CAT.mia, CAT.epi));
// A salt gives a picture a new tag, as a remake would, so a test can show it at addresses the page has never loaded.
const SALT = {};
const tagFor = k => createHash('sha256').update(k + (SALT[k] || '')).digest('hex').slice(0, 10);
const TOKEN = 'pin-token-for-the-test-0123456789';
const A = {on: true, ready: {}, busy: new Set(), gone: [], hold: new Set(), slow: 700, make: 202, nocdn: false, dead: new Set(), peak: 0,
  held: new Set(), posts: [], lists: [], cdn: [], raw: [], pins: {}, rejects: {}, pinPosts: [], reqs: []};
const ready = (...ks) => { for (const k of ks.flat()) A.ready[k] = tagFor(k); };
const unready = (...ks) => { for (const k of ks.flat()) delete A.ready[k]; };
// Pictures on hold are taken and shown as being made, but finished only when released.
const release = () => { for (const k of A.held) setTimeout(() => { A.busy.delete(k); if (ALL[k]) ready(k); }, A.slow); A.held.clear(); A.hold.clear(); };
// A placeholder picture: the key written on a colour of its own, at the catalog's shape.
const hue = k => [...k].reduce((a, ch) => (a * 17 + ch.charCodeAt(0)) % 360, 0);
const picture = k => { const sq = ALL[k]?.ar === '1:1', w = sq ? 256 : 300, h = sq ? 256 : 400;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="hsl(${hue(k)},45%,35%)"/><text x="${w / 2}" y="${h / 2}" text-anchor="middle" font-family="sans-serif" font-size="18" fill="#fff">${k}</text></svg>`; };
const TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.css': 'text/css',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json'};
const DIST = join(ROOT, 'dist-test');
const json = (res, o, st = 200) => res.writeHead(st, {'content-type': 'application/json', 'cache-control': 'no-store'}).end(JSON.stringify(o));
const svg = (res, k) => res.writeHead(200, {'content-type': 'image/svg+xml', 'cache-control': 'no-store'}).end(picture(k));
const server = createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x'), p = decodeURIComponent(u.pathname);
  let body = '';
  for await (const ch of req) body += ch;
  A.reqs.push({method: req.method, url: req.url, headers: req.headers, body});
  if (p === '/api/tour-art') {
    const c = u.searchParams.get('c') || 'tr', ks = scope(c), rd = {};
    A.lists.push(c);
    for (const k of ks) if (A.ready[k]) rd[k] = A.ready[k];
    return json(res, {on: A.on, total: ks.length, ready: rd, rest: ks.filter(k => !A.ready[k]), busy: [...A.busy], gone: A.gone, c});
  }
  if (p === '/api/tour-art-make' && req.method === 'POST') {
    const k = JSON.parse(body).key;
    A.posts.push(k);
    if (A.make !== 202) return res.writeHead(A.make).end('no');
    A.busy.add(k); A.peak = Math.max(A.peak, A.busy.size);
    if (!A.hold.has(k)) setTimeout(() => { A.busy.delete(k); if (ALL[k]) ready(k); }, A.slow);
    else A.held.add(k);
    return res.writeHead(202).end('');
  }
  let m = /^\/api\/tour-art\/([a-f0-9]+)\/([a-z0-9-]+)$/.exec(p);
  if (m) { A.raw.push(m[2]); return A.ready[m[2]] === m[1] && !A.dead.has(m[2]) ? svg(res, m[2]) : res.writeHead(404).end('no'); }
  if (p === '/.netlify/images') {
    const src = u.searchParams.get('url') || '', mm = /^\/api\/tour-art\/([a-f0-9]+)\/([a-z0-9-]+)$/.exec(src);
    A.cdn.push({k: mm && mm[2], w: u.searchParams.get('w'), h: u.searchParams.get('h')});
    return mm && !A.nocdn && !A.dead.has(mm[2]) && A.ready[mm[2]] === mm[1] ? svg(res, mm[2]) : res.writeHead(404).end('no');
  }
  if (p === '/api/tour-art-pin') {
    const good = req.headers['x-pin-token'] === TOKEN;
    if (req.method === 'GET') return json(res, {pins: A.pins, rejects: good ? A.rejects : Object.fromEntries(Object.entries(A.rejects).map(([k, v]) => [k, {...v, note: ''}]))});
    A.pinPosts.push({good, body: JSON.parse(body || '{}')});
    if (!good) return json(res, {error: 'bad token'}, 403);
    const b = JSON.parse(body);
    if (b.ok) { A.pins[b.key] = b.tag; delete A.rejects[b.key]; } else { A.rejects[b.key] = {tag: b.tag, note: b.note || '', t: Date.now()}; if (A.pins[b.key] === b.tag) delete A.pins[b.key]; }
    return json(res, {ok: true, key: b.key, tag: b.tag, pinned: b.ok});
  }
  if (p.startsWith('/api/')) return res.writeHead(404).end('no');
  m = /^\/photos\/(cut|face)\/([a-z0-9-]+)\.(webp|jpg)$/.exec(p);
  if (m) return PPL[m[1]][m[2]] === u.searchParams.get('v') && !A.dead.has(m[1] + '~' + m[2]) ? svg(res, m[2]) : res.writeHead(404).end('no');
  let file = p.endsWith('/') ? p + 'index.html' : p, out = null;
  if (file === '/js/tour.js') out = tourJs;
  else {
    // The fixture's packs come first; a real pack the service worker's list names is served from the build, so its install can finish.
    let f = file.startsWith('/packs/') ? normalize(join(TMP, file)) : normalize(join(DIST, file));
    if (file.startsWith('/packs/') && !existsSync(f)) f = normalize(join(DIST, file));
    if ((f.startsWith(TMP) || f.startsWith(DIST)) && existsSync(f)) out = readFileSync(f);
  }
  if (out == null) return res.writeHead(404).end('not found');
  res.writeHead(200, {'content-type': TYPES[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store'}).end(out);
});
await new Promise(ok => server.listen(PORT, ok));

// ---------- one headless Chrome at a time on this machine ----------
const busy = () => { try { execSync("pgrep -x 'chrome|chromium|chromium-browse|headless_shell|chrome-headless'", {stdio: 'pipe'}); return true; } catch { return false; } };
for (let i = 0; busy() && i < 120; i++) { if (!i) log('waiting for another headless Chrome to finish'); await sleep(5000); }
const exe = process.env.CHROME || (existsSync(chromium.executablePath()) ? undefined : '/opt/pw-browsers/chromium_headless_shell');
// Nothing off this machine: no proxy, every host but localhost unresolvable, and every request off localhost refused and
// written down (EXT), so the end can check that only the page's web fonts were tried.
const browser = await chromium.launch({executablePath: exe,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-proxy-server', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost',
    ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])]});
const URL0 = `http://localhost:${PORT}/`;
const EXT = new Set();
const local = u => { try { return ['localhost', '127.0.0.1'].includes(new URL(u).hostname) || /^(data|blob|about):/.test(u); } catch { return true; } };
async function newPage(o = {}) {
  const ctx = await browser.newContext({viewport: {width: 440, height: 956}, deviceScaleFactor: 3, hasTouch: true, isMobile: true, serviceWorkers: o.sw ? 'allow' : 'block'});
  await ctx.route('**/*', r => { const u = r.request().url(); if (local(u)) return r.continue(); EXT.add(u); return r.abort('blockedbyclient'); });
  ctx.on('request', r => { if (!local(r.url())) EXT.add(r.url()); });
  await ctx.addInitScript(adult => { window.__tourTest = 1; Math.random = () => 0.42; if (adult) try { localStorage.setItem('tour.adult', '1'); } catch (e) {} }, !!o.adult);
  const page = await ctx.newPage();
  page.setDefaultTimeout(20000);
  page.on('pageerror', e => check(false, 'page error: ' + e.message));
  return page;
}
const Q = (page, fn, arg) => page.evaluate(([src, arg]) => {
  const R = document.getElementById('tour').shadowRoot, t = window.CITY && window.CITY.t, ph = window.__tourPhoto;
  const m = R.getElementById('sheet'), open = !!m && !m.hidden;
  return (0, eval)('(' + src + ')')({R, t, m, open, ph}, arg);
}, [fn.toString(), arg]);
const sheetOpen = page => Q(page, ({open}) => open);
async function closeAll(page) {
  for (let i = 0; i < 20 && await sheetOpen(page); i++) {
    await Q(page, ({R}) => { for (let g = 0; g < 30; g++) { const n = R.querySelector('#sheet [data-nx]:not([hidden])'); if (!n) break; n.click(); }
      const b = R.querySelector('#sheet [data-ch]:not([disabled])'); if (b) b.click(); });
    await sleep(60);
  }
}
// What the open panel shows: the picture's key (or "drawn"), whether it has loaded, the face chips over a place photo,
// the drawing's layer key, and the mood chip on a kit.
const shown = page => Q(page, ({m, open}) => {
  if (!open) return null;
  const lay = m.querySelector('.cpic .layer:not(.old)'), img = lay && lay.querySelector('img[data-art]');
  return {key: img ? img.dataset.art : 'drawn', on: !!img && img.classList.contains('on') && img.naturalWidth > 0, src: img ? img.getAttribute('src') : '',
    layer: lay ? lay.dataset.key : '', svg: !!(lay && lay.querySelector('svg.kart')), chips: !!m.querySelector('.cpic .chips'), kchip: !!(lay && lay.querySelector('.kchip')),
    ppl: lay ? [...lay.querySelectorAll('.stg > .ppl')].map(i => i.dataset.art + (i.naturalWidth > 0 ? '' : '?')) : [], inCall: !!(lay && lay.querySelector('.vcin > .stg')),
    slate: [...m.querySelectorAll('.slate .face img[data-art]')].map(i => i.dataset.art),
    vc: (() => { const f = m.querySelector('.vcface .face img'); return f ? f.dataset.art : ''; })(), html: lay ? lay.innerHTML.length : 0,
    chipWho: [...m.querySelectorAll('.cpic .chips > span > b')].map(b => b.textContent),
    blur: (() => { const b = lay && lay.querySelector('.blur'); if (!b) return ''; const i = b.querySelector('img[data-art]'); return i ? i.dataset.art : b.querySelector('svg.kart') ? 'drawn' : '?'; })()};
});
// Plays one panel in the sheet and waits for its picture to settle.
async function play(page, pn, wait = 400) {
  await closeAll(page);
  await sleep(150);   // past cut.js's 120 ms, so this is a new sheet and not the same shot carried on
  await page.evaluate(pn => { window.CITY.t.cut('Test', [pn], [['Go on', 0]], {src: 'photo-test'}); }, pn);
  await sleep(wait);
  return shown(page);
}
const relist = (page, c) => page.evaluate(c => window.__tourPhoto.artList(c || window.CITY.t.S.c), c);
const until = async (f, ms = 15000) => { const t = Date.now(); while (Date.now() - t < ms) { const v = await f(); if (v) return v; await sleep(250); } return null; };

// Keys from the fixture's compiled pack tables.
const MIA = PK('mia'), TR = PK('tr'), EPI = PK('epi');
const mk = MIA.art.kits.marin, tk = KEL.art.kits.tavi;
const marinKit = (row, from, mood, cast) => mk[row][from][mood][cast];
const noaB1 = KEL.lines.noa.beats[1].scene[0];
const anchors = [...Object.entries(MIA.art.people), ...Object.entries(KEL.art.people), ...Object.entries(TR.art.people)]
  .flatMap(([, t]) => ['flat', 'up', 'down', 'cold'].flatMap(m => t[m] == null ? [] : typeof t[m] === 'string' ? [t[m]] : Object.values(t[m])));

try {
  // ---------- the gate, ?c= and the kits (Miami) ----------
  const page = await newPage();
  await page.goto(URL0);
  await page.waitForFunction(() => window.CITY && window.CITY.t && window.__tourPhoto);
  await sleep(1200);
  check(!A.reqs.some(r => r.url.startsWith('/api/tour-art')), 'nothing is asked of the picture server before the 18+ answer');
  // every portrait is made and approved, so nothing waits on a pin in what follows
  ready(anchors); for (const k of anchors) A.pins[k] = tagFor(k);
  await page.locator('#tour #adult').click();
  await page.waitForFunction(() => { const b = document.getElementById('tour').shadowRoot.getElementById('begin'); return b && !b.hidden; });
  await page.locator('#tour #begin').click();
  await sleep(300);
  await closeAll(page);
  check(!!await until(() => A.lists.includes('mia')), '?c= asks for the current town (mia)', A.lists.join(','));
  check(A.reqs.some(r => r.url === '/api/tour-art?c=mia'), 'the manifest is GET /api/tour-art?c=mia');

  // marin at Bay 7 in the morning (row 1 of his schedule) and at the club at night (row 2), in each casting and mood
  ready(Object.values(mk).flatMap(e => Object.values(e).flatMap(k => [k.flat.m, k.flat.w, k.up.m, k.up.w])), 'mia-bay7-day', 'mia-club-night');
  await relist(page, 'mia');
  await Q(page, ({t}) => { t.S.sl = 0; t.S.at = 'bay7'; t.S.cast.marin = 'm'; });
  const greet = m => ({bg: 'bay7', who: [['marin', m]], say: [['marin', 'Morning.']]});
  let s = await play(page, greet('flat'));
  check(s.key === marinKit(1, 'mia-bay7-day', 'flat', 'm') && s.on && !s.chips, 'a greeting shows the kit for the person, place and casting (marin, Bay 7, flat, m)', JSON.stringify(s));
  check(/w=960&h=1280/.test(s.src) && s.src.startsWith('/.netlify/images?url=%2Fapi%2Ftour-art%2F'), 'a panel picture is 3:4 at 960 × 1280 through the Image CDN', s.src);
  s = await play(page, greet('up'));
  check(s.key === marinKit(1, 'mia-bay7-day', 'up', 'm') && !s.kchip, 'the up mood shows the up kit', JSON.stringify(s));
  s = await play(page, greet('down'));
  check(s.key === marinKit(1, 'mia-bay7-day', 'flat', 'm') && s.kchip, 'a mood with no kit (down) shows the flat kit with the mood\'s face chip', JSON.stringify(s));
  await Q(page, ({t}) => { t.S.cast.marin = 'w'; });
  s = await play(page, greet('flat'));
  check(s.key === marinKit(1, 'mia-bay7-day', 'flat', 'w'), 'the other casting shows its own kit (w)', JSON.stringify(s));
  await Q(page, ({t}) => { t.S.sl = 2; t.S.at = 'club'; t.S.cast.marin = 'm'; });
  s = await play(page, {bg: 'club', who: [['marin', 'flat']], say: [['marin', 'Late.']]});
  check(s.key === marinKit(2, 'mia-club-night', 'flat', 'm'), 'at night at the club the night row\'s kit shows', JSON.stringify(s));
  // a text: the thread over the sender's kit where they are now (marin is at Bay 7 in the morning), drawn until it exists
  await Q(page, ({t}) => { t.S.sl = 0; t.S.at = 'club'; t.S.cast.marin = 'm'; });
  const where = await Q(page, ({t}) => t.HOOK.where('marin'));
  const txt = {kind: 'phone', who: [['marin', 'flat']], say: [['marin', 'You up?']]}, kitK = marinKit(1, 'mia-bay7-day', 'flat', 'm');
  s = await play(page, txt);
  check(where === 'bay7' && s.blur === kitK, 'a text is drawn over the sender\'s kit where they are now, blurred (marin, Bay 7)', JSON.stringify([where, s.blur]));
  unready(kitK); A.hold.add(kitK); await relist(page, 'mia');
  s = await play(page, txt);
  check(s.blur === 'mia-bay7-day', 'with the kit not made yet the thread is over the photograph of that place', JSON.stringify(s.blur));
  release();
  check(!!await until(async () => { const v = await shown(page); return v && v.blur === kitK; }), 'and the kit dissolves in behind the thread when it is made', JSON.stringify(await shown(page)));
  // a real greeting goes the same way
  await closeAll(page);
  await Q(page, ({t}) => { t.S.sl = 0; t.S.at = 'bay7'; t.pp('marin').mood = 'flat'; t.talkTo('marin'); });
  await sleep(400);
  s = await shown(page);
  check(s && s.key === marinKit(1, 'mia-bay7-day', 'flat', 'm'), 'talking to someone (talkTo) shows their kit', JSON.stringify(s));
  await closeAll(page);

  // ---------- Kelso Bay: castings, calls, drawn stand-ins ----------
  await page.evaluate(async () => { await window.__tourRoad.packIn('kel'); const t = window.CITY.t; t.S.li = 1; t.S.leg = 'R1'; t.S.c = 'kel'; t.S.dn += 22; t.S.sl = 0; t.S.at = 'quay'; t.render(); });
  check(!!await until(() => A.lists.includes('kel')), '?c= follows the town: kel is asked for after arriving', A.lists.join(','));

  // S10: noa's second beat, whose map is keyed by noa and vela (vela was seen earlier at the meeting in that chain)
  const pic = noaB1.pic, alt = noaB1.alt, X = Object.values(pic).filter(k => /-x-/.test(k)).concat(Object.values(alt).filter(k => /-x-/.test(k)));
  ready(X, 'tr-meeting-day', 'tr-meeting-night');
  await relist(page, 'kel');
  await Q(page, ({t}) => { t.S.cast.noa = 'm'; t.S.cast.vela = 'm'; t.S.sl = 0; });
  const b1 = await page.evaluate(() => window.CITY.t.PK.kel.lines.noa.beats[1].scene[0]);
  A.hold.add(pic['noa:m,vela:m']); A.hold.add(alt['noa:m,vela:m']);
  s = await play(page, b1);
  check(s.key === 'tr-meeting-day' && s.chips && !X.includes(s.key), 'a two-casting panel with nothing of its own casting shows the place photo with face chips, not the designed casting\'s', JSON.stringify(s));
  ready(alt['noa:m,vela:m']); await relist(page, 'kel');
  s = await play(page, b1);
  check(s.key === alt['noa:m,vela:m'] && !s.chips, 'then its own casting\'s establishing shot', JSON.stringify(s));
  // its own picture is asked for while it shows, and dissolves in when it is made
  release();
  const late = await until(async () => { const v = await shown(page); return v && v.key === pic['noa:m,vela:m'] && v.on ? v : null; }, 20000);
  check(!!late, 'its own picture, asked for while its establishing shot shows, dissolves in when it is made', JSON.stringify(await shown(page)));
  s = await play(page, b1);
  check(s.key === pic['noa:m,vela:m'], 'then its own picture', JSON.stringify(s));
  await Q(page, ({t}) => { t.S.cast.noa = 'w'; t.S.cast.vela = 'w'; });
  s = await play(page, b1);
  check(s.key === pic['noa:w,vela:w'], 'the designed casting shows the designed picture', JSON.stringify(s));
  // a mixed casting whose establishing shot is the place itself: the place photo with the panel's people as face chips
  const nm = await Q(page, ({t}) => t.P.noa.n);
  await Q(page, ({t}) => { t.S.cast.noa = 'm'; t.S.cast.vela = 'w'; });
  A.hold.add(pic['noa:m,vela:w']);
  s = await play(page, b1);
  check(alt['noa:m,vela:w'] === 'tr-meeting-day' && s.key === 'tr-meeting-day' && s.chips && s.chipWho.join() === nm && !X.includes(s.key),
    'a mixed casting with no picture of its own shows the place photo with the panel\'s people as face chips, never the designed casting\'s', JSON.stringify(s));
  release();
  const own2 = await until(async () => { const v = await shown(page); return v && v.key === pic['noa:m,vela:w'] && v.on ? v : null; }, 20000);
  check(!!own2 && !own2.chips, 'its own picture dissolves in over the place photo, and the face chips go with the place photo', JSON.stringify(await shown(page)));
  // a one-casting chain's first panel: its establishing shot is the place (kel-quay-night), so the chips go over it
  const b0 = await page.evaluate(() => window.CITY.t.PK.kel.lines.noa.beats[0].scene[0]);
  ready('kel-quay-night'); A.hold.add(b0.pic['noa:m']); await relist(page, 'kel');
  await Q(page, ({t}) => { t.S.cast.noa = 'm'; });
  s = await play(page, b0);
  check(b0.alt['noa:m'] === 'kel-quay-night' && s.key === 'kel-quay-night' && s.chips && s.chipWho.join() === nm,
    'a panel whose establishing shot is the place photo carries face chips (noa at the quay)', JSON.stringify(s));
  await closeAll(page); release(); await sleep(1000);

  // the open scene's pictures are asked for first, even after a tap's render re-ranks the everyday ones
  await until(() => page.evaluate(() => !Object.keys(window.__tourPhoto.ART.fly).length), 30000);
  const sceneP = await page.evaluate(() => [2, 3].map(i => window.CITY.t.PK.kel.lines.noa.beats[i].scene[0]));
  const sceneK = new Set(sceneP.flatMap(p => [p.pic['noa:m'], p.alt['noa:m']]).concat(['kel-noa-m-up', 'kel-noa-m-flat']));
  unready(sceneP.map(p => p.pic['noa:m'])); for (const k of sceneK) A.hold.add(k); await relist(page, 'kel');
  const n9 = A.posts.length;
  await page.evaluate(ps => { const ph = window.__tourPhoto, t = window.CITY.t; ph.ART.pause = Date.now() + 1e9;
    t.cut('Scene', ps, [['Go on', 0]], {src: 'photo-tier'}); t.render(); ph.artFrame(); ph.ART.pause = 0; ph.artFrame(); }, sceneP);
  await until(() => A.posts.length >= n9 + 2, 5000);
  const first = A.posts.slice(n9, n9 + 2);
  check(first.length === 2 && first.every(k => sceneK.has(k)) && first.includes(sceneP[0].pic['noa:m']),
    'the open scene\'s pictures are asked for before the everyday ones, even after a render', JSON.stringify(first));
  await closeAll(page); release(); await sleep(1000);

  // a call from someone who is not a ♥ role: their anchor in the call's mood
  ready('kel-tavi-down', 'kel-tavi-flat'); await relist(page, 'kel');
  s = await play(page, {kind: 'vc', who: [['tavi', 'down']], say: [['tavi', 'You there?']]});
  check(s.vc === 'kel-tavi-down', 'a non-♥ call shows the anchor in the call\'s mood (tavi, down)', JSON.stringify(s));
  check(A.cdn.some(c => c.k === 'kel-tavi-down' && c.w === '512' && c.h === '512'), 'the face in a call is 1:1 at 512 through the Image CDN');
  unready('kel-tavi-down'); A.hold.add('kel-tavi-down'); await relist(page, 'kel');
  s = await play(page, {kind: 'vc', who: [['tavi', 'down']], say: [['tavi', 'You there?']]});
  check(s.vc === 'kel-tavi-flat', 'until the mood\'s portrait exists the flat one stands in', JSON.stringify(s));
  ready('kel-noa-m-vc'); await relist(page, 'kel');
  await Q(page, ({t}) => { t.S.cast.noa = 'm'; });
  s = await play(page, {kind: 'vc', who: [['noa', 'flat']], say: [['noa', 'Hi.']]});
  check(s.vc === 'kel-noa-m-vc', 'a ♥ role\'s call shows their video-call portrait in their casting', JSON.stringify(s));

  // people in the place: a panel with nobody's own picture shows whoever speaks, cut out, in front of the place's photograph
  ready('kel-quay-day', 'kel-quay-night', ...['kel-lise-flat', 'kel-bram-flat', 'kel-omar-flat']); unready('kel-hotel-day'); await relist(page, 'kel');
  s = await play(page, {bg: 'quay', light: 'day', who: [['lise', 'flat']], say: [['lise', 'You came.']]});
  check(s.key === 'kel-quay-day' && s.ppl.join() === 'cut~kel-lise-flat' && !s.chips && s.on, 'someone talking stands in the photograph of the place, with no face chips', JSON.stringify(s));
  s = await play(page, {bg: 'quay', light: 'day', who: [['bram', 'flat'], ['lise', 'flat']], say: [['lise', 'Ask him.']]});
  check(s.ppl.join() === 'cut~kel-bram-flat,cut~kel-lise-flat', 'with two people the one speaking stands in front', JSON.stringify(s));
  s = await play(page, {bg: 'quay', light: 'day', who: [['tavi', 'flat'], ['lise', 'flat']], say: [['lise', 'Ask him.']]});
  check(s.ppl.join() === 'cut~kel-lise-flat' && s.slate.length === 1 && /tavi/.test(s.slate[0]), 'anyone with no cut-out keeps their small face on the name line', JSON.stringify(s));
  s = await play(page, {bg: 'quay', light: 'day', who: [['tavi', 'flat']], say: [['tavi', 'Hm.']]});
  check(s.key === 'kel-quay-day' && !s.ppl.length && s.chips, 'and alone, the place\'s photograph with their face chip, as before', JSON.stringify(s));
  unready('kel-omar-flat', 'kel-hotel-day'); A.hold.add('kel-hotel-day'); await relist(page, 'kel');
  s = await play(page, {bg: 'hotel', light: 'day', who: [['omar', 'flat']], say: [['omar', 'Sit.']]});
  check(s.key === 'kel-omar-flat' && s.on && /^\/photos\/face\/|photos%2Fface%2F/.test(s.src) && !s.chips, 'where the place has no photograph, their whole portrait fills the picture, from the app\'s own files if the server has none', JSON.stringify(s));
  const liseAt = await Q(page, ({t}) => t.HOOK.where('lise') || t.S.at);
  A.hold.delete('kel-hotel-day'); ready('kel-hotel-day', `kel-${liseAt}-day`, `kel-${liseAt}-night`); await relist(page, 'kel');
  s = await play(page, {kind: 'vc', who: [['lise', 'flat']], say: [['lise', 'You there?']]});
  check(s.inCall && s.ppl.join() === 'cut~kel-lise-flat', 'a video call shows them where they are, in the phone\'s frame', JSON.stringify(s));
  A.dead.add('cut~kel-bram-flat');
  s = await play(page, {bg: 'quay', light: 'night', who: [['bram', 'flat']], say: [['bram', 'Hm.']]}, 900);
  await page.evaluate(() => { for (const k of Object.keys(window.__tourPhoto.ART.seen)) if (/cut\/kel-bram/.test(k)) delete window.__tourPhoto.ART.seen[k]; });
  check(s.key === 'kel-quay-night' && (s.ppl.join() === 'cut~kel-bram-flat' || s.chips), 'a cut-out that will not load leaves the place\'s photograph and the face chip', JSON.stringify(s));
  A.dead.delete('cut~kel-bram-flat');

  // the drawn stand-in by place kind: no photograph of the cafe or the yard yet
  unready('kel-cafe-day', 'kel-yard-day'); A.hold.add('kel-cafe-day'); A.hold.add('kel-yard-day'); await relist(page, 'kel');
  const sc = await play(page, {bg: 'cafe', who: [], cap: 'Coffee.'}), sy = await play(page, {bg: 'yard', who: [], cap: 'Engines.'});
  const drawnHtml = async () => Q(page, ({m}) => m.querySelector('.cpic .layer:not(.old)').innerHTML.replace(/k\d+/g, ''));
  const hy = await drawnHtml(); await play(page, {bg: 'cafe', who: [], cap: 'Coffee.'}); const hc = await drawnHtml();
  check(sc.key === 'drawn' && sc.svg && sy.svg && /^d:photo:cafe/.test(sc.layer) && /^d:photo:yard/.test(sy.layer) && hc !== hy,
    'with no photograph a panel shows the drawn stand-in for its place\'s kind (the cafe and the yard differ)', JSON.stringify([sc.layer, sy.layer]));
  release(); ready('kel-cafe-day'); await sleep(1000); await relist(page, 'kel');
  s = await play(page, {bg: 'cafe', who: [], cap: 'Coffee.'});
  check(s.key === 'kel-cafe-day' && s.on, 'once the place photo exists it replaces the drawing', JSON.stringify(s));

  // fallbacks: the CDN down means the original; a picture that will not load at all means the drawing
  // (at a new tag: the everyday asking may have made and shown it through the CDN already)
  A.nocdn = true; SALT['kel-strand-day'] = 'raw'; ready('kel-strand-day'); await relist(page, 'kel');
  s = await play(page, {bg: 'strand', who: [], cap: 'Sand.'}, 900);
  check(s.key === 'kel-strand-day' && s.on && s.src === `/api/tour-art/${tagFor('kel-strand-day')}/kel-strand-day` && A.raw.includes('kel-strand-day'), 'with the Image CDN failing, the picture as made is shown', JSON.stringify(s));
  A.nocdn = false; A.dead.add('kel-hotel-day'); ready('kel-hotel-day'); await relist(page, 'kel');
  s = await play(page, {bg: 'hotel', who: [], cap: 'Lobby.'}, 900);
  check(s.key === 'drawn' && s.svg, 'a picture that will not load at all falls back to the drawing', JSON.stringify(s));

  // asking: two at a time; nothing while the story is hidden; a pause after a failure
  check(A.peak <= 2 && A.posts.length > 0, `pictures are asked for two at a time (most at once: ${A.peak}, asks: ${A.posts.length})`);
  // a picture being made as the story is hidden: the server is not polled for it until the story is back
  unready('kel-cafe-night'); A.hold.add('kel-cafe-night');
  await page.evaluate(() => { window.__tourPhoto.ART.pause = 0; window.CITY.t.HOOK.artMay('kel-cafe-night'); });
  await until(() => A.posts.includes('kel-cafe-night'), 8000);
  await page.evaluate(() => window.CITY.leave());
  const lists = () => A.reqs.filter(r => r.method === 'GET' && r.url.startsWith('/api/tour-art?')).length;
  await sleep(300);
  const l0 = lists(), n0 = A.posts.length;
  unready('kel-bar-night'); A.hold.add('kel-bar-night');
  await page.evaluate(() => { const ph = window.__tourPhoto; ph.ART.pause = 0; window.CITY.t.HOOK.artMay('kel-bar-night'); });
  await sleep(1200);
  check(A.posts.length === n0, 'nothing is asked for while the story is hidden (free play or a race)', A.posts.slice(n0).join(','));
  await sleep(5000);
  check(lists() === l0, 'and the server is not polled for pictures being made while it is hidden', String(lists() - l0));
  await page.evaluate(() => window.CITY.enter());
  check(!!await until(() => lists() > l0, 10000), 'polling starts again when the story is back');
  await closeAll(page);
  release(); await sleep(1000); await relist(page, 'kel');
  await until(() => page.evaluate(() => !Object.keys(window.__tourPhoto.ART.fly).length), 30000);
  A.make = 500;
  const n1 = A.posts.length;
  for (const k of ['kel-strand-night', 'kel-yard-night', 'kel-hotel-night']) { unready(k); }
  await relist(page, 'kel');
  await page.evaluate(() => { const ph = window.__tourPhoto, h = window.CITY.t.HOOK; ph.ART.pause = 0; ph.ART.q = []; for (const k of ['kel-strand-night', 'kel-yard-night', 'kel-hotel-night']) h.artMay(k); });
  await sleep(1500);
  check(A.posts.length - n1 >= 1 && A.posts.length - n1 <= 2, `after a refused ask it waits (asks in 1.5 s: ${A.posts.length - n1})`);
  A.make = 202;
  await page.evaluate(() => { window.__tourPhoto.ART.pause = 0; });

  // ---------- the Photos/Drawn switch ----------
  await closeAll(page);
  await page.locator('#tour #tabs [data-tab="you"]').click();
  await page.locator('#tour [data-set="photo"]').click();
  check(await Q(page, ({R}) => R.querySelector('[data-set="photo"]').textContent === 'Drawn'), 'You\'s Pictures switch turns to Drawn');
  const n2 = A.posts.length;
  s = await play(page, {bg: 'cafe', who: [['tavi', 'flat']], cap: 'Coffee.'});
  check(s.key === 'drawn' && s.svg && !await Q(page, ({m}) => !!m.querySelector('img')), 'with Drawn chosen every picture is drawn, faces included', JSON.stringify(s));
  await sleep(800);
  check(A.posts.length === n2, 'with Drawn chosen nothing is asked for');
  await closeAll(page);
  await page.locator('#tour #tabs [data-tab="you"]').click();
  await page.locator('#tour [data-set="photo"]').click();
  s = await play(page, {bg: 'cafe', who: [], cap: 'Coffee.'});
  check(s.key === 'kel-cafe-day', 'switched back to Photos, the photograph shows again', JSON.stringify(s));
  await closeAll(page);

  // ---------- the wall, approving and rejecting ----------
  await page.locator('#tour #tabs [data-tab="you"]').click();
  check(await Q(page, ({R}) => !!R.getElementById('pcard') && !!R.querySelector('[data-pw="wall"]')), 'You has a Photographs card with "See all"');
  await page.locator('#tour [data-pw="wall"]').click();
  let w = await Q(page, ({R}) => ({open: !R.getElementById('pwall').hidden, n: R.querySelectorAll('#pwall figure').length, ok: R.querySelectorAll('#pwall [data-pw="ok"]').length}));
  check(w.open && w.n > 0 && w.ok === 0, `the wall shows every picture made, a pack at a time (${w.n} for kel), with no Approve or Reject before the token is typed`, JSON.stringify(w));
  await page.locator('#tour [data-pw="close"]').click();
  await page.locator('#tour #pwtok').fill(TOKEN);
  await page.locator('#tour [data-pw="key"]').click();
  check(await page.evaluate(t => localStorage.getItem('tour.pintoken') === t, TOKEN), 'the token is kept in localStorage as tour.pintoken');
  unready('kel-tavi-up'); for (const k of ['kel-tavi-flat', 'kel-bram-flat', 'kel-omar-flat', 'kel-lise-flat']) delete A.pins[k];
  await page.locator('#tour [data-pw="wall"]').click();
  await until(() => Q(page, ({R}) => R.querySelectorAll('#pwall [data-pw="ok"]').length > 0));
  w = await Q(page, ({R}) => ({ok: R.querySelectorAll('#pwall [data-pw="ok"]').length, st: (R.getElementById('pwst') || {}).textContent || ''}));
  check(w.ok > 0 && /\d+ portraits? waiting for approval/.test(w.st), 'with the token, each picture has Approve and Reject and the wall counts portraits waiting', JSON.stringify(w));
  await page.locator('#tour #pwall figure[data-key="kel-tavi-flat"] [data-pw="ok"]').click();
  await until(() => A.pinPosts.length >= 1);
  await page.locator('#tour #pwall figure[data-key="kel-bram-flat"] [data-pw="no"]').click();
  await until(() => A.pinPosts.length >= 2);
  check(A.pinPosts[0].good && A.pinPosts[0].body.key === 'kel-tavi-flat' && A.pinPosts[0].body.ok === true && A.pinPosts[0].body.tag === tagFor('kel-tavi-flat'), 'Approve posts {key, tag, ok: true} with the token', JSON.stringify(A.pinPosts[0]));
  check(A.pinPosts[1].good && A.pinPosts[1].body.key === 'kel-bram-flat' && A.pinPosts[1].body.ok === false, 'Reject posts {key, tag, ok: false} with the token', JSON.stringify(A.pinPosts[1]));
  const p0 = A.pinPosts.length;
  await page.locator('#tour [data-pw="all"]').click();
  await until(() => Q(page, ({R}) => / approved\./.test((R.getElementById('pwst') || {}).textContent || '')));
  check(A.pinPosts.length - p0 >= 2 && A.pinPosts.slice(p0).every(x => x.good && x.body.ok), `"Approve all shown" approves the shown portraits still waiting (${A.pinPosts.length - p0})`);
  await page.locator('#tour [data-pw="close"]').click();
  const leak = A.reqs.filter(r => (r.url + r.body).includes(TOKEN) || Object.entries(r.headers).some(([h, v]) => String(v).includes(TOKEN) && !(h === 'x-pin-token' && r.url.split('?')[0] === '/api/tour-art-pin')));
  const sent = A.reqs.filter(r => r.headers['x-pin-token']);
  check(!leak.length && sent.length > 0 && sent.every(r => r.url.split('?')[0] === '/api/tour-art-pin'), 'the token goes only to /api/tour-art-pin, only as x-pin-token', JSON.stringify(leak.map(r => r.url)));
  await page.screenshot({path: join(OUT, 'photo-you.png')});
  await page.context().close();

  // ---------- offline: the service worker's picture cache, pruned for a town you have left ----------
  const p2 = await newPage({sw: true, adult: true});
  await p2.goto(URL0);
  await p2.waitForFunction(() => window.CITY && window.CITY.t);
  await p2.evaluate(async () => { await navigator.serviceWorker.register('/sw.js'); await navigator.serviceWorker.ready; });
  const ctl = await until(() => p2.evaluate(() => !!navigator.serviceWorker.controller), 15000);
  check(!!ctl, 'the service worker installs and takes the page (all of FILES cached)');
  if (ctl) {
    await p2.locator('#tour #begin').click(); await sleep(300); await closeAll(p2);
    await p2.evaluate(async () => { await window.__tourRoad.packIn('kel'); const t = window.CITY.t; t.S.li = 1; t.S.leg = 'R1'; t.S.c = 'kel'; t.S.dn += 22; t.render(); });
    // a follower (noa), an hv_ holder (tavi), and someone the town keeps (bram)
    await Q(p2, ({t}) => { t.pp('noa').met = 1; t.pp('noa').trav = 1; t.pp('tavi').met = 1; t.S.f.hv_tavi = t.S.dn; t.pp('bram').met = 1; t.S.cast.noa = 'w'; });
    const epiKeys = []; JSON.stringify(EPI, (k, v) => { if (typeof v === 'string' && /^kel-[a-z0-9-]+$/.test(v) && (k === 'pic' || k === 'alt' || /^[a-z]+:[mw]/.test(k))) epiKeys.push(v); return v; });
    const keepK = ['kel-noa-w-flat', 'kel-tavi-flat', ...epiKeys.slice(0, 2)], dropK = ['kel-yard-day', 'kel-hotel-night', 'kel-bar-night'], otherK = ['mia-bay7-day', 'tr-gate-day'];
    ready(keepK, dropK, otherK);
    await relist(p2, 'kel');
    // shown once each, through the page (and so through the worker)
    await p2.evaluate(ks => Promise.all(ks.map(k => new Promise(ok => { const t = window.__tourPhoto.ART.ready[k]; const i = new Image(); i.onload = i.onerror = ok;
      i.src = '/.netlify/images?url=' + encodeURIComponent('/api/tour-art/' + t + '/' + k) + '&w=960&h=1280&fit=cover&fm=webp&q=72'; }))), [...keepK, ...dropK, ...otherK]);
    const cached = () => p2.evaluate(async () => { const c = await caches.open('tour-art-1'); return (await c.keys()).map(r => { const u = new URL(r.url), x = u.searchParams.get('url') || u.pathname; return x.split('/').pop(); }); });
    let have = await cached();
    check([...keepK, ...dropK, ...otherK].every(k => have.includes(k)), 'pictures shown are kept offline in the cache tour-art-1', JSON.stringify(have));
    s = await play(p2, {bg: 'quay', who: [], cap: 'Water.'});
    have = await cached();
    check(s.on && have.includes(s.key), 'a panel\'s photograph goes into the offline cache as it is shown', JSON.stringify([s.key, have]));
    await closeAll(p2);
    const keys = await p2.evaluate(() => window.__tourRoad.packOut('kel'));
    await sleep(800);
    check(dropK.every(k => !keys.includes(k)), 'the prune message does not keep the town\'s other places', JSON.stringify(dropK.filter(k => keys.includes(k))));
    have = await cached();
    check(keepK.every(k => keys.includes(k)), 'leaving town keeps the follower\'s, the hv_ holder\'s and epi.json\'s pictures in the prune message', JSON.stringify(keys.filter(k => keepK.includes(k))));
    check(keepK.every(k => have.includes(k)) && otherK.every(k => have.includes(k)), 'after the prune the follower\'s, the hv_ holder\'s, epi.json\'s, Miami\'s and the shared pictures are still cached', JSON.stringify(have));
    check(dropK.every(k => !have.includes(k)), 'the rest of the town\'s pictures are pruned from the cache', JSON.stringify(have.filter(k => dropK.includes(k))));
  }
  await p2.context().close();
  const ext = [...EXT];
  check(ext.every(u => /^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(u)), `nothing but the page's web fonts was asked for off this machine (${ext.length} refused)`, ext.join(' '));
} catch (e) {
  check(false, 'the test ran to the end', e.stack || String(e));
} finally {
  await browser.close();
  server.close();
  rmSync(TMP, {recursive: true, force: true});
}
log(fail.length ? `${fail.length} failed` : 'all passed');
process.exit(fail.length ? 1 : 0);
