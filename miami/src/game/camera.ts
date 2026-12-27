// The camera that rides behind the ski: low, close, a little late, wider and lower the faster it goes. It follows where the ski is going more than where it points,
// so that a slide shows its side; it drops and thumps on a landing, floats in the air, keeps the horizon calm in chop, and stays out of water, walls, docks, posts and boats.
import * as THREE from 'three';
import { clamp, ease, mix, smooth, wrapPi, type Boat, type Craft } from '../core/types.ts';
import { type Sea } from '../core/sea.ts';
import { KINDS } from '../core/traffic.ts';
import { type World } from '../core/world.ts';

const { abs, atan2, cos, hypot, max, min, sin, PI } = Math;
/** What the camera likes to know beyond the plain Craft; a Ski has all of it. */
type Ridden = Craft & { world?: World | null; boats?: Boat[]; jolt?: number };
// distance, eye over the water, view from top to bottom, how far ahead it looks and how high. First portrait,
const TALL = { back: [5.5, 6.3], up: [2.15, 1.75], fov: [66, 80], aim: 15, high: 0.72 };
// then landscape: a flatter picture wants a longer lens from further off
const WIDE = { back: [5.6, 6.5], up: [1.95, 1.65], fov: [54, 60], aim: 16, high: 0.62 };

export class Chase {
  yaw = 0;
  y = 2;
  back = 4.8;
  up = 2;
  fov = 66;
  roll = 0;
  look = 0;
  shake = 0;
  lookBack = 0; // set from 0 to 1 to look behind; it swings there and back in about a fifth of a second
  private t = 0;
  private hy = 0;
  private turn = 0;
  private behind = 0;
  private dip = 0;
  private vdip = 0;
  private jolt = 0;
  private fly = 0;
  private pull = 0;
  private v = 0;
  private room = 1;
  private lift = 0;
  private lx = 1e9;
  private lz = 0;
  private near: number[] = []; // solid things close by, six numbers each: the two ends, the radius, the top
  private nx = 1e9;
  private nz = 1e9;
  private world: World | null = null;

  snap(c: Craft) {
    this.yaw = c.yaw;
    this.y = this.hy = c.y;
    this.roll = this.shake = this.turn = this.dip = this.vdip = this.fly = this.pull = this.lift = this.look = 0;
    this.room = 1;
    this.v = c.speed;
    this.jolt = (c as Ridden).jolt ?? 0;
    this.lx = c.x;
    this.lz = c.z;
    const v = smooth(9, 38, c.speed);
    this.back = mix(TALL.back[0], TALL.back[1], v);
    this.up = mix(TALL.up[0], TALL.up[1], v);
    this.fov = mix(TALL.fov[0], TALL.fov[1], v);
  }

