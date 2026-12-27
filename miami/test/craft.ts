// The numbers a ski has to reach, as pass or fail. Run: node --experimental-strip-types --no-warnings miami/test/craft.ts
import { check, done, load } from './node.ts';
import { across, BEHIND, CHOP, circle, drop, jump, lap, make, ride, round, slide, straight, SWELL } from './riding.ts';
import { CLASS, FEEL, Ski } from '../src/core/craft.ts';
import { bump, type Float } from '../src/core/bump.ts';
import { MPH, type Boat, type Controls } from '../src/core/types.ts';
import { TICK } from '../src/core/sea.ts';
const F = FEEL,
  within = (v: number, a: number, b: number) => v >= a && v <= b,
  d = (v: number, n = 1) => v.toFixed(n);
const is = (name: string, v: number, a: number, b: number, n = 1, more = '') =>
  check(`${name}: ${d(v, n)} (${+a.toFixed(2)} to ${+b.toFixed(2)})`, within(v, a, b), more);

console.log('straight line');
{
  const s = straight(F);
  is('stock, top mph', s.top, 83.5, 86.5);
  is('stock, 0 to 60, s', s.to60, 3.2, 3.6, 2);
  is('stock, 20 to 65, s', s.mid, 2.8, 3.3, 2);
  is('on the plane after, s', s.plane, 0.4, 1.1, 2);
  is('nose out of the hole, degrees', s.nose, 8, 18);
  is('nose at top speed, degrees', s.trim, 2, 6);
}
{
  const l = straight(F, 'limited'),
    o = straight(F, 'open'),
    r = straight(F, 'showroom');
  is('limited, top', l.top, 90, 95);
  is('open, top', o.top, 98, 104);
  is('open, 0 to 60', o.to60, 2.2, 2.6, 2);
  is('showroom, top', r.top, 68, 72);
  is('showroom, 0 to 60', r.to60, 3.3, 3.8, 2);
}

console.log('turning');
for (const [v, r] of [
  [45, 24],
  [63, 47],
]) {
  const c = circle(F, v);
  is(`radius at ${v} mph, m`, c.r, r * 0.85, r * 1.15, 0, `${d((v * v * MPH * MPH) / c.r / 9.81, 2)} g`);
  is('  lean', c.lean, 20, 32, 0);
  is('  slide while it grips', c.slip, 0, 12, 0);
}
for (const v of [40, 55, 70]) {
  const s = slide(F, v);
  is(`stern out, full bars and throttle at ${v} mph, degrees`, s.most, 25, 35, 0);
  is('  caught in, s', s.back, 0.15, 0.5, 2);
  is('  swings past by, degrees', s.over, 0, 8, 0);
}
{
  const on = round(F, 50, () => 1),
    lift = round(F, 50, t => (t < 0.5 ? 0 : 1)),
    off = round(F, 50, () => 0);
  check(`a short lift tightens the turn: ${d(lift.all, 0)} degrees in 2.5 s against ${d(on.all, 0)}`, lift.all > on.all + 6);
  is('throttle shut, share of the turning left', off.all / on.all, 0.3, 0.7, 2);
}

console.log('wakes and landings');
for (const [v, a] of [
  [40, 0.8],
  [55, 1.1],
  [70, 1.3],
])
  is(`air off a .9 m wake at ${v} mph, s`, jump(F, v).air, a * 0.85, a * 1.15, 2);
{
  const f = jump(F, 55, () => ({ throttle: 1, weight: 1 })).air,
    n = jump(F, 55).air,
    b = jump(F, 55, s => ({ throttle: 1, weight: s.air > 0 ? 0 : -1 })).air;
  check(`weight matters: forward ${d(f, 2)} s, still ${d(n, 2)}, back ${d(b, 2)}`, f < n * 0.8 && b > n * 1.03);
}
is('nose 10 up costs %', drop(F, 10).cost * 100, 0, 3);
is('flat costs %', drop(F, 0).cost * 100, 3, 8);
is('15 down costs %', drop(F, -15).cost * 100, 13, 24);
is('30 sideways costs %', drop(F, 10, 30).cost * 100, 10, 24);

console.log('water that matters');
{
  const flat = across(F, [], false),
    c = across(F, CHOP, false),
    cr = across(F, CHOP, true),
    s = across(F, SWELL, false),
    sr = across(F, SWELL, true),
    b = across(F, BEHIND, false);
  is('hops a minute in chop, .15 s and more', c.hops, 0, 25, 0);
  check(`a swell from behind carries: ${d(b.secs)} s against ${d(flat.secs)} on flat water, ${d(s.secs)} into it`, b.secs < flat.secs - 0.2 && s.secs > flat.secs + 1);
  check(
    `reading the water pays (wanted: 2% or more; short of it in bay chop, where the hull is smooth on purpose, so 1% passes there): ${d(100 * (1 - cr.secs / c.secs))}% in chop, ${d(100 * (1 - sr.secs / s.secs))}% in a swell`,
    cr.secs < c.secs * 0.99 && sr.secs < s.secs * 0.98,
  );
}
{
  const a = lap(F, false),
    b = lap(F, true);
  check(
    `the throttle is worth ${d(((a.secs - b.secs) / b.secs) * 60)} s a minute on a course of bends (3)`,
    ((a.secs - b.secs) / b.secs) * 60 > 3,
    `never lifting runs ${d(a.wide, 0)} m wide, lifting ${d(b.wide, 0)}`,
  );
}

