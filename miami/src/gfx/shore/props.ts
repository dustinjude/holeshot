// Small things in great numbers: piles, boulders, lamps, umbrellas, cars. Shapes are cut into rows of 32 triangles kept in a texture, and a thing is drawn as so many
// copies of one 32-triangle mesh, each told which row to be. So everything near the player is a single draw call, and things too far off or behind are left out one by one.
import * as THREE from 'three';
import { Kit, type RGB } from './kit.ts';
import { propMaterials } from './surface.ts';

const TRIS = 32,
  ROW = TRIS * 6,
  F = 12; // texels a row; numbers a copy
export const pack = (c: RGB) =>
  Math.round(Math.sqrt(Math.min(1, c[0])) * 255) * 65536 +
  Math.round(Math.sqrt(Math.min(1, c[1])) * 255) * 256 +
  Math.round(Math.sqrt(Math.min(1, c[2])) * 255);
/** Every shape, each in one or more degrees of detail: `to` is how far away that one is good for. */
export class Shapes {
  private rows: Float32Array[] = [];
  readonly all: { to: number; at: number; n: number }[][] = [];
  /** `own` surfaces (colour red 1, green 0, blue 1) take the colour of each copy instead. */
  add(...lods: [to: number, make: (k: Kit) => void][]) {
    this.all.push(
      lods.map(([to, make]) => {
        const k = new Kit();
        make(k);
        const at = this.rows.length,
          n = Math.ceil(k.m / 3 / TRIS);
        let row = new Float32Array(0);
        for (let i = 0; i < k.m; i++) {
          if (i % (TRIS * 3) === 0) this.rows.push((row = new Float32Array(ROW * 4)));
          const v = k.idx[i],
            o = (i % (TRIS * 3)) * 8,
            q = (a: number) => Math.round((k.nor[4 * v + a] / 127 + 1) * 127.5),
            own = k.col[4 * v] === 255 && k.col[4 * v + 1] === 0 && k.col[4 * v + 2] === 255;
          row.set(
            [
              k.pos[3 * v],
              k.pos[3 * v + 1],
              k.pos[3 * v + 2],
              q(0) * 65536 + q(1) * 256 + q(2),
              k.uv[2 * v],
              k.uv[2 * v + 1],
              own ? 16777215 : k.col[4 * v] * 65536 + k.col[4 * v + 1] * 256 + k.col[4 * v + 2],
              (k.col[4 * v + 3] + (own ? 8 : 0) + k.ext[4 * v] * 16) * 65536 + k.ext[4 * v + 1] * 256 + k.ext[4 * v + 2],
            ],
            o,
          );
        }
        return { to, at, n };
      }),
    );
    return this.all.length - 1;
  }
  texture() {
    const d = new Float32Array(ROW * 4 * this.rows.length);
    this.rows.forEach((r, i) => d.set(r, i * ROW * 4));
    const t = new THREE.DataTexture(d, ROW, this.rows.length, THREE.RGBAFormat, THREE.FloatType);
    t.needsUpdate = true;
    return t;
  }
}
/** The colour that stands for "the copy's own". */
export const OWN: RGB = [1, 0, 1];

/** One draw call full of copies. Fill it with `put` between `clear` and `done`. Those put before `shade` is called also cast shadows. */
export class Copies {
  readonly mesh: THREE.Mesh;
  n = 0;
  private near = 0;
  private a: Float32Array;
  private buf: THREE.InstancedInterleavedBuffer;
  private g = new THREE.InstancedBufferGeometry();
  private max: number;
  private shapes: Shapes;
  constructor(shapes: Shapes, kit: THREE.Texture, max: number) {
    this.shapes = shapes;
    this.max = max;
    this.a = new Float32Array(max * F);
    this.buf = new THREE.InstancedInterleavedBuffer(this.a, F, 1);
    this.buf.setUsage(THREE.DynamicDrawUsage);
    this.g.setAttribute('position', new THREE.BufferAttribute(new Int8Array(TRIS * 9), 3));
    ['iA', 'iB', 'iC'].forEach((n, i) => this.g.setAttribute(n, new THREE.InterleavedBufferAttribute(this.buf, 4, 4 * i)));
    this.g.instanceCount = 0;
    const m = propMaterials(kit);
    this.mesh = new THREE.Mesh(this.g, m.draw);
    this.mesh.customDepthMaterial = m.depth;
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = true;
    this.mesh.onBeforeShadow = () => {
      this.g.instanceCount = this.near;
    };
    this.mesh.onAfterShadow = () => {
      this.g.instanceCount = this.n;
    };
  }
  clear() {
    this.n = this.near = 0;
  }
  shade() {
    this.near = this.n;
  }
  put(shape: number, dist: number, x: number, y: number, z: number, yaw: number, sx: number, sy: number, sz: number, tint: number, pitch: number, own: number) {
    const l = this.shapes.all[shape];
    let i = 0;
    while (i < l.length && dist > l[i].to) i++;
    if (i === l.length) return;
    const { at, n } = l[i],
      a = this.a;
    if (this.n + n > this.max) return;
    for (let r = at; r < at + n; r++) {
      let o = this.n++ * F;
      a[o++] = x;
      a[o++] = y;
      a[o++] = z;
      a[o++] = yaw;
      a[o++] = sx;
      a[o++] = sy;
      a[o++] = sz;
      a[o++] = r;
      a[o++] = tint;
      a[o++] = pitch;
      a[o++] = own;
      a[o] = 0;
    }
  }
  done() {
    this.g.instanceCount = this.n;
    this.mesh.visible = this.n > 0;
    this.buf.clearUpdateRanges();
    this.buf.addUpdateRange(0, this.n * F);
    this.buf.needsUpdate = true;
  }
}