  /** `cam` may be null, to settle without drawing. */
  update(cam: THREE.PerspectiveCamera | null, craft: Craft, dt: number, sea: Sea | null) {
    const c = craft as Ridden,
      tall = !cam || cam.aspect < 1,
      P = tall ? TALL : WIDE;
    dt = clamp(dt, 1e-3, 0.1);
    if (hypot(c.x - this.lx, c.z - this.lz) > 20 + abs(c.speed) * dt * 2) this.snap(c);
    this.lx = c.x;
    this.lz = c.z;
    this.t += dt;
    const V = hypot(c.vx, c.vz),
      v = smooth(9, 38, c.speed),
      flying = c.air > 0.12;
    // which way: mostly along the path, partly along the bow, and late, so that the ski turns before the picture does. A spring with some weight, not a string
    const along = c.speed > 1 ? smooth(2, 9, V) : 0,
      slip = wrapPi(atan2(c.vz, c.vx) - c.yaw),
      want = c.yaw + clamp(slip, -1.1, 1.1) * along * 0.72,
      stiff = mix(5.2, 7.6, v) * (flying ? 0.7 : 1);
    this.turn += (wrapPi(want - this.yaw) * stiff * stiff - this.turn * stiff * 1.9) * dt;
    this.yaw += this.turn * dt;
    this.look = ease(this.look, (c.steer * mix(0.05, 0.12, v) - clamp(slip, -0.6, 0.6) * along * 0.06) * (tall ? 0.45 : 1.2), 3, dt);
    // how high: two speeds of following. The eye goes with the swell, the spot it looks at is calmer still, so chop shakes the ski and not the horizon
    this.fly = ease(this.fly, flying ? 1 : 0, flying ? 5 : 9, dt);
    this.y = ease(this.y, c.y, mix(5.5, 3, this.fly), dt);
    this.hy = ease(this.hy, c.y, mix(2.4, 1.6, this.fly), dt);
    // knocks: a landing pushes it down on its spring, anything hard shivers it for a moment
    let hit = 0;
    if (c.jolt !== undefined) {
      hit = clamp(c.jolt - this.jolt, 0, 1.5);
      this.jolt = c.jolt;
    } else for (const h of c.hits) hit = max(hit, h.force);
    this.vdip -= hit * 2.3;
    this.vdip += (-this.dip * 190 - this.vdip * 15) * dt;
    this.dip = clamp(this.dip + this.vdip * dt, -0.34, 0.2);
    this.shake = ease(min(1, this.shake + hit * 0.55), 0, 6.5, dt);
    // how far and how wide: the throttle leaves it behind for a moment, the brake runs it up close
    const acc = clamp((c.speed - this.v) / dt, -25, 25);
    this.v = c.speed;
    this.pull = ease(this.pull, acc, 3, dt);
    this.back = ease(this.back, mix(P.back[0], P.back[1], v) + clamp(this.pull * 0.045, -0.5, 0.5) + this.fly * 0.5, 3.2, dt);
    this.up = ease(this.up, mix(P.up[0], P.up[1], v), 2.5, dt);
    this.fov = ease(this.fov, mix(P.fov[0], P.fov[1], v) + clamp(this.pull, 0, 10) * 0.25 + this.fly * 2, 3, dt);
    this.roll = ease(this.roll, clamp(c.roll, -0.6, 0.6) * (tall ? 0.22 : 0.15), 5, dt);
    this.behind = ease(this.behind, clamp(this.lookBack, 0, 1), 16, dt);
    if (this.behind < 0.002) this.behind = 0;
    if (!cam) return;

    // where it would like to be, then what is in the way: it comes in close and up over the rider rather than go through anything
    const dir = this.yaw + this.behind * PI,
      cx = cos(dir),
      sz = sin(dir),
      far = this.back * mix(1, 0.86, this.behind),
      clear = this.clear(c, -cx, -sz, far);
    this.room = ease(this.room, clear, clear < this.room ? 16 : 2.2, dt);
    const tight = clear * far < 1.3, // something stands right behind the ski: over the rider's shoulder, then
      r = max(tight ? 0.5 : 1.3, far * (tight ? clear : min(this.room, clear + 0.12))),
      x = c.x - cx * r,
      z = c.z - sz * r,
      close = 1 - r / far;
    let y = this.y * 0.8 + this.hy * 0.2 + this.up + this.dip + close * 1.1;
    const floor = this.floor(x, z, sea, cx, sz);
    this.lift = ease(this.lift, max(0, floor - y), 9, dt);
    y = max(y + this.lift * 0.2, floor);
    const roof = this.roof(x, z);
    if (y > roof) y = max(floor, roof);
    const s = this.shake * 0.055,
      T = this.t;
    cam.position.set(x + sin(T * 71) * s, y + sin(T * 57) * s, z + cos(T * 63) * s);
    const a = dir + this.look * (1 - this.behind * 2),
      high = this.y * 0.45 + this.hy * 0.55 + P.high + this.dip * 0.4;
    cam.up.set(0, 1, 0);
    cam.lookAt(c.x + cos(a) * P.aim, high - close * 3.4, c.z + sin(a) * P.aim);
    cam.rotateZ(-this.roll * (1 - this.behind * 1.6) + sin(T * 49) * this.shake * 0.007);
    cam.fov = this.fov;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
  }

