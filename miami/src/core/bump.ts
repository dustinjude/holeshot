// Skis running into each other, into boats and into buoys. Called once a tick, after every ski has moved.
// A ski is a short thick line. A boat is a pointed box that does not care: you bounce off it, and one under way shoves you. A buoy gives and swings back.
import { clamp, type Boat } from './types.ts';
import { HALF, SIDE, type Ski } from './craft.ts';

/** A thing that floats and gives: a race buoy, a channel mark. `x`, `z` move when it is hit; where it is moored and how fast it swings are kept here once it has been. */
export interface Float {
  x: number;
  z: number;
  r: number;
  kind: 'buoy' | 'mark';
  hx?: number;
  hz?: number;
  vx?: number;
  vz?: number;
}

const DT = 1 / 60,
  { abs, cos, hypot, max, min, sin, sqrt } = Math;

export function bump(skis: Ski[], boats: Boat[], floats: Float[]) {
  for (let i = 0; i < skis.length; i++) {
    const a = skis[i];
    a.boats = boats;
    for (let j = i + 1; j < skis.length; j++) {
      const b = skis[j],
        dx = b.x - a.x,
        dz = b.z - a.z;
      if (dx * dx + dz * dz < 11 && abs(a.y - b.y) < 1) rub(a, b);
    }
    for (const b of boats) {
      const r = b.len * 0.5 + 2,
        dx = a.x - b.x,
        dz = a.z - b.z;
      if (dx * dx + dz * dz < r * r) board(a, b);
    }
    for (const f of floats) {
      const dx = a.x - f.x,
        dz = a.z - f.z,
        r = HALF + SIDE + f.r;
      if (dx * dx + dz * dz < r * r && a.y < 1.1) knock(a, f);
    }
  }
  for (const f of floats)
    if (f.hx !== undefined) {
      // a hit buoy swings back on its mooring
      f.vx = (f.vx! + (f.hx - f.x) * 5 * DT) * 0.965;
      f.vz = (f.vz! + (f.hz! - f.z) * 5 * DT) * 0.965;
      f.x += f.vx * DT;
      f.z += f.vz * DT;
      if (abs(f.vx) + abs(f.vz) < 0.02 && hypot(f.hx - f.x, f.hz! - f.z) < 0.05) {
        f.x = f.hx;
        f.z = f.hz!;
        f.hx = undefined;
      }
    }
}

// Two skis: find where the two lines come closest, push them apart, share the blow. Along the hulls it is only a rub, so two can race door to door.
// The blame shows in the force of the Hit: the ski that did the running-in gets the bigger number, up to all of it, the other as little as a third.
function rub(a: Ski, b: Ski) {
  const ax = cos(a.yaw) * HALF,
    az = sin(a.yaw) * HALF,
    bx = cos(b.yaw) * HALF,
    bz = sin(b.yaw) * HALF,
    rx = a.x - b.x,
    rz = a.z - b.z;
  const L = HALF * HALF,
    m = ax * bx + az * bz,
    c = ax * rx + az * rz,
    f = bx * rx + bz * rz,
    q = L * L - m * m;
  let s = q > 1e-3 ? clamp((m * f - c * L) / q, -1, 1) : 0,
    t = clamp((m * s + f) / L, -1, 1);
  s = clamp((m * t - c) / L, -1, 1);
  t = clamp((m * s + f) / L, -1, 1);
  const px = a.x + ax * s,
    pz = a.z + az * s,
    qx = b.x + bx * t,
    qz = b.z + bz * t;
  let nx = px - qx,
    nz = pz - qz;
  const d = hypot(nx, nz),
    deep = 2 * SIDE + 0.06 - d;
  if (deep <= 0) return;
  if (d > 1e-3) {
    nx /= d;
    nz /= d;
  } else {
    const l = hypot(rx, rz) || 1;
    nx = l > 0.01 ? rx / l : 1;
    nz = l > 0.01 ? rz / l : 0;
  }
  const x = (px + qx) / 2,
    z = (pz + qz) / 2,
    half = min(deep, 0.3) / 2;
  a.x += nx * half;
  a.z += nz * half;
  b.x -= nx * half;
  b.z -= nz * half;
  const sa = -(a.vx * nx + a.vz * nz),
    sb = b.vx * nx + b.vz * nz,
    vn = sa + sb;
  if (vn <= 0) return; // how fast each comes at the other
  const j = vn * 0.5 * 1.25,
    ux = (a.vx - b.vx) * 0.02,
    uz = (a.vz - b.vz) * 0.02;
  a.shove(x, z, nx * j - ux, nz * j - uz);
  b.shove(x, z, -nx * j + ux, -nz * j + uz);
  if (vn > 0.7) {
    const k = min(1, vn / 11),
      wa = max(0, sa),
      wb = max(0, sb),
      wrong = wa + wb > 0.01 ? wa / (wa + wb) : 0.5;
    hit(a, k * (0.33 + 0.67 * wrong), x, z, nx, nz);
    hit(b, k * (1 - 0.67 * wrong), x, z, -nx, -nz);
  }
}
const hit = (s: Ski, force: number, x: number, z: number, nx: number, nz: number) => {
  if (s.hits.length < 8) s.hits.push({ kind: 'ski', force, x, y: s.y, z, nx, nz });
  s.jolt += force;
};

