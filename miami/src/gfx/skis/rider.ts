// What the rider does with his body. Nothing here is a clip: a few springs are driven by what the craft does under him and by what the thumbs ask for, and they
// say where the hips, the chest, the head, the elbows and the knees go. Hands stay on the bars and feet in the wells, whatever happens in between (see rig.ts).
import { Quaternion, Vector3 } from 'three';
import { clamp, mix, smooth, wrapPi, type Craft } from '../../core/types.ts';
import { FIT } from './fit.ts';
import { ARM, handTurn, LEG, Pose, type Rig } from './rig.ts';

const X = new Vector3(1, 0, 0),
  Y = new Vector3(0, 1, 0),
  Z = new Vector3(0, 0, 1);
const u = new Vector3(),
  v = new Vector3(),
  w = new Vector3(),
  g = new Vector3(),
  q = new Quaternion(),
  r = new Quaternion();
const AXIS = new Vector3(...(FIT.bars.axis as [number, number, number])).normalize(),
  PIVOT = new Vector3(...(FIT.bars.pivot as [number, number, number]));

/** A weight on a spring. `f` is how many times a second it would swing, `z` how soon it settles (1: no swing at all). */
export class Spring {
  x = 0;
  v = 0;
  step(to: number, f: number, z: number, dt: number) {
    const k = 6.2832 * f;
    this.v += ((to - this.x) * k * k - 2 * z * k * this.v) * dt;
    this.x += this.v * dt;
    return this.x;
  }
}

/** Where somebody looks who has nothing to do, -1 to 1: a while at one spot, then half a second to the next. */
export function glance(t: number, seed: number, every = 2.7) {
  const n = t / every + seed * 3.7,
    i = Math.floor(n),
    at = (k: number) => {
      const h = Math.sin(k * 127.1 + seed * 311.7) * 43758.5453;
      return (h - Math.floor(h)) * 2 - 1;
    };
  return mix(at(i), at(i + 1), smooth(1 - 0.55 / every, 1, n - i));
}

/** How far the bars are turned, in radians, to the right positive. */
export const barsAt = (steer: number) => steer * FIT.bars.turn;
/** The turn of the bars about their column, which leans back: to the right means clockwise seen from above. */
export const barsTurn = (out: Quaternion, a: number) => out.setFromAxisAngle(AXIS, -a);

/** Where the wrists go and how the hands lie with the bars at angle `a`. */
export function grips(p: Pose, a: number) {
  barsTurn(q, a);
  for (let s = 0; s < 2; s++) {
    const side = s ? 1 : -1,
      G = FIT.grip;
    g.set(G.at[0], G.at[1], G.at[2] * side)
      .sub(PIVOT)
      .applyQuaternion(q)
      .add(PIVOT); // the middle of the grip
    u.set(-G.out[0], -G.out[1], -G.out[2] * side)
      .normalize()
      .applyQuaternion(q); // the thumb points inward along the bar
    v.set(0.95, -0.3, 0).addScaledVector(u, -0.1).applyQuaternion(q);
    handTurn(p.hand[s].q, !!s, v, u); // the knuckles forward and a little down
    w.set(0, -1, 0).applyQuaternion(p.hand[s].q);
    v.set(0, 0, side).applyQuaternion(p.hand[s].q); // out of the palm, and along the fingers
    p.hand[s].p.copy(g).addScaledVector(v, -0.092).addScaledVector(w, -0.036);
    p.hand[s].open = 0;
  }
}
/** The pose the meshes are saved in: half out of the seat, bars straight. Changing it means making the riders' files again. */
export function bindPose(p: Pose) {
  grips(p, 0);
  p.hip.set(-0.4, 0.63, 0);
  p.hipQ.setFromAxisAngle(Z, -0.45);
  p.chestQ.setFromAxisAngle(Z, -0.72);
  p.headQ.identity();
  p.shrug = 0;
  for (let s = 0; s < 2; s++) {
    const side = s ? 1 : -1,
      F = FIT.foot;
    p.foot[s].p.set(F.ankle[0], F.ankle[1], F.ankle[2] * side);
    p.foot[s].q.setFromAxisAngle(Y, -F.toe * side);
    p.foot[s].toe = 0;
    p.elbow[s].set(-0.35, -0.55, side * 0.8);
    p.knee[s].set(1, 0.5, side * 0.34);
  }
  return p;
}

