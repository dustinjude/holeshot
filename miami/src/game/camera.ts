// The camera that rides behind the ski: low, close, a little late, wider and lower the faster it goes.
import * as THREE from 'three';
import { clamp, ease, mix, wrapPi, type Craft } from '../core/types.ts';
import { type Sea } from '../core/sea.ts';
export class Chase {
  yaw = 0; y = 2; back = 4.8; up = 2; fov = 66; roll = 0; look = 0; shake = 0; private t = 0; private hy = 0;
  snap(c: Craft) { this.yaw = c.yaw; this.y = c.y; this.hy = c.y; this.roll = 0; this.shake = 0; this.update(null, c, 1, null); }
  /** `cam` may be null, to settle without drawing. */
  update(cam: THREE.PerspectiveCamera | null, c: Craft, dt: number, sea: Sea | null) {
    const v = clamp(c.speed / 38, 0, 1), tall = !cam || cam.aspect < 1; this.t += dt; // it follows where the ski is going more than where it points, so that a slide shows its side
    const go = Math.hypot(c.vx, c.vz) > 3 ? Math.atan2(c.vz, c.vx) : c.yaw, want = c.yaw + wrapPi(go - c.yaw) * .55; this.yaw += wrapPi(want - this.yaw) * (1 - Math.exp(-dt * mix(4.2, 6.5, v))); this.y = ease(this.y, c.y, c.air > .1 ? 3.2 : 5.5, dt); this.hy = ease(this.hy, c.y, 2.2, dt); this.back = ease(this.back, mix(4.6, 6.2, v), 2.5, dt); this.up = ease(this.up, mix(2.1, 1.75, v), 2.5, dt); this.roll = ease(this.roll, c.roll * .22, 5, dt); this.look = ease(this.look, c.steer * .16, 3, dt);
    for (const h of c.hits) this.shake = Math.min(1, this.shake + h.force * .5); this.shake = ease(this.shake, 0, 7, dt); this.fov = ease(this.fov, tall ? mix(64, 80, v * v) : mix(50, 60, v * v), 3, dt); if (!cam) return;
    const cx = c.x - Math.cos(this.yaw) * this.back, cz = c.z - Math.sin(this.yaw) * this.back, s = this.shake * .09, floor = sea ? sea.height(cx, cz) + .55 : 0; let y = this.y * .75 + this.hy * .25 + this.up; if (y < floor) y = floor; cam.position.set(cx + Math.sin(this.t * 61) * s, y + Math.sin(this.t * 47) * s, cz + Math.cos(this.t * 53) * s);
    const a = this.yaw + this.look, r = 14; cam.up.set(0, 1, 0); cam.lookAt(c.x + Math.cos(a) * r, this.y * .8 + (tall ? .75 : 1), c.z + Math.sin(a) * r); cam.rotateZ(-this.roll); if (Math.abs(cam.fov - this.fov) > .01) { cam.fov = this.fov; } cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  }
}
