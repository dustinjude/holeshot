// Race camera ported directly from Plate One's r3.js numbers (CAM_AIM, chase follow, helmet cam, surge FOV, finish orbit)
// plus 3D raycast picking for the Tap-to-Pin report tool.
import * as THREE from 'three';
import { VMAX, angDiff, clamp } from '../race/core.generated.js';
import type { RaceSession } from '../race/session.ts';
import type { OceanSystem } from './water.ts';

const CAM_AIM = 0.2;

export class RaceCamera {
  public readonly camera: THREE.PerspectiveCamera;
  public ch = 0;
  public cy = 0;
  public sw = 0;
  public td = 0;
  public cx = 0;
  public cz = 0;
  public fx = 1;
  public fz = 0;

  private latSwing = 0;
  private distDyn = 0;
  private rollDyn = 0;
  private prevV = 0;

  private ray = new THREE.Raycaster();
  private ndc = new THREE.Vector2();
  private waterPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private hitPt = new THREE.Vector3();

  constructor() {
    this.camera = new THREE.PerspectiveCamera(74, 1, 2, 17000);
  }

  public snapToPlayer(session: RaceSession): void {
    this.ch = session.pl.h;
    this.cy = 0;
    this.sw = 0;
    this.td = 0;
    this.latSwing = 0;
    this.distDyn = 0;
    this.rollDyn = 0;
    this.prevV = session.pl.v;
    this.cx = session.pl.x - Math.cos(this.ch) * 90;
    this.cz = session.pl.y - Math.sin(this.ch) * 90;
  }