export class Rider {
  readonly pose = new Pose();
  readonly rig: Rig;
  /** How big he is next to the first one, and how he rides: `loose` 0 to 1 moves more. */
  loose = 1;
  /** What he does: rides, sits there with his hands on his thighs, or stands up in the foot wells and swings one arm over his head, to be seen from far away. */
  does: 'ride' | 'sit' | 'wave' = 'ride';
  /** Where one arm points, for as long as this is set: a direction in the world, level with the horizon. */
  point: number | undefined;
  /** The direction to whoever he waves at, in the world. */
  who = 0;
  // What moves him. Whoever sits behind him feels these too (passenger.ts).
  readonly legs = new Spring();
  readonly stand = new Spring();
  readonly fore = new Spring();
  readonly lean = new Spring();
  readonly tuck = new Spring();
  readonly side = new Spring();
  readonly gaze = new Spring();
  private nod = new Spring();
  private tip = new Spring();
  private seed: number;
  private sits = 0;
  private waves = 0;
  private arm = { up: new Spring(), side: 0, at: 0, since: 0 }; // the arm that points: how far it has come up, which one, its angle from the bow, and for how long
  private vy = 0;
  private sp = 0;
  private ay = 0;
  private rough = 0;
  private t: number;
  private fresh = true;
  private rest = 0;
  private off = 0;
  private low = 0;
  private bar = 0;
  private yv = 0;
  /** The bars, as drawn: radians to the right. */
  get bars() {
    return this.bar;
  }

  constructor(rig: Rig, seed = 0) {
    this.rig = rig;
    this.seed = seed;
    this.t = seed * 7.31;
    bindPose(this.pose);
  }

  /** He is on another ski, or somewhere else altogether: nothing is left of what threw him about before. */
  begin() {
    this.fresh = true;
    this.sits = this.does === 'ride' ? 0 : 1;
    this.waves = this.does === 'wave' ? 1 : 0;
    this.arm.up.x = this.arm.up.v = 0;
    for (const s of [this.legs, this.stand, this.fore, this.lean, this.tuck, this.nod, this.side, this.gaze]) s.x = s.v = 0;
  }

  /** The craft moved: `dt` seconds later, where is the body? */
  update(c: Craft, dt: number) {
    if (dt > 0.25 || dt <= 0) dt = 1 / 60;
    const seat = FIT.seat,
      V = c.speed,
      sit = c.y + Math.sin(c.pitch) * seat.x;
    if (this.fresh) {
      this.fresh = false;
      this.vy = 0;
      this.sp = V;
      this.yv = sit;
      this.bar = barsAt(c.steer);
      for (let i = 0; i < 90; i++) this.springs(c, 1 / 60, 0, 0);
    }
    // What the seat does under him: how hard it comes up, how hard it is pushed ahead.
    const vy = clamp((sit - this.yv) / dt, -12, 12);
    this.yv = sit;
    const ay = clamp((vy - this.vy) / dt, -60, 90);
    this.vy = vy;
    const ax = clamp((V - this.sp) / dt, -30, 20);
    this.sp = V;
    const n = Math.max(1, Math.ceil(dt * 120)),
      h = dt / n;
    for (let i = 0; i < n; i++) this.springs(c, h, ay, ax);
    this.place(c);
  }

  /** The ski ran into something that pushed it ahead by `f` and to the right by `r` (0 to 1 each): the body keeps going the way it went, and the head after it. */
  knock(f: number, r: number) {
    this.fore.v -= clamp(f, -1, 1) * 1.5;
    this.nod.v -= clamp(f, -1, 1) * 2.2;
    this.lean.v -= clamp(r, -1, 1) * 3.4;
    this.side.v -= clamp(r, -1, 1) * 2;
  }

