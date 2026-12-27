// Builds the solid things along the water: triangles with a place, a normal, a position on their picture (in metres), a colour, and what they are made of.
// Everything is drawn by one material (surface.ts), so a whole piece of the map is one draw call whatever stands in it.
import * as THREE from 'three';

/** The pictures, in the order they lie in the texture array. */
export const LAYERS = ['concrete', 'wood', 'sand', 'grass', 'asphalt', 'rock', 'paving', 'coral'] as const;
export const CONCRETE = 0,
  WOOD = 1,
  SAND = 2,
  GRASS = 3,
  ASPHALT = 4,
  ROCK = 5,
  PAVING = 6,
  CORAL = 7;
/** What the shader adds to the picture. `p` in a look means something else for each. */
export const PLAIN = 0,
  WALL = 1,
  PLANKS = 2,
  SHEET = 3,
  ROAD = 4,
  LAMP = 5,
  SHINY = 6,
  GLASS = 7,
  FASCIA = 8,
  RAILING = 9,
  CLOTH = 10,
  BRAKE = 11;
export type RGB = readonly [number, number, number];
/** A surface: its picture, its colour (how much light it gives back, 0 to 1), a pattern and that pattern's own number (0 to 255). */
export interface Look {
  l: number;
  c: RGB;
  k?: number;
  p?: number;
}
export type P3 = readonly [number, number, number];

export class Kit {
  n = 0;
  m = 0;
  private cap = 256;
  private icap = 512;
  pos = new Float32Array(3 * 256);
  nor = new Int8Array(4 * 256);
  uv = new Float32Array(2 * 256);
  col = new Uint8Array(4 * 256);
  ext = new Uint8Array(4 * 256);
  idx = new Uint32Array(512);
  /** Under a bridge: which way is across, scaled by half the deck's width, how far across this spot is, and how high the deck lies. Left out unless `roof` is set. */
  cov: Float32Array | null = null;
  roof: [number, number, number, number, number] | null = null; // x, z of a spot on the middle line; across x, z over half width; height of the deck
  constructor(covered = false) {
    if (covered) this.cov = new Float32Array(4 * 256);
  }

