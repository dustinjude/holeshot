// The set pieces that measure how a ski rides, used by craft.ts (pass or fail) and feel.ts (a table for each feel).
// Most run on made-up water with an exact shape, so that the numbers do not depend on the weather.
import { Ski, FEEL, HALF, type Feel } from '../src/core/craft.ts';
import { clamp, G, MPH, wrapPi, type Controls, type Water } from '../src/core/types.ts';
import { TICK, type Sea } from '../src/core/sea.ts';

type Wave = { a: number; l: number; d: number; p?: number }; // height over the mean, length, the way it runs, where it starts
/** Water of an exact shape: waves, and one straight ridge across x = 0, `h` high and `w` wide each side. */
export class Pool {
  t = 0;
  h = 0;
  w = 4.6;
  waves: { a: number; k: number; o: number; c: number; s: number; p: number }[];
  constructor(waves: Wave[] = [], h = 0, w = 4.6) {
    this.h = h;
    this.w = w;
    this.waves = waves.map(q => {
      const k = (2 * Math.PI) / q.l;
      return { a: q.a, k, o: Math.sqrt(G * k), c: Math.cos(q.d), s: Math.sin(q.d), p: q.p ?? 0 };
    });
  }
  at(x: number, z: number, o: Water & { p?: number }) {
    let y = 0,
      sx = 0,
      sz = 0,
      vy = 0;
    for (const q of this.waves) {
      const f = q.k * (q.c * x + q.s * z) - q.o * this.t + q.p,
        C = q.a * Math.cos(f);
      y += q.a * Math.sin(f);
      sx += C * q.k * q.c;
      sz += C * q.k * q.s;
      vy -= C * q.o;
    }
    const u = x / this.w;
    if (this.h && Math.abs(u) < 1.6) {
      const e = this.h * Math.exp(-u * u * 2.2);
      y += e;
      sx += (-e * 4.4 * u) / this.w;
    }
    o.y = y;
    o.sx = sx;
    o.sz = sz;
    o.vy = vy;
    o.p = 0;
    return o;
  }
  height(x: number, z: number) {
    return this.at(x, z, { y: 0, sx: 0, sz: 0, vy: 0 }).y;
  }
}
const still = new Pool(),
  C = (c: Partial<Controls>): Controls => ({ steer: 0, throttle: 0, brake: 0, weight: 0, ...c }),
  DEG = 57.3;
export const make = (f: Feel, p: Pool = still, c = 'stock') => new Ski(p as unknown as Sea, null, c, f);
export const ride = (s: Ski, secs: number, c: (t: number) => Partial<Controls>, each?: (t: number) => boolean | void) => {
  const n = Math.round(secs / TICK);
  for (let i = 0; i < n; i++) {
    const t = i * TICK;
    (s.sea as unknown as Pool).t += TICK;
    s.hits.length = 0;
    s.tick(TICK, C(c(t)));
    if (each?.(t)) return t;
  }
  return secs;
};
const slip = (s: Ski) => Math.atan2(-s.slide, Math.max(1, s.speed)) * DEG; // positive: the stern is out to the left in a right turn
const hold = (s: Ski, mph: number) => clamp(0.5 + (mph * MPH - s.speed) * 0.35, 0, 1);
/** A ski that has been running straight at a speed for a while. */
const running = (f: Feel, mph: number, c = 'stock') => {
  const s = make(f, still, c);
  s.throttle = 0.6;
  s.place(0, 0, 0, mph * MPH);
  ride(s, 1.2, () => ({ throttle: hold(s, mph) }));
  s.yaw = s.z = 0;
  return s;
};

