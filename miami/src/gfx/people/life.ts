// What people do with themselves. As with the riders there are no clips: a pose is a handful of targets for the rig (skis/rig.ts), worked out afresh for every picture from
// what somebody is doing, which leg his weight is on, what has caught his eye, and how the deck under him tips.
//
// Everything is in his own axes: x ahead, y up, z to his right, his feet (or the seat, or the water) at y = 0. An angle to the right is positive.
import { Quaternion, Vector3 } from 'three';
import { clamp, mix, smooth, wrapPi, type Pose as Doing } from '../../core/types.ts';
import { ARM, handTurn, LEG, Pose, Rig } from '../skis/rig.ts';
import { glance, onThigh, Spring } from '../skis/rider.ts';
import { atEase, LOOSE } from './ease.ts';
import { type Shape } from './folk.ts';
import { Gait } from './gait.ts';
import { pick } from './looks.ts';
import { Sleeves } from './sleeve.ts';

const X = new Vector3(1, 0, 0),
  Y = new Vector3(0, 1, 0),
  Z = new Vector3(0, 0, 1);
const u = new Vector3(),
  v = new Vector3(),
  w = new Vector3(),
  q = new Quaternion(),
  tip = new Quaternion();

/** What is going on around somebody. */
export interface Around {
  /** Where the player is: the way to him, as an angle on the map, metres to him, how much higher than his own feet the player's head is, and how fast the player goes. */
  him: number;
  far: number;
  high: number;
  fast: number;
  /** Straight up, in the axes of the deck he stands on. */
  up: Vector3;
  /** The way he should face, in the same axes as `him`. */
  yaw: number;
  /** Metres a second he is being moved over the ground. */
  speed: number;
  /** How far under his seat his feet find the floor, in metres; 0 when he sits on the ground itself. */
  seat: number;
}

/** Ways to keep an arm. */
type Hold = 'hang' | 'hip' | 'pocket' | 'back' | 'front' | 'cross';
/** Which pair of them somebody falls into: left and right. */
const HABITS: [Hold, Hold][] = [
  ['hang', 'hang'],
  ['hip', 'hang'],
  ['hang', 'pocket'],
  ['cross', 'cross'],
  ['pocket', 'pocket'],
  ['hang', 'hip'],
  ['back', 'back'],
  ['front', 'front'],
  ['pocket', 'hang'],
];

export class Life {
  readonly rig: Rig;
  readonly sleeves: Sleeves;
  readonly pose = new Pose();
  private shape: Shape;
  private walk: Gait;
  private seed: number;
  private t: number;
  private does: Doing = 'stand';
  private wetWave = false;
  private since = 0;
  private from = new Pose(); // the pose he was in when he began something else
  private blend = 1;
  private gaze = new Spring();
  private nod = new Spring();
  private care = 0;
  private toward = 0; // the way he waves
  private beat = 0; // how far his arm is through its swing
  /** The way his body faces, in the axes of what he stands on. */
  yaw = 0;
  private feet = [0, 1].map(() => ({ at: 0, was: 0, to: 0, go: 1 })); // the way each foot points, and how far it is through a step
  private habit = 0;
  private last = 0;
  private change = 1; // from one habit of the arms to the next
  private fresh = true;
  private dt = 0;

  constructor(shape: Shape, seed: number) {
    this.shape = shape;
    this.seed = seed;
    this.t = seed * 61;
    this.rig = new Rig(shape.joints);
    this.rig.bind(atEase(new Pose(), this.rig), shape.knuckles, LOOSE);
    this.sleeves = new Sleeves(this.rig);
    this.walk = new Gait(this.rig);
    this.walk.phase = seed;
  }

  /** Somebody else gets this body, or he turns up somewhere: nothing is left of what he did before. */
  begin(seed: number, does: Doing, yaw: number) {
    this.seed = seed;
    this.t = seed * 61;
    this.does = does;
    this.yaw = yaw;
    this.fresh = true;
    this.blend = 1;
    this.since = 9;
    this.care = 0;
    this.gaze.x = this.gaze.v = this.nod.x = this.nod.v = 0;
    for (const f of this.feet) (f.at = f.to = yaw), (f.go = 1);
    this.habit = this.last = this.choose(0);
    this.change = 1;
  }

  // Everybody has two or three ways of standing about and goes from one to another every half minute or so.
  private choose(n: number) {
    return Math.floor(pick(this.seed, 20 + (n % 3)) * HABITS.length);
  }

