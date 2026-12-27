// The roads that cross the water: ribbons of asphalt on the causeways, ramps, and the bridges themselves, tall ones on girders and low ones on arches.
import { ASPHALT, CONCRETE, CORAL, FASCIA, GRASS, LAMP, PLAIN, RAILING, ROAD, WALL, type Kit, type Look, type RGB } from './kit.ts';
import { lineGap, type Plan, type RoadPlan } from './plan.ts';
import { WARM } from './lamps.ts';
import { type Bridge, type World } from '../../core/world.ts';

/** A road worked out: a spot every few metres with the way across, its height, half its width, and the bridge it is on (or -1). */
export interface Road {
  main: boolean;
  lanes: number;
  n: number;
  s: Float32Array;
  x: Float32Array;
  y: Float32Array;
  z: Float32Array;
  tx: Float32Array;
  tz: Float32Array;
  hw: Float32Array;
  on: Int16Array;
  len: number;
}
const GROUND = 1.25,
  arched = (b: Bridge) => b.h <= 6 && b.w <= 12 && b.k !== 'rail';
/** How much stands between the clear height under a bridge and its road. */
const thick = (b: Bridge) => (arched(b) ? 0.62 : b.h > 6 ? 1.95 : 1.15);
const medianOf = (lanes: number) => (lanes > 1 ? 0.95 : 0);

function layOut(P: Plan): Road[] {
  const B = P.world.built.bridges,
    out: Road[] = [];
  const raw = P.roads.map(r => {
    const s = [0];
    for (let i = 1; i < r.p.length; i++) s.push(s[i - 1] + Math.hypot(r.p[i][0] - r.p[i - 1][0], r.p[i][1] - r.p[i - 1][1]));
    return { r, s };
  });
  const ends = raw.map(({ r, s }) =>
    r.b.flatMap(([a, b, i]) => {
      const y = B[i].h <= 3.4 ? B[i].h + thick(B[i]) : 3.4 + thick(B[i]);
      return [
        { s: s[a], y, x: r.p[a][0], z: r.p[a][1] },
        { s: s[b], y, x: r.p[b][0], z: r.p[b][1] },
      ];
    }),
  );
  const high = (k: number, s: number, slope: number) => {
    let y = GROUND + 0.06;
    for (const e of ends[k]) {
      const up = e.y - GROUND - 0.06,
        R = (1.5 * up) / slope,
        t = Math.min(1, Math.abs(s - e.s) / R);
      y = Math.max(y, GROUND + 0.06 + up * (1 - t * t * (3 - 2 * t)));
    }
    return y;
  };
  raw.forEach(({ r }, k) => {
    if (!r.main) return;
    raw.forEach((o, j) => {
      if (o.r.main) return;
      for (const e of [...ends[j]]) {
        let best = 1e9,
          at = 0;
        for (let i = 0; i < r.p.length; i++) {
          const d = Math.hypot(r.p[i][0] - e.x, r.p[i][1] - e.z);
          if (d < best) {
            best = d;
            at = i;
          }
        }
        if (best < 34 && !r.b.some(b => at > b[0] && at < b[1])) ends[k].push({ s: raw[k].s[at], y: e.y, x: r.p[at][0], z: r.p[at][1] });
      }
    });
  }); // where a side bridge lands on a causeway, the causeway comes up to meet it
  raw.forEach(({ r, s }, k) => {
    const spans = r.b.map(([a, b, i]) => ({ a, b, i })),
      widths = r.b.filter(b => B[b[2]].len > 20).map(b => B[b[2]].w),
      w0 = Math.min(...(widths.length ? widths : [r.w])),
      lanes = w0 >= 24 ? 3 : w0 >= 16 ? 2 : 1,
      land = lanes > 1 ? medianOf(lanes) + 3.5 * lanes + 1.9 : Math.min(5.2, Math.max(3.4, w0 / 2)),
      S: number[] = [],
      X: number[] = [],
      Y: number[] = [],
      Z: number[] = [],
      H: number[] = [],
      O: number[] = [];
    const push = (t: number, x: number, z: number, y: number, hw: number, on: number) => {
      S.push(t);
      X.push(x);
      Y.push(y);
      Z.push(z);
      H.push(hw);
      O.push(on);
    };
    for (let i = 0; i + 1 < r.p.length; i++) {
      const on = spans.find(q => i >= q.a && i < q.b),
        [ax, az] = r.p[i],
        [bx, bz] = r.p[i + 1],
        l = s[i + 1] - s[i],
        n = Math.max(1, Math.ceil(l / 8.8)),
        b = on ? B[on.i] : null;
      for (let q = 0; q <= n; q++) {
        const last = i + 2 === r.p.length,
          swap = spans.some(p => p.a === i + 1 || p.b === i + 1);
        if (q === n && !last && !swap) continue;
        const u = q / n,
          t = s[i] + l * u;
        push(
          t,
          ax + (bx - ax) * u,
          az + (bz - az) * u,
          b ? P.world.deck(b, (t - s[on!.a]) / (s[on!.b] - s[on!.a])) + thick(b) : high(k, t, r.main ? 0.055 : 0.075),
          b ? b.w / 2 : land,
          on ? on.i : -1,
        );
      }
    }
    const n = S.length,
      f = (a: number[]) => Float32Array.from(a),
      tx = new Float32Array(n),
      tz = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      let a = i,
        b = i;
      while (a > 0 && S[i] - S[a] < 0.5) a--;
      while (b < n - 1 && S[b] - S[i] < 0.5) b++;
      const l = Math.hypot(X[b] - X[a], Z[b] - Z[a]) || 1;
      tx[i] = (X[b] - X[a]) / l;
      tz[i] = (Z[b] - Z[a]) / l;
    }
    out.push({ main: !!r.main, lanes, n, s: f(S), x: f(X), y: f(Y), z: f(Z), tx, tz, hw: f(H), on: Int16Array.from(O), len: S[n - 1] });
  });
  return out;
}