const CELL = 64,
  NX = 80; // the map in squares, for finding what is near
/** Everything that stands still: where each one is, filed by square. */
export class Still {
  private list: number[][] = [];
  private cells: (Float32Array | null)[] = [];
  private far = 0;
  private lx = 1e9;
  private lz = 0;
  private lc = 0;
  private ls = 0;
  count = 0;
  private shapes: Shapes;
  constructor(shapes: Shapes) {
    this.shapes = shapes;
  }
  add(shape: number, x: number, y: number, z: number, yaw = 0, sx = 1, sy = sx, sz = sx, tint = 0, pitch = 0) {
    const k = Math.min(NX - 1, Math.max(0, Math.floor((x + 2560) / CELL))) * NX + Math.min(NX - 1, Math.max(0, Math.floor((z + 2560) / CELL)));
    (this.list[k] ??= []).push(shape, x, y, z, yaw, sx, sy, sz, tint, pitch);
    this.count++;
  }
  close() {
    this.cells = Array.from({ length: NX * NX }, (_, i) => (this.list[i] ? Float32Array.from(this.list[i]) : null));
    this.list = [];
    this.far = Math.max(...this.shapes.all.map(l => l[l.length - 1].to));
  }
  /** Picks out what can be seen from here, only when the view has moved enough to matter. `half` is half the angle of view, across. */
  pick(c: Copies, x: number, z: number, dx: number, dz: number, half: number, force = false) {
    if (!force && Math.hypot(x - this.lx, z - this.lz) < 3 && dx * this.lc + dz * this.ls > 0.9986) return;
    this.lx = x;
    this.lz = z;
    this.lc = dx;
    this.ls = dz;
    const R = this.far,
      wide = Math.cos(Math.min(3.1, half + 0.12)),
      SH = 46;
    c.clear();
    const i0 = Math.max(0, Math.floor((x - R + 2560) / CELL)),
      i1 = Math.min(NX - 1, Math.floor((x + R + 2560) / CELL)),
      j0 = Math.max(0, Math.floor((z - R + 2560) / CELL)),
      j1 = Math.min(NX - 1, Math.floor((z + R + 2560) / CELL));
    for (let pass = 0; pass < 2; pass++) {
      // first what is close enough to throw a shadow, in every direction
      for (let i = i0; i <= i1; i++)
        for (let j = j0; j <= j1; j++) {
          const a = this.cells[i * NX + j];
          if (!a) continue;
          const ox = (i + 0.5) * CELL - 2560 - x,
            oz = (j + 0.5) * CELL - 2560 - z,
            d = Math.hypot(ox, oz),
            close = d < SH + 46;
          if (pass ? d > R + 46 : !close) continue;
          if (pass && d > 90 && ox * dx + oz * dz < d * wide - 60) continue;
          for (let k = 0; k < a.length; k += 10) {
            const px = a[k + 1] - x,
              pz = a[k + 3] - z,
              e = Math.hypot(px, pz),
              n = e < SH;
            if (n === (pass === 1)) continue;
            if (pass && px * dx + pz * dz < e * wide - 9) continue;
            c.put(a[k], e, a[k + 1], a[k + 2], a[k + 3], a[k + 4], a[k + 5], a[k + 6], a[k + 7], a[k + 8], a[k + 9], (a[k + 1] * 7.13 + a[k + 3] * 3.7) % 1);
          }
        }
      if (!pass) c.shade();
    }
    c.done();
  }
}
