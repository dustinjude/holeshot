// Race week and the rivals (docs/tour/tech.md §7 K5): the checker's fixture packs played in jsdom as tests/k6.mjs plays
// them, with tour.json's real rules laid over the fixture's, against a stand-in for the new bridge (window.HS) that books a
// pro season the way shell.js does: a moto report through moto(), the weekend's through done() when a moto closes it,
// exit() after both, every report kept for HS.report, forfeit and skip returning their reports without callbacks.
// Whole weekends (a win, mid-pack, a DNF, a forfeit, a quit), the throw band and the book judged both ways, a ride's win
// and lose branches, the between and pre beats, the hangover, the Havasu wind and the Desert Crown, the seam lines, the
// cap mode, a page killed mid-moto and one killed between the flag and the story's done, a season caught up with
// HS.skip, and the stand-in rolls without the bridge. One line per check; exits 1 on any failure.
//   node tests/k5.mjs
import {readFileSync, mkdtempSync, rmSync, existsSync} from 'node:fs';
import {join, dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {JSDOM} from 'jsdom';
import {compile} from '../tools/packs.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const TMP = mkdtempSync(join(tmpdir(), 'k5-'));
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

// ---------- a stand-in for the new bridge ----------
// The fixture's season: stop 0 is R1 (two motos), stop 8 is Havasu (two Crown motos, then two). PLAN says how the next
// ride goes: {p, vela, out, retired, crash, resc, mpass, verdict, quit, holeshot, contact}.
const IDS = ['vanjae', 'vaylon', 'deven', 'garrett', 'tory', 'andre', 'jj', 'gj', 'chris', 'dustin', 'vela', 'nico'], ME = 9, PTS = [25, 20, 16, 13, 11, 9, 7, 5, 4, 3, 2, 1];
const CALS = Array.from({length: 9}, (_, i) => ({stop: i, c: i === 8 ? 'kel' : i ? 'x' + i : 'kel', site: i === 8 ? 'havasu' : 'harbour', name: 'Course', laps: 3, motos: 2, crown: i === 8 ? 2 : 0, cond: i === 8 ? ['am', 'pm'] : [null, null], chop: .4}));
const B = {calls: [], opens: [], PLAN: [], fresh() { Object.assign(B, {stop: 0, m: 0, seq: B.seq || 0, rep: [], pts: IDS.map(() => 0), wk: IDS.map(() => 0), cr: IDS.map(() => 0), mo: [], ox: [], live: null, fl: {}}); }};
B.fresh();
const tot = () => CALS[B.stop].motos + CALS[B.stop].crown;
const ordOf = (p, out, vela) => { const rest = IDS.map((_, i) => i).filter(i => i !== ME && i !== 10); const o = new Array(12).fill(null);
  if (!out) o[p - 1] = ME; if (vela) o[vela - 1] = 10; let j = 0; for (let i = 0; i < 12; i++) if (o[i] == null) { const r = [...rest, ...(out ? [ME] : []), ...(vela ? [] : [10])]; o[i] = r[j++]; }
  if (out) { o.splice(o.indexOf(ME), 1); o.push(ME); } return o; };
function book(ord, out, x) {
  const T = CALS[B.stop], crown = B.m < T.crown, me = {place: ord.indexOf(ME) + 1, out: !!out, retired: !!x.retired, forfeit: !!x.forfeit, crash: !!x.crash, resc: x.resc || 0, mpass: x.mpass || 0};
  ord.forEach((ri, i) => { if (ri === out) return; if (T.crown) B.cr[ri] += PTS[i]; if (!crown) B.wk[ri] += PTS[i]; });
  if (!crown) { B.mo.push(ord); B.ox.push(out); }
  const vp = ord.indexOf(10) + 1;
  const rep = {seq: ++B.seq, kind: 'moto', stop: B.stop, m: B.m, nopts: crown, ord, holeshot: x.holeshot ? ME : ord[0], me,
    rivals: {vela: {place: vp, dnf: false, ahead: vp < me.place || !!out, contact: !!x.contact, cleanPass: !!x.cleanPass, iStarted: !!x.contact}, nico: {place: ord.indexOf(11) + 1, dnf: false, ahead: ord.indexOf(11) < ord.indexOf(ME) || !!out}},
    band: x.verdict ? {verdict: x.verdict} : null, crownPts: T.crown ? B.cr.slice() : undefined};
  B.m++; B.live = null; B.rep.push(rep);
  let wk = null;
  if (B.m >= tot()) {
    const last = B.mo[B.mo.length - 1], dns = B.ox.every(o => o === ME);
    const o2 = IDS.map((_, i) => i).sort((a, b) => (a === ME && dns) - (b === ME && dns) || B.wk[b] - B.wk[a] || last.indexOf(a) - last.indexOf(b));
    o2.forEach((ri, i) => { if (!(ri === ME && dns)) B.pts[ri] += PTS[i]; });
    const final = B.stop === 8;
    wk = {seq: ++B.seq, kind: 'weekend', stop: B.stop, ord: o2, me: {place: o2.indexOf(ME) + 1, dns}, standings: stand(), final, champ: final ? stand()[0].ri : null,
      retired: !!B.fl.retired, forfeit: !!B.fl.forfeit, skipped: !!x.skipped};
    if (T.crown) { const c = IDS.map((_, i) => i).sort((a, b) => B.cr[b] - B.cr[a] || last.indexOf(a) - last.indexOf(b)); wk.crown = {pts: B.cr.slice(), ord: c}; }
    B.rep.push(wk); B.stop++; B.m = 0; B.wk = IDS.map(() => 0); B.cr = IDS.map(() => 0); B.mo = []; B.ox = []; B.fl = {};
  }
  return {moto: rep, weekend: wk};
}
function stand() { const o = IDS.map((_, i) => i).sort((a, b) => B.pts[b] - B.pts[a] || a - b), top = B.pts[o[0]];
  return o.map((ri, i) => ({pos: i + 1, ri, id: IDS[ri], full: ri === ME ? 'You' : 'Rider ' + IDS[ri], pts: B.pts[ri], gap: top - B.pts[ri], alive: true, me: ri === ME})); }
w.HS = {
  city(on, o) { w.CITYON = on; B.calls.push(['city', on, o || null]); }, wallet() {},
  riders: () => IDS.map((id, ri) => ({ri, id, full: 'Rider ' + id, me: ri === ME, rival: ri >= 10})),
  calendar: () => CALS, standings: () => stand(),
  info: () => ({stop: B.stop, m: B.m, done: B.stop > 8, live: B.live}),
  report: since => B.rep.filter(r => r.seq > (since || 0)).map(r => JSON.parse(JSON.stringify(r))),
  open(c) {
    B.opens.push(c); const x = B.PLAN.shift() || {p: 5};
    if (c.mode === 'quali') { const r = {seq: ++B.seq, kind: 'quali', stop: B.stop, pos: x.p || 4}; B.rep.push(r); c.done(r); c.exit(); return true; }
    if (c.mode !== 'tour') { c.done(x.quit ? {kind: c.mode, quit: true, win: false} : {kind: c.mode, win: !!x.win, best: 60}); c.exit(); return true; }
    if (x.quit) { c.exit(); return true; }
    if (x.kill) { B.live = {stop: B.stop, m: B.m}; return true; }        // the page dies mid-moto: no callback at all
    if (c.band) B.fl.band = 1;
    if (x.retired) B.fl.retired = 1;
    const b = book(ordOf(x.p, x.out || x.retired, x.vela), x.out || x.retired ? ME : null, x);
    if (x.flagOnly) return true;                                       // the page dies between the flag and the story's done
    c.moto(b.moto); if (b.weekend) c.done(b.weekend); c.exit(); return true;
  },
  forfeit() { B.fl.forfeit = 1; const b = book(ordOf(12, true), ME, {forfeit: true}); B.calls.push(['forfeit']); return b.weekend ? [b.moto, b.weekend] : [b.moto]; },
  skip() { B.calls.push(['skip']); let b; const s = B.stop; while (B.stop === s) b = book(ordOf(12, true), ME, {skipped: true}); return b.weekend; },
};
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
  body: () => U.open() ? [...R.querySelectorAll('#sheet .slate b, #sheet .words, #sheet .slate')].map(e => e.textContent).join(' ').trim() : '',
  btns: () => U.open() ? [...R.querySelectorAll('#sheet [data-ch]')] : [],
  labels: () => U.btns().map(b => b.textContent),
  nx: () => U.open() ? [...R.querySelectorAll('#sheet [data-nx]')].find(b => !b.hidden) : null,
  toEnd() { let g = 60, txt = U.body(); while (g-- && U.nx()) { U.nx().click(); txt += ' ' + U.body(); } return txt; },
  choose(re) { U.toEnd(); const b = re ? U.btns().find(x => re.test(x.textContent)) : U.btns().find(x => !x.disabled);
    if (!b) throw new Error(`no choice ${re}: ${U.title()} | ${U.labels().join(' | ')}`); b.click(); },
  // Plays through everything open, taking the first choice (or one matching a pattern on the way), and keeps every word seen.
  run(pref = []) { let g = 80, seen = ''; while (g-- && U.open()) { seen += ' [' + U.title() + '] ' + U.toEnd() + ' {' + U.labels().join('|') + '}';
    const p = pref.find(re => U.labels().some(l => re.test(l))); U.choose(p); } return seen; },
};

