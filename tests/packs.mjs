// The road's test (docs/tour/tech.md §6.2 tests/packs.mjs, §7 K2). It compiles the checker's fixture packs
// (tests/packs-fixture/good) with tools/packs.mjs, lengthens the fixture's calendar to L0, R1 (Kelso Bay), L2, R9 (a small
// Havasu pack written here) and the epilogue, assembles js/tour.js the way build.mjs does, and plays it in jsdom with a
// stand-in for window.HS: the departure, freight or rental, lodging, the bill, the gap, packIn and packOut, what stays
// loaded (a follower and an hv_ holder), the prune message (and sw.js acting on it), L2's late departure, a fly-out,
// guest loads at the last race leg and the epilogue, @shop by leg, a version mismatch reloading once, and a pack read from
// the cache when the network is gone. One line per check; exits 1 on any failure.
//   node tests/packs.mjs
import {readFileSync, writeFileSync, mkdtempSync, rmSync, existsSync} from 'node:fs';
import {join, dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';
import {JSDOM} from 'jsdom';
import {compile} from '../tools/packs.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const TMP = mkdtempSync(join(tmpdir(), 'packs-'));
let fails = 0, n = 0;
const ok = (pass, name, why = '') => { n++; if (!pass) fails++; console.log(`${pass ? 'ok  ' : 'FAIL'} ${name}${why && !pass ? ': ' + why : ''}`); };

// ---------- the fixture, with a longer calendar ----------
const {packv} = compile({dir: join(ROOT, 'tests/packs-fixture/good'), out: join(TMP, 'packs'), lib: join(TMP, 'lib'), checkOpts: {rivals: [{id: 'vela', ri: 10}], proTour: [{c: 'kel'}]}});
const J = f => JSON.parse(readFileSync(join(TMP, 'packs', f), 'utf8'));
const W = (f, v) => writeFileSync(join(TMP, 'packs', f), JSON.stringify(v));
const tour = J('tour.json');
const [L0, R1] = tour.legs;
R1.next = 'L2';
tour.legs = [L0, R1,
  {id: 'L2', c: 'mia', from: '2026-12-20', days: 5, kind: 'home', week: 'miami', lodge: ['home'], depart: {date: '2027-01-10', slot: 'm'}, next: 'R9', gap: 'Two weeks.'},
  {id: 'R9', c: 'hav', from: '2027-01-11', days: 7, kind: 'race', stop: 1, week: 'havasu', heat: 'local', freight: 1400, lodge: ['hauler'], next: 'EPI', gap: 'Two months.'},
  {id: 'EPI', c: 'mia', from: '2027-03-20', days: 1, kind: 'epi'}];
tour.lodging.hauler = {night: 0, en: 50};
// The real calendar's Havasu week, with the End of the Dock on Sunday evening.
tour.weeks.havasu = {'1m': '!arrive', '1a': 'ride', '2m': 'dawn', '3a': '!turn', '4m': '!duel', '4a': 'crown', '4n': '!twist', '5m': 'meeting', '5a': 'quali',
  '5e': 'hosp', '5n': '!set', '6m': 'moto3', '6a': 'between', '6e': 'press', '7m': 'morning', '7a': 'moto4', '7e': '!enddock'};
tour.rules.costs.flyout = {dom: 450, car: 700, far: 1600};
W('tour.json', tour);
// A small US pack for the last race leg.
const hav = {c: 'hav', city: {c: 'hav', n: 'Lake Havasu', country: 'USA', accent: '#c06030', places: {
  shore: {n: 'the shore paddock', kind: 'pits', roles: ['pits'], venue: true}, motel: {n: 'the lake motel', kind: 'hotel', roles: ['stay']},
  diner: {n: 'the diner', kind: 'eat', roles: ['eat']}, bar: {n: 'the dock bar', kind: 'bar', roles: ['bar', 'party']},
  beach: {n: 'the beach', kind: 'beach', roles: ['beach', 'water']}, yard: {n: 'the boat yard', kind: 'work', roles: ['work']}}},
  people: {jess: {n: 'Jess', full: 'Jess Hart', age: 40, g: 'she', sched: [['shore', 6, 18, {}], ['bar', 18, 26, {}]]}}, lines: {jess: {}}, street: [],
  art: {people: {jess: {flat: 'hav-jess-flat'}}, places: {shore: {day: 'hav-shore-day', night: 'hav-shore-night'}}, kits: {}}, v: 'havpack001'};
W('hav.json', hav);
packv.hav = hav.v;

// ---------- the page ----------
const read = p => readFileSync(join(ROOT, 'src', p), 'utf8').replace(/\n+$/, '');
let src0 = read('tour/tour.js') + '\n';
for (const k of [...src0.matchAll(/^\/\/@([\w-]+)[ \t]*$/gm)].map(m => m[1])) src0 = src0.replace('//@' + k + '\n', () => read(`tour/${k}.js`) + '\n');
const srcFor = pv => src0.replace('/*@packv*/null', () => JSON.stringify(pv));
const html = `<!doctype html><html><body><div id="tour" hidden></div><template id="tourT">${read('tour/tour.html')}</template></body></html>`;
const fileOf = u => join(TMP, String(u).replace(/\?.*$/, ''));

// o.pv: the build's pack hashes; o.down: a pack whose fetch fails; o.cache: answers caches.match from the files; o.sess:
// sessionStorage carried over (the reload).
async function page(saved = {}, o = {}) {
  const dom = new JSDOM(html, {url: 'http://localhost/t/', runScripts: 'outside-only', pretendToBeVisual: true});
  const w = dom.window, errors = [], msgs = [], reloads = [];
  w.addEventListener('error', e => errors.push(String(e.error || e.message)));
  for (const [k, v] of Object.entries(saved)) w.localStorage.setItem(k, v);
  for (const [k, v] of Object.entries(o.sess || {})) w.sessionStorage.setItem(k, v);
  w.HS = {city(on) { w.CITYON = on; }, wallet() {}, info: () => ({}), open() {}, skip() {}};
  w.__tourTest = 1;
  const asked = [];
  w.fetch = async u => {
    asked.push(String(u));
    if (o.down && String(u).startsWith('packs/' + o.down + '.json')) throw new TypeError('Failed to fetch');
    const f = fileOf(u);
    if (!existsSync(f)) return {ok: false, status: 404, json: async () => ({})};
    return {ok: true, status: 200, json: async () => JSON.parse(readFileSync(f, 'utf8'))};
  };
  if (o.cache) w.caches = {match: async (u, opt) => { const f = fileOf(opt && opt.ignoreSearch ? u : u + '#'); return existsSync(f) ? {json: async () => JSON.parse(readFileSync(f, 'utf8'))} : undefined; }};
  Object.defineProperty(w.navigator, 'serviceWorker', {value: {controller: {postMessage: m => msgs.push(m)}}, configurable: true});
  w.Math.random = () => 0.42;
  try { w.eval(srcFor(o.pv || packv)); } catch (e) { errors.push(String(e)); }
  if (w.__tourRoad) w.__tourRoad.RD.reload = () => reloads.push(1);
  const R = w.document.getElementById('tour').shadowRoot;
  return {w, R, t: w.CITY.t, rd: w.__tourRoad, errors, msgs, reloads, asked};
}
const settle = async (k = 8) => { for (let i = 0; i < k; i++) await new Promise(r => setTimeout(r, 0)); };
// K4 (cut.js, ui.js) replaced the kernel's stand-in dialog and screen: see the note in tests/kernel.mjs.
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
    // every panel's words on the way to the last one
    toEnd() { let txt = U.body(), g = 60; while (g-- && U.nx()) { U.nx().click(); txt += ' | ' + U.body(); } return txt; },
    choose(re) {
      U.toEnd();
      const b = re ? U.btns().find(x => re.test(x.textContent) && !x.disabled) : U.btns().find(x => !x.disabled);
      if (!b) throw new Error(`no choice ${re} in "${U.title()}": ${U.labels().join(' | ')}`);
      b.click();
    },
    here: re => [...R.querySelectorAll('#kview button')].find(b => re.test(lab(b))),
    tap(re) { const b = U.here(re); if (!b) throw new Error(`no button ${re} on Here`); b.click(); },
  };
  return U;
};
const where = t => `${t.S.leg} wd${t.wdNow()} ${t.slotId(t.S.sl)}`;
// Plays on (first choice in any dialog, else "Skip to …", else rest) until stop() holds; pick(title) may name a choice.
async function drive(t, U, stop, pick = () => null, max = 600) {
  for (let i = 0; i < max; i++) {
    if (stop()) return true;
    if (U.open()) U.choose(pick(U.title(), U.labels()) || undefined);
    else if (U.here(/Skip to/)) U.tap(/Skip to/);
    else if (U.here(/^Rest$/)) U.tap(/^Rest$/);
    await settle(2);
  }
  console.log('drive stopped at', where(t), U.title(), U.labels().join('|'));
  return false;
}