  // Looks up what stands close by, every few metres.
  private around(W: World, x: number, z: number) {
    if (this.world === W && hypot(x - this.nx, z - this.nz) < 5) return;
    this.world = W;
    this.nx = x;
    this.nz = z;
    const n = this.near;
    n.length = 0;
    W.near(x, z, 16, q => {
      if (q.kind === 'post' || q.kind === 'dock') n.push(q.x0, q.z0, q.x1, q.z1, q.r, q.y1);
    });
  }
  private static off(n: number[], i: number, x: number, z: number) {
    // how far from the middle line of the i-th thing
    const dx = n[i + 2] - n[i],
      dz = n[i + 3] - n[i + 1],
      l = dx * dx + dz * dz,
      u = l ? clamp(((x - n[i]) * dx + (z - n[i + 1]) * dz) / l, 0, 1) : 0;
    return hypot(x - n[i] - dx * u, z - n[i + 1] - dz * u);
  }
  // How much of the way out from the ski is free of posts, buildings and boats, 0 to 1.
  private clear(c: Ridden, dx: number, dz: number, far: number) {
    const W = c.world,
      B = c.boats;
    if (!W && !B?.length) return 1;
    if (W) this.around(W, c.x, c.z);
    const n = this.near;
    let land = 1e9;
    for (let d = 1; d < far + 0.4; d += 0.35) {
      const x = c.x + dx * d,
        z = c.z + dz * d;
      let shut = false;
      if (W) {
        if (W.ground(x, z) === 7) shut = true;
        // with its back to a seawall it stops just behind the edge, from where it can look down past the wall at the ski
        if (land > d && W.dist(x, z) < 0) land = d;
        if (d > land + 1.3) return (land + 1.3) / far;
        for (let i = 0; i < n.length && !shut; i += 6) if (n[i + 5] > 3 && Chase.off(n, i, x, z) < n[i + 4] + 0.45) shut = true;
      }
      if (B)
        for (let i = 0; i < B.length && !shut; i++) {
          const b = B[i],
            ex = x - b.x,
            ez = z - b.z,
            l = b.len / 2 + 0.5;
          if (ex * ex + ez * ez > l * l) continue;
          const C = cos(b.yaw),
            S = sin(b.yaw),
            u = abs(ex * C + ez * S),
            w = abs(ez * C - ex * S),
            t = (ex * C + ez * S) / (b.len / 2);
          if (u < l && w < (b.beam / 2) * (t > 0.3 ? 1 - (t - 0.3) * 1.2 : 1) + 0.5 && (KINDS[b.kind]?.top ?? 3) > 1.4) shut = true;
        }
      if (shut) return max(0, (d - 0.45) / far);
    }
    return 1;
  }
  // The lowest it may be: clear of the water, of the ground behind a seawall, of a dock.
  private floor(x: number, z: number, sea: Sea | null, cx: number, sz: number) {
    let f = sea ? max(sea.height(x, z), sea.height(x + cx * 0.8, z + sz * 0.8)) + 0.6 : 0.6;
    const W = this.world,
      n = this.near;
    if (!W) return f;
    const d = W.dist(x, z);
    if (d < 1.2) f = max(f, mix(3.2, 0.6, clamp((d + 1.3) / 2.5, 0, 1)));
    for (let i = 0; i < n.length; i += 6)
      if (n[i + 5] <= 3) {
        const o = Chase.off(n, i, x, z) - n[i + 4];
        if (o < 1) f = max(f, n[i + 5] + 0.55 - max(0, o) * 0.5);
      }
    return f;
  }
  // The highest it may be: under a bridge it stays under it.
  private roof(x: number, z: number) {
    let top = 1e9;
    const W = this.world;
    if (!W) return top;
    for (const b of W.built.bridges) {
      let at = 0;
      const p = b.p;
      for (let i = 1; i < p.length; i++) {
        const [ax, az] = p[i - 1],
          dx = p[i][0] - ax,
          dz = p[i][1] - az,
          l = dx * dx + dz * dz,
          u = l ? ((x - ax) * dx + (z - az) * dz) / l : 0,
          L = Math.sqrt(l);
        if (u >= 0 && u <= 1 && hypot(x - ax - dx * u, z - az - dz * u) < b.w / 2 + 1) top = min(top, W.deck(b, (at + u * L) / b.len) - 1.5);
        at += L;
      }
    }
    return top;
  }
}
