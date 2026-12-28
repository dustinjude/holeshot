// The lettering on boats: one small picture drawn when the game starts. In its upper part is the word on the patrol boats, in its lower part the signs of the number that every
// boat has to carry on its bow. The letters behind the number are ones that are never given out here, so no real boat has it.
import * as THREE from 'three';

/** The signs in the lower part, each in a cell of its own. shade.ts knows their order. */
const SIGNS = '0123456789FLQO';
export const TYPE = { wide: 512, high: 192, signs: 16, low: 64 };

/** Writes something so that it just fills a box. */
function fill(c: CanvasRenderingContext2D, text: string, x: number, y: number, w: number, h: number) {
  c.font = '800 100px "Helvetica Neue", Helvetica, Arial, sans-serif';
  const m = c.measureText(text), wide = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, high = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  c.save();
  c.translate(x, y); c.scale(w / wide, h / high);
  c.fillText(text, m.actualBoundingBoxLeft, m.actualBoundingBoxAscent);
  c.restore();
}
export function lettering() {
  const e = document.createElement('canvas'), c = e.getContext('2d')!, cell = TYPE.wide / TYPE.signs;
  e.width = TYPE.wide; e.height = TYPE.high;
  c.fillStyle = '#000'; c.fillRect(0, 0, e.width, e.height);
  c.fillStyle = '#fff'; c.textBaseline = 'alphabetic';
  fill(c, 'PATROL', 6, 8, TYPE.wide - 12, TYPE.high - TYPE.low - 16);
  [...SIGNS].forEach((s, i) => fill(c, s, i * cell + (s === '1' ? 9 : 4), TYPE.high - TYPE.low + 7, cell - (s === '1' ? 18 : 8), TYPE.low - 14));
  const t = new THREE.CanvasTexture(e);
  t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8;
  return t;
}