// ---------- boot ----------
const A = await page();
const {t, rd} = A, U = ui(A.R);
ok(!!t && !!rd, 'the story and the road expose their test hooks', A.errors.join(' | '));
A.R.getElementById('adult').click();
await settle();
ok(!!t.PK.tr && !!t.PK.mia && !!t.PK.epi && !t.PK.kel, 'after the gate: tr, mia and epi.json are loaded, no race town yet');
A.R.getElementById('begin').click();
ok(where(t) === 'L0 wd1 m', 'the season starts on L0', where(t));

// ---------- L0: Miami ----------
ok(rd.shopOf() === 'bay7' && rd.resolve('@shop') === 'bay7' && rd.bg('@shop').kind === 'place' && rd.bg('@shop').id === 'bay7', '@shop is Bay 7 in Miami');
ok(t.HOOK.inTown('marin') && t.HOOK.inTown('cruz') && !t.HOOK.inTown('noa') && !t.HOOK.inTown('vela'),
  'in Miami: Miami people and a traveller are in town, Kelso people and a road-only tour person are not');
ok(rd.bg('gate').kind === 'set' && rd.resolve('gate') === null && rd.resolve('teamhotel') === 'casa', 'travel sets: the gate is a set nowhere in town; a lodging set is where you stay');
// Play to the depart seam; Marin is met at the first beat.
await drive(t, U, () => /Who drives/.test(U.title()));
ok(/Who drives you to the airport/.test(U.title()) && U.labels().includes('Marin') && U.labels().includes('Get a cab'),
  'L0\'s depart seam asks who drives you to the airport', U.title() + ': ' + U.labels().join(' | '));
