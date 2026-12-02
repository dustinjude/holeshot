// Plays the pro season through window.HS in a phone-sized headless Chrome and checks the bridge between the story and
// the racing (docs/tour/tech.md 3.2 to 3.6, 6.2): a split weekend and its reports, retiring, skipping and forfeiting,
// Cayman's one moto and Havasu's Crown motos, reports after a reload, the one cap on edge and form, free play's saved
// keys untouched, the player's racer and a livery, countback, and Auto pace standing still after a thrown, forfeited or
// retired weekend. Races are driven with the test hooks (window.__hs), so slow software frames decide nothing.
//   npm run test:bridge
// CHROME=/path/to/chrome uses an installed Chrome. SMOKE_PORT=8791 serves on another port. SMOKE_DIR=some/folder skips
// the build and tests that folder instead of a fresh dist-test/.
import {chromium} from 'playwright';
import {execFileSync} from 'node:child_process';
import {join, dirname, relative, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {serve} from '../serve.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.SMOKE_PORT) || 8766;
let dir = 'dist-test';
if (process.env.SMOKE_DIR) dir = relative(ROOT, resolve(process.env.SMOKE_DIR));
else execFileSync(process.execPath, [join(ROOT, 'build.mjs'), '--test'], {stdio: 'inherit'});
const server = await serve(dir, PORT);
const browser = await chromium.launch({
  executablePath: process.env.CHROME || undefined,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])],
});
const fail = [], T0 = Date.now();
let passed = 0;
const log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1).padStart(6) + 's', ...a);
const check = (ok, msg, got) => { if (ok) passed++; else { fail.push(msg + (got === undefined ? '' : ': ' + (typeof got === 'string' ? got : JSON.stringify(got)))); log('FAIL', fail.at(-1)); } return !!ok; };
const step = async (name, fn, limit = 300000) => {
  log('--', name);
  let timer;
  try {
    await Promise.race([fn(), new Promise((_, no) => { timer = setTimeout(() => no(new Error('took longer than ' + limit / 1000 + ' s')), limit); })]);
  } catch (e) { check(false, name + ': ' + String(e.message).split('\n')[0]); }
  finally { clearTimeout(timer); }
};
const PTS = [25, 20, 16, 13, 11, 9, 7, 5, 4, 3, 2, 1], SUM = PTS.reduce((a, b) => a + b, 0);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// free play's saved keys (tech.md 0.2): everything under holeshot. that is not the pro season's
const FREE = () => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('holeshot.') && !k.startsWith('holeshot.pro.')) o[k] = localStorage.getItem(k); } return o; };

