// The cameras for the moments when nobody is steering: the slow turn round the ski before the ride, and the look along the start line before a race.
// The rest of the time the chase camera has it. Each shot ends by swinging in behind the ski.
import * as THREE from 'three';
import { clamp, type Craft } from '../core/types.ts';
import { type Sea } from '../core/sea.ts';
import { type Chase } from './camera.ts';
import { type Crew } from './crew.ts';

const SWING = 1.5;                           // seconds from the first shot to behind the ski
const ALONG = 1.25, ROUND = 1.3;             // seconds the start line is looked along, and to come round from there
const soft = (k: number) => k * k * (3 - 2 * k);

export class Shots {
  riding = false;
  private t = 0;                             // since this shot began
  private real: (cam: THREE.PerspectiveCamera, c: Craft, dt: number, sea: Sea) => void;
  private crew: Crew;
  private p = new THREE.Vector3();
  private end = new THREE.Quaternion();
  private to = new THREE.Vector3();
  private a = new THREE.Vector3();
  private b = new THREE.Vector3();
  private fov = 60;
  private from = { x: 0, z: 0 };             // where the ski was when the shot in p and b was taken: the shot goes along with it
  private line = 1e9;                        // since the crew lined up

  constructor(chase: Chase, crew: Crew) {
    this.crew = crew;
    this.real = chase.update.bind(chase) as typeof this.real;
    chase.update = ((cam: THREE.PerspectiveCamera | null, c: Craft, dt: number, sea: Sea) => {
      if (cam) { this.update(cam, c, dt, sea); return; }
      // Time passes without a picture (the tests do that), so the shots move on as well.
      this.t += dt; this.line += dt;
      this.real(null as never, c, dt, sea);
    }) as typeof chase.update;
  }

  /** The ride begins: from wherever the camera is now, in behind the ski. */
  ride() { this.riding = true; this.t = 0; }
  /** The crew has just lined up. */
  lineUp() { this.line = 0; }

  private update(cam: THREE.PerspectiveCamera, c: Craft, dt: number, sea: Sea) {
    this.t += dt;
    if (!this.riding) { this.round(cam, c); this.from.x = c.x; this.from.z = c.z; return; }
    this.real(cam, c, dt, sea);
    if (this.line < ALONG + ROUND && this.crew.state === 'line') { this.line += dt; this.row(cam); return; }
    if (this.t < SWING) { this.p.x += c.x - this.from.x; this.p.z += c.z - this.from.z; this.b.x += c.x - this.from.x; this.b.z += c.z - this.from.z; this.from.x = c.x; this.from.z = c.z; this.into(cam, soft(clamp(this.t / SWING, 0, 1)), 0); }
  }

  /** From the shot kept in p, b and fov to where the chase camera wants to be, over a hump `up` metres high. What it looks at glides along, so the riders stay in the picture. */
  private into(cam: THREE.PerspectiveCamera, k: number, up: number) {
    const e = this.end.copy(cam.quaternion), to = this.to.set(0, 0, -12).applyQuaternion(e).add(cam.position);
    cam.position.lerpVectors(this.p, cam.position, k);
    cam.position.y += up * 4 * k * (1 - k);
    const m = this.crew.all[0].ski, a = (1 - k) ** 3, z = k ** 7, o = 1 - a - z;    // by way of the rider himself
    to.set(a * this.b.x + o * m.x + z * to.x, a * this.b.y + o * (m.y + .8) + z * to.y, a * this.b.z + o * m.z + z * to.z);
    cam.up.set(0, 1, 0); cam.lookAt(to); cam.quaternion.slerp(e, k ** 10);
    cam.fov = this.fov + (cam.fov - this.fov) * k;
    cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  }
  private look(cam: THREE.PerspectiveCamera, fov: number) {
    cam.position.copy(this.a); cam.up.set(0, 1, 0); cam.fov = fov; cam.lookAt(this.b); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    this.p.copy(cam.position); this.fov = fov;
  }

  /** Before the ride: drifting round the ski, low over the water. */
  private round(cam: THREE.PerspectiveCamera, c: Craft) {
    const w = c.yaw + 2.45 + Math.sin(this.t * .11) * .55, r = 5.6, tall = cam.aspect < 1;
    this.a.set(c.x + Math.cos(w) * r, 1.25 + .25 * Math.sin(this.t * .17), c.z + Math.sin(w) * r);
    this.b.set(c.x, tall ? .74 : .9, c.z);
    this.look(cam, tall ? 58 : 40);
  }

  /** Along the row of skis from its left end, gliding in toward the player, then round to behind. */
  private row(cam: THREE.PerspectiveCamera) {
    const all = this.crew.all.map(r => r.ski), h = all[0].yaw, ux = Math.cos(h), uz = Math.sin(h), n = all.length, tall = cam.aspect < 1;
    let x = 0, z = 0, half = 0;
    for (const s of all) { x += s.x / n; z += s.z / n; }
    for (const s of all) half = Math.max(half, Math.abs(-(s.x - x) * uz + (s.z - z) * ux));
    if (this.line < ALONG) {
      const out = half + (tall ? 5.6 : 4) - this.line * 1.3, on = 4.6 - this.line * .6;
      this.a.set(x + ux * on + uz * out, 1.45, z + uz * on - ux * out);
      this.b.set(x - uz * half * .2, .95, z + ux * half * .2);
      this.look(cam, tall ? 52 : 38);
    } else this.into(cam, soft(clamp((this.line - ALONG) / ROUND, 0, 1)), 2.2);
  }
}