t.S.cash = 20000;
const m0 = {...t.S.pp.marin};
U.choose(/^Marin$/);
ok(t.S.pp.marin.sp === m0.sp + 5 && t.S.pp.marin.b === m0.b + 3, 'the one asked gets spark +5 and bond +3', `${m0.sp}->${t.S.pp.marin.sp} ${m0.b}->${t.S.pp.marin.b}`);
ok(U.title() === 'Freight or a rental?' && U.labels().some(l => /Ship.*\$5,200/.test(l)) && U.labels().some(l => /Rent.*\$3,400/.test(l)),
  'freight or a rental, each with its cost', U.labels().join(' | '));
U.choose(/Rent/);
ok(U.title() === 'Where do you stay?' && U.labels().length === 3 && U.labels().some(l => /team hotel.*\$220 a night.*\$1,540/.test(l)),
  'the lodging tiers, each with its cost for the week', U.labels().join(' | '));
U.choose(/team hotel/);
const bill = U.toEnd();
ok(U.title() === 'The flight' && /Rental ski \$3,400/.test(bill) && /Entry \$450/.test(bill) && /Bay 7 for the leg \$950/.test(bill) && /The team hotel, 7 nights \$1,540/.test(bill),
  'the flight carries the bill', bill);
ok(t.S.cash === 20000 - 3400 - 1540 - 450 - 950, 'the bill is charged once, before boarding', String(t.S.cash));
ok(where(t) === 'L0 wd5 a', 'the departure plays inside the depart slot', where(t));
U.choose(/Board/);
await settle();
ok(U.title() === 'Seventeen days.' && /Who did you call most/.test(U.toEnd()) && U.labels().includes('Marin'), 'the gap: one panel, then "Who did you call most?"', U.title() + ' ' + U.labels().join('|'));
const m1 = {...t.S.pp.marin}, cash1 = t.S.cash;
ok(cash1 === 20000 - 3400 - 1540 - 450 - 950 - 400, 'living costs for the gap\'s weeks, to the nearest week (17 days: two)', String(cash1));
U.choose(/^Marin$/);
ok(t.S.pp.marin.b === m1.b + 5 && t.S.pp.marin.sp === m1.sp + 3, 'the one you called most gets bond +5 and spark +3');
await settle();