  private grow() {
    const c = (this.cap *= 2),
      up = <T extends Float32Array | Int8Array | Uint8Array>(a: T, k: number): T => {
        const b = new (a.constructor as new (n: number) => T)(k * c);
        b.set(a as never);
        return b;
      };
    this.pos = up(this.pos, 3);
    this.nor = up(this.nor, 4);
    this.uv = up(this.uv, 2);
    this.col = up(this.col, 4);
    this.ext = up(this.ext, 4);
    if (this.cov) this.cov = up(this.cov, 4);
  }
  /** One corner. `ao` is how open it is to the sky, 0 to 1. */
  v(x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number, w: Look, ao = 1) {
    if (this.n === this.cap) this.grow();
    const i = this.n++;
    this.pos[3 * i] = x;
    this.pos[3 * i + 1] = y;
    this.pos[3 * i + 2] = z;
    const l = 127 / (Math.hypot(nx, ny, nz) || 1);
    this.nor[4 * i] = nx * l;
    this.nor[4 * i + 1] = ny * l;
    this.nor[4 * i + 2] = nz * l;
    this.uv[2 * i] = u;
    this.uv[2 * i + 1] = v;
    for (let k = 0; k < 3; k++) this.col[4 * i + k] = Math.min(255, Math.sqrt(Math.max(0, w.c[k])) * 255 + 0.5); // stored as a square root, so that dark colours keep their steps
    this.col[4 * i + 3] = w.l;
    this.ext[4 * i] = w.k ?? 0;
    this.ext[4 * i + 1] = Math.max(0, Math.min(255, ao * 255));
    this.ext[4 * i + 2] = w.p ?? 0;
    if (this.cov) {
      const r = this.roof;
      this.cov[4 * i] = r ? r[2] : 0;
      this.cov[4 * i + 1] = r ? r[3] : 0;
      this.cov[4 * i + 2] = r ? (x - r[0]) * r[2] + (z - r[1]) * r[3] : 0;
      this.cov[4 * i + 3] = r ? r[4] : -99;
    }
    return i;
  }
  tri(a: number, b: number, c: number) {
    if (this.m + 3 > this.icap) {
      this.icap *= 2;
      const t = new Uint32Array(this.icap);
      t.set(this.idx);
      this.idx = t;
    }
    this.idx[this.m++] = a;
    this.idx[this.m++] = b;
    this.idx[this.m++] = c;
  }
  /** Turns a triangle round if it faces away from its own normal, so nobody has to think about order. */
  face(a: number, b: number, c: number) {
    const p = this.pos,
      q = this.nor,
      ux = p[3 * b] - p[3 * a],
      uy = p[3 * b + 1] - p[3 * a + 1],
      uz = p[3 * b + 2] - p[3 * a + 2],
      vx = p[3 * c] - p[3 * a],
      vy = p[3 * c + 1] - p[3 * a + 1],
      vz = p[3 * c + 2] - p[3 * a + 2];
    const s =
      (uy * vz - uz * vy) * (q[4 * a] + q[4 * b] + q[4 * c]) +
      (uz * vx - ux * vz) * (q[4 * a + 1] + q[4 * b + 1] + q[4 * c + 1]) +
      (ux * vy - uy * vx) * (q[4 * a + 2] + q[4 * b + 2] + q[4 * c + 2]);
    if (s >= 0) this.tri(a, b, c);
    else this.tri(a, c, b);
  }
  quad(a: number, b: number, c: number, d: number) {
    this.face(a, b, c);
    this.face(a, c, d);
  }
  /** A flat four-sided piece from its corners in order. The picture is laid along the first side unless `uv` gives a spot for each corner. */
  flat(a: P3, b: P3, c: P3, d: P3, n: P3, w: Look, ao: number | readonly [number, number, number, number] = 1, uv?: readonly (readonly [number, number])[]) {
    const lu = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
      lv = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]),
      t = uv ?? [
        [0, 0],
        [lu, 0],
        [lu, lv],
        [0, lv],
      ],
      o = typeof ao === 'number' ? [ao, ao, ao, ao] : ao;
    const i = [a, b, c, d].map((p, k) => this.v(p[0], p[1], p[2], n[0], n[1], n[2], t[k][0], t[k][1], w, o[k]));
    this.quad(i[0], i[1], i[2], i[3]);
  }
  /** A box: its middle, half sizes along its own axes, turned by `yaw`. `skip` leaves faces out: any of the letters f b l r t d (front +x, back, left -z, right +z, top, down). */
  box(x: number, y: number, z: number, hx: number, hy: number, hz: number, yaw: number, w: Look, skip = '', top?: Look, aoLow = 1) {
    const C = Math.cos(yaw),
      S = Math.sin(yaw),
      at = (a: number, b: number, c: number): P3 => [x + C * a * hx - S * c * hz, y + b * hy, z + S * a * hx + C * c * hz];
    const side = (k: string, a: P3, b: P3, c: P3, d: P3, n: P3, lk: Look, ao: readonly [number, number, number, number], U: number, V: number, o: number) => {
      if (!skip.includes(k))
        this.flat(a, b, c, d, n, lk, ao, [
          [o, 0],
          [o + U, 0],
          [o + U, V],
          [o, V],
        ]);
    };
    const o = (x * 1.7 + z * 2.3) % 7,
      low = [aoLow, aoLow, 1, 1] as const,
      one = [1, 1, 1, 1] as const,
      dn = [aoLow, aoLow, aoLow, aoLow] as const;
    side('f', at(1, -1, -1), at(1, -1, 1), at(1, 1, 1), at(1, 1, -1), [C, 0, S], w, low, 2 * hz, 2 * hy, o);
    side('b', at(-1, -1, 1), at(-1, -1, -1), at(-1, 1, -1), at(-1, 1, 1), [-C, 0, -S], w, low, 2 * hz, 2 * hy, o);
    side('r', at(-1, -1, 1), at(1, -1, 1), at(1, 1, 1), at(-1, 1, 1), [-S, 0, C], w, low, 2 * hx, 2 * hy, o);
    side('l', at(-1, -1, -1), at(1, -1, -1), at(1, 1, -1), at(-1, 1, -1), [S, 0, -C], w, low, 2 * hx, 2 * hy, o);
    side('t', at(-1, 1, -1), at(1, 1, -1), at(1, 1, 1), at(-1, 1, 1), [0, 1, 0], top ?? w, one, 2 * hx, 2 * hz, o);
    side('d', at(-1, -1, -1), at(1, -1, -1), at(1, -1, 1), at(-1, -1, 1), [0, -1, 0], w, dn, 2 * hx, 2 * hz, o);
  }
  /** A round post from y0 to y1, `r1` at its top, with a flat or pointed head. Rings: heights between, for shading along it. */
  post(
    x: number,
    z: number,
    y0: number,
    y1: number,
    r0: number,
    r1: number,
    sides: number,
    w: Look,
    head: 'flat' | 'cone' | 'none' = 'flat',
    cap: Look = w,
    aoTop = 1,
    mid: number[] = [],
  ) {
    const ys = [y0, ...mid, y1],
      o = this.n;
    for (let j = 0; j < ys.length; j++) {
      const f = (ys[j] - y0) / (y1 - y0),
        r = r0 + (r1 - r0) * f;
      for (let i = 0; i <= sides; i++) {
        const a = (i / sides) * 2 * Math.PI,
          c = Math.cos(a),
          s = Math.sin(a);
        this.v(
          x + c * r,
          ys[j],
          z + s * r,
          c,
          (r0 - r1) / (y1 - y0),
          s,
          (i / sides) * Math.max(0.5, Math.round(2 * Math.PI * r0 * 2) / 2),
          ys[j],
          w,
          j === ys.length - 1 ? aoTop : 1,
        );
      }
    }
    for (let j = 0; j + 1 < ys.length; j++)
      for (let i = 0; i < sides; i++) {
        const a = o + j * (sides + 1) + i;
        this.quad(a, a + 1, a + sides + 2, a + sides + 1);
      }
    if (head === 'none') return;
    const h = head === 'cone' ? r1 * 1.1 : 0,
      R = head === 'cone' ? r1 * 1.12 : r1,
      y = head === 'cone' ? y1 - 0.04 : y1;
    if (head === 'cone') {
      for (let i = 0; i < sides; i++) {
        const a = (i / sides) * 2 * Math.PI,
          b = ((i + 1) / sides) * 2 * Math.PI,
          c = (a + b) / 2,
          p = this.v(x + Math.cos(a) * R, y, z + Math.sin(a) * R, Math.cos(a), 0.9, Math.sin(a), 0, 0, cap),
          q = this.v(x + Math.cos(b) * R, y, z + Math.sin(b) * R, Math.cos(b), 0.9, Math.sin(b), 0.3, 0, cap),
          t = this.v(x, y + h, z, Math.cos(c), 0.9, Math.sin(c), 0.1, 0.3, cap);
        this.face(p, q, t);
      }
      return;
    }
    const c = this.v(x, y, z, 0, 1, 0, 0, 0, cap);
    let last = -1,
      first = -1;
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * 2 * Math.PI,
        k = this.v(x + Math.cos(a) * R, y, z + Math.sin(a) * R, 0, 1, 0, Math.cos(a) * R, Math.sin(a) * R, cap);
      if (last >= 0) this.face(c, last, k);
      else first = k;
      last = k;
    }
    this.face(c, last, first);
  }
  /** A thin square bar between two spots, `r` half its thickness. */
  bar(a: P3, b: P3, r: number, w: Look, sides = 4) {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
      l = d.length();
    d.divideScalar(l || 1);
    const u = new THREE.Vector3(Math.abs(d.y) > 0.9 ? 1 : 0, Math.abs(d.y) > 0.9 ? 0 : 1, 0).cross(d).normalize(),
      v = new THREE.Vector3().crossVectors(d, u),
      o = this.n;
    for (let i = 0; i <= sides; i++) {
      const t = ((i + 0.5) / sides) * 2 * Math.PI,
        c = Math.cos(t),
        s = Math.sin(t),
        nx = u.x * c + v.x * s,
        ny = u.y * c + v.y * s,
        nz = u.z * c + v.z * s;
      this.v(a[0] + nx * r, a[1] + ny * r, a[2] + nz * r, nx, ny, nz, (i / sides) * 0.2, 0, w);
      this.v(b[0] + nx * r, b[1] + ny * r, b[2] + nz * r, nx, ny, nz, (i / sides) * 0.2, l, w);
    }
    for (let i = 0; i < sides; i++) this.quad(o + 2 * i, o + 2 * i + 2, o + 2 * i + 3, o + 2 * i + 1);
  }
  geometry() {
    const g = new THREE.BufferGeometry(),
      n = this.n;
    g.setAttribute('position', new THREE.BufferAttribute(this.pos.slice(0, 3 * n), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(this.nor.slice(0, 4 * n), 4, true));
    g.setAttribute('uv', new THREE.BufferAttribute(this.uv.slice(0, 2 * n), 2));
    g.setAttribute('col', new THREE.BufferAttribute(this.col.slice(0, 4 * n), 4));
    g.setAttribute('ext', new THREE.BufferAttribute(this.ext.slice(0, 4 * n), 4));
    if (this.cov) g.setAttribute('cov', new THREE.BufferAttribute(this.cov.slice(0, 4 * n), 4));
    g.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(this.idx.subarray(0, this.m)) : this.idx.slice(0, this.m), 1));
    g.computeBoundingBox();
    g.computeBoundingSphere();
    return g;
  }
}

/** One kit for each square of the map, so that what is behind the player is not drawn. */
export class Cells {
  static readonly SIZE = 820;
  readonly kits = new Map<number, Kit>();
  readonly covered: boolean;
  constructor(covered = false) {
    this.covered = covered;
  }
  at(x: number, z: number) {
    const k = Math.floor((x + 2460) / Cells.SIZE) * 64 + Math.floor((z + 2460) / Cells.SIZE);
    let c = this.kits.get(k);
    if (!c) this.kits.set(k, (c = new Kit(this.covered)));
    return c;
  }
  get tris() {
    let n = 0;
    for (const k of this.kits.values()) n += k.m / 3;
    return n;
  }
}
