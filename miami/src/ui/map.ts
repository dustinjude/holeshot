// The round map in the corner. The whole bay is painted once; after that only its position and turn change, which costs nothing.
import { type World } from '../core/world.ts';

const PX = 5;               // metres in one pixel of the painting
const SHOWN = 620;          // metres across the round window

export class MiniMap {
  private art = document.createElement('canvas');
  private dot = document.createElement('u');
  private law = [0, 1, 2].map(() => document.createElement('s'));
  private box: HTMLElement;
  private hx: number;
  private hz: number;

  constructor(box: HTMLElement, w: World) {
    this.box = box;
    const W = Math.round(w.hx * 2 / PX), H = Math.round(w.hz * 2 / PX), c = this.art, g = c.getContext('2d')!;
    this.hx = w.hx; this.hz = w.hz;
    c.width = W; c.height = H;
    const im = g.createImageData(W, H), d = im.data;
    // What the ground is made of (see World.paint): roads stay light, buildings are a shade darker than the ground.
    const ink: Record<number, [number, number, number]> = {
      1: [205, 196, 180], 2: [128, 158, 104], 3: [92, 130, 86], 4: [236, 214, 168], 5: [240, 234, 224], 6: [206, 200, 190], 7: [176, 168, 160],
    };
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const x = (i + .5) * PX - w.hx, z = (j + .5) * PX - w.hz, k = (j * W + i) * 4, sea = w.dist(x, z) > 0;
      const deep = sea ? Math.min(1, w.depth(x, z) / 9) : 0;
      const [r, a, b] = sea ? [42 - 30 * deep, 150 - 78 * deep, 160 - 58 * deep] : ink[w.ground(x, z)] ?? [214, 206, 194];
      d[k] = r; d[k + 1] = a; d[k + 2] = b; d[k + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    g.lineCap = 'round';
    for (const b of w.built.bridges) {
      g.strokeStyle = '#fff8ee'; g.lineWidth = Math.max(1.6, b.w / PX); g.beginPath();
      b.p.forEach(([x, z], i) => (i ? g.lineTo : g.moveTo).call(g, (x + w.hx) / PX, (z + w.hz) / PX));
      g.stroke();
    }
    const me = document.createElement('i');
    box.append(c, this.dot, ...this.law, me);
  }

  /** The way ahead is always up. */
  update(x: number, z: number, yaw: number, aim: { x: number; z: number } | null, law: { x: number; z: number }[] = []) {
    const s = this.box.clientWidth || 92, k = s / SHOWN, cx = s / 2, cy = s * .62, turn = -yaw - Math.PI / 2;
    const c = Math.cos(turn), n = Math.sin(turn), at = (X: number, Z: number) => [cx + k * (c * (X - x) - n * (Z - z)), cy + k * (n * (X - x) + c * (Z - z))];
    const [ox, oy] = at(-this.hx, -this.hz), m = k * PX;
    this.art.style.transform = `matrix(${m * c},${m * n},${-m * n},${m * c},${ox},${oy})`;
    // What is off the edge of the map sits on its rim.
    const pin = (e: HTMLElement, q: { x: number; z: number } | null | undefined) => {
      e.hidden = !q;
      if (!q) return;
      let [px, py] = at(q.x, q.z);
      const r = s / 2 - 7, d = Math.hypot(px - cx, py - s / 2);
      if (d > r) { px = cx + (px - cx) / d * r; py = s / 2 + (py - s / 2) / d * r; }
      e.style.transform = `translate(${px}px,${py}px)`;
    };
    pin(this.dot, aim);
    this.law.forEach((e, i) => pin(e, law[i]));
  }
}
