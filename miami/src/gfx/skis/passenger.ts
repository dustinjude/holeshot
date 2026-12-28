// Whoever sits behind the rider: on the raised half of the seat, feet in the same wells behind his, hands on his waist. A passenger does not ride, they are taken along:
// everything he does comes a moment later and a little smaller, and what the water does to the seat throws them about more, because they do not see it coming.
import { Quaternion, Vector3 } from 'three';
import { clamp, mix, smooth, type Craft } from '../../core/types.ts';
import { FIT } from './fit.ts';
import { bindPose, glance, Spring, type Rider } from './rider.ts';
import { handTurn, Pose, type Rig } from './rig.ts';

const X = new Vector3(1, 0, 0),
  Y = new Vector3(0, 1, 0),
  Z = new Vector3(0, 0, 1),
  u = new Vector3(),
  v = new Vector3(),
  w = new Vector3(),
  q = new Quaternion(),
  r = new Quaternion();
/** The raised half of the seat, where the passenger sits, and where the ankles go. */
const SEAT = { x: -0.86, y: 0.556 },
  ANKLE = [-0.66, 0.214, 0.372];

export class Passenger {
  readonly pose = new Pose();
  readonly rig: Rig;
  private t: number;
  private seed: number;
  private lean = new Spring();
  private rise = new Spring();
  private back = new Spring();
  private nod = new Spring();
  private gaze = new Spring();
  private peek = new Spring();
  private side = 1;
  private hop = 0;
  private hopV = 0;
  private yv = 0;
  private vy = 0;
  private sp = 0;
  private ay = 0;
  private fresh = true;

  constructor(rig: Rig, seed = 0) {
    this.rig = rig;
    this.seed = seed;
    this.t = seed * 5.17;
    bindPose(this.pose);
  }
  /** Somebody got on: nothing is left of how the last one was thrown about. */
  begin() {
    this.fresh = true;
  }
  /** The ski ran into something: see Rider.knock. */
  knock(f: number, side: number) {
    this.back.v -= clamp(f, -1, 1) * 1.1;
    this.nod.v -= clamp(f, -1, 1) * 2.6;
    this.lean.v -= clamp(side, -1, 1) * 3.8;
  }

  /** `front` is the rider, already posed for this moment. */
  update(c: Craft, front: Rider, dt: number) {
    if (dt > 0.25 || dt <= 0) dt = 1 / 60;
    const under = c.y + Math.sin(c.pitch) * SEAT.x;
    if (this.fresh) {
      this.fresh = false;
      this.yv = under;
      this.vy = this.ay = this.hop = this.hopV = 0;
      this.sp = c.speed;
      for (const s of [this.lean, this.rise, this.back, this.nod, this.gaze]) s.x = s.v = 0;
      this.peek.x = this.side;
    }
    const vy = clamp((under - this.yv) / dt, -12, 12),
      ay = clamp((vy - this.vy) / dt, -60, 90),
      ax = clamp((c.speed - this.sp) / dt, -30, 20);
    this.yv = under;
    this.vy = vy;
    this.sp = c.speed;
    const n = Math.max(1, Math.ceil(dt * 120)),
      h = dt / n;
    for (let i = 0; i < n; i++) this.springs(c, front, ay, ax, h);
    this.place(c, front);
  }

  private springs(c: Craft, front: Rider, ay: number, ax: number, dt: number) {
    this.t += dt;
    this.ay += (ay - this.ay) * Math.min(1, dt * 30);
    // The seat pushes up and never pulls down: when the hull drops away faster than a body falls, there is air under the shorts for a moment. Knees and hands keep that short.
    this.hopV += (-(9.81 + clamp(this.ay, -45, 60)) * 0.62 - this.hop * 70 - this.hopV * 3) * dt;
    this.hop += this.hopV * dt;
    if (this.hop < 0) {
      this.hop = 0;
      this.hopV = Math.max(0, -this.hopV * 0.12);
    }
    this.hop = Math.min(this.hop, 0.12);
    this.rise.step(front.stand.x * 0.72 + Math.max(0, front.legs.x) * 0.5, 1.15, 0.8, dt);
    this.lean.step(front.lean.x * front.loose * 0.95, 1.15, 0.62, dt);
    this.back.step(clamp(front.fore.x * 0.35 - ax * 0.005, -0.1, 0.07), 1.5, 0.7, dt);
    this.nod.v += clamp(this.ay, -20, 60) * 0.075 * dt;
    this.nod.step(clamp(-ax * 0.006, -0.12, 0.1), 1.7, 0.45, dt);
    this.gaze.step(front.gaze.x, 1.2, 0.85, dt);
    // Past his shoulder: over the inside one in a turn, and it stays there afterwards.
    if (Math.abs(front.gaze.x) > 0.3) this.side = Math.sign(front.gaze.x);
    this.peek.step(this.side, 0.7, 0.9, dt);
  }