R.getElementById('adult').click();
await settle();
R.getElementById('begin').click();
const t = w.CITY.t, k5 = w.__k5, k6 = w.__k6;
ok(!!t && !!k5 && !!k6, 'the story and the K5 files expose their test hooks', errors.join(' | '));
U.run();
const S = () => t.S;
const real = JSON.parse(readFileSync(join(ROOT, 'src/tour/packs/tour.json'), 'utf8'));
Object.assign(t.T().rules, real.rules);
t.T().weeks.havasu = real.weeks.havasu;
t.T().legs.push({id: 'R9', c: 'kel', from: '2027-10-04', days: 7, kind: 'race', stop: 8, week: 'havasu'});
await t.packGet('kel');
// Puts the story on a leg's day and slot.
const at = (id, wd, slot = 'a') => { const s = S(), i = t.T().legs.findIndex(g => g.id === id), g = t.T().legs[i];
  s.li = i; s.leg = id; s.c = g.c; s.dn = Math.round((Date.parse(g.from) - Date.parse('2026-11-01')) / 864e5) + wd - 1; s.sl = ['m', 'a', 'e', 'n'].indexOf(slot); s.wd = wd; t.town(g.c); return g; };
let DONE = 0;
const seam = (v, wd, slot) => { const g = t.leg(); t.SEAM[v]({g, wd, slot, v, done: () => DONE++}); };
const quiet = () => { U.run(); S().pend = []; };
// A fresh weekend at R1: the bridge back at stop 0, the leg's record gone.
const fresh = () => { quiet(); B.fresh(); B.PLAN = []; B.opens = []; const s = S(); delete s.res.R1; s.band = null; s.bets = []; s.edge = []; s.hung = 0; s.drunk = 0; s.forfeit = null; s.skipr = null;
  s.wear = 0; s.en = 80; k5.K5().live = null; k6.K6().offers = 0; k6.K6().wk = {}; at('R1', 6, 'a'); };