try {
  const page = await browser.newPage({viewport: {width: 440, height: 956}, deviceScaleFactor: 3, hasTouch: true, isMobile: true});
  page.setDefaultTimeout(60000);
  page.on('pageerror', e => check(false, 'page error: ' + e.message));
  const st = () => page.evaluate(() => window.__hs.state());
  const click = id => page.evaluate(id => { const b = document.getElementById(id); if (!b) throw new Error('no #' + id); b.click(); }, id);
  const run = sec => page.evaluate(sec => { window.__hs.run(sec); return window.__hs.state(); }, sec);
  const runTo = (want, chunk = 10, max = 60) => page.evaluate(([want, chunk, max]) => {
    for (let i = 0; i < max && window.__hs.state().mode !== want; i++) window.__hs.run(chunk);
    return window.__hs.state();
  }, [want, chunk, max]);
  const peek = () => page.evaluate(() => window.HS._peek());
  const got = () => page.evaluate(() => JSON.parse(JSON.stringify(window.__b)));
  const clr = () => page.evaluate(() => { window.__b.motos = []; window.__b.done = []; window.__b.exits = 0; });
  const dom = () => page.evaluate(() => {
    const $ = id => document.getElementById(id);
    return {place: $('place').textContent, eye: $('resEyebrow').textContent, rows: $('board').children.length, result: !$('result').hidden, again: $('again').textContent,
      posN: $('posN').textContent, board: [...$('board').children].map(li => li.textContent), start: !$('start').hidden, startEye: $('startEyebrow').textContent,
      tabs: !$('tabR').parentElement.hidden, lv: !$('lvRow').parentElement.hidden, go: $('go').textContent};
  });
  // The page as the story would hold it: the story layer hidden, HS on in pro, and every callback written down in window.__b.
  const boot = async (fresh = true) => {
    await page.goto(`http://localhost:${PORT}/`);
    await page.waitForFunction(() => window.__hs && window.__hs.state() && window.HS && window.CITY, null, {timeout: 30000});
    await page.evaluate(fresh => {
      const t = document.getElementById('tour'); if (t) t.hidden = true;
      window.__cash = 500;
      window.HS.wallet(() => window.__cash, v => { window.__cash = v; });
      window.HS.city(true, {pro: true, prefix: 'pro.', me: 9, back: 'Back to the tour'});
      if (fresh) window.HS.resetAll();
      window.__b = {motos: [], done: [], exits: 0};
      window.__open = c => window.HS.open(Object.assign({moto: r => window.__b.motos.push(r), done: r => window.__b.done.push(r), exit: () => { window.__b.exits++; }}, c));
    }, fresh);
  };
  // from the pits to a started race, the player's ski on autopilot
  const toRace = async () => {
    await click('go');
    const s = await runTo('race', 1, 12);
    await page.evaluate(() => window.__hs.auto());
    return s;
  };
  const retire = async () => { await toRace(); await run(3); await click('toSetup'); };
  // k: the autopilot's skill, for a ride that has to finish down the order (SLOW); left out, it rides to win
  const SLOW = .45;
  const ride = async k => { await toRace(); if (k) await page.evaluate(k => window.__hs.auto(k), k); const s = await runTo('done', 10, 120); await run(5); return s; };

  // ---------- free play's keys, before ----------
  let freeBefore = null;
  await step('free play first: its keys are written by free play alone', async () => {
    await page.goto(`http://localhost:${PORT}/`);
    await page.waitForFunction(() => window.__hs && window.__hs.state() && window.CITY, null, {timeout: 30000});
    await page.evaluate(() => { localStorage.clear(); });
    await page.reload();
    await page.waitForFunction(() => window.__hs && window.__hs.state() && window.CITY, null, {timeout: 30000});
    await page.evaluate(() => window.CITY.leave());
    // some settings, a picked course and a short race, so that every kind of free-play key exists
    await click('tabH'); await click('mctrlslide'); await click('rv1'); await click('tabS'); await click('optS3');
    await click('go'); await runTo('race', 1, 12); await page.evaluate(() => window.__hs.auto());
    const s = await runTo('done', 10, 80); await run(5);
    check(s.mode === 'done', 'the free race did not finish', s.mode);
    await click('swap'); await click('modeT'); await click('modeS');
    freeBefore = await page.evaluate(FREE);
    log('free keys', Object.keys(freeBefore).join(' '));
    check(Object.keys(freeBefore).length >= 5, 'free play wrote few keys', Object.keys(freeBefore));
    check(!Object.keys(await page.evaluate(() => ({...localStorage}))).some(k => k.startsWith('holeshot.pro.')), 'a pro key exists before any pro session');
  });

  // ---------- (1) a full weekend ----------
  let pace0 = null;
  await step('(1) a split weekend: moto 1, the pits, moto 2 in moto 1\'s order, the weekend report', async () => {
    await boot();
    // (10) Auto pace is seeded off its default, and moto 2 is ridden slowly, so that the pace has to move after this
    // ordinary weekend and would move after the banded, retired and forfeited ones below if they let it
    await page.evaluate(() => localStorage.setItem('holeshot.pro.o8.pace', '0.620'));
    await boot(false);
    const I0 = await page.evaluate(() => window.HS.info());
    pace0 = I0.pace;
    check(pace0 === .62, '(10) the seeded pro.o8.pace was not read', pace0);
    check(I0.stop === 0 && I0.m === 0 && I0.total === 9 && I0.motos === 2 && !I0.done, 'a fresh season does not start at stop 0', I0);
    const cal = await page.evaluate(() => window.HS.calendar());
    check(cal.length === 9 && cal[2].motos === 1 && cal[8].crown === 2 && cal[0].site === 'harbour', 'the calendar is not the season', cal.map(c => c.site + ':' + c.motos));
    const riders = await page.evaluate(() => window.HS.riders());
    check(riders.length === 12 && riders[9].me && riders[9].full === 'Dustin Charrier' && riders[9].num === 40 && !riders[9].real && riders[10].rival && riders[0].real, 'the riders are not the twelve', riders.map(r => r.id));
    check(await page.evaluate(() => window.__open({mode: 'garage'})) === false, 'the garage opened in pro');
    check(await page.evaluate(() => window.__open({mode: 'tour', strip: 'Pearl Cup · Moto 1', mark: ['camille', 'nico']})) === true, 'HS.open did not open moto 1');
    let d = await dom(), p = await peek(), s = await st();
    check(d.start && !d.tabs && !d.lv, 'the pro pits still show the racer tabs or the rival levels', d);
    check(/Pearl Cup/.test(d.startEye) && /12 riders/.test(d.startEye), 'the pits do not name the moto and its twelve riders', d.startEye);
    check(s.gmode === 'pro' && s.site === 'harbour' && s.laps === 4 && !s.cityOn, 'moto 1 is not Doha Harbour over 4 laps', s);
    check(p.skis.length === 12 && p.purse === 0 && p.chop === .6, 'not twelve skis, no purse and Doha\'s chop', {n: p.skis.length, purse: p.purse, chop: p.chop});
    check(p.skis.find(k => k.ri === 11).fear && p.skis.find(k => k.ri === 11).form.turn === -.02, 'Nico\'s fear is not on in Doha\'s chop', p.skis.find(k => k.ri === 11).form);
    check(d.posN === '/12', '#posN does not show /12', d.posN);
    const grid1 = p.skis.map(k => k.ri);
    s = await ride();
    if (!check(s.mode === 'done' && s.lap === s.laps, 'moto 1 did not finish', s.mode)) return;
    let b = await got(); d = await dom();
    check(b.motos.length === 1 && b.done.length === 0 && b.exits === 0, 'after moto 1: one moto report, no weekend report, no exit yet', {motos: b.motos.length, done: b.done.length, exits: b.exits});
    const m1 = b.motos[0];
    log('moto 1', JSON.stringify({ord: m1.ord, place: m1.me.place, holeshot: m1.holeshot, passes: m1.passes.length, inc: m1.inc.length, changes: m1.changes}));
    for (const k of ['seq', 'kind', 'stop', 'm', 'site', 'cond', 'pace', 'nopts', 'grid', 'ord', 'rows', 'holeshot', 't1', 'fast', 'leaders', 'changes', 'passes', 'inc', 'me', 'rivals', 'wk'])
      check(k in m1, 'the moto report has no ' + k);
    check(m1.kind === 'moto' && m1.stop === 0 && m1.m === 0 && m1.seq === 1 && m1.site === 'harbour' && m1.nopts === false, 'moto 1\'s report is not stop 0 moto 0 seq 1', {k: m1.kind, stop: m1.stop, m: m1.m, seq: m1.seq});
    check(m1.ord.length === 12 && new Set(m1.ord).size === 12 && m1.rows.length === 12 && same(m1.rows.map(r => r.ri), m1.ord), 'the report\'s order and rows are not the twelve', m1.ord);
    check(same(m1.grid, grid1), 'the report\'s grid is not the grid that lined up', {grid: m1.grid, grid1});
    check(m1.ord.includes(m1.holeshot) && m1.t1.length === 4 && m1.t1[0] === m1.holeshot, 'the holeshot is not in the field', {h: m1.holeshot, t1: m1.t1});
    check(m1.fast && m1.ord.includes(m1.fast.ri) && m1.fast.t > 20, 'no fastest lap', m1.fast);
    check(m1.leaders.length === 4 && m1.leaders[3] === m1.ord[0], 'the leader at the last lap is not the winner', {l: m1.leaders, w: m1.ord[0]});
    check(m1.me.place === m1.ord.indexOf(9) + 1 && m1.me.grid === grid1.indexOf(9) + 1 && m1.me.gained === m1.me.grid - m1.me.place, 'the player\'s place, grid and places gained disagree', m1.me);
    check(m1.rivals.camille && m1.rivals.nico && m1.rivals.nico.place === m1.ord.indexOf(11) + 1 && m1.rivals.camille.ahead === (m1.ord.indexOf(10) < m1.ord.indexOf(9)), 'the rivals\' places disagree with the order', m1.rivals);
    check(m1.ord.every((ri, i) => m1.wk[ri] === PTS[i]), 'moto 1\'s points are not PRO_PTS', m1.wk);
    // passes against order changes: with nobody out, a rider who finished ahead of where they started passed somebody
    if (m1.passes.length || m1.changes) {
      const net = {}; for (const q of m1.passes) { net[q.by] = (net[q.by] || 0) + 1; net[q.on] = (net[q.on] || 0) - 1; }
      const bad = m1.ord.filter((ri, i) => m1.passes.length < 60 && (net[ri] || 0) !== m1.grid.indexOf(ri) - i);
      check(m1.passes.every(q => m1.ord.includes(q.by) && m1.ord.includes(q.on) && q.by !== q.on), 'a pass names a rider outside the field');
      check(m1.passes.length >= 60 || bad.length <= 2, 'passes do not add up to the places gained and lost', {bad, n: m1.passes.length});
    }
    check(d.result && d.rows === 12 && d.again === 'To the pits', 'the plate after moto 1 is not 12 rows and "To the pits"', {rows: d.rows, again: d.again});
    check(d.board.some(t => /Dustin Charrier \(you\)#40/.test(t) && !/You/.test(t)) && d.board.some(t => /Camille RouxNorthwake/.test(t)) && d.board.some(t => /Vanjae Ramgeet#116/.test(t)) && !d.board.some(t => /Sea-Doo|Yamaha|Kawasaki/.test(t)),
      'the board does not show the player as their name with (you) once and their number, and the team or the number in place of the craft', d.board.slice(0, 4));
    await page.screenshot({path: join(ROOT, 'tests', 'out', 'bridge-moto1.png')});
    let I = await page.evaluate(() => window.HS.info());
    check(I.stop === 0 && I.m === 1 && I.mid && I.seq === 1 && !I.live, 'the season is not mid-weekend after moto 1', I);
    await click('again');
    b = await got(); s = await st();
    check(b.exits === 1 && s.cityOn && s.mode === 'idle', '"To the pits" did not hand the screen back once', {exits: b.exits, cityOn: s.cityOn});
    // moto 2
    check(await page.evaluate(() => window.__open({mode: 'tour'})) === true, 'HS.open did not open moto 2');
    p = await peek();
    const g2 = p.skis.slice().sort((a, c) => c.idx - a.idx || 0).map(k => k.ri);
    check(same(p.skis.map(k => k.ri), m1.ord), 'moto 2 is not gridded in moto 1\'s order', {grid: p.skis.map(k => k.ri), ord: m1.ord});
    check(p.skis[0].idx > p.skis[4].idx && p.skis[4].idx > p.skis[8].idx && g2.length === 12, 'the grid is not three rows of four', p.skis.map(k => k.idx));
    s = await ride(SLOW);
    if (!check(s.mode === 'done', 'moto 2 did not finish', s.mode)) return;
    b = await got(); d = await dom();
    check(b.motos.length === 2 && b.done.length === 1, 'after moto 2: two moto reports and one weekend report', {motos: b.motos.length, done: b.done.length});
    const m2 = b.motos[1], w = b.done[0];
    log('weekend', JSON.stringify({ord: w.ord, me: w.me, tie: w.tie, leader: w.leader}));
    check(m2.seq === 2 && m2.m === 1 && w.seq === 3 && w.kind === 'weekend' && w.stop === 0 && same(w.motos, [1, 2]), 'the seq numbers are not 1, 2, 3', {m2: m2.seq, w: w.seq, motos: w.motos});
    for (const k of ['ord', 'p1', 'p2', 'wk', 'series', 'paid', 'tie', 'standings', 'leader', 'gap', 'alive', 'final', 'champ', 'skipped', 'retired', 'forfeit', 'band', 'motos'])
      check(k in w, 'the weekend report has no ' + k);
    check(w.wk.reduce((a, c) => a + c, 0) === 2 * SUM && m1.ord.every((ri, i) => w.wk[ri] === PTS[i] + PTS[m2.ord.indexOf(ri)]), 'the weekend\'s moto points are not the two motos\' PRO_PTS added up', w.wk);
    check(w.ord.every((ri, i) => w.paid[ri] === PTS[i] && w.series[ri] === PTS[i]) && w.paid.reduce((a, c) => a + c, 0) === SUM, 'the series points are not PRO_PTS by weekend overall', w.paid);
    check(w.ord.every((ri, i) => i === 0 || w.wk[w.ord[i - 1]] > w.wk[ri] || (w.wk[w.ord[i - 1]] === w.wk[ri] && m2.ord.indexOf(w.ord[i - 1]) < m2.ord.indexOf(ri))), 'the overall is not by points with ties to the better moto 2', w.ord);
    check(w.p1[9] === m1.me.place && w.p2[9] === m2.me.place && !w.final && !w.skipped && !w.retired && !w.forfeit, 'the weekend report\'s places or flags are wrong', {p1: w.p1[9], p2: w.p2[9]});
    check(d.again === 'To the podium' && d.rows === 12, 'the plate after moto 2 is not "To the podium"', d.again);
    check(!(await page.evaluate(() => !document.getElementById('podBtn').hidden || !document.getElementById('cer').hidden)), 'a racing-side ceremony is offered in pro');
    await click('again');
    b = await got(); s = await st();
    check(b.exits === 2 && s.cityOn, '"To the podium" did not hand the screen back');
    I = await page.evaluate(() => window.HS.info());
    const S = await page.evaluate(() => window.HS.standings());
    check(I.stop === 1 && I.m === 0 && !I.mid && I.seq === 3 && I.pts === w.series[9] && I.pos === w.ord.indexOf(9) + 1, 'the season did not move on to stop 1', I);
    check(S.length === 12 && same(S.map(r => r.ri), w.ord) && S[0].wins === 1 && S[0].gap === 0 && S.every(r => r.alive) && S.find(r => r.me).full === 'Dustin Charrier', 'the standings are not the weekend overall', S.map(r => r.ri));
    const wk = await page.evaluate(() => window.HS.weekends());
    check(wk.length === 1 && wk[0].place === w.ord.indexOf(9) + 1 && same(wk[0].m, [m1.me.place, m2.me.place]), 'weekends() does not hold the weekend', wk);
    check((await page.evaluate(() => window.__cash)) === 500, 'the racing paid a purse in pro');
    // Auto moves once, after the last moto, by the place and margin of that moto (today's rule until RA-12 lands)
    check(m2.me.place > 3, '(10) the slow ride did not finish outside the top three, so the pace checks prove nothing', m2.me.place);
    check(I.pace < pace0, '(10) Auto pace did not ease after an ordinary weekend finishing ' + m2.me.place + ' in moto 2', {before: pace0, after: I.pace});
    pace0 = Math.round(I.pace * 1000) / 1000;      // as it is saved, and so as a reload reads it
  }, 600000);

  // ---------- (5) a reload between the flag and done ----------
  await step('(5) the reports come back after a reload', async () => {
    await boot(false);
    const r = await page.evaluate(() => ({all: window.HS.report(0), late: window.HS.report(2), none: window.HS.report(3), info: window.HS.info()}));
    check(same(r.all.map(x => x.seq), [1, 2, 3]) && same(r.all.map(x => x.kind), ['moto', 'moto', 'weekend']), 'report(0) after a reload is not the three reports', r.all.map(x => x.seq + x.kind));
    check(r.late.length === 1 && r.late[0].kind === 'weekend' && r.none.length === 0, 'report(since) does not filter by seq', {late: r.late.length, none: r.none.length});
    check(r.info.stop === 1 && r.info.seq === 3 && r.info.pace === pace0, 'the season did not survive the reload', r.info);
    // a page killed mid-moto: the save says a moto was under way, and nothing was booked
    await page.evaluate(() => window.__open({mode: 'tour'}));
    await toRace(); await run(5);
    await boot(false);
    const I = await page.evaluate(() => window.HS.info());
    check(I.live && I.live.stop === 1 && I.live.m === 0 && I.m === 0 && I.seq === 3, 'a moto killed mid-race is not marked live and unbooked', I);
  });

  // ---------- (2) retiring ----------
  await step('(2) retire in moto 1 and moto 2 still runs; retire in moto 2 closes the weekend', async () => {
    await page.evaluate(() => window.__open({mode: 'tour'}));
    const s0 = await st();
    check(s0.site === 'jomtien', 'stop 1 is not Jomtien', s0.site);
    await retire();
    let b = await got(), s = await st(), I = await page.evaluate(() => window.HS.info());
    check(b.motos.length === 1 && b.done.length === 0 && b.exits === 1 && s.cityOn, 'retiring from moto 1 did not report one moto and exit', {motos: b.motos.length, done: b.done.length, exits: b.exits});
    const m1 = b.motos[0];
    check(m1.me.retired === true && m1.ord[11] === 9 && m1.wk[9] === 0 && m1.wk.reduce((a, c) => a + c, 0) === SUM - 1, 'the retired player is not last with no points', {ord: m1.ord, wk: m1.wk});
    check(I.stop === 1 && I.m === 1 && !I.live, 'moto 2 is not offered after a retirement in moto 1', I);
    await page.evaluate(() => window.__open({mode: 'tour'}));
    const p = await peek();
    check(p.skis[11].ri === 9 && same(p.skis.map(k => k.ri), m1.ord), 'after a retirement the player does not start moto 2 from the back', p.skis.map(k => k.ri));
    await retire();
    b = await got(); I = await page.evaluate(() => window.HS.info());
    check(b.motos.length === 2 && b.done.length === 1 && b.exits === 2, 'retiring from moto 2 did not close the weekend', {motos: b.motos.length, done: b.done.length});
    const w = b.done[0];
    check(w.retired === true && w.paid[9] === 0 && w.me.dns && w.ord[11] === 9 && I.stop === 2 && w.series[9] === I.pts, 'the weekend after two retirements is not closed with no points for the player', {paid: w.paid, I});
    check(I.pace === pace0, '(10) Auto pace moved after a weekend with a retirement', {before: pace0, after: I.pace});
  });

  // ---------- (4) Cayman ----------
  await step('(4) Cayman books one moto, gridded by the standings', async () => {
    await clr();
    const S = await page.evaluate(() => window.HS.standings());
    await page.evaluate(() => window.__open({mode: 'tour'}));
    const s = await st(), p = await peek(), I0 = await page.evaluate(() => window.HS.info());
    check(s.site === 'cayman' && s.laps === 1 && I0.motos === 1, 'stop 2 is not one lap of Cayman', s);
    check(same(p.skis.map(k => k.ri), S.map(r => r.ri)), 'Cayman is not gridded by the standings', {grid: p.skis.map(k => k.ri), st: S.map(r => r.ri)});
    await retire();
    const b = await got(), I = await page.evaluate(() => window.HS.info());
    check(b.motos.length === 1 && b.done.length === 1 && b.done[0].p2 === null && I.stop === 3, 'Cayman\'s one moto did not close the weekend', {motos: b.motos.length, done: b.done.length, stop: I.stop});
  });

  // ---------- (3) skip, (3a) forfeit ----------
  await step('(3) skip() returns a record; (3a) forfeit() after moto 1 closes the weekend on moto 1', async () => {
    let r = await page.evaluate(() => { const a = window.HS.info(); const w = window.HS.skip(); return {a, w, b: window.HS.info(), rep: window.HS.report(a.seq)}; });
    check(r.w && r.w.kind === 'weekend' && r.w.skipped === true && r.w.stop === 3 && r.w.paid[9] === 0 && r.w.paid.reduce((a, c) => a + c, 0) === SUM - 1, 'skip() did not return the weekend with the player out', r.w && {k: r.w.kind, s: r.w.paid});
    check(r.b.stop === 4 && r.b.m === 0 && r.rep.length === 3 && r.rep.filter(x => x.kind === 'moto').every(x => x.me.skipped && x.ord[11] === 9), 'skip() did not book both motos of the stop', {stop: r.b.stop, reps: r.rep.map(x => x.kind)});
    check(r.b.pace === pace0, 'Auto pace moved after a skipped weekend');
    // stop 4 (Olbia): moto 1 is ridden in the maestrale, then moto 2 is given up from the pits
    await clr();
    await page.evaluate(() => window.__open({mode: 'tour', cond: 'maestrale'}));
    const p = await peek();
    check(p.cond === 'maestrale' && p.chop === .8, 'the story\'s condition did not reach the course', {cond: p.cond, chop: p.chop});
    const s = await ride();
    if (!check(s.mode === 'done', 'Olbia\'s moto 1 did not finish', s.mode)) return;
    await click('again');
    let b = await got();
    const m1 = b.motos[0];
    check(m1.cond === 'maestrale' && m1.site === 'olbia', 'the moto report does not carry the condition', {cond: m1.cond, site: m1.site});
    r = await page.evaluate(() => { const f = window.HS.forfeit(); return {f, I: window.HS.info()}; });
    b = await got();
    check(Array.isArray(r.f) && r.f.length === 2 && r.f[0].kind === 'moto' && r.f[0].me.forfeit === true && r.f[0].ord[11] === 9 && r.f[1].kind === 'weekend' && r.f[1].forfeit === true,
      'forfeit() did not return the moto and the weekend', r.f && r.f.map(x => x.kind));
    const w = r.f[1];
    check(w.wk[9] === PTS[m1.me.place - 1] && w.me.m[0] === m1.me.place && w.me.out[1] === true, 'the forfeited weekend is not scored from moto 1 alone', {wk: w.wk[9], me: w.me});
    check(w.series[9] === (await page.evaluate(() => window.HS.standings().find(x => x.me).pts)) && w.paid[9] === PTS[w.ord.indexOf(9)], 'the player was not paid series points for the weekend ridden in part', {paid: w.paid[9]});
    check(b.done.length === 0 && b.motos.length === 1, 'forfeit() called a callback of the open that was over (it only returns its reports)', {done: b.done.length, motos: b.motos.length});
    check(r.I.stop === 5 && r.I.pace === pace0, '(10) Auto pace moved after a weekend with a forfeit', {stop: r.I.stop, before: pace0, after: r.I.pace});
  }, 420000);

  // ---------- (10) a throw band ----------
  await step('(10) a weekend with a throw band leaves Auto pace where it was', async () => {
    // Győr, two motos of three laps on flat water, both ridden, the first with a band
    await clr();
    await page.evaluate(() => window.__open({mode: 'tour', band: {lo: 5, hi: 8, moto: 1}}));
    let s = await ride(SLOW);
    if (!check(s.mode === 'done', 'Győr\'s moto 1 did not finish', s.mode)) return;
    let b = await got();
    check(b.motos[0].band && typeof b.motos[0].band.inBand === 'boolean' && /^(ok|obvious|outside|dx)$/.test(b.motos[0].band.verdict), 'the moto report has no throw verdict', b.motos[0].band);
    await click('again');
    await page.evaluate(() => window.__open({mode: 'tour'}));
    s = await ride(SLOW);
    b = await got();
    const I = await page.evaluate(() => window.HS.info());
    check(b.done.length === 1 && b.done[0].banded === true && I.stop === 6, 'the banded weekend did not close', {done: b.done.length, stop: I.stop});
    check(b.motos[1] && b.motos[1].me.place > 3, 'the banded weekend\'s moto 2 did not finish outside the top three, so the pace check proves nothing', b.motos[1] && b.motos[1].me.place);
    check(I.pace === pace0, 'Auto pace moved after a weekend with a throw band', {before: pace0, after: I.pace});
    await click('again');
  }, 600000);

  // ---------- (6) the one cap ----------
  await step('(6) edge and form are capped at 0.02 summed; Nico\'s fear counts inside his cap', async () => {
    const near = (a, b) => Math.abs(a - b) < 1e-9;
    await clr();
    const open = c => page.evaluate(c => { window.__open(Object.assign({mode: 'practice', site: 'lagoon', laps: 1}, c)); const p = window.HS._peek(); window.document.getElementById('toCity').click(); return p; }, c);
    let p = await open({edge: {top: .02}});
    check(near(p.edge.top, .02) && near(p.top, 1.02) && p.turn === 1 && p.launch === 1, '0.02 on one axis does not pass', p.edge);
    const base = await open({});
    check(near(p.skis[0].top / base.skis[0].top, 1.02), 'the edge does not reach the ski\'s top speed', p.skis[0].top / base.skis[0].top);
    p = await open({edge: {top: .015, turn: .015}});
    check(near(p.edge.top, .01) && near(p.edge.turn, .01) && near(p.skis[0].turn / base.skis[0].turn, 1.01), '0.015 + 0.015 is not scaled to 0.01 + 0.01', p.edge);
    p = await open({edge: {top: .05, turn: -.03, launch: .02}});
    check(near(Math.abs(p.edge.top) + Math.abs(p.edge.turn) + Math.abs(p.edge.launch), .02) && near(p.edge.top, .01) && near(p.edge.turn, -.006) && near(p.skis[0].launch / base.skis[0].launch, 1.004), 'three axes are not scaled down together', p.edge);
    // stop 6 is Toba (chop .75): Nico's fear is on, and it shares his cap with any other form
    const pk = c => page.evaluate(c => { window.__open(Object.assign({mode: 'tour'}, c)); const p = window.HS._peek(); window.document.getElementById('toCity').click(); return p; }, c);
    p = await pk({form: {nico: {top: .02}, camille: {top: .03, turn: .03}, 0: {launch: -.05}}});
    const nico = p.skis.find(k => k.ri === 11), cam = p.skis.find(k => k.ri === 10), van = p.skis.find(k => k.ri === 0);
    check(p.site === 'toba' && nico.fear && near(nico.form.top, .01) && near(nico.form.turn, -.01), 'Nico\'s fear is not counted inside his cap', nico.form);
    check(near(cam.form.top, .01) && near(cam.form.turn, .01) && near(van.form.launch, -.02), 'a rival\'s form is not capped', {cam: cam.form, van: van.form});
    p = await pk({fear: {nico: false}});
    const n2 = p.skis.find(k => k.ri === 11);
    check(!n2.fear && n2.form.turn === 0 && n2.stab > nico.stab, 'fear:{nico:false} does not cancel the fear', n2.form);
    p = await pk({aggr: {nico: .2}, cond: 'am'});
    check(p.skis.find(k => k.ri === 11).aggr === .2 && p.cond === 'am' && p.chop === .45 && !p.skis.find(k => k.ri === 11).fear, 'aggr or the calm-morning variant did not reach the grid', {cond: p.cond, chop: p.chop});
    const b = await got();
    check(b.motos.length === 0 && b.done.length === 0 && (await page.evaluate(() => window.HS.info())).m === 0, 'leaving the pits without racing booked something');
  });

  // ---------- (8) the player's racer and a livery ----------
  await step('(8) ME reaches the board and the painted ski; a livery overrides it for one open', async () => {
    const bad = await page.evaluate(() => [window.HS.racer({name: 'Ana', full: 'Ana Reyes', num: 116, hull: '#112233', trim: '#ffffff'}), window.HS.racer({full: 'Ana Reyes', num: 1, hull: '#112233', trim: '#ffffff'}),
      window.HS.racer({full: 'Ana Reyes', num: 200, hull: '#112233', trim: '#ffffff'}), window.HS.racer({full: 'Ana Reyes', num: 7, hull: '#112233', trim: '#ffffff'}),
      window.HS.racer({full: 'Ana Reyes', num: 55, hull: 'red', trim: '#ffffff'}), window.HS.racer({full: '', num: 55, hull: '#112233', trim: '#ffffff'})]);
    check(bad.every(r => r.ok === false) && same(bad.map(r => r.err), ['num', 'num', 'num', 'num', 'colour', 'name']), 'a bad racer was accepted', bad);
    const dflt = await page.evaluate(() => { window.__open({mode: 'practice', site: 'lagoon', laps: 1}); const p = window.HS._peek(); document.getElementById('toCity').click(); return p; });
    check(dflt.skis[0].full === 'Dustin Charrier' && dflt.skis[0].num === 40 && dflt.skis[0].hull === '#1f5fd6' && dflt.skis[0].base === 'models/ski-miami/', 'the default racer is not Dustin #40 on the Miami ski', dflt.skis[0]);
    const ok = await page.evaluate(() => window.HS.racer({name: 'Ana', full: 'Ana Reyes', num: 55, hull: '#112233', trim: '#EEDD11', slash: '#ff0000', gear: ['#000000', '#ffffff']}));
    check(ok.ok && ok.me.num === 55 && ok.me.trim === '#eedd11' && ok.me.model === null, 'a good racer was refused', ok);
    check(JSON.parse(await page.evaluate(() => localStorage.getItem('holeshot.pro.racer'))).full === 'Ana Reyes', 'the racer is not saved under pro.racer');
    // the creation turntable: the ski in the colours being tried, the racing on screen, nothing saved by looking
    const pv = await page.evaluate(() => { const ok = window.HS.preview(true, {full: 'Try Out', num: 77, hull: '#abcdef', trim: '#123456'}); const q = window.HS._peek(), on = window.CITYON; window.HS.preview(false); return {ok, q, on, off: window.CITYON, me: window.HS.racer().me.full}; });
    check(pv.ok && pv.on === false && pv.off === true && pv.q.mode === 'idle' && pv.q.skis[0].hull === '#abcdef' && pv.q.skis[0].num === 77 && pv.me === 'Ana Reyes', 'the preview does not show the spec on the ski and leave the racer alone', {on: pv.on, off: pv.off, ski: pv.q.skis[0].hull, me: pv.me});
    await clr();
    // a duel against Nico: one lap, two skis, the player's name, number and colours on the ski and its paint key
    await page.evaluate(() => window.__open({mode: 'duel', rival: 'nico', site: 'lagoon'}));
    let p = await peek(), d = await dom();
    const me = p.skis.find(k => k.me);
    check(p.skis.length === 2 && p.laps === 1 && p.skis.some(k => k.ri === 11) && /Nico/.test(d.startEye), 'the duel is not the player and Nico over one lap', {n: p.skis.length, laps: p.laps, eye: d.startEye});
    check(me.name === 'Ana' && me.full === 'Ana Reyes' && me.num === 55 && me.hull === '#112233' && me.trim === '#eedd11' && me.slash === '#ff0000' && me.base === null, 'ME is not on the player\'s ski', me);
    check(me.key.includes('#112233') && me.key.includes('#eedd11') && me.key.includes('|55|') && me.key.includes('Ana'), 'the painted ski\'s key does not carry ME', me.key);
    const s = await ride();
    if (!check(s.mode === 'done', 'the duel did not finish', s.mode)) return;
    let b = await got(); d = await dom();
    check(b.done.length === 1 && b.done[0].kind === 'duel' && typeof b.done[0].win === 'boolean' && b.done[0].margin >= 0 && typeof b.done[0].contact === 'boolean' && b.done[0].vs === 'nico', 'the duel\'s report is not {win, margin, contact}', b.done[0]);
    check(d.rows === 2 && d.board.some(t => /Ana Reyes \(you\)#\d+/.test(t) && !/You/.test(t)) && /^(Win|Loss)$/.test(d.place), 'the duel\'s board does not show the player\'s own name', d.board);
    check((await page.evaluate(() => window.HS.info())).seq === (await page.evaluate(() => window.HS.report(0).at(-1).seq)), 'a duel took a seq');
    await click('again'); await clr();
    // the chrome wrap for one open, then ME again
    p = await page.evaluate(() => { window.__open({mode: 'run', run: {type: 'chase', site: 'lagoon', cops: 1, livery: {hull: '#c0c0c8', trim: '#101010', slash: '#18b0a0'}}}); return window.HS._peek(); });
    const w = p.skis.find(k => k.me);
    check(p.gmode === 'run' && w.hull === '#c0c0c8' && w.trim === '#101010' && w.slash === '#18b0a0' && w.num === 55 && w.name === 'Ana' && w.key.includes('#c0c0c8'), 'the livery did not paint over ME for the run', w);
    await run(4); await click('toSetup');
    b = await got();
    check(b.done.length === 1 && b.done[0].kind === 'run' && b.done[0].how === 'pinched' && b.done[0].quit === true && b.exits === 1, 'giving up a run did not report it', b.done[0]);
    p = await page.evaluate(() => { window.__open({mode: 'run', run: {type: 'drop', site: 'lagoon', cops: 1}, livery: {hull: '#0a0a0a', trim: '#0a0a0a', blank: true}}); const q = window.HS._peek(); window.__hs.run(4); document.getElementById('toSetup').click(); return q; });
    check(p.skis.find(k => k.me).blank && p.skis.find(k => k.me).num === '' && p.skis.find(k => k.me).hull === '#0a0a0a', 'blank plates did not reach the ski', p.skis.find(k => k.me));
    p = await page.evaluate(() => { window.__open({mode: 'practice', site: 'lagoon', laps: 1}); const q = window.HS._peek(); document.getElementById('toCity').click(); return q; });
    check(p.skis[0].hull === '#112233' && p.skis[0].num === 55 && !p.skis[0].blank, 'the livery outlived its open', p.skis[0]);
    // a guest on the drag strip and in a duel
    p = await page.evaluate(() => { window.__open({mode: 'drag', rival: {name: 'Hap', full: 'Hap Lindqvist', num: 12, hull: '#335544', trim: '#ffffff'}, level: 1}); const q = window.HS._peek(); const e = document.getElementById('startEyebrow').textContent; document.getElementById('toCity').click(); return {q, e}; });
    check(p.q.gmode === 'drag' && p.q.skis.length === 2 && p.q.skis[1].full === 'Hap Lindqvist' && p.q.skis[0].full === 'Ana Reyes' && /Hap/.test(p.e), 'the drag rival is not the guest', {skis: p.q.skis.map(k => k.full), e: p.e});
    p = await page.evaluate(() => { window.__open({mode: 'duel', guest: {name: 'Somchai', num: 9, hull: '#aa5500', trim: '#000000', corner: 1.1, craft: 2}, site: 'jomtien'}); const q = window.HS._peek(); document.getElementById('toCity').click(); return q; });
    const g = p.skis.find(k => !k.me);
    check(p.skis.length === 2 && g.guest && g.full === 'Somchai' && g.num === 9 && g.hull === '#aa5500', 'the duel\'s guest is not dressed as the guest', g);
    // qualifying: the player alone for two laps, a grid of twelve stored for the stop's first moto
    await clr();
    await page.evaluate(() => window.__open({mode: 'quali'}));
    p = await peek();
    check(p.gmode === 'quali' && p.skis.length === 1 && p.laps === 2 && p.site === 'toba', 'qualifying is not the player alone for two laps at this stop', {n: p.skis.length, laps: p.laps, site: p.site});
    const q = await ride(); b = await got(); d = await dom();
    const rep = b.done[0];
    check(q.mode === 'done' && rep && rep.kind === 'quali' && rep.grid.length === 12 && new Set(rep.grid).size === 12 && rep.pos === rep.grid.indexOf(9) + 1 && rep.time > 20, 'qualifying\'s report is not {grid, pos, time}', rep && {pos: rep.pos, time: rep.time});
    check(rep.grid.every((ri, i) => i === 0 || rep.times[rep.grid[i - 1]] <= rep.times[ri]) && d.rows === 12, 'the qualifying grid is not in order of time', rep.grid);
    log('quali', rep.pos, rep.time, 'pole', rep.times[rep.grid[0]]);
    await click('again');
    p = await page.evaluate(() => { window.__open({mode: 'tour'}); const x = window.HS._peek(); document.getElementById('toCity').click(); return x; });
    check(same(p.skis.map(k => k.ri), rep.grid), 'moto 1 does not line up by qualifying', {grid: p.skis.map(k => k.ri), q: rep.grid});
    p = await page.evaluate(() => { window.__open({mode: 'tour', grid: ['nico', 'camille', 9, 0, 1, 2, 3, 4, 5, 6, 7, 8]}); const x = window.HS._peek(); document.getElementById('toCity').click(); return x; });
    check(same(p.skis.map(k => k.ri), [11, 10, 9, 0, 1, 2, 3, 4, 5, 6, 7, 8]), 'a grid from the story does not override qualifying', p.skis.map(k => k.ri));
  }, 600000);

  // ---------- (10) a retirement and a forfeit, each followed by a ridden moto 2 ----------
  await step('(10) a ridden moto 2 after a retirement or a forfeit in moto 1 leaves Auto pace where it was', async () => {
    // Toba: retire from moto 1, then ride moto 2 down the order
    await clr();
    await page.evaluate(() => window.__open({mode: 'tour'}));
    await retire();
    await page.evaluate(() => window.__open({mode: 'tour'}));
    let s = await ride(SLOW);
    if (!check(s.mode === 'done', 'Toba\'s moto 2 did not finish', s.mode)) return;
    let b = await got(), I = await page.evaluate(() => window.HS.info());
    check(b.done.length === 1 && b.done[0].retired === true && I.stop === 7, 'the weekend with a retirement did not close', {done: b.done.length, stop: I.stop});
    check(b.motos[1] && b.motos[1].me.place > 3, 'moto 2 after the retirement did not finish outside the top three, so the pace check proves nothing', b.motos[1] && b.motos[1].me.place);
    check(I.pace === pace0, 'Auto pace moved after a ridden moto 2 in a weekend with a retirement', {before: pace0, after: I.pace});
    await click('again');
    // Miami: give up moto 1 from the pits, then ride moto 2 down the order
    await clr();
    const f = await page.evaluate(() => window.HS.forfeit());
    b = await got();
    check(Array.isArray(f) && f.length === 1 && f[0].me.forfeit === true && b.motos.length === 0 && b.done.length === 0, 'forfeit() of moto 1 did not return one moto report and call nothing', {f: f && f.length, motos: b.motos.length, done: b.done.length});
    await page.evaluate(() => window.__open({mode: 'tour'}));
    s = await ride(SLOW);
    if (!check(s.mode === 'done', 'Miami\'s moto 2 did not finish', s.mode)) return;
    b = await got(); I = await page.evaluate(() => window.HS.info());
    check(b.done.length === 1 && b.done[0].forfeit === true && I.stop === 8, 'the weekend with a forfeit did not close', {done: b.done.length, stop: I.stop});
    check(b.motos[0] && b.motos[0].me.place > 3, 'moto 2 after the forfeit did not finish outside the top three, so the pace check proves nothing', b.motos[0] && b.motos[0].me.place);
    check(I.pace === pace0, 'Auto pace moved after a ridden moto 2 in a weekend with a forfeit', {before: pace0, after: I.pace});
    await click('again');
  }, 600000);

  // ---------- the keys ----------
  await step('no key is the racing\'s while the creation turntable is up, or from a field', async () => {
    const r = await page.evaluate(() => {
      const press = (k, t) => (t || window).dispatchEvent(new KeyboardEvent('keydown', {key: k, bubbles: true, composed: true}));
      window.HS.preview(true);
      press('Enter'); press(' '); press('p');
      const a = window.__hs.state();
      window.HS.preview(false);
      // the pits of a practice, where Enter starts the countdown
      window.__open({mode: 'practice', site: 'lagoon', laps: 1});
      const i = document.createElement('input'); document.body.appendChild(i); i.focus();
      press('Enter', i); press('a', i);
      const b = window.__hs.state();
      i.remove();
      press('Enter');
      const c = window.__hs.state();
      return {a: {mode: a.mode, paused: a.paused}, b: b.mode, c: c.mode};
    });
    check(r.a.mode === 'idle' && !r.a.paused, 'a key reached the racing while HS.preview was on', r.a);
    check(r.b === 'idle', 'a key typed into a field started the countdown', r.b);
    check(r.c === 'count', 'Enter in the pits no longer starts the countdown', r.c);
    await run(5); await click('toSetup');
  });

  // ---------- (4) Havasu ----------
  await step('(4) Havasu books two Crown motos without points, then motos 3 and 4', async () => {
    await clr();
    let I = await page.evaluate(() => window.HS.info());
    check(I.stop === 8 && I.motos === 4 && I.nopts === true && I.site === 'havasu', 'stop 8 is not Havasu with four motos, the Crown first', I);
    const S = await page.evaluate(() => window.HS.standings()), pts0 = S.map(r => [r.ri, r.pts]);
    await page.evaluate(() => window.__open({mode: 'tour'}));
    let p = await peek();
    check(same(p.skis.map(k => k.ri), S.map(r => r.ri)) && p.cond === 'pm' && p.chop === .8, 'Crown moto 1 is not gridded by the standings in the afternoon wind', {grid: p.skis.map(k => k.ri), cond: p.cond});
    await retire();
    let b = await got();
    const c1 = b.motos[0];
    check(c1.nopts === true && b.done.length === 0 && same((await page.evaluate(() => window.HS.standings())).map(r => [r.ri, r.pts]).sort(), pts0.slice().sort()), 'a Crown moto paid series points', c1.nopts);
    await page.evaluate(() => window.__open({mode: 'tour'}));
    p = await peek();
    check(same(p.skis.map(k => k.ri), c1.ord), 'Crown moto 2 is not gridded in Crown moto 1\'s order');
    await retire();
    b = await got();
    I = await page.evaluate(() => window.HS.info());
    check(b.motos[1].nopts === true && I.m === 2 && I.nopts === false && I.stop === 8 && b.motos[1].wk.every(v => v === 0), 'after the Crown motos the weekend has points or is not at moto 3', {m: I.m, wk: b.motos[1].wk});
    // Friday's qualifying, given up: a grid all the same, the player last
    await clr();
    await page.evaluate(() => window.__open({mode: 'quali'}));
    await retire();
    b = await got();
    const q = b.done[0];
    await clr();
    check(q && q.kind === 'quali' && q.retired && q.grid[11] === 9 && q.time === null, 'qualifying given up does not put the player last', q && q.grid);
    await page.evaluate(() => window.__open({mode: 'tour'}));
    p = await peek();
    check(same(p.skis.map(k => k.ri), q.grid) && p.cond === 'am' && p.chop === .3, 'moto 3 is not gridded by qualifying on the morning\'s glass', {grid: p.skis.map(k => k.ri), cond: p.cond});
    await retire();
    b = await got();
    const m3 = b.motos[0];
    check(m3.nopts === false && m3.m === 2 && b.done.length === 0, 'moto 3 is not a points moto', {nopts: m3.nopts, m: m3.m});
    await page.evaluate(() => window.__open({mode: 'tour'}));
    p = await peek();
    check(same(p.skis.map(k => k.ri), m3.ord) && p.cond === 'pm', 'moto 4 is not gridded in moto 3\'s order');
    await retire();
    b = await got();
    const w = b.done[0];
    I = await page.evaluate(() => window.HS.info());
    check(w && w.final === true && w.crown && w.crown.ord.length === 12 && w.crown.pts.reduce((a, c) => a + c, 0) === 4 * (SUM - 1) && w.wk.reduce((a, c) => a + c, 0) === 2 * (SUM - 1),
      'the Havasu weekend is not two points motos and a Crown over four', w && {final: w.final, crown: w.crown && w.crown.pts, wk: w.wk});
    check(I.done && I.champ && I.champ.ri === w.champ && I.crown && same(I.crown.ord, w.crown.ord) && I.stop === 9, 'the season is not over with a champion and a Crown', I);
    check(await page.evaluate(() => window.__open({mode: 'tour'})) === false, 'a moto opened after the season\'s end');
    const all = await page.evaluate(() => window.HS.report(0));
    check(all.length === 8 && all.every((r, i) => i === 0 || r.seq === all[i - 1].seq + 1), 'the last eight reports are not kept in order', all.map(r => r.seq));
  });

  // ---------- (9) countback ----------
  await step('(9) standings ties go on countback', async () => {
    const r = await page.evaluate(() => {
      const out = {};
      window.HS.newSeason({champ: true});
      out.plate = window.HS.racer().me.num; out.fresh = window.HS.info();
      const K = 'holeshot.pro.ptour1', z = () => new Array(12).fill(0), P = [25, 20, 16, 13, 11, 9, 7, 5, 4, 3, 2, 1];
      const mk = (hist, pts) => { const t = JSON.parse(localStorage.getItem(K)); t.hist = hist; t.pts = pts; t.stop = hist.length; localStorage.setItem(K, JSON.stringify(t)); window.HS.city(false); window.HS.city(true, {pro: true}); return window.HS.standings(); };
      const h = ord => ({stop: 0, ord, mo: [ord, ord], ox: [-1, -1], wk: z(), series: ord.map((x, i) => 0).map((x, ri) => P[ord.indexOf(ri)]), dns: -1});
      // riders 0 and 9 level on 45: 9 has a win and a 2nd, 0 has a 2nd and a win, so the latest weekend decides; then 9 with two wins against a win and... see below
      const A = [9, 0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 11], B = [0, 9, 1, 2, 3, 4, 5, 6, 7, 8, 10, 11];
      let pts = z(); for (const o of [A, B]) o.forEach((ri, i) => { pts[ri] += P[i]; });
      out.latest = mk([h(A), h(B)], pts).slice(0, 3).map(x => x.ri);
      out.latest2 = mk([h(B), h(A)], pts).slice(0, 3).map(x => x.ri);
      // 9: 1st, 4th, 4th = 51. 0: 2nd, 2nd, 5th = 51. Level on points, and 9 has the win.
      const C = [9, 0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 11], D = [1, 0, 2, 9, 3, 4, 5, 6, 7, 8, 10, 11], E = [1, 2, 3, 9, 0, 4, 5, 6, 7, 8, 10, 11];
      pts = z(); for (const o of [C, D, E]) o.forEach((ri, i) => { pts[ri] += P[i]; });
      const s3 = mk([h(C), h(D), h(E)], pts);
      out.win = {a: s3.find(x => x.ri === 9), b: s3.find(x => x.ri === 0)};
      // 4 and 5 level with no wins: 5 has the more seconds
      const F = [1, 5, 4, 2, 3, 0, 6, 7, 8, 9, 10, 11], G = [1, 2, 4, 3, 0, 6, 7, 8, 9, 10, 5, 11], H = [1, 5, 2, 3, 0, 6, 7, 8, 9, 10, 11, 4];
      pts = z(); for (const o of [F, G, H]) o.forEach((ri, i) => { pts[ri] += P[i]; });
      pts[4] = pts[5] = 40;
      const s4 = mk([h(F), h(G), h(H)], pts);
      out.seconds = {a: s4.find(x => x.ri === 5).pos, b: s4.find(x => x.ri === 4).pos};
      window.HS.resetAll();
      return out;
    });
    check(r.plate === 1 && r.fresh.stop === 0 && r.fresh.plate === 1, 'the champion\'s plate in a new season is not 1', {plate: r.plate});
    check(same(r.latest.slice(0, 2), [0, 9]) && same(r.latest2.slice(0, 2), [9, 0]), 'level on points and on countback, the better latest weekend does not decide', r);
    check(r.win.a.pts === r.win.b.pts && r.win.a.pos < r.win.b.pos && r.win.a.wins === 1 && r.win.b.wins === 0, 'level on points, the rider with a win is not ahead', r.win);
    check(r.seconds.a < r.seconds.b, 'level on points with no wins, the rider with more seconds is not ahead', r.seconds);
  });

  // ---------- (7) free play's keys, after ----------
  await step('(7) free play\'s saved keys are byte-identical, and free play races as before', async () => {
    await page.evaluate(() => { window.__open({mode: 'practice', site: 'lagoon', laps: 1}); document.getElementById('tabH').click(); document.getElementById('mctrlhold').click(); document.getElementById('mfeelhigh').click(); document.getElementById('toCity').click(); });
    const after = await page.evaluate(FREE), all = await page.evaluate(() => Object.keys({...localStorage}).sort());
    const diff = [...new Set([...Object.keys(freeBefore), ...Object.keys(after)])].filter(k => freeBefore[k] !== after[k]);
    log('pro keys', all.filter(k => k.startsWith('holeshot.pro.')).join(' '));
    check(diff.length === 0, 'free play\'s keys changed during the pro season', diff);
    check(all.includes('holeshot.pro.ptour1') && all.includes('holeshot.pro.racer') && all.includes('holeshot.pro.o8.pace') && all.includes('holeshot.pro.o8.ctrl') && !all.includes('holeshot.pro.garage1'), 'the pro keys are not the ones expected', all.filter(k => k.startsWith('holeshot.pro.')));
    await page.evaluate(() => window.CITY.leave());
    let s = await st(), d = await dom();
    const fp = await page.evaluate(() => ({slide: document.getElementById('mctrlslide').getAttribute('aria-pressed'), riv: document.getElementById('rv1').getAttribute('aria-pressed'), eye: document.getElementById('startEyebrow').textContent,
      back: document.getElementById('toCity').textContent, setup: document.getElementById('setup').textContent}));
    check(!s.city && s.gmode === 'single' && s.site === 'redrock' && d.start && d.tabs && d.lv, 'free play did not come back as it was left', {gmode: s.gmode, site: s.site, tabs: d.tabs});
    check(fp.slide === 'true' && fp.riv === 'true' && /10 riders/.test(fp.eye) && /Dustin Charrier #40/.test(fp.setup), 'free play\'s own settings and racer are not back', fp);
    await click('go'); await runTo('race', 1, 12); await page.evaluate(() => window.__hs.auto());
    s = await runTo('done', 10, 80); await run(5); d = await dom();
    check(s.mode === 'done' && d.rows === 10 && /Race again/.test(d.again), 'a free race after the pro season is not ten rows and "Race again"', {mode: s.mode, rows: d.rows, again: d.again});
    check(d.board.some(t => /Sea-Doo|Yamaha|Kawasaki/.test(t)), 'free play\'s board lost its craft names');
    const pro2 = await page.evaluate(() => Object.keys({...localStorage}).filter(k => k.startsWith('holeshot.pro.')).map(k => k + '=' + localStorage.getItem(k).length).sort());
    await page.evaluate(() => window.CITY.enter());
    s = await st();
    check(s.city && s.cityOn, 'the story did not take the page back');
    check(same(pro2, await page.evaluate(() => Object.keys({...localStorage}).filter(k => k.startsWith('holeshot.pro.')).map(k => k + '=' + localStorage.getItem(k).length).sort())), 'a free race wrote a pro key');
  });
} finally {
  await browser.close();
  server.close();
}
const took = ((Date.now() - T0) / 1000).toFixed(0) + ' s';
if (fail.length) { console.error('FAILED (' + took + '), ' + passed + ' checks passed\n- ' + fail.join('\n- ')); process.exit(1); }
console.log('OK in ' + took + ', ' + passed + ' checks.');