export function straight(f: Feel, c = 'stock') {
  const s = make(f, still, c);
  s.place(0, 0, 0);
  ride(s, 1, () => ({}));
  const at: Record<number, number> = {};
  let nose = 0,
    plane = 0;
  ride(
    s,
    26,
    () => ({ throttle: 1 }),
    t => {
      for (const v of [20, 60, 65]) if (!at[v] && s.speed > v * MPH) at[v] = t;
      nose = Math.max(nose, s.pitch * DEG);
      if (!plane && s.plane > 0.9) plane = t;
    },
  );
  return { to60: at[60], mid: at[65] - at[20], top: s.speed / MPH, nose, plane, trim: s.pitch * DEG };
}
/** Full bars with the throttle used to hold the speed. */
export function circle(f: Feel, mph: number) {
  const s = running(f, mph);
  let a0 = 0,
    d = 0,
    n = 0,
    lean = 0,
    sl = 0;
  ride(
    s,
    4,
    () => ({ throttle: hold(s, mph), steer: 1 }),
    t => {
      if (t > 1.6) {
        if (!n) a0 = s.yaw;
        d += Math.hypot(s.vx, s.vz) * TICK;
        lean += s.roll;
        sl += slip(s);
        n++;
      }
    },
  );
  return { r: d / (s.yaw - a0), mph: s.speed / MPH, lean: (lean / n) * DEG, slip: sl / n };
}
/** Full bars and full throttle for a while, then the bars let go and the throttle eased: how far the stern comes out, and how long it takes to come back. */
export function slide(f: Feel, mph: number, secs = 1.7) {
  const s = running(f, mph);
  let most = 0,
    lean = 0,
    when = 0;
  ride(
    s,
    secs,
    () => ({ steer: 1, throttle: 1 }),
    t => {
      if (slip(s) > most) {
        most = slip(s);
        when = t;
      }
      lean = Math.max(lean, s.roll * DEG);
    },
  );
  const end = slip(s),
    turned = s.yaw * DEG,
    v = s.speed / MPH;
  let over = 0;
  const back = ride(
    s,
    2,
    () => ({ throttle: 0.6 }),
    () => slip(s) < 8,
  );
  ride(
    s,
    1,
    () => ({ throttle: 0.6 }),
    () => {
      over = Math.min(over, slip(s));
    },
  );
  return { most, when, end, lean, turned, v, back, over: -over };
}
/** From a speed, full bars, throttle as given: how far round it is after 1 and 2.5 seconds. */
export function round(f: Feel, mph: number, thr: (t: number) => number, w = 0) {
  const s = running(f, mph);
  let a = 0;
  ride(
    s,
    2.5,
    t => ({ steer: 1, throttle: thr(t), weight: w }),
    t => {
      if (t < 1) a = s.yaw;
    },
  );
  return { one: a * DEG, all: s.yaw * DEG, mph: s.speed / MPH };
}
/** Over the ridge at a speed: seconds and metres of air, the nose at the landing, the bounce after it, and the speed it cost against the same ride on flat water. */
export function jump(f: Feel, mph: number, how: (s: Ski) => Partial<Controls> = () => ({ throttle: 1 }), h = 0.9, w = 4.6) {
  const over = leap(f, mph, how, h, w);
  return { ...over, lost: (leap(f, mph, () => ({ throttle: 1 }), 0, w).v - over.v) / MPH };
}
function leap(f: Feel, mph: number, how: (s: Ski) => Partial<Controls>, h: number, w: number) {
  const s = make(f, new Pool([], h, w));
  let air = 0;
  let high = 0;
  let land = 0;
  let again = 0;
  let was = 0;
  let down = false;
  s.throttle = 0.5;
  s.place(-60, 0, 0, mph * MPH);
  const each = () => {
    if (was > 0.4 && s.air === 0) down = true;
    if (down) again = Math.max(again, s.air);
    if (!down && s.air > air) {
      air = s.air;
      land = s.pitch * DEG;
    }
    high = Math.max(high, s.y - 0.22 - s.sea.height(s.x, 0));
    was = s.air;
    return s.x > 90;
  };
  ride(s, 9, () => (s.x < -8 ? { throttle: hold(s, mph) } : how(s)), each);
  return { air, high, land, again, v: s.speed };
}
/** Drops the ski from a height at a nose angle and a sideways angle: the share of its speed that the landing costs. */
export function drop(f: Feel, nose: number, side = 0, from = 1.4) {
  const s = make(f);
  s.throttle = 1;
  s.place(0, 0, 0, 26);
  s.y = from;
  s.air = 0.3;
  s.pitch = nose / DEG;
  s.yaw = side / DEG;
  const lv = { ...f, level: 0 };
  s.feel = lv;
  let before = 0,
    hit = '';
  ride(
    s,
    2,
    () => ({ throttle: 1 }),
    () => {
      if (s.air > 0) {
        before = Math.hypot(s.vx, s.vz);
        s.pitch = nose / DEG;
        s.vpitch = 0;
      } else {
        hit = s.hits[0]?.kind ?? '';
        return true;
      }
    },
  );
  return { cost: 1 - Math.hypot(s.vx, s.vz) / before, hit };
}
/** Round buoys 60 m apart in a line, passing each one alternately: the rider aims at a spot beside the next buoy and lifts when he cannot make it. Seconds for ten, and how many he missed. */
export function slalom(f: Feel, gap = 60, wide = 5) {
  let best = { secs: 99, mph: 0, miss: 99, slip: 0 };
  for (const want of [36, 40, 44, 48, 51, 54, 57, 60, 63, 66, 69, 72, 75, 78, 81]) {
    const s = running(f, want);
    s.x = -gap;
    let k = 0,
      miss = 0,
      sl = 0,
      t1 = 0;
    ride(
      s,
      40,
      () => {
        const side = k % 2 ? 1 : -1,
          bx = k * gap,
          ahead = clamp((bx - s.x) / gap, 0, 1),
          nx = bx + gap,
          tx = ahead > 0.12 ? bx : nx,
          tz = ahead > 0.12 ? side * (wide + 0.3) : -side * (wide + 0.3);
        const e = wrapPi(Math.atan2(tz - s.z, tx - s.x) - Math.atan2(s.vz, s.vx));
        return { steer: clamp(e * 5 - s.vyaw * 0.12, -1, 1), throttle: hold(s, want) };
      },
      t => {
        const side = k % 2 ? 1 : -1;
        sl = Math.max(sl, Math.abs(slip(s)));
        if (s.x > k * gap) {
          const off = s.z * side;
          if (off < 0.9 || off > 11) miss++;
          if (++k === 11) {
            t1 = t;
            return true;
          }
        }
      },
    );
    if (miss === 0 && t1 && t1 < best.secs) best = { secs: t1, mph: want, miss, slip: sl };
  }
  return best;
}
/** The bay's chop as a pattern: Dustin would call it a light chop, .25 m from trough to crest. */
export const CHOP: Wave[] = [
  { a: 0.06, l: 11, d: 0.35 },
  { a: 0.05, l: 16, d: -0.9, p: 2 },
  { a: 0.035, l: 6, d: 2, p: 1 },
  { a: 0.03, l: 4.1, d: 2.9, p: 4 },
];
export const SWELL: Wave[] = [
    { a: 0.35, l: 34, d: Math.PI },
    { a: 0.06, l: 9, d: 2.2, p: 1 },
  ],
  BEHIND: Wave[] = [
    { a: 0.35, l: 34, d: 0.12 },
    { a: 0.06, l: 9, d: 1.2, p: 1 },
  ];
