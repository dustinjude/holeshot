// The rider's bones. There are no clips: a pose is a handful of targets (where the hips are, how the back and the head are turned, where hands and feet
// must be), and this works out every bone from them, two-bone solvers for arms and legs included. It runs without a page, so the tools use it too.
//
// The body stands in a T in its own file, facing the bow, in the ski's axes. For every bone this gives the matrix that takes a spot of skin from the pose
// the mesh was saved in (the bind pose: already sitting on the ski, so the skin never has to stretch far) to where it is now.
import { Matrix4, Quaternion, Vector3 } from 'three';
import { smooth } from '../../core/types.ts';

export const BONES = [
  'Hips',
  'Spine',
  'Spine1',
  'Spine2',
  'Neck',
  'Head',
  'LeftShoulder',
  'LeftArm',
  'LeftForeArm',
  'LeftHand',
  'LeftFist',
  'LeftTips',
  'LeftThumb',
  'RightShoulder',
  'RightArm',
  'RightForeArm',
  'RightHand',
  'RightFist',
  'RightTips',
  'RightThumb',
  'LeftUpLeg',
  'LeftLeg',
  'LeftFoot',
  'LeftToeBase',
  'RightUpLeg',
  'RightLeg',
  'RightFoot',
  'RightToeBase',
] as const;
export const ARM = [6, 13],
  LEG = [20, 24]; // where the left and the right limb start in that list

/** What a pose is made of. All in the ski's axes. Left is 0, right is 1. */
export class Pose {
  hip = new Vector3(); // the middle between the two hip joints
  hipQ = new Quaternion();
  chestQ = new Quaternion();
  headQ = new Quaternion();
  hand = [0, 1].map(() => ({ p: new Vector3(), q: new Quaternion(), open: 0 })); // the wrist, the hand, and how far it has opened (0 closed on the grip, 0.6 loose, 1 flat)
  foot = [0, 1].map(() => ({ p: new Vector3(), q: new Quaternion(), toe: 0 })); // the ankle, the foot, and how far the heel is up (radians the toes bend)
  elbow = [new Vector3(-0.4, -0.5, -0.8), new Vector3(-0.4, -0.5, 0.8)]; // which way elbows and knees point
  knee = [new Vector3(1, 0.5, -0.35), new Vector3(1, 0.5, 0.35)];
  shrug = 0; // shoulders up and forward, 0 to 1
}

/** How a body's hands were saved: how open they were then, how far knuckles, finger middles and thumb turn for a whole step of `open` (radians), and whether the mesh
 *  holds a second shape for the flat hand. The riders were saved with their fists closed round the grips. */
export interface Hands {
  at: number;
  turn: [number, number, number];
  flat: boolean;
}
const FISTS: Hands = { at: 0, turn: [0.75, 1.1, 0.3], flat: true };

const X = new Vector3(1, 0, 0),
  Z = new Vector3(0, 0, 1),
  ONE = new Vector3(1, 1, 1);
const a = new Vector3(),
  b = new Vector3(),
  c = new Vector3(),
  d = new Vector3(),
  e = new Vector3(),
  f = new Vector3(),
  q = new Quaternion(),
  r = new Quaternion(),
  M = new Matrix4(),
  B0 = new Matrix4(),
  B1 = new Matrix4();

/** The turn that takes the pair of directions (d0, h0) to (d1, h1). The first is met exactly, the second as nearly as it can be. */
function turn(out: Quaternion, d0: Vector3, h0: Vector3, d1: Vector3, h1: Vector3) {
  e.crossVectors(d0, h0).normalize();
  f.crossVectors(e, d0).normalize();
  B0.makeBasis(d0, f, e);
  e.crossVectors(d1, h1).normalize();
  f.crossVectors(e, d1).normalize();
  B1.makeBasis(d1, f, e);
  return out.setFromRotationMatrix(B1.multiply(B0.transpose()));
}

export class Rig {
  readonly rest: Vector3[]; // the joints of the T
  readonly at = BONES.map(() => new Vector3()); // where each joint is now
  readonly q = BONES.map(() => new Quaternion()); // and how its bone has turned away from the T
  readonly skin: Float32Array; // the matrices for the shader, one after the other, and behind them how flat the left and the right hand are
  readonly full = BONES.map(() => new Matrix4()); // from the T to now
  private back: Matrix4[] | null = null; // from the bind pose to the T
  private dir: Vector3[];
  private up: number[];
  private lo: number[];
  private mid: Vector3;
  private knuckle: Vector3[] = [];
  private how = FISTS;
  /** How far a hand had to be left short of its grip in the last solve, metres. Stays 0 unless a pose asks for the impossible. */
  miss = 0;
  /** The same for each hand: 0 left, 1 right. */
  readonly short = [0, 0];