  private springs(c: Craft, dt: number, ay: number, ax: number) {
    const V = Math.abs(c.speed),
      fast = smooth(14, 36, V),
      plane = smooth(4, 11, V),
      air = smooth(0.08, 0.3, c.air),
      going = smooth(0.6, 3, V);
    this.t += dt;
    this.ay += (ay - this.ay) * Math.min(1, dt * 30);
    this.rough += (Math.min(1, Math.abs(this.ay) / 13) - this.rough) * Math.min(1, dt * (Math.abs(this.ay) / 13 > this.rough ? 5 : 0.9));
    const rough = smooth(0.1, 0.62, this.rough) * plane,
      back = Math.max(0, -c.weight),
      front = Math.max(0, c.weight);
    // Out of the seat: hovering just over it when it runs, right up on the pegs in chop and in the air, down on it when flat water lets him.
    const falling = air * smooth(-0.5, -4, this.vy),
      up = clamp(
        plane * 0.24 + rough * 0.62 + air * 0.34 + falling * 0.3 + Math.abs(c.steer) * plane * 0.12 - fast * (1 - rough) * 0.1 + back * 0.1 * plane,
        0,
        1,
      );
    this.stand.step(up, 1.7, 0.9, dt);
    // The legs are the spring between the hull and the body: when the hull comes up at him they give, when it drops away they follow it.
    const soft = mix(0.12, 0.62, clamp(this.stand.x * 2.2, 0, 1));
    this.legs.v -= this.ay * soft * dt;
    this.legs.step(0, 1.25, 0.62, dt);
    if (this.legs.x < -0.26) {
      this.legs.x = -0.26;
      this.legs.v = Math.max(0, this.legs.v);
    }
    if (this.legs.x > 0.17) {
      this.legs.x = 0.17;
      this.legs.v = Math.min(0, this.legs.v);
    }
    this.nod.v += clamp(this.ay, -20, 60) * 0.055 * dt;
    this.nod.step(0, 1.9, 0.5, dt);
    // Forward and back: the push of the jet leaves him behind for a moment, the brake throws him at the bars; the thumb does the rest.
    this.fore.step(clamp(c.weight * 0.17 - ax * 0.0085, -0.2, 0.2), 1.8, 0.75, dt);
    // Down behind the bars when it is flat out and smooth, or when he puts his weight forward.
    this.tuck.step(clamp(fast * (1 - rough * 0.75) * (1 - back) * (1 - air * 0.4) * smooth(0.4, 0.9, c.throttle) + front * 0.45 * plane, 0, 1), 0.9, 1, dt);
    // Into the turn, before the hull has finished leaning, and further than it does. In the air he goes with the bars only a little.
    const g = clamp((c.vyaw * c.speed) / 9.81, -2, 2);
    this.lean.step(clamp(c.steer * 0.24 * going + g * 0.16, -0.56, 0.56) * mix(1, 0.3, air) * plane + c.steer * 0.05, 1.8, 0.72, dt);
    this.side.step(clamp(g * 0.5 + c.steer * 0.5, -1, 1) * plane * mix(1, 0.4, air), 1.5, 0.8, dt);
    this.gaze.step(clamp(c.steer * 0.5 + c.vyaw * 0.28, -0.95, 0.95), 2.2, 0.85, dt);
    this.tip.step(c.pitch, 2.6, 0.8, dt);
    this.bar += (barsAt(c.steer) - this.bar) * Math.min(1, dt * 24);
    // Standing still for a while: now and then the left hand comes off and shakes itself loose on the thigh.
    const idle = V < 2.2 && c.throttle < 0.1 && Math.abs(c.steer) < 0.2 && c.air === 0,
      free = this.does === 'ride' && this.point === undefined && this.arm.up.x < 0.01;
    this.low += ((idle ? 1 : 0) - this.low) * Math.min(1, dt * 2.5);
    this.rest = idle && free ? this.rest + dt : 0;
    const k = this.rest % 11;
    this.off += ((this.rest > 3 && k > 3 && k < 6.6 ? 1 : 0) - this.off) * Math.min(1, dt * (this.off > 0.5 ? 5 : 3.4));
    this.sits += ((this.does === 'ride' ? 0 : 1) - this.sits) * Math.min(1, dt * 4);
    this.waves += ((this.does === 'wave' ? 1 : 0) - this.waves) * Math.min(1, dt * 4);
    this.pointing(c, dt);
  }