  public update(
    session: RaceSession,
    ocean: OceanSystem,
    dt: number,
    width: number,
    height: number,
    canvasHeightPx: number,
    calm: boolean
  ): void {
    const cam = this.camera;
    const pl = session.pl;
    const wd = session.wd;
    const racing = session.mode === 'race' || session.mode === 'count';
    const setup = session.mode === 'setup';
    const q = Math.min(1, pl.v / VMAX);

    const accel = dt > 0.0005 ? clamp((pl.v - this.prevV) / dt / 180, -1, 1) : 0;
    this.prevV = pl.v;

    this.sw += ((session.mode === 'done' ? 2.5 : 0) - this.sw) * Math.min(1, dt * 0.8);
    const isHelm = session.cfg.cam === 'helmet' && racing;

    let px: number;
    let py: number;
    let pz: number;
    let tx: number;
    let ty: number;
    let tz: number;

    if (setup) {
      // Heroic 3/4 orbit showcasing Dustin #40 on the Miami ski right on the starting grid!
      const orbitA = pl.h + Math.PI + Math.sin(session.clock * 0.26) * 0.44 + 0.34;
      px = pl.x + Math.cos(orbitA) * 76;
      pz = pl.y + Math.sin(orbitA) * 76;
      py = 29 + Math.sin(session.clock * 0.9) * 1.1;
      tx = pl.x + Math.cos(pl.h) * 28;
      tz = pl.y + Math.sin(pl.h) * 28;
      ty = 11;
      this.ch = pl.h;
      this.td = 0;
      this.latSwing = 0;
      this.distDyn = 0;
      this.rollDyn = 0;
    } else if (isHelm) {
      const ch = Math.cos(pl.h);
      const sh = Math.sin(pl.h);
      const hop = pl.air > 0 ? Math.max(0, pl.z - pl.hw) : 0;
      const up = (2.2 * hop) / (1 + hop / 30);
      const into = pl.lean * 0.34;
      px = pl.x + ch * 3;
      pz = pl.y + sh * 3;
      py = 19 + up;
      tx = pl.x + Math.cos(pl.h + into * 0.38) * 190;
      tz = pl.y + Math.sin(pl.h + into * 0.38) * 190;
      ty = 13 + up * 0.45;
      this.ch = pl.h;
      this.td = 0;
    } else {
      // Fluid chase heading with slightly looser spring lag so turns feel whippy & alive
      const followRate = session.mode === 'count' ? 6.5 : 5.4;
      this.ch += angDiff(pl.h, this.ch) * Math.min(1, dt * followRate);

      // Lateral outside-carve camera swing + punchy acceleration pull-back / brake dive-in
      const targetSwing = calm ? 0 : clamp(-pl.lean * 11.5 + pl.slip * 0.06, -14.5, 14.5) * (0.35 + 0.65 * q);
      this.latSwing += (targetSwing - this.latSwing) * Math.min(1, dt * 5.2);
      const targetDist = calm ? 0 : clamp(accel * 7.5 - pl.brk * 6.5 + (pl.surge > 0 ? 4.5 : 0), -8, 10);
      this.distDyn += (targetDist - this.distDyn) * Math.min(1, dt * 4.5);

      let fw = 0;
      let fx = 0;
      let fz = 0;
      if (session.mode === 'race' && pl.out <= 0 && wd.turns.length && this.sw < 0.01) {
        const L = wd.turns.length;
        const A = wd.turns[pl.tn % L];
        const B = wd.turns[(pl.tn - 1 + L) % L];
        const da = Math.hypot(A.x - pl.x, A.y - pl.y);
        const db = Math.hypot(B.x - pl.x, B.y - pl.y);
        const bb = angDiff(Math.atan2(B.y - pl.y, B.x - pl.x), pl.h);
        const wa = pl.tl < wd.laps ? clamp((280 - da) / 180, 0, 1) : 0;
        const wb = pl.tn > 0 ? clamp((150 - db) / 80, 0, 1) * clamp((1.9 - Math.abs(bb)) / 0.6, 0, 1) : 0;
        if (wa >= wb) {
          fw = wa;
          fx = A.x;
          fz = A.y;
        } else {
          fw = wb;
          fx = B.x;
          fz = B.y;
        }
        fw = fw * fw * (3 - 2 * fw);
      }

      const k = session.mode === 'count' ? 1 + 0.35 * (1 - Math.min(1, session.countT / 1.8)) : 1;
      const a = this.ch + this.sw;
      const back = (78 + 11 * q + this.distDyn) * k;
      const ah = 152 * Math.max(0, 1 - this.sw / 1.3);
      // Right vector perpendicular to chase heading for smooth lateral swing-out
      const rx = -Math.sin(a);
      const rz = Math.cos(a);
      px = pl.x - Math.cos(a) * back + rx * this.latSwing;
      pz = pl.y - Math.sin(a) * back + rz * this.latSwing;
      const hop = pl.air > 0 ? Math.max(0, pl.z - pl.hw) : 0;
      py = (39.5 + q * 2.2 - pl.brk * 2.0 + Math.min(5, hop * 0.25)) * k;

      const aim = (width < height ? CAM_AIM : CAM_AIM / 2) * (calm ? 0.5 : 1);
      const ta = fw > 0 ? clamp(angDiff(Math.atan2(fz - pz, fx - px), a) * 0.5, -aim, aim) * fw : 0;
      this.td += (ta - this.td) * Math.min(1, dt * 3.6);
      const ux = pl.x + Math.cos(a) * ah - px;
      const uz = pl.y + Math.sin(a) * ah - pz;
      const cs = Math.cos(this.td);
      const sn = Math.sin(this.td);
      tx = px + ux * cs - uz * sn;
      tz = pz + ux * sn + uz * cs;
      ty = 13 + Math.min(8, hop * 0.45);
    }

    this.cx = px;
    this.cz = pz;
    const fl = Math.hypot(tx - px, tz - pz) || 1;
    this.fx = (tx - px) / fl;
    this.fz = (tz - pz) / fl;

    const wy = ocean.waterY(wd, pl.x, pl.y, px, pz, session.clock);
    this.cy += (wy * (isHelm ? 0.82 : 0.5) - this.cy) * Math.min(1, dt * (isHelm ? 8 : 3.2));
    const jy = session.shake > 0 && !calm ? Math.sin(session.clock * 53) * session.shake * 0.55 : 0;

    cam.aspect = width / Math.max(1, height);
    cam.position.set(px, py + this.cy + jy, pz);
    cam.up.set(0, 1, 0);
    cam.lookAt(tx, ty + this.cy * (isHelm ? 0.65 : 0.5), tz);

    const targetRoll = -pl.lean * (isHelm ? 0.18 : 0.068) - pl.steer * (isHelm ? 0.025 : 0.015);
    this.rollDyn += (targetRoll - this.rollDyn) * Math.min(1, dt * 7.5);
    if (!calm && !setup) {
      cam.rotateZ(this.rollDyn + (session.shake ? Math.sin(session.clock * 47) * session.shake * 0.0045 : 0));
    }

    const surgeFov = racing && pl.surge > 0 ? 4.4 * Math.min(1, pl.surge / 0.7) : 0;
    const baseFov = width < height ? (isHelm ? 88 : 80) : isHelm ? 66 : 54;
    const targetFov = setup ? (width < height ? 68 : 50) : baseFov + 7.2 * q + surgeFov + Math.max(0, accel) * 2.2;
    cam.fov += (targetFov - cam.fov) * Math.min(1, dt * (setup ? 12 : 6.5));
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();

    ocean.sky.position.copy(cam.position);
    ocean.uniforms.uPx.value = canvasHeightPx / (2 * Math.tan((cam.fov * Math.PI) / 360));
  }

  public project(x: number, y: number, z: number, width: number, height: number): [number, number] | null {
    const v = this.hitPt.set(x, y, z).applyMatrix4(this.camera.matrixWorldInverse);
    if (v.z > -8) return null;
    v.applyMatrix4(this.camera.projectionMatrix);
    return [(v.x * 0.5 + 0.5) * width, (-v.y * 0.5 + 0.5) * height];
  }

  public pickWorld(nx: number, ny: number, scene: THREE.Scene): { x: number; y: number; z: number } | null {
    this.ndc.set(nx * 2 - 1, -(ny * 2 - 1));
    this.ray.setFromCamera(this.ndc, this.camera);
    const hits = this.ray.intersectObjects(scene.children, true);
    for (const h of hits) {
      if (h.object.renderOrder < 0) continue; // skip sky/water shader domes
      if (h.distance < 3500) {
        return { x: +h.point.x.toFixed(2), y: +h.point.y.toFixed(2), z: +h.point.z.toFixed(2) };
      }
    }
    const p = this.ray.ray.intersectPlane(this.waterPlane, this.hitPt);
    if (p) return { x: +p.x.toFixed(2), y: +p.y.toFixed(2), z: +p.z.toFixed(2) };
    return null;
  }
}