  /** `water`: he is in it, and y = 0 is its surface. */
  update(does: Doing, water: boolean, a: Around, dt: number) {
    dt = this.dt = clamp(dt, 0, 0.1);
    const waves = water && does === 'wave';
    if (does === 'walk' && a.speed < (this.does === 'walk' && !this.fresh ? 0.05 : 0.1)) does = 'stand'; // he has got there, or has not set off yet
    if (does !== this.does) {
      this.keep();
      this.does = does;
      this.since = 0;
      this.blend = 0;
    }
    this.wetWave = waves;
    this.t += dt * mix(0.92, 1.08, pick(this.seed, 12));
    this.since += dt;
    this.blend = Math.min(1, this.blend + dt / (does === 'cheer' ? 0.3 : 0.5));
    this.attend(a, dt);
    const p = this.pose;
    for (let i = this.fresh ? 3 : 1; i > 0; i--) {
      if (water) this.swim(p, a);
      else if (does === 'walk') this.go(p, a, dt);
      else if (does === 'sit') this.sit(p, a);
      else {
        this.steps(a, dt);
        this.stand(p, a);
        if (does === 'wave') this.wave(p, a);
        else if (does === 'cheer') this.cheer(p);
        else if (does === 'work') this.work(p);
        else if (does === 'steer') this.steer(p);
      }
      this.settle(p);
      this.within(p);
      this.rig.solve(p);
    }
    this.sleeves.update();
    this.fresh = false;
  }

  /** Remembers how he is standing now, so that the next thing he does grows out of it. */
  private keep() {
    const a = this.from,
      b = this.pose;
    a.hip.copy(b.hip);
    a.hipQ.copy(b.hipQ);
    a.chestQ.copy(b.chestQ);
    a.headQ.copy(b.headQ);
    a.shrug = b.shrug;
    for (let s = 0; s < 2; s++) {
      a.hand[s].p.copy(b.hand[s].p);
      a.hand[s].q.copy(b.hand[s].q);
      a.hand[s].open = b.hand[s].open;
      a.foot[s].p.copy(b.foot[s].p);
      a.foot[s].q.copy(b.foot[s].q);
      a.foot[s].toe = b.foot[s].toe;
      a.elbow[s].copy(b.elbow[s]);
      a.knee[s].copy(b.knee[s]);
    }
  }
  private settle(p: Pose) {
    if (this.blend >= 1) return;
    const t = smooth(0, 1, this.blend),
      a = this.from;
    p.hip.lerpVectors(a.hip, p.hip, t);
    p.hipQ.slerpQuaternions(a.hipQ, q.copy(p.hipQ), t);
    p.chestQ.slerpQuaternions(a.chestQ, q.copy(p.chestQ), t);
    p.headQ.slerpQuaternions(a.headQ, q.copy(p.headQ), t);
    for (let s = 0; s < 2; s++) {
      const A = a.hand[s],
        H = p.hand[s],
        F = p.foot[s];
      H.p.lerpVectors(A.p, H.p, t).addScaledVector(Z, (s ? 1 : -1) * 0.05 * Math.sin(Math.PI * t));
      H.q.slerpQuaternions(A.q, q.copy(H.q), t);
      H.open = mix(A.open, H.open, t);
      F.p.lerpVectors(a.foot[s].p, F.p, t);
      F.q.slerpQuaternions(a.foot[s].q, q.copy(F.q), t);
      F.toe = mix(a.foot[s].toe, F.toe, t);
      p.elbow[s].lerpVectors(a.elbow[s], p.elbow[s], t);
      p.knee[s].lerpVectors(a.knee[s], p.knee[s], t);
    }
  }

  /** No arm is ever quite straight, and no hand asks for more than its arm has. */
  private within(p: Pose) {
    for (let s = 0; s < 2; s++) {
      const S = this.rig.at[ARM[s] + 1],
        H = p.hand[s].p,
        far = u.copy(H).sub(S).length(),
        most = this.rig.reach(s) * 0.985;
      if (far > most) H.copy(S).addScaledVector(u, most / far);
    }
  }