  constructor(joints: Record<string, number[]>, skin?: Float32Array) {
    const R = (this.rest = BONES.map((n) => new Vector3(...((joints[n] ?? [0, 0, 0]) as [number, number, number]))));
    this.skin = skin ?? new Float32Array(BONES.length * 16);
    const to = (i: number, k: number) => R[k].clone().sub(R[i]).normalize();
    this.dir = BONES.map((_, i) => to(i, Math.min(i + 1, BONES.length - 1)));
    this.up = [...ARM.map((s) => R[s + 1].distanceTo(R[s + 2])), ...LEG.map((s) => R[s].distanceTo(R[s + 1]))];
    this.lo = [...ARM.map((s) => R[s + 2].distanceTo(R[s + 3])), ...LEG.map((s) => R[s + 1].distanceTo(R[s + 2]))];
    this.mid = R[LEG[0]].clone().add(R[LEG[1]]).multiplyScalar(0.5);
  }
  /** Says which pose the mesh was saved in, and where the knuckles and the thumb's root are in it (left knuckles, left finger middles, left thumb, then the right ones). */
  bind(p: Pose, knuckles: number[][], how: Hands = FISTS) {
    this.back = null;
    this.how = how;
    this.solve(p);
    this.back = this.full.map((m) => m.clone().invert());
    this.knuckle = knuckles.map((k) => new Vector3(...(k as [number, number, number])));
  }

  /** How far the wrist can get from the shoulder joint with a straight arm: 0 left, 1 right. */
  reach(s: number) {
    return this.up[s] + this.lo[s];
  }

  // Elbow or knee: given root and target, the joint between lies in the plane that holds the pole. Leaves the joint in `mid` and gives the target back in reach.
  private bend(root: Vector3, aim: Vector3, pole: Vector3, u: number, l: number, mid: Vector3, end: Vector3) {
    a.copy(aim).sub(root);
    const far = a.length(),
      D = Math.min(far, (u + l) * 0.996),
      n = a.divideScalar(far || 1);
    const x = (u * u - l * l + D * D) / (2 * D),
      h = Math.sqrt(Math.max(0, u * u - x * x));
    b.copy(pole).addScaledVector(n, -pole.dot(n)).normalize();
    mid.copy(root).addScaledVector(n, x).addScaledVector(b, h);
    end.copy(root).addScaledVector(n, D);
    return far - D;
  }
  // Puts bone i so that its joint is at `at`, turned by q[i].
  private put(i: number) {
    this.full[i].compose(this.at[i], this.q[i], ONE).multiply(M.makeTranslation(-this.rest[i].x, -this.rest[i].y, -this.rest[i].z));
  }
  // Where a joint of the T goes when it hangs on bone i.
  private hang(k: number, i: number) {
    return this.at[k].copy(this.rest[k]).sub(this.rest[i]).applyQuaternion(this.q[i]).add(this.at[i]);
  }