const weekendHook = () => t.SLOT_HOOKS.find(h => h.name === 'weekend').f();

// ---------- a whole weekend: a win ----------
{
  fresh(); const s = S(), c0 = s.cash; s.pp.vela = Object.assign(t.pp('vela'), {met: 1});
  B.PLAN = [{p: 1, vela: 3, holeshot: 1, mpass: 2, contact: 1}, {p: 1, vela: 2}];
  seam('moto1', 6, 'a');
  ok(/pontoon/i.test(U.title()) && /edge sheet/.test(U.toEnd()) && /Vela checks the lanyard/.test(U.body()), 'moto 1: the worth card with the edge sheet, then the pontoon with a rival\'s grid line',
    U.title() + ' ' + U.body());
  const seen = U.run();
  const op = B.opens[0], x = s.res.R1;
  ok(op && op.mode === 'tour' && op.mark.includes('vela') && op.edge && op.form && op.aggr && typeof op.strip === 'string', 'the moto opens with edge, form, aggr, marks and a strip', JSON.stringify(op));
  ok(x.m1 && x.m1.p === 1 && x.m1.rv.vela === 3 && x.pm === 1 && !x.done && /The pits/.test(seen) && DONE === 1, 'moto 1 is booked as m1 (rival places), then the pits, then the seam ends', JSON.stringify(x));
  ok(t.whenOk(null, {m1: {px: 1}, rm1: {vela: [3, 3]}, mahead: 'vela', contact: 'vela', holeshot: true}) && !t.whenOk(null, {raced: true}), 'between the motos the story reads moto 1 only (m1, rm1, mahead, contact, holeshot)');
  ok(s.cash - c0 === Math.round(500 * .85), 'a moto won pays rules.purse.motoWin, less Rory\'s share', String(s.cash - c0));
  seam('press', 6, 'e'); const sc = U.run();
  ok(/Vela takes the first question/.test(sc) && /Moto 1: you 1st/.test(sc), 'the press scrum plays the scrum seam lines and reads moto 1', sc.slice(0, 300));
  s.pp.vela.st = 2; s.pp.vela.sp = 60; s.hung = 0;
  seam('morning', 7, 'm'); const lk = U.run([/^For luck/]);
  ok(/For luck\?/.test(lk) && x.luckk === 'vela' && t.whenOk(null, {luckk: 'vela'}), 'race morning: the kiss for luck from the luck seam line, luckk recorded', lk.slice(0, 200) + ' ' + x.luckk);
  const g0 = k5.rvOf('vela').g;
  seam('moto2', 7, 'a'); const post = U.run();
  ok(x.done && x.band === 'win' && x.p === 1 && x.purse === 6000 && x.rv.vela === 2 && t.whenOk(null, {res: {band: 'win'}, ahead: 'vela', rr: ['you', 'vela'], raced: true}),
    'moto 2 closes the weekend: band win, the purse from the table, the rivals\' places (ahead, rr)', JSON.stringify(x));
  ok(/Champagne/.test(post) && /Ask me about the water/.test(post) && /standings/i.test(post) && x.postd, 'then Champagne, the press conference (seam press lines) and the standings card', post.slice(0, 400));
  ok(x.mpass === 2 && s.tab.pos === 1 && s.tab.wins === 1 && s.tab.lastBand === 'win' && s.tab.rows.length === 12, 'res.mpass, and S.tab from the weekend\'s standings', JSON.stringify(s.tab).slice(0, 200));
  ok(k5.rvOf('vela').h2h[0] >= 1 && k5.rvOf('vela').g >= g0, 'the rival\'s head to head and grudge move from the reports', JSON.stringify(k5.rvOf('vela')));
  ok(s.wear >= 16, 'story wear +8 a moto', String(s.wear));
  const cash1 = s.cash; weekendHook();
  ok(s.cash - cash1 >= Math.round(6000 * .85), 'the weekend\'s booking (fame.js) pays the purse race.js left on res', String(s.cash - cash1));
}