  // Where he looks. Somebody close is looked at, with a glance away now and then; somebody going by is noticed for a while and then forgotten; otherwise the eyes wander.
  private attend(a: Around, dt: number) {
    const him = wrapPi(a.him - this.yaw),
      n = this.t / 5 + this.seed * 13,
      mood = pick(this.seed, 100 + Math.floor(n)),
      close = smooth(11, 6, a.far),
      notice = clamp(mix(0.16, 0.6, smooth(3, 12, a.fast)) * smooth(60, 28, a.far) + close * 1.2, 0, 1),
      calls = this.does === 'wave' || this.does === 'cheer' ? 1 : 0,
      busy = this.does === 'work' ? 0.45 : 1,
      sees = Math.abs(him) < 2.1 ? 1 : 0,
      to = sees * Math.max(calls, mood < notice * busy ? 1 : 0);
    this.care += (to - this.care) * Math.min(1, dt * (to > this.care ? 3.4 : 1.6));
    const idly = glance(this.t, this.seed, 3.4),
      away = close * smooth(0.55, 0.8, glance(this.t + 40, this.seed, 1.9)) * 0.35, // even a listener's eyes leave the speaker for a moment
      side = mix(idly * 0.75, clamp(him, -1.45, 1.45) + away, this.care),
      down = mix(0.05 + 0.1 * glance(this.t + 9, this.seed, 4.1), 0.7 * Math.atan2(this.eye() - a.high, Math.max(1.5, a.far)), this.care); // the eyes do the rest
    this.gaze.step(side, 1.3, 1, dt);
    this.nod.step(clamp(down, -0.45, 0.42), 1.3, 1, dt);
    // Whoever waves turns with him, and does not swing right round the moment he passes straight behind.
    const wave = Math.abs(him) > 2.2 ? 2.2 * Math.sign(Math.abs(this.toward) > 1.5 ? this.toward : him) : him;
    this.toward = this.fresh ? wave : this.toward + clamp((wave - this.toward) * 7, -3.2, 3.2) * dt;
    this.beat = (this.beat + mix(9.2, 6, smooth(14, 40, a.far)) * mix(0.92, 1.08, pick(this.seed, 40)) * dt) % (2 * Math.PI); // slower and wider from far off
  }
  private eye() {
    return this.rig.rest[5].y + 0.09;
  }

  // He turns to face the way he should, or him, by stepping round: a foot is lifted when the body has turned away over it.
  private steps(a: Around, dt: number) {
    const him = wrapPi(a.him - a.yaw),
      turns = this.does === 'wave' || this.does === 'cheer' ? 1 : this.does === 'work' || this.does === 'steer' ? 0 : smooth(9, 5, a.far) * this.care,
      want = a.yaw + (Math.abs(him) > 0.7 ? (him - 0.7 * Math.sign(him)) * turns : 0),
      off = wrapPi(want - this.yaw);
    if (this.fresh) {
      this.yaw = want;
      for (const f of this.feet) (f.at = f.to = want), (f.go = 1);
      return;
    }
    if (Math.abs(off) > 0.02) this.yaw += clamp(off * 3, -2.4, 2.4) * dt;
    for (let s = 0; s < 2; s++) {
      const f = this.feet[s],
        other = this.feet[1 - s];
      if (f.go < 1) {
        f.go = Math.min(1, f.go + dt / 0.3);
        f.at = f.was + wrapPi(f.to - f.was) * smooth(0, 1, f.go);
      } else if (other.go >= 1 && Math.abs(wrapPi(this.yaw - f.at)) > (Math.abs(off) < 0.05 ? 0.1 : 0.32)) {
        f.was = f.at;
        f.to = this.yaw + clamp(off, -0.35, 0.35);
        f.go = 0;
      }
    }
  }

  // The deck tips under him; he stays upright, or nearly, by leaning in the hips.
  private balance(p: Pose, up: Vector3, part = 0.75) {
    v.copy(Y).lerp(up, part).normalize();
    tip.setFromUnitVectors(Y, v);
    p.hipQ.premultiply(tip);
    p.chestQ.premultiply(tip);
    p.headQ.premultiply(tip);
    p.hip.x += v.x * p.hip.y;
    p.hip.z += v.z * p.hip.y;
  }

