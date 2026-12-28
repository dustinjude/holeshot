// The pose the people on foot are saved in: standing easy, arms hanging, hands half open. tools/people/bind.mjs reads it too, so changing it means making
// public/people again.
import { Vector3 } from 'three';
import { ARM, handTurn, LEG, Pose, type Hands, type Rig } from '../skis/rig.ts';

const u = new Vector3(),
  v = new Vector3();

/** Their hands were saved loose: they close from there to a fist and open to a flat hand. */
export const LOOSE: Hands = { at: 0.6, turn: [1.6, 2.1, 0.7], flat: false };

export function atEase(p: Pose, rig: Rig) {
  const R = rig.rest;
  p.hip.copy(R[LEG[0]]).add(R[LEG[1]]).multiplyScalar(0.5);
  p.hipQ.identity();
  p.chestQ.identity();
  p.headQ.identity();
  p.shrug = 0;
  for (let s = 0; s < 2; s++) {
    const m = s ? 1 : -1,
      H = p.hand[s];
    p.foot[s].p.copy(R[LEG[s] + 2]).setZ(m * 0.1);
    p.foot[s].q.identity();
    p.foot[s].toe = 0;
    p.knee[s].set(1, 0, m * 0.1);
    H.p.copy(R[ARM[s] + 1]).addScaledVector(u.set(0.06, -0.97, m * 0.21).normalize(), rig.reach(s) * 0.985);
    handTurn(H.q, !!s, u.set(0.1, -0.99, m * 0.03), v.set(1, 0.1, -m * 0.3));
    H.open = LOOSE.at;
    p.elbow[s].set(-1, 0, m * 0.3);
  }
  return p;
}
