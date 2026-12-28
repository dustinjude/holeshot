// When somebody puts his hand on his hip or behind his back, his upper arm turns about itself, by a quarter turn and more. At the elbow all of that shows; at the shoulder
// hardly any, because there the bone turns under the skin. The rig (skis/rig.ts) has one bone for the whole upper arm. Here are two more for each: they point the same way, but
// turn about themselves only a little and about half as much, and the mesh passes from one to the next on the way down the sleeve.
import { Matrix4, Quaternion, Vector3 } from 'three';
import { wrapPi } from '../../core/types.ts';
import { ARM, type Rig } from '../skis/rig.ts';

/** How much of the turn each of them takes. tools/people/pack.py shares the weights out by the same numbers. */
export const PART = [0.12, 0.56];
const Z = new Vector3(0, 0, 1),
  q = new Quaternion(),
  t = new Quaternion(),
  M = new Matrix4();

export class Sleeves {
  /** Their matrices, to go behind the rig's own: left 0.12, left 0.56, right 0.12, right 0.56. */
  readonly skin = new Float32Array(ARM.length * PART.length * 16);
  private rig: Rig;
  private last = [0, 0];
  private back: Matrix4[] | null = null;
  private now = Array.from({ length: ARM.length * PART.length }, () => new Matrix4());

  /** The rig must have just been bound: it still holds the pose the mesh was saved in. */
  constructor(rig: Rig) {
    this.rig = rig;
    this.update();
    this.back = this.now.map((m) => m.clone().invert());
  }
  update() {
    const { q: Q, at, rest } = this.rig;
    for (let s = 0; s < 2; s++) {
      const A = ARM[s],
        i = A + 1;
      // How the arm has turned against the collar bone since the T, as a turn about its own length and then a swing.
      q.copy(Q[A]).invert().multiply(Q[i]);
      // the nearest turn to the last one, so that it never jumps from half a turn left to half a turn right
      const by = this.last[s] + wrapPi(2 * Math.atan2(q.z, q.w) - this.last[s]);
      this.last[s] = by;
      q.multiply(t.setFromAxisAngle(Z, -by)).premultiply(Q[A]);
      for (let k = 0; k < PART.length; k++) {
        const n = s * PART.length + k,
          m = this.now[n];
        t.setFromAxisAngle(Z, by * PART[k]).premultiply(q);
        m.makeRotationFromQuaternion(t).setPosition(at[i]).multiply(M.makeTranslation(-rest[i].x, -rest[i].y, -rest[i].z));
        if (this.back) m.multiply(this.back[n]).toArray(this.skin, n * 16);
      }
    }
  }
}