  private stand(p: Pose, a: Around) {
    const T = this.t,
      R = this.rig.rest,
      r = (k: number) => pick(this.seed, k),
      side = smooth(-0.35, 0.35, glance(T, this.seed + 3, 8.5)) * 2 - 1, // which leg has his weight: -1 left, 1 right
      sway = Math.sin(T * 0.71) * 0.6 + Math.sin(T * 1.17 + 2) * 0.4,
      breath = Math.sin(T * 1.6),
      ankle = R[LEG[0] + 2].y;
    p.hip.set(-0.012 + 0.005 * sway, R[LEG[0]].y - 0.006 - 0.01 * Math.abs(side), side * 0.042 + 0.004 * sway);
    // The hip over the straight leg stands higher, the shoulder over it lower.
    p.hipQ.setFromAxisAngle(Y, side * 0.08).multiply(q.setFromAxisAngle(X, -side * 0.075)).multiply(q.setFromAxisAngle(Z, 0.03));
    const look = this.gaze.x;
    p.chestQ
      .setFromAxisAngle(Y, -look * 0.3)
      .multiply(q.setFromAxisAngle(X, side * 0.045 + sway * 0.008))
      .multiply(q.setFromAxisAngle(Z, -0.035 - 0.011 * breath));
    this.head(p, look, this.nod.x, side * 0.03);
    p.shrug = 0;
    const wide = 0.022 + 0.035 * r(30),
      ahead = 0.06 * (r(31) - 0.5);
    for (let s = 0; s < 2; s++) {
      const m = s ? 1 : -1,
        f = this.feet[s],
        F = p.foot[s],
        free = clamp(-side * m, 0, 1), // the leg that carries nothing: a little out, its knee bent
        turned = wrapPi(f.at - this.yaw) + m * (0.12 + 0.2 * r(32 + s)),
        lift = Math.sin(Math.PI * f.go) * 0.05;
      const x = ahead * m + 0.02,
        z = m * (R[LEG[s]].z * m * 0.55 + wide),
        c = Math.cos(wrapPi(f.at - this.yaw)),
        d = Math.sin(wrapPi(f.at - this.yaw));
      F.p.set(x * c - z * d, ankle + lift, x * d + z * c);
      F.q.setFromAxisAngle(Y, -turned);
      F.toe = 0;
      p.knee[s].set(1, 0, m * (0.1 + 0.12 * free) + d);
    }
    // Every half minute or so the arms find another place.
    const n = Math.floor(T / 27 + this.seed * 5),
      to = this.does === 'stand' ? this.choose(n) : 0;
    if (to !== this.habit) {
      this.last = this.habit;
      this.habit = to;
      this.change = 0;
    }
    this.change = Math.min(1, this.change + this.dt / 0.9);
    const k = smooth(0, 1, this.change);
    for (let s = 0; s < 2; s++) {
      this.hold(p, s, HABITS[this.habit][s], 1);
      if (k < 1) this.hold(p, s, HABITS[this.last][s], 1 - k);
    }
    this.balance(p, a.up);
  }

  private head(p: Pose, side: number, down: number, roll = 0) {
    p.headQ.setFromAxisAngle(Y, -side).multiply(q.setFromAxisAngle(Z, -down)).multiply(q.setFromAxisAngle(X, roll));
  }