// ---------- mid-pack, with a bet judged both ways ----------
{
  fresh(); const s = S(); s.dirty = 20000;
  t.fxDo(null, {bet: {stake: 5000, on: 'top3'}}); t.fxDo(null, {bet: {stake: 5000, on: 'win'}});
  B.PLAN = [{p: 6, vela: 2}, {p: 7, vela: 1}];
  seam('moto1', 6, 'a'); U.run(); seam('moto2', 7, 'a'); U.run();
  const x = s.res.R1;
  ok(x.done && x.band === 'pts' && x.p >= 4 && x.p <= 8 && t.whenOk(null, {behind: 'vela', rr: ['vela', 'you']}) && x.purse === [6000, 4200, 3200, 2400, 1900, 1600, 1300, 1100][x.p - 1],
    'mid-pack: band pts, behind the rival, the purse by place', JSON.stringify(x));
  weekendHook();
  ok(s.bets.every(b => b.won === 0), 'bets on a top three and a win lose on a mid-pack weekend', JSON.stringify(s.bets));
  fresh(); s.dirty = 10000; t.fxDo(null, {bet: {stake: 5000, on: 'top3'}});
  B.PLAN = [{p: 2}, {p: 2}]; seam('moto1', 6, 'a'); U.run(); seam('moto2', 7, 'a'); U.run(); const d0 = s.dirty; weekendHook();
  ok(s.res.R1.band === 'pod' && s.bets[0].won === 1 && s.dirty > d0, 'a top-three bet pays on a podium', JSON.stringify(s.bets[0]));
}

// ---------- a DNF, with a hard crash ----------
{
  fresh(); const s = S();
  B.PLAN = [{p: 4}, {retired: true, crash: true, resc: 2}];
  seam('moto1', 6, 'a'); U.run(); seam('moto2', 7, 'a'); const seen = U.run();
  const x = s.res.R1;
  ok(x.done && x.band === 'dnf' && x.purse === 0 && x.crash && t.whenOk(null, {res: {band: 'dnf', crash: true}}), 'retired in moto 2: band dnf, no purse, the crash kept', JSON.stringify(x));
  ok(/med tent/i.test(seen) && Object.keys(s.bt).some(k => /R1\|7\|e/.test(k)), 'a hard crash plays the med tent in place of the town\'s resolution', seen.slice(-300));
}