  // The arm that points comes up in about a third of a second. The left one does it, because the right thumb has the throttle, unless the spot is to the right: an arm
  // across the chest cannot be read from behind.
  private pointing(c: Craft, dt: number) {
    const m = this.arm,
      on = this.point !== undefined,
      to = on ? wrapPi(this.point! - c.yaw) : m.at,
      wrong = on && (m.side ? to < 0.08 && to > -2.9 : to > 0.3 && to < 2.9);
    if (m.up.x < 0.04) {
      if (on) m.at = to;
      if (wrong) m.side = 1 - m.side;
      m.since = 0;
    } else m.at += wrapPi(to - m.at) * Math.min(1, dt * 7);
    m.since += dt;
    m.up.step(on && !(wrong && m.up.x >= 0.04) ? 1 : 0, 1.7, 0.95, dt);
  }

  private place(c: Craft) {
    const p = this.pose,
      T = this.t,
      F = FIT.foot,
      seat = FIT.seat,
      k = this.loose,
      stand = clamp(this.stand.x, 0, 1),
      tuck = clamp(this.tuck.x, 0, 1),
      lean = this.lean.x * k,
      side = this.side.x * k,
      off = smooth(0, 1, this.off),
      low = this.low,
      sits = smooth(0, 1, this.sits),
      waves = smooth(0, 1, this.waves),
      up = clamp(this.arm.up.x, 0, 1.02),
      swing = Math.sin(T * 4.4);
    // He looks where he points for a moment, then goes back and forth between that and the water ahead.
    const at = this.arm.at,
      there = up * (this.arm.since < 1.3 ? 1 : mix(0.3, 1, smooth(-0.35, 0.35, Math.cos((this.arm.since - 1.3) * 2.1)))),
      idly = glance(T, this.seed),
      him = wrapPi(this.who - c.yaw); // where the one he waves at is, seen from the bow
    const breath = Math.sin(T * 1.55) * mix(0.012, 0.02, low),
      sway = Math.sin(T * 0.83) * 0.5 + Math.sin(T * 1.37 + 1) * 0.5;
    // The hips. Seated they rest in the hollow; standing they come up and forward over the feet; in a turn they slide off to the inside.
    const lift = stand * 0.235 + this.legs.x * k,
      over = smooth(0, 0.1, lift);
    let y = seat.y + 0.098 + Math.max(0, lift) + Math.min(0, lift) * 0.12 - Math.abs(side) * 0.025 * over - tuck * 0.022 * over;
    let x = seat.x + 0.055 * plane(c) + stand * 0.03 + this.fore.x * mix(0.55, 1, over) - tuck * 0.01;
    const z = side * mix(0.05, 0.125, over) + sway * 0.008 * low;
    // The back. Pitch is kept for the eye of the world, not of the ski: when the bow comes up he leans further over the bars.
    const nod = clamp(this.nod.x * k, -0.25, 0.4),
      pitch = mix(0.3, 0.6, plane(c)) + stand * 0.46 + tuck * 0.5 + this.fore.x * 0.9 + this.tip.x * 0.62 + nod + breath * 0.4 - low * 0.12;
    for (let pass = 0, more = 0; pass < 9; pass++) {
      const P = clamp(mix(pitch, 0.07 + breath * 0.5 + this.tip.x * 0.4, sits) + more, -0.2, 1.32),
        hp = clamp(mix(P * 0.62 + stand * 0.1 - low * 0.06, -0.02, sits), -0.3, 1.0);
      p.hip.set(x, y, z);
      // Whoever wants to be seen stands up, straight over his feet, and keeps his balance with the hips while the ski rolls under him.
      if (waves > 0.001) p.hip.lerp(w.set(F.ankle[0] - 0.05, 1.075 + breath * 0.3, -c.roll * 0.5 - swing * 0.03), waves);
      p.hipQ.setFromAxisAngle(X, lean * 0.45);
      p.hipQ.premultiply(q.setFromAxisAngle(Y, -side * 0.1)).multiply(q.setFromAxisAngle(Z, -hp));
      p.chestQ.setFromAxisAngle(X, lean * 1.1 + sway * 0.012 * low - waves * (0.04 - swing * 0.1) - c.roll * 0.5 * sits);
      const round =
        mix(-this.gaze.x * 0.22 - this.bar * 0.18 + off * 0.14 - idly * 0.22 * sits, -clamp(him * 0.6, -0.8, 0.8), waves) - clamp(at * 0.34, -0.62, 0.62) * up;
      p.chestQ.premultiply(q.setFromAxisAngle(Y, round)).multiply(q.setFromAxisAngle(Z, -P));
      // The head stays level with the horizon and looks where he is going.
      const roll = -(c.roll * 0.55),
        ride = -this.gaze.x * 0.92 + low * 0.22 * Math.sin(T * 0.31) * (1 - Math.abs(c.steer)),
        look = mix(mix(mix(ride, -idly * 0.95, sits), -clamp(him, -1.5, 1.5), waves), -clamp(at * 0.82, -1.35, 1.35), there);
      p.headQ
        .setFromAxisAngle(Y, look)
        .multiply(q.setFromAxisAngle(X, roll + lean * 0.1))
        .multiply(q.setFromAxisAngle(Z, -this.tip.x * 0.75 - 0.05 + tuck * 0.05 - nod * 0.5 - low * 0.04 + breath * 0.3));
      p.shrug = clamp(tuck * 0.8 + stand * 0.3 + Math.max(0, nod) * 2, 0, 1);
      this.limbs(lean, side, stand, tuck, off, F);
      if (sits > 0.001) this.hands(sits, waves, swing, him);
      if (up > 0.001) this.aim(c, up);
      this.rig.solve(p);
      // A hand on the bars that would not reach: he leans in further. One that is in the air goes wherever the shoulder takes it.
      let miss = 0;
      for (let s = 0; s < 2; s++) miss = Math.max(miss, this.rig.short[s] * (1 - sits) * (s === this.arm.side ? 1 - Math.min(1, up) : 1) * (s ? 1 : 1 - off));
      if (miss < 0.001) break;
      more += miss * 1.9;
      x += miss * 0.9;
      y -= over * miss * 0.5;
    }
  }