  /** Puts one arm where a habit has it, or part of the way there. */
  private hold(p: Pose, s: number, how: Hold, k: number) {
    const m = s ? 1 : -1,
      H = p.hand[s],
      rig = this.rig,
      S = rig.at[ARM[s] + 1],
      belt = this.shape.belt,
      T = this.t,
      drift = Math.sin(T * 0.9 + s) * 0.006,
      high = p.hip.y;
    let open = 0.55;
    if (how === 'hang') {
      v.set(0.07 + drift, -0.965, (0.13 + belt.side * 0.35) * m).normalize();
      u.copy(S).addScaledVector(v, rig.reach(s) * 0.975);
      handTurn(q, !!s, v, w.set(1, 0.1, -0.35 * m));
      v.set(-1, 0, 0.35 * m);
    } else if (how === 'hip') {
      // the palm lies on the side of the hip, fingers forward and down
      u.set(-0.075, high + 0.1, m * (belt.side + 0.032)).add(w.set(p.hip.x, 0, p.hip.z));
      handTurn(q, !!s, v.set(0.82, -0.57, -0.14 * m), w.set(0.5, 0.86, 0.1 * m));
      v.set(-0.5, 0.05, m);
      open = 0.45;
    } else if (how === 'pocket') {
      // the hand itself is inside the trousers; what shows is the wrist going in
      u.set(0.045, high + 0.03, m * (belt.side - 0.022)).add(w.set(p.hip.x, 0, p.hip.z));
      handTurn(q, !!s, v.set(0.2, -0.97, -0.1 * m), w.set(1, 0.2, -0.1 * m));
      v.set(-0.7, 0, 0.9 * m);
      open = 0.3;
    } else if (how === 'back') {
      u.set(-belt.back - 0.05 - 0.022 * s, high + 0.1 - 0.03 * s, m * 0.05).add(w.set(p.hip.x, 0, p.hip.z));
      handTurn(q, !!s, v.set(-0.1, -0.42, -0.9 * m), w.set(-0.2, 0.9, -0.42 * m));
      v.set(-0.6, -0.1, m);
      open = 0.45;
    } else if (how === 'front') {
      u.set(belt.front + 0.05 + 0.025 * s, high + 0.055 - 0.035 * s, m * 0.07).add(w.set(p.hip.x, 0, p.hip.z));
      handTurn(q, !!s, v.set(0.05, -0.72, -0.7 * m), w.set(0.6, 0.55, -0.5 * m));
      v.set(-0.55, -0.2, m);
      open = 0.4;
    } else {
      // Arms crossed: the left hand goes under the other arm, the right one lies on the left arm just over the elbow.
      const front = Math.max(this.shape.chest.front, belt.front - 0.03);
      u.set(front + (s ? 0.1 : 0.05), S.y - (s ? 0.215 : 0.245), -m * 0.065).add(w.set(p.hip.x * 0.5, 0, p.hip.z * 0.5));
      if (s) handTurn(q, true, v.set(-0.42, 0.1, -1), w.set(0.2, 1, 0));
      else handTurn(q, false, v.set(-0.45, 0.02, 1), w.set(0.1, 1, 0));
      v.set(0.12, -0.8, m * 0.6);
      open = 0.5;
    }
    if (how !== 'hang') {
      // Short arms round a stout body do not get as far down: then the hand lies as much higher as it takes.
      w.copy(u).sub(S);
      const far = w.length() - rig.reach(s) * 0.97;
      if (far > 0) u.y += Math.min(0.12, (far * w.length()) / Math.max(0.2, -w.y));
    }
    if (k >= 1) {
      H.p.copy(u);
      H.q.copy(q);
      H.open = open;
      p.elbow[s].copy(v);
    } else {
      H.p.lerp(u, k).addScaledVector(Z, m * 0.11 * Math.sin(Math.PI * k)).addScaledVector(X, 0.05 * Math.sin(Math.PI * k));
      H.q.slerp(q, k);
      H.open = mix(H.open, open, k);
      p.elbow[s].lerp(v, k);
    }
  }

  // The right arm goes up. To somebody near it is the hand and the forearm that swing; from far off the whole arm does, square to the eye it is meant for.
  private wave(p: Pose, a: Around) {
    const him = this.toward,
      far = smooth(14, 40, a.far),
      rest = smooth(-0.86, -0.55, Math.sin(this.t * 0.9 + this.seed * 6)), // now and then the arm stays up and stops swinging for a moment
      swing = Math.sin(this.beat) * mix(0.35, 1, rest),
      S = this.rig.at[ARM[1] + 1],
      sx = -Math.sin(him),
      sz = Math.cos(him);
    this.turned(p, him * 0.45);
    p.chestQ.multiply(q.setFromAxisAngle(X, -0.05 - 0.04 * far * swing));
    this.head(p, him, this.nod.x, 0);
    p.shrug = 0.5;
    // up the arm and across it, in the plane that faces him
    const out = (o: Vector3, t: number) => o.set(sx * Math.sin(t), Math.cos(t), sz * Math.sin(t));
    const wide = mix(0.95, 0.3 + swing * 0.62, far),
      fore = mix(-0.05 + swing * 0.42, 0.2 + swing * 0.75, far),
      R = this.rig.rest,
      up = R[ARM[1] + 1].distanceTo(R[ARM[1] + 2]),
      low = this.rig.reach(1) - up;
    out(u, wide).multiplyScalar(up);
    out(v, fore);
    p.hand[1].p.copy(S).add(u).addScaledVector(v, low * 0.985).addScaledVector(w.set(sz, 0, -sx), 0.05 * (1 - far));
    handTurn(p.hand[1].q, true, v, w.set(-sx * Math.cos(fore), Math.sin(fore), -sz * Math.cos(fore)));
    p.hand[1].open = 1;
    p.elbow[1].copy(u).normalize().addScaledVector(v, -0.6);
  }
  /** The chest goes round with what the arms do. */
  private turned(p: Pose, by: number) {
    p.chestQ.setFromAxisAngle(Y, -clamp(by, -0.75, 0.75)).multiply(q.setFromAxisAngle(Z, -0.03));
  }

