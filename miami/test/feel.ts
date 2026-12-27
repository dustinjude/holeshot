// Prints how each feel rides, side by side, then lets six hundred riders loose in the real bay to look for dead ends and broken numbers.
// Run: node --experimental-strip-types --no-warnings miami/test/feel.ts [quick]
import { FEEL, FEELS } from '../src/core/craft.ts';
import { across, BEHIND, CHOP, circle, drop, jump, lap, round, slalom, slide, straight, SWELL } from './riding.ts';
const rows: [string, string[]][] = [],
  names = ['FEEL', ...Object.keys(FEELS)],
  all = [FEEL, ...Object.values(FEELS)],
  n = (v: number, d = 1) => (v ?? NaN).toFixed(d);
const row = (name: string, f: (k: typeof FEEL) => string) => rows.push([name, all.map(f)]);
row('0-60 s | 20-65 s', f => {
  const s = straight(f);
  return `${n(s.to60, 2)} | ${n(s.mid, 2)}`;
});
row('top mph | nose out of the hole, trim', f => {
  const s = straight(f);
  return `${n(s.top)} | ${n(s.nose, 0)}, ${n(s.trim)}`;
});
row('on the plane after s', f => n(straight(f).plane, 2));
for (const v of [45, 63])
  row(`circle at ${v}: m | lean, slip`, f => {
    const c = circle(f, v);
    return `${n(c.r, 0)} | ${n(c.lean, 0)}, ${n(c.slip, 0)}`;
  });
for (const v of [40, 55, 70])
  row(`slide from ${v}: deg, lean | caught s, over`, f => {
    const s = slide(f, v);
    return `${n(s.most, 0)}, ${n(s.lean, 0)} | ${n(s.back, 2)}, ${n(s.over, 0)}`;
  });
row('from 50, full bars: throttle on, deg 1, 2.5 s', f => {
  const r = round(f, 50, () => 1);
  return `${n(r.one, 0)}, ${n(r.all, 0)}`;
});
row('  lift for .5 s, then on', f => {
  const r = round(f, 50, t => (t < 0.5 ? 0 : 1));
  return `${n(r.one, 0)}, ${n(r.all, 0)}`;
});
row('  throttle shut', f => {
  const r = round(f, 50, () => 0);
  return `${n(r.one, 0)}, ${n(r.all, 0)}`;
});
for (const v of [40, 55, 70])
  row(`wake .9 m at ${v}: air s, m | nose, bounce s, lost mph`, f => {
    const j = jump(f, v);
    return `${n(j.air, 2)}, ${n(j.high)} | ${n(j.land, 0)}, ${n(j.again, 2)}, ${n(j.lost, 0)}`;
  });
row(
  '  at 55: weight fwd, back',
  f => `${n(jump(f, 55, () => ({ throttle: 1, weight: 1 })).air, 2)}, ${n(jump(f, 55, s => ({ throttle: 1, weight: s.air > 0 ? 0 : -1 })).air, 2)}`,
);
row("  a ski's wake .3 m at 55: air s", f => n(jump(f, 55, undefined, 0.3, 1.8).air, 2));
row('landing cost %: nose 10, 0, -15 | 30 sideways', f => `${[10, 0, -15].map(a => n(drop(f, a).cost * 100, 0)).join(', ')} | ${n(drop(f, 10, 30).cost * 100, 0)}`);
row('slalom at 60 m: s, mph, slip', f => {
  const s = slalom(f);
  return `${n(s.secs)}, ${n(s.mph, 0)}, ${n(s.slip, 0)}`;
});
row('800 m of chop: s | hops a min, air %, g', f => {
  const a = across(f, CHOP, false);
  return `${n(a.secs)} | ${n(a.hops, 0)}, ${n(a.flying * 100, 0)}, ${n(a.rough)}`;
});
row('  read by a good rider: s', f => n(across(f, CHOP, true).secs));
row('800 m into a swell, with it: s', f => `${n(across(f, SWELL, false).secs)}, ${n(across(f, BEHIND, false).secs)} (flat ${n(across(f, [], false).secs)})`);
row('  read by a good rider: s', f => `${n(across(f, SWELL, true).secs)}, ${n(across(f, BEHIND, true).secs)}`);
row('lap: never lifts, lifts (furthest off line m)', f => {
  const a = lap(f, false),
    b = lap(f, true);
  return `${n(a.secs)} (${n(a.wide, 0)}), ${n(b.secs)} (${n(b.wide, 0)})`;
});
const w = Math.max(...rows.map(r => r[0].length)) + 2;
console.log(' '.repeat(w) + names.map(x => x.padEnd(26)).join(''));
for (const [a, b] of rows) console.log(a.padEnd(w) + b.map(x => x.padEnd(26)).join(''));