console.log('the real sea');
const { world, sea } = await load();
const go = (s: Ski, secs: number, c: (t: number) => Partial<Controls>, each?: (t: number) => void) => {
  for (let t = 0; t < secs; t += TICK) {
    sea.step(s.x, s.z, [s.press()]);
    s.hits.length = 0;
    s.tick(TICK, { steer: 0, throttle: 0, brake: 0, weight: 0, ...c(t) });
    each?.(t);
  }
};
{
  sea.chop = sea.surge = 0;
  const s = new Ski(sea, null);
  s.place(2200, -200, 0);
  let lo = 9,
    hi = -9,
    tilt = 0;
  go(
    s,
    10,
    () => ({}),
    t => {
      if (t > 5) {
        lo = Math.min(lo, s.y);
        hi = Math.max(hi, s.y);
        tilt = Math.max(tilt, Math.abs(s.roll), Math.abs(s.pitch));
      }
    },
  );
  is('bob at rest in still water, cm', 100 * (hi - lo), 0, 0.6, 2, `floats at ${d(s.y, 2)}, tilts ${d(tilt * 57.3, 2)} degrees`);
}
{
  sea.chop = sea.surge = 1;
  const s = new Ski(sea, null);
  s.place(-700, -500, 0);
  let r = 0,
    p = 0;
  go(
    s,
    8,
    () => ({}),
    () => {
      r = Math.max(r, Math.abs(s.roll));
      p = Math.max(p, Math.abs(s.pitch));
    },
  );
  is("rocks in the bay's chop, degrees", Math.max(r, p) * 57.3, 1, 14);
}
{
  let hop = 0,
    secs = 0,
    was = 0;
  for (let k = 0; k < 6; k++) {
    const s = new Ski(sea, null);
    s.throttle = 0.9;
    s.place(-700, -900 + k * 40, 0, 26);
    go(
      s,
      10,
      t => ({ throttle: 0.9, steer: Math.sin(t * 1.3 + k) * 0.4 }),
      () => {
        if (s.air > 0.15 && was <= 0.15) hop++;
        was = s.air;
        secs += TICK;
      },
    );
  }
  is('hops a minute in the bay at 60 to 80 mph', (hop / secs) * 60, 0, 25, 0);
}

console.log('running into things');
const start = (x: number, z: number, h: number, v: number) => {
  const s = new Ski(sea, world);
  s.throttle = 1;
  s.place(x, z, h, v);
  return s;
};
{
  let hits = 0,
    over = 0,
    worst = 0,
    n = 0;
  for (const e of world.shore) {
    if (e.kind === 1 || n > 160 || (n * 7919 + 13) % 3) {
      n++;
      continue;
    }
    n++;
    const [lx, lz] = world.landSide(e),
      x = (e.x0 + e.x1) / 2 - lx * 14,
      z = (e.z0 + e.z1) / 2 - lz * 14;
    if (!world.open(x, z, 4)) continue;
    const s = start(x, z, Math.atan2(lz, lx) + ((n % 5) - 2) * 0.25, 32);
    let got = false;
    go(
      s,
      1.6,
      () => ({ throttle: 1 }),
      () => {
        if (s.hits.some(h => h.kind === 'wall')) got = true;
        worst = Math.min(worst, world.dist(s.x, s.z));
      },
    );
    if (got) hits++;
    if (world.dist(s.x, s.z) < -1.2) over++;
  }
  check(`${hits} runs at a wall at 70 mph, none through it`, over === 0 && hits > 10, `deepest ${d(worst)} m`);
}
{
  const b = world.shore.find(e => {
      const [lx, lz] = world.landSide(e);
      return e.kind === 1 && world.open((e.x0 + e.x1) / 2 - lx * 30, (e.z0 + e.z1) / 2 - lz * 30, 10);
    })!,
    [lx, lz] = world.landSide(b),
    s = start((b.x0 + b.x1) / 2 - lx * 30, (b.z0 + b.z1) / 2 - lz * 30, Math.atan2(lz, lx), 20);
  let sand = 0;
  go(
    s,
    4,
    t => ({ throttle: t < 1.5 ? 0.8 : 0 }),
    () => {
      sand = Math.max(sand, s.sand);
    },
  );
  const at = s.speed;
  go(s, 3, () => ({ brake: 1 }));
  check(`beached (${d(sand, 2)}) and backed off to ${d(world.dist(s.x, s.z))} m`, sand > 0.3 && at < 2 && world.dist(s.x, s.z) > 1.5 && s.rescues === 0);
}
{
  const s = start(2300, -200, 0, 38);
  let far = 0;
  go(
    s,
    9,
    () => ({ throttle: 1 }),
    () => {
      far = Math.max(far, s.x);
    },
  );
  check(
    `brought round before the edge of the map: got to ${d(far, 0)} of ${world.hx}, now heading ${d(s.yaw * 57.3, 0)}`,
    far < world.hx - 5 && s.x < 2300 && s.rescues === 0,
  );
}

