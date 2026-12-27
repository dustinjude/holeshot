// What stands on the roofs: machine rooms, crowns, masts with their red lights, palms on the garage decks, and the cranes over the towers still being built.
// These make the skyline's outline, so they are real geometry at every distance.
import { rng } from '../../core/types.ts';
import { Lamps, Lattice, Trim } from './trim.ts';
import { DECO, LOUVRE, PARK, areaOf, inset, middle, type Building, type RGB, type Ring, type Tier } from './plan.ts';

const GREY: RGB = [.52, .53, .53], PALE: RGB = [.72, .73, .73], DARK: RGB = [.16, .17, .18], LEAF: RGB = [.07, .15, .035], TRUNK: RGB = [.33, .27, .2], RED: RGB = [40, 1.2, .8], SAFETY: RGB = [.75, .2, .03];
/** The direction of an outline's longest side, and how far it reaches along and across that. */
function lie(r: Ring): [number, number, number] {
  let best = 0, ang = 0; const n = r.x.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n, dx = r.x[j] - r.x[i], dz = r.z[j] - r.z[i], l = Math.hypot(dx, dz); if (l > best) { best = l; ang = Math.atan2(dz, dx); } }
  const [mx, mz] = middle(r), c = Math.cos(ang), s = Math.sin(ang); let a = 0, b = 0; for (let i = 0; i < n; i++) { a = Math.max(a, Math.abs((r.x[i] - mx) * c + (r.z[i] - mz) * s)); b = Math.max(b, Math.abs(-(r.x[i] - mx) * s + (r.z[i] - mz) * c)); } return [ang, a * 2, b * 2];
}
/** A palm seen from the water: a leaning trunk and a head of drooping fronds. */
export function palm(t: Trim, x: number, y: number, z: number, h: number, R: () => number) {
  const lean = R() * 6.28, lx = Math.cos(lean) * h * .07, lz = Math.sin(lean) * h * .07; t.look(TRUNK, { shade: .8 }).beam([x, y, z], [x + lx, y + h, z + lz], .26, .26, false); const n = 9, k = .75 + R() * .6; t.look([LEAF[0] * k, LEAF[1] * k, LEAF[2] * k], { shade: .8 });
  for (let i = 0; i < n; i++) { const a = i / n * 6.283 + R() * .5, up = .15 + R() * .75, l = 2.1 + R() * .7, c = Math.cos(a), s = Math.sin(a), ox = x + lx, oy = y + h, oz = z + lz, w = .42, m: [number, number, number] = [ox + c * l * .55, oy + up, oz + s * l * .55], e: [number, number, number] = [ox + c * l, oy + up - 1.1 - R() * .5, oz + s * l];
    t.quad([ox, oy, oz], [ox, oy, oz], [m[0] - s * w, m[1] - .12, m[2] + c * w], [m[0] + s * w, m[1] - .12, m[2] - c * w], [c * .4, .85, s * .4]); t.quad([m[0] + s * w, m[1] - .12, m[2] - c * w], [m[0] - s * w, m[1] - .12, m[2] + c * w], e, e, [c * .8, .5, s * .8]); }
}
/** A hammerhead crane: mast, long arm, short arm with its weights, the cab, and the cable. */
export function towerCrane(lat: Lattice, t: Trim, lamps: Lamps, x: number, z: number, y0: number, y1: number, ang: number, col: RGB) {
  const c = Math.cos(ang), s = Math.sin(ang), at = (d: number, y: number): [number, number, number] => [x + c * d, y, z + s * d]; lat.truss([x, y0, z], [x, y1, z], 2.1, col); lat.truss(at(2, y1 + 1.2), at(54, y1 + 1.2), 1.9, col, 1.1); lat.truss(at(-2, y1 + 1.2), at(-17, y1 + 1.2), 1.8, col); lat.truss([x, y1, z], [x, y1 + 8, z], 1.8, col, .5);
  t.look(col).beam([x, y1 + 8, z], at(36, y1 + 2), .16, .16, false); t.beam([x, y1 + 8, z], at(-15, y1 + 2), .16, .16, false); t.look([.45, .45, .44]).box(at(-15, 0)[0], at(-15, 0)[2], ang, 4, 2.2, y1 - 1.6, y1 + 1.4, true); t.look([.8, .8, .78], { gloss: .3 }).box(x + c * 1.6 - s * 1.6, z + s * 1.6 + c * 1.6, ang, 2, 1.6, y1 - 1.4, y1 + .8, true);
  const h = at(30, 0); t.look(DARK).beam([h[0], y1 + .4, h[2]], [h[0], y1 - 26, h[2]], .1, .1, false); t.look(SAFETY).box(h[0], h[2], ang, .9, .9, y1 - 27.5, y1 - 26, true); lamps.add(x, y1 + 8.6, z, RED, .8, .3 + (x * .37 % 1 + 1) % 1 * .6, .1); const e = at(54, 0); lamps.add(e[0], y1 + 2.4, e[2], RED, .6, 0, .05);
}
export function dressRoofs(b: Building, big: Trim, lat: Lattice, lamps: Lamps) {
  const R = rng(Math.floor(b.seed * 1e6) + 3), h = b.top, last = b.tiers.reduce((p, q) => q.y1 > p.y1 || (q.y1 === p.y1 && q.area > p.area) ? q : p); if (h < 14 || b.low) return;
  if (b.raw) return building(b, last, big, lat, lamps, R);
  const near = b.shore < 420; if (last.style === DECO && b.front) pylon(last, big, R);
  for (const t of b.tiers) { // each roof that has room gets its machines
    const isTop = t === last, a = t.area; if (a < 60) continue; if (!isTop && b.tiers.some(o => o !== t && Math.abs(o.y0 - t.y1) < .5 && o.area > a * .45)) { if (t.style === PARK && b.front) deck(t, big, R, b); continue; }
    if (!isTop && t.style === PARK) { if (b.front) deck(t, big, R, b); continue; } if (!near && h < 40) continue; const [ang, la, lb] = lie(t.ring), [x, z] = middle(t.ring), c = Math.cos(ang), s = Math.sin(ang), n = isTop ? 2 + Math.floor(R() * 2) : 1;
    for (let i = 0; i < n; i++) { const ox = (R() - .5) * la * .42, oz = (R() - .5) * lb * .3, w = Math.min(la * .42, 5 + R() * 9), d = Math.min(lb * .5, 4 + R() * 5), hh = i ? 1.6 + R() * 1.6 : 2.6 + R() * 2.6; big.look(R() < .5 ? PALE : GREY, { ribs: i === 1 }).box(x + c * ox - s * oz, z + s * ox + c * oz, ang, w, d, t.y1 - .2, t.y1 + hh); }
    if (near && a > 200) for (let i = 0; i < 3; i++) { const ox = (R() - .5) * la * .7, oz = (R() - .5) * lb * .6; big.look(GREY).box(x + c * ox - s * oz, z + s * ox + c * oz, ang, 1.4 + R(), 1.4 + R(), t.y1, t.y1 + 1 + R() * 1.2); }
  }
  if (h < 62 || last.area < 90) { if (h > 40 && R() < .5) lamps.add(last.ring.x[0], last.y1 + .8, last.ring.z[0], RED, .5, 0, 0); return; }
  crown(b, last, big, lamps, R);
}
// Seven ways to end a tower.
function crown(b: Building, t: Tier, big: Trim, lamps: Lamps, R: () => number) {
  const [ang, la, lb] = lie(t.ring), [x, z] = middle(t.ring), c = Math.cos(ang), s = Math.sin(ang), y = t.y1, kind = R(), W: RGB = t.style === LOUVRE ? [.75, .75, .74] : [Math.min(.86, t.wall[0] * 1.05), Math.min(.86, t.wall[1] * 1.05), Math.min(.86, t.wall[2] * 1.05)], glow = b.top > 85 && R() < .42, led = glow && R() < .65 ? 1 + Math.floor(R() * 5) : 0; let peak = y + 4;
  if (kind < .2) { // a flat ring held up on posts
    const out = inset(t.ring, -.9), inn = inset(t.ring, 1.6), y0 = y + 3.6 + R() * 2.5; if (out && inn) { big.look(W, { glow: glow ? .5 : 0, led }).band(out, y0, out, y0 + .7); big.look(W, { shade: .7, glow: glow ? .8 : 0, led }).band(inn, y0, out, y0); big.look(W).band(out, y0 + .7, inn, y0 + .7); big.band(inn, y0 + .7, inn, y0);
      const n = t.ring.x.length, step = Math.max(1, Math.floor(n / 10)); for (let i = 0; i < n; i += step) { const px = t.ring.x[i] * .97 + x * .03, pz = t.ring.z[i] * .97 + z * .03; big.look(W).beam([px, y - .2, pz], [px, y0 + .1, pz], .45, .45, false); } peak = y0; }
  } else if (kind < .38) { // two long walls that rise past the roof, one higher
    for (const q of [-1, 1]) { const hh = 4 + R() * 7, o = lb * .3 * q; big.look(W, { glow: glow ? .22 : 0, led }).box(x - s * o, z + c * o, ang, la * (.72 + .2 * R()), .7, y - .3, y + hh); peak = Math.max(peak, y + hh); }
  } else if (kind < .58) { // a parapet that climbs to one side like a sail
    const n = t.ring.x.length, rise = 5 + R() * 8, dir = R() < .5 ? 1 : -1, inn = inset(t.ring, .5); if (inn) { const up = (px: number, pz: number) => { const u = ((px - x) * c + (pz - z) * s) / la * dir + .5; return y + .3 + rise * Math.max(0, u) ** 1.7; };
      for (let i = 0; i < n; i++) { const j = (i + 1) % n, k = Math.max(1, Math.round(Math.hypot(t.ring.x[j] - t.ring.x[i], t.ring.z[j] - t.ring.z[i]) / 5)); for (let q = 0; q < k; q++) { const f = (g: number, r: Ring): [number, number] => [r.x[i] + (r.x[j] - r.x[i]) * g, r.z[i] + (r.z[j] - r.z[i]) * g], a = f(q / k, t.ring), e = f((q + 1) / k, t.ring), a2 = f(q / k, inn), e2 = f((q + 1) / k, inn), ya = up(...a), ye = up(...e);
        big.look(W, { glow: glow ? .16 : 0, led }).quad([e[0], y - .2, e[1]], [a[0], y - .2, a[1]], [a[0], ya, a[1]], [e[0], ye, e[1]]); big.look(W, { shade: .8 }).quad([a2[0], y - .2, a2[1]], [e2[0], y - .2, e2[1]], [e2[0], ye, e2[1]], [a2[0], ya, a2[1]]); big.look(W).quad([a[0], ya, a[1]], [e[0], ye, e[1]], [e2[0], ye, e2[1]], [a2[0], ya, a2[1]], [0, 1, 0]); } } peak = y + rise; }
  } else if (kind < .74) { // smaller drums stepping up
    let r = inset(t.ring, 2.4), yy = y; for (let i = 0; i < 3 && r; i++) { const hh = 3.4 - i * .5; big.look(i % 2 ? [.4, .45, .48] : W, { gloss: i % 2 ? .6 : 0, glow: glow ? .3 + i * .15 : 0, led, ribs: i === 0 }).band(r, yy - .1, r, yy + hh); big.look(GREY).lid(r, yy + hh); yy += hh; r = areaOf(r) > 90 ? inset(r, 2.2) : null; } peak = yy;
  } else if (kind < .79) { // slim posts all round, standing free
    const n = t.ring.x.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n, l = Math.hypot(t.ring.x[j] - t.ring.x[i], t.ring.z[j] - t.ring.z[i]), k = Math.max(1, Math.round(l / 4.2)); for (let q = 0; q < k; q++) { const px = t.ring.x[i] + (t.ring.x[j] - t.ring.x[i]) * q / k, pz = t.ring.z[i] + (t.ring.z[j] - t.ring.z[i]) * q / k; big.look(W, { glow: glow ? .3 : 0, led }).beam([px, y - .2, pz], [px, y + 5.4, pz], .5, .5); } } peak = y + 5.4;
  }
  if (b.top > 95 && R() < .3) { const hh = 14 + R() * 22; big.look(PALE).beam([x, y, z], [x, y + hh * .55, z], .8, .8, false); big.beam([x, y + hh * .55, z], [x, y + hh, z], .36, .36, false); lamps.add(x, y + hh + .3, z, RED, .9, .2 + R() * .7, .12); lamps.add(x, y + hh * .55, z, RED, .6, 0, .04); }
  const n = t.ring.x.length; if (b.top > 75) for (const i of [0, Math.floor(n / 2)]) lamps.add(t.ring.x[i] * .96 + x * .04, Math.max(y + 1, b.top > 130 ? peak : y + 1), t.ring.z[i] * .96 + z * .04, RED, .7, b.top > 130 ? .15 + b.seed * .8 : 0, .04);
}
// A beach hotel's upright: a slim fin on the middle of its longest side that runs on past the roof, lit from below after dark.
function pylon(t: Tier, big: Trim, R: () => number) {
  const n = t.ring.x.length; for (let q = 0, best = 0, done = 0; q < n && done < 2; q++) { const j = (q + 1) % n, l = Math.hypot(t.ring.x[j] - t.ring.x[q], t.ring.z[j] - t.ring.z[q]); if (l < 14 || l < best) continue; best = l * .9; done++;
    const ang = Math.atan2(t.ring.z[j] - t.ring.z[q], t.ring.x[j] - t.ring.x[q]), u = .5 + (R() - .5) * .3, x = t.ring.x[q] + (t.ring.x[j] - t.ring.x[q]) * u, z = t.ring.z[q] + (t.ring.z[j] - t.ring.z[q]) * u, up = 2.5 + R() * 3.5, led = R() < .7 ? 1 + Math.floor(R() * 5) : 0;
    big.look([.86, .85, .82], { glow: .5, led }); for (const o of [-1.1, 0, 1.1]) big.box(x + Math.cos(ang) * o, z + Math.sin(ang) * o, ang, .35, 1.9, t.start, t.y1 + up * (o ? .72 : 1)); }
}
// The planted deck over a garage: a hedge at the edge, palms, a low pavilion.
function deck(t: Tier, big: Trim, R: () => number, b: Building) {
  const edge = inset(t.ring, .5), back = inset(t.ring, 1.5), row = inset(t.ring, 2.6); if (!edge || !back || !row) return; const y = t.y1; big.look([.08, .14, .045]).band(edge, y - .1, edge, y + .9); big.look([.10, .17, .055]).band(edge, y + .9, back, y + .9);
  const n = row.x.length, over = (x: number, z: number) => b.tiers.some(o => o !== t && o.y1 > y + 2 && Math.hypot(...((m: number[]) => [m[0] - x, m[1] - z])(middle(o.ring))) < Math.sqrt(o.area) * .55); let done = 0;
  for (let i = 0; i < n && done < 26; i++) { const j = (i + 1) % n, dx = row.x[j] - row.x[i], dz = row.z[j] - row.z[i], l = Math.hypot(dx, dz), k = Math.floor(l / 5.5); for (let q = 0; q < k; q++) { if (R() < .3) continue; const u = (q + .2 + R() * .6) / k, x = row.x[i] + dx * u, z = row.z[i] + dz * u; if (over(x, z)) continue; palm(big, x, y, z, 4 + R() * 3.4, R); done++; } }
}
// A tower on its way up: bare floors at the top, the core ahead of them, a hoist on its side, a net round the newest floors, and a crane.
function building(b: Building, t: Tier, big: Trim, lat: Lattice, lamps: Lamps, R: () => number) {
  const [ang, la, lb] = lie(t.ring), [x, z] = middle(t.ring), c = Math.cos(ang), s = Math.sin(ang), y = t.y1, CON: RGB = [.5, .49, .47], floors = 4, inn = inset(t.ring, 1.2) ?? t.ring;
  for (let f = 0; f < floors; f++) { const y0 = y + f * 3.4; for (let i = -1; i <= 1; i++) for (const j of [-1, 0, 1]) if (i || j) { const px = x + c * i * la * .42 - s * j * lb * .42, pz = z + s * i * la * .42 + c * j * lb * .42; big.look(CON).beam([px, y0 - .1, pz], [px, y0 + 3.3, pz], .7, .7, false); } if (f < floors - 1) { big.look(CON).band(inn, y0 + 3.1, inn, y0 + 3.4); big.look(CON, { shade: .5 }).lid(inn, y0 + 3.1, false); } }
  big.look(CON).box(x, z, ang, Math.min(9, la * .4), Math.min(8, lb * .45), y - 1, y + floors * 3.4 + 5); const net = inset(t.ring, -.35); if (net) big.look([.62, .22, .05], { ribs: true }).band(net, y - 7, net, y + .8, true);
  const hx = x + c * (la / 2 + .9), hz = z + s * (la / 2 + .9); lat.truss([hx, 1, hz], [hx, y + 9, hz], 1.5, [.62, .5, .1]); big.look([.55, .57, .58]).box(hx - s * 1.8, hz + c * 1.8, ang, 1.6, 1.6, y * .55, y * .55 + 2.6, true); const k = lb / 2 + 2.4; towerCrane(lat, big, lamps, x - s * k, z + c * k, 1, y + 24 + R() * 8, R() * 6.28, R() < .5 ? [.78, .55, .04] : [.72, .12, .06]); for (let i = 0; i < 5; i++) lamps.add(x + (R() - .5) * la * .6, y - 3.4 * i + 2, z + (R() - .5) * lb * .6, [9, 7.6, 5.4], .5);
}