  // Up and down with both arms, clapping, or one hand in the air: each in his own time, and changing between them.
  private cheer(p: Pose) {
    const T = this.t,
      beat = T * 6.2832 * mix(1.55, 2.1, pick(this.seed, 41)) + this.seed * 20,
      bounce = 0.5 + 0.5 * Math.sin(beat),
      n = T / 3.7 + this.seed * 9,
      now = Math.floor(pick(this.seed, 60 + (Math.floor(n) % 5)) * 4),
      was = Math.floor(pick(this.seed, 60 + ((Math.floor(n) + 4) % 5)) * 4),
      k = smooth(0, 0.16, n - Math.floor(n)),
      late = smooth(0, 0.35, this.since - pick(this.seed, 43) * 0.5);
    p.hip.y += (0.03 * bounce - 0.04) * late;
    for (let s = 0; s < 2; s++) {
      const F = p.foot[s],
        up = 0.32 * bounce * late;
      F.p.x += 0.02 * up;
      F.p.y += 0.12 * Math.sin(up);
      F.q.multiply(q.setFromAxisAngle(Z, -up));
      F.toe = up;
    }
    p.chestQ.multiply(q.setFromAxisAngle(Z, 0.06 * late));
    this.head(p, this.gaze.x, this.nod.x - 0.1, 0.06 * Math.sin(beat * 0.5));
    for (let s = 0; s < 2; s++) {
      this.joy(p, s, was, beat, late * (1 - k));
      this.joy(p, s, now, beat, late * k);
    }
    p.shrug = 0.5 * late;
  }
  private joy(p: Pose, s: number, how: number, beat: number, k: number) {
    if (k < 0.002 || (how === 2 && !s)) return;
    const m = s ? 1 : -1,
      H = p.hand[s],
      S = this.rig.at[ARM[s] + 1],
      reach = this.rig.reach(s),
      pump = 0.5 + 0.5 * Math.sin(beat);
    let open = 1;
    if (how === 1) {
      // clapping, in front of the face
      const apart = 0.028 + 0.13 * (0.5 + 0.5 * Math.cos(beat * 1.5)) ** 1.6;
      u.set(S.x + 0.3, S.y + 0.02, apart * m);
      handTurn(q, !!s, v.set(0.45, 0.86, -0.1 * m), w.set(-0.75, 0.5, -0.1 * m));
      v.set(-0.15, -0.9, 0.75 * m);
    } else if (how === 3) {
      // both arms up and swaying
      const a = 0.24 + 0.2 * m * Math.sin(beat * 0.5);
      v.set(0.12, Math.cos(a), Math.sin(a) * m).normalize();
      u.copy(S).addScaledVector(v, reach * 0.95);
      handTurn(q, !!s, v, w.set(0, 0.1, -m));
      v.set(-0.4, -0.1, m);
    } else {
      // hands in the air, both or only the right one
      v.set(0.3, 0.92, (0.22 + 0.08 * pump) * m).normalize();
      u.copy(S).addScaledVector(v, reach * (0.7 + 0.25 * pump));
      handTurn(q, !!s, v, w.set(0.2, 0.2, -m));
      v.set(0.1, -0.35, m);
      open = 0.9;
    }
    H.p.lerp(u, k);
    H.q.slerp(q, k);
    H.open = mix(H.open, open, k);
    p.elbow[s].lerp(v, k);
  }

  // At the wheel: his eyes are on the water ahead, his hands give a little this way and that, and now and then he looks over at whoever comes near.
  private steer(p: Pose) {
    const T = this.t,
      turn = 0.16 * Math.sin(T * 0.83) + 0.1 * Math.sin(T * 1.9 + this.seed * 9) + 0.05 * Math.sin(T * 4.3),
      c = Math.sin(T * 1.3);
    p.chestQ.multiply(q.setFromAxisAngle(Z, -0.07)).multiply(q.setFromAxisAngle(X, 0.25 * turn));
    this.head(p, mix(0.22 * Math.sin(T * 0.37) + 0.1 * c, this.gaze.x, this.care), mix(0.04 + 0.03 * c, this.nod.x, this.care), 0.1 * turn);
    p.shrug = 0.1;
    for (let s = 0; s < 2; s++) {
      const m = s ? 1 : -1,
        H = p.hand[s],
        a = turn + (s ? -0.25 : 0.25), // the hands lie a little over the middle of the wheel
        y = -m * Math.sin(a),
        z = m * Math.cos(a);
      H.p.set(p.hip.x + 0.37 - 0.3 * y * 0.19, p.hip.y + 0.09 + 0.19 * y, p.hip.z + 0.19 * z);
      handTurn(H.q, !!s, v.set(0.86, 0.42, -0.3 * m), w.set(-0.25, 0.9, 0.35 * m));
      H.open = 0.18;
      p.elbow[s].set(-0.35, -0.75, 0.75 * m);
    }
  }

