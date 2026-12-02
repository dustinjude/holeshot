// Plays the racing in a phone-sized headless Chrome and checks that it works: a whole race (every lap counted, the place
// on the result plate, ten rows on the board, no rescue), pausing when the page is hidden and resuming, a drag run, a tour
// weekend of two motos, that free play's course picker shows no pro course, a pro moto through window.HS (twelve rows on the
// board, /12 in the timing strip), that every ski is painted and every rider rigged, and that nothing scrolls sideways. Any
// page error fails it. Free play is reached as the tour's "Free play" button reaches it (CITY.leave). Races are driven with the test hooks (window.__hs.run), so slow software-rendered frames cannot decide the
// result; only the pause check waits for real frames. Screenshots go to tests/out/.
//   npm install && npx playwright install chromium   (once)
//   npm test
// CHROME=/path/to/chrome uses an installed Chrome. SMOKE_PORT=8790 serves on another port. SMOKE_DIR=some/folder skips the
// build and tests that folder instead of a fresh dist-test/ (for example a copy with a deliberate bug in it).
import {chromium} from 'playwright';
import {execFileSync} from 'node:child_process';
import {mkdirSync} from 'node:fs';
import {join, dirname, relative, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {serve} from '../serve.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'tests', 'out');
const PORT = Number(process.env.SMOKE_PORT) || 8765;
mkdirSync(OUT, {recursive: true});
let dir = 'dist-test';
if (process.env.SMOKE_DIR) dir = relative(ROOT, resolve(process.env.SMOKE_DIR));
else execFileSync(process.execPath, [join(ROOT, 'build.mjs'), '--test'], {stdio: 'inherit'});
const server = await serve(dir, PORT);
// software WebGL, so the 3D view renders on any machine; its frame rate says nothing about a phone's
const browser = await chromium.launch({
  executablePath: process.env.CHROME || undefined,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])],
});
const fail = [], warn = [], T0 = Date.now();
const log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1).padStart(6) + 's', ...a);
const check = (ok, msg) => { if (!ok) { fail.push(msg); log('FAIL', msg); } return ok; };
// Each part runs on its own: a throw or a part that takes too long is listed as a failure and the rest still run.
const step = async (name, fn, limit = 240000) => {
  log('--', name);
  let timer;
  try {
    await Promise.race([fn(), new Promise((_, no) => { timer = setTimeout(() => no(new Error('took longer than ' + limit / 1000 + ' s')), limit); })]);
  } catch (e) { check(false, name + ': ' + String(e.message).split('\n')[0]); }
  finally { clearTimeout(timer); }
};
const ord = n => n + ({1: 'st', 2: 'nd', 3: 'rd'}[n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || 'th');

try {
  // iPhone Pro Max size
  const page = await browser.newPage({viewport: {width: 440, height: 956}, deviceScaleFactor: 3, hasTouch: true, isMobile: true});
  page.setDefaultTimeout(60000);
  page.on('pageerror', e => check(false, 'page error: ' + e.message));
  const st = () => page.evaluate(() => window.__hs.state());
  const click = id => page.evaluate(id => { const b = document.getElementById(id); if (!b) throw new Error('no #' + id); b.click(); }, id);
  const run = sec => page.evaluate(sec => { window.__hs.run(sec); return window.__hs.state(); }, sec);
  // Runs the race on in chunks of game time, all inside the page, until the mode is the one wanted or max chunks have run.
  const runTo = (want, chunk = 10, max = 60) => page.evaluate(([want, chunk, max]) => {
    for (let i = 0; i < max && window.__hs.state().mode !== want; i++) window.__hs.run(chunk);
    return window.__hs.state();
  }, [want, chunk, max]);
  const dom = () => page.evaluate(() => {
    const $ = id => document.getElementById(id);
    return {place: $('place').textContent, eye: $('resEyebrow').textContent, stats: $('stats').textContent, rows: $('board').children.length,
      result: !$('result').hidden, pause: !$('pause').hidden, again: $('again').textContent};
  });
  // counts the browser's real frames, so a wait in real time can be checked to have had frames in it
  const frames = () => page.evaluate(() => window.__fr);

  await step('load', async () => {
    await page.goto(`http://localhost:${PORT}/`);
    await page.waitForFunction(() => window.__hs && window.__hs.state(), null, {timeout: 30000});
    // Leave the city for the free-play race menu.
    await page.evaluate(() => {
      window.CITY && window.CITY.leave();
      window.__fr = 0; const f = () => { window.__fr++; requestAnimationFrame(f); }; requestAnimationFrame(f);
    });
    const s = await st();
    log('loaded', JSON.stringify(s));
    check(s.gl, 'no WebGL: the 3D view did not start');
    check(s.mode === 'idle', 'the setup screen is not up: mode ' + s.mode);
    await page.screenshot({path: join(OUT, 'setup.png')});
    check(!(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)), 'the setup screen scrolls sideways');
    // free play's course picker: the eleven courses it always had, and none of the pro tour's
    await click('tabS');
    const pick = await page.evaluate(() => [...document.querySelectorAll('#list .opt.site')].map(b => b.firstChild.nextSibling.firstChild.textContent));
    log('courses', pick.length, pick.join(', '));
    check(pick.length === 11, 'free play\'s picker shows ' + pick.length + ' courses, not 11');
    check(!pick.some(n => /Doha|Olbia|Győr|Jomtien|Toba|The Basin|St\. Petersburg/.test(n)), 'free play\'s picker shows a pro course: ' + pick.join(', '));
    await page.screenshot({path: join(OUT, 'picker.png')});
    await click('tabR');
  });

  await step('race', async () => {
    await click('go');
    let s = await run(4);
    if (!check(s.mode === 'race', 'the countdown did not end in a race: mode ' + s.mode)) return;
    await page.evaluate(() => window.__hs.auto());
    s = await run(20);
    log('racing', JSON.stringify({lap: s.lap, place: s.place, t: s.t}));
    await page.screenshot({path: join(OUT, 'race.png')});

    // Hiding the page pauses the race, and the race clock must then stand still through real frames.
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', {value: true, configurable: true}); document.dispatchEvent(new Event('visibilitychange')); });
    const a = await st(), d = await dom(), f0 = await frames();
    await page.waitForTimeout(3000);
    await page.waitForFunction(n => window.__fr >= n, f0 + 2, {timeout: 30000});
    const b = await st();
    log('paused', a.paused, 'plate', d.pause, 't', a.t, '->', b.t, 'over', (await frames()) - f0, 'frames');
    check(a.paused, 'hiding the page did not pause the race');
    check(d.pause, 'the pause plate did not show');
    check(b.t === a.t, 'the race clock moved while paused: ' + a.t + ' -> ' + b.t);

    await page.evaluate(() => { Object.defineProperty(document, 'hidden', {value: false, configurable: true}); });
    await click('resume');
    await page.waitForFunction(t => window.__hs.state().t > t, b.t, {timeout: 30000}).catch(() => {});
    const c = await st();
    log('resumed', c.paused, 't', c.t);
    check(!c.paused && c.t > b.t, 'Resume did not start the race clock again: paused ' + c.paused + ', t ' + b.t + ' -> ' + c.t);

    await page.evaluate(() => window.__hs.auto());
    s = await runTo('done');
    log('finished', JSON.stringify(s));
    if (!check(s.mode === 'done', 'the race did not finish: mode ' + s.mode)) return;
    check(s.lap === s.laps, 'finished on lap ' + s.lap + ' of ' + s.laps);
    check(s.resc === 0, 'the player was put back on course ' + s.resc + ' times');
    check(s.place >= 1 && s.place <= 10, 'place ' + s.place);
    await run(5);
    const r = await dom();
    log('result plate', JSON.stringify(r));
    check(r.result, 'the result plate did not show');
    check(r.place === ord(s.place), 'the plate says ' + r.place + ' but the place is ' + s.place);
    check(r.rows === 10, 'the board has ' + r.rows + ' rows');
    await page.screenshot({path: join(OUT, 'results.png')});
  });

  await step('drag', async () => {
    await click('swap'); await click('modeD'); await click('go');
    let s = await runTo('race', .1, 100);
    log('green', s.mode, s.gmode);
    if (!check(s.gmode === 'drag' && s.mode === 'race', 'the drag tree did not go green: ' + s.gmode + ' ' + s.mode)) return;
    // go on the green with a touch on the water, as a thumb would
    await page.evaluate(() => {
      const c = document.getElementById('sea'), r = c.getBoundingClientRect();
      c.dispatchEvent(new PointerEvent('pointerdown', {pointerId: 7, pointerType: 'touch', clientX: r.x + r.width / 2, clientY: r.y + r.height * .7, bubbles: true}));
    });
    s = await runTo('done', 1, 60);
    await run(5);
    const r = await dom();
    log('drag result', s.mode, JSON.stringify({place: r.place, stats: r.stats}));
    if (!check(s.mode === 'done', 'the drag run did not finish: mode ' + s.mode)) return;
    check(/^(Win|Winner|Loss)$/.test(r.place), 'the drag result is ' + JSON.stringify(r.place));
    check(r.stats.includes('Reaction'), 'no reaction time on the drag result');
    await page.screenshot({path: join(OUT, 'drag.png')});
  });

  await step('tour', async () => {
    await click('swap'); await click('modeT'); await click('go');
    let s;
    for (let m = 1; m <= 2; m++) {
      s = await run(4);
      if (!check(s.mode === 'race', 'moto ' + m + ' did not start: mode ' + s.mode)) return;
      await page.evaluate(() => window.__hs.auto());
      s = await runTo('done');
      log('moto', m, JSON.stringify({mode: s.mode, lap: s.lap, laps: s.laps, place: s.place, site: s.site, tour: s.tour}));
      if (!check(s.mode === 'done', 'moto ' + m + ' did not finish: mode ' + s.mode)) return;
      check(s.lap === s.laps, 'moto ' + m + ' finished on lap ' + s.lap + ' of ' + s.laps);
      await run(5);
      await click('again');                  // weekend standings after moto 1, the weekend overall after moto 2
      if (m === 1) await click('again');     // start moto 2
    }
    s = await st();
    const r = await dom();
    log('weekend', s.tour, JSON.stringify({eye: r.eye, place: r.place, rows: r.rows}));
    check(s.tour === 2, 'the tour is at round ' + s.tour + ' after a weekend');
    check(r.eye.includes('Weekend overall'), 'the weekend overall did not show: ' + r.eye);
    check(r.rows === 10, 'the weekend board has ' + r.rows + ' rows');
    await page.screenshot({path: join(OUT, 'weekend.png')});
  });

  // A pro moto, opened as the story opens it: the field of twelve at the season's first stop, the result plate left up.
  await step('pro moto', async () => {
    await page.evaluate(() => {
      const t = document.getElementById('tour'); if (t) t.hidden = true;
      window.__pro = {motos: 0, exits: 0};
      window.HS.city(true, {pro: true, prefix: 'pro.', me: 9, back: 'Back to the tour'});
      window.HS.resetAll();
      window.HS.open({mode: 'tour', mark: ['camille', 'nico'], moto: () => { window.__pro.motos++; }, exit: () => { window.__pro.exits++; }});
    });
    let s = await st();
    check(s.city && !s.cityOn && s.gmode === 'pro' && s.mode === 'idle', 'the pro pits did not open: ' + JSON.stringify({city: s.city, cityOn: s.cityOn, gmode: s.gmode, mode: s.mode}));
    await page.screenshot({path: join(OUT, 'pro-pits.png')});
    check(!(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)), 'the pro pits scroll sideways');
    await click('go');
    s = await runTo('race', 1, 12);
    if (!check(s.mode === 'race', 'the pro moto did not start: mode ' + s.mode)) return;
    const posN = await page.evaluate(() => document.getElementById('posN').textContent);
    check(posN === '/12', '#posN shows ' + posN + ', not /12');
    await page.evaluate(() => window.__hs.auto());
    s = await run(12);
    await page.screenshot({path: join(OUT, 'pro-race.png')});
    s = await runTo('done');
    log('pro moto', JSON.stringify({mode: s.mode, lap: s.lap, laps: s.laps, place: s.place, site: s.site, resc: s.resc}));
    if (!check(s.mode === 'done', 'the pro moto did not finish: mode ' + s.mode)) return;
    check(s.lap === s.laps, 'the pro moto finished on lap ' + s.lap + ' of ' + s.laps);
    check(s.place >= 1 && s.place <= 12, 'place ' + s.place);
    await run(5);
    const r = await dom(), n = await page.evaluate(() => window.__pro);
    log('pro result plate', JSON.stringify(r));
    check(r.result && r.rows === 12, 'the pro board has ' + r.rows + ' rows, not 12');
    check(r.place === ord(s.place), 'the pro plate says ' + r.place + ' but the place is ' + s.place);
    check(r.again === 'To the pits', 'the pro plate\'s button is ' + JSON.stringify(r.again));
    check(n.motos === 1, 'the story heard about the moto ' + n.motos + ' times');
    await page.screenshot({path: join(OUT, 'pro-results.png')});
  });

  // Last, so the races above overlap the painting. How long painting takes depends on how busy the machine is, so only
  // no painting at all fails; fewer than twelve painted skis is a warning.
  await step('paint', async () => {
    await page.waitForFunction(() => { const s = window.__hs.state(); return s.skins >= 12 && s.riders >= 12; }, null, {timeout: 150000, polling: 2000}).catch(() => {});
    const s = await st();
    log('painted skis', s.skins, 'rigged riders', s.riders);
    check(s.riders >= 12, 'only ' + s.riders + ' of 12 riders are rigged');
    check(s.skins > 0, 'no ski was painted');
    if (s.skins > 0 && s.skins < 12) { warn.push('only ' + s.skins + ' of 12 skis were painted within 150 s'); log('WARN', warn.at(-1)); }
  }, 180000);

  await step('no sideways scroll', async () => {
    for (const [w, h] of [[440, 956], [390, 780]]) {
      await page.setViewportSize({width: w, height: h});
      await page.waitForTimeout(500);
      const sw = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
      check(sw[0] <= sw[1], 'the page scrolls sideways at ' + w + 'x' + h + ': ' + sw[0] + ' wide in ' + sw[1]);
      // the twelve-row plate: it may scroll inside itself, never sideways, and its button stays in reach
      const pl = await page.evaluate(() => { const p = document.getElementById('result'), r = p.getBoundingClientRect(); return {w: p.scrollWidth, cw: p.clientWidth, l: r.left, r: r.right, t: r.top, b: r.bottom, iw: innerWidth, ih: innerHeight, rows: document.getElementById('board').children.length}; });
      check(pl.rows === 12 && pl.w <= pl.cw && pl.l >= 0 && pl.r <= pl.iw && pl.t >= 0 && pl.b <= pl.ih, 'the twelve-row plate does not fit at ' + w + 'x' + h + ': ' + JSON.stringify(pl));
      await page.screenshot({path: join(OUT, 'pro-results-' + w + '.png')});
    }
    await click('again');
    const s = await st(), n = await page.evaluate(() => window.__pro);
    check(s.cityOn && n.exits === 1, '"To the pits" did not hand the screen back to the story');
  });
} finally {
  await browser.close();
  server.close();
}
const took = ((Date.now() - T0) / 1000).toFixed(0) + ' s';
if (warn.length) console.log('WARNINGS\n- ' + warn.join('\n- '));
if (fail.length) { console.error('FAILED (' + took + ')\n- ' + fail.join('\n- ')); process.exit(1); }
console.log('OK in ' + took + '. Screenshots in tests/out/');