// ---------- a forfeit from the pits, and a quit ----------
{
  fresh(); const s = S();
  B.PLAN = [{p: 3, vela: 5}];
  seam('moto1', 6, 'a'); U.toEnd(); U.choose(/To the line/);
  t.fxDo(null, {forfeit: true}); U.run();
  const x = s.res.R1;
  ok(B.calls.some(c => c[0] === 'forfeit') && x.done && x.forfeit && x.band !== 'dnf' && x.p > 0, 'fx forfeit in the pits gives moto 2 up through HS.forfeit; the weekend is scored from moto 1', JSON.stringify(x));
  seam('moto2', 7, 'a'); const post = U.run();
  ok(B.opens.filter(o => o.mode === 'tour').length === 1 && x.postd && !/pontoon/i.test(post), 'moto 2 is not ridden; the post-race scenes play', post.slice(0, 200));
  fresh(); B.calls = [];
  B.PLAN = [{quit: true}];
  seam('moto1', 6, 'a'); U.choose(/To the line/);
  ok(/without racing/.test(U.toEnd()) && U.labels().includes('Back to the line'), 'leaving the pits without racing books nothing: back to the line, or give it up', U.body());
  U.choose(/Give the moto up/); U.run();
  ok(B.calls.some(c => c[0] === 'forfeit') && s.res.R1.pm === 1 && s.res.R1.mo[0].out, 'giving it up is a forfeit (a quit counts as losing the moto)', JSON.stringify(s.res.R1));
}

// ---------- the throw band, both ways ----------
{
  fresh(); const s = S(); s.dirty = 0; s.debt.boyd = 0;
  t.fxDo(null, {band: {lo: 5, hi: 8, moto: 2, fee: 10000}});
  B.PLAN = [{p: 3}, {p: 6, verdict: 'ok'}];
  seam('moto1', 6, 'a'); U.run();
  ok(!B.opens[0].band && !s.band.verdict, 'the band is not on moto 1');
  seam('moto2', 7, 'a'); U.run();
  ok(B.opens[1].band && B.opens[1].band.lo === 5 && B.opens[1].band.moto === 2 && s.band.verdict === 'ok' && s.dirty === 10000 && t.whenOk(null, {throw: 'ok'}),
    'the band goes to moto 2\'s open, and the report\'s clean verdict pays the fee', JSON.stringify(s.band) + ' ' + s.dirty);
  fresh(); s.band = null; t.fxDo(null, {band: {lo: 5, hi: 8, moto: 2, fee: 10000}});
  B.PLAN = [{p: 3}, {p: 2}];                      // no verdict from the racing: judged from the places
  seam('moto1', 6, 'a'); U.run(); seam('moto2', 7, 'a'); U.run();
  ok(s.band.verdict === 'outside' && s.debt.boyd === 15000, 'outside the band (judged from the places when the report has no verdict): 1.5 × the fee to Boyd', JSON.stringify(s.band));
  s.debt.boyd = 0; s.band = null;
}

// ---------- a ride's win and lose branches ----------
{
  quiet(); const s = S();
  const beat = {id: 'k5_duel', k: 'tavi', scene: [{bg: 'quay', who: [], cap: 'Tavi points at the water.'}],
    ch: [{t: 'Race him', fx: {ride: {mode: 'duel', vs: 'tavi'}, flag: 'k5_raced'}, win: {fx: {flag: 'k5_won'}, then: [{bg: 'quay', cap: 'Tavi shakes your hand.'}]}, lose: {fx: {flag: 'k5_lost'}}}]};
  t.LN.tavi.beats.push(beat); t.packAdd('kel', t.PK.kel);
  B.PLAN = [{win: true}]; B.opens = [];
  t.playBeat('k5_duel', {done: () => {}}); const won = U.run();
  ok(B.opens[0].mode === 'duel' && B.opens[0].guest && t.whenOk(null, {flag: ['k5_raced', 'k5_won']}) && !t.whenOk(null, {flag: 'k5_lost'}) && /shakes your hand/.test(won),
    'a duel won takes the win branch, then panels included; a town hero rides their guest ski', JSON.stringify(B.opens[0]));
  delete s.bt.k5_duel; delete s.f.k5_won; B.PLAN = [{quit: true}];
  t.playBeat('k5_duel', {done: () => {}}); U.run();
  ok(t.whenOk(null, {flag: 'k5_lost'}) && !t.whenOk(null, {flag: 'k5_won'}), 'a quit duel takes the lose branch');
}

