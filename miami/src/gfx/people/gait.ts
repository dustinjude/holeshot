// How somebody walks. Nothing is recorded: what a leg does in a step is worked out from how long it is and how fast he goes, so everybody has a stride of his own size, and a
// foot that is down stays where it is. Heel first, then flat, then over the ball of the foot; the other leg swings through while this one carries him.
import { Quaternion, Vector3 } from 'three';
import { clamp, mix } from '../../core/types.ts';
import { ARM, handTurn, LEG, type Pose, type Rig } from '../skis/rig.ts';

const X = new Vector3(1, 0, 0),
  Y = new Vector3(0, 1, 0),
  Z = new Vector3(0, 0, 1),
  u = new Vector3(),
  v = new Vector3(),
  w = new Vector3(),
  q = new Quaternion();
const DOWN = 0.62, // the part of a stride a foot is on the ground
  FLAT = 0.1, // when the whole sole is down
  RISE = 0.36, // and when the heel comes up again
  AHEAD = 0.236, // how far ahead of him it comes down, in strides
  TOES = 0.3, // how far the toes point up as the heel comes down, radians
  TURN = 0.1, // and how far the pelvis turns with the legs
  PUSH = 0.82; // how far the foot has tipped forward when it leaves the ground
/** From a to b with the pace it has at each end. */
const curve = (a: number, b: number, va: number, vb: number, t: number) => {
  const s = 1 - t;
  return a * s * s * (1 + 2 * t) + b * t * t * (3 - 2 * t) + va * t * s * s - vb * t * t * s;
};

interface Foot { x: number; y: number; tip: number }

export class Gait {
  /** How far he is through a stride: 0 when the right heel comes down. */
  phase = 0;
  private rig: Rig;
  private leg: number;
  private ball: number; // from the ankle ahead to the ball of the foot
  private high: number; // the ankle over the sole
  private wide: number; // from the middle to a hip joint
  private long = 0; // metres a stride
  private size = 0; // how large a stride it is for him, 1 at an easy pace
  private at: Foot = { x: 0, y: 0, tip: 0 };
  private off: Foot = { x: 0, y: 0, tip: 0 };
  private land: Foot = { x: 0, y: 0, tip: 0 };
  private vOff = { x: 0, y: 0 };
  private vLand = { x: 0, y: 0 };
  private top = 0;
  private bob = 0;
  private was = -1;

  constructor(rig: Rig) {
    this.rig = rig;
    const R = rig.rest,
      L = LEG[0];
    this.leg = R[L].distanceTo(R[L + 1]) + R[L + 1].distanceTo(R[L + 2]);
    this.high = R[L + 2].y;
    this.wide = Math.abs(R[L].z);
    this.ball = R[L + 3].x - R[L + 2].x;
  }

  /** Where the ankle is, ahead of the hips and over the ground, while the foot is down. */
  private down(t: number, o: Foot) {
    const back = this.long * (AHEAD - t), // where the ankle would be if the foot stayed flat
      heel = -0.05;
    o.tip = 0;
    let x = back,
      y = this.high,
      by = heel;
    if (t < FLAT) o.tip = TOES * this.size * (1 - t / FLAT) ** 2;
    else if (t > RISE) (o.tip = -PUSH * this.size * ((t - RISE) / (DOWN - RISE)) ** 1.6), (by = this.ball);
    if (o.tip) {
      // turned about the heel, or about the ball of the foot, which stays where it is
      const c = Math.cos(o.tip),
        s = Math.sin(o.tip);
      x = back + by - by * c - this.high * s;
      y = -by * s + this.high * c;
    }
    o.x = x;
    o.y = y;
  }
  private foot(t: number, o: Foot) {
    t -= Math.floor(t);
    if (t < DOWN) return this.down(t, o);
    const k = (t - DOWN) / (1 - DOWN),
      n = 1 - DOWN;
    o.x = curve(this.off.x, this.land.x, this.vOff.x * n, this.vLand.x * n, k);
    o.y = curve(this.off.y, this.land.y, this.vOff.y * n, this.vLand.y * n, k) + 0.62 * this.size * (k * (1 - k)) ** 2;
    o.tip = curve(this.off.tip, this.land.tip, -0.5 * this.size, 0, k);
  }
  /** What changes only with his pace: the size of a step, and how high the hips can be carried over it. */
  private pace(speed: number) {
    if (Math.abs(speed - this.was) < 0.02) return;
    this.was = speed;
    const own = this.leg / 0.85;
    this.long = Math.min(1.7 * own, speed * 1.03 * (1.3 / Math.max(speed, 0.2)) ** 0.42 * Math.sqrt(own));
    this.size = clamp(this.long / (1.36 * own), 0, 1.15);
    const e = 0.002,
      a = this.at;
    this.down(DOWN - e, this.off);
    this.down(DOWN - 2 * e, a);
    this.vOff.x = (this.off.x - a.x) / e;
    this.vOff.y = (this.off.y - a.y) / e;
    this.down(0, this.land);
    this.down(e, a);
    this.vLand.x = (a.x - this.land.x) / e;
    this.vLand.y = (a.y - this.land.y) / e;
    // The hips go up and down twice in a stride, highest over the straight leg, and never higher than both legs reach.
    this.bob = 0.024 * this.size * own;
    this.top = 9;
    for (let i = 0; i < 32; i++)
      for (const s of [0, 0.5]) {
        this.foot(i / 32 + s, a);
        const far = 0.988 * this.leg,
          x = a.x - TURN * this.size * this.wide * Math.cos(2 * Math.PI * (i / 32 + s)), // the hip itself comes along as the pelvis turns
          to = a.y + Math.sqrt(Math.max(0.01, far * far - x * x - 0.0016));
        this.top = Math.min(this.top, to - this.bob * this.rises(i / 32));
      }
  }
  private rises(t: number) {
    return -Math.cos(4 * Math.PI * (t - 0.06));
  }