// ---------- R1: Kelso Bay ----------
ok(t.S.leg === 'R1' && t.S.c === 'kel' && t.S.dn === 22 && !!t.PK.kel, 'R1 starts on its first morning once its pack is in memory', `${t.S.leg} ${t.S.dn}`);
ok(t.S.lodge === 'teamhotel' && t.S.rental === 1 && t.S.at === 'hotel', 'the lodging and the rental are the leg\'s; you start where you stay', `${t.S.lodge} ${t.S.rental} ${t.S.at}`);
ok(!!t.P.noa && t.P.noa.c === 'kel' && !!t.P.marin && !!t.P.vela && !!t.LN.noa, 'the town\'s people join; Miami and tour people stay');
ok(!!t.S.pp.marin && t.S.pp.marin.met === 1, 'saved records are kept across the move');
ok(t.S.visited.includes('kel') && t.S.visited.includes('mia'), 'kel is in visited');
ok(rd.shopOf() === 'box' && rd.bg('@shop').kind === 'set' && rd.bg('@shop').id === 'box' && rd.resolve('@shop') === 'quay', '@shop is the box abroad, standing at the venue');
ok(rd.resolve('@pits') === 'quay' && rd.resolve('kel:cafe') === 'cafe' && rd.resolve('mia:bay7') === null, '@role and <c>:<place> resolve in this town only');
t.S.sl = 2;
ok(t.HOOK.inTown('noa') && t.HOOK.inTown('marin') && t.HOOK.inTown('vela') && t.HOOK.inTown('cruz'),
  'in Kelso: the town, a crew member from Miami, the tour and a traveller are in town');
