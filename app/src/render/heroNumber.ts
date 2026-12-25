// The player's own race number on the back of the Miami race kit (models/people/hero-miami, material "number").
// The model carries 40. Any other number is put together from a strip of ready-drawn digits in the same style: three
// rows (shadow, outline, face) of ten 250 x 240 cells, made by tools/hero/digits.py.
import * as THREE from 'three';

const CELL_W = 250;
const CELL_H = 240;
/** How wide each digit, 0 to 9, stands in the line. */
const ADVANCE = [187.7, 119.8, 173.0, 178.2, 186.8, 176.9, 179.5, 159.5, 180.2, 179.5];
const strip = new Image();
let stripReady: Promise<void> | null = null;

function plate(num: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 320;
  const x = c.getContext('2d')!;
  x.fillStyle = 'rgb(48,48,52)';
  x.fillRect(0, 0, 512, 320);
  x.strokeStyle = '#41d6e8';
  x.lineWidth = 4;
  x.strokeRect(11, 11, 490, 298);
  const digits = [...String(num)].map(Number);
  const width = digits.reduce((a, d) => a + ADVANCE[d], 0);
  const k = Math.min(1, 440 / width);
  for (let row = 0; row < 3; row++) {
    let at = 256 - (width * k) / 2;
    for (const d of digits) {
      x.drawImage(strip, d * CELL_W, row * CELL_H, CELL_W, CELL_H, at + ((ADVANCE[d] - CELL_W) * k) / 2, 40, CELL_W * k, CELL_H);
      at += ADVANCE[d] * k;
    }
  }
  return c;
}

/** Writes the number on every plate of this kit under `root`. A kit without a plate is left as it is. */
export function paintHeroNumber(root: THREE.Object3D, num: number): void {
  const n = Math.max(1, Math.min(999, Math.round(num) || 40));
  root.traverse(o => {
    const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
    if (!m || m.name !== 'number' || (m.userData.raceNumber ?? 40) === n) return;
    m.userData.raceNumber = n;
    stripReady ??= new Promise<void>((ok, bad) => {
      strip.onload = () => ok();
      strip.onerror = bad;
      strip.src = '/models/people/hero-miami/digits.png';
    });
    stripReady
      .then(() => {
        if (m.userData.raceNumber !== n) return;
        const t = new THREE.CanvasTexture(plate(n));
        t.colorSpace = THREE.SRGBColorSpace;
        t.flipY = false; // the way a model's own textures lie
        t.anisotropy = m.map?.anisotropy ?? 1;
        m.map?.dispose();
        m.map = t;
        m.needsUpdate = true;
      })
      .catch(() => {});
  });
}
