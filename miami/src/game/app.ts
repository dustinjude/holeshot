// Puts the picture on top of the simulation (sim.ts) and keeps the two together. The page (main.ts) and the test pages (lab/) both start here.
import * as THREE from 'three';
import { World, type Read } from '../core/world.ts';
import { Sea, TICK } from '../core/sea.ts';
import { Stage, type Part, type View } from '../gfx/stage.ts';
import { HOURS } from '../gfx/hours.ts';
import { files } from '../gfx/common.ts';
import { Chase } from './camera.ts';
import { Sim } from './sim.ts';
export { type Mind } from './sim.ts';

/** Fetches a file of the world folder and unpacks it. The .bin files are bare deflate. */
export const readFrom = (base: string): Read => async n => {
  const r = await fetch(base + 'world/' + n);
  if (!r.ok) throw new Error(`${n}: ${r.status}`);
  if (!n.endsWith('.bin')) return r.arrayBuffer();
  return new Response(r.body!.pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
};
export type Make = (sea: Sea, world: World) => Part;
export interface Options { dpr?: number; hour?: string; base?: string; density?: number; samples?: number; progress?: (k: number) => void }

export class App extends Sim {
  stage!: Stage;
  view!: View;
  readonly chase = new Chase();

  static async start(canvas: HTMLCanvasElement, w: number, h: number, parts: Make[], o: Options = {}) {
    let got = 0;
    const step = () => o.progress?.(++got / (parts.length + 2)); // how far the loading is, 0 to 1
    const a = new App(), base = files.base = o.base ?? './';
    const [world, wasm] = await Promise.all([World.load(readFrom(base)), fetch(base + 'sea.wasm').then(r => r.arrayBuffer())]);
    step();
    a.begin(world, await Sea.load(wasm, world));
    a.stage = new Stage(canvas, world, w, h, o);
    if (o.density) a.stage.density = o.density;
    const hour = HOURS[o.hour ?? 'gold'] ?? HOURS.gold;
    a.view = { t: 0, dt: TICK, frame: 0, cam: a.stage.cam, x: 0, z: 0, sea: a.sea, world, skis: a.skis, boats: a.traffic.boats, people: a.people, bands: a.bands, shocks: a.shocks, stage: a.stage, hour };
    a.stage.light(hour); a.sea.chop = hour.chop; a.sea.surge = hour.surge;
    for (const p of parts) a.stage.add(p(a.sea, world));
    step();
    await Promise.all(a.stage.parts.map(p => Promise.resolve(p.ready).then(step)));
    return a;
  }
  /** Turns the light, and the water that goes with it. */
  override hour(name: string) { const h = HOURS[name]; if (!h) return; super.hour(name); this.view.hour = h; this.stage.light(h); }

  /** Draws the state as it is now, `dt` after the last picture. */
  draw(dt: number) {
    const v = this.view, m = this.me;
    this.chase.update(this.stage.cam, m, dt, this.sea);
    v.t = this.t; v.dt = dt; v.frame++; v.x = m.x; v.z = m.z;
    this.stage.speed = Math.min(1, Math.max(0, (m.speed - 22) / 18));
    this.stage.draw(v);
    this.shocks.length = 0;
  }
}
export { THREE };
