// Money, law, fame, music, sponsors and the tap game (docs/tour/tech.md §7 K6): fixture checks in the checker's fixture
// packs, played in jsdom as tests/kernel.mjs plays them, with tour.json's real rules laid over the fixture's. A run through
// window.HS (a stand-in for the new bridge, and the adapter's own roll without it), each run outcome's fx, the Havasu cards,
// a bet's payout capped at rules.bet.cap, a throw band's verdicts, VOS clause 14 (both breaches), the case's reports with and
// without Ronny's flags, Ronny's $500 a leg, debt "clear", credit and Bay 7's rent, Rory's share, washing, crime headlines
// and radio lines that never name the player, Bank's totals, shows (grades, pay, wmod) and the tap game's skip.
// One line per check; exits 1 on any failure.
//   node tests/k6.mjs
import {readFileSync, mkdtempSync, rmSync, existsSync} from 'node:fs';
import {join, dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {JSDOM} from 'jsdom';
import {compile} from '../tools/packs.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const TMP = mkdtempSync(join(tmpdir(), 'k6-'));
let fails = 0, n = 0;
const ok = (pass, name, why = '') => { n++; if (!pass) fails++; console.log(`${pass ? 'ok  ' : 'FAIL'} ${name}${why && !pass ? ': ' + why : ''}`); };

const {packv} = compile({dir: join(ROOT, 'tests/packs-fixture/good'), out: join(TMP, 'packs'), lib: join(TMP, 'lib'), checkOpts: {rivals: [{id: 'vela', ri: 10}], proTour: [{c: 'kel'}]}});
const read = p => readFileSync(join(ROOT, 'src', p), 'utf8').replace(/\n+$/, '');
let src = read('tour/tour.js') + '\n';
for (const k of [...src.matchAll(/^\/\/@([\w-]+)[ \t]*$/gm)].map(m => m[1])) src = src.replace('//@' + k + '\n', () => read(`tour/${k}.js`) + '\n');
src = src.replace('/*@packv*/null', () => JSON.stringify(packv));
const html = `<!doctype html><html><body><div id="tour" hidden></div><template id="tourT">${read('tour/tour.html')}</template></body></html>`;

const dom = new JSDOM(html, {url: 'http://localhost/t/', runScripts: 'outside-only', pretendToBeVisual: true});
const w = dom.window, errors = [];
w.addEventListener('error', e => errors.push(String(e.error || e.message)));
// The old bridge's shape: no HS.report, so the adapter rolls its own results until a check gives it the new one.
w.HS = {city(on) { w.CITYON = on; }, wallet() {}, info: () => ({}), skip() { w.__skips = (w.__skips || 0) + 1; }};
w.__tourTest = 1;
w.fetch = async u => {
  const f = join(TMP, String(u).replace(/\?.*$/, ''));
  if (!existsSync(f)) return {ok: false, status: 404, json: async () => ({})};
  return {ok: true, status: 200, json: async () => JSON.parse(readFileSync(f, 'utf8'))};
};
let RAND = 0.42;
w.Math.random = () => RAND;
try { w.eval(src); } catch (e) { errors.push(String(e)); }
const R = w.document.getElementById('tour').shadowRoot;
const settle = async (k = 6) => { for (let i = 0; i < k; i++) await new Promise(r => setTimeout(r, 0)); };
const m = () => R.getElementById('sheet');
const U = {
  open: () => !!m() && !m().hidden,
  title: () => U.open() ? R.querySelector('#sheet .ttl').textContent : '',
  body: () => U.open() ? [...R.querySelectorAll('#sheet .slate b, #sheet .words')].map(e => e.textContent).join(' ').trim() : '',
  btns: () => U.open() ? [...R.querySelectorAll('#sheet [data-ch]')] : [],
  labels: () => U.btns().map(b => b.textContent),
  nx: () => U.open() ? [...R.querySelectorAll('#sheet [data-nx]')].find(b => !b.hidden) : null,
  toEnd() { let g = 60; while (g-- && U.nx()) U.nx().click(); },
  choose(re) { U.toEnd(); const b = re ? U.btns().find(x => re.test(x.textContent)) : U.btns().find(x => !x.disabled);
    if (!b) throw new Error(`no choice ${re}: ${U.labels().join(' | ')}`); b.click(); },
  close() { let g = 40; while (g-- && U.open()) U.choose(); },
};

R.getElementById('adult').click();
await settle();
R.getElementById('begin').click();
const t = w.CITY.t, k6 = w.__k6;
ok(!!t && !!k6, 'the story and the K6 files expose their test hooks', errors.join(' | '));
U.close();
const S = () => t.S;
// tour.json's real rules over the fixture's, so the numbers are the GDD's.
const real = JSON.parse(readFileSync(join(ROOT, 'src/tour/packs/tour.json'), 'utf8'));
Object.assign(t.T().rules, real.rules);
const quiet = () => { U.close(); S().pend = []; };
ok(S().c === 'mia', 'the season starts in Miami (fixture L0)', S().c);

// ---------- money ----------
{
  quiet(); const s = S(); s.cash = 100; s.credit = 0; s.bay7Due = 0;
  t.HOOK.pay(950, 'bay7'); t.HOOK.pay(300, 'freight');
  const short = s.cash === 0 && s.bay7Due === 850 && s.credit === 300;
  k6.earn(1000, 'test');
  ok(short && s.bay7Due === 0 && s.credit === 150 && s.cash === 0, 'HOOK.pay puts a shortfall on credit (Bay 7 to bay7Due); new clean money settles Bay 7 first',
    `${s.cash} ${s.bay7Due} ${s.credit}`);
  s.credit = 0; s.cash = 0; const r0 = k6.K6().rory;
  const kept = k6.purse(1000);
  ok(kept === 850 && s.cash === 850 && k6.K6().rory - r0 === 150, "a purse pays Rory's 15% share", `${kept} ${s.cash}`);
  s.cash = 1000; s.dirty = 2000; s.credit = 300; s.bay7Due = 200; s.debt.boyd = 500; s.debt.vos = 100;
  const b = k6.bank();
  ok(b.clean === 1000 && b.dirty === 2000 && b.owed === 1100 && b.net === 1900 && b.boyd === 500 && b.vos === 100 && b.roof.cost === 18000,
    'Bank totals: clean, the bag, everything owed, net', JSON.stringify(b));
  s.credit = 0; s.bay7Due = 0; s.debt.vos = 0;
  t.fxDo(null, {debt: {boyd: 'favour'}});
  t.fxDo(null, {debt: {boyd: 'clear'}});
  ok(s.debt.boyd === 0 && s.debt.fav === 0 && s.debt.since == null && t.whenOk(null, {debt: false}), 'debt "clear" zeroes Boyd\'s dollars and favours');
  s.dirty = 15000; s.cash = 0; s.pp.yoyi = undefined; delete s.pp.yoyi;
  const net = k6.wash('vos', 15000);
  ok(net === 9000 && s.dirty === 5000 && t.whenOk(null, {flag: 'mia_vos_clean'}) && s.sec.some(x => x.kind === 'crime' && x.src.includes('wash')),
    'washing: $10,000 a front a leg, the front\'s cut, mia_vos_clean, a crime secret', `${net} ${s.dirty}`);
  ok(k6.wash('vos', 1000) === 0, 'a front takes no more once its cap for the leg is used');
  s.cash = 0; t.fxDo(null, {roof: {n: 4000, from: 'vale'}}); t.fxDo(null, {roof: 500});
  ok(s.roof === 4000 && s.cash === 0, "roof from someone else's money credits the roof without touching yours; your own needs cash", String(s.roof));
}

// ---------- the book ----------
{
  quiet(); const s = S(); k6.K6().offers = 0; s.bets = [];
  s.res = {L0: {done: 1, p: 12}, R1: {done: 1, p: 12}, L2: {done: 1, p: 12}};
  ok(k6.betOdds('win') === 12 && k6.betOdds('top3') === 3, 'odds priced from the expected place (12th: 12 to 1 a win, 3 to 1 a top 3)', k6.betOdds('win'));
  s.dirty = 50000;
  t.fxDo(null, {bet: {stake: 20000, on: 'win'}});
  const b = s.bets[0];
  ok(b && b.stake === 10000 && b.pay === 40000 && s.dirty === 40000, "a bet's stake is capped at rules.bet.stake and its payout at rules.bet.cap", JSON.stringify(b));
  k6.betJudge(1, s.leg);
  ok(s.dirty === 80000 && b.won === 1, 'a winning bet pays the capped payout into the bag', String(s.dirty));
  s.res = {};
  t.fxDo(null, {band: {lo: 5, hi: 8, moto: 2, fee: 99999, ok: {debt: {boyd: 'clear'}}, out: {flag: 'k6_out'}}});
  ok(s.band.fee === 40000, 'a band\'s fee is held inside rules.band.fee', String(s.band.fee));
  const v1 = k6.throwVerdict({p: 6, last: 61, avg: 60, lost: 1}), v2 = k6.throwVerdict({p: 6, last: 70, avg: 60, lost: 1}),
    v3 = k6.throwVerdict({p: 3}), v4 = k6.throwVerdict({p: 1});
  ok(v1 === 'ok' && v2 === 'obvious' && v3 === 'outside' && v4 === 'dx', 'throw verdicts: clean, too obvious, outside, the double-cross', [v1, v2, v3, v4].join());
  s.debt.boyd = 3000; const d0 = s.dirty;
  k6.bandJudge('ok');
  ok(s.dirty === d0 + 40000 && s.debt.boyd === 0 && t.whenOk(null, {throw: 'ok'}), "a clean band pays the fee and applies its ok fx (Boyd's debt cleared)");
  s.band = null; t.fxDo(null, {band: {lo: 5, hi: 8, moto: 2, fee: 10000, out: {flag: 'k6_out'}}});
  k6.bandJudge('outside');
  ok(s.debt.boyd === 15000 && t.whenOk(null, {flag: 'k6_out'}), 'outside the band: 1.5 × the fee owed to Boyd, and the out fx', String(s.debt.boyd));
  s.band = null; t.fxDo(null, {band: {lo: 5, hi: 8, moto: 2, fee: 10000}}); t.fxDo(null, {bet: {stake: 1, on: 'top3'}});
  ok(k6.K6().offers === 4 && s.bets.length === 1, 'the book makes at most four offers a season', String(k6.K6().offers));
  s.debt.boyd = 0; s.band = null;
}

// ---------- the law ----------
{
  quiet(); const s = S();
  const a = k6.lawFor(1), b = k6.lawFor(2), c = k6.lawFor(3), d = k6.lawFor(3, 2), e = k6.lawFor(1, 1);
  ok(a.cops === 1 && !a.boat && b.cops === 2 && b.cutoff && c.cops === 2 && c.boat === 1 && d.cops === 1 && !d.boat && e.cops === 1 && e.hold > 0,
    'lawFor: 1, 2 with a cut-off, 2 and the boat; each card takes a patrol off, or holds the launch', JSON.stringify([a, b, c, d, e]));
  // A run through HS: the new bridge (HS.report) gets the run, and its report comes back to the story.
  const PK = t.PK;
  PK.mia.runs = [...(PK.mia.runs || []).filter(x => !/^k6/.test(x.id)),
    {id: 'k6_drop', kind: 'drop', site: 'lagoon', night: true, cargo: 'a sealed case', pay: [3000, 6000], made: {flag: 'k6_made'}},
    {id: 'k6_gone', kind: 'drop', site: 'lagoon', night: true, pay: [3000, 6000], gone: {flag: 'k6_crate', debt: {boyd: 15000}}, pinched: {flag: 'k6_pinched'}},
    {id: 'hav_r_bag', kind: 'drop', site: 'havasu', rev: true, night: true, pay: [0, 0], cards: true}];
  let opened = null;
  w.HS.report = () => [];
  w.HS.open = cfg => { opened = cfg; cfg.done({kind: 'run', ok: true, how: 'made', cargo: 100, hits: 0, shakes: 1, seen: 0}); cfg.exit(); };
  s.heat = 45; s.dirty = 0; s.desc = null; s.cards = [];
  t.fxDo(null, {run: 'k6_drop'});
  ok(s.pend.includes('run:k6_drop'), 'fx run queues the run');
  t.render();
  ok(opened && opened.mode === 'run' && opened.run.cops === 2 && opened.run.cutoff && opened.run.night && /^Made it/.test(U.title()),
    'the run goes through HS.open with lawFor\'s patrols (2 bars: two, cut-off) and comes back as Made it', JSON.stringify(opened && opened.run) + ' ' + U.title());
  U.choose();
  ok(s.dirty === 7200 && s.heat === 45 + 10 + 4 && t.whenOk(null, {flag: ['k6_made', 'mia_run_any']}) && s.clip && s.clip.chase,
    'Made it: pay by cargo and bars in the bag, heat +10 a night run and +4 a shake, the row\'s made fx, mia_run_any, a chase clip',
    `${s.dirty} ${s.heat} ${JSON.stringify(s.clip)}`);
  // Each outcome's fx, and the old bridge's words read as the fence's.
  quiet(); s.debt.boyd = 0;
  k6.runEnd(k6.runRow('k6_gone'), {how: 'gone', cargo: 0, hits: 1});
  ok(/^Cargo gone/.test(U.title()), 'Cargo gone card', U.title());
  U.choose();
  ok(t.whenOk(null, {flag: 'k6_crate'}) && s.debt.boyd === 15000 && s.desc, "Cargo gone applies the row's gone fx (the crate's $15,000 to Boyd); a witnessed run writes the description");
  quiet();
  k6.runEnd(k6.runRow('k6_gone'), {how: 'bust'});
  ok(/^Pinched/.test(U.title()), 'the old "bust" reads as Pinched', U.title());
  U.choose();
  ok(t.whenOk(null, {flag: 'k6_pinched'}) && (s.pend.includes('pinch') || U.title() === 'Pinched'), 'Pinched applies the pinched fx and starts the Pinched chapter', U.title());
  U.choose(/Lionel/);
  ok(s.impound === 1 && t.whenOk(null, {flag: 'tr_pinched'}) && s.edge.some(e => e.src === 'impound'), 'the Pinched chapter: the impound (top −0.01 until the next leg), Lionel\'s way out');
  // The cards on a cards:true run.
  quiet(); s.heat = 65; s.cards = ['hav_card_walk', 'hav_card_lights'];
  t.fxDo(null, {run: 'hav_r_bag'}); t.render();
  ok(opened.run.cops === 1 && !opened.run.boat, 'each Havasu card takes a patrol off a cards:true run (3 bars: two and the boat, less two)', JSON.stringify(opened.run));
  U.close();
  // Without the new bridge the adapter rolls the result itself.
  quiet(); delete w.HS.report; opened = null;
  t.fxDo(null, {run: 'k6_drop'}); t.render();
  ok(!opened && /^(Made it|Lost them|Cargo gone|Pinched)/.test(U.title()), 'without HS.report the run is a stand-in roll, never sent to the old bridge', U.title());
  U.close(); s.cards = []; s.debt.boyd = 0; s.heat = 0; s.case = 0; s.f = Object.fromEntries(Object.entries(s.f).filter(([k]) => !/^k6_/.test(k)));
  // The case's reports on a US road leg, unless Ronny is paid or turned.
  const usLeg = {id: 'RX', c: 'dab', kind: 'race', heat: 'local'};
  const legChange = () => { for (const f of k6.LEG6) f(null, usLeg); };
  s.case = 0; legChange();
  const c1 = s.case;
  t.fxDo(null, {flag: 'mia_ronny_paid'}); s.cash = 1000; legChange();
  const c2 = s.case, cash2 = s.cash;
  t.fxDo(null, {unflag: 'mia_ronny_paid'}); t.fxDo(null, {flag: 'mia_ronny_false'}); s.cash = 1000; legChange();
  ok(c1 === 10 && c2 === 10 && s.case === 10, "the case's reports: +10 a US leg, none with mia_ronny_paid or mia_ronny_false", `${c1} ${c2} ${s.case}`);
  ok(cash2 === 500 && s.cash === 1000, "Ronny's $500 a leg while mia_ronny_paid holds, and not otherwise", `${cash2} ${s.cash}`);
  t.fxDo(null, {unflag: 'mia_ronny_false'});
  // Heat at bars: 4 bars queues a raid in Miami; the raid takes 40% of the bag.
  quiet(); k6.K6().raided = {}; s.heat = 70; s.dirty = 10000; k6.heatAdd(15);
  ok(s.pend.includes('raid'), '4 bars in Miami queues a raid');
  t.render();
  ok(/raid/i.test(U.title()) && s.dirty === 6000, 'a raid impounds 40% of the bag', `${U.title()} ${s.dirty}`);
  U.close(); s.heat = 0; s.dirty = 0;
}

// ---------- sponsors: VOS clause 14 ----------
{
  quiet(); const s = S(); s.spon = {}; s.c14 = 0; s.cash = 0; s.spm = 50; s.debt.vos = 0; k6.K6().vosSigned = 0; k6.K6().withhold = 0; k6.K6().boost = 1;
  t.fxDo(null, {spon: 'vos'});
  ok(s.cash === 15000 && s.spon.vos, 'VOS signs with $15,000');
  s.heat = 25;
  ok(!k6.sponsorBreach('headline') && s.c14 === 0, 'no breach under 2 bars');
  s.heat = 45;
  k6.sponsorBreach('headline');
  ok(s.c14 === 1 && s.spm === 40 && s.spon.vos, 'first breach: sponsor mood −10, the deal holds', `${s.c14} ${s.spm}`);
  const c0 = s.cash; k6.sponsorWeekend({band: 'pts', p: 6});
  const held = s.cash === c0;
  k6.sponsorWeekend({band: 'pts', p: 6});
  ok(held && s.cash === c0 + 2500, "the first breach withholds the round's $2,500; the next round pays", `${c0} ${s.cash}`);
  s.cash = 5000;
  k6.sponsorBreach('chase');
  ok(s.c14 === 2 && !s.spon.vos && s.cash === 0 && s.debt.vos === 10000 && t.whenOk(null, {flag: 'tr_vos_out'}),
    'second breach: the deal ends and VOS claws back $15,000; what clean money cannot cover becomes debt.vos', `${s.cash} ${s.debt.vos}`);
  s.debt.vos = 0; s.heat = 0;
  // The chrome wrap is the livery on the water while VOS sponsors you.
  t.fxDo(null, {spon: 'vos'});
  ok(t.HOOK.livery() && t.HOOK.livery().hull === '#d4d9df' && s.cash === 0, 'the chrome wrap while VOS sponsors you; no second signing fee');
  t.fxDo(null, {unspon: 'vos'});
  // Halyard's contingency claims, filed by Rory at his trust 60+.
  quiet(); s.claims = []; t.fxDo(null, {spon: 'halyard'}); s.cash = 0;
  k6.sponsorWeekend({band: 'win', p: 1});
  ok(s.claims.length === 1 && s.claims[0].open && s.pend.includes('claims'), 'a win makes a Halyard claim, a Sunday-night choice');
  t.fxDo(null, {claim: true});
  ok(!s.claims[0].open && s.cash === 1500, 'claim:true files it', String(s.cash));
  t.fxDo(null, {unspon: 'halyard'}); quiet();
}

// ---------- fame: the press and the radio never name the player in a crime line ----------
{
  quiet(); const s = S(), PK = t.PK;
  PK.tr.press = {site: {run: ['{me} takes a night ride', '{mynum} seen on the water at night in {desc}', 'Witnesses describe a {desc}'], win: ['{me} wins']},
    town: {pts: ['{me} in {town}']}, tide: {heat: ['{mylast} keeps the patrol busy', 'Patrol boats circle {mynum}']}};
  const name = new RegExp(s.me.first + '|' + s.me.last);
  let named = 0;
  for (let i = 0; i < 40; i++) { RAND = i / 40; const h = k6.headline('site', 'run'); if (name.test(h.x)) named++; }
  RAND = 0.42;
  ok(!named && k6.pressPool('site', 'run').length === 2, 'a crime-tagged pool never prints {me} or {mylast}', String(named));
  s.press = []; k6.K6().cond[s.leg] = ['run', 'heat'];
  const hs = k6.pressWeekend({done: 1, band: 'pts', p: 6});
  ok(hs.length === 3 && hs.filter(h => h.crime).every(h => !name.test(h.x)) && hs.some(h => h.tag === 'run') && hs.some(h => h.tag === 'heat'),
    'three headlines a weekend; the crime ones by plate and description only', JSON.stringify(hs.map(h => [h.tag, h.x])));
  PK.mia.radio = [{when: {heat: 0}, lines: ['{me} again on the bay', '{mynum} again on the bay']}, {lines: ['Good morning, {me}']}];
  let rn = 0;
  for (let i = 0; i < 20; i++) { RAND = i / 20; k6.radioDay(); if (name.test(PK.mia.radio[0].line)) rn++; }
  RAND = 0.42;
  ok(!rn && PK.mia.radio[1].line.includes(s.me.first) && k6.radioNow().length === 2, 'the Morning Tide: a row keyed on heat never names the player; others may', String(rn));
  // Followers: a podium weekend, and a posted clip going viral.
  s.fol = 2400; s.clip = null; t.fxDo(null, {clip: [5, 'A clip']}); RAND = 0.01;
  const g = k6.post(); RAND = 0.42;
  ok(g === 25000 && s.fol === 27400 && s.clips[0].posted === s.dn && t.whenOk(null, {flag: 'tr_fol_lumen'}), 'a viral clip: ×10 its gain; the 10k tier is reached', `${g} ${s.fol}`);
  quiet();
}

// ---------- shows and the tap game ----------
{
  quiet(); const s = S();
  t.T().rules.music.shows = {k6_show: {label: 'The deck', pay: [1000, 3000], great: {flag: 'k6_great'}, ok: {flag: 'k6_ok'}, miss: {flag: 'k6_miss'}},
    pat_deck: {label: 'Pattaya deck', pay: [1500, 5000], window: 10, wmod: [{when: {flag: 'pat_soundcheck'}, ms: 10}, {when: {flag: 'pat_blessed'}, ms: -10}]}};
  s.sk.flow = 0; s.mood = 60; s.mus.rep = 0; s.cash = 0; s.mus.shows = [];
  RAND = 0.99;
  t.fxDo(null, {show: 'k6_show'});
  const skip = U.btns().find(b => /Skip/.test(b.textContent));
  ok(U.open() && U.title() === 'The deck' && !!skip, 'a show plays the tap game as a cut panel with a skip button', U.title() + ' ' + U.labels().join('|'));
  skip.click();
  const sh = k6.K6().show;
  ok(sh && sh.grade === 'ok' && !sh.played && s.cash === 1600 && t.whenOk(null, {flag: 'k6_ok'}) && s.mus.shows.includes('k6_show'),
    "the skip rolls the result: graded, paid within the show's pay by grade and rep, the grade's fx", JSON.stringify(sh) + ' ' + s.cash);
  s.sk.flow = 400; s.cash = 0;
  t.fxDo(null, {show: 'k6_show'}); U.btns().find(b => /Skip/.test(b.textContent)).click();
  s.mus.rep = 100; s.cash = 0; t.fxDo(null, {show: 'k6_show'}); U.btns().find(b => /Skip/.test(b.textContent)).click();
  ok(k6.K6().show.grade === 'great' && s.cash === 3000 && t.whenOk(null, {flag: 'k6_great'}), 'Flow raises the roll: a great night with music rep 100 pays the top', JSON.stringify(k6.K6().show));
  RAND = 0.42;
  const pd = t.T().rules.music.shows.pat_deck;
  s.sk.flow = 0; s.mood = 60;
  const w0 = k6.tapWin(pd);
  t.fxDo(null, {flag: 'pat_soundcheck'}); const w1 = k6.tapWin(pd);
  t.fxDo(null, {unflag: 'pat_soundcheck'}); t.fxDo(null, {flag: 'pat_blessed'}); const w2 = k6.tapWin(pd);
  s.sk.flow = 30; const w3 = k6.tapWin(pd); s.sk.flow = 0; s.mood = 10; const w4 = k6.tapWin(k6.SHOWS().k6_show);
  ok(w0 === 10 && w1 === 20 && w2 === 4 && w3 === 10 && w4 === 85, 'the window: the show\'s own, wmod by flag (clamped at 4 ms), +10 a Flow level, narrower under mood 25',
    [w0, w1, w2, w3, w4].join());
  s.mood = 60; U.close();
  // A town's own shows come from its city.json.
  t.PK.mia.city.shows = {mia_lowlight: {label: 'The Lowlight', at: 'bay7', pay: [500, 500], miss: {flag: 'k6_town_miss'}}};
  t.town('mia'); RAND = 0; s.sk.flow = 0; s.mus.rep = 0; s.cash = 0;
  t.fxDo(null, {show: 'mia_lowlight'}); U.btns().find(b => /Skip/.test(b.textContent)).click(); RAND = 0.42;
  ok(k6.K6().show.id === 'mia_lowlight' && k6.K6().show.grade === 'miss' && s.cash === 500 && t.whenOk(null, {flag: 'k6_town_miss'}),
    "a town's city.json shows play the same way", JSON.stringify(k6.K6().show));
  // The studio and streams.
  s.mus.tracks = []; s.fol = 20000; k6.K6().streams = []; s.cash = 0;
  t.fxDo(null, {track: {subject: 'the water', q: 3}});
  k6.release(0); const p1 = k6.streamWeek(), p2 = k6.streamWeek();
  ok(p1 === 900 && p2 === 675 && s.cash === 1575, 'a released track streams $100 × q² a week, falling over four weeks', `${p1} ${p2}`);
}

// ---------- the K6 fix round ----------
{
  quiet(); const s = S(), PK = t.PK, K = k6.K6();
  // 1. Relative bands and the vs-band tests.
  const rel = {behind: 'camille', moto: 2, fee: 10000};
  const r1 = k6.throwVerdict({p: 6, rv: {camille: 4}, last: 61, avg: 60, lost: 1}, rel), r2 = k6.throwVerdict({p: 3, rv: {camille: 4}}, rel),
    r3 = k6.throwVerdict({p: 6, rv: {camille: 4}, last: 70, avg: 60}, rel), r4 = k6.throwVerdict({p: 7, rv: {camille: 2}, lost: 3}, rel),
    r5 = k6.throwVerdict({p: 1, rv: {camille: 2}}, rel);
  ok(r1 === 'ok' && r2 === 'outside' && r3 === 'obvious' && r4 === 'obvious' && r5 === 'dx',
    'a relative band lands only behind that rival, with the last-lap and places-lost tests; a win is the double-cross', [r1, r2, r3, r4, r5].join());
  const vs = {lo: 2, hi: 12, moto: 2, vs: 'camille', fee: 10000};
  const v1 = k6.throwVerdict({p: 4, rv: {camille: 5}, last: 61, avg: 60}, vs), v2 = k6.throwVerdict({p: 4, rv: {camille: 5}, last: 70, avg: 60}, vs),
    v3 = k6.throwVerdict({p: 9, rv: {camille: 5}, lost: 4}, vs), v4 = k6.throwVerdict({p: 4, rv: {camille: 1}}, vs);
  ok(v1 === 'ok' && v2 === 'obvious' && v3 === 'obvious' && v4 === 'outside', 'a vs band also runs the last-lap and places-lost tests', [v1, v2, v3, v4].join());
  // The double-cross doubles that win's followers.
  K.wkFol = {[s.leg]: 12000}; s.band = null; K.offers = 0; t.fxDo(null, {band: {lo: 5, hi: 8, moto: 2, fee: 10000}}); s.fol = 0;
  k6.bandJudge('dx');
  ok(s.fol === 12000, "the double-cross adds that win's followers again", String(s.fol));
  s.band = null; K.offers = 0;

  // 2. Clause 14 counts events.
  quiet(); s.spon = {}; s.c14 = 0; s.spm = 50; s.debt.vos = 0; K.vosSigned = 0; K.withhold = 0; K.boost = 1; K.c14ev = {}; K.cev = {}; K.cond = {};
  t.fxDo(null, {spon: 'vos'}); s.heat = 45; s.cash = 20000; s.credit = 0; s.clip = null;
  k6.sponsorWeekend({band: 'pts', p: 6});
  const paidC = s.cash;
  w.HS.report = () => []; w.HS.open = cfg => { cfg.done({kind: 'run', ok: true, how: 'made', cargo: 50, hits: 0, shakes: 1, seen: 0}); cfg.exit(); };
  k6.runEnd(k6.runRow('k6_drop'), {how: 'made', cargo: 50, shakes: 1}); U.choose();
  ok(s.clip && s.clip.ev && /^run:/.test(s.clip.ev), "a run's chase clip carries the run's event", JSON.stringify(s.clip));
  s.clip.chase = 1; RAND = 0.99; k6.post(); RAND = 0.42;
  const hs = k6.pressWeekend({done: 1, band: 'pts', p: 6});
  ok(s.c14 === 1 && s.spm === 40 && s.spon.vos && s.cash === paidC - 2500 && hs.filter(h => h.crime).length >= 2,
    'one night run at 2 bars (its heat, description, chase clip and every paper about it) is one breach: $2,500 taken back after the payment, mood −10',
    `${s.c14} ${s.spm} ${paidC} ${s.cash} ${JSON.stringify(hs.map(h => h.tag))}`);
  k6.pressWeekend({done: 1, band: 'pts', p: 6});
  ok(s.c14 === 1, 'more papers on the same event are not another breach', String(s.c14));
  s.cash = 5000;
  s.heat = 45; s.spm = 60;
  K.offers = 0; s.band = null; t.fxDo(null, {band: {lo: 5, hi: 8, moto: 2, fee: 10000}}); k6.bandJudge('obvious');
  ok(s.c14 === 2 && !s.spon.vos && s.debt.vos === 15000 - (5000 - 2000) && t.whenOk(null, {flag: 'tr_vos_out'}),
    'a second event (a reviewed throw) ends the deal and claws back the signing into debt.vos', `${s.c14} ${s.cash} ${s.debt.vos}`);
  s.debt.vos = 0; s.band = null; s.heat = 0; s.qhold = 0; quiet();

  // 3. The cards.
  const bag = k6.runRow('hav_r_bag');
  s.cards = ['hav_card_walk', 'hav_card_hose', 'mia_card_x', 'dab_card_y'];
  const c0 = k6.runCards(bag), c1 = k6.runCards({id: 'mia_r_x', cards: true}), c2 = k6.runCards({id: 'pat_r_x', cards: true}), c3 = k6.runCards({id: 'mia_r_y'});
  t.fxDo(null, {side: 'brito'}); const c4 = k6.runCards(bag);
  ok(c0 === 1 && c1 === 1 && c2 === 0 && c3 === 0 && c4 === 2 && t.whenOk(null, {flag: 'tr_side_brito', side: 'brito'}),
    'hav_card_ cards only on hav_r_bag, hose only with the Brito or Kerr sting; other cards only on their own pack\'s cards:true runs', [c0, c1, c2, c3, c4].join());
  s.cards = [];
  // 19. tr_gone: the bag run made with no side.
  s.side = 'none'; delete s.f.tr_gone;
  k6.runEnd(bag, {how: 'made', cargo: 100}); U.choose(); quiet();
  const gone1 = t.whenOk(null, {flag: 'tr_gone'});
  s.side = 'boyd'; delete s.f.tr_gone; k6.runEnd(bag, {how: 'lost'}); U.choose(); quiet();
  ok(gone1 && !t.whenOk(null, {flag: 'tr_gone'}), 'tr_gone: hav_r_bag made or lost with side none, not with a side');
  // 18. Side default at the end of R7.
  s.side = null; delete s.f.tr_side_default;
  for (const f of k6.LEG6) f({id: 'R7', c: 'tob'}, {id: 'R8', c: 'mia', kind: 'race'});
  ok(s.side === 'default' && t.whenOk(null, {flag: 'tr_side_default', side: 'default'}) && !t.whenOk(null, {side: 'boyd'}),
    'R7 ends with no side: side "default" and tr_side_default (not boyd)', String(s.side));
  s.side = null; quiet(); s.heat = 0; s.case = 0;

  // 4, 5, 23. Pinched: the spare, the pinched condition, tr_pinched_once.
  delete s.f.tr_pinched_once; s.edge = []; t.fxDo(null, {flag: 'mia_spare_bought'}); s.cash = 50000;
  s.pend.push('pinch'); t.render();
  ok(/Pinched/.test(U.title()) && t.whenOk(null, {pinched: true, flag: 'tr_pinched_once'}) && !s.edge.some(e => e.src === 'impound'),
    'Pinched: pinched holds, tr_pinched_once set, and with the spare no −0.01', JSON.stringify(s.edge));
  U.choose(/Lionel/);
  ok(t.whenOk(null, {pinched: false, flag: 'tr_pinched_once'}), 'out with Lionel: pinched clears, tr_pinched_once stays');
  quiet(); t.fxDo(null, {unflag: 'mia_spare_bought'}); s.impound = 0; s.edge = [];
  // "Do the time" runs the day's decay for each day served.
  s.heat = 30; const dn0 = s.dn; s.pend.push('pinch'); t.render(); U.choose(/Do the time/);
  ok(s.dn === dn0 + 3 && s.heat === 21 && !s.pinched, 'doing the time: three days, each with its heat decay', `${s.dn - dn0} ${s.heat}`);
  quiet(); s.impound = 0; s.edge = []; s.heat = 0;
  // Away decay during a gap.
  s.heat = 30; s.trip = {st: 'gap'}; k6.serve(1); const hg = s.heat; s.trip = null; s.heat = 30; k6.serve(1);
  ok(hg === 28 && s.heat === 27, 'heat decays at the away rate during a gap, the Miami rate at home', `${hg} ${s.heat}`);
  s.heat = 0;

  // 6. The prologue flash runs do not set mia_run_any.
  PK.mia.runs.push({id: 'mia_r_flash', kind: 'drop', site: 'lagoon', night: true, pay: [0, 0]}, {id: 'mia_r_flashr', kind: 'chase', site: 'lagoon', night: true});
  delete s.f.mia_run_any;
  k6.runEnd(k6.runRow('mia_r_flash'), {how: 'made'}); U.choose(); quiet(); k6.runEnd(k6.runRow('mia_r_flashr'), {how: 'lost'}); U.choose(); quiet();
  ok(!t.whenOk(null, {flag: 'mia_run_any'}), 'the L0 flash runs leave mia_run_any unset');
  // 7. livery, perleg, the inlet.
  PK.mia.runs.push({id: 'k6_liv', kind: 'drop', site: 'lagoon', night: true, pay: [1000, 1000], perleg: 1, livery: {hull: '#141518', trim: '#1c1e21', blank: true}});
  let got = null; w.HS.open = cfg => { got = cfg; cfg.done({kind: 'run', ok: true, how: 'made', cargo: 50}); cfg.exit(); };
  s.debt.boyd = 100; K.rl = {}; K.rr = {};
  const before = k6.offerRows().some(x => x.id === 'k6_liv');
  s.heat = 85; k6.runStart('k6_liv'); quiet();
  const after = k6.offerRows().some(x => x.id === 'k6_liv');
  ok(got && got.livery && got.livery.hull === '#141518' && got.run.livery.hull === '#141518' && got.run.inlet === 'closed' && before && !after,
    "a row's livery reaches HS.open; perleg caps the row a leg; the inlet closed at 4+ bars is passed to the run", JSON.stringify(got && got.run) + ` ${before} ${after}`);
  quiet(); s.heat = 0; s.debt.boyd = 0; delete w.HS.report;

  // Minor: a negative cash effect goes on credit; FX.press falls back to the band pool; crash clip and marked passes.
  s.cash = 100; s.credit = 0; t.fxDo(null, {cash: -300});
  ok(s.cash === 0 && s.credit === 200, 'a negative cash effect puts the shortfall on credit', `${s.cash} ${s.credit}`);
  s.res[s.leg] = {band: 'win'}; s.press = []; t.fxDo(null, {press: 'raid'});
  ok(s.press[0] && s.press[0].tag === 'win', 'press with a tag no pool has falls back to the band pool', JSON.stringify(s.press[0]));
  delete s.res[s.leg];
  s.clip = null; s.fol = 0; k6.weekend6({done: 1, band: 'dnf', crash: 1, mpass: 2});
  ok(s.clip && s.clip.g === 2000 && s.fol === 2000, 'a crash makes a +2,000 clip; each marked-rival pass +1,500', `${JSON.stringify(s.clip)} ${s.fol}`);
  s.clip = null; quiet();
  const wn = t.T().rules.music.window; t.T().rules.music.window = 50; s.sk.flow = 0; s.mood = 60;
  const tw = k6.tapWin({}); t.T().rules.music.window = wn;
  ok(tw === 50, 'the tap window reads rules.music.window', String(tw));

  // 22. ruined.
  s.cash = 1000; s.dirty = 0; s.credit = 0; s.bay7Due = 0; s.debt.boyd = 0; s.debt.vos = 0; s.skiSold = 0; s.bay7Lost = 0; K.ruinDone = 0;
  k6.ruinJudge(); const r0 = t.whenOk(null, {ruined: false});
  K.ruinDone = 0; s.cash = 0; s.bay7Due = 30000;
  k6.ruinJudge();
  ok(r0 && s.skiSold && s.bay7Lost && t.whenOk(null, {ruined: true}), 'ruined: the ski sold and, with Bay 7 still owed, Bay 7 lost; not when solvent', `${s.skiSold} ${s.bay7Lost} ${s.bay7Due}`);
  s.skiSold = 0; s.bay7Lost = 0; s.bay7Due = 0; s.cash = 0;
}

ok(!errors.length, 'no page errors', errors.join(' | '));
rmSync(TMP, {recursive: true, force: true});
console.log(`\n${n - fails}/${n} passed`);
process.exit(fails ? 1 : 0);