ok(t.where('marin') === 'cafe' && t.where('vela') === 'hotel', 'where: Marin\'s R1 row puts her at the cafe in the evening; Vela at the team hotel', `${t.where('marin')} ${t.where('vela')}`);
t.S.sl = 0;
ok(!!t.PK.epi && !!t.PK.tr && !!t.PK.mia, 'epi.json, tr and mia are still loaded');
// Noa follows you, Bram holds "see you at Havasu", Tavi is met and left behind.
t.fxDo('noa', {trav: 1});
t.fxDo('bram', {flag: 'hv_bram'});
t.pp('tavi').met = 1;
const tavKit = Object.values(t.PK.kel.art.kits.tavi).flatMap(o => Object.values(o).flatMap(x => Object.values(x)));
const noaKit = Object.values(t.PK.kel.art.kits.noa).flatMap(o => Object.values(o).flatMap(x => Object.values(x).flatMap(y => typeof y === 'string' ? [y] : Object.values(y))));
ok(t.S.pp.noa.trav === 1 && t.S.trav === 'noa', 'Noa follows you');
await drive(t, U, () => /The flight/.test(U.title()));
ok(/The flight/.test(U.title()) && t.S.leg === 'R1' && t.S.dn === 29, 'R1 ends after its last day with the flight home', where(t) + ' ' + t.S.dn);
// A fly-out booked for this leg after Thursday evening goes to the next race leg instead.
{
  const c0 = t.S.cash, f = rd.flyOut('marin', 'now');
  ok(f && f.leg === 'R9' && f.from === 74 && t.S.cash === c0 - 450 && t.S.prom.find(p => p.id === 'fly:marin').due > t.now(),
    'a fly-out for this leg booked after Thursday evening is booked for the next race leg', JSON.stringify(f));
}
U.choose(/Board/);
await settle();
ok(U.title() === 'Three weeks.', 'the gap after a race leg', U.title());
// A reload on the gap's panel: the trip carries on from there, and nothing is charged twice.
{
  t.save();
  const G = await page({tour1: A.w.localStorage.getItem('tour1'), 'tour.adult': '1'});
  await settle();
  const UG = ui(G.R);
  ok(UG.title() === 'Three weeks.' && G.t.S.cash === t.S.cash && G.t.S.trip && G.t.S.trip.st === 'gap', 'a reload in the middle of a trip picks it up at the gap, charging nothing again',
    `${UG.title()} ${G.t.S.cash}/${t.S.cash}`);
  UG.choose();
  await settle();
  ok(G.t.S.leg === 'L2' && !G.t.PK.kel && !G.errors.length, 'and the trip ends at L2', G.t.S.leg + ' ' + G.errors.join(' | '));
}
U.choose();
await settle();

// ---------- L2: home, with what stayed loaded ----------
ok(t.S.leg === 'L2' && t.S.c === 'mia' && t.S.dn === 49 && t.S.at === 'casa' && t.S.lodge === 'home' && t.S.rental === 0, 'L2 starts at home', `${where(t)} ${t.S.dn} ${t.S.at}`);
ok(!t.PK.kel && !t.P.tavi && !t.LN.tavi && !!t.S.pp.tavi, 'packOut: Kelso\'s pack and people are gone, their saved records kept');
ok(!!t.P.noa && !!t.LN.noa && !!t.P.bram && !!t.LN.bram, 'a follower and an hv_ holder survive packOut with their lines');
ok(t.S.hv.includes('bram') && t.S.kept && t.S.kept.noa === 'kel' && t.S.kept.bram === 'kel', 'the hv_ flag is in S.hv; the keepers are noted');
ok(!!(t.P.noa.art && t.P.noa.art.people && t.P.noa.art.kits) && !!(t.P.bram.art && t.P.bram.art.people), 'the keepers carry their pictures');
const msg = A.msgs.find(m => m.prune === 'kel');
const keep = new Set(msg ? msg.keep : []);
ok(!!msg, 'leaving Kelso sends {prune:"kel", keep} to the service worker');
const noaDock = t.PK.epi.people.kel.noa.dock[0].pic['noa:w'];
ok(keep.has('kel-noa-w-flat') && noaKit.every(k => keep.has(k)) && keep.has(noaDock) && keep.has('kel-bram-flat') && keep.has('kel-quay-day'),
  'keep lists the follower\'s and the hv_ holder\'s pictures and epi.json\'s');
const tavOnly = tavKit.filter(k => !keep.has(k));
ok(tavKit.length > 0 && tavOnly.length === tavKit.length, 'keep leaves out the pictures of someone left behind', tavKit.filter(k => keep.has(k)).join(','));
ok(t.linesOf('noa').greet && arr(t.linesOf('noa').greet.up).includes('Another town, same water.'), 'the follower speaks from the follow block');
const wN = [0, 1, 2, 3].map(s => { t.S.sl = s; return t.where('noa'); });
t.S.sl = 0;
ok(t.HOOK.inTown('noa') && wN[0] === 'bay7' && wN[1] === 'bay7' && wN[2] === 'casa' && wN[3] === 'casa',
  'the follower\'s follow schedule (@pits, teamhotel) resolves in the next town', wN.join(','));