  private limbs(lean: number, side: number, stand: number, tuck: number, off: number, F: typeof FIT.foot) {
    const p = this.pose;
    grips(p, this.bar);
    for (let s = 0; s < 2; s++) {
      const m = s ? 1 : -1,
        inside = clamp(side * m, 0, 1),
        outside = clamp(-side * m, 0, 1);
      // Feet stay where they are; the heel comes up as his weight goes over the toes, more on the outside foot.
      const up = clamp(stand * 0.22 + tuck * 0.16 + outside * 0.16 + Math.max(0, this.fore.x) * 0.8 - Math.max(0, -this.fore.x) * 0.5, 0, 0.5),
        bx = F.ankle[0] + 0.165,
        by = F.floor + 0.02,
        dx = F.ankle[0] - bx,
        dy = F.ankle[1] - by,
        C = Math.cos(up),
        S = Math.sin(up),
        f = p.foot[s];
      f.p.set(bx + dx * C + dy * S, by - dx * S + dy * C, F.ankle[2] * m);
      f.q.setFromAxisAngle(Y, -F.toe * m - inside * 0.16 * m).multiply(q.setFromAxisAngle(Z, -up));
      f.toe = up;
      // The inside knee opens into the turn, the outside one presses against the seat.
      p.knee[s].set(1, 0.55, m * clamp(0.3 + inside * 1.0 - outside * 0.24 + stand * 0.12, 0.02, 1.5));
      p.elbow[s].set(-0.3, mix(-0.62, -0.05, clamp(tuck * 0.5 + stand * 0.7 + outside * 0.4, 0, 1)), m * (0.72 + tuck * 0.2));
    }
    if (off > 0.001) {
      // the left hand on its way to the thigh and back, by way of a small arc
      const H = p.hand[0],
        arc = Math.sin(off * Math.PI),
        shake = Math.sin(this.t * 17) * 0.05 * smooth(0.2, 0.5, off) * smooth(1, 0.8, off);
      u.copy(this.rig.at[21])
        .lerp(this.rig.at[20], 0.42)
        .add(w.set(-0.03, 0.085, -0.02));
      H.p.lerp(u, off).add(w.set(0.02 * arc, 0.05 * arc, -0.09 * arc));
      v.set(0.72, -0.55, 0.38).normalize();
      w.set(0.3, 0.1, 0.95);
      handTurn(r, false, v, w);
      H.q.slerp(r, off).multiply(q.setFromAxisAngle(X, shake));
      H.open = off * 0.55;
      p.elbow[0].set(-0.5, -0.5, -0.7);
    }
  }

