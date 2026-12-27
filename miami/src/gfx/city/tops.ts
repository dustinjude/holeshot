// What stands on the roofs: machine rooms, crowns, masts with their red lights, palms on the garage decks, and the cranes over the towers still being built.
// These make the skyline's outline, so they are real geometry at every distance.
import { rng } from '../../core/types.ts';
import { Lamps, Lattice, Trim } from './trim.ts';
import { DECO, LOUVRE, PARK, areaOf, inset, inside, middle, type Building, type RGB, type Ring, type Tier } from './plan.ts';

const GREY: RGB = [0.52, 0.53, 0.53],
  PALE: RGB = [0.72, 0.73, 0.73],
  DARK: RGB = [0.16, 0.17, 0.18],
  LEAF: RGB = [0.07, 0.15, 0.035],
  TRUNK: RGB = [0.33, 0.27, 0.2],
  RED: RGB = [40, 1.2, 0.8],
  SAFETY: RGB = [0.75, 0.2, 0.03];
/** The direction of an outline's longest side, and how far it reaches along and across that. */
function lie(r: Ring): [number, number, number] {
  let best = 0,
    ang = 0;
  const n = r.x.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n,
      dx = r.x[j] - r.x[i],
      dz = r.z[j] - r.z[i],
      l = Math.hypot(dx, dz);
    if (l > best) {
      best = l;
      ang = Math.atan2(dz, dx);
    }
  }
  const [mx, mz] = middle(r),
    c = Math.cos(ang),
    s = Math.sin(ang);
  let a = 0,
    b = 0;
  for (let i = 0; i < n; i++) {
    a = Math.max(a, Math.abs((r.x[i] - mx) * c + (r.z[i] - mz) * s));
    b = Math.max(b, Math.abs(-(r.x[i] - mx) * s + (r.z[i] - mz) * c));
  }
  return [ang, a * 2, b * 2];
}
/** Is there roof under all four corners of a box? On a bent or hollow building the middle of the outline can be thin air. */
function stands(r: Ring, x: number, z: number, ang: number, w: number, d: number) {
  const c = Math.cos(ang) / 2,
    s = Math.sin(ang) / 2;
  return [1, -1].every(i => [1, -1].every(j => inside(r, x + c * i * w - s * j * d, z + s * i * w + c * j * d)));
}
/** A palm seen from the water: a leaning trunk and a head of drooping fronds. */
export function palm(t: Trim, x: number, y: number, z: number, h: number, R: () => number) {
  const lean = R() * 6.28,
    lx = Math.cos(lean) * h * 0.07,
    lz = Math.sin(lean) * h * 0.07;
  t.look(TRUNK, { shade: 0.8 }).beam([x, y, z], [x + lx, y + h, z + lz], 0.26, 0.26, false);
  const n = 9,
    k = 0.75 + R() * 0.6;
  t.look([LEAF[0] * k, LEAF[1] * k, LEAF[2] * k], { shade: 0.8 });
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + R() * 0.5,
      up = 0.15 + R() * 0.75,
      l = 2.1 + R() * 0.7,
      c = Math.cos(a),
      s = Math.sin(a),
      ox = x + lx,
      oy = y + h,
      oz = z + lz,
      w = 0.42,
      m: [number, number, number] = [ox + c * l * 0.55, oy + up, oz + s * l * 0.55],
      e: [number, number, number] = [ox + c * l, oy + up - 1.1 - R() * 0.5, oz + s * l];
    t.quad([ox, oy, oz], [ox, oy, oz], [m[0] - s * w, m[1] - 0.12, m[2] + c * w], [m[0] + s * w, m[1] - 0.12, m[2] - c * w], [c * 0.4, 0.85, s * 0.4]);
    t.quad([m[0] + s * w, m[1] - 0.12, m[2] - c * w], [m[0] - s * w, m[1] - 0.12, m[2] + c * w], e, e, [c * 0.8, 0.5, s * 0.8]);
  }
}
/** A hammerhead crane: mast, long arm, short arm with its weights, the cab, and the cable. */
export function towerCrane(lat: Lattice, t: Trim, lamps: Lamps, x: number, z: number, y0: number, y1: number, ang: number, col: RGB) {
  const c = Math.cos(ang),
    s = Math.sin(ang),
    at = (d: number, y: number): [number, number, number] => [x + c * d, y, z + s * d];
  lat.truss([x, y0, z], [x, y1, z], 2.1, col);
  lat.truss(at(2, y1 + 1.2), at(54, y1 + 1.2), 1.9, col, 1.1);
  lat.truss(at(-2, y1 + 1.2), at(-17, y1 + 1.2), 1.8, col);
  lat.truss([x, y1, z], [x, y1 + 8, z], 1.8, col, 0.5);
  t.look(col).beam([x, y1 + 8, z], at(36, y1 + 2), 0.16, 0.16, false);
  t.beam([x, y1 + 8, z], at(-15, y1 + 2), 0.16, 0.16, false);
  t.look([0.45, 0.45, 0.44]).box(at(-15, 0)[0], at(-15, 0)[2], ang, 4, 2.2, y1 - 1.6, y1 + 1.4, true);
  t.look([0.8, 0.8, 0.78], { gloss: 0.3 }).box(x + c * 1.6 - s * 1.6, z + s * 1.6 + c * 1.6, ang, 2, 1.6, y1 - 1.4, y1 + 0.8, true);
  const h = at(30, 0);
  t.look(DARK).beam([h[0], y1 + 0.4, h[2]], [h[0], y1 - 26, h[2]], 0.1, 0.1, false);
  t.look(SAFETY).box(h[0], h[2], ang, 0.9, 0.9, y1 - 27.5, y1 - 26, true);
  lamps.add(x, y1 + 8.6, z, RED, 0.8, 0.3 + ((((x * 0.37) % 1) + 1) % 1) * 0.6, 0.1);
  const e = at(54, 0);
  lamps.add(e[0], y1 + 2.4, e[2], RED, 0.6, 0, 0.05);
}
export function dressRoofs(b: Building, big: Trim, lat: Lattice, lamps: Lamps) {
  const R = rng(Math.floor(b.seed * 1e6) + 3),
    h = b.top,
    last = b.tiers.reduce((p, q) => (q.y1 > p.y1 || (q.y1 === p.y1 && q.area > p.area) ? q : p));
  if (h < 14 || b.low) return;
  if (b.raw) return building(b, last, big, lat, lamps, R);
  const near = b.shore < 420;
  if (last.style === DECO && b.front) pylon(last, big, R);
  for (const t of b.tiers) {
    // each roof that has room gets its machines
    const isTop = t === last,
      a = t.area;
    if (a < 60) continue;
    if (!isTop && b.tiers.some(o => o !== t && Math.abs(o.y0 - t.y1) < 0.5 && o.area > a * 0.45)) {
      if (t.style === PARK && b.front) deck(t, big, R, b);
      continue;
    }
    if (!isTop && t.style === PARK) {
      if (b.front) deck(t, big, R, b);
      continue;
    }
    if (!near && h < 40) continue;
    const [ang, la, lb] = lie(t.ring),
      [x, z] = middle(t.ring),
      c = Math.cos(ang),
      s = Math.sin(ang),
      n = isTop ? 2 + Math.floor(R() * 2) : 1;
    for (let i = 0; i < n; i++) {
      const ox = (R() - 0.5) * la * 0.42,
        oz = (R() - 0.5) * lb * 0.3,
        w = Math.min(la * 0.42, 5 + R() * 9),
        d = Math.min(lb * 0.5, 4 + R() * 5),
        hh = i ? 1.6 + R() * 1.6 : 2.6 + R() * 2.6;
      big.look(R() < 0.5 ? PALE : GREY, { ribs: i === 1 });
      if (stands(t.ring, x + c * ox - s * oz, z + s * ox + c * oz, ang, w, d)) big.box(x + c * ox - s * oz, z + s * ox + c * oz, ang, w, d, t.y1 - 0.2, t.y1 + hh);
    }
    if (near && a > 200)
      for (let i = 0; i < 3; i++) {
        const ox = (R() - 0.5) * la * 0.7,
          oz = (R() - 0.5) * lb * 0.6;
        if (stands(t.ring, x + c * ox - s * oz, z + s * ox + c * oz, ang, 2.4, 2.4))
          big.look(GREY).box(x + c * ox - s * oz, z + s * ox + c * oz, ang, 1.4 + R(), 1.4 + R(), t.y1, t.y1 + 1 + R() * 1.2);
      }
  }
  if (h < 62 || last.area < 90) {
    if (h > 40 && R() < 0.5) lamps.add(last.ring.x[0], last.y1 + 0.8, last.ring.z[0], RED, 0.5, 0, 0);
    return;
  }
  crown(b, last, big, lamps, R);
}
// Seven ways to end a tower.
function crown(b: Building, t: Tier, big: Trim, lamps: Lamps, R: () => number) {
  const [ang, la, lb] = lie(t.ring),
    [x, z] = middle(t.ring),
    c = Math.cos(ang),
    s = Math.sin(ang),
    y = t.y1,
    kind = R(),
    W: RGB = t.style === LOUVRE ? [0.75, 0.75, 0.74] : [Math.min(0.86, t.wall[0] * 1.05), Math.min(0.86, t.wall[1] * 1.05), Math.min(0.86, t.wall[2] * 1.05)],
    glow = b.top > 85 && R() < 0.42,
    led = glow && R() < 0.65 ? 1 + Math.floor(R() * 5) : 0;
  let peak = y + 4;
  if (kind < 0.2) {
    // a flat ring held up on posts
    const out = inset(t.ring, -0.9),
      inn = inset(t.ring, 1.6),
      y0 = y + 3.6 + R() * 2.5;
    if (out && inn) {
      big.look(W, { glow: glow ? 0.3 : 0, led }).band(out, y0, out, y0 + 0.7);
      big.look(W, { shade: 0.7, glow: glow ? 0.45 : 0, led }).band(inn, y0, out, y0);
      big.look(W).band(out, y0 + 0.7, inn, y0 + 0.7);
      big.band(inn, y0 + 0.7, inn, y0);
      const n = t.ring.x.length,
        posts = Math.max(1, 14 / n); // enough of them that the ring never seems to float
      for (let q = 0; q < n * posts; q++) {
        const i = Math.floor(q / posts),
          j = (i + 1) % n,
          f = q / posts - i,
          px = (t.ring.x[i] + (t.ring.x[j] - t.ring.x[i]) * f) * 0.97 + x * 0.03,
          pz = (t.ring.z[i] + (t.ring.z[j] - t.ring.z[i]) * f) * 0.97 + z * 0.03;
        big.look(W).beam([px, y - 0.2, pz], [px, y0 + 0.1, pz], 0.45, 0.45, false);
      }
      peak = y0;
    }
  } else if (kind < 0.38) {
    // two long walls that rise past the roof, one higher
    for (const q of [-1, 1]) {
      const hh = 4 + R() * 7,
        o = lb * 0.3 * q;
      big.look(W, { glow: glow ? 0.1 : 0, led }).box(x - s * o, z + c * o, ang, la * (0.72 + 0.2 * R()), 0.7, y - 0.3, y + hh);
      peak = Math.max(peak, y + hh);
    }
  } else if (kind < 0.58) {
    // a parapet that climbs to one side like a sail
    const n = t.ring.x.length,
      rise = 5 + R() * 8,
      dir = R() < 0.5 ? 1 : -1,
      inn = inset(t.ring, 0.5);
    if (inn) {
      const up = (px: number, pz: number) => {
        const u = (((px - x) * c + (pz - z) * s) / la) * dir + 0.5;
        return y + 0.3 + rise * Math.max(0, u) ** 1.7;
      };
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n,
          k = Math.max(1, Math.round(Math.hypot(t.ring.x[j] - t.ring.x[i], t.ring.z[j] - t.ring.z[i]) / 5));
        for (let q = 0; q < k; q++) {
          const f = (g: number, r: Ring): [number, number] => [r.x[i] + (r.x[j] - r.x[i]) * g, r.z[i] + (r.z[j] - r.z[i]) * g],
            a = f(q / k, t.ring),
            e = f((q + 1) / k, t.ring),
            a2 = f(q / k, inn),
            e2 = f((q + 1) / k, inn),
            ya = up(...a),
            ye = up(...e);
          big.look(W, { glow: glow ? 0.09 : 0, led }).quad([e[0], y - 0.2, e[1]], [a[0], y - 0.2, a[1]], [a[0], ya, a[1]], [e[0], ye, e[1]]);
          big.look(W, { shade: 0.8 }).quad([a2[0], y - 0.2, a2[1]], [e2[0], y - 0.2, e2[1]], [e2[0], ye, e2[1]], [a2[0], ya, a2[1]]);
          big.look(W).quad([a[0], ya, a[1]], [e[0], ye, e[1]], [e2[0], ye, e2[1]], [a2[0], ya, a2[1]], [0, 1, 0]);
        }
      }
      peak = y + rise;
    }
  } else if (kind < 0.74) {
    // smaller drums stepping up
    let r = inset(t.ring, 2.4),
      yy = y;
    for (let i = 0; i < 3 && r; i++) {
      const hh = 3.4 - i * 0.5;
      big.look(i % 2 ? [0.4, 0.45, 0.48] : W, { gloss: i % 2 ? 0.6 : 0, glow: glow ? 0.1 + i * 0.1 : 0, led, ribs: i === 0 }).band(r, yy - 0.1, r, yy + hh);
      big.look(GREY).lid(r, yy + hh);
      yy += hh;
      r = areaOf(r) > 90 ? inset(r, 2.2) : null;
    }
    peak = yy;
  } else if (kind < 0.79) {
    // slim posts all round, standing free
    const n = t.ring.x.length;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n,
        l = Math.hypot(t.ring.x[j] - t.ring.x[i], t.ring.z[j] - t.ring.z[i]),
        k = Math.max(1, Math.round(l / 4.2));
      for (let q = 0; q < k; q++) {
        const px = t.ring.x[i] + ((t.ring.x[j] - t.ring.x[i]) * q) / k,
          pz = t.ring.z[i] + ((t.ring.z[j] - t.ring.z[i]) * q) / k;
        big.look(W, { glow: glow ? 0.3 : 0, led }).beam([px, y - 0.2, pz], [px, y + 5.4, pz], 0.5, 0.5);
      }
    }
    peak = y + 5.4;
  }
  if (b.top > 95 && R() < 0.3 && inside(t.ring, x, z)) {
    const hh = 14 + R() * 22;
    big.look(PALE).beam([x, y, z], [x, y + hh * 0.55, z], 0.8, 0.8, false);
    big.beam([x, y + hh * 0.55, z], [x, y + hh, z], 0.36, 0.36, false);
    lamps.add(x, y + hh + 0.3, z, RED, 0.9, 0.2 + R() * 0.7, 0.12);
    lamps.add(x, y + hh * 0.55, z, RED, 0.6, 0, 0.04);
  }
  const n = t.ring.x.length;
  if (b.top > 75)
    for (const i of [0, Math.floor(n / 2)])
      lamps.add(
        t.ring.x[i] * 0.96 + x * 0.04,
        Math.max(y + 1, b.top > 130 ? peak : y + 1),
        t.ring.z[i] * 0.96 + z * 0.04,
        RED,
        0.7,
        b.top > 130 ? 0.15 + b.seed * 0.8 : 0,
        0.04
      );
}
// A beach hotel's upright: a slim fin on the middle of its longest side that runs on past the roof, lit from below after dark.
function pylon(t: Tier, big: Trim, R: () => number) {
  const n = t.ring.x.length;
  for (let q = 0, best = 0, done = 0; q < n && done < 2; q++) {
    const j = (q + 1) % n,
      l = Math.hypot(t.ring.x[j] - t.ring.x[q], t.ring.z[j] - t.ring.z[q]);
    if (l < 14 || l < best) continue;
    best = l * 0.9;
    done++;
    const ang = Math.atan2(t.ring.z[j] - t.ring.z[q], t.ring.x[j] - t.ring.x[q]),
      u = 0.5 + (R() - 0.5) * 0.3,
      x = t.ring.x[q] + (t.ring.x[j] - t.ring.x[q]) * u,
      z = t.ring.z[q] + (t.ring.z[j] - t.ring.z[q]) * u,
      up = 2.5 + R() * 3.5,
      led = R() < 0.7 ? 1 + Math.floor(R() * 5) : 0;
    big.look([0.86, 0.85, 0.82], { glow: 0.5, led });
    for (const o of [-1.1, 0, 1.1]) big.box(x + Math.cos(ang) * o, z + Math.sin(ang) * o, ang, 0.35, 1.9, t.start, t.y1 + up * (o ? 0.72 : 1));
  }
}
// The planted deck over a garage: a hedge at the edge, palms, a low pavilion.
function deck(t: Tier, big: Trim, R: () => number, b: Building) {
  const edge = inset(t.ring, 0.5),
    back = inset(t.ring, 1.5),
    row = inset(t.ring, 2.6);
  if (!edge || !back || !row) return;
  const y = t.y1;
  big.look([0.08, 0.14, 0.045]).band(edge, y - 0.1, edge, y + 0.9);
  big.look([0.1, 0.17, 0.055]).band(edge, y + 0.9, back, y + 0.9);
  const n = row.x.length,
    over = (x: number, z: number) =>
      b.tiers.some(o => o !== t && o.y1 > y + 2 && Math.hypot(...((m: number[]) => [m[0] - x, m[1] - z])(middle(o.ring))) < Math.sqrt(o.area) * 0.55);
  let done = 0;
  for (let i = 0; i < n && done < 26; i++) {
    const j = (i + 1) % n,
      dx = row.x[j] - row.x[i],
      dz = row.z[j] - row.z[i],
      l = Math.hypot(dx, dz),
      k = Math.floor(l / 5.5);
    for (let q = 0; q < k; q++) {
      if (R() < 0.3) continue;
      const u = (q + 0.2 + R() * 0.6) / k,
        x = row.x[i] + dx * u,
        z = row.z[i] + dz * u;
      if (over(x, z)) continue;
      palm(big, x, y, z, 4 + R() * 3.4, R);
      done++;
    }
  }
}
// A tower on its way up: bare floors at the top, the core ahead of them, a hoist on its side, a net round the newest floors, and a crane.
function building(b: Building, t: Tier, big: Trim, lat: Lattice, lamps: Lamps, R: () => number) {
  const [ang, la, lb] = lie(t.ring),
    [x, z] = middle(t.ring),
    c = Math.cos(ang),
    s = Math.sin(ang),
    y = t.y1,
    CON: RGB = [0.5, 0.49, 0.47],
    floors = 4,
    inn = inset(t.ring, 1.2) ?? t.ring;
  for (let f = 0; f < floors; f++) {
    const y0 = y + f * 3.4;
    for (let i = -1; i <= 1; i++)
      for (const j of [-1, 0, 1])
        if (i || j) {
          const px = x + c * i * la * 0.42 - s * j * lb * 0.42,
            pz = z + s * i * la * 0.42 + c * j * lb * 0.42;
          big.look(CON).beam([px, y0 - 0.1, pz], [px, y0 + 3.3, pz], 0.7, 0.7, false);
        }
    if (f < floors - 1) {
      big.look(CON).band(inn, y0 + 3.1, inn, y0 + 3.4);
      big.look(CON, { shade: 0.5 }).lid(inn, y0 + 3.1, false);
    }
  }
  big.look(CON).box(x, z, ang, Math.min(9, la * 0.4), Math.min(8, lb * 0.45), y - 1, y + floors * 3.4 + 5);
  const net = inset(t.ring, -0.35);
  if (net) big.look([0.62, 0.22, 0.05], { ribs: true }).band(net, y - 7, net, y + 0.8, true);
  const hx = x + c * (la / 2 + 0.9),
    hz = z + s * (la / 2 + 0.9);
  lat.truss([hx, 1, hz], [hx, y + 9, hz], 1.5, [0.62, 0.5, 0.1]);
  big.look([0.55, 0.57, 0.58]).box(hx - s * 1.8, hz + c * 1.8, ang, 1.6, 1.6, y * 0.55, y * 0.55 + 2.6, true);
  const k = lb / 2 + 2.4;
  towerCrane(lat, big, lamps, x - s * k, z + c * k, 1, y + 24 + R() * 8, R() * 6.28, R() < 0.5 ? [0.78, 0.55, 0.04] : [0.72, 0.12, 0.06]);
  for (let i = 0; i < 5; i++) lamps.add(x + (R() - 0.5) * la * 0.6, y - 3.4 * i + 2, z + (R() - 0.5) * lb * 0.6, [9, 7.6, 5.4], 0.5);
}
