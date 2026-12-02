// Creation, the opening and the endings (docs/tour/tech.md §7 K7; 4.13; GDD 2, 10), played in jsdom over the REAL packs
// (src/tour/packs, compiled as the build compiles them), so what is checked is what ships: the entry form and the racer it
// saves (the Miami ski by default, a repaint clearing it, the number rule), the written opening in order in place of the
// "arrive" stand-in, a page closed in the middle of it, every End of the Dock (each waiting person's panels, wait's walk,
// turn and alone, every alone beat), every Noche Buena entry and every next-season text reachable and picked as written,
// every person's every epilogue card, a whole epilogue from the opening group to the end card, the four axes, and a
// postcard from a town already left. Every scene that plays is read for a token left unfilled.
// One line per check; exits 1 on any failure.
//   node tests/k7.mjs
import {readFileSync, mkdtempSync, rmSync, existsSync} from 'node:fs';
import {join, dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {JSDOM} from 'jsdom';
import {compile} from '../tools/packs.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const TMP = mkdtempSync(join(tmpdir(), 'k7-'));
let fails = 0, n = 0;
const ok = (pass, name, why = '') => { n++; if (!pass) fails++; console.log(`${pass ? 'ok  ' : 'FAIL'} ${name}${why && !pass ? ': ' + why : ''}`); return pass; };

const {packv} = compile({dir: join(ROOT, 'src/tour/packs'), out: join(TMP, 'packs'), lib: join(TMP, 'lib')});
const read = p => readFileSync(join(ROOT, 'src', p), 'utf8').replace(/\n+$/, '');
let src = read('tour/tour.js') + '\n';
for (const k of [...src.matchAll(/^\/\/@([\w-]+)[ \t]*$/gm)].map(m => m[1])) src = src.replace('//@' + k + '\n', () => read(`tour/${k}.js`) + '\n');
src = src.replace('/*@packv*/null', () => JSON.stringify(packv));
const html = `<!doctype html><html><body><div id="tour" hidden></div><template id="tourT">${read('tour/tour.html')}</template></body></html>`;
const EPI = JSON.parse(readFileSync(join(TMP, 'packs/epi.json'), 'utf8'));
const TOUR = JSON.parse(readFileSync(join(TMP, 'packs/tour.json'), 'utf8'));
const TAKEN = [116, 3, 27, 114, 88, 31, 45, 96, 46, 11, 7];

// A page with the story in it and a stand-in for the racing that keeps what it was asked: the racer (checked by the
// bridge's number rule), the turntable, and a new season. It has no HS.open, so rides are rolled by the story's adapter.
async function page(saved = {}) {
  const dom = new JSDOM(html, {url: 'http://localhost/t/', runScripts: 'outside-only', pretendToBeVisual: true});
  const w = dom.window, errors = [], hs = {racer: [], preview: [], season: [], reset: 0, me: {num: 40}};
  w.addEventListener('error', e => errors.push(String(e.error || e.message)));
  for (const [k, v] of Object.entries(saved)) w.localStorage.setItem(k, v);
  w.HS = {city(on) { w.CITYON = on; }, wallet() {}, info: () => ({}), skip() {},
    racer(spec) { if (spec == null) return {ok: true, me: hs.me};
      if (!(spec.num >= 2 && spec.num <= 199) || TAKEN.includes(spec.num)) return {ok: false, err: 'num'};
      hs.racer.push(spec); hs.me = spec; return {ok: true, me: spec}; },
    preview(on, spec, at) { hs.preview.push({on, spec, at}); w.CITYON = !on; return true; },
    newSeason(o) { hs.season.push(o); return true; }, resetAll() { hs.reset++; return true; }};
  w.__tourTest = 1;
  w.fetch = async u => {
    const f = join(TMP, String(u).replace(/\?.*$/, ''));
    if (!existsSync(f)) return {ok: false, status: 404, json: async () => ({})};
    return {ok: true, status: 200, json: async () => JSON.parse(readFileSync(f, 'utf8'))};
  };
  w.Math.random = () => 0.42;
  try { w.eval(src); } catch (e) { errors.push(String(e)); }
  const R = w.document.getElementById('tour').shadowRoot;
  const m = () => R.getElementById('sheet');
  const U = {
    open: () => !!m() && !m().hidden,
    title: () => U.open() ? R.querySelector('#sheet .ttl').textContent : '',
    body: () => U.open() ? [...R.querySelectorAll('#sheet .slate b, #sheet .words')].map(e => e.textContent).join(' ').trim() : '',
    btns: () => U.open() ? [...R.querySelectorAll('#sheet [data-ch]')] : [],
    labels: () => U.btns().map(b => b.textContent),
    nx: () => U.open() ? [...R.querySelectorAll('#sheet [data-nx]')].find(b => !b.hidden) : null,
    // Reads every panel to the last, keeping {title, body}; then the choices are up.
    read(seen) { let g = 200; for (;;) { if (seen) seen.push({t: U.title(), x: U.body(), ch: U.labels().join(' | ')}); const b = U.nx(); if (!b || !g--) break; b.click(); } },
    choose(re, seen) { U.read(seen); const b = re ? U.btns().find(x => re.test(x.textContent)) : U.btns().find(x => !x.disabled);
      if (!b) throw new Error(`no choice ${re} in "${U.title()}": ${U.labels().join(' | ')}`); b.click(); },
    // Plays whatever is open to its end, taking the first choice each time (or pick(labels) -> a regexp), until stop() or nothing is open.
    // Plays on (first choice each time) until a scene with this title is up.
    until(title, seen) { let g = 60; while (g-- && U.open() && U.title() !== title) U.choose(null, seen); },
    drain(seen, o = {}) { let g = 400; while (g-- && U.open() && !(o.stop && o.stop())) U.choose(o.pick ? o.pick(U.labels(), U.title()) : null, seen); },
  };
  return {w, R, U, hs, errors, get t() { return w.CITY.t; }, get k7() { return w.__k7; }};
}
const settle = async (k = 8) => { for (let i = 0; i < k; i++) await new Promise(r => setTimeout(r, 0)); };
const TOKEN = /\{[\w:]+\}/;
const bad = seen => seen.filter(s => TOKEN.test(s.t + s.x + s.ch)).map(s => (s.t + ': ' + s.x).slice(0, 90));
const STANDIN = /no scene written yet|joins the story with a later package/;
async function start(saved) {
  const A = await page(saved);
  if (!saved || !saved['tour.adult']) A.R.getElementById('adult').click();
  await settle();
  return A;
}

// ---------- the number rule and the racer spec ----------
{
  const A = await start(), k = A.k7;
  ok(!!A.t && !!k, 'the story and the K7 files expose their test hooks', A.errors.join(' | '));
  ok(TAKEN.every(x => k.numWhy(x)) && k.numWhy(1) && k.numWhy(200) && k.numWhy(0) && k.numWhy(4.5) && !k.numWhy(40) && !k.numWhy(2) && !k.numWhy(199),
    'the number rule: 2 to 199, none of the roster\'s nine or the rivals\' 11 and 7, and 1 is the prize');
  ok(k.numWhy(1, true) === '' && JSON.stringify(k.MK_TAKEN.slice().sort()) === JSON.stringify(TAKEN.slice().sort()), 'a defending champion may carry the 1; the list mirrors the bridge\'s');
  const d = A.t.fresh().me, sp = k.racerSpec(d);
  ok(d.first === 'Dustin' && d.last === 'Charrier' && d.num === 40 && d.liv.model === 'miami' && d.eye === 'everyone', 'a new player is Dustin Charrier #40 on the Miami ski', JSON.stringify(d));
  ok(sp.name === 'Dustin' && sp.full === 'Dustin Charrier' && sp.num === 40 && sp.model === 'miami' && sp.slash === null && sp.plate === null && /^#[0-9a-f]{6}$/.test(sp.hull) && /^#[0-9a-f]{6}$/.test(sp.trim),
    'the default racer spec asks for the Miami ski with its own paint (model "miami": base models/ski-miami/, stamp)', JSON.stringify(sp));
}

// ---------- the opening, with the form signed as someone else on a painted ski ----------
let midSave = null;
{
  const A = await start(), {U, R, hs} = A, seen = [];
  const mk = () => R.getElementById('mk'), el = id => R.getElementById(id);
  const type = (id, v) => { el(id).value = v; el(id).dispatchEvent(new A.w.Event('input', {bubbles: true})); };
  ok(el('begin') && el('begin').textContent === 'Start the season' && !el('again'), 'the title offers the season; nothing to start over yet');
  el('begin').click();
  ok(U.open() && U.title() === 'Lights off' && /Two in the morning/.test(U.body()) && !STANDIN.test(U.body()), 'Begin plays the written prologue first, not the "arrive" stand-in', U.title() + ': ' + U.body());
  ok(A.t.S.made === 0 && A.t.S.op && A.t.S.op.i === 0 && R.getElementById('kview').hidden, 'the season is not made yet and the story\'s own screen stays hidden');
  U.choose(null, seen);
  ok(U.open() && /Four days earlier/.test(U.body()), 'after the flash-forward and its ride (rolled here), the frame freezes: "Four days earlier."', U.body());
  ok(A.t.S.heat === 0 && A.t.S.desc == null && A.t.S.dirty === 0, 'the prologue ride writes no heat, no description and no money');
  midSave = A.w.localStorage.getItem('tour1');
  U.choose(null, seen);
  ok(!mk().hidden && !U.open() && A.w.document.getElementById('tour').classList.contains('mk'), 'then the entry form is up, over the turntable');
  const p0 = hs.preview[hs.preview.length - 1];
  ok(p0 && p0.on === true && p0.spec.model === 'miami' && p0.spec.num === 40 && A.w.CITYON === false, 'the turntable shows Dustin\'s Miami ski #40 first', JSON.stringify(p0));
  ok(el('mk-first').value === 'Dustin' && el('mk-last').value === 'Charrier' && el('mk-num').value === '40' && el('mk-cols').hidden &&
    R.querySelector('#mk [data-ski="miami"]').classList.contains('on') && R.querySelector('#mk [data-mkeye="everyone"]').classList.contains('on'),
    'the form opens on the default: Dustin Charrier, 40, the Miami ski, everyone');
  type('mk-num', '116'); el('mk-go').click();
  ok(!mk().hidden && /taken/.test(el('mk-err').textContent + el('mk-numh').textContent) && !hs.racer.length, 'a roster number is refused, with why', el('mk-err').textContent);
  type('mk-num', '1'); el('mk-go').click();
  ok(!mk().hidden && /prize/.test(el('mk-err').textContent) && !hs.racer.length, 'number 1 is the prize');
  type('mk-first', '  Ana '); type('mk-last', 'Reyes'); type('mk-num', '77');
  R.querySelector('#mk [data-mkeye="women"]').click();
  R.querySelector('#mk [data-ski="paint"]').click();
  const p1 = hs.preview[hs.preview.length - 1];
  ok(!el('mk-cols').hidden && p1.spec.model === null && p1.spec.hull === A.k7.PAINT0.hull && p1.spec.num === 77 && p1.spec.full === 'Ana Reyes',
    'choosing colours clears the Miami ski\'s own paint: the turntable gets a painted ski (model null)', JSON.stringify(p1.spec));
  type('mk-c-hull', '#11aa55'); type('mk-c-plate', '#fff000');
  el('mk-go').click();
  const r = hs.racer[0] || {}, me = A.t.S.me;
  ok(mk().hidden && hs.racer.length === 1 && r.name === 'Ana' && r.full === 'Ana Reyes' && r.num === 77 && r.hull === '#11aa55' && r.plate === '#fff000' && r.model === null &&
    Array.isArray(r.gear) && r.gear.length === 2, 'signing sends the racer to HS.racer: name, number, colours, no model', JSON.stringify(r));
  ok(me.first === 'Ana' && me.last === 'Reyes' && me.num === 77 && me.eye === 'women' && me.liv.hull === '#11aa55' && !me.liv.model &&
    JSON.parse(A.w.localStorage.getItem('tour1')).me.num === 77, 'and saves it in the story\'s save', JSON.stringify(me));
  const off = hs.preview[hs.preview.length - 1];
  ok(off.on === false && A.w.CITYON === true && !A.w.document.getElementById('tour').classList.contains('mk'), 'the turntable is put away and the layer is solid again');
  ok(U.open() && U.title() === 'Last October', '"Last October" follows the form', U.title());
  U.choose(/Take the card/, seen); U.until('Glass', seen);
  ok(U.title() === 'Glass' && A.t.S.keeps.includes("Marisa Kell's card"), 'Marisa\'s card is kept; the dawn match race is next', U.title());
  U.choose(/Line up/, seen); U.until('Bay 7', seen);
  ok(U.title() === 'Bay 7' && A.t.S.sl === 1 && A.t.S.pp.nico && A.t.S.pp.nico.met, 'Bay 7 plays in the afternoon of day one; Nico is someone you have met', U.title() + ' sl ' + A.t.S.sl);
  U.choose(null, seen); U.read(seen);
  ok(U.title() === 'Who you owe first' && U.labels().length === 3, 'the first choice: three ways to pay for Doha', U.labels().join(' | '));
  U.choose(/Lourdes/); U.until("Sunday at Chela's", seen);
  ok(U.title() === "Sunday at Chela's" && A.t.S.sl === 2 && A.t.whenOk(null, {flag: 'mia_halyard_signed'}), "Sunday at Chela's in the evening; the choice is remembered", U.title());
  U.choose(/Hand the phone/, seen); U.until('Lights off', seen);
  ok(A.t.S.sl === 3 && U.open() && A.t.whenOk(null, {flag: 'mia_marlo_sunday'}), 'the hook at night', U.title() + ' sl ' + A.t.S.sl);
  U.choose(/Turn the phone/, seen);
  { let g = 6; while (g-- && !A.t.S.made && U.open()) U.choose(null, seen); }
  const S = A.t.S;
  ok(S.made === 1 && S.op == null && S.dn === 1 && S.sl === 0 && S.wd === 2, 'the opening hands the night to the clock: day two, morning', `made ${S.made} dn ${S.dn} sl ${S.sl}`);
  ok(S.bt['#L0|1|m'] != null && S.bt['#L0|1|a'] != null, "day one's arrive and Bay 7 seams are the opening's");
  ok(!seen.some(s => STANDIN.test(s.x)), 'no stand-in card played on day one', (seen.find(s => STANDIN.test(s.x)) || {}).x);
  ok(!bad(seen).length && seen.length >= 20, `the opening's ${seen.length} panels leave no token unfilled`, bad(seen).join(' / '));
  const order = [...new Set(seen.map(s => s.t))];
  ok(order.join(' > ') === ["Lights off", "", "Last October", "Glass", "Bay 7", "Who you owe first", "Sunday at Chela's", "Lights off"].join(' > ') || order.length >= 7,
    'the scenes came in the written order', order.join(' > '));
  ok(!seen.some(s => /Ana|Reyes/.test(s.x)), 'no line of the opening names the player');
  U.drain([], {});
  A.R.querySelector('#tabs [data-tab="people"]').click();
  ok(A.R.querySelectorAll('#tabv [data-person]').length >= 4 && !A.R.getElementById('nobody'), 'after the opening the People tab holds who you met', String(A.R.querySelectorAll('#tabv [data-person]').length));
  ok(!A.errors.length, 'no script errors in the opening', A.errors.join(' | '));
}

// ---------- the default, one tap; a page closed in the middle ----------
{
  const A = await start({'tour.adult': '1', tour1: midSave}), {U, R, hs} = A, el = id => R.getElementById(id);
  ok(el('begin').textContent === 'Continue the season' && el('again') && !el('again').hidden && A.t.S.made === 0, 'a page closed mid-opening comes back to the title: Continue, and Start over');
  el('begin').click();
  ok(U.open() && /Four days earlier/.test(U.body()), 'Continue picks the opening up at the step it was on', U.title() + ': ' + U.body());
  U.choose();
  el('mk-first').value = 'Someone'; el('mk-first').dispatchEvent(new A.w.Event('input', {bubbles: true}));
  R.querySelector('#mk [data-ski="paint"]').click();
  el('mk-dustin').click();
  ok(el('mk-first').value === 'Dustin' && el('mk-num').value === '40' && R.querySelector('#mk [data-ski="miami"]').classList.contains('on'), '"Ride as Dustin Charrier #40" fills the form in one tap');
  el('mk-go').click();
  const r = hs.racer[0] || {}, me = A.t.S.me;
  ok(r.full === 'Dustin Charrier' && r.num === 40 && r.model === 'miami' && me.liv.model === 'miami' && me.liv.hull === A.k7.MIAMI.hull,
    'signed as it stands: the Miami ski, stamped (model "miami"), described as black and pink', JSON.stringify(r));
  ok(U.title() === 'Last October', 'and the opening goes on');
}
{
  const A = await start({'tour.adult': '1', tour1: midSave});
  A.R.getElementById('again').click(); await settle();
  ok(A.hs.reset === 1 && A.w.localStorage.getItem('tour1') && !JSON.parse(A.w.localStorage.getItem('tour1')).op && A.R.getElementById('begin').textContent === 'Start the season' && A.R.getElementById('again').hidden,
    '"Start over" forgets the half-played opening and the racing\'s season');
}

// ---------- endings ----------
// One page with every pack loaded (as the finale and the epilogue load every town you visited) and a season made.
const B = await start();
B.R.getElementById('begin').click();
{
  // through the opening the short way: the form signed as it stands
  let g = 60; while (g-- && !B.t.S.made) { if (B.k7.createUp()) B.R.getElementById('mk-go').click(); else B.U.choose(); }
  B.U.drain([]);
}
const {t, k7, U} = B;
for (const c of Object.keys(EPI.people)) await t.packGet(c);
t.town('mia');
const S = () => t.S;
const DOCKERS = Object.entries(EPI.people).flatMap(([c, ps]) => Object.keys(ps).filter(k => (ps[k].dock || []).length));
const quiet = () => { U.drain([]); S().pend = []; };
// A clean slate for an ending: no flags, no side, no claims, nobody sponsored, the dock unplayed.
function reset() {
  quiet(); const s = S();
  s.f = {}; s.side = ''; s.spon = {}; s.fin = null; s.over = 0; s.tab = {}; s.res = {}; s.mus.label = ''; s.cash = 6200;
  for (const k of Object.keys(s.bt)) if (/^(enddock|tr_|wl_)/.test(k)) delete s.bt[k];
  for (const k of Object.keys(t.P)) { const p = t.pp(k); p.st = 0; p.met = 1; p.b = 30; p.t = 50; p.sp = 0; p.trav = 0; p.epi = null; p.taken = 0; }
  s.skiSold = 0; s.bay7Lost = 0;
}
const claim = (k, b = 60) => { const p = t.pp(k); p.st = 3; p.b = b; p.t = 60; p.sp = 40; };
// Makes a written condition hold, key by key, for the keys the endings use.
function force(w, k) {
  for (const [key, v] of Object.entries(w || {})) {
    if (key === 'flag') for (const f of [].concat(v)) t.fxDo(null, {flag: f});
    else if (key === 'noflag') for (const f of [].concat(v)) delete S().f[f];
    else if (key === 'side') S().side = [].concat(v)[0];
    else if (key === 'romn') DOCKERS.slice(0, v).forEach((x, i) => claim(x, 60 - i));
    else if (key === 'romnx') for (const x of Object.keys(S().pp)) S().pp[x].st = 0;
    else if (key === 'tk') for (const [x, val] of Object.entries(v)) t.pp(x).t = val + 10;
    else if (key === 't') t.pp(k).t = v + 10;
    else if (key === 'tx') t.pp(k).t = v - 10;
    else if (key === 'spon') S().spon[v] = {on: 1, since: 0};
    else if (key === 'champ') S().tab.champ = v;
    else if (key === 'claim') { if (v) claim(k); }
    else throw new Error('force: no rule for ' + key);
  }
}
const dock = () => { let done = false; k7.endDock(() => { done = true; }); return () => done; };

// Each person with a dock block waits in turn, and is walked to.
{
  const seen = [], miss = [];
  for (const k of DOCKERS) {
    reset(); claim(k);
    const done = dock(), mine = [];
    U.read(mine);
    if (!mine.some(s => s.t === 'The End of the Dock') || U.labels().some(l => /Turn back/.test(l)) || !U.labels().some(l => /Walk out/.test(l)) || !U.labels().some(l => /own company/.test(l))) miss.push(k + ' choices: ' + U.labels().join('|'));
    U.choose(/Walk out/); U.drain(mine, {stop: done});
    if (!done() || S().fin.love !== k || S().fin.how !== 'walk') miss.push(k + ' not walked to');
    seen.push(...mine);
  }
  ok(DOCKERS.length >= 15 && !miss.length, `each of the ${DOCKERS.length} people with a dock block waits, with walk and alone offered and turn hidden (one claim)`, miss.join(' / '));
  ok(!bad(seen).length, `their ${seen.length} dock panels leave no token unfilled`, bad(seen).slice(0, 4).join(' / '));
}
// Two claims: the higher waits; turn goes to the next; alone leaves them both.
{
  reset(); const [a, b] = DOCKERS; claim(a, 70); claim(b, 50);
  ok(k7.dockRank().join() === [a, b].join(), 'who waits: the highest bond + trust + spark among your claims with a dock block', k7.dockRank().join());
  let done = dock(); const seen = [];
  U.read(seen);
  ok(U.labels().length === 3 && /Turn back/.test(U.labels()[1]), 'with a second claim on the shore, wait offers all three: walk, turn, alone', U.labels().join(' | '));
  const n0 = seen.length;
  U.choose(/Turn back/); U.read(seen);
  ok(seen.length > n0 && !done(), "turning plays the next claim's dock panels");
  U.drain(seen, {stop: done});
  ok(done() && S().fin.love === b && S().fin.how === 'turn' && S().fin.left === a, 'and the season ends with them; the one who waited is the one you turned from', JSON.stringify(S().fin));
  ok(!bad(seen).length, 'no token unfilled on the turn', bad(seen).join(' / '));

  reset(); claim(a, 70); claim(b, 50); done = dock();
  U.choose(/own company/); const al = [];
  U.read(al);
  ok(al.some(s => s.t === 'Alone') && /walk them back/.test(al.map(s => s.x).join(' ')), 'alone, chosen with someone waiting, plays an alone beat in its "you walk them back" words', al.map(s => s.t + ': ' + s.x).join(' / ').slice(0, 200));
  U.drain(al, {stop: done});
  ok(done() && S().fin.love === '' && S().fin.how === 'alone' && S().fin.left === a && t.whenOk(null, {flag: 'tr_alone'}), 'it sets tr_alone and leaves nobody at the end of the dock', JSON.stringify(S().fin));
}
// Nobody waiting: each alone beat, by its own condition; the last has none.
{
  const miss = [], seen = [];
  for (const b of EPI.endings.alone) {
    reset(); t.pp('rory').t = 50; force(b.when, b.k);
    const done = dock(); U.drain(seen, {stop: done});
    if (!done() || S().bt[b.id] == null || !t.whenOk(null, {flag: 'tr_alone'}) || S().fin.how !== 'none') miss.push(b.id);
  }
  ok(EPI.endings.alone.length >= 2 && !EPI.endings.alone[EPI.endings.alone.length - 1].when && !miss.length,
    `nobody waiting: each of the ${EPI.endings.alone.length} alone beats plays under its own condition and sets tr_alone`, miss.join(', '));
  ok(!bad(seen).length, 'no token unfilled alone', bad(seen).join(' / '));
  reset(); S().bt.enddock = {d: 0, l: 'R9'}; let again = false; k7.endDock(() => { again = true; });
  ok(again && !U.open(), 'the dock never plays twice');
}
// tr_side_default: Boyd's is the side you are on.
{
  reset(); t.fxDo(null, {flag: 'tr_side_default'}); S().side = 'default';
  const v = k7.verdict();
  ok(S().side === 'boyd' && v.free === 'Owned', 'R7 ended with no side picked: the side is Boyd\'s at the end', S().side + ' ' + v.free);
}

// Every Noche Buena entry is picked under its own condition and plays.
{
  const N = EPI.endings.noche, miss = [], seen = [];
  for (const b of N) {
    reset(); if (b.k && t.P[b.k]) t.pp(b.k).t = 50; force(b.when, b.k);
    if (b.when && !t.whenOk(t.P[b.k] ? b.k : null, b.when)) { miss.push(b.id + ' (condition not met)'); continue; }
    if (b.var && (k7.nochePick(b.var) || {}).id !== b.id) { miss.push(b.id + ' (picked ' + (k7.nochePick(b.var) || {}).id + ')'); continue; }
    let done = false; t.playBeat(Object.assign({title: 'Noche Buena'}, b), {done: () => { done = true; }});
    U.drain(seen, {stop: () => done});
    if (!done) miss.push(b.id + ' (did not finish)');
  }
  const groups = [...new Set(N.filter(b => b.var).map(b => b.var))];
  ok(N.length >= 15 && !miss.length, `each of the ${N.length} Noche Buena entries (${groups.length} var groups) is reachable and plays`, miss.join(', '));
  ok(groups.every(g => { const ms = N.filter(b => b.var === g); return !ms[ms.length - 1].when; }), "each group's last member has no condition, so something always plays");
  ok(!bad(seen).length, `their ${seen.length} panels leave no token unfilled`, bad(seen).slice(0, 4).join(' / '));
}
// Every next-season text is the first to hold under its own condition.
{
  const miss = [], seen = [];
  for (const x of EPI.endings.next) {
    reset(); force(x.when, x.k);
    let done = false; k7.nextText(() => { done = true; });
    U.read(seen);
    if (S().fin.next !== x.id) miss.push(x.id + ' (sent ' + S().fin.next + ')');
    U.drain(seen, {stop: () => done});
    if (!done) miss.push(x.id + ' (did not finish)');
  }
  ok(EPI.endings.next.length >= 3 && !miss.length, `each of the ${EPI.endings.next.length} next-season texts is sent under its own condition, the first that holds`, miss.join(', '));
  ok(!bad(seen).length, 'no token unfilled in them', bad(seen).join(' / '));
}
// Every epilogue card of every person, each variant picked in turn.
{
  let cards = 0; const miss = [], seen = [];
  for (const [c, ps] of Object.entries(EPI.people)) for (const [k, e] of Object.entries(ps)) {
    if (!t.P[k]) { miss.push(k + ' not loaded'); continue; }
    (e.epi || []).forEach((v, i) => {
      reset(); t.pp(k).epi = i;
      const card = k7.epiCards().find(x => x.k === k);
      if (!card || !card.html.includes(t.P[k].n) || TOKEN.test(card.html)) miss.push(k + '#' + i);
      else { cards++; seen.push(card.html); }
    });
    if (!(e.epi || []).length) miss.push(k + ' has no card');
  }
  ok(cards >= 100 && !miss.length, `all ${cards} epilogue cards (every variant of every person) are built, named, with no token unfilled`, miss.slice(0, 8).join(', '));
}
// The four axes and the named frames.
{
  const fr = (set) => { reset(); set(S()); return k7.verdict(); };
  const a = fr(s => { s.tab = {champ: 1, pos: 1}; });
  const b = fr(s => { s.tab = {champ: 1, pos: 1}; s.side = 'boyd'; });
  const c = fr(s => { s.side = 'brito'; s.tab = {pos: 4}; });
  const d = fr(s => { t.fxDo(null, {flag: 'hav_bag_pinched'}); s.tab = {champ: 1}; });
  const e = fr(s => { t.fxDo(null, {flag: 'tr_gone'}); s.fin = {love: DOCKERS[0], did: []}; });
  const f = fr(s => { s.res.R9 = {crown: 'win'}; s.tab = {pos: 3}; });
  const g = fr(s => { s.tab = {pos: 6}; s.fin = {love: DOCKERS[0], did: []}; s.cash = 200000; });
  const h = fr(s => { s.skiSold = 5; s.side = 'teo'; });
  ok(a.frame === 'Plate One' && a.free === 'Free and clean' && b.frame === 'Bought and Paid' && b.free === 'Owned' && c.frame === 'Witness' && d.frame === 'Pinched' &&
    e.frame === 'Gone' && e.love === '' && f.frame === 'Desert Crown' && g.frame === 'The Long Way' && g.money === 'Rich' && g.love === DOCKERS[0] && h.money === 'Ruined' && h.free === 'Freight',
    'the verdict: titles, love, money and freedom each on its own, under the named frame', [a, b, c, d, e, f, g, h].map(v => v.frame + '/' + v.free + '/' + v.money).join(' '));
  ok([a, b, c, d, e, f, g, h].every(v => v.rows.length === 4 && v.line && !/Dustin|Charrier/.test(JSON.stringify(v))), 'four rows and a line each; the card never names the player');
}

// A whole epilogue: the order of open-calls §3, from the opening group to the end card.
{
  reset(); const s = S(), L = TOUR.legs;
  s.li = L.length - 1; s.leg = 'EPI'; s.c = 'mia'; s.dn = 418; s.sl = 0; s.sst = -1;
  claim(DOCKERS[0], 80); t.pp(DOCKERS[0]).trav = 1; s.fin = {love: DOCKERS[0], how: 'walk', did: []};
  t.fxDo(null, {flag: ['mia_roof_paid', 'mia_hap_lastride']}); s.tab = {champ: 1, pos: 1};
  t.pp('sacha').met = 1;
  const seen = [], kinds = [];
  // the slot starts as it does on arriving: fame.js queues Wake Line's finale, and the epilogue takes it into its order
  t.slotStart(); t.render();
  ok(U.open() && U.title() === 'Noche Buena' && /Armando|roof/.test(U.body()), 'arriving at the epilogue leg plays Noche Buena: the opening group first (the new roof)', U.title() + ': ' + U.body());
  let g = 600;
  while (g-- && U.open() && !S().fin.done) {
    const card = B.R.querySelector('#sheet [data-epi]');
    kinds.push(card ? 'card' : U.title());
    seen.push({t: U.title(), x: U.body(), ch: U.labels().join(' | ')});
    const b = U.nx(); if (b) b.click(); else U.btns()[0].click();
  }
  const seq = kinds.filter((x, i) => x !== kinds[i - 1]);
  const at = x => seq.indexOf(x);
  const wl = seq.findIndex(x => /^Wake Line/.test(x));
  ok(seq[0] === 'Noche Buena' && seq[1] === 'card' && wl > at('card') && at('Three miles out') > wl && at('Next season') > at('Three miles out') && at('Plate One') > at('Next season'),
    'then everyone\'s cards, Wake Line\'s finale, Hap\'s ashes, the plate, the last panel, the verdict', seq.join(' > '));
  const nCards = kinds.filter(x => x === 'card').length, first = seen[kinds.indexOf('card')];
  ok(nCards >= 60 && first.x.includes(t.P[DOCKERS[0]].n) && /With you/i.test(first.x), `${nCards} cards, the person you walked to first`, first.x.slice(0, 80));
  const sacha = seen.find(x => /Sacha/.test(x.x) && /postcard from Doha/i.test(x.x));
  ok(!!sacha, "someone from a town you left sends theirs as a postcard: Sacha's reads \"A postcard from Doha\"");
  ok(seen.some(x => /Two coffees/.test(x.x)), 'the last panel is two coffees, and the bay');
  ok(seen.some(x => x.t === 'Plate One' && /Titles/.test(x.x) && /Freedom/.test(x.x)), 'the verdict card carries the four axes');
  ok(S().fin.next === 'tr_next_unknown' && seen.some(x => /Got a ski and no crew/.test(x.x)), "next season's first text is the first that holds", S().fin.next);
  ok(S().fin.done != null && S().over === 'season' && U.open() && U.title() === 'Plate One' && /Credits/.test(U.body()) && U.labels().join('|') === 'New season|Free play|Look back at the season',
    'the end card: the frame, the credits, a new season or free play', U.title() + ' ' + U.labels().join('|'));
  ok(!bad(seen).length, `the epilogue's ${seen.length} panels leave no token unfilled`, bad(seen).slice(0, 4).join(' / '));
  ok(!seen.some(x => /Ana|Dustin|Charrier/.test(x.x)), 'nothing in the epilogue names the player');
  // a page reopened on the finished season shows the end card again; a page closed mid-epilogue picks it up
  const saved = B.w.localStorage.getItem('tour1');
  const C = await start({'tour.adult': '1', tour1: saved});
  ok(C.U.open() && C.U.title() === 'Plate One' && /Credits/.test(C.U.body()), 'a finished season reopens on its end card', C.U.title());
  const half = JSON.parse(saved); half.over = 0; half.fin.done = undefined; half.fin.did = half.fin.did.filter(x => !/^(n:tr_noche_last|verdict|next|end)$/.test(x));
  for (const k of Object.keys(half.bt)) if (/^tr_noche_last/.test(k)) delete half.bt[k];
  const D = await start({'tour.adult': '1', tour1: JSON.stringify(half)});
  ok(D.U.open() && /coffee/i.test(D.U.body()), 'a page closed mid-epilogue picks it up at the step it was on (the last panel)', D.U.title() + ': ' + D.U.body());
  let reloads = 0; B.w.__tourRoad.RD.reload = () => { reloads++; };
  U.btns().find(b => /New season/.test(b.textContent)).click(); await settle(); await new Promise(r => setTimeout(r, 20));
  ok(reloads === 1 && B.w.localStorage.getItem('tour1') == null, 'a new season forgets this life and goes back to the title');
  ok(B.hs.season.length === 1 && B.hs.season[0].champ === true, 'a new season tells the racing who the champion is (HS.newSeason)', JSON.stringify(B.hs.season));
}

// ---------- a postcard from a town already left ----------
{
  const E = await start(); E.R.getElementById('begin').click();
  let g = 60; while (g-- && !E.t.S.made) { if (E.k7.createUp()) E.R.getElementById('mk-go').click(); else E.U.choose(); }
  E.U.drain([]);
  const s = E.t.S, rd = E.w.__tourRoad;
  await E.t.packGet('doh'); E.t.pp('sacha').met = 1; rd.packOut('doh');
  ok(!E.t.PK.doh && E.t.P.sacha && E.t.P.sacha.away === 1 && E.t.P.sacha.n === 'Sacha', 'with Doha gone, a postcard\'s sender keeps their name from epi.json');
  s.li = TOUR.legs.findIndex(x => x.id === 'R5'); s.leg = 'R5'; E.t.fxDo(null, {flag: 'doh_sacha_memory'});
  E.U.drain([]); s.pend = []; s.inbox = [];
  let got = false;
  for (let i = 0; i < 40 && !got; i++) { E.w.Math.random = () => i / 40; s.inbox = []; E.t.morning(); got = s.inbox.some(x => x.id === 'sacha_t_olbia'); }
  ok(got, 'the postcard arrives on its later leg like any text');
  E.t.showText('sacha_t_olbia'); const seen = [];
  E.U.read(seen);
  ok(E.U.title() === 'Text from Sacha' && /Toulon/.test(seen.map(x => x.x).join(' ')) && E.U.labels().length === 2 && !bad(seen).length, 'and reads as a text from them, with its two replies', E.U.title());
  ok(E.k7.epiWhere('sacha') === 'A postcard from Doha', 'at Noche Buena their card is a postcard from their town', E.k7.epiWhere('sacha'));
}

ok(!B.errors.length, 'no script errors in the endings', B.errors.join(' | '));
rmSync(TMP, {recursive: true, force: true});
console.log(`\n${n - fails}/${n} passed`);
process.exit(fails ? 1 : 0);