// ---------- the between and pre beats, the hangover ----------
{
  fresh(); const s = S();
  t.LN.tavi.beats.push({id: 'k5_btw', k: 'tavi', ev: 'between', leg: 'R1', wd: 6, scene: [{bg: 'quay', cap: 'Tavi at the trailer.'}]},
    {id: 'k5_pre6', k: 'tavi', ev: 'pre', leg: 'R1', wd: 6, scene: [{bg: 'quay', cap: 'The pre6 panel.'}]},
    {id: 'k5_pre7', k: 'tavi', ev: 'pre', leg: 'R1', wd: 7, scene: [{bg: 'quay', cap: 'The pre7 panel.'}]});
  t.packAdd('kel', t.PK.kel); at('R1', 6, 'm');
  seam('pre', 6, 'm'); const p6 = U.run();
  ok(/pre6/.test(p6) && !/pre7/.test(p6), 'the wd6 pre seam plays ev "pre" beats for wd 6, not wd 7', p6);
  at('R1', 6, 'a'); B.PLAN = [{p: 5}];
  seam('moto1', 6, 'a'); const b = U.run();
  ok(/Tavi at the trailer/.test(b) && s.bt.k5_btw, 'the pits after moto 1 play the ev "between" beat due here', b.slice(-300));
  at('R1', 7, 'm'); s.en = 80; s.hung = 1;
  t.DAY_HOOKS.find(h => h.name === 'hung').f();
  const ef = k5.edgeFor('tour', 2);
  ok(s.en === 70 && ef.lines.some(l => /Hungover/.test(l[0]) && l[1] === 'turn' && l[2] === -0.01), 'a hangover: energy −10 the morning after, turning −0.01 on the edge sheet', JSON.stringify(ef.lines));
  s.pp.vela.st = 2; s.pp.vela.sp = 60;
  seam('morning', 7, 'm'); const mo = U.run();
  ok(/pre7/.test(mo) && /Hungover/.test(mo) && !/For luck\?/.test(mo), 'race morning plays the wd 7 pre beat; hungover, no kiss for luck', mo);
  s.hung = 0;
}

// ---------- the one cap, and its mode ----------
{
  quiet(); const s = S(), origMode = t.T().rules.capMode; at('R1', 6, 'a'); s.edge = [{src: '', leg: 'R1', top: 0.02}, {src: '', leg: 'R1', turn: 0.02}]; s.parts = [];
  t.T().rules.capMode = 'sum';
  const a = k5.edgeFor('tour', 1);
  ok(Math.abs(Math.abs(a.edge.top) + Math.abs(a.edge.turn) + Math.abs(a.edge.launch) - 0.02) < 1e-6 && a.scaled, 'capMode sum: the three axes scaled down together to 0.02', JSON.stringify(a.edge));
  t.T().rules.capMode = 'axis';
  const b = k5.edgeFor('tour', 1);
  ok(b.edge.top === 0.02 && b.edge.turn === 0.02, 'capMode axis: each axis held on its own', JSON.stringify(b.edge));
  B.calls = []; k5.reset(); fresh(); B.PLAN = [{p: 5}]; seam('moto1', 6, 'a'); U.run();
  ok(B.calls.some(c => c[0] === 'city' && c[1] === true && c[2] && c[2].capMode === 'axis'), 'a capMode other than sum goes to the racing through HS.city', JSON.stringify(B.calls));
  t.T().rules.capMode = origMode; s.edge = [];
}

// ---------- a page killed mid-moto, and between the flag and done ----------
{
  fresh(); const s = S();
  B.PLAN = [{p: 5, kill: true}];
  seam('moto1', 6, 'a'); U.choose(/To the line/);
  ok(k5.K5().live && k5.K5().live.kind === 'tour' && B.live, 'a moto under way is marked in the save and in the racing (info().live)');
  // The reload: the seam plays again from the start.
  w.document.getElementById('tour').hidden = false;
  B.PLAN = [{p: 4}];
  seam('moto1', 6, 'a'); const r1 = U.title() + ' ' + U.toEnd();
  ok(/interrupted\. Back to the grid/.test(r1) && s.irq === 1, 'after a page killed mid-moto: "The race was interrupted. Back to the grid." and S.irq', r1);
  U.run();
  ok(s.res.R1.pm === 1 && s.res.R1.m1.p === 4, 'the moto is raced again from the grid and booked once', JSON.stringify(s.res.R1));
  fresh(); B.PLAN = [{p: 2, flagOnly: true}];
  seam('moto1', 6, 'a'); U.choose(/To the line/);
  w.document.getElementById('tour').hidden = false; k5.K5().live = null;
  seam('moto1', 6, 'a'); const r2 = U.run();
  ok(s.res.R1.m1 && s.res.R1.m1.p === 2 && /The pits/.test(r2) && !/pontoon/i.test(r2), 'a page killed between the flag and done: HS.report books moto 1 and the seam goes on to the pits', r2.slice(0, 200));
}