  // Both hands at something waist high: they work in spells, stop, and begin again; his eyes are on them, and now and then on whoever comes near.
  private work(p: Pose) {
    const T = this.t * 1.05,
      spell = smooth(-0.55, -0.15, Math.sin(T * 0.83 + this.seed * 7) + 0.4 * Math.sin(T * 0.37)),
      a = Math.sin(T * 5.3) * spell,
      b = Math.sin(T * 7.1 + 1.3) * spell,
      c = Math.sin(T * 1.9);
    p.hip.x -= 0.035;
    p.hipQ.multiply(q.setFromAxisAngle(Z, -0.14));
    p.chestQ.multiply(q.setFromAxisAngle(Z, -0.27 + 0.02 * a)).multiply(q.setFromAxisAngle(Y, 0.05 * c));
    this.head(p, this.gaze.x * this.care, mix(0.62 + 0.06 * c, this.nod.x, this.care), 0.04 * c);
    p.shrug = 0.3;
    // The left hand holds, the right one turns something, goes for the next thing to one side and comes back.
    const waist = p.hip.y + 0.17,
      reach = smooth(0.5, 0.95, Math.sin(T * 0.9 + this.seed * 11)) * spell;
    for (let s = 0; s < 2; s++) {
      const m = s ? 1 : -1,
        H = p.hand[s],
        go = s ? a * (1 - reach) : b * 0.35,
        away = s ? reach : 0;
      H.p.set(
        this.shape.belt.front + 0.2 + 0.03 * go + 0.015 * c * m + 0.06 * away,
        waist + 0.025 * (s ? b : a) * (1 - away) + 0.02 * s + 0.03 * away,
        m * (0.13 + 0.02 * go + 0.17 * away) + 0.02 * c,
      );
      handTurn(H.q, !!s, v.set(0.85, 0.02 - 0.2 * go, (-0.5 + 0.7 * away) * m), w.set(0.15, 0.75, (-0.55 + 0.35 * go) * m));
      H.open = clamp(0.3 + 0.3 * (s ? a : b) + 0.4 * away, 0, 1);
      p.elbow[s].set(-0.6, -0.6, 0.6 * m);
    }
  }

  private sit(p: Pose, a: Around) {
    const T = this.t,
      R = this.rig.rest,
      ankle = R[LEG[0] + 2].y,
      breath = Math.sin(T * 1.6),
      sway = Math.sin(T * 0.6 + this.seed * 9),
      thigh = R[LEG[0]].distanceTo(R[LEG[0] + 1]),
      shin = R[LEG[0] + 1].distanceTo(R[LEG[0] + 2]),
      lean = a.seat ? 0.1 + 0.05 * sway : 0.34 + 0.05 * sway,
      apart = this.shape.skirt ? 0.4 : 1,
      look = this.gaze.x;
    this.yaw = a.yaw;
    for (const f of this.feet) (f.at = f.to = a.yaw), (f.go = 1);
    p.hip.set(0, this.shape.belt.back * 0.2 + 0.075, 0);
    p.hipQ.setFromAxisAngle(Z, a.seat ? 0.12 : 0.3);
    p.chestQ.setFromAxisAngle(Y, -look * 0.22).multiply(q.setFromAxisAngle(Z, -lean - 0.012 * breath)).multiply(q.setFromAxisAngle(X, 0.03 * sway));
    this.head(p, look, this.nod.x, 0);
    p.shrug = 0;
    for (let s = 0; s < 2; s++) {
      const m = s ? 1 : -1,
        F = p.foot[s],
        H = p.hand[s],
        one = pick(this.seed, 50 + s);
      if (a.seat) {
        // feet flat on the floor, or as far down as they reach, under the knees
        F.p.set(thigh * 0.93 + 0.07 * (one - 0.4), Math.max(ankle - a.seat, p.hip.y - 0.12 - shin * 0.985), m * (0.1 + 0.07 * one) * apart);
        F.q.setFromAxisAngle(Y, -m * 0.2 * apart);
        p.knee[s].set(0.5, 1, m * 0.25 * (2.5 * apart - 1.5));
      } else {
        // on the planks: knees drawn up, forearms across them
        F.p.set(thigh * 0.98 + 0.08 * one, ankle, m * (0.09 + 0.05 * one) * apart);
        F.q.setFromAxisAngle(Y, -m * 0.16 * apart);
        p.knee[s].set(0.25, 1, m * 0.16 * (2.5 * apart - 1.5));
      }
      F.toe = 0;
      if (a.seat) {
        onThigh(this.rig, s, H.p, H.q, this.shape.thigh + 0.012);
        H.open = 0.72;
        p.elbow[s].set(-0.5, -0.3, m * 0.8);
      } else {
        const K = this.rig.at[LEG[s] + 1];
        H.p.set(K.x + 0.075, K.y + 0.055, mix(K.z, 0, 0.35));
        handTurn(H.q, !!s, v.set(0.62, -0.62, -0.4 * m), w.set(0.4, 0.6, -0.5 * m));
        H.open = 0.5;
        p.elbow[s].set(-0.25, -0.75, m * 0.7);
      }
    }
  }