const PALE: RGB = [0.35, 0.335, 0.305],
  CREAM: RGB = [0.5, 0.435, 0.34],
  GREY: RGB = [0.3, 0.29, 0.27];
export function buildRoads(P: Plan): Road[] {
  const { world, solid, under, still, id } = P,
    roads = layOut(P),
    B = world.built.bridges;
  for (const R of roads)
    for (let i = 0; i + 1 < R.n; i++) {
      const j = i + 1;
      if (R.s[j] - R.s[i] < 0.01) continue;
      const on = R.on[i] >= 0 && R.on[j] === R.on[i] ? R.on[i] : -1,
        b = on >= 0 ? B[on] : null,
        k = solid.at(R.x[i], R.z[i]),
        u0 = R.s[i],
        u1 = R.s[j],
        hw = b ? b.w / 2 : R.hw[R.on[i] < 0 ? i : j],
        up = Math.max(R.y[i], R.y[j]) - GROUND,
        high = !!b || up > 0.5,
        col = (b ? arched(b) : R.lanes === 1 && R.main) ? CREAM : PALE;
      // a point of the cross-section, `o` metres to the right of the middle and `y` over the road, at this end or the other
      const at = (e: number, o: number, y: number) => {
          const q = e ? j : i;
          return [R.x[q] - R.tz[q] * o, R.y[q] + y, R.z[q] + R.tx[q] * o] as const;
        },
        right = (e: number, a: number, c: number) => {
          const q = e ? j : i;
          return [-R.tz[q] * a, c, R.tx[q] * a] as const;
        };
      const strip = (
        g: Kit,
        o0: number,
        y0: number,
        o1: number,
        y1: number,
        a: number,
        c: number,
        w: Look,
        ao0 = 1,
        ao1 = 1,
        v0 = 0,
        v1 = Math.hypot(o1 - o0, y1 - y0),
        across = false,
      ) => {
        const id = [
          [0, o0, y0, v0, ao0],
          [1, o0, y0, v0, ao0],
          [1, o1, y1, v1, ao1],
          [0, o1, y1, v1, ao1],
        ].map(([e, o, y, v, ao]) => {
          const p = at(e, o, y),
            n = right(e, a, c),
            u = e ? u1 : u0;
          return g.v(p[0], p[1], p[2], n[0], n[1], n[2], across ? v : u, across ? u : v, w, ao);
        });
        g.quad(id[0], id[1], id[2], id[3]);
      };
      if (high) {
        const T = b ? thick(b) : R.y[i] - GROUND,
          w: Look = { l: CONCRETE, c: col };
        for (const e of [-1, 1]) P.far.flat(at(0, e * hw, -T), at(1, e * hw, -T), at(1, e * hw, 0.84), at(0, e * hw, 0.84), right(0, e, 0), w);
        if (b) P.far.flat(at(0, -hw, -T), at(1, -hw, -T), at(1, hw, -T), at(0, hw, -T), [0, -1, 0], w, 0.4);
      }
      const edge = high ? hw - 0.42 : hw,
        road: Look = { l: ASPHALT, c: b ? [0.13, 0.13, 0.128] : [0.085, 0.085, 0.09], k: b?.k === 'rail' ? PLAIN : ROAD, p: R.lanes + (b ? 8 : 0) };
      strip(k, -edge, 0, edge, 0, 0, 1, road, 1, 1, -edge, edge, true);
      if (high)
        for (const e of [-1, 1]) {
          // the parapet on both sides
          const w: Look = { l: CONCRETE, c: col, k: WALL, p: 80 },
            rail = b ? arched(b) : R.lanes === 1 && R.main;
          if (rail) {
            const r: Look = { l: CONCRETE, c: CREAM, k: RAILING };
            strip(k, e * edge, 0, e * edge, 0.92, -e, 0, r, 0.7, 1, 0, 0.92);
            strip(k, e * edge, 0.92, e * (hw + 0.06), 0.92, 0, 1, w);
            strip(k, e * (hw + 0.06), 0.92, e * (hw + 0.06), 0.8, e, 0, w);
            strip(k, e * hw, 0.8, e * hw, 0, e, 0, r, 1, 1, 0.8, 0);
          } else {
            strip(k, e * edge, 0, e * (edge + 0.16), 0.84, -e, 0.2, w, 0.7, 1);
            strip(k, e * (edge + 0.16), 0.84, e * (hw - 0.06), 0.84, 0, 1, w);
            strip(k, e * (hw - 0.06), 0.84, e * hw, 0, e, 0.05, { ...w, k: b ? FASCIA : WALL, p: b ? (b.h > 6 ? 26 : 15) : 80 }, 1, 1, 0.84, 0);
            if (b && b.h > 6) {
              const r: Look = { l: CONCRETE, c: [0.34, 0.35, 0.36], k: 6, p: 110 };
              strip(k, e * (hw - 0.18), 1.1, e * (hw - 0.18), 1.2, e, 0.3, r);
              strip(k, e * (hw - 0.2), 1.1, e * (hw - 0.2), 1.2, -e, 0.3, r);
              for (const t of [0, 0.5]) {
                const c0 = at(0, e * (hw - 0.19), 0.84),
                  c1 = at(1, e * (hw - 0.19), 0.84),
                  m = [0, 1, 2].map(q => c0[q] + (c1[q] - c0[q]) * t);
                k.bar([m[0], m[1], m[2]], [m[0], m[1] + 0.28, m[2]], 0.035, r, 3);
              }
            }
          }
          if (!b) {
            // a ramp: a grass bank where there is room for one, or a wall filled with earth
            const y0 = GROUND - 0.15 - R.y[i],
              y1 = GROUND - 0.15 - R.y[j],
              out = -Math.max(...[y0, y1].map(Math.abs)) * -1.7,
              toe = [0, 1].map(t => at(t, e * (hw + out + 1.5), 0)),
              room = toe.every(t => world.dist(t[0], t[2]) < -1.5 && world.ground(t[0], t[2]) !== 7);
            if (room) {
              const g: Look = { l: GRASS, c: [0.075, 0.098, 0.034] };
              k.flat(
                at(0, e * hw, -0.12),
                at(1, e * hw, -0.12),
                at(1, e * (hw - y1 * 1.7), y1),
                at(0, e * (hw - y0 * 1.7), y0),
                right(0, e * 0.5, 0.86),
                g,
                1,
                [
                  [u0, 0],
                  [u1, 0],
                  [u1, out * 1.16],
                  [u0, out * 1.16],
                ],
              );
            } else
              k.flat(
                at(0, e * hw, 0),
                at(1, e * hw, 0),
                at(1, e * hw, y1),
                at(0, e * hw, y0),
                right(0, e, 0),
                R.lanes === 1 ? { l: CORAL, c: [0.36, 0.32, 0.255] } : { l: CONCRETE, c: [0.3, 0.285, 0.25], k: WALL, p: 15 },
                1,
                [
                  [u0, R.y[i]],
                  [u1, R.y[j]],
                  [u1, GROUND],
                  [u0, GROUND],
                ],
              );
          }
        }
      else if (R.main)
        for (const e of [-1, 1]) {
          const mx = (R.x[i] + R.x[j]) / 2 - R.tz[i] * e * (hw + 9),
            mz = (R.z[i] + R.z[j]) / 2 + R.tx[i] * e * (hw + 9);
          if (world.dist(mx, mz) > -14) {
            const st: Look = { l: CONCRETE, c: [0.24, 0.245, 0.24], k: 6, p: 140 },
              o = e * (hw + 0.55);
            strip(k, o, 0.42, o, 0.74, -e, 0.2, st);
            strip(k, o + e * 0.02, 0.42, o + e * 0.02, 0.74, e, 0.2, st);
            if (i % 1 === 0) {
              const p = at(0, o + e * 0.1, -0.06);
              still.add(id.guard, p[0], GROUND, p[2], Math.atan2(R.tz[i], R.tx[i]));
            }
          }
        }
      if (R.lanes > 1) {
        if (high || b) {
          const w: Look = { l: CONCRETE, c: PALE, k: WALL, p: 80 };
          for (const e of [-1, 1]) strip(k, e * 0.32, 0, e * 0.1, 0.8, e, 0.25, w, 0.7, 1);
          strip(k, -0.1, 0.8, 0.1, 0.8, 0, 1, w);
        } else {
          const g: Look = { l: GRASS, c: [0.1, 0.16, 0.05] };
          strip(k, -0.62, 0.1, 0.62, 0.1, 0, 1, g);
          for (const e of [-1, 1]) strip(k, e * 0.62, 0, e * 0.62, 0.1, e, 0, { l: CONCRETE, c: GREY });
        }
      }
      if (!b) continue;
      // ---- under the deck
      const g = under.at(R.x[i], R.z[i]),
        T = thick(b),
        D = arched(b) ? 0.4 : 0.42,
        dark: Look = { l: CONCRETE, c: col, k: FASCIA, p: b.h > 6 ? 26 : 15 },
        plain: Look = { l: CONCRETE, c: col };
      const low = (o0: number, y0: number, o1: number, y1: number, a: number, c: number, w: Look, ao0 = 1, ao1 = 1) => {
        const id: number[] = [];
        for (const [e, o, y, v, ao] of [
          [0, o0, y0, 0, ao0],
          [1, o0, y0, 0, ao0],
          [1, o1, y1, 1, ao1],
          [0, o1, y1, 1, ao1],
        ]) {
          const q = e ? j : i,
            p = at(e, o, y),
            n = right(e, a, c);
          g.roof = [R.x[q], R.z[q], -R.tz[q] / hw, R.tx[q] / hw, R.y[q]];
          id.push(g.v(p[0], p[1], p[2], n[0], n[1], n[2], e ? u1 : u0, v * Math.hypot(o1 - o0, y1 - y0), w, ao));
        }
        g.quad(id[0], id[1], id[2], id[3]);
      };
      for (const e of [-1, 1]) low(e * hw, 0, e * hw, -0.3, e, 0, dark);
      const lip = arched(b) ? 0.1 : 0.95;
      for (const e of [-1, 1]) low(e * hw, -0.3, e * (hw - lip), -D, 0, -1, plain, 0.8, 0.55);
      low(-(hw - lip), -D, hw - lip, -D, 0, -1, plain, 0.42, 0.42);
      if (!arched(b)) {
        const n = Math.max(3, Math.round((b.w - 2) / 2.7)),
          wide = (b.w - 2.1) / (n - 1);
        for (let q = 0; q < n; q++) {
          const o = -(b.w - 2.1) / 2 + q * wide,
            f = 0.3,
            web = 0.12,
            y = -T; // girders with a foot
          for (const e of [-1, 1]) {
            const out = (q === 0 && e < 0) || (q === n - 1 && e > 0),
              a = out ? 1 : 0.42;
            low(o + e * web, -D, o + e * web, y + 0.3, e, 0, out ? dark : plain, a * 0.7, a);
            low(o + e * web, y + 0.3, o + e * f, y + 0.2, e * 0.4, 0.9, plain, a);
            low(o + e * f, y + 0.2, o + e * f, y, e, 0, plain, a);
          }
          low(o - f, y, o + f, y, 0, -1, plain, 0.62, 0.62);
        }
      }
    }
  for (const R of roads) standing(P, R);
  return roads;
}