function arr(x) { return x == null ? [] : Array.isArray(x) ? x : [x]; }

// sw.js acting on that message: the town's pictures go, except Miami's, the shared ones and those listed.
{
  const sw = readFileSync(join(ROOT, 'src/sw.js'), 'utf8').replace("'__VERSION__'", '"t-files-x"').replace('__FILES__', '[]');
  const on = {}, store = new Set();
  const art = k => `http://localhost/api/tour-art/tag1/${k}`, cdn = k => `http://localhost/.netlify/images?url=${encodeURIComponent('/api/tour-art/tag2/' + k)}&w=600`;
  for (const u of [art('kel-noa-w-flat'), cdn(noaKit[0]), art(noaDock), art(tavKit[0]), cdn(tavKit[1] || tavKit[0]), art('kel-cafe-night'), art('mia-casa-day'), art('tr-gate-day')]) store.add(u);
  const cache = {keys: async () => [...store].map(url => ({url})), delete: async r => store.delete(r.url)};
  const ctx = {self: {addEventListener: (k, f) => { on[k] = f; }, skipWaiting() {}, clients: {claim() {}}}, caches: {open: async () => cache, keys: async () => []}, URL, location: {origin: 'http://localhost'}};
  vm.runInNewContext(sw, ctx);
  let job = null;
  on.message({data: msg, waitUntil: p => { job = p; }});
  await job;
  const left = [...store].join(' ');
  ok(left.includes('kel-noa-w-flat') && left.includes(encodeURIComponent(noaKit[0]).slice(0, 8)) && left.includes(noaDock) && left.includes('mia-casa-day') && left.includes('tr-gate-day'),
    'sw.js keeps the listed pictures, Miami\'s and the shared ones', left);
  ok(!left.includes(tavKit[0]) && !left.includes('kel-cafe-night'), 'sw.js drops the rest of the town\'s pictures', left);
}

// ---------- a reload at L2: the keepers come back ----------
{
  t.save();
  const B = await page({tour1: A.w.localStorage.getItem('tour1'), 'tour.adult': '1'});
  await settle();
  const t2 = B.t;
  ok(!B.errors.length && t2.S.leg === 'L2', 'the save reloads at L2', B.errors.join(' | '));
  ok(!!t2.P.noa && !!t2.LN.noa && !!t2.P.bram && !t2.P.tavi && !t2.PK.kel, 'after a reload the keepers are fetched back from their pack, alone');
  ok(t2.HOOK.inTown('noa') && t2.where('noa') === 'bay7', 'and the follower keeps hours', String(t2.where('noa')));
}

// ---------- a fly-out ----------
t.S.cash = 10000;
t.fxDo('marin', {fly: 'next'});
const fl = t.S.fly.marin;
ok(fl && fl.leg === 'R9' && fl.cls === 'dom' && t.S.cash === 9550,
  'fly:"next" books the next race leg on a domestic ticket ($450)', JSON.stringify(fl) + ' ' + t.S.cash);
ok(fl && fl.from === 71 + 3 && t.S.prom.some(p => p.id === 'fly:marin' && p.due === (71 + 3) * 4 + 2), 'they arrive on wd4, Thursday evening, and meeting them is a promise', JSON.stringify(fl));