  /** Takes him on by `dt` at `speed` metres a second. His feet are on y = 0 under the origin; `wide` is half as wide as his hips. */
  update(p: Pose, speed: number, dt: number, wide: number) {
    this.pace(speed);
    this.phase = (this.phase + (dt * speed) / Math.max(0.05, this.long)) % 1;
    const t = this.phase,
      k = this.size,
      R = this.rig.rest,
      right = Math.cos(2 * Math.PI * t), // 1 with the right foot ahead, -1 with the left
      over = Math.sin(2 * Math.PI * (t + 0.02)); // 1 while the right leg carries him
    p.hip.set(0.004 * Math.cos(4 * Math.PI * t), this.top + this.bob * this.rises(t), 0.02 * over);
    p.hipQ.setFromAxisAngle(Y, TURN * k * right).multiply(q.setFromAxisAngle(X, -0.05 * k * over)).multiply(q.setFromAxisAngle(Z, -0.03));
    p.chestQ.setFromAxisAngle(Y, -0.09 * k * right).multiply(q.setFromAxisAngle(X, 0.02 * k * over)).multiply(q.setFromAxisAngle(Z, -0.03 - 0.03 * k));
    p.headQ.setFromAxisAngle(Y, -0.01 * right);
    p.shrug = 0;
    for (let s = 0; s < 2; s++) {
      const m = s ? 1 : -1,
        f = this.at,
        F = p.foot[s],
        H = p.hand[s];
      this.foot(t + (s ? 0 : 0.5), f);
      F.p.set(f.x, f.y, m * (0.028 + 0.35 * this.wide));
      F.q.setFromAxisAngle(Y, -m * 0.12).multiply(q.setFromAxisAngle(Z, f.tip));
      F.toe = clamp(-f.tip, 0, 0.5);
      p.knee[s].set(1, 0, m * 0.1);
      // The arm goes with the other leg, out of the shoulder, and the elbow gives a little as it comes forward.
      const swing = -0.32 * k * right * m,
        bend = 0.22 + 0.16 * k * (0.5 - 0.5 * right * m),
        out = 0.1 + wide * 0.35,
        A = ARM[s] + 1,
        S = this.rig.at[A],
        up = R[A].distanceTo(R[A + 1]);
      u.set(Math.sin(swing), -Math.cos(swing), out * m).normalize();
      v.set(Math.sin(swing + bend), -Math.cos(swing + bend), out * 0.55 * m).normalize();
      H.p.copy(S).addScaledVector(u, up).addScaledVector(v, this.rig.reach(s) - up);
      handTurn(H.q, !!s, w.copy(v).addScaledVector(X, 0.12), u.set(0.9, 0.15, -0.42 * m));
      H.open = mix(0.6, 0.5, k);
      p.elbow[s].set(-1, 0, 0.3 * m);
    }
  }
}
