// The story's public seam (src/tour/api.js, window.CITY.api): a world outside the story's own screen asks who is at a place,
// what can be done, does it, moves a scene on, picks a choice, and is told when the scene has closed. Played on the checker's
// fixture in jsdom, like tests/kernel.mjs, whose page set-up this file shares. One line per check; exits 1 on any failure.
//   node tests/api.mjs
import {readFileSync, mkdtempSync, rmSync, existsSync} from 'node:fs';
import {join, dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {JSDOM} from 'jsdom';
import {compile} from '../tools/packs.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const TMP = mkdtempSync(join(tmpdir(), 'api-'));
let fails = 0, n = 0;
const ok = (pass, name, why = '') => { n++; if (!pass) fails++; console.log(`${pass ? 'ok  ' : 'FAIL'} ${name}${why && !pass ? ': ' + why : ''}`); };

// The fixture, compiled as the build compiles the real packs.
const {packv} = compile({dir: join(ROOT, 'tests/packs-fixture/good'), out: join(TMP, 'packs'), lib: join(TMP, 'lib'), checkOpts: {rivals: [{id: 'vela', ri: 10}], proTour: [{c: 'kel'}]}});
// js/tour.js, assembled as build.mjs assembles it.
const read = p => readFileSync(join(ROOT, 'src', p), 'utf8').replace(/\n+$/, '');
let src = read('tour/tour.js') + '\n';
for (const k of [...src.matchAll(/^\/\/@([\w-]+)[ \t]*$/gm)].map(m => m[1])) src = src.replace('//@' + k + '\n', () => read(`tour/${k}.js`) + '\n');
src = src.replace('/*@packv*/null', () => JSON.stringify(packv));
const html = `<!doctype html><html><body><div id="tour" hidden></div><template id="tourT">${read('tour/tour.html')}</template></body></html>`;

// A page with the story in it. saved carries localStorage over from an earlier page (the reload).
async function page(saved = {}) {
  const dom = new JSDOM(html, {url: 'http://localhost/t/', runScripts: 'outside-only', pretendToBeVisual: true});
  const w = dom.window, errors = [];
  w.addEventListener('error', e => errors.push(String(e.error || e.message)));
  for (const [k, v] of Object.entries(saved)) w.localStorage.setItem(k, v);
  const calls = [];
  w.HS = {city(on) { w.CITYON = on; calls.push('city:' + on); }, wallet(g, s) { w.__wallet = [g, s]; }, info: () => ({}), open() {}, skip() {}};
  w.__tourTest = 1;
  w.fetch = async u => {
    const f = join(TMP, String(u).replace(/\?.*$/, ''));
    if (!existsSync(f)) return {ok: false, status: 404, json: async () => ({})};
    return {ok: true, status: 200, json: async () => JSON.parse(readFileSync(f, 'utf8'))};
  };
  // Street encounters roll on a move; the fixture's tests must not depend on one not happening, so moves never roll.
  w.Math.random = () => 0.42;
  try { w.eval(src); } catch (e) { errors.push(String(e)); }
  const R = w.document.getElementById('tour').shadowRoot;
  return {w, R, t: w.CITY.t, errors, calls};
}
const settle = async (k = 6) => { for (let i = 0; i < k; i++) await new Promise(r => setTimeout(r, 0)); };


const A = await page();
const api = A.w.CITY.api, t = A.t;
ok(!!api && typeof api.present === 'function', 'window.CITY.api exists without the test hooks being needed', A.errors.join(' | '));
ok(api.ready() === false && api.talkTo('marin') === false && api.go('club') === false, 'before a season starts nothing can be done and nothing throws');
A.R.getElementById('adult').click(); await settle();
let closed = 0, changes = 0; const off = api.onSceneClosed(() => closed++); api.onChange(() => changes++);
A.R.getElementById('begin').click();
ok(api.ready() === true && api.state().slot === 'm' && api.state().day === 0, 'after Begin the season is ready', JSON.stringify(api.state()));
// the fixed beat that opens the season is an open scene
let sc = api.scene();
ok(!!sc && sc.title === 'Marin', 'the opening fixed beat is reported as the open scene', JSON.stringify(sc));
ok(api.talkTo('marin') === false && api.go('club') === false, 'with a scene open, talking and moving are refused');
let g = 40; while (g-- && api.hasNext()) api.next();
sc = api.scene();
ok(sc && sc.choices.length > 0 && !sc.more, 'next() walks to the last panel, which carries the choices', JSON.stringify(sc));
ok(api.pickChoice(99) === false, 'a choice that does not exist is refused');
ok(api.pickChoice(sc.choices.findIndex(c => !c.disabled)) === true, 'pickChoice picks one');
ok(t.S.bt.marin_arrive != null, 'the beat is booked exactly as a tap books it');
// the afternoon seam card follows; close it too
g = 10; while (g-- && api.scene()) { while (api.hasNext()) api.next(); const s2 = api.scene(); api.pickChoice(s2.choices.findIndex(c => !c.disabled)); }
ok(api.scene() === null && closed >= 1, 'onSceneClosed fired when a scene closed with nothing after it', 'closed ' + closed);
ok(changes > 0, 'onChange fires after actions');
// who is where, and moving
ok(api.places().some(p => p.id === 'club'), 'places() lists the town');
ok(api.person('marin').at === 'club' && api.present('club').includes('marin'), 'present(place) names who is there now', JSON.stringify(api.person('marin')));
const slot0 = api.state().slot;
ok(api.go('club') === true && api.state().at === 'club' && api.state().slot === slot0, 'go() moves and spends no time');
ok(api.present().includes('marin'), 'present() with no place means here');
// what talking would offer, then talk
const menu = api.talkMenu('marin');
ok(menu.length > 1 && menu[menu.length - 1].label === 'Leave', 'talkMenu gives the labels a greeting would end on', menu.map(m => m.label).join(' | '));
ok(Array.isArray(api.chatsFor('marin')), 'chatsFor gives the conversations on offer', JSON.stringify(api.chatsFor('marin')));
const c0 = closed;
ok(api.talkTo('marin') === true && api.scene().title === 'Marin', 'talkTo opens the greeting');
while (api.hasNext()) api.next();
sc = api.scene();
ok(api.pickChoice(sc.choices.findIndex(c => c.label === 'Leave')) === true && api.scene() === null && closed === c0 + 1, 'Leave closes it and onSceneClosed fires once', 'closed ' + closed + ' from ' + c0);
// place actions and a named beat
const acts = api.placeActs();
ok(Array.isArray(acts), 'placeActs lists what can be done here', JSON.stringify(acts).slice(0, 200));
ok(api.playBeat('no_such_beat') === false, 'playBeat refuses an unknown beat');
const bid = Object.keys(t.BEAT).find(id => !t.BEAT[id].fixed && !t.BEAT[id].ev && !t.BEAT[id].in);
if (bid) { ok(api.playBeat(bid) === true && !!api.scene(), 'playBeat plays a beat by its id (' + bid + ')'); g = 20; while (g-- && api.scene()) { while (api.hasNext()) api.next(); const s3 = api.scene(); const i = s3.choices.findIndex(c => !c.disabled); if (i < 0) break; api.pickChoice(i); } }
// headless: the story's own screen is hidden, the scene sheet is not
const host = A.w.document.getElementById('tour');
ok(api.headless(true) === true && host.classList.contains('api-headless') && api.isHeadless(), 'headless(true) marks the story as an overlay');
ok(api.headless(false) === false && !host.classList.contains('api-headless'), 'headless(false) puts the story\'s own screen back');
off(); const c1 = closed; api.talkTo('marin'); while (api.hasNext()) api.next(); sc = api.scene(); if (sc) api.pickChoice(sc.choices.findIndex(c => c.label === 'Leave'));
ok(closed === c1, 'the function onSceneClosed returned stops the calls');
ok(A.errors.length === 0, 'no page errors', A.errors.join(' | '));
rmSync(TMP, {recursive: true, force: true});
console.log(`${n - fails}/${n} passed`);
process.exit(fails ? 1 : 0);