// ---------- L2's late departure: the gap first, then the flight on 10 Jan ----------
ok(rd.departOf(t.leg()).dn === 70, 'L2\'s depart seam is on 10 Jan', String(rd.departOf(t.leg()).dn));
await drive(t, U, () => !U.open() && t.S.leg === 'L2' && (t.nextFixed() || {}).label === 'The flight');
const nf = t.nextFixed();
ok(nf && nf.label === 'The flight' && nf.dn === 70 && !!U.here(/Skip to The flight/), '"Skip to …" aims at L2\'s own departure on 10 Jan', JSON.stringify(nf));
const c2 = t.S.cash;
U.tap(/Skip to The flight/);
await settle();
ok(U.title() === 'Two weeks.' && t.S.dn === 54, 'skipping across L2\'s last day plays the gap before the departure', where(t) + ' ' + t.S.dn);
ok(t.S.cash === c2 - 400, '16 days of gap charge two weeks\' living', `${c2} -> ${t.S.cash}`);
U.choose();
await settle();
ok(t.S.dn === 70 && t.slotId(t.S.sl) === 'm' && /Who drives|The road/.test(U.title()), 'then the clock is at the depart slot on 10 Jan and the departure plays', `${t.S.dn} ${U.title()}`);
while (U.open() && !/The road/.test(U.title())) U.choose(/cab/);
const roadTxt = U.toEnd();
ok(U.title() === 'The road' && U.labels().includes('Drive') && /Freight and tickets \$1,400/.test(roadTxt), 'a US road trip goes by truck; one lodging, no rental: no questions', U.title() + ' ' + U.labels());
U.choose(/Drive/);
await settle();

// ---------- R9: the last race leg, with guest packs ----------
ok(t.S.leg === 'R9' && t.S.c === 'hav' && t.S.dn === 71 && t.S.lodge === 'hauler' && t.S.at === 'motel', 'R9 starts the next morning, no second gap', `${where(t)} ${t.S.dn} ${t.S.lodge} ${t.S.at}`);
ok(rd.shopOf() === 'hauler' && rd.bg('@shop').id === 'hauler' && rd.resolve('@shop') === 'shore', '@shop is the hauler on a US road leg');
ok(!!t.PK.kel && rd.GUEST.has('kel') && !!t.P.tavi && t.P.tavi.c === 'kel', 'every visited pack is guest-loaded at the last race leg');
ok(!!t.PK.hav && t.S.c === 'hav' && rd.resolve('quay') === null && rd.resolve('@pits') === 'shore', 'a guest pack does not swap the town tables');
const dock = t.PK.epi.people.kel.noa.dock[0], db = rd.bg(dock.bg);
ok(dock.bg === 'kel:quay' && db && db.kind === 'place' && db.c === 'kel' && db.n === 'the quay paddock' && db.pic.day === 'kel-quay-day', 'a dock panel naming kel:quay resolves, with its pictures', JSON.stringify(db));
ok(t.HOOK.inTown('bram') && t.HOOK.inTown('jess') && !t.HOOK.inTown('tavi') && t.HOOK.inTown('noa'), 'at R9: the hv_ holder, the town and the follower are in town; a guest is not');
ok(!t.HOOK.inTown('marin'), 'the fly-out is not here before Thursday');
await drive(t, U, () => U.title() === 'Arrivals');
ok(U.title() === 'Arrivals' && where(t) === 'R9 wd4 e' && t.HOOK.inTown('marin'), 'Thursday evening: arrivals', where(t) + ' ' + U.title());
U.choose(/Meet/);
ok(!t.S.prom.some(p => p.id === 'fly:marin' && !p.kept), 'meeting them keeps the promise');
ok(rd.modeOf({c: 'dab'}, {c: 'mia'}) === 'truck' && rd.modeOf({c: 'mia'}, {c: 'hav'}) === 'truck' && rd.modeOf({c: 'olb'}, {c: 'gyr'}) === 'ferry'
  && rd.modeOf({c: 'cay'}, {c: 'dab'}) === 'fly' && rd.modeOf({c: 'mia'}, {c: 'kel'}) === 'fly', 'travel modes: US to US by truck, Olbia to Győr by ferry and road, the rest flown');

