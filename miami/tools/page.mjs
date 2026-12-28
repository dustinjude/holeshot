// Plays the real page as a thumb would and takes pictures on the way:
//   node miami/tools/page.mjs out-folder [--built miami/dist-page] [--dpr 1] [--only start,first,ride,menu,race,ocean,chase,wide]
// Use --built with the folder tools/pack.mjs makes: that is the page as the private link shows it, under the same rules.
// Drawing in software is far slower than on a phone, so the ride is moved on by hand and only drawn when a picture is wanted.
import { join, resolve } from 'node:path';
import { mkdirSync } from 'node:fs';
import { browse } from './browser.mjs';

const A = process.argv.slice(2);
const opt = (k, d) => { const i = A.indexOf('--' + k); if (i < 0) return d; const v = A[i + 1]; A.splice(i, 2); return v; };
const built = opt('built', ''), dpr = Number(opt('dpr', '1')), only = opt('only', 'start,first,ride,menu,race,ocean,chase,wide').split(','), out = resolve(A[0] ?? 'page');
mkdirSync(out, { recursive: true });
let bad = 0;
const check = (name, ok, more = '') => { if (!ok) bad++; console.log((ok ? '  ok   ' : '  FAIL ') + name, more); };

await browse(async (page, url) => {
  const p = await page(440, 956, dpr, { hasTouch: true, isMobile: true }), t0 = Date.now();
  await p.goto(url);
  await p.waitForSelector('.go:not(#sheet .go), #fault', { timeout: 100e3 });
  const fault = await p.$('#fault');
  if (fault) { check('the page starts', false, (await fault.innerText()).slice(0, 700)); return; }
  check('the page starts', true, ((Date.now() - t0) / 1000).toFixed(1) + ' s');

  await p.evaluate(() => { window.ride.hold.on = true; });
  const cdp = await p.context().newCDPSession(p);
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id })) });
  const run = s => p.evaluate(n => { for (let i = 0; i < n * 60; i++) window.ride.step(); }, s);
  // Between pictures nothing is drawn: here one takes a second or more, and a tap would wait behind them.
  const look = (n = 3) => p.evaluate(k => new Promise(r => { const h = window.ride.hold; h.want = k; const f = () => (h.want > 0 ? requestAnimationFrame(f) : r()); requestAnimationFrame(f); }), n);
  const shot = async n => { await look(); await p.screenshot({ path: join(out, n + '.png') }); };
  const wide = () => p.evaluate(() => document.documentElement.scrollWidth > innerWidth || document.body.scrollWidth > innerWidth);
  const me = () => p.evaluate(() => {
    const { app, lap } = window.ride, m = app.me;
    return { mph: m.speed * 2.237, x: m.x, z: m.z, thr: m.throttle, steer: m.steer, next: lap.next, on: lap.on };
  });
  const race = () => p.evaluate(() => {
    const { crew, app } = window.ride;
    return { state: crew.state, t: crew.t, me: { x: app.me.x, z: app.me.z }, all: crew.all.map(q => ({ n: q.name, x: q.ski.x, z: q.ski.z, v: q.ski.speed, p: q.place, d: q.passed })) };
  });
  const menu = async () => { await p.tap('#menu'); await p.waitForTimeout(500); };

  const parts = {
    // The first ride of all: steering at the marker from the port to the crew.
    async first() {
      const lead = () => p.evaluate(() => window.ride.lead);
      await run(.1);
      check('a first visit is led to the crew', (await lead()) === 0, await p.innerText('#say'));
      await touch('touchStart', [[340, 760, 1]]); await run(1.2); await shot('1a-port');
      await touch('touchEnd', []);
      const go = until => p.evaluate(u => {
        const R = window.ride, real = R.input.update;
        R.input.update = () => {
          const w = R.way() ?? R.crew.box, m = R.app.me, a = Math.atan2(w.z - m.z, w.x - m.x) - m.yaw, t = Math.atan2(Math.sin(a), Math.cos(a));
          return { steer: Math.max(-1, Math.min(1, t * 2.2)), throttle: .85, brake: 0, weight: 0 };
        };
        let n = 0; for (; n < 5400 && R.lead >= 0 && R.lead < u; n++) R.step();
        R.input.update = real; return n / 60;
      }, until);
      let t = await go(1); await shot('1b-bridge'); t += await go(4); await shot('1c-downtown'); t += await go(99);
      check('and gets there', (await lead()) < 0, t.toFixed(0) + ' s'); await shot('1d-crew');
    },
    async ride() {
      // The right thumb goes down, then the left one, which slides to the right and back.
      await touch('touchStart', [[340, 760, 1]]); await run(3);
      const a = await me();
      check('holding the right side is throttle', a.thr > .9 && a.mph > 25, JSON.stringify(a));
      await touch('touchStart', [[340, 760, 1], [100, 780, 2]]); await touch('touchMove', [[340, 760, 1], [150, 780, 2]]); await run(.6);
      const b = await me();
      check('sliding the left thumb right steers right', b.steer > .7, b.steer.toFixed(2));
      await shot('2-turn');
      await touch('touchMove', [[340, 760, 1], [200, 780, 2]]); await touch('touchMove', [[340, 760, 1], [120, 780, 2]]); await run(.5);
      check('and sliding back turns left at once', (await me()).steer < -.2, (await me()).steer.toFixed(2));
      await touch('touchMove', [[340, 900, 1], [124, 780, 2]]); await run(1);
      const c = await me();
      check('sliding the right thumb down lets the throttle go', c.thr < .3, c.thr.toFixed(2));
      await touch('touchEnd', []); await run(.6);
      check('lifting both thumbs lets everything go', Math.abs((await me()).steer) < .1);
      await touch('touchStart', [[340, 760, 1]]); await run(4); await shot('3-fast'); await touch('touchEnd', []);
    },
    async menu() {
      await menu(); await shot('4-menu');
      check('the menu fits', !(await wide()));
      console.log('  ', await p.innerText('#state'));
      const x0 = await me(); await p.waitForTimeout(400); const x1 = await me();
      check('the ride waits behind the menu', x0.x === x1.x && x0.z === x1.z);
      await p.click('#sheet .pick button[data-k=noon]'); await p.click('#sheet .pick button[data-k=islands]'); await p.waitForTimeout(600); await run(1); await shot('5-islands');
      const m = await me();
      check('Go to puts the ski there', Math.hypot(m.x + 215, m.z + 640) < 60, JSON.stringify(m));
    },
    async race() {
      await menu(); await p.tap('#sheet .go.race >> nth=0'); await p.waitForTimeout(400);
      let r = await race();
      check('six on the line', r.state === 'line' && r.all.length === 6 && r.all.every(q => Math.hypot(q.x - r.me.x, q.z - r.me.z) < 22), JSON.stringify(r.all.map(q => [Math.round(q.x), Math.round(q.z)])));
      await run(.7); await shot('8-line');
      for (let i = 0; i < 40 && (await race()).t < 0; i++) await run(.1);
      await touch('touchStart', [[340, 760, 1]]); await run(3); await shot('9-away'); await run(3); await shot('10-first-buoy');
      r = await race();
      check('everybody got away', r.state === 'race' && r.all.every(q => q.v > 8), JSON.stringify(r.all.map(q => [q.n, q.v.toFixed(0), q.p, q.d])));
      // The rest of the race would take minutes here, so the player is put just before the last buoy.
      await p.evaluate(() => {
        const { crew, app } = window.ride, b = crew.buoys[0], h = Math.atan2(b.fz, b.fx);
        crew.me.passed = 27; crew.me.lap.next = 0;
        app.me.place(b.x + b.gx * 6 - b.fx * 30, b.z + b.gz * 6 - b.fz * 30, h, 25); app.chase.snap(app.me);
      });
      await run(2); await touch('touchEnd', []); await run(2.5); await p.waitForTimeout(500); await shot('11-table');
      const card = await p.innerText('#card');
      check('the table shows six', (card.match(/\d(st|nd|rd|th)/g) ?? []).length >= 6, card.replace(/\s+/g, ' ').slice(0, 220));
      check('the table fits', !(await wide()));
      await p.tap('#card .plain'); await p.waitForTimeout(400);
    },
    async ocean() {
      await menu(); await p.tap('#sheet .go.race >> nth=1'); await p.waitForTimeout(400);
      check('the long course is laid', await p.evaluate(() => window.ride.crew.laps === 1 && window.ride.lap.buoys.length === window.ride.crew.buoys.length && window.ride.app.floats.length === window.ride.crew.buoys.length + window.ride.app.traffic.marks.length));
      for (let i = 0; i < 60 && (await race()).t < .2; i++) await run(.1);
      // Out in the swell, with somebody just ahead.
      await p.evaluate(() => {
        const { crew, app } = window.ride, l = crew.line, k = l.gate[4] - 22;
        crew.all.forEach((a, i) => { const j = k + (i ? 5 * i : 0), h = l.heading(j); a.ski.place(l.x[j] + (i % 2 ? 3 : -3), l.z[j], h, 26); a.passed = 4; a.lap.next = 4; if (a.pilot) a.pilot.at = j; });
        app.chase.snap(app.me);
      });
      await touch('touchStart', [[340, 760, 1]]); await run(1.2); await shot('12-swell'); await run(.5); await shot('13-swell');
      await touch('touchEnd', []);
    },
    async chase() {
      await menu(); await p.tap('#sheet .go.law'); await p.waitForTimeout(400);
      const law = () => p.evaluate(() => { const q = window.ride.patrol; return { on: q.on, n: q.hunters.length, far: q.hunters.map(h => Math.round(h.far)), grip: q.grip, boats: window.ride.app.traffic.boats.filter(b => b.id >= 90000).length }; });
      await touch('touchStart', [[340, 760, 1]]); await run(3); await shot('14-chase');
      let q = await law();
      check('they come after you', q.on && q.n >= 1 && q.boats === q.n, JSON.stringify(q));
      await run(6); await shot('15-chase'); q = await law(); console.log('  ', JSON.stringify(q), await p.innerText('#clock'));
      await touch('touchEnd', []); await run(20); await shot('16-caught'); q = await law();
      check('and catch you when you stop', !q.on, JSON.stringify(q) + ' ' + (await p.innerText('#say')));
    },
    async wide() {
      await p.setViewportSize({ width: 956, height: 440 }); await run(2); await look(); await shot('6-wide');
      check('nothing hangs over the side when turned', !(await wide()));
      await menu(); await shot('7-wide-menu'); await p.click('#sheet .go');
    },
  };

  if (only.includes('start')) { await shot('1-start'); check('nothing hangs over the side', !(await wide())); }
  await p.tap('.go');
  for (const [k, f] of Object.entries(parts)) if (only.includes(k)) await f();
  check('no errors on the way', !p.faults.length, p.faults.slice(0, 3).join(' | '));
}, { built: built && resolve(built) });
console.log(bad ? `${bad} failed` : 'all passed');
process.exit(bad ? 1 : 0);