const line = (s: Ski) => clamp(-wrapPi(s.yaw) * 2.2 - s.vyaw * 0.3 - s.z * 0.02, -0.6, 0.6);
/** `far` metres straight ahead over some water. With `read` the rider looks half a second ahead in his head, many ways, and picks the best use of weight and throttle. */
export function across(f: Feel, waves: Wave[], read: boolean, far = 800) {
  const p = new Pool(waves),
    s = make(f, p);
  s.throttle = 1;
  s.place(0, 0, 0, 27);
  let hops = 0,
    was = 0,
    flying = 0,
    rough = 0,
    vy = 0,
    act: Partial<Controls> = { throttle: 1 },
    next = 0;
  const secs = ride(
    s,
    90,
    t => {
      if (read && t >= next) {
        next = t + 0.12;
        let top = -1e9;
        for (const w of [0, -1, 1, 0.5])
          for (const th of [1, 0.3]) {
            const q = s.copy(),
              t0 = p.t;
            ride(q, 0.15, () => ({ throttle: th, weight: w, steer: line(q) }));
            ride(q, 0.8, () => ({ throttle: 1, steer: line(q) }));
            const worth = q.x + q.vx * 1.2 - (q.air > 0.1 ? 0.4 : 0);
            p.t = t0;
            if (worth > top) {
              top = worth;
              act = { throttle: th, weight: w };
            }
          }
      }
      return { ...act, steer: line(s) };
    },
    () => {
      if (s.air > 0.15 && was <= 0.15) hops++;
      if (s.air > 0) flying += TICK;
      was = s.air;
      rough += ((s.vy - vy) / TICK) ** 2;
      vy = s.vy;
      return s.x > far;
    },
  );
  return { secs, mph: far / secs / MPH, hops: (hops / secs) * 60, flying: flying / secs, rough: Math.sqrt((rough / secs) * TICK) / 9.81 };
}
/** A lap of a course of buoys that cannot be ridden flat out. The rider chases a spot ahead on the line round them; a careful one works out how fast each bend can be taken and lifts for it, and eases off when the stern comes out, the other never lifts. */
export function lap(f: Feel, lifts: boolean): { secs: number; wide: number } {
  if (!lifts) return once(f, false, 9);
  let best = { secs: 99, wide: 99 };
  for (const g of [1.4, 1.6, 1.8, 2, 2.2, 2.5, 2.8]) {
    const r = once(f, true, g);
    if (r.secs < best.secs) best = r;
  }
  return best;
}
function once(f: Feel, lifts: boolean, g: number) {
  const B: [number, number][] = [
      [0, 0],
      [170, 0],
      [260, 40],
      [250, 120],
      [160, 130],
      [60, 90],
      [-40, 130],
      [-150, 120],
      [-170, 40],
      [-90, 0],
    ],
    N = 400,
    P: [number, number][] = [],
    n = B.length;
  for (let i = 0; i < N; i++) {
    const u = (i / N) * n,
      k = Math.floor(u),
      v = u - k,
      q = (j: number) => B[(k + j + n) % n],
      m = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (c - a) * v + (2 * a - 5 * b + 4 * c - d) * v * v + (3 * b - a - 3 * c + d) * v ** 3);
    P.push([m(q(-1)[0], q(0)[0], q(1)[0], q(2)[0]), m(q(-1)[1], q(0)[1], q(1)[1], q(2)[1])]);
  }
  const L = P.map((p, i) => Math.hypot(P[(i + 1) % N][0] - p[0], P[(i + 1) % N][1] - p[1])),
    turn = P.map((p, i) => {
      const a = P[(i - 4 + N) % N],
        b = P[(i + 4) % N];
      return Math.abs(wrapPi(Math.atan2(b[1] - p[1], b[0] - p[0]) - Math.atan2(p[1] - a[1], p[0] - a[0]))) / (Math.hypot(b[0] - a[0], b[1] - a[1]) / 2);
    });
  const lim = turn.map(k => Math.sqrt((g * 9.81) / Math.max(k, 1e-3)));
  for (let r = 0; r < 2; r++) for (let i = N - 1; i >= 0; i--) lim[i] = Math.min(lim[i], Math.sqrt(lim[(i + 1) % N] ** 2 + 2 * 5 * L[i]));
  const s = make(f);
  s.throttle = 1;
  s.place(P[0][0], P[0][1], Math.atan2(P[1][1] - P[0][1], P[1][0] - P[0][0]), 24);
  let i = 0,
    laps = 0,
    t0 = 0,
    wide = 0,
    end = 0;
  ride(
    s,
    160,
    () => {
      let j = i,
        d = 0;
      const far = 5 + s.speed * 0.42;
      while (d < far) {
        d += L[j];
        j = (j + 1) % N;
      }
      const e = wrapPi(Math.atan2(P[j][1] - s.z, P[j][0] - s.x) - Math.atan2(s.vz, s.vx));
      const v = Math.hypot(s.vx, s.vz),
        over = v - lim[i];
      return {
        steer: clamp(e * 3.2 - s.vyaw * 0.1, -1, 1),
        throttle: !lifts ? 1 : clamp(1 - Math.max(0, over) * 0.6 - Math.max(0, Math.abs(slip(s)) - 14) * 0.05, 0, 1),
        brake: lifts && over > 4 ? 1 : 0,
      };
    },
    t => {
      let b = 1e9,
        bi = i;
      for (let k = 0; k < 24; k++) {
        const j = (i + k) % N,
          d = Math.hypot(P[j][0] - s.x, P[j][1] - s.z);
        if (d < b) {
          b = d;
          bi = j;
        }
      }
      if (bi < i - N / 2) {
        laps++;
        if (laps === 1) t0 = t;
        if (laps === 3) {
          end = t;
          i = bi;
          return true;
        }
      }
      i = bi;
      wide = Math.max(wide, b);
    },
  );
  return { secs: end ? (end - t0) / 2 : 99, wide };
}
export { FEEL, HALF };