// ---------- the End of the Dock, then the epilogue ----------
await drive(t, U, () => U.open() && where(t) === 'R9 wd7 e');
ok(where(t) === 'R9 wd7 e', 'Sunday evening at Havasu: the End of the Dock', where(t) + ' ' + U.title());
{
  const c0 = t.S.cash, np = t.S.prom.length, f = rd.flyOut('jess', 'now');
  ok(f === null && t.S.cash === c0 && t.S.prom.length === np, 'a fly-out after Thursday evening with no race left is refused: no charge, no promise');
}
const cE = t.S.cash, dE = t.S.dn, seen = [];
for (let i = 0; i < 20 && t.S.leg !== 'EPI'; i++) { if (U.open()) { seen.push(U.title() + ': ' + U.toEnd()); U.choose(); } await settle(2); }
await settle();
ok(t.S.leg === 'EPI' && seen.length === 1, 'after the End of the Dock the story cuts straight to the epilogue', seen.join(' || '));
ok(t.S.cash === cE && !t.S.bay7Due && !t.S.credit, 'nothing is charged on the way to the epilogue', `${cE} -> ${t.S.cash}`);
ok(!t.S.pend.includes('recap') && !(U.open() && /morning|flight|road|call most/i.test(U.title() + U.body())), 'no recap, flight or gap question after the End of the Dock',
  U.title() + ' ' + t.S.pend);
ok(t.S.dn === 139 && dE === 77, 'the clock goes from Havasu\'s Sunday to the epilogue\'s day with no hooks between', `${dE} -> ${t.S.dn}`);
ok(t.S.leg === 'EPI' && t.S.c === 'mia' && !!t.PK.kel && !!t.PK.hav && !!t.PK.epi, 'at the epilogue every visited pack is loaded, and epi.json', `${t.S.leg} ${Object.keys(t.PK)}`);
ok(rd.bg('kel:quay') && rd.bg('kel:quay').c === 'kel' && rd.bg('hav:shore').pic.day === 'hav-shore-day', 'a <c>:<place> backdrop resolves at the epilogue');

// ---------- a version mismatch reloads once ----------
{
  const saved = JSON.parse(A.w.localStorage.getItem('tour1'));
  Object.assign(saved, {li: 1, leg: 'R1', c: 'kel', dn: 23, sl: 0, trip: null});
  const stale = {...packv, kel: 'newer00000'};
  const C = await page({tour1: JSON.stringify(saved), 'tour.adult': '1'}, {pv: stale});
  await settle();
  ok(C.reloads.length === 1 && C.w.sessionStorage.getItem('tour.reload'), 'a pack whose v is not the build\'s reloads the page', String(C.reloads.length));
  ok(C.asked.some(u => u === 'packs/kel.json?v=newer00000'), 'the pack is asked for with the build\'s hash');
  const D = await page({tour1: JSON.stringify(saved), 'tour.adult': '1'}, {pv: stale, sess: {'tour.reload': C.w.sessionStorage.getItem('tour.reload')}});
  await settle();
  ok(D.reloads.length === 0 && !!D.t.PK.kel && D.t.S.c === 'kel', 'after one reload it carries on with what it has', String(D.reloads.length));
}

// ---------- offline: a pack from the cache ----------
{
  const saved = JSON.parse(A.w.localStorage.getItem('tour1'));
  Object.assign(saved, {li: 1, leg: 'R1', c: 'kel', dn: 23, sl: 0, trip: null});
  const E = await page({tour1: JSON.stringify(saved), 'tour.adult': '1'}, {down: 'kel', cache: true});
  await settle();
  ok(!!E.t.PK.kel && E.t.S.c === 'kel' && !!E.t.P.noa && E.R.getElementById('kview') && !E.R.getElementById('kview').hidden, 'with the network gone, the town loads from the cache', E.errors.join(' | '));
  const F = await page({tour1: JSON.stringify(saved), 'tour.adult': '1'}, {down: 'kel'});
  await settle();
  ok(!F.t.PK.kel && F.errors.length === 0, 'with neither, the page stays up without the town');
}

ok(!A.errors.length, 'no page errors in the whole run', A.errors.join(' | '));
rmSync(TMP, {recursive: true, force: true});
console.log(`\n${n - fails}/${n} passed`);
process.exit(fails ? 1 : 0);
