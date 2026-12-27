// Plays the real page as a thumb would and takes pictures on the way:  node miami/tools/page.mjs out-folder [--built miami/dist] [--dpr 1] [--only start,ride,menu,race,wide]
import { join, resolve } from 'node:path';
import { mkdirSync } from 'node:fs';
import { browse } from './browser.mjs';

const A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf('--' + k); if (i < 0) return d; const v = A[i + 1]; A.splice(i, 2); return v; };
const built = opt('built', ''), dpr = Number(opt('dpr', '1')), only = opt('only', 'start,ride,menu,race,wide').split(','), out = resolve(A[0] ?? 'page');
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
  const shot = async n => { await p.screenshot({ path: join(out, n + '.png') }); };
  // Software drawing is far slower than a phone, so the ride is moved on by hand and only drawn when a picture is wanted.
  const run = s => p.evaluate(n => { for (let i = 0; i < n * 60; i++) window.ride.step(); }, s), look = () => p.evaluate(() => new Promise(r => { let k = 3; const f = () => (--k ? requestAnimationFrame(f) : r()); requestAnimationFrame(f); }));
  const me = () => p.evaluate(() => { const { app, lap } = window.ride, m = app.me; return { mph: m.speed * 2.237, x: m.x, z: m.z, yaw: m.yaw, thr: m.throttle, steer: m.steer, next: lap.next, on: lap.on }; });
  const wide = () => p.evaluate(() => document.documentElement.scrollWidth > innerWidth || document.body.scrollWidth > innerWidth);
  if (only.includes('start')) { await shot('1-start'); check('nothing hangs over the side', !(await wide())); }
  await p.tap('.go');
  const cdp = await p.context().newCDPSession(p), touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id })) });
  // The right thumb goes down, then the left one, which slides to the right.
  await touch('touchStart', [[340, 760, 1]]); await run(3); const a = await me(); check('holding the right side is throttle', a.thr > .9 && a.mph > 25, JSON.stringify(a));
  await touch('touchStart', [[340, 760, 1], [100, 780, 2]]); await touch('touchMove', [[340, 760, 1], [150, 780, 2]]); await run(.6); const b = await me(); check('sliding the left thumb right steers right', b.steer > .7, b.steer.toFixed(2));
  if (only.includes('ride')) { await look(); await shot('2-turn'); }
  await touch('touchMove', [[340, 760, 1], [200, 780, 2]]); await touch('touchMove', [[340, 760, 1], [120, 780, 2]]); await run(.5); check('and sliding back turns left at once', (await me()).steer < -.2, (await me()).steer.toFixed(2));
  await touch('touchMove', [[340, 900, 1], [124, 780, 2]]); await run(1); const c = await me(); check('sliding the right thumb down lets the throttle go', c.thr < .3, c.thr.toFixed(2));
  await touch('touchEnd', []); await run(.6); check('lifting both thumbs lets everything go', Math.abs((await me()).steer) < .1);
  if (only.includes('ride')) { await touch('touchStart', [[340, 760, 1]]); await run(4); await look(); await shot('3-fast'); await touch('touchEnd', []); }
  await p.tap('#menu'); await p.waitForTimeout(500); if (only.includes('menu')) { await shot('4-menu'); check('the menu fits', !(await wide())); console.log('  ', await p.innerText('#state')); }
  const x0 = await me(); await p.waitForTimeout(400); const x1 = await me(); check('the ride waits behind the menu', x0.x === x1.x && x0.z === x1.z);
  await p.click('#sheet .pick button[data-k=noon]'); await p.click('#sheet .pick button[data-k=islands]'); await p.waitForTimeout(600); await run(1); await look(); if (only.includes('menu')) await shot('5-islands'); const m = await me(); check('Go to puts the ski there', Math.hypot(m.x + 215, m.z + 640) < 60, JSON.stringify(m));
  if (only.includes('race')) {
    const race = () => p.evaluate(() => { const { crew, app } = window.ride, a = crew.all.map(q => ({ n: q.name, x: q.ski.x, z: q.ski.z, v: q.ski.speed, p: q.place, d: q.passed })); return { state: crew.state, t: crew.t, all: a, me: { x: app.me.x, z: app.me.z } }; });
    await p.tap('#menu'); await p.waitForTimeout(400); await p.tap('.go.race'); await p.waitForTimeout(400); let r = await race();
    check('six on the line', r.state === 'line' && r.all.length === 6 && r.all.every(q => Math.hypot(q.x - r.me.x, q.z - r.me.z) < 22), JSON.stringify(r.all.map(q => [Math.round(q.x), Math.round(q.z)])));
    await run(1.2); await look(); await shot('8-line');
    for (let i = 0; i < 40 && (await race()).t < 0; i++) await run(.1);
    await touch('touchStart', [[340, 760, 1]]); await run(3); await look(); await shot('9-away'); await run(3); await look(); await shot('10-first-buoy'); r = await race();
    check('everybody got away', r.state === 'race' && r.all.every(q => q.v > 8), JSON.stringify(r.all.map(q => [q.n, q.v.toFixed(0), q.p, q.d])));
    // The rest of the race would take minutes to draw here, so the player is put just before the last buoy.
    await p.evaluate(() => { const { crew, app, lap } = window.ride, b = lap.buoys[0], h = Math.atan2(b.fz, b.fx); crew.me.passed = 27; crew.me.lap.next = 0; app.me.place(b.x + b.gx * 6 - b.fx * 30, b.z + b.gz * 6 - b.fz * 30, h, 25); app.chase.snap(app.me); });
    await run(2); await touch('touchEnd', []); await p.waitForTimeout(2200); await look(); await shot('11-table'); const card = await p.innerText('#card');
    check('the table shows six', (card.match(/\d(st|nd|rd|th)/g) ?? []).length >= 6, card.replace(/\s+/g, ' ').slice(0, 220)); check('the table fits', !(await wide())); await p.tap('#card .plain'); await p.waitForTimeout(400);
  }
  if (only.includes('wide')) { await p.setViewportSize({ width: 956, height: 440 }); await run(2); await look(); await look(); await shot('6-wide'); check('nothing hangs over the side when turned', !(await wide())); await p.tap('#menu'); await p.waitForTimeout(500); await shot('7-wide-menu'); await p.click('#sheet .go'); }
  check('no errors on the way', !p.faults.length, p.faults.slice(0, 3).join(' | '));
}, { built: built && resolve(built) });
console.log(bad ? `${bad} failed` : 'all passed');
process.exit(bad ? 1 : 0);