  // In the water, upright: the head and the tops of the shoulders are out, the hands scull to and fro just under the surface, the legs tread.
  private swim(p: Pose, a: Around) {
    const T = this.t,
      R = this.rig.rest,
      neck = R[4].y,
      stroke = T * 2.5,
      tread = T * 5.2,
      off = wrapPi(a.yaw + (this.wetWave ? wrapPi(a.him - a.yaw) * 0.8 : 0) - this.yaw),
      look = this.gaze.x,
      lift = this.wetWave ? 0.02 + 0.03 * Math.sin(tread) : 0;
    this.yaw += clamp(off * 1.6, -1.2, 1.2) * this.dt;
    for (const f of this.feet) (f.at = f.to = this.yaw), (f.go = 1);
    p.hip.set(-0.1, R[LEG[0]].y - neck + 0.03 + 0.02 * Math.sin(stroke) + lift, 0);
    p.hipQ.setFromAxisAngle(Z, -0.16);
    p.chestQ
      .setFromAxisAngle(Y, -look * 0.25)
      .multiply(q.setFromAxisAngle(Z, -0.2))
      .multiply(q.setFromAxisAngle(X, 0.07 * Math.sin(stroke * 0.5)));
    this.head(p, look, this.nod.x - 0.04, 0);
    p.shrug = 0.7;
    for (let s = 0; s < 2; s++) {
      const m = s ? 1 : -1,
        F = p.foot[s],
        H = p.hand[s],
        t = stroke + s * 0.6,
        k = tread + s * Math.PI;
      F.p.set(-0.14 + 0.16 * Math.cos(k), p.hip.y - 0.66 + 0.09 * Math.sin(k), m * (0.17 + 0.07 * Math.sin(k)));
      F.q.setFromAxisAngle(Z, -0.7);
      F.toe = 0;
      p.knee[s].set(1, 0.2, m * 0.5);
      H.p.set(0.3 + 0.09 * Math.cos(t * 2), -0.075 + 0.03 * Math.sin(t * 2), m * (0.42 + 0.17 * Math.sin(t)));
      handTurn(H.q, !!s, v.set(0.55, 0.02, 0.8 * m), w.set(0.8, 0.45 * Math.cos(t), -0.6 * m));
      H.open = 0.85;
      p.elbow[s].set(-0.6, -0.5, 0.7 * m);
    }
    if (this.wetWave) this.wave(p, a);
  }

  private go(p: Pose, a: Around, dt: number) {
    const off = wrapPi(a.yaw - this.yaw);
    this.yaw += off * Math.min(1, dt * 7);
    for (const f of this.feet) (f.at = f.to = this.yaw), (f.go = 1);
    this.walk.update(p, a.speed, this.fresh ? 0 : dt, this.shape.belt.side);
    // He leans into a turn, and looks about him.
    q.setFromAxisAngle(X, clamp(off * 0.2, -0.12, 0.12));
    p.hipQ.premultiply(q);
    p.chestQ.premultiply(q);
    this.head(p, this.gaze.x * 0.8, 0.04 + this.nod.x * 0.6, 0);
    this.balance(p, a.up, 0.7);
  }
}
