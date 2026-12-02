// The story kernel's test (docs/tour/tech.md §7 K1). It compiles the checker's fixture packs (tests/packs-fixture/good)
// with tools/packs.mjs, assembles js/tour.js the way build.mjs does, and plays the fixture in jsdom with a stand-in for
// window.HS: the gate, sleep, a slot, "Skip to …" (and its stop at a promise), a greeting cut, a fixed beat, a beat waiting
// at a place, var groups (the right member by when and pri, the catch-all, text variants), a host with a part, a hub, a
// text, the pend queue, travel to the next leg, every key of the when and fx vocabulary, and a save and reload round trip.
// One line per check; exits 1 on any failure.
//   node tests/kernel.mjs
import {readFileSync, mkdtempSync, rmSync, existsSync} from 'node:fs';
import {join, dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {JSDOM} from 'jsdom';
import {compile} from '../tools/packs.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const TMP = mkdtempSync(join(tmpdir(), 'kernel-'));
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

// Driving the screen the way a player does: buttons in the dialog and on Here.
// K4 (cut.js, ui.js) replaced the kernel's stand-in dialog (#kmodal) and screen: a scene is now the cutscene sheet (#sheet:
// the title over the picture, the speaker on the slate, the words, the choices, and Next in the bottom row), and Here's
// buttons are named by their aria-label (face chips "Talk to …", actions, "Rest", "Skip to …"). Moving is on the Map tab
// and Free play on You, so a button not on the current tab is looked for on those, and the screen goes back to Here.
const ui = R => {
  const m = () => R.getElementById('sheet');
  const lab = b => b.getAttribute('aria-label') || b.textContent;
  const U = {
    open: () => !!m() && !m().hidden,
    title: () => U.open() ? R.querySelector('#sheet .ttl').textContent : '',
    body: () => U.open() ? [...R.querySelectorAll('#sheet .slate b, #sheet .words')].map(e => e.textContent).join(' ').trim() : '',
    btns: () => U.open() ? [...R.querySelectorAll('#sheet [data-ch]')] : [],
    labels: () => U.btns().map(b => b.textContent),
    nx: () => U.open() ? [...R.querySelectorAll('#sheet [data-nx]')].find(b => !b.hidden) : null,
    // through the panels to the last one, counting them
    toEnd() { let p = 1, g = 60; while (g-- && U.nx()) { U.nx().click(); p++; } return p; },
    choose(re) {
      U.toEnd();
      const b = re ? U.btns().find(x => re.test(x.textContent)) : U.btns().find(x => !x.disabled);
      if (!b) throw new Error(`no choice ${re} in "${U.title()}": ${U.labels().join(' | ')}`);
      b.click();
    },
    here: re => {
      const find = () => [...R.querySelectorAll('#kview button')].find(b => re.test(lab(b)));
      let b = find(); if (b || U.open()) return b;
      for (const tb of ['map', 'you']) { R.querySelector(`#tabs [data-tab="${tb}"]`).click(); b = find(); if (b) return b; }
      R.querySelector('#tabs [data-tab="here"]').click();
      return undefined;
    },
    tap(re) { const b = U.here(re); if (!b) throw new Error(`no button ${re} on Here: ${[...R.querySelectorAll('#kview button')].map(lab).join(' | ')}`); b.click(); },
  };
  return U;
};
let guard = 0; // a cap on the walking loops below, so a stuck week fails instead of hanging
const where = t => `${t.S.leg} wd${t.wdNow()} ${t.slotId(t.S.sl)}`;

// ---------- one season's opening, played ----------
const A = await page();
const {t} = A, U = ui(A.R);
ok(!!t, 'the story exposes its test hooks', A.errors.join(' | '));
ok(!A.R.getElementById('gate').hidden && A.w.CITYON === true, 'the app opens in the story, on the adults-only gate');
A.R.getElementById('adult').click();
await settle();
ok(!!t.T() && !!t.PK.tr && !!t.PK.mia && !!t.PK.epi, 'after the gate: tour.json, tr, mia and epi are loaded');
ok(A.R.getElementById('gate').hidden && !A.R.getElementById('home').hidden && !!A.R.getElementById('begin'), 'the title screen offers the season and Free play');
A.R.getElementById('begin').click();
ok(t.S.made === 1 && where(t) === 'L0 wd1 m' && t.S.dn === 0, 'the season starts on L0 day 1, Morning, 1 Nov 2026', where(t));

// A fixed beat fills the !arrive seam at L0 wd1 m.
ok(U.title() === 'Marin', 'L0 wd1 Morning plays the fixed beat marin_arrive', U.title());
U.choose();
ok(t.S.bt.marin_arrive != null && t.S.pp.marin.met === 1 && t.S.f.mia_marin_met != null, 'the beat is marked seen, Marin met, mia_marin_met set');
// The bay7 engine seam has no handler yet: a stand-in card, then the clock moves on.
ok(where(t) === 'L0 wd1 a' && /Bay 7/.test(U.title()), 'L0 wd1 Afternoon plays the bay7 seam (stand-in)', where(t) + ' ' + U.title());
U.choose();
ok(where(t) === 'L0 wd1 e' && !U.open(), 'L0 wd1 Evening is a free slot', where(t));
ok(/Next: Marin/.test(A.R.getElementById('kview').textContent), 'Here names the next fixed item (marin_hap, tomorrow morning)', A.R.getElementById('kview').textContent);

// A greeting cut: Marin is at the club from 18:00 (anchor hour of Evening), so go there and talk.
ok(t.where('marin') === 'club', 'Marin keeps hours: the club in the Evening', t.where('marin'));
U.tap(/Go to the club/);
ok(t.S.at === 'club' && where(t) === 'L0 wd1 e', 'moving takes no slot');
// love.js (K3): flirting needs bond 28+ or spark 15+, and asking out bond 35+ and spark 35+ (tech 4.6 gates).
Object.assign(t.pp('marin'), {b: 40, sp: 40});
U.tap(/Talk to Marin/);
ok(U.title() === 'Marin' && U.body().startsWith('Marin'), 'talking plays the greeting as a panel', U.body());
const menu = U.labels();
ok(menu.includes('Ask about the work') && menu.includes('Listen') && menu.some(l => /Flirt ♥/.test(l)) && menu.includes('Leave'),
  'the greeting menu: chats, listen, flirt (♥), leave', menu.join(' | '));
ok(menu.some(l => /Take Marin out: Stilt houses at sunset/.test(l)), 'a date plan at its slot is offered', menu.join(' | '));
ok(!menu.includes('Say sorry'), 'a st -1 chat is offered only when done with you');
U.choose(/Ask about the work/);
ok(/Long hours, honest pay/.test(U.body()), 'a chat plays its line', U.body());
const b0 = t.S.pp.marin.b;
U.choose(/Listen/);
ok(t.S.pp.marin.b === b0 + 2 && t.S.pp.marin.cs.includes('marin_c_work') && where(t) === 'L0 wd1 n', 'the chat\'s choice applies its fx and uses the slot', `${b0}->${t.S.pp.marin.b} ${where(t)}`);

// A slot, and sleep: resting at Night sleeps, the day hooks run, and the next morning's fixed beat plays.
const en0 = t.S.en;
U.tap(/^Rest$/);
ok(t.S.dn === 1 && where(t) === 'L0 wd2 m', 'resting at Night sleeps to the next morning', where(t));
ok(t.S.en > en0, 'sleep restores energy by the lodging tier', `${en0}->${t.S.en}`);
ok(U.title() === 'Marin' && t.S.pend.includes('recap'), 'L0 wd2 Morning plays marin_hap; the recap waits behind it', U.title() + ' ' + t.S.pend);
U.choose();
ok(/morning/.test(U.title()), 'the morning recap plays once the scene is over', U.title());
U.choose();
// The texts hook brought Marin's text.
ok(t.S.inbox.some(m => m.id === 'marin_t_miss'), 'a text from someone you met arrives in the morning', JSON.stringify(t.S.inbox));
U.tap(/Text from Marin/);
ok(U.title() === 'Text from Marin' && /quiet without you/.test(U.body()), 'a text plays as a phone panel', U.body());
U.choose(/Same here/);
ok(!t.S.inbox.length && t.S.bt.marin_t_miss != null && t.S.pp.marin.cx === t.S.dn && where(t) === 'L0 wd2 a', 'answering a text counts as contact and takes no slot', where(t));

// A beat waiting at a place: marin_tools at Bay 7 on wd2 Afternoon.
U.tap(/Go to Bay Seven/);
ok(t.placeActs('bay7').some(a => a.id === 'marin_tools'), 'marin_tools waits at Bay 7 as an action');
U.tap(/^Marin · Marin$/);
U.choose();
ok(t.S.pp.marin.know === 30 && where(t) === 'L0 wd2 e', 'a beat at a place applies its fx and uses the slot', `${t.S.pp.marin.know} ${where(t)}`);

// "Skip to …" stops at a promise due on the way, and says why.
t.S.prom.push({id: 'k1_test', k: 'marin', at: 'dock', due: (t.S.dn + 1) * 4 + 3, what: 'to be at the dock'});
U.tap(/Skip to The flight/);
ok(where(t) === 'L0 wd3 m' && /promised Marin/.test(t.S.log[0].x), 'Skip stops on the day a promise is due', where(t) + ' ' + t.S.log[0].x);
while (U.open()) U.choose();
U.tap(/Go to the dock/);
ok(t.S.prom[0].kept === 1, 'going to the promised place keeps the promise');
const d0 = t.S.dn;
U.tap(/Skip to The flight/);
while (U.open() && !/flight/.test(U.title())) U.choose();
ok(where(t) === 'L0 wd5 a' && /The flight/.test(U.title()), 'Skip spends the free slots as rest and stops at the next fixed item', where(t));
ok(t.S.prom.length === 0, 'a kept promise is cleared at dawn');
ok(t.S.dn === d0 + 2, 'the daily hooks ran for every day passed', String(t.S.dn));

// Travel: the depart seam's stand-in ends the leg; the next town's pack is fetched before the leg changes.
U.choose(/Board/);
// road.js (K2): the gap panel and "Who did you call most?" come between the flight and the arrival.
for (let i = 0; i < 6 && t.S.leg === 'L0'; i++) { if (U.open()) U.choose(); await settle(); }
await settle();
ok(t.S.leg === 'R1' && t.S.c === 'kel' && t.S.dn === 22 && !!t.PK.kel && t.S.visited.includes('kel'), 'the next leg starts once its pack is in memory', `${t.S.leg} ${t.S.dn}`);
ok(t.S.at === 'hotel', 'arrival puts you where you stay', t.S.at);
ok(U.title() === 'Your container is held on the quay.', 'R1 wd1 Morning plays kel_held', U.title());
U.choose(/Teo/);
ok(t.S.f.kel_teo_help != null, 'a choice sets its flag');

// ---------- var groups ----------
// A synthetic group in its own pack: the first by pri whose when holds, then the catch-all.
t.packAdd('zz', {people: {}, lines: {zed: {beats: [
  {id: 'zz_a', var: 'zz_g', pri: 1, when: {flag: 'zz_fa'}, scene: [], ch: []},
  {id: 'zz_b', var: 'zz_g', pri: 3, when: {flag: 'zz_fb'}, scene: [], ch: []},
  {id: 'zz_c', var: 'zz_g', scene: [], ch: []}]}}});
const pickG = () => (t.beatPick(Object.values(t.BEAT).filter(b => b.var === 'zz_g'), {any: 1})[0] || {}).id;
ok(pickG() === 'zz_c', 'var: the catch-all plays when no other member holds', pickG());
t.S.f.zz_fa = {d: 0, r: 0};
ok(pickG() === 'zz_a', 'var: the one member that holds', pickG());
t.S.f.zz_fb = {d: 0, r: 0};
ok(pickG() === 'zz_b', 'var: highest pri first, ahead of file order', pickG());
t.S.bt.zz_a = {d: 0, l: 'R1'};
ok(pickG() === undefined, 'var: once one member has played, the group is done', String(pickG()));
// A group gate (vgate): read before any member's when; when it fails no member plays (the slot is free), the catch-all
// included; "Skip to" labels (stat) ignore it.
t.packAdd('zy', {people: {}, lines: {zed: {beats: [
  {id: 'zy_a', var: 'zy_g', pri: 1, when: {flag: 'zz_fa'}, vgate: {flag: 'zy_gate'}, scene: [], ch: []},
  {id: 'zy_c', var: 'zy_g', vgate: {flag: 'zy_gate'}, scene: [], ch: []}]}}});
const pickY = o => (t.beatPick(Object.values(t.BEAT).filter(b => b.var === 'zy_g'), o)[0] || {}).id;
ok(pickY({any: 1}) === undefined, 'vgate: a failing gate plays no member, the catch-all included', String(pickY({any: 1})));
ok(pickY({stat: 1}) === 'zy_a', 'vgate: stat (Skip to labels) ignores the gate as it ignores every condition', String(pickY({stat: 1})));
t.S.f.zy_gate = {d: 0, r: 0};
ok(pickY({any: 1}) === 'zy_a', 'vgate: with the gate open, the members pick as before', String(pickY({any: 1})));
delete t.S.f.zz_fa;
ok(pickY({any: 1}) === 'zy_c', 'vgate: with the gate open, the catch-all plays when no other member holds', String(pickY({any: 1})));
t.S.f.zz_fa = {d: 0, r: 0};
// The town's resolution group, by the weekend's band.
const res = () => t.beatPick(Object.values(t.BEAT).filter(b => b.var === 'kel_res'), {any: 1})[0].id;
ok(res() === 'kel_res_any', 'resolution: before the weekend, the catch-all', res());
t.S.res.R1 = {done: 1, band: 'pod', p: 3, ahead: ['vela'], behind: []};
ok(res() === 'kel_res_pod', 'resolution: the podium band picks kel_res_pod', res());
delete t.S.res.R1;

// ---------- a hub ----------
// R1 wd2 Evening is the beach feast: the opening, then one conversation per slot it spans (Evening, Night).
while (where(t) !== 'R1 wd2 e' || !/feast/.test(U.title())) {
  if (process.env.KDEBUG) console.log('step', where(t), U.title(), U.labels().join('|'));
  if (U.open()) U.choose(); else if (U.here(/Skip to/)) U.tap(/Skip to/); else U.tap(/^Rest$/);
  if (t.S.dn > 30 || ++guard > 400) { console.log('loop stopped at', where(t), U.title(), U.labels().join('|')); break; }
}
ok(U.title() === 'The beach feast' && U.toEnd() === 1 && /whole harbour/.test(U.body()), 'the hub opens with its panels', U.title());
U.choose(/Find someone/);
ok(U.labels().some(l => /^Tavi/.test(l)) && U.labels().some(l => /^Lise/.test(l)) && U.labels().includes('Leave the party'), 'the hub offers its conversations', U.labels().join(' | '));
U.choose(/^Tavi/);
U.toEnd();
ok(/Bram has heard/.test(U.body()) && U.labels().join('|') === 'Rematch|Next year|Ask Bram to judge it', 'a hub conversation brings its nested part (bram_feast) after its own panels and choices', `${U.body()} ${U.labels().join(' | ')}`);
U.choose(/Rematch/);
ok(t.S.bt.bram_feast != null, 'the nested part is marked seen with its conversation');
ok(where(t) === 'R1 wd2 n' && t.S.bt.tavi_feast != null, 'a conversation uses the hub\'s first slot', where(t));
ok(U.labels().some(l => /^Lise/.test(l)) && !U.labels().some(l => /^Tavi/.test(l)), 'the hub\'s second slot offers what is left', U.labels().join(' | '));
U.choose(/^Lise/);
U.choose();
ok(where(t) === 'R1 wd3 m' && t.S.bt.lise_feast != null && !U.open() || /morning/.test(U.title()), 'two conversations, then the hub is over', where(t) + ' ' + U.title());

// ---------- a host with a part ----------
// R1 wd5 Morning, the riders' meeting (vela_meet), hosts Noa's part noa_recuse (no condition, no choice). Two synthetic
// parts are added beside it: one whose condition holds (its panel is spliced in, its own fx apply when it plays, and its
// choices join the host's set: up to two, a choice whose need fails hidden) and one whose condition does not (left out).
t.LN.zed.beats.push(
  {id: 'zz_part', in: 'vela_meet', when: {flag: 'kel_teo_help'}, scene: [{bg: 'meeting', who: [], cap: 'Zed leans in.'}], fx: {flag: 'kel_zz_saw'},
    ch: [{t: 'Zed choice', fx: {}}, {t: 'Need hidden', need: {flag: 'zz_never'}, fx: {}}, {t: 'Zed second', fx: {}}]},
  {id: 'zz_nopart', in: 'vela_meet', when: {flag: 'zz_never'}, scene: [{bg: 'meeting', who: [], cap: 'Not here.'}], ch: [{t: 'Not shown', fx: {}}]});
t.packAdd('zz', {people: {}, lines: {zed: t.LN.zed}});
while (!(where(t) === 'R1 wd5 m' && /riders/.test(U.title()))) {
  if (process.env.KDEBUG) console.log('step', where(t), U.title(), U.labels().join('|'));
  if (U.open()) U.choose(); else if (U.here(/Skip to/)) U.tap(/Skip to/); else U.tap(/^Rest$/);
  if (t.S.dn > 30 || ++guard > 400) { console.log('loop stopped at', where(t), U.title(), U.labels().join('|')); break; }
}
ok(/riders/.test(U.title()), 'R1 wd5 Morning plays the host vela_meet', where(t) + ' ' + U.title());
const panels = U.toEnd();
ok(panels === 3 && /Zed leans in/.test(U.body()), 'the live parts\' panels are spliced in after the host\'s, the other left out', `${panels} ${U.body()}`);
ok(U.labels().join('|') === 'Fourth. And you?|Say nothing|Zed choice|Zed second', 'a part\'s choices (two) join the host\'s set, the one whose need fails hidden', U.labels().join(' | '));
U.choose(/Say nothing/);
ok(!!t.S.f.kel_zz_saw, 'a part\'s own fx apply when it plays');
ok(t.S.bt.noa_recuse != null && t.S.bt.zz_part != null && t.S.bt.zz_nopart == null && t.S.bt.vela_meet != null, 'the host and its played parts are marked seen together');

// ---------- the resolution, with a text variant ----------
// A part whose in names the catch-all (kel_res_any) joins whichever member plays (here kel_res_pod).
t.LN.zed.beats.push({id: 'zz_respart', in: 'kel_res_any', scene: [{bg: 'yard', who: [], cap: 'Zed watches the result.'}]});
t.packAdd('zz', {people: {}, lines: {zed: t.LN.zed}});
t.S.res.R1 = {done: 1, band: 'pod', p: 3, ahead: ['vela'], behind: []};
while (!(where(t) === 'R1 wd7 e' && U.open() && /podium/i.test(U.body()))) {
  if (process.env.KDEBUG) console.log('step', where(t), U.title(), U.labels().join('|'));
  if (U.open()) U.choose(); else if (U.here(/Skip to/)) U.tap(/Skip to/); else U.tap(/^Rest$/);
  if (t.S.dn > 30 || ++guard > 400) { console.log('loop stopped at', where(t), U.title(), U.labels().join('|')); break; }
}
ok(t.S.bt.kel_res_pod == null && /Vela is not cheering/.test(U.body()), 'R1 wd7 Evening plays kel_res_pod with its "ahead of Vela" variant', where(t) + ' ' + U.body());
U.toEnd();
ok(/Zed watches the result/.test(U.body()), 'a part whose in names the catch-all plays inside the member that plays', U.body());
U.choose();
ok(t.S.bt.kel_res_pod != null && t.S.bt.kel_res_any != null, 'the rest of the group is marked seen');

// ---------- the pend queue ----------
// The Sunday-night call rings now the weekend is raced (marin_call_r1, when raced): answer it first.
while (U.open()) U.choose();
const got = [];
t.EV.zzt = a => got.push(a);
t.modal('Busy', 'A scene is open.', [['Close', 0]]);
t.pq('zzt:one:two');
t.pq('zzt:one:two');
t.render();
ok(t.S.pend.length === 1 && !got.length, 'nothing is dispatched while a dialog is open; pq adds once', JSON.stringify(t.S.pend));
U.choose(/Close/);
ok(got.length === 1 && got[0] === 'one:two', 'an event is split at the first ":" only', JSON.stringify(got));
t.pq('nobody:here');
t.render();
ok(/does not know/.test(t.S.log[0].x), 'an unknown event is logged, not thrown');

// ---------- the vocabulary ----------
const W = ['st', 'stx', 'b', 'bx', 't', 'tx', 'know', 'mood', 'cash', 'pmood', 'flag', 'noflag', 'since', 'met', 'notmet', 'with', 'seen', 'notseen',
  'lvl', 'sto', 'stox', 'romo', 'hap', 'chance', 'leg', 'legx', 'rnd', 'rndx', 'c', 'wd', 'slot', 'dow', 'day', 'dayx', 'at', 'ph', 'road', 'home', 'visited',
  'sincer', 'sp', 'spx', 'jl', 'jlx', 'wo', 'wox', 'rom', 'claim', 'excl', 'hid', 'trav', 'taken', 'here', 'saw', 'sec', 'secfrom', 'lied', 'told',
  'bidr', 'cxa', 'ult', 'ultdue', 'style', 'dz', 'promise', 'cast', 'spo', 'jlo', 'woo', 'romany', 'romn', 'romnx', 'en', 'adr', 'sober', 'hung',
  'lodge', 'dirty', 'debt', 'roofp', 'heat', 'heatx', 'bars', 'barsx', 'desc', 'case', 'casex', 'fol', 'mrep', 'shows', 'spm', 'spon', 'nospon',
  'card', 'side', 'keep', 'quinnhold', 'raced', 'res', 'm1', 'rm1', 'rdnf1', 'last', 'lastx', 'ahead', 'behind', 'mahead', 'mbehind', 'contact',
  'holeshot', 'pos', 'posx', 'stand', 'gap', 'gapx', 'lead', 'alive', 'wins', 'pods', 'streak', 'qual', 'rpos', 'rposx', 'rres', 'grudge',
  'respect', 'h2h', 'throw', 'crown', 'plate', 'champ', 'wear', 'wearx', 'luckk', 'podk', 'tk', 'leakd', 'rr', 'dates', 'part',
  'nopart', 'impound', 'chats'];
const F = ['b', 't', 'scar', 'bk', 'tk', 'cash', 'mood', 'en', 'pmood', 'flag', 'unflag', 'mem', 'memk', 'gossip', 'xp', 'log', 'news', 'did', 'meet',
  'heat', 'sp', 'jl', 'wo', 'spk', 'jlk', 'wok', 'rom', 'romk', 'excl', 'hid', 'trav', 'secret', 'reveal', 'leak', 'jlall', 'know', 'lie', 'told',
  'fly', 'call', 'text', 'cx', 'promise', 'ult', 'adr', 'pair', 'epi', 'keep', 'slots', 'sleep', 'go', 'cue', 'skip', 'forfeit', 'dirty', 'debt',
  'roof', 'claim', 'lheat', 'case', 'desc', 'pinch', 'run', 'fol', 'clip', 'post', 'spm', 'spon', 'unspon', 'mrep', 'track', 'show', 'press',
  'edge', 'rform', 'fear', 'grudge', 'respect', 'wear', 'fix', 'part', 'holder', 'card', 'side', 'band', 'bet', 'qualdrop', 'rental', 'ride'];
ok(W.every(k => typeof t.WHEN[k] === 'function'), 'every condition of tech 2.7 is accepted', W.filter(k => !t.WHEN[k]).join(', '));
ok(F.every(k => typeof t.FX[k] === 'function'), 'every effect of tech 2.8 is accepted', F.filter(k => !t.FX[k]).join(', '));
// Each condition answers true or false for a sample value, without throwing, and a missing person is false.
const sample = {since: {zz_fa: 0}, lvl: {ride: 0}, sto: {noa: 0}, stox: {noa: 3}, romo: {noa: 0}, sincer: {zz_fa: 0}, spo: {noa: 0}, jlo: {noa: 0}, woo: {noa: 0},
  res: {band: 'pod'}, m1: {px: 12}, rm1: {vela: [1, 12]}, rpos: {vela: 1}, rposx: {vela: 12}, rres: {vela: 'pts'}, grudge: {vela: 0}, respect: {vela: 0},
  h2h: {vela: [0, 0]}, ult: true, debt: true, spon: true, nospon: true, luckk: null, podk: null, leg: 'R1', legx: 'R1', c: 'kel', slot: 'e', mood: 'flat',
  met: 'noa', notmet: 'zz', with: 'noa', seen: 'kel_held', notseen: 'zz', hap: 'x', ph: 'post', at: 'yard', visited: 'kel', style: 'secure', dz: 'proud',
  cast: 'w', lodge: 'home', card: 'x', side: 'x', keep: 'x', throw: 'ok', crown: 'win', plate: 'win', ahead: 'vela', behind: 'vela', mahead: 'vela',
  mbehind: 'vela', contact: 'vela', rdnf1: 'vela', romany: [2, 3], chance: 0.5, wd: [1, 7], dow: [0, 6], tk: {noa: 0}, leakd: 'noa', rr: ['vela', 'you'], dates: {noa: 1},
  part: 'pump', nopart: ['pump', 'grate'], chats: {noa: 1}};
const bools = new Set(['road', 'home', 'claim', 'excl', 'hid', 'trav', 'taken', 'here', 'saw', 'told', 'ultdue', 'promise', 'adr', 'sober', 'hung', 'desc',
  'quinnhold', 'raced', 'holeshot', 'lead', 'alive', 'champ', 'impound']);
const bad = [];
for (const k of W) { try { const v = k in sample ? sample[k] : bools.has(k) ? true : 1; const a = t.whenOk('noa', {[k]: v}), b = t.whenOk('nobody', {[k]: v});
  if (typeof a !== 'boolean' || typeof b !== 'boolean') bad.push(k); } catch (e) { bad.push(k + ' threw ' + e.message); } }
ok(!bad.length, 'every condition is total: a boolean for anyone, a missing person included', bad.join(', '));
ok(t.whenOk('nobody', {b: 0}) === false && t.whenOk('nobody', {sp: 0}) === false, 'a person condition on someone missing is false');
ok(t.whenOk(null, {zzz: 1}) === false, 'an unknown condition is false');
// Each effect runs on a sample value and leaves its mark in the save.
const fxs = {scar: [5, 10], bk: {bram: 2}, tk: {bram: 2}, mood: 'up', pmood: 5, flag: 'kel_zz', unflag: 'kel_zz', mem: 'x', memk: {bram: 'x'}, gossip: [4, 'x'],
  xp: {ride: 3}, log: 'A test line.', news: 'A radio line.', did: 'k1', meet: 'bram', spk: {bram: 2}, jlk: {bram: 2}, wok: {bram: 2}, romk: {bram: 1},
  secret: ['*', 10, 'love'], reveal: true, leak: true, fly: 'now', call: ['R1', 7, 'n', 'marin_call_r1', true], text: 'noa_t_clean', promise: 'p1', ult: ['u1', 3],
  pair: ['noa', 'bram'], epi: 0, keep: 'A brass compass', slots: 0, sleep: false, go: 'yard', cue: 'kel_turn', debt: {boyd: 500}, claim: {id: 'c1'}, desc: 1,
  run: 'mia_r_flash', clip: [3, 'A clip'], post: true, spon: 'vos', unspon: 'vos', track: {subject: 'noa'}, show: 's1', press: 'h1',
  edge: {top: 0.005, until: 'R1'}, rform: {vela: {turn: -0.01}}, fear: {vela: false}, grudge: {vela: 3}, respect: {vela: 3}, part: 'pump', holder: 'noa',
  card: 'kel_card_x', side: 'noa', band: {lo: 3, hi: 5, moto: 2, fee: 10000}, bet: {stake: 1000, on: 'top3'}, rental: true, ride: {mode: 'practice'},
  trav: 1, excl: 1, hid: 0, rom: 2, adr: 2, told: true, lie: 1, know: 1, jlall: 2, fol: 100, spm: 2, mrep: 2, case: 3, lheat: 4, heat: 5, dirty: 50, roof: 10,
  wear: 4, cash: 10, en: -1, b: 1, t: 1, sp: 1, jl: 1, wo: 1, cx: 1, forfeit: true, skip: true, fix: true, qualdrop: true, pinch: true};
const before = JSON.stringify(t.S), threw = [];
for (const k of F) { try { t.fxDo('noa', {[k]: k in fxs ? fxs[k] : 1}); } catch (e) { threw.push(k + ': ' + e.message); } }
ok(!threw.length, 'every effect runs', threw.join(', '));
const S = t.S;
ok(S.pp.noa.trav === 1 && S.trav === 'noa' && S.pp.noa.st === 2 && S.keeps.includes('A brass compass') && S.parts.includes('pump') && S.desc && S.edge.length > 0
  && S.rv.vela.g >= 3 && S.cards.includes('kel_card_x') && S.calls.some(c => c.id === 'marin_call_r1') && S.inbox.some(m => m.id === 'noa_t_clean')
  && S.pend.includes('beat:kel_turn') && S.pend.includes('pinch') && S.ult.some(u => u.id === 'u1') && S.debt.boyd === 500 && S.at === 'yard' && S.runs.length === 1,
  'effects are recorded in the save (a sample of them)');
ok(JSON.stringify(S) !== before && t.whenOk('noa', {trav: true, rom: 2, ult: 'u1'}) && t.whenOk(null, {keep: 'A brass compass', card: 'kel_card_x', debt: true}),
  'conditions read what effects wrote');
// Added 1 Dec 2026: tk (another's trust), leakd (a love secret leaked), rr (one ahead of another this weekend), and
// debt "clear" (the dollars and the favours owed to that person to zero; numbers still add).
{
  const S0 = t.S;
  S0.pp.noa.t = 40;
  ok(t.whenOk(null, {tk: {noa: 40}}) && !t.whenOk(null, {tk: {noa: 41}}) && !t.whenOk(null, {tk: {zz: 0}}), 'tk: {person: n} reads that person\'s trust');
  S0.sec = [{k: 'bram', o: 'noa', w: 10, kind: 'love'}, {k: 'noa', o: 'bram', w: 10, kind: 'crime', via: 'written', out: 1}, {k: 'tavi', o: 'lise', w: 5, kind: 'love', out: 1, conf: 1}];
  const none = t.whenOk(null, {leakd: false}) && !t.whenOk(null, {leakd: true}) && !t.whenOk(null, {leakd: 'lise'});
  S0.sec[0].out = 1; S0.sec[0].via = 'gossip';
  ok(none && t.whenOk(null, {leakd: true}) && t.whenOk(null, {leakd: 'bram'}) && !t.whenOk(null, {leakd: 'noa'}) && t.whenOk(null, {leakd: {to: 'noa'}}) && !t.whenOk(null, {leakd: {to: 'bram'}}) && !t.whenOk(null, {leakd: false}),
    'leakd: a leaked love secret (not a crime one, not a confession): an id is a secret involving that person, {to} one that reached them');
  const keep = S0.res[S0.leg];
  S0.res[S0.leg] = {done: 1, p: 4, rv: {vela: 2, cruz: 7}};
  ok(t.whenOk(null, {rr: ['vela', 'you']}) && t.whenOk(null, {rr: ['you', 'cruz']}) && !t.whenOk(null, {rr: ['you', 'vela']}) && !t.whenOk(null, {rr: ['vela', 'nico']}), 'rr: the first ahead of the second this weekend');
  S0.res[S0.leg] = {p: 4, rv: {vela: 2}};
  ok(!t.whenOk(null, {rr: ['vela', 'you']}), 'rr is false before the weekend is raced');
  S0.res[S0.leg] = keep;
  S0.debt.boyd = 300; S0.debt.fav = 2; S0.debt.since = 3; S0.debt.vos = 50; S0.fav = {vos: 1};
  t.fxDo(null, {debt: {boyd: 'clear'}});
  const b0 = S0.debt.boyd === 0 && S0.debt.fav === 0 && S0.debt.since == null && t.whenOk(null, {debt: false});
  t.fxDo(null, {debt: {vos: 'clear'}});
  t.fxDo(null, {debt: {boyd: 120}}); t.fxDo(null, {debt: {boyd: -20}}); t.fxDo(null, {debt: {boyd: 'favour'}});
  ok(b0 && S0.debt.vos === 0 && !S0.fav.vos && S0.debt.boyd === 100 && S0.debt.fav === 1, 'debt "clear" zeroes the dollars and the favours owed to that person; numbers and "favour" still add');
}
// A cue chain (the finale: hav_res cues hav_shore, which cues enddock) plays back to back in the beat's slot, before its
// ending: no slot passes, and the recap and a call waiting in the queue stay there until the chain is over.
{
  while (U.open()) U.choose();
  t.LN.zed.beats.push(
    {id: 'zz_c1', title: 'Chain one', fx: {cue: 'zz_c2'}, scene: [{bg: 'yard', who: [], cap: 'One.'}], ch: [{t: 'On', fx: {}}]},
    {id: 'zz_c2', title: 'Chain two', fx: {cue: 'enddock'}, scene: [{bg: 'yard', who: [], cap: 'Two.'}]},
    {id: 'zz_c2p', in: 'zz_c2', scene: [{bg: 'yard', who: [], cap: 'A part of two.'}], ch: [{t: 'Part choice', fx: {flag: 'kel_zz_part'}}]});
  t.packAdd('zz', {people: {}, lines: {zed: t.LN.zed}});
  const at0 = t.now(), seen = [];
  let doneAt = null;
  t.S.pend.push('recap', 'call:marin_call_r1');
  t.playBeat('zz_c1', {done: () => { doneAt = t.now(); }});
  let between = true;
  for (let g = 0; g < 10 && U.open() && doneAt == null; g++) { seen.push(U.title()); between &&= t.now() === at0 && t.S.pend.includes('recap') && t.S.pend.includes('call:marin_call_r1'); U.choose(); }
  ok(seen.join('|') === 'Chain one|Chain two|The End of the Dock' && doneAt === at0 && !!t.S.f.kel_zz_part,
    'a cue chain plays back to back in the same slot, its part included, ending on the End of the Dock, then the beat\'s own ending', seen.join(' | ') + ` ${at0} ${doneAt} ${t.now()}`);
  ok(between && t.S.bt.zz_c2 != null && t.S.bt.enddock != null, 'nothing waiting in the queue played in between');
  t.S.pend = t.S.pend.filter(e => e !== 'recap' && e !== 'call:marin_call_r1');
  while (U.open()) U.choose();
}
// The End of the Dock stand-in (until epi.js): with nobody waiting, the first alone beat whose when holds plays, and its fx.
{
  while (U.open()) U.choose();
  const epi0 = t.PK.epi;
  t.packAdd('epi', {people: (epi0 && epi0.people) || {}, endings: {dock: [{bg: 'yard', who: [], cap: 'The dock.'}],
    wait: {scene: [{bg: 'yard', who: [], cap: 'Someone waits.'}], ch: [{t: 'Walk out', walk: true}, {t: 'Turn back', turn: true}]},
    alone: [{id: 'zz_al1', when: {flag: 'zz_never'}, scene: [{bg: 'yard', who: [], cap: 'Never.'}]}, {id: 'zz_al2', scene: [{bg: 'yard', who: [], cap: 'Just the lake.'}], fx: {flag: 'kel_zz_alone'}}]}});
  delete t.S.bt.enddock;
  for (const k in t.S.pp) if (t.S.pp[k].st) t.S.pp[k].st = 0;
  let fin = 0; t.HOOK.enddock(() => { fin = 1; });
  const caps = [];
  for (let g = 0; g < 6 && U.open(); g++) { U.toEnd(); caps.push(U.body()); U.choose(); }
  ok(fin && caps.some(c => /Just the lake/.test(c)) && !caps.some(c => /Never|Someone waits/.test(c)) && !!t.S.f.kel_zz_alone,
    'the End of the Dock with nobody waiting: the dock frame, then the alone beat whose when holds (the last), and its fx', caps.join(' | '));
  if (epi0) t.packAdd('epi', epi0); else delete t.PK.epi;
  while (U.open()) U.choose();
}
// Nested parts (one level): a part's own live parts play straight after it, inside the host's scene; a nested part never
// plays when its parent part does not, nor on its own through a cue or a beat: event.
{
  while (U.open()) U.choose();
  const pn = cap => [{bg: 'yard', who: [], cap}];
  t.LN.zed.beats.push(
    {id: 'zz_n0', title: 'Nest host', scene: pn('Host here.'), ch: [{t: 'Host choice', fx: {}}]},
    {id: 'zz_n1', in: 'zz_n0', scene: pn('Parent part here.'), ch: [{t: 'Parent choice', fx: {}}]},
    {id: 'zz_n2', in: 'zz_n1', scene: pn('Nested part here.'), fx: {flag: 'kel_zz_nest'}, ch: [{t: 'Nested choice', fx: {}}]},
    {id: 'zz_n3', in: 'zz_n0', scene: pn('Sibling part here.')},
    {id: 'zz_m0', title: 'Nest host two', scene: pn('Host two here.'), ch: [{t: 'Go', fx: {}}]},
    {id: 'zz_m1', in: 'zz_m0', when: {flag: 'zz_never'}, scene: pn('Hidden parent here.')},
    {id: 'zz_m2', in: 'zz_m1', scene: pn('Orphan nested here.'), ch: [{t: 'Orphan choice', fx: {}}]},
    {id: 'zz_q', title: 'Cue nested', fx: {cue: 'zz_m2'}, scene: pn('Cue here.'), ch: [{t: 'On', fx: {}}]});
  t.packAdd('zz', {people: {}, lines: {zed: t.LN.zed}});
  const walk = () => { const caps = [U.body()]; let g = 20; while (g-- && U.nx()) { U.nx().click(); caps.push(U.body()); } return caps.map(c => (/(\w+( \w+)*) here\./.exec(c) || [])[1]).join('|'); };
  let done = 0;
  t.playBeat('zz_n0', {done: () => done++});
  const order = walk();
  ok(order === 'Host|Parent part|Nested part|Sibling part', 'a nested part\'s panels play straight after its parent part\'s, before the next part', order);
  ok(U.labels().join('|') === 'Host choice|Parent choice|Nested choice', 'a nested part\'s choices join the scene after its parent\'s', U.labels().join(' | '));
  U.choose(/Host choice/);
  ok(done === 1 && ['zz_n0', 'zz_n1', 'zz_n2', 'zz_n3'].every(id => t.S.bt[id] != null) && !!t.S.f.kel_zz_nest, 'the host, its parts and the nested part are marked seen together, the nested part\'s fx applied');
  t.playBeat('zz_m0', {done: () => done++});
  const order2 = walk();
  ok(order2 === 'Host two' && U.labels().join('|') === 'Go', 'a nested part does not play when its parent part does not', `${order2} ${U.labels().join(' | ')}`);
  U.choose(/Go/);
  ok(done === 2 && t.S.bt.zz_m2 == null, 'the nested part stays unseen');
  t.playBeat('zz_q', {done: () => done++});
  const seenQ = [];
  for (let g = 0; g < 5 && U.open() && done === 2; g++) { seenQ.push(U.title()); U.choose(); }
  ok(seenQ.join('|') === 'Cue nested' && done === 3 && t.S.bt.zz_m2 == null, 'a nested part never plays through a cue', seenQ.join(' | '));
  t.pq('beat:zz_m2'); t.render();
  ok(!U.open() && t.S.bt.zz_m2 == null, 'a nested part never plays on its own through a beat: event');
  t.S.pend = t.S.pend.filter(e => e !== 'beat:zz_m2');
  while (U.open()) U.choose();
}

// ---------- save and reload ----------
t.S.pend = [];
while (U.open()) U.choose();
t.save();
const savedJSON = A.w.localStorage.getItem('tour1');
const B = await page({tour1: savedJSON, 'tour.adult': '1'});
await settle();
ok(!B.errors.length, 'the reloaded page has no errors', B.errors.join(' | '));
ok(!!B.t.S && JSON.stringify(B.t.S) === savedJSON || (B.t.S && B.t.S.dn === JSON.parse(savedJSON).dn && B.t.S.leg === JSON.parse(savedJSON).leg && B.t.S.sl === JSON.parse(savedJSON).sl),
  'the save comes back as it was: day, leg and slot', B.t.S ? where(B.t) : 'no save');
const keep = ['dn', 'sl', 'leg', 'c', 'at', 'cash', 'f', 'bt', 'pp', 'inbox', 'sec', 'rv', 'keeps', 'visited'];
const diff = keep.filter(k => JSON.stringify(B.t.S[k]) !== JSON.stringify(JSON.parse(savedJSON)[k]));
ok(!diff.length, 'every part of the save round-trips', diff.join(', '));
ok(!!B.t.PK.kel && B.R.getElementById('kview') && !B.R.getElementById('kview').hidden, 'a reload loads the town the save is in and shows the story');

// ---------- a fixed item is never lost to a reload ----------
// Reload in the middle of a fixed beat: it plays again, because a scene is marked only once a choice is made.
const C0 = await page();
C0.R.getElementById('adult').click(); await settle(); C0.R.getElementById('begin').click();
const mid = C0.w.localStorage.getItem('tour1');
const C = await page({tour1: mid, 'tour.adult': '1'});
await settle();
ok(ui(C.R).title() === 'Marin' && C.t.S.bt.marin_arrive == null, 'a fixed beat cut short by a reload plays again', ui(C.R).title());

// ---------- a reload in the middle of a fixed beat's then panels ----------
// marin_arrive's first choice is given two then panels and a slot of time; the page is reloaded on the first then panel.
// The slot must count as filled (never the stand-in seam card), the choice's fx kept, and the time it passed spent.
{
  const D0 = await page();
  D0.R.getElementById('adult').click(); await settle();
  const mb = D0.t.LN.marin.beats.find(b => b.id === 'marin_arrive');
  mb.ch[0] = Object.assign({}, mb.ch[0], {fx: Object.assign({}, mb.ch[0].fx, {flag: 'mia_zz_then'}),
    then: [{bg: 'bay7', who: [], cap: 'First then panel.'}, {bg: 'bay7', who: [], cap: 'Second then panel.'}]});
  D0.t.packAdd('zz', {people: {}, lines: {}});
  D0.R.getElementById('begin').click();
  const u0 = ui(D0.R);
  u0.choose();
  ok(/First then panel/.test(u0.body()), 'the choice plays its first then panel', u0.body());
  const mid2 = D0.w.localStorage.getItem('tour1');
  const D = await page({tour1: mid2, 'tour.adult': '1'});
  await settle();
  const u = ui(D.R);
  ok(D.t.S.bt.marin_arrive != null && D.t.S.f.mia_zz_then != null && D.t.S.bt['#L0|1|m'] != null, 'the beat, its fx and the slot are kept through the reload');
  ok(!/arrive|This story seam/.test(u.title() + u.body()) && where(D.t) === 'L0 wd1 a' && /Bay 7/.test(u.title()),
    'the reload finishes the slot instead of playing the seam card', where(D.t) + ' ' + u.title() + ' ' + u.body());
  ok(D.t.S.owed === null, 'nothing is left owed');
}

// ---------- postcards ----------
// A Kelso text on a later leg (noa_t_postcard, leg L2) is carried in epi.json and arrives on L2 with Kelso's pack not loaded,
// showing Noa's name.
{
  const Q = await page();
  Q.R.getElementById('adult').click(); await settle();
  const q = Q.t, S = q.S;
  ok(!q.PK.kel && !q.P.noa, 'a fresh page in Miami: Kelso\'s pack is not loaded');
  S.pp.noa = Object.assign(JSON.parse(JSON.stringify(q.pp('marin'))), {met: 1});
  S.f.kel_teo_help = {d: 0};
  const L2 = q.T().legs.findIndex(g => g.id === 'L2');
  S.li = L2; S.leg = 'L2'; S.c = 'mia'; S.inbox = [];
  const before = q.morning(), got = S.inbox.some(m => m.id === 'noa_t_postcard');
  S.leg = 'L0'; S.li = 0; S.inbox = []; q.morning();
  const notL0 = !S.inbox.some(m => m.id === 'noa_t_postcard');
  S.li = L2; S.leg = 'L2';
  q.showText('noa_t_postcard');
  const u = ui(Q.R);
  ok(got && notL0, 'the postcard arrives on its leg (L2), not before', JSON.stringify(S.inbox));
  ok(/Text from Noa/.test(u.title()) && /postcard from the quay/.test(u.body()) && q.P.noa?.away === 1, 'it shows Noa by name, from the carried record', u.title() + ' ' + u.body());
  u.choose(/Write back/);
  ok(S.bt.noa_t_postcard != null && !Q.errors.length, 'answering it marks it seen, with no page errors', Q.errors.join(' | '));
}

// ---------- a date played ----------
// A played date is marked seen in S.bt (seen:"marin_d_stilts" reads it) and counted (dates:{marin:n}).
{
  const D = await page();
  const u = ui(D.R), T2 = D.t;
  D.R.getElementById('adult').click(); await settle();
  D.R.getElementById('begin').click();
  u.choose(); u.choose();
  u.tap(/Go to the club/);
  Object.assign(T2.pp('marin'), {b: 40, sp: 40});
  ok(!T2.whenOk(null, {dates: {marin: 1}}) && !T2.whenOk(null, {seen: 'marin_d_stilts'}), 'dates and seen are false before any date');
  u.tap(/Talk to Marin/);
  u.choose(/Take Marin out: Stilt houses/);
  u.choose(/Head back/);
  ok(T2.S.bt.marin_d_stilts != null && T2.whenOk(null, {seen: 'marin_d_stilts'}), 'a played date is marked seen in S.bt', JSON.stringify(T2.S.bt.marin_d_stilts));
  ok(T2.pp('marin').dc === 1 && T2.whenOk(null, {dates: {marin: 1}}) && !T2.whenOk(null, {dates: {marin: 2}}), 'dates: {marin: 1} after one date, not 2', String(T2.pp('marin').dc));
  T2.pp('marin').dc = 0; T2.pp('marin').dv = ['marin_d_stilts', 'marin_d_colada'];
  ok(T2.whenOk(null, {dates: {marin: 2}}) && !T2.whenOk(null, {dates: {nobody: 0}}), 'dates: an older save\'s distinct dates count as a floor; a missing person is false');
  ok(!D.errors.length, 'no page errors in the date run', D.errors.join(' | '));
}

// ---------- tokens are escaped ----------
{
  const E = await page();
  E.R.getElementById('adult').click(); await settle();
  E.t.S.me.first = '<img src=x onerror="window.__pwned=1">';
  E.t.PK.mia.city.n = '<b id=evil>';
  E.t.town('mia');
  E.t.cut('Tokens', [{bg: 'bay7', who: [], cap: '{me} in {town}, {mylast}, {trophy}.'}], [['Go on', 0]]);
  const m = E.R.getElementById('sheet');
  ok(!m.querySelector('img') && !m.querySelector('#evil') && /&lt;img/.test(m.innerHTML) && /&lt;b id=evil&gt;/.test(m.innerHTML) && !E.w.__pwned,
    'token expansions (the player\'s name, a town\'s name) reach the page escaped', m.innerHTML.slice(0, 200));
}

// ---------- small rules ----------
{
  t.S.res[t.S.leg] = Object.assign(t.S.res[t.S.leg] || {}, {luckk: undefined, podk: undefined});
  ok(t.whenOk(null, {luckk: null}) === true && t.whenOk(null, {podk: null}) === true, 'luckk and podk null are true when nobody was kissed or brought up');
  ok(t.whenOk(null, {luckk: ['vela', null]}) === true && t.whenOk(null, {luckk: 'vela'}) === false, 'luckk null inside a list, and an id when nobody was');
  t.S.res[t.S.leg].luckk = 'vela'; t.S.res[t.S.leg].podk = 'noa';
  ok(t.whenOk(null, {luckk: null}) === false && t.whenOk(null, {luckk: 'vela'}) === true && t.whenOk(null, {podk: ['noa']}) === true && t.whenOk(null, {podk: null}) === false,
    'luckk and podk read who it was');
  while (U.open()) U.choose();
  t.S.bt.lise_feast = undefined; delete t.S.bt.lise_feast;
  t.pq('beat:lise_feast'); t.render();
  ok(!U.open() && t.S.bt.lise_feast == null, 'a part never plays on its own through a beat: event');
  const h0 = t.S.heat = 50, c0 = t.S.c;
  t.T().rules.heat = {bars: [20, 40, 60, 80, 95], decay: {miami: 0, miami3: 0, away: 0}};
  t.DAY_HOOKS.find(x => x.name === 'heat').f();
  ok(t.S.heat === h0, 'a heat decay set to 0 is 0, not the default', `${h0}->${t.S.heat} in ${c0}`);
  t.S.trav = 'gone1'; let thrown = '';
  try { t.fxDo('noa', {trav: 1}); } catch (e) { thrown = e.message; }
  ok(!thrown && t.S.trav === 'gone1', 'trav refuses a second follower even when the first one\'s pack is not loaded', thrown);
  t.S.trav = '';
  // part / nopart read the fitted parts; a shop choice giving a part already fitted is hidden; impound reads S.impound;
  // chats counts the chats had with a person.
  const parts0 = t.S.parts.slice();
  t.S.parts = ['grate'];
  ok(t.whenOk(null, {part: 'grate'}) && t.whenOk(null, {part: ['pump', 'grate']}) && !t.whenOk(null, {part: 'pump'}) && t.whenOk(null, {nopart: 'pump'}) && !t.whenOk(null, {nopart: ['pump', 'grate']}),
    'part: any of them fitted; nopart: none of them');
  t.LN.zed.beats.push({id: 'zz_shop', title: 'Shop', scene: [{bg: 'yard', who: [], cap: 'Parts.'}],
    ch: [{t: 'Buy the grate', fx: {part: 'grate'}}, {t: 'Buy the pump', fx: {part: 'pump'}}, {t: 'Leave', fx: {}}]});
  t.packAdd('zz', {people: {}, lines: {zed: t.LN.zed}});
  t.playBeat('zz_shop', {done: () => {}});
  U.toEnd();
  const shop = U.labels();
  ok(shop.join('|') === 'Buy the pump|Leave', 'a shop choice giving a part already fitted is hidden', shop.join(' | '));
  U.choose(/Leave/);
  t.S.parts = parts0;
  const imp0 = t.S.impound;
  t.S.impound = 1; const i1 = t.whenOk(null, {impound: true}) && !t.whenOk(null, {impound: false});
  t.S.impound = 0; const i0 = !t.whenOk(null, {impound: true}) && t.whenOk(null, {impound: false});
  t.S.impound = imp0;
  ok(i1 && i0, 'impound: true while the ski is impounded, false otherwise');
  const cs0 = t.pp('noa').cs.slice();
  t.pp('noa').cs = ['noa_c_work', 'noa_c_past'];
  ok(t.whenOk(null, {chats: {noa: 2}}) && !t.whenOk(null, {chats: {noa: 3}}) && !t.whenOk(null, {chats: {nobody: 1}}), 'chats: {noa: 2} after two chats, not 3; a missing person is false');
  t.pp('noa').cs = cs0;
  // fx order: give-type effects apply before effects that start something, whatever order the keys are written in.
  {
    const order = [], keep = {};
    for (const x of ['run', 'ride', 'show', 'cue', 'card', 'part', 'keep', 'flag']) { keep[x] = t.FX[x]; t.FX[x] = v => order.push(x); }
    t.fxDo(null, {run: 'x', card: 'x', ride: 'x', part: 'x', show: 'x', keep: 'x', cue: 'x', flag: 'x'});
    Object.assign(t.FX, keep);
    ok(order.join('|') === 'card|part|keep|flag|run|ride|show|cue', 'fx: card, part, keep and flag apply before run, ride, show and cue, in written order otherwise', order.join(' | '));
  }
}

// ---------- the racing page's contract ----------
U.tap(/Free play/);
ok(A.w.CITYON === false && A.calls.includes('city:false'), 'Free play hands the page to the racing (HS.city(false))');
A.w.CITY.enter();
ok(A.w.CITYON === true, 'CITY.enter brings the story back');
ok(!A.errors.length, 'no page errors in the whole run', A.errors.join(' | '));

rmSync(TMP, {recursive: true, force: true});
console.log(`\n${n - fails}/${n} passed`);
process.exit(fails ? 1 : 0);
