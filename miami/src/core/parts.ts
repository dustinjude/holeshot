// The garage as one function: what is bolted on, and in what state, gives the numbers the craft reads. The craft reads them at every step, so a change is felt at once.
// Every number was measured on the strip and in races with the game's own physics before it was written down here (docs/BUILD.md says how).
import { CLASS, FEELS, type Class, type Feel } from './craft.ts';

/** What is on a ski now. Whatever is left out is as it came. */
export interface Fit {
  wheel?: -1 | 0 | 1;                         // impeller pitch: a step down, as it came, a step up
  gap?: number;                               // wear ring clearance, thousandths of an inch: 12 fresh, 36 gone
  grate?: 0 | 1;                              // scoop grate
  plate?: -1 | 0 | 1;                         // ride plate: short, standard, long
  spon?: -1 | 0 | 1;                          // sponsons: up, standard, down
  bars?: 0 | 1;                               // quick steering
  file?: 0 | 1 | 2;                           // engine file: as it came, race, hot
  pipe?: 0 | 1; cool?: 0 | 1; blow?: 0 | 1; light?: 0 | 1; trued?: 0 | 1;
}
/** What a part does to the numbers. Everything is a factor, except `hook` (seconds). */
export interface Turn { a0?: number; vj?: number; c2?: number; mu?: number; hook?: number; feel?: Partial<Record<keyof Feel, number>> }
export const PARTS: Record<string, Turn> = {
  wheelDown: { a0: 1.15, vj: .848 },
  wheelUp: { a0: .89, vj: 1.21 },
  grate: { hook: .2, c2: 1.03 },
  plateShort: { c2: .965, feel: { stick: .85, soft: .8, stiff: 1.07, trim: 1.35 } },
  plateLong: { c2: 1.045, feel: { stick: 1.3, soft: 1.6, stiff: .86, trim: .6 } },
  sponUp: { c2: .98, feel: { power: 1.3 } },
  sponDown: { c2: 1.04, feel: { power: .7 } },
  bars: { feel: { bars: 1.35, hull: 1.1, noz: 1.1, steady: .8 } },
  race: { a0: 1.08, vj: 1.015 },
  hot: { a0: 1.12, vj: 1.03 },
  pipe: { a0: .99, vj: 1.05 },
  cool: { a0: 1.06 },
  trued: { c2: .93, mu: 1.05 },
  blow: { a0: 1.07, vj: 1.075 },
  light: { a0: 1.04, c2: .97, feel: { soft: .8, stick: .85 } },
};
const names = (f: Fit) => [
  f.wheel === -1 && 'wheelDown', f.wheel === 1 && 'wheelUp', f.grate && 'grate', f.plate === -1 && 'plateShort', f.plate === 1 && 'plateLong',
  f.spon === -1 && 'sponUp', f.spon === 1 && 'sponDown', f.bars && 'bars', f.file === 1 && 'race', f.file === 2 && 'hot', f.pipe && 'pipe', f.cool && 'cool',
  f.blow && 'blow', f.light && 'light', f.trued && 'trued',
].filter(Boolean) as string[];

export const FRESH = 12, GONE = 36;            // clearance of a new wear ring and of one that is finished
/** How far gone a ring is: 0 fresh, 1 finished. */
export const wear = (gap = FRESH) => Math.max(0, gap - FRESH) / (GONE - FRESH);

export function build(fit: Fit, base: Class = CLASS.stock, plain: Feel = FEELS.race as Feel): { class: Class; feel: Feel } {
  const c = { ...base }, f = { ...plain } as Record<string, number>;
  for (const n of names(fit)) {
    const p = PARTS[n];
    c.a0 *= p.a0 ?? 1; c.vj *= p.vj ?? 1; c.c2 *= p.c2 ?? 1; c.mu *= p.mu ?? 1;
    if (p.hook) c.hook = p.hook;
    for (const [k, v] of Object.entries(p.feel ?? {})) f[k] *= v!;
  }
  // A worn ring leaks: a lot of the push at low speed, about half of that share flat out. The engine runs away from the pump.
  const w = wear(fit.gap) * .22;
  c.vj = 38 / (1 - (1 - 38 / c.vj) * (1 - .5 * w) / (1 - w)); c.a0 *= 1 - w; c.slip = wear(fit.gap);
  return { class: c, feel: f as unknown as Feel };
}
