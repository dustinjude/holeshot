// What the rider does with his body. Nothing here is a clip: a few springs are driven by what the craft does under him and by what the thumbs ask for, and they
// say where the hips, the chest, the head, the elbows and the knees go. Hands stay on the bars and feet in the wells, whatever happens in between (see rig.ts).
import { Quaternion, Vector3 } from 'three';
import { clamp, mix, smooth, type Craft } from '../../core/types.ts';
import { FIT } from './fit.ts';
import { handTurn, Pose, type Rig } from './rig.ts';

const X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1);
const u = new Vector3(), v = new Vector3(), w = new Vector3(), g = new Vector3(), q = new Quaternion(), r = new Quaternion();
const AXIS = new Vector3(...FIT.bars.axis as [number, number, number]).normalize(), PIVOT = new Vector3(...FIT.bars.pivot as [number, number, number]);

/** A weight on a spring. `f` is how many times a second it would swing, `z` how soon it settles (1: no swing at all). */
class Spring { x = 0; v = 0; step(to: number, f: number, z: number, dt: number) { const k = 6.2832 * f; this.v += ((to - this.x) * k * k - 2 * z * k * this.v) * dt; this.x += this.v * dt; return this.x; } }

/** How far the bars are turned, in radians, to the right positive. */
export const barsAt = (steer: number) => steer * FIT.bars.turn;
/** The turn of the bars about their column, which leans back: to the right means clockwise seen from above. */
export const barsTurn = (out: Quaternion, a: number) => out.setFromAxisAngle(AXIS, -a);

/** Where the wrists go and how the hands lie with the bars at angle `a`. */
export function grips(p: Pose, a: number) {
  barsTurn(q, a);
  for (let s = 0; s < 2; s++) {
    const side = s ? 1 : -1, G = FIT.grip; g.set(G.at[0], G.at[1], G.at[2] * side).sub(PIVOT).applyQuaternion(q).add(PIVOT);        // the middle of the grip
    u.set(-G.out[0], -G.out[1], -G.out[2] * side).normalize().applyQuaternion(q);                                                    // the thumb points inward along the bar
    v.set(.95, -.30, 0).addScaledVector(u, -.10).applyQuaternion(q); handTurn(p.hand[s].q, !!s, v, u);                               // the knuckles forward and a little down
    w.set(0, -1, 0).applyQuaternion(p.hand[s].q); v.set(0, 0, side).applyQuaternion(p.hand[s].q);                                    // out of the palm, and along the fingers
    p.hand[s].p.copy(g).addScaledVector(v, -.092).addScaledVector(w, -.036); p.hand[s].open = 0;
  }
}
/** The pose the meshes are saved in: half out of the seat, bars straight. Changing it means making the riders' files again. */
export function bindPose(p: Pose) {
  grips(p, 0); p.hip.set(-.40, .63, 0); p.hipQ.setFromAxisAngle(Z, -.45); p.chestQ.setFromAxisAngle(Z, -.72); p.headQ.identity(); p.shrug = 0;
  for (let s = 0; s < 2; s++) { const side = s ? 1 : -1, F = FIT.foot; p.foot[s].p.set(F.ankle[0], F.ankle[1], F.ankle[2] * side); p.foot[s].q.setFromAxisAngle(Y, -F.toe * side); p.foot[s].toe = 0; p.elbow[s].set(-.35, -.55, side * .8); p.knee[s].set(1, .5, side * .34); }
  return p;
}

export class Rider {
  readonly pose = new Pose(); readonly rig: Rig;
  /** How big he is next to the first one, and how he rides: `loose` 0 to 1 moves more. */
  loose = 1;
  private legs = new Spring(); private stand = new Spring(); private fore = new Spring(); private lean = new Spring(); private tuck = new Spring(); private nod = new Spring(); private side = new Spring(); private gaze = new Spring(); private tip = new Spring();
  private vy = 0; private sp = 0; private ay = 0; private rough = 0; private t: number; private fresh = true; private rest = 0; private off = 0; private low = 0; private bar = 0; private yv = 0;
  /** The bars, as drawn: radians to the right. */
  get bars() { return this.bar; }

  constructor(rig: Rig, seed = 0) { this.rig = rig; this.t = seed * 7.31; bindPose(this.pose); }

  /** The craft moved: `dt` seconds later, where is the body? */
  update(c: Craft, dt: number) {
    if (dt > .25 || dt <= 0) dt = 1 / 60; const seat = FIT.seat, V = c.speed, sit = c.y + Math.sin(c.pitch) * seat.x;
    if (this.fresh) { this.fresh = false; this.vy = 0; this.sp = V; this.yv = sit; this.bar = barsAt(c.steer); for (let i = 0; i < 90; i++) this.springs(c, 1 / 60, 0, 0); }
    // What the seat does under him: how hard it comes up, how hard it is pushed ahead.
    const vy = clamp((sit - this.yv) / dt, -12, 12); this.yv = sit; const ay = clamp((vy - this.vy) / dt, -60, 90); this.vy = vy; const ax = clamp((V - this.sp) / dt, -30, 20); this.sp = V;
    const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n; for (let i = 0; i < n; i++) this.springs(c, h, ay, ax); this.place(c);
  }