// A boat seen from above, in its own frame: straight sides, a square stern, the bow drawn in over the front two fifths. Corners in halves of length and beam, going round.
const SHAPE = [
  [-1, -0.92],
  [0.2, -1],
  [0.68, -0.62],
  [1, 0],
  [0.68, 0.62],
  [0.2, 1],
  [-1, 0.92],
];
function board(s: Ski, b: Boat) {
  const c = cos(b.yaw),
    q = sin(b.yaw),
    L = b.len / 2,
    B = b.beam / 2,
    had = s.hits.length;
  for (let e = 1; e >= -1; e--) {
    const px = s.x + cos(s.yaw) * HALF * e,
      pz = s.z + sin(s.yaw) * HALF * e,
      u = (px - b.x) * c + (pz - b.z) * q,
      v = (pz - b.z) * c - (px - b.x) * q;
    if (abs(u) > L + SIDE || abs(v) > B + SIDE) continue;
    // how far outside the nearest side: inside it is the least deep side that counts, outside the nearest spot on the edge
    let deep = -1e9,
      nu = 1,
      nv = 0,
      near = 1e9,
      cu = 0,
      cv = 0;
    for (let i = 0; i < SHAPE.length; i++) {
      const A = SHAPE[i],
        D = SHAPE[(i + 1) % SHAPE.length],
        x0 = A[0] * L,
        y0 = A[1] * B,
        dx = D[0] * L - x0,
        dy = D[1] * B - y0,
        l = hypot(dx, dy),
        ou = dy / l,
        ov = -dx / l,
        off = (u - x0) * ou + (v - y0) * ov;
      if (off > deep) {
        deep = off;
        nu = ou;
        nv = ov;
      }
      const t = clamp(((u - x0) * dx + (v - y0) * dy) / (l * l), 0, 1),
        eu = u - x0 - dx * t,
        ev = v - y0 - dy * t,
        d = eu * eu + ev * ev;
      if (d < near) {
        near = d;
        cu = eu;
        cv = ev;
      }
    }
    if (deep > 0) {
      const d = sqrt(near);
      if (d >= SIDE) continue;
      deep = d;
      if (d > 1e-4) {
        nu = cu / d;
        nv = cv / d;
      }
    }
    s.against(px, pz, nu * c - nv * q, nu * q + nv * c, min(SIDE - deep, 0.5), 'boat', 0.35, c * b.speed, q * b.speed);
  }
  for (let i = had; i < s.hits.length; i++) s.jolt += s.hits[i].force;
}

function knock(s: Ski, f: Float) {
  const ch = cos(s.yaw),
    sh = sin(s.yaw),
    t = clamp((f.x - s.x) * ch + (f.z - s.z) * sh, -HALF, HALF),
    px = s.x + ch * t,
    pz = s.z + sh * t;
  let nx = f.x - px,
    nz = f.z - pz;
  const d = hypot(nx, nz),
    deep = SIDE + f.r - d;
  if (deep <= 0) return;
  if (d > 1e-3) {
    nx /= d;
    nz /= d;
  } else {
    nx = -sh;
    nz = ch;
  }
  if (f.hx === undefined) {
    f.hx = f.x;
    f.hz = f.z;
    f.vx = f.vz = 0;
  }
  const heavy = f.kind === 'mark' ? 0.5 : 0.12,
    vn = (s.vx - f.vx!) * nx + (s.vz - f.vz!) * nz;
  f.x += nx * deep * (1 - heavy);
  f.z += nz * deep * (1 - heavy);
  s.x -= nx * deep * heavy;
  s.z -= nz * deep * heavy;
  if (vn <= 0) return;
  f.vx! += nx * vn * 1.3 * (1 - heavy);
  f.vz! += nz * vn * 1.3 * (1 - heavy);
  s.shove(px, pz, -nx * vn * heavy, -nz * vn * heavy);
  if (vn > 0.8 && s.hits.length < 8) {
    const k = min(1, vn / 16) * (0.6 + heavy);
    s.hits.push({ kind: 'buoy', force: k, x: f.x, y: 0.3, z: f.z, nx: -nx, nz: -nz });
    s.jolt += k;
  }
}