// ---------- Havasu: the Crown, the wind, Plate One ----------
{
  quiet(); const s = S(); B.fresh(); B.stop = 8; B.PLAN = []; s.band = null;
  at('R9', 4, 'a');
  B.PLAN = [{p: 2, vela: 1}, {p: 1, vela: 3}];
  seam('crown', 4, 'a'); const cr = U.run();
  const x = s.res.R9;
  ok(x.cm === 2 && x.crown && x.crown.you >= 1 && x.crown.vela >= 1 && /Desert Crown/.test(cr) && t.whenOk(null, {crownp: {vela: 3}}), 'Thursday\'s two Crown motos fill res.R9.crown from the moto reports\' crownPts (crownp)', JSON.stringify(x.crown));
  ok(!x.m1 && !x.pm, 'the Crown motos are not moto 1');
  t.fxDo(null, {flag: 'hav_wind_known'});
  ok(k5.edgeFor('tour', 2).lines.some(l => /wind/.test(l[0]) && l[2] === 0.005) && !k5.edgeFor('tour', 1).lines.some(l => /wind/.test(l[0])), 'hav_wind_known: +0.005 in moto 4 only');
  at('R9', 6, 'm'); B.PLAN = [{p: 1, vela: 2}];
  seam('moto3', 6, 'm'); U.run();
  ok(x.m1 && x.m1.p === 1 && t.whenOk(null, {m1: {px: 1}}), 'moto 3 is the first moto for points (m1)');
  at('R9', 7, 'a'); B.PLAN = [{p: 1, vela: 2}];
  seam('moto4', 7, 'a'); const post = U.run();
  ok(x.done && x.crownw === 'win' && t.whenOk(null, {crown: 'win'}) && x.plate && x.purse > 6000, 'moto 4 closes Havasu: the Desert Crown (crown), Plate One (plate), the crown and season prizes', JSON.stringify(x));
  ok(/Desert Crown/.test(post), 'the standings card names the Desert Crown and Plate One', post.slice(-400));
}

// ---------- a season left behind is caught up; skip ----------
{
  quiet(); const s = S(); B.fresh(); B.calls = []; delete s.res.R1; delete s.res.R9;
  at('L2', 2, 'm'); k5.sync();
  ok(B.calls.filter(c => c[0] === 'skip').length === 8 && B.stop === 8 && s.res.R1 && s.res.R1.done && s.res.R1.skipped, 'a leg left without its weekend: the racing is skipped up to the next race leg, and R1 reads skipped', `${B.stop} ${JSON.stringify(s.res.R1)}`);
  B.fresh(); B.calls = []; fresh(); t.fxDo(null, {skip: 1});
  ok(B.calls.some(c => c[0] === 'skip') && s.res.R1.done && s.res.R1.band === 'dnf', 'fx skip on a race leg books the round through HS.skip: a DNF', JSON.stringify(s.res.R1));
}

// ---------- without the bridge: rolled results ----------
{
  fresh(); const s = S(); const rep0 = w.HS.report; delete w.HS.report; RAND = 0.1;
  seam('moto1', 6, 'a'); U.run(); seam('moto2', 7, 'a'); U.run();
  ok(s.res.R1.done && s.res.R1.p && k5.bandOf(s.res.R1.p) === s.res.R1.band && s.res.R1.mo.length === 2, 'without HS.report the motos are rolled and the weekend still books', JSON.stringify(s.res.R1));
  w.HS.report = rep0; RAND = 0.42;
}

ok(!errors.length, 'no page errors', errors.join(' | '));
rmSync(TMP, {recursive: true, force: true});
console.log(`${n - fails}/${n} passed`);
process.exit(fails ? 1 : 0);