  private springs(c: Craft, dt: number, ay: number, ax: number) {
    const V = Math.abs(c.speed), fast = smooth(14, 36, V), plane = smooth(4, 11, V), air = smooth(.08, .3, c.air), going = smooth(.6, 3, V); this.t += dt;
    this.ay += (ay - this.ay) * Math.min(1, dt * 30); this.rough += (Math.min(1, Math.abs(this.ay) / 13) - this.rough) * Math.min(1, dt * (Math.abs(this.ay) / 13 > this.rough ? 5 : .9));
    const rough = smooth(.10, .62, this.rough) * plane, back = Math.max(0, -c.weight), front = Math.max(0, c.weight);
    // Out of the seat: hovering just over it when it runs, right up on the pegs in chop and in the air, down on it when flat water lets him.
    const falling = air * smooth(-.5, -4, this.vy), up = clamp(plane * .24 + rough * .62 + air * .34 + falling * .3 + Math.abs(c.steer) * plane * .12 - fast * (1 - rough) * .10 + back * .10 * plane, 0, 1); this.stand.step(up, 1.7, .9, dt);
    // The legs are the spring between the hull and the body: when the hull comes up at him they give, when it drops away they follow it.
    const soft = mix(.12, .62, clamp(this.stand.x * 2.2, 0, 1)); this.legs.v -= this.ay * soft * dt; this.legs.step(0, 1.25, .62, dt); if (this.legs.x < -.26) { this.legs.x = -.26; this.legs.v = Math.max(0, this.legs.v); } if (this.legs.x > .17) { this.legs.x = .17; this.legs.v = Math.min(0, this.legs.v); }
    this.nod.v += clamp(this.ay, -20, 60) * .055 * dt; this.nod.step(0, 1.9, .5, dt);
    // Forward and back: the push of the jet leaves him behind for a moment, the brake throws him at the bars; the thumb does the rest.
    this.fore.step(clamp(c.weight * .17 - ax * .0085, -.2, .2), 1.8, .75, dt);
    // Down behind the bars when it is flat out and smooth, or when he puts his weight forward.
    this.tuck.step(clamp(fast * (1 - rough * .75) * (1 - back) * (1 - air * .4) * smooth(.4, .9, c.throttle) + front * .45 * plane, 0, 1), .9, 1, dt);
    // Into the turn, before the hull has finished leaning, and further than it does. In the air he goes with the bars only a little.
    const g = clamp(c.vyaw * c.speed / 9.81, -2, 2); this.lean.step(clamp(c.steer * .24 * going + g * .16, -.56, .56) * mix(1, .3, air) * plane + c.steer * .05, 1.8, .72, dt); this.side.step(clamp(g * .5 + c.steer * .5, -1, 1) * plane * mix(1, .4, air), 1.5, .8, dt);
    this.gaze.step(clamp(c.steer * .5 + c.vyaw * .28, -.95, .95), 2.2, .85, dt); this.tip.step(c.pitch, 2.6, .8, dt); this.bar += (barsAt(c.steer) - this.bar) * Math.min(1, dt * 24);
    // Standing still for a while: now and then the left hand comes off and shakes itself loose on the thigh.
    const idle = V < 2.2 && c.throttle < .1 && Math.abs(c.steer) < .2 && c.air === 0; this.low += ((idle ? 1 : 0) - this.low) * Math.min(1, dt * 2.5); this.rest = idle ? this.rest + dt : 0; const k = this.rest % 11;
    this.off += ((this.rest > 3 && k > 3 && k < 6.6 ? 1 : 0) - this.off) * Math.min(1, dt * (this.off > .5 ? 5 : 3.4));
  }