/** What holds the bridges up, and the lamps along the way. */
function standing(P: Plan, R: Road) {
  const { world, solid, under, lamps } = P,
    B = world.built.bridges;
  const where = (s: number, e: { i: number }) => {
    let i = e.i;
    while (i < R.n - 2 && R.s[i + 1] < s) i++;
    e.i = i;
    const u = (s - R.s[i]) / Math.max(0.01, R.s[i + 1] - R.s[i]),
      m = (a: Float32Array) => a[i] + (a[i + 1] - a[i]) * u;
    return { x: m(R.x), y: m(R.y), z: m(R.z), tx: R.tx[i], tz: R.tz[i], hw: R.hw[i], on: R.on[i] };
  };
  if (R.main) {
    let k = 0;
    const e = { i: 0 },
      gap = R.lanes > 1 ? 36 : 30;
    for (let s = 14; s < R.len - 5; s += gap, k++) {
      const q = where(s, e),
        pole: Look = { l: CONCRETE, c: [0.36, 0.37, 0.37] };
      for (const d of R.lanes > 1 ? [-1, 1] : [k % 2 ? 1 : -1]) {
        const o = d * (q.hw + (q.on >= 0 || q.y > 1.8 ? -0.2 : 1.1)),
          x = q.x - q.tz * o,
          z = q.z + q.tx * o,
          T = R.lanes > 1 ? 9.5 : 6.5,
          a = R.lanes > 1 ? 2.3 : 1.2,
          g = solid.at(x, z),
          y = q.y + T,
          X = x + q.tz * d * a,
          Z = z - q.tx * d * a;
        if (q.on < 0 && world.dist(x, z) > -0.5) continue;
        g.post(x, z, q.y - 0.05, y, 0.11, 0.06, 5, pole, 'none');
        g.bar([x, y - 0.05, z], [X, y + 0.12, Z], 0.035, pole, 3);
        g.box(X, y + 0.12, Z, 0.32, 0.05, 0.13, Math.atan2(-q.tx * d, q.tz * d), { l: CONCRETE, c: [0.3, 0.3, 0.3] }, 'd');
        g.box(X, y + 0.06, Z, 0.26, 0.012, 0.1, Math.atan2(-q.tx * d, q.tz * d), { l: CONCRETE, c: [1, 0.72, 0.42], k: LAMP, p: 60 }, 't');
        lamps.add(X, y, Z, WARM, 20, 3.4, R.lanes > 1 ? 17 : 13, 0.8);
      }
    }
  }
  const done = new Set<number>();
  for (let i = 0; i < R.n; i++) {
    const on = R.on[i];
    if (on < 0 || done.has(on)) continue;
    done.add(on);
    const b = B[on];
    let j = i;
    while (j + 1 < R.n && R.on[j + 1] === on) j++;
    const s0 = R.s[i],
      s1 = R.s[j],
      T = thick(b),
      hw = b.w / 2,
      arch = arched(b),
      rows = new Map<number, [number, number, number][]>(),
      c: RGB = arch ? CREAM : PALE,
      e = { i },
      cast: Look = { l: CONCRETE, c, k: FASCIA, p: 40 },
      shaft: Look = { l: CONCRETE, c: [c[0] * 0.94, c[1] * 0.94, c[2] * 0.93], k: WALL, p: 0xff };
    const all = world.pylons(b),
      across = b.w > 20 ? 3 : b.w > 9 ? 2 : 1;
    const roofAt = (g: Kit, q: ReturnType<typeof where>) => {
        g.roof = [q.x, q.z, -q.tz / hw, q.tx / hw, q.y];
      },
      along = (x: number, z: number) => {
        let best = 1e9,
          s = 0;
        for (let q = i; q < j; q++) {
          const dx = R.x[q + 1] - R.x[q],
            dz = R.z[q + 1] - R.z[q],
            l = dx * dx + dz * dz;
          if (l < 1e-4) continue;
          const u = Math.max(0, Math.min(1, ((x - R.x[q]) * dx + (z - R.z[q]) * dz) / l)),
            d = Math.hypot(x - R.x[q] - dx * u, z - R.z[q] - dz * u);
          if (d < best) {
            best = d;
            s = R.s[q] + (R.s[q + 1] - R.s[q]) * u;
          }
        }
        return s;
      };
    for (let k = 0; k < all.length; k += across)
      rows.set(along((all[k][0] + all[k + across - 1][0]) / 2, (all[k][1] + all[k + across - 1][1]) / 2), all.slice(k, k + across));
    const at = [...rows.keys()].sort((a, d) => a - d);
    for (const s of at) {
      e.i = i;
      const q = where(s, e),
        g = under.at(q.x, q.z),
        foot = q.y - T,
        cap = arch ? 0.5 : b.h > 6 ? 1.15 : 0.55;
      roofAt(g, q);
      const cols = rows.get(s)!,
        yaw = Math.atan2(q.tz, q.tx),
        r = cols[0][2];
      for (const [x, z] of cols) {
        P.far.post(x, z, -0.5, foot, r, r, 5, shaft, 'none');
        g.post(
          x,
          z,
          -4,
          arch ? q.y - 0.4 : foot - cap + 0.05,
          r,
          r,
          r > 0.6 ? 16 : 12,
          shaft,
          'none',
          shaft,
          arch ? 0.5 : 0.55,
          r > 0.6 ? [Math.max(1, foot - cap - 2.2)] : [],
        );
        if (r > 0.6)
          g.bar(
            [x + q.tx * (r + 0.05), 1.1, z + q.tz * (r + 0.05)],
            [x + q.tx * (r + 0.05), foot - cap, z + q.tz * (r + 0.05)],
            0.07,
            { l: CONCRETE, c: [0.3, 0.31, 0.3] },
            5,
          );
      }
      if (!arch) {
        const half = Math.min(hw - 0.5, (across > 1 ? (b.w - 4) / 2 : 0) + r + 1.1),
          X = q.x,
          Z = q.z,
          h = r > 0.6 ? 0.95 : 0.6;
        g.box(X, foot - cap / 2, Z, h, cap / 2, half, yaw, cast, '', undefined, 0.7);
        for (const y of [foot + 0.04])
          for (const o of [-half * 0.8, -half * 0.27, half * 0.27, half * 0.8])
            g.box(X - q.tz * o, y, Z + q.tx * o, h * 0.7, 0.05, 0.3, yaw, { l: CONCRETE, c: [0.03, 0.03, 0.03] }, 'td');
      }
    }
    if (arch) {
      const stops = [s0, ...at, s1],
        ribs = across > 1 ? [-(b.w - 4) / 2, (b.w - 4) / 2] : [-(hw - 1.1), hw - 1.1],
        N = 12,
        spring = 1.25;
      for (let q = 0; q + 1 < stops.length; q++) {
        const a = stops[q] + (q ? 0.42 : 0.1),
          d = stops[q + 1] - (q + 2 < stops.length ? 0.42 : 0.1);
        for (const o of ribs)
          for (const side of [-1, 1]) {
            const O = o + side * 0.34;
            e.i = i;
            let last: { x: number; y: number; z: number; t: number; q: ReturnType<typeof where> } | null = null;
            for (let m = 0; m <= N; m++) {
              const f = m / N,
                t = a + (d - a) * (0.5 - 0.5 * Math.cos(Math.PI * f)),
                w = where(t, e),
                v = ((t - a) / (d - a)) * 2 - 1,
                y = spring + (w.y - T - spring) * Math.sqrt(Math.max(0, 1 - Math.abs(v) ** 2.3)),
                here = { x: w.x, y, z: w.z, t, q: w };
              if (last) {
                const g = under.at(last.x, last.z),
                  p = (h: typeof here, off: number, Y: number) => {
                    roofAt(g, h.q);
                    return [h.x - h.q.tz * off, Y, h.z + h.q.tx * off] as const;
                  },
                  face: Look = { l: CONCRETE, c: CREAM, k: WALL, p: 100 };
                const v4 = (h: typeof here, off: number, Y: number, n: readonly [number, number, number], ao: number, vv: number) => {
                  const c = p(h, off, Y);
                  return g.v(c[0], c[1], c[2], n[0], n[1], n[2], h.t, vv, face, ao);
                };
                const n = [-last.q.tz * side, 0, last.q.tx * side] as const,
                  inner = side * o < 0 ? 0.45 : 0.9;
                g.quad(
                  v4(last, O, last.y, n, inner, last.y),
                  v4(here, O, here.y, n, inner, here.y),
                  v4(here, O, here.q.y - 0.4, n, inner * 0.6, here.q.y - 0.4),
                  v4(last, O, last.q.y - 0.4, n, inner * 0.6, last.q.y - 0.4),
                );
                if (side > 0) {
                  const nx = -(here.y - last.y),
                    l = here.t - last.t,
                    dn = [last.q.tx * -nx, -l, last.q.tz * -nx] as const;
                  g.quad(
                    v4(last, o - 0.34, last.y, dn, 0.6, 0),
                    v4(here, o - 0.34, here.y, dn, 0.6, 0),
                    v4(here, o + 0.34, here.y, dn, 0.6, 0.68),
                    v4(last, o + 0.34, last.y, dn, 0.6, 0.68),
                  );
                }
              }
              last = here;
            }
          }
      }
    }
    for (const [q, d] of [
      [i, 1],
      [j, -1],
    ]) {
      const t = { x: R.x[q], y: R.y[q], z: R.z[q], tx: R.tx[q], tz: R.tz[q], hw, on },
        g = under.at(t.x, t.z),
        y = t.y - 0.3;
      roofAt(g, t);
      const p = (o: number, Y: number) => [t.x + t.tx * d * 0.05 - t.tz * o, Y, t.z + t.tz * d * 0.05 + t.tx * o] as const;
      g.flat(
        p(-hw, -2.5),
        p(hw, -2.5),
        p(hw, y),
        p(-hw, y),
        [t.tx * d, 0, t.tz * d],
        { l: CONCRETE, c: [c[0] * 0.85, c[1] * 0.85, c[2] * 0.82], k: WALL, p: 40 },
        [1, 1, 0.4, 0.4],
        [
          [-hw, -2.5],
          [hw, -2.5],
          [hw, y],
          [-hw, y],
        ],
      );
      // A pillar at each corner closes the joint between the bank's wall and the bridge.
      for (const e of [-1, 1]) {
        const o = e * (hw - 0.12),
          x = t.x - t.tz * o - t.tx * d * 0.15,
          z = t.z + t.tx * o - t.tz * d * 0.15,
          top = t.y + 1.02;
        solid.at(x, z).box(x, (top - 2) / 2, z, 0.5, (top + 2) / 2, 0.3, Math.atan2(t.tz, t.tx), cast, 'd');
      }
    } // the banks' end walls
    if (b.h > 6) {
      e.i = i;
      const m = where((s0 + s1) / 2, e);
      for (const d of [-1, 1]) lamps.add(m.x - m.tz * d * (hw + 0.1), m.y - T - 0.1, m.z + m.tx * d * (hw + 0.1), [0.05, 1, 0.35], 7, 1.3);
      for (const s of at.filter(s => Math.abs(s - (s0 + s1) / 2) < 30)) {
        e.i = i;
        const w = where(s, e);
        for (const d of [-1, 1]) lamps.add(w.x - w.tz * d * (hw - 0.3), 3.2, w.z + w.tx * d * (hw - 0.3), [1, 0.04, 0.02], 6, 1.1);
      }
    }
  }
}
export { lineGap, type RoadPlan, type World };