  // Off the bars: both hands on the thighs, or the right one high up, swinging in a wide arc from side to side, and the left one out for balance. The arc lies square to the
  // eye of whoever it is meant for, wherever the ski points.
  private hands(sits: number, waves: number, swing: number, him: number) {
    const p = this.pose;
    for (let s = 0; s < 2; s++) {
      const m = s ? 1 : -1,
        H = p.hand[s];
      onThigh(this.rig, s, u, r);
      H.p.lerp(u, sits);
      H.q.slerp(r, sits);
      H.open = mix(H.open, 0.7, sits);
      p.elbow[s].lerp(w.set(-0.55, -0.35, m * 0.75), sits);
      if (waves < 0.001) continue;
      const a = s ? 0.3 + swing * 0.85 : 2.45 - swing * 0.12; // the angle of the arm from straight up
      if (s) {
        const flip = Math.cos(him) < -0.3 ? -1 : 1, // with his back to them the arm goes out to the same side of his body, not across it
          sx = -Math.sin(him) * flip,
          sz = Math.cos(him) * flip;
        v.set(sx * Math.sin(a), Math.cos(a), sz * Math.sin(a)).normalize();
        handTurn(r, true, v, w.set(-sx * Math.cos(a), Math.sin(a), -sz * Math.cos(a)));
      } else {
        v.set(0.06, Math.cos(a), Math.sin(a) * m).normalize();
        handTurn(r, false, v, w.set(1, 0, 0));
      }
      u.copy(this.rig.at[ARM[s] + 1]).addScaledVector(v, this.rig.reach(s) * 0.96);
      H.p.lerp(u, waves);
      H.q.slerp(r, waves);
      H.open = mix(H.open, s ? 1 : 0.6, waves);
      p.elbow[s].lerp(s ? w.set(-0.2, -0.1, 1) : w.set(-1, -0.2, -0.3), waves);
    }
  }

  // One arm out along a direction in the world, whichever way the ski is rolled or pitched at the moment. Seen from behind it is raised more the further ahead it points,
  // because an arm that points straight away from the eye cannot be seen.
  private aim(c: Craft, up: number) {
    const s = this.arm.side,
      m = s ? 1 : -1,
      H = this.pose.hand[s],
      A = this.arm.at,
      ahead = smooth(-0.2, 0.95, Math.cos(A)),
      rise = 0.1 + 0.36 * ahead;
    v.set(Math.cos(A) * Math.cos(rise), Math.sin(rise), Math.sin(A) * Math.cos(rise));
    v.applyQuaternion(q.setFromAxisAngle(Z, -c.pitch)).applyQuaternion(q.setFromAxisAngle(X, -c.roll));
    v.z += m * 0.24 * ahead * ahead; // a little outward, clear of the head
    v.normalize();
    const root = this.rig.at[ARM[s] + 1],
      far = this.rig.reach(s) * 0.965,
      arc = Math.sin(Math.min(1, up) * Math.PI);
    u.copy(root).addScaledVector(v, far);
    H.p.lerp(u, up).add(w.set(0, 0.06 * arc, m * 0.1 * arc));
    u.copy(H.p).sub(root);
    if (u.length() > far) H.p.copy(root).add(u.setLength(far));
    handTurn(r, !!s, v, w.set(0, 1, 0).addScaledVector(X, -0.15));
    H.q.slerp(r, up);
    H.open = mix(H.open, 1, up);
    this.pose.elbow[s].lerp(w.set(-0.1, -0.8, m * 0.6), up);
  }
}
/** Where a wrist goes and how the hand lies when it rests on the thigh of a body that sits, `high` metres over the bone. */
export function onThigh(rig: Rig, s: number, at: Vector3, turned: Quaternion, high = 0.1) {
  const m = s ? 1 : -1,
    hip = rig.at[LEG[s]],
    knee = rig.at[LEG[s] + 1];
  at.copy(knee).sub(hip).normalize();
  g.set(0, 1, 0).addScaledVector(at, -at.y).normalize(); // straight out of the top of the thigh
  handTurn(turned, !!s, v.copy(at).addScaledVector(Z, -m * 0.35).addScaledVector(g, -0.12), w.set(0.3, 0.1, -m));
  at.copy(hip).lerp(knee, 0.46).addScaledVector(g, high);
  at.z += m * 0.015;
}
const plane = (c: Craft) => smooth(3, 11, Math.abs(c.speed));
