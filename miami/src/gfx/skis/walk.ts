// The rider on his feet: standing, walking, running. A stride is a table of targets for the rig, taken from a recorded walk and a recorded run (tools/skis/gait.py);
// in between them, and between standing and walking, the targets are mixed, so any speed has a step that fits it and the feet do not slide.
import { Quaternion, Vector3 } from 'three';
import { clamp, mix, smooth } from '../../core/types.ts';
import gait from './gait.json' with { type: 'json' };
import { ARM, handTurn, LEG, Pose, type Rig } from './rig.ts';

interface Stride { period: number; speed: number; rows: number[][] }
const WALK = gait.walk as Stride, RUN = gait.run as Stride, SIZE = WALK.rows[0].length;
const QUATS = [3, 7, 11, 18, 25, 39, 46];     // where a turn starts in a row
const X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1), u = new Vector3(), v = new Vector3(), q = new Quaternion();

/** A row of a stride at a phase from 0 to 1. */
function at(s: Stride, phase: number, out: Float64Array) {
  const n = s.rows.length, f = (phase - Math.floor(phase)) * n, i = Math.floor(f) % n, a = s.rows[i], b = s.rows[(i + 1) % n];
  blend(a, b, f - Math.floor(f), out);
}
function blend(a: ArrayLike<number>, b: ArrayLike<number>, t: number, out: Float64Array) {
  for (let i = 0; i < SIZE; i++) out[i] = a[i] + (b[i] - a[i]) * t;
  for (const k of QUATS) {
    const d = a[k] * b[k] + a[k + 1] * b[k + 1] + a[k + 2] * b[k + 2] + a[k + 3] * b[k + 3];
    if (d < 0) for (let i = k; i < k + 4; i++) out[i] = a[i] - (b[i] + a[i]) * t;
    const l = Math.hypot(out[k], out[k + 1], out[k + 2], out[k + 3]) || 1;
    for (let i = k; i < k + 4; i++) out[i] /= l;
  }
}

export class Walk {
  readonly pose = new Pose();
  readonly rig: Rig;
  phase = 0;
  private t: number;
  private a = new Float64Array(SIZE);
  private b = new Float64Array(SIZE);
  private rest = new Float64Array(SIZE);
  private ankle: number;
  private leg: number;
  private arm: number;
  private fore = [new Vector3(.1, -1, 0), new Vector3(.1, -1, 0)];      // the way each forearm points, from the last time

  constructor(rig: Rig, seed = 0) {
    this.rig = rig;
    this.t = seed * 5.3;
    const R = rig.rest, d = (i: number, k: number) => R[i].distanceTo(R[k]);
    this.ankle = R[LEG[0] + 2].y;
    this.leg = d(LEG[0], LEG[0] + 1) + d(LEG[0] + 1, LEG[0] + 2);
    this.arm = d(ARM[0] + 1, ARM[0] + 2) + d(ARM[0] + 2, ARM[0] + 3);
  }

  /** Standing at ease: weight a little to one side, breathing, the arms hanging. */
  private stand(o: Float64Array) {
    const T = this.t, sway = Math.sin(T * .7) * .6 + Math.sin(T * 1.13) * .4, breath = Math.sin(T * 1.7), R = this.rig.rest;
    o.fill(0);
    o[0] = -.005; o[1] = this.leg - .022; o[2] = .012 * sway;
    for (const [k, x, y, z] of [[3, 0, .02 * sway, -.02], [7, 0, -.03 * sway, -.05 - .008 * breath], [11, 0, .12 * Math.sin(T * .37), .01]]) {
      q.setFromAxisAngle(Y, y).multiply(new Quaternion().setFromAxisAngle(Z, z)).multiply(new Quaternion().setFromAxisAngle(X, x));
      q.toArray(o as unknown as number[], k);
    }
    for (let s = 0; s < 2; s++) {
      const m = s ? 1 : -1, k = 15 + s * 21;
      v.set(.06, -.965, .17 * m); o[k] = v.x; o[k + 1] = v.y; o[k + 2] = v.z;             // from the shoulder to the wrist
      o[k + 6] = 1;
      o[k + 7] = .02 - .05 * s; o[k + 8] = 0; o[k + 9] = R[LEG[s]].z * 1.12 + .012 * m; q.setFromAxisAngle(Y, -.16 * m).toArray(o as unknown as number[], k + 10);
      o[k + 15] = -.9; o[k + 16] = -.05; o[k + 17] = .42 * m; o[k + 18] = 1; o[k + 19] = .05; o[k + 20] = .15 * m;
    }
  }

