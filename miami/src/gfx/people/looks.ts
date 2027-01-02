// What people have on. The shapes come from public/people/folk.glb (tools/people/people.py says which body wears what); here they get their colours.
// A crowd is dealt out like cards: the body that is seen least so far comes next, so that no two of the same stand side by side while others are left.
import * as THREE from 'three';
import CAST from './cast.json' with { type: 'json' };

/** The things a body is made of, in the order the file numbers them. */
export const KINDS = ['skin', 'hair', 'top', 'trousers', 'shoes', 'cap', 'glasses', 'eyes'] as const;

export interface Dress {
  body: string;
  colours: THREE.Color[]; // one for each of KINDS
  rough: number[];
  print: 0 | 1 | 2; // plain, stripes, flowers
  second: THREE.Color; // the colour of the stripes or flowers
  size: number; // of the print, metres
  all: boolean; // a dress: skirt and top are one piece of cloth
  glasses: boolean;
  wire?: boolean; // glasses to see with, which stay on
  tall: number; // a little more or less than the body was made
}

// The colours of real skin as they are measured, from light to dark. The sun adds the rest.
const SKIN = ['#cdae9a', '#ba977f', '#a07c64', '#7d5c47', '#5a4133', '#40302a'].map((c) => new THREE.Color(c));
const WOMEN = ['w1', 'w2', 'w3', 'w4'],
  MEN = ['m1', 'm2', 'm3', 'm4'];
const HAIR = ['#0c0a09', '#17100c', '#22160f', '#2f1d12', '#4a2f1b', '#7a5532', '#8d8780'];
const TOPS = ['#d9d6ce', '#17191d', '#1f2f4d', '#d9694f', '#2f7f7c', '#e3b341', '#9fc3d8', '#d98aa0', '#5e6b4a', '#a9a3c9', '#b5342f', '#ddd1b4', '#3f74a8', '#d6d6d4'];
const TROUSERS = ['#33465f', '#5f7b99', '#1b1f26', '#b7a27d', '#dcd8cd', '#46505c', '#6e6048'];
const DRESSES = ['#c8472f', '#1f3f6d', '#e8c24a', '#e7e2d6', '#157a72', '#1a1a1e', '#d4708d'];
const SHOES = ['#e4e2dd', '#1c1c1e', '#8a5f3d', '#c9bfae', '#39455a'];
const STONE = ['#8c8f90', '#b8b2a4', '#2f3c4e', '#55604f', '#7a3f33'];
const ROUGH = [0.52, 0.62, 0.86, 0.88, 0.6, 0.85, 0.14, 0.12];

const set = (hex: string) => new THREE.Color(hex);
/** A number from 0 to 1 that is always the same for the same two. */
export const pick = (seed: number, k: number) => {
  const h = Math.sin(seed * 91.17 + k * 47.93 + 1.7) * 43758.5453;
  return h - Math.floor(h);
};
const skinTone = (k: number) => {
  const x = Math.min(0.999, Math.max(0, k)) * (SKIN.length - 1),
    i = Math.floor(x);
  return SKIN[i].clone().lerp(SKIN[i + 1], x - i);
};
const from = <T,>(list: readonly T[], x: number) => list[Math.min(list.length - 1, Math.floor(x * list.length))];

const plain = (body: string, skin: number, hair: string, top: string, trousers: string, shoes: string): Dress => ({
  body,
  colours: [skinTone(skin), set(hair), set(top), set(trousers), set(shoes), set('#1d2530'), set('#0b0b0d'), set('#0f0b09')],
  rough: [...ROUGH],
  print: 0,
  second: set(top),
  size: 0.05,
  all: false,
  glasses: false,
  tall: 1,
});

/** `least` picks the body that is seen least of those it is given. `seed` 0 to 1. */
function guest(seed: number, least: (of: string[]) => string): Dress {
  const r = (k: number) => pick(seed, k),
    body = least(r(0) < 0.5 ? WOMEN : MEN),
    woman = body[0] === 'w',
    old = body === 'm3' || body === 'w3';
  const d = plain(body, 0.08 + 0.86 * r(1), from(HAIR, old && r(2) > 0.55 ? 0.99 : r(2) * 0.84), from(TOPS, r(3)), from(TROUSERS, r(4)), from(SHOES, r(5)));
  d.tall = 0.97 + 0.06 * r(6);
  d.glasses = r(7) < 0.62;
  if (body === 'w2' && r(8) < 0.75) {
    d.all = true;
    d.colours[2] = set(from(DRESSES, r(3)));
    d.colours[3] = d.colours[2];
  }
  const p = r(9);
  if (p > (body === 'w2' || body === 'm2' || body === 'm4' ? 0.42 : 0.86)) d.print = 2;
  else if (p < (woman ? 0.14 : 0.2) && !d.all) d.print = 1;
  if (d.print) {
    const light = d.colours[2].r + d.colours[2].g + d.colours[2].b > 1.1;
    d.second = set(light ? from(['#1f3f6d', '#c8472f', '#157a72', '#d4708d'], r(10)) : from(['#f0ece2', '#e8c24a', '#e39a7c', '#8fc2c4'], r(10)));
    d.size = d.print === 1 ? 0.03 + 0.05 * r(11) : 0.06 + 0.04 * r(11);
  }
  return d;
}

/** Work trousers and a plain shirt. */
function worker(seed: number, body?: string): Dress {
  const r = (k: number) => pick(seed, k);
  const trousers = from(['#4a4336', '#2d3138', '#59503f', '#3a4250'], r(4));
  const d = plain(body ?? (r(0) < 0.62 ? 'h1' : 'h2'), 0.15 + 0.7 * r(1), from(HAIR, r(2) * 0.6), from(STONE, r(3)), trousers, '#2a211b');
  d.tall = 0.98 + 0.04 * r(6);
  return d;
}

/** A plain grey-blue shirt, dark trousers and a cap: nothing on it says anything. */
function patrol(seed: number): Dress {
  const d = plain('p1', 0.2 + 0.6 * pick(seed, 1), HAIR[1], '#6d7f90', '#1d222b', '#141416');
  d.colours[5] = set('#1b2430');
  d.tall = 0.98 + 0.04 * pick(seed, 6);
  return d;
}

/** The four people of the story, with the faces Dustin picked. Their heads and the picture of their faces come from tools/people (likeness.py, cast.py), which reads the same colours. */
function cast(name: keyof typeof CAST): Dress {
  const c = CAST[name],
    d = plain(name, 0, c.hair, c.top, c.trousers, c.shoes),
    wire = name === 'philomene'; // her glasses and earrings are gold, and what the others have a cap for is the blouse under her cardigan
  d.colours[0] = set(c.skin);
  d.colours[5] = set(wire ? c.inner : c.gold);
  d.colours[6] = set(c.gold);
  d.rough[5] = wire ? ROUGH[2] : 0.3;
  d.rough[6] = 0.3;
  d.glasses = d.wire = wire;
  return d;
}

export function dressed(look: string, seed: number, least: (of: string[]) => string): Dress {
  if (look in CAST) return cast(look as keyof typeof CAST);
  if (look === 'worker') return worker(seed);
  if (look === 'patrol') return patrol(seed);
  return guest(seed, least);
}