  private place(c: Craft, front: Rider) {
    const p = this.pose,
      going = smooth(3, 11, Math.abs(c.speed)),
      rise = clamp(this.rise.x, 0, 1),
      tuck = clamp(front.tuck.x, 0, 1),
      lean = this.lean.x,
      peek = this.peek.x,
      back = this.back.x,
      nod = clamp(this.nod.x, -0.22, 0.4),
      breath = Math.sin(this.t * 1.7) * 0.012,
      still = 1 - going;
    const lift = rise * 0.17 + this.hop,
      over = smooth(0, 0.08, lift);
    let y = SEAT.y + 0.098 + lift,
      x = SEAT.x + back * 0.5 + rise * 0.02;
    const z = clamp(front.side.x, -1, 1) * mix(0.03, 0.075, over) + peek * 0.022,
      pitch = 0.27 + going * 0.1 + tuck * 0.32 + rise * 0.3 + back * 0.5 + nod + breath;
    for (let pass = 0, more = 0; pass < 9; pass++) {
      const P = clamp(pitch + more, -0.2, 1.15),
        look = -this.gaze.x * 0.8 - still * glance(this.t, this.seed, 3.4) * 0.5 + peek * 0.05;
      p.hip.set(x, y, z);
      p.hipQ.setFromAxisAngle(X, lean * 0.45);
      p.hipQ.premultiply(q.setFromAxisAngle(Y, -front.side.x * 0.06)).multiply(q.setFromAxisAngle(Z, -P * 0.55 + 0.06));
      p.chestQ.setFromAxisAngle(X, lean + peek * 0.13);
      p.chestQ.premultiply(q.setFromAxisAngle(Y, -this.gaze.x * 0.16)).multiply(q.setFromAxisAngle(Z, -P));
      p.headQ
        .setFromAxisAngle(Y, look)
        .multiply(q.setFromAxisAngle(X, -c.roll * 0.45 + lean * 0.12 + peek * 0.07))
        .multiply(q.setFromAxisAngle(Z, -c.pitch * 0.5 - 0.03 - nod * 0.45 + breath));
      p.shrug = clamp(0.25 + tuck * 0.4 + Math.abs(nod), 0, 1);
      this.limbs(front, lift);
      this.rig.solve(p);
      const miss = this.rig.miss;
      if (miss < 0.001) break;
      more += miss * 1.7; // a hand would come off him: lean in further
      x += miss * 0.4;
      y -= over * miss * 0.3;
    }
  }

  private limbs(front: Rider, lift: number) {
    const p = this.pose,
      waist = front.rig.at[1],
      turned = front.rig.q[1];
    for (let s = 0; s < 2; s++) {
      const m = s ? 1 : -1,
        H = p.hand[s],
        f = p.foot[s];
      // The palm lies flat against his side, just above the hip bone, with the fingers forward round him.
      v.set(0.95, -0.2, -m * 0.2).normalize().applyQuaternion(turned);
      w.set(0.16, 1, -m * 0.12).applyQuaternion(turned);
      handTurn(H.q, !!s, v, w);
      u.set(-0.03, 0.04, m * 0.196).applyQuaternion(turned).add(waist); // the spot on his side that the middle of the palm covers
      w.set(0, -1, 0).applyQuaternion(H.q); // out of the palm
      H.p.copy(u).addScaledVector(v, -0.075).addScaledVector(w, -0.045);
      H.open = 1;
      p.elbow[s].set(-0.35, -0.5, m * 0.75);
      const up = clamp(lift * 0.9, 0, 0.3),
        bx = ANKLE[0] + 0.165,
        by = FIT.foot.floor + 0.02,
        dx = ANKLE[0] - bx,
        dy = ANKLE[1] - by,
        C = Math.cos(up),
        S = Math.sin(up);
      f.p.set(bx + dx * C + dy * S, by - dx * S + dy * C, ANKLE[2] * m);
      f.q.setFromAxisAngle(Y, -0.16 * m).multiply(r.setFromAxisAngle(Z, -up));
      f.toe = up;
      p.knee[s].set(1, 0.6, m * 0.62);
    }
  }
}