  /** `speed` in m/s along the way he faces. Gives the pose with his feet on y = 0 under the origin. */
  update(speed: number, dt: number, lean = 0) {
    this.t += dt;
    const V = Math.abs(speed), run = smooth(1.9, 3.2, V), go = smooth(.05, .7, V);
    // Walking faster means longer steps and quicker ones, about half of each.
    const own = mix(WALK.speed, RUN.speed, run), beat = mix(1 / WALK.period, 1 / RUN.period, run), k = Math.sqrt(clamp(V / own, .25, 3.2)), long = clamp(V / own / k, .5, 1.7);
    this.phase = (this.phase + dt * beat * k * Math.sign(speed || 1)) % 1;
    if (this.phase < 0) this.phase++;
    this.stand(this.rest);
    at(WALK, this.phase, this.a);
    if (run > 0) { at(RUN, this.phase, this.b); blend(this.a, this.b, run, this.a); }
    for (const i of [22, 43]) this.a[i] *= long;
    const R = this.rig.rest;
    for (let s = 0; s < 2; s++) {
      const m = s ? 1 : -1, i = 15 + s * 21;
      this.a[i + 7 + 2] = mix(R[LEG[s]].z * .92, this.a[i + 7 + 2], .3);                          // the recorded man walks on a line; one in heavy boots does not
      this.a[i + 2] = mix(.15 * m, this.a[i + 2], mix(.35, .75, run));
      const l = Math.max(1e-3, u.set(this.a[i], this.a[i + 1], this.a[i + 2]).length()), far = Math.min(.985, l * 1.06);
      for (let k = 0; k < 3; k++) this.a[i + k] *= far / l;
    }
    blend(this.rest, this.a, go, this.a);
    const o = this.a, p = this.pose;
    p.hip.set(o[0], o[1] + this.ankle, o[2]);
    p.hipQ.fromArray(o as unknown as number[], 3); p.chestQ.fromArray(o as unknown as number[], 7); p.headQ.fromArray(o as unknown as number[], 11);
    q.setFromAxisAngle(X, lean); p.hipQ.premultiply(q); p.chestQ.premultiply(q);
    p.shrug = 0;
    for (let s = 0; s < 2; s++) {
      const i = 15 + s * 21, H = p.hand[s], F = p.foot[s];
      H.open = mix(.55, .25, run);
      F.p.set(o[i + 7], o[i + 8] + this.ankle, o[i + 9]); F.q.fromArray(o as unknown as number[], i + 10); F.toe = o[i + 14];
      p.elbow[s].set(o[i + 15], o[i + 16], o[i + 17]); p.knee[s].set(o[i + 18], o[i + 19], o[i + 20]);
    }
    // The hands hang from the shoulders, and where those are only the rig knows: once to find them, once more with the hands where they belong.
    // They carry on the line of the forearm, thumbs ahead and a little in.
    const J = this.rig.at;
    this.rig.solve(p);
    for (let s = 0; s < 2; s++) {
      const i = 15 + s * 21, m = s ? 1 : -1, H = p.hand[s];
      H.p.set(o[i], o[i + 1], o[i + 2]).multiplyScalar(this.arm).add(J[ARM[s] + 1]);
      u.copy(this.fore[s]); v.set(.9, .15, -.42 * m);
      handTurn(H.q, !!s, u, v);
    }
    this.rig.solve(p);
    for (let s = 0; s < 2; s++) this.fore[s].copy(J[ARM[s] + 3]).sub(J[ARM[s] + 2]).normalize();
  }
}