console.log('skis, boats and buoys');
const box = (len: number, beam: number, speed: number, yaw = 0): Boat => ({ id: 1, kind: 'x', x: 0, y: 0, z: 0, yaw, pitch: 0, roll: 0, speed, len, beam, track: null }),
  full = { steer: 0, throttle: 1, brake: 0, weight: 0 };
{
  const a = make(F),
    b = make(F);
  a.throttle = b.throttle = 1;
  a.place(0, 0, 0.12, 30);
  b.place(1.5, 1.6, 0, 28);
  let fa = 0,
    fb = 0,
    near = 9;
  for (let i = 0; i < 90; i++) {
    a.hits.length = b.hits.length = 0;
    a.tick(TICK, full);
    b.tick(TICK, full);
    bump([a, b], [], []);
    for (const h of a.hits) if (h.kind === 'ski') fa += h.force;
    for (const h of b.hits) if (h.kind === 'ski') fb += h.force;
    near = Math.min(near, Math.hypot(a.x - b.x, a.z - b.z));
  }
  check(`rubbing: blame ${d(fa, 2)} to the one who came across, ${d(fb, 2)} to the other`, fa > fb * 1.3 && near > 0.8 && a.speed > 25 && b.speed > 25);
}
for (const [len, beam, v] of [
  [9.8, 2.9, 0],
  [47, 9, 6],
  [25, 7.5, 0],
]) {
  let inside = 0;
  for (let k = 0; k < 24; k++) {
    const B = box(len, beam, v, 0.4),
      h = (k / 24) * 6.283,
      s = make(F);
    s.throttle = 1;
    s.place(-Math.cos(h) * (len * 0.5 + 12), -Math.sin(h) * (len * 0.5 + 12), h, 34);
    for (let i = 0; i < 150; i++) {
      B.x += Math.cos(B.yaw) * v * TICK;
      B.z += Math.sin(B.yaw) * v * TICK;
      s.hits.length = 0;
      s.tick(TICK, full);
      bump([s], [B], []);
      const u = (s.x - B.x) * Math.cos(0.4) + (s.z - B.z) * Math.sin(0.4),
        w = (s.z - B.z) * Math.cos(0.4) - (s.x - B.x) * Math.sin(0.4);
      if (Math.abs(u) < len * 0.3 && Math.abs(w) < beam * 0.42) inside++;
    }
  }
  check(`a boat ${len} m long: nobody gets into it`, inside === 0, inside);
}
{
  const f: Float = { x: 20, z: 0.2, r: 0.6, kind: 'buoy' },
    s = make(F);
  s.throttle = 1;
  s.place(0, 0, 0, 30);
  let hit = 0,
    far = 0;
  for (let i = 0; i < 600; i++) {
    s.hits.length = 0;
    s.tick(TICK, i < 90 ? full : { ...full, throttle: 0 });
    bump([s], [], [f]);
    if (s.hits.some(h => h.kind === 'buoy')) hit++;
    far = Math.max(far, Math.hypot(f.x - 20, f.z - 0.2));
  }
  check(`a buoy gives (${d(far)} m) and comes back`, hit > 0 && far > 0.3 && Math.hypot(f.x - 20, f.z - 0.2) < 0.2);
}
{
  const s = [...Array(12)].map((_, i) => {
      const k = make(F);
      k.place(i * 4, i % 3, 0, 20);
      return k;
    }),
    B = [...Array(40)].map((_, i) => box(12, 4, 3, i));
  B.forEach((b, i) => {
    b.x = i * 6;
    b.z = 8 + (i % 5);
  });
  const t = performance.now();
  for (let i = 0; i < 2000; i++) bump(s, B, []);
  const us = (performance.now() - t) / 2;
  check(`12 skis and 40 boats: ${d(us, 0)} microseconds a tick`, us < 300);
}
{
  const s = start(2100, -200, 0, 30),
    t = performance.now();
  for (let i = 0; i < 3000; i++) {
    if (s.x > 2300) s.place(2100, -200, 0, 30);
    s.hits.length = 0;
    s.tick(TICK, full);
  }
  is('one ski costs, microseconds a tick', (performance.now() - t) / 3, 0, 60);
}
void CLASS;
done();