// Six hundred riders in random places, at random hours, doing random things, among moving boats. Nobody may get stuck, leave the water or break the numbers.
if (process.argv[2] === 'quick') process.exit(0);
const { load } = await import('./node.ts'),
  { Ski } = await import('../src/core/craft.ts'),
  { bump } = await import('../src/core/bump.ts'),
  { clamp, rng } = await import('../src/core/types.ts'),
  { TICK } = await import('../src/core/sea.ts'),
  { Chase } = await import('../src/game/camera.ts'),
  THREE = await import('three');
const { world, sea } = await load(),
  r = rng(+(process.argv[2] ?? 7)),
  t0 = performance.now(),
  SECS = 30,
  LOT = 50;
let broken = 0,
  stuck = 0,
  ashore = 0,
  saved = 0,
  hits = 0,
  count = 0,
  inBoat = 0,
  wetCam = 0,
  badCam = 0,
  looks = 0;
const where: string[] = [];
for (let lot = 0; lot < 12; lot++) {
  sea.chop = r() * 1.6;
  sea.surge = r() * 1.6;
  const skis: InstanceType<typeof Ski>[] = [],
    hands: { steer: number; throttle: number; brake: number; weight: number; next: number; dull: boolean }[] = [],
    marks: { x: number; z: number; push: number }[] = [],
    boats = [...Array(14)].map((_, i) => ({
      id: i,
      kind: 'x',
      x: 0,
      y: 0,
      z: 0,
      yaw: r() * 6.3,
      pitch: 0,
      roll: 0,
      speed: i % 3 ? r() * 12 : 0,
      len: 8 + r() * r() * 45,
      beam: 3 + r() * 5,
      track: null,
    }));
  for (let k = 0; k < LOT; k++) {
    const s = new Ski(sea, world, ['rental', 'stock', 'open'][k % 3], all[k % 4]);
    let x, z;
    do {
      x = (r() * 2 - 1) * world.hx;
      z = (r() * 2 - 1) * world.hz;
    } while (!world.open(x, z, 2.5));
    s.place(x, z, r() * 6.3, r() * 35);
    skis.push(s);
    marks.push({ x, z, push: 0 });
    hands.push({ steer: 0, throttle: 1, brake: 0, weight: 0, next: 0, dull: k % 5 === 0 });
  }
  const cams = skis.slice(0, 12).map((s, i) => {
    const chase = new Chase();
    chase.snap(s);
    return { chase, s, cam: new THREE.PerspectiveCamera(70, i % 2 ? 0.46 : 2.17, 0.25, 9000) };
  });
  boats.forEach((b, i) => {
    const s = skis[i * 3];
    b.x = s.x + (r() - 0.5) * 120;
    b.z = s.z + (r() - 0.5) * 120;
  });
  for (let i = 0; i < SECS * 60; i++) {
    if (i % 60 === 0) for (const b of boats) if (r() < 0.1) b.yaw += r() - 0.5;
    for (const b of boats) {
      b.x += Math.cos(b.yaw) * b.speed * TICK;
      b.z += Math.sin(b.yaw) * b.speed * TICK;
    }
    sea.step(
      skis[0].x,
      skis[0].z,
      skis.slice(0, 8).map(s => s.press()),
    );
    for (let k = 0; k < LOT; k++) {
      const h = hands[k],
        s = skis[k];
      if ((h.next -= TICK) < 0) {
        h.next = 0.1 + r() * 2;
        const q = h.dull ? 0.1 : 1;
        h.steer = clamp((r() * 2.6 - 1.3) * q, -1, 1);
        h.throttle = h.dull ? 1 : clamp(r() * 1.6 - 0.2, 0, 1);
        h.brake = !h.dull && r() < 0.12 ? 1 : 0;
        h.weight = clamp((r() * 2.4 - 1.2) * q, -1, 1);
      }
      s.hits.length = 0;
      try {
        s.tick(TICK, h);
      } catch (e) {
        broken++;
        s.place(-700, -500, 0);
        console.log(e);
      }
    }
    bump(skis, boats, []);
    for (const { chase, s, cam } of cams) {
      // the camera must stay out of the water, posts, houses and boats
      if (i % 400 === 0) chase.lookBack = r() < 0.3 ? 1 : 0;
      chase.update(cam, s, TICK, sea);
      const p = cam.position;
      looks++;
      if (!Number.isFinite(p.x + p.y + p.z) || p.y < sea.height(p.x, p.z) + 0.25) wetCam++;
      let bad = world.ground(p.x, p.z) === 7 && p.y < 5;
      world.near(p.x, p.z, 2, q => {
        if (q.kind === 'post' && Math.hypot(p.x - q.x0, p.z - q.z0) < q.r) bad = true;
      });
      for (const b of boats) {
        const u = (p.x - b.x) * Math.cos(b.yaw) + (p.z - b.z) * Math.sin(b.yaw),
          v = (p.z - b.z) * Math.cos(b.yaw) - (p.x - b.x) * Math.sin(b.yaw);
        if (Math.abs(u) < b.len * 0.3 && Math.abs(v) < b.beam * 0.45) bad = true;
      }
      if (bad) badCam++;
    }
    skis.forEach((s, k) => {
      hits += s.hits.length;
      if (!Number.isFinite(s.x + s.y + s.z + s.yaw + s.pitch + s.roll + s.speed) || Math.abs(s.y) > 25) broken++;
      const m = marks[k];
      m.push += hands[k].throttle > 0.5 && hands[k].brake === 0 ? TICK : 0;
      if (Math.hypot(s.x - m.x, s.z - m.z) > 7) {
        m.x = s.x;
        m.z = s.z;
        m.push = 0;
      } else if (m.push > 9) {
        stuck++;
        m.push = 0;
        where.push(`stuck at ${s.x.toFixed(0)},${s.z.toFixed(0)} shore ${world.dist(s.x, s.z).toFixed(1)}`);
      }
    });
  }
  for (const s of skis) {
    count++;
    saved += s.rescues;
    if (world.dist(s.x, s.z) < (s.sand > 0 ? -10 : -1)) {
      ashore++;
      where.push(`ashore at ${s.x.toFixed(0)},${s.z.toFixed(0)}`);
    }
    for (const b of boats) {
      const u = (s.x - b.x) * Math.cos(b.yaw) + (s.z - b.z) * Math.sin(b.yaw),
        v = (s.z - b.z) * Math.cos(b.yaw) - (s.x - b.x) * Math.sin(b.yaw);
      if (Math.abs(u) < b.len * 0.3 && Math.abs(v) < b.beam * 0.4) inBoat++;
    }
  }
}
console.log(
  `\n${count} riders for ${SECS} s each: ${broken} broken, ${stuck} stuck, ${ashore} ashore, ${inBoat} inside a boat, ${saved} lifted back to open water, ${hits} knocks (${((performance.now() - t0) / 1000).toFixed(0)} s)`,
);
console.log(`the camera: ${looks} pictures, ${wetCam} too close to the water, ${badCam} inside something`);
for (const w of where.slice(0, 12)) console.log('  ' + w);
process.exit(broken || stuck || ashore || inBoat || wetCam || badCam > looks * 0.001 ? 1 : 0);