  solve(p: Pose) {
    const { at, q: Q, rest: R } = this;
    // The trunk: the hips, then the back, which bends from the hips' direction to the chest's, most of it in the lower half.
    Q[0].copy(p.hipQ);
    at[0].copy(R[0]).sub(this.mid).applyQuaternion(p.hipQ).add(p.hip);
    for (let i = 1; i < 4; i++) {
      this.hang(i, i - 1);
      Q[i].slerpQuaternions(p.hipQ, p.chestQ, i === 1 ? 0.38 : i === 2 ? 0.74 : 1);
    }
    this.hang(4, 3);
    Q[4].slerpQuaternions(p.chestQ, p.headQ, 0.5);
    this.hang(5, 4);
    Q[5].copy(p.headQ);
    this.miss = 0;
    for (let s = 0; s < 2; s++) {
      // The arm. The collar bone goes some of the way toward the hand first, as a real shoulder does.
      const A = ARM[s],
        side = s ? 1 : -1,
        H = p.hand[s];
      this.hang(A, 3);
      this.hang(A + 1, 3);
      a.copy(at[A + 1]).sub(at[A]);
      b.copy(H.p).sub(at[A]).normalize();
      c.copy(a).normalize();
      q.setFromUnitVectors(c, b);
      q.slerp(r.identity(), 1 - 0.2 - p.shrug * 0.12);
      Q[A].copy(q).multiply(p.chestQ);
      this.hang(A + 1, A);
      const miss = this.bend(at[A + 1], H.p, p.elbow[s], this.up[s], this.lo[s], at[A + 2], at[A + 3]);
      this.short[s] = Math.max(0, miss);
      if (miss > this.miss) this.miss = miss;
      // Each bone is turned by its direction and by the hinge of the elbow, which stands upright in the T.
      a.copy(at[A + 2])
        .sub(at[A + 1])
        .normalize();
      b.copy(at[A + 3])
        .sub(at[A + 2])
        .normalize();
      c.crossVectors(a, b).normalize();
      d.set(0, side, 0);
      turn(Q[A + 1], this.dir[A + 1], d, a, c);
      turn(Q[A + 2], this.dir[A + 2], d, b, c);
      Q[A + 3].copy(H.q);
      // The forearm rolls half of the way the hand has rolled, so that the skin at the wrist does not wring.
      q.copy(Q[A + 2])
        .invert()
        .premultiply(H.q);
      a.set(q.x, q.y, q.z);
      const t = a.dot(b);
      q.set(b.x * t, b.y * t, b.z * t, q.w);
      if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w);
      if (q.lengthSq() > 1e-6) {
        q.normalize().slerp(r.identity(), 0.45);
        Q[A + 2].premultiply(q);
      }
      // The leg.
      const L = LEG[s],
        F = p.foot[s];
      this.hang(L, 0);
      this.bend(at[L], F.p, p.knee[s], this.up[2 + s], this.lo[2 + s], at[L + 1], at[L + 2]);
      a.copy(at[L + 1])
        .sub(at[L])
        .normalize();
      b.copy(at[L + 2])
        .sub(at[L + 1])
        .normalize();
      c.crossVectors(a, b).normalize();
      d.set(0, 0, -1);
      turn(Q[L], this.dir[L], d, a, c);
      turn(Q[L + 1], this.dir[L + 1], d, b, c);
      Q[L + 2].copy(F.q);
      this.hang(L + 3, L + 2);
      Q[L + 3].copy(F.q).multiply(q.setFromAxisAngle(Z, F.toe));
    }
    for (let i = 0; i < BONES.length; i++) this.put(i);
    if (!this.back) return;
    const S = this.skin;
    for (let i = 0; i < BONES.length; i++) {
      const k = this.full[i].multiply(this.back[i]);
      k.toArray(S, i * 16);
    }
    // The fingers hang on the hand and open and close from how they were saved. A rider's fist turns at the knuckles up to a loose hand; his flat hand is a shape of its
    // own in the mesh, and between the two it changes over quickly, while the arm is on its way.
    for (let s = 0; s < 2; s++) {
      const A = ARM[s],
        side = s ? 1 : -1,
        how = this.how,
        flat = how.flat ? smooth(0.65, 0.95, p.hand[s].open) : 0,
        o = how.flat ? Math.min(p.hand[s].open, 0.65) * (1 - flat) : p.hand[s].open - how.at,
        w = this.knuckle,
        n = s * 3;
      S[BONES.length * 16 + s] = flat;
      const H = this.full[A + 3];
      if (!w.length) continue;
      const ax = c.copy(X).multiplyScalar(-side).applyQuaternion(this.bindHand(s)); // the line of the knuckles in the bind pose; turning about it opens the hand
      const spin = (m: Matrix4, from: Matrix4, k: Vector3, by: Vector3, t: number) =>
        m
          .copy(from)
          .multiply(B0.makeTranslation(k.x, k.y, k.z))
          .multiply(B1.makeRotationAxis(by, t))
          .multiply(B0.makeTranslation(-k.x, -k.y, -k.z));
      spin(this.full[A + 4], H, w[n], ax, o * how.turn[0]).toArray(S, (A + 4) * 16);
      spin(this.full[A + 5], this.full[A + 4], w[n + 1], ax, o * how.turn[1]).toArray(S, (A + 5) * 16);
      spin(this.full[A + 6], H, w[n + 2], ax, o * how.turn[2]).toArray(S, (A + 6) * 16);
    }
  }
  private hands: Quaternion[] = [];
  private bindHand(s: number) {
    if (!this.hands[s]) this.hands[s] = new Quaternion().setFromRotationMatrix(this.back![ARM[s] + 3]).invert();
    return this.hands[s];
  }
}

/** Turns a hand so that its knuckles point along `ahead` and its thumb along `thumb`, which is how the T holds them sideways and to the bow. */
export function handTurn(out: Quaternion, right: boolean, ahead: Vector3, thumb: Vector3) {
  d.set(0, 0, right ? 1 : -1);
  return turn(out, d, X, ahead, thumb);
}
