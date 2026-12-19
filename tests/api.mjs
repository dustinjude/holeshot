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
ok(api.worldState() === null && api.rumors().length === 0 && api.ultimatums().length === 0 && Object.keys(api.lockouts()).length === 0 && api.districts().length === 0,
  'before the packs are loaded the world getters are empty and nothing throws');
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
// what the world is doing back: five read-only getters (gossip.js, conseq.js)
{
  const J = x => JSON.stringify(x), S = () => t.S;
  S().rumors.length = 0; S().ult.length = 0;
  const ws = api.worldState();
  ok(J(Object.keys(ws)) === J(['faction', 'heatBars', 'wantedDesc', 'activeGate', 'lockedDistricts', 'endingReady']) && ws.faction === null && ws.heatBars === 0
    && ws.wantedDesc === null && ws.activeGate === null && J(ws.lockedDistricts) === '[]' && ws.endingReady === false, 'worldState() on a fresh season: no lane, no bars, nothing closed', J(ws));
  ok(J(api.rumors()) === '[]' && J(api.ultimatums()) === '[]' && J(api.lockouts()) === '{}', 'rumors(), ultimatums() and lockouts() are empty on a fresh season');
  const ds = api.districts(), ids = api.places().map(p => p.id);
  ok(ds.length === ids.length && ds.every(d => ids.includes(d.id) && J(d.places) === J([d.id]) && d.locked === false && d.lockReason === null && d.heatRisk === 0 && Array.isArray(d.present))
    && J(Object.keys(ds[0])) === J(['id', 'name', 'locked', 'lockReason', 'heatRisk', 'present', 'places']), 'districts(): one a place until a pack names districts, each open and cold', J(ds));
  ok(ds.find(d => d.id === S().at).present.includes('marin') === api.present().includes('marin'), 'a district names who is in it now');
  // a lockout, a fact, a demand and heat show up
  t.did1(() => { t.lockSet('marin'); t.demandAdd('marin', {tpl: 'pay', n: 100, slots: 4, shown: 1}); S().heat = 45; S().desc = {hull: S().me.liv.hull, trim: S().me.liv.trim, num: S().me.num, seen: [], dn: S().dn}; });
  const lo = api.lockouts(), rs = api.rumors(), us = api.ultimatums(), w2 = api.worldState();
  ok(J(Object.keys(lo)) === '["marin"]' && J(Object.keys(lo.marin)) === J(['untilDay', 'reason', 'banned', 'amend']) && lo.marin.untilDay === S().dn + 2 && lo.marin.banned === false, 'a lock shows in lockouts()', J(lo));
  ok(rs.length === 1 && J(Object.keys(rs[0])) === J(['id', 'tag', 'text', 'actor', 'target', 'where', 'day', 'slot', 'leaked']) && rs[0].tag === 'walkout' && rs[0].target === 'marin' && rs[0].text === 'Marin is not speaking to you.',
    'and as a fact in rumors(), with words for a feed', J(rs));
  ok(us.length === 1 && J(Object.keys(us[0])) === J(['id', 'who', 'label', 'dueDay', 'dueSlot', 'stakes']) && us[0].who === 'marin' && /^Pay Marin \$100 by/.test(us[0].label), 'a demand shows in ultimatums()', J(us));
  ok(w2.heatBars === 2 && typeof w2.wantedDesc === 'string' && /ski$/.test(w2.wantedDesc) && !/jet/i.test(w2.wantedDesc), 'worldState() shows the bars and the hull the patrol is after', J(w2));
  ok(api.districts().find(d => d.id === 'dock').heatRisk === 3 && api.districts().find(d => d.id === 'club').heatRisk === 0, 'the patrol is likeliest on the water');
  // copies, never the save
  const before = J(S());
  lo.marin.untilDay = 99; lo.nobody = {}; rs[0].tag = 'x'; rs.length = 0; us[0].label = 'x'; w2.lockedDistricts.push('club'); api.districts()[0].places.push('x'); api.districts()[0].present.push('x');
  ok(J(S()) === before && api.lockouts().marin.untilDay === S().dn + 2 && api.rumors()[0].tag === 'walkout' && api.ultimatums()[0].label !== 'x' && J(api.worldState().lockedDistricts) === '[]',
    'what the getters return is a copy: changing it changes nothing');
  ok(api.rumors(0).length === 0 && api.rumors(1).length === 1, 'rumors(limit) keeps to its limit');
  t.did1(() => { t.lockLift('marin'); S().ult.length = 0; S().heat = 0; S().desc = null; });
  // Phase B read-only getters on the fixture (no rules.branch, no districts block)
  const br0 = api.branch();
  ok(J(br0) === J({faction: null, gates: {}, ending: null, invites: [], forks: {}}), 'branch() on a fresh fixture season gives the empty shape', J(br0));
  const bBefore = J(S());
  br0.faction = 'vos'; br0.gates.g1 = {route: 'vos'}; br0.invites.push('stage'); br0.forks.nico = {last: 'won'};
  ok(J(S()) === bBefore && J(api.branch()) === J({faction: null, gates: {}, ending: null, invites: [], forks: {}}), 'changing branch() result changes nothing and leaves S unchanged');
  const dk = api.district('dock');
  ok(!!dk && dk.id === 'dock' && dk.door === null && dk.crowd === null && dk.risk === 0 && J(dk.places) === '["dock"]', 'district(id) on the fixture gives base keys plus door:null, crowd:null, risk:0', J(dk));
  ok(api.district('no_such_district') === null, 'district() returns null for an unknown id');
  ok(api.worldState().activeGate === null, 'worldState().activeGate is null on the fixture');
  ok(J(Object.keys(api.districts()[0])) === J(['id', 'name', 'locked', 'lockReason', 'heatRisk', 'present', 'places']) && J(S()) === bBefore, 'districts() keeps its pinned key order and leaves S unchanged');
}
ok(A.errors.length === 0, 'no page errors', A.errors.join(' | '));
rmSync(TMP, {recursive: true, force: true});
console.log(`${n - fails}/${n} passed`);
process.exit(fails ? 1 : 0);