  private place(c: Craft) {
    const p = this.pose, T = this.t, F = FIT.foot, seat = FIT.seat, k = this.loose, stand = clamp(this.stand.x, 0, 1), tuck = clamp(this.tuck.x, 0, 1), lean = this.lean.x * k, side = this.side.x * k, off = smooth(0, 1, this.off), low = this.low;
    const breath = Math.sin(T * 1.55) * mix(.012, .02, low), sway = Math.sin(T * .83) * .5 + Math.sin(T * 1.37 + 1) * .5;
    // The hips. Seated they rest in the hollow; standing they come up and forward over the feet; in a turn they slide off to the inside.
    const lift = stand * .31 + this.legs.x * k, over = smooth(0, .1, lift); let y = seat.y + .098 + Math.max(0, lift) + Math.min(0, lift) * .12 - Math.abs(side) * .025 * over;
    let x = seat.x + .055 * plane(c) + stand * .05 + this.fore.x * mix(.55, 1, over) + tuck * .015; const z = side * mix(.05, .125, over) + sway * .008 * low;
    // The back. Pitch is kept for the eye of the world, not of the ski: when the bow comes up he leans further over the bars.
    const nod = clamp(this.nod.x * k, -.25, .4), pitch = mix(.30, .60, plane(c)) + stand * .34 + tuck * .36 + this.fore.x * .9 + this.tip.x * .62 + nod + breath * .4 - low * .12;
    for (let pass = 0, more = 0; pass < 4; pass++) {
      const P = clamp(pitch + more, -.2, 1.32), hp = clamp(P * .62 + stand * .10 - low * .06, -.3, 1.0);
      p.hip.set(x, y, z);
      p.hipQ.setFromAxisAngle(X, lean * .45); p.hipQ.premultiply(q.setFromAxisAngle(Y, -side * .10)).multiply(q.setFromAxisAngle(Z, -hp));
      p.chestQ.setFromAxisAngle(X, lean * 1.1 + sway * .012 * low); p.chestQ.premultiply(q.setFromAxisAngle(Y, -this.gaze.x * .22 - this.bar * .18 + off * .14)).multiply(q.setFromAxisAngle(Z, -P));
      // The head stays level with the horizon and looks where he is going.
      const roll = -(c.roll * .55), look = -this.gaze.x * .92 + (low * .22 * Math.sin(T * .31) * (1 - Math.abs(c.steer)));
      p.headQ.setFromAxisAngle(Y, look).multiply(q.setFromAxisAngle(X, roll + lean * .1)).multiply(q.setFromAxisAngle(Z, -this.tip.x * .75 - .05 + tuck * .05 - nod * .5 - low * .04 + breath * .3));
      p.shrug = clamp(tuck * .8 + stand * .3 + Math.max(0, nod) * 2, 0, 1); this.limbs(lean, side, stand, tuck, off, F);
      this.rig.solve(p); const miss = this.rig.miss; if (miss < .002) break; more += miss * 1.5; x += miss * .55; y -= over * miss * .3;     // a hand would not reach: he leans in further
    }
  }

  private limbs(lean: number, side: number, stand: number, tuck: number, off: number, F: typeof FIT.foot) {
    const p = this.pose; grips(p, this.bar);
    for (let s = 0; s < 2; s++) {
      const m = s ? 1 : -1, inside = clamp(side * m, 0, 1), outside = clamp(-side * m, 0, 1);
      // Feet stay where they are; the heel comes up as his weight goes over the toes, more on the outside foot.
      const up = clamp(stand * .22 + tuck * .16 + outside * .16 + Math.max(0, this.fore.x) * .8 - Math.max(0, -this.fore.x) * .5, 0, .5), bx = F.ankle[0] + .165, by = F.floor + .02, dx = F.ankle[0] - bx, dy = F.ankle[1] - by, C = Math.cos(up), S = Math.sin(up), f = p.foot[s];
      f.p.set(bx + dx * C + dy * S, by - dx * S + dy * C, F.ankle[2] * m); f.q.setFromAxisAngle(Y, -F.toe * m - inside * .16 * m).multiply(q.setFromAxisAngle(Z, -up)); f.toe = up;
      // The inside knee opens into the turn, the outside one presses against the seat.
      p.knee[s].set(1, .55, m * clamp(.30 + inside * 1.0 - outside * .24 + stand * .12, .02, 1.5));
      p.elbow[s].set(-.30, mix(-.62, -.05, clamp(tuck * .5 + stand * .7 + outside * .4, 0, 1)), m * (.72 + tuck * .2));
    }
    if (off > .001) { // the left hand on its way to the thigh and back, by way of a small arc
      const H = p.hand[0], arc = Math.sin(off * Math.PI), shake = Math.sin(this.t * 17) * .05 * smooth(.2, .5, off) * smooth(1, .8, off); u.copy(this.rig.at[21]).lerp(this.rig.at[20], .42).add(w.set(-.03, .085, -.02));
      H.p.lerp(u, off).add(w.set(.02 * arc, .05 * arc, -.09 * arc)); v.set(.72, -.55, .38).normalize(); w.set(.3, .1, .95); handTurn(r, false, v, w); H.q.slerp(r, off).multiply(q.setFromAxisAngle(X, shake)); H.open = off * .55; p.elbow[0].set(-.5, -.5, -.7);
    }
  }
}
const plane = (c: Craft) => smooth(3, 11, Math.abs(c.speed));
