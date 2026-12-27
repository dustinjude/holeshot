// Puts the world, the water, the skis and the picture together and keeps them moving. The page (main.ts) and the test page (lab/) both start here.
import * as THREE from 'three';
import { World, type Read } from '../core/world.ts';
import { Sea, TICK } from '../core/sea.ts';
import { Ski } from '../core/craft.ts';
import { bump, type Float } from '../core/bump.ts';
import { Traffic } from '../core/traffic.ts';
import { type Controls } from '../core/types.ts';
import { Stage, type Part, type View } from '../gfx/stage.ts';
import { HOURS } from '../gfx/hours.ts';
import { files } from '../gfx/common.ts';
import { Chase } from './camera.ts';

/** Fetches a file of the world folder and unpacks it. The .bin files are bare deflate. */
export const readFrom = (base: string): Read => async n => { const r = await fetch(base + 'world/' + n); if (!r.ok) throw new Error(`${n}: ${r.status}`); if (!n.endsWith('.bin')) return r.arrayBuffer(); return new Response(r.body!.pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer(); };
export type Make = (sea: Sea, world: World) => Part;
/** Whoever steers a ski that is not the player's. */
export type Mind = (s: Ski, dt: number) => Controls;

export class App {
  world!: World; sea!: Sea; stage!: Stage; me!: Ski; rivals: { ski: Ski; mind: Mind; rest?: boolean }[] = []; traffic!: Traffic; floats: Float[] = []; chase = new Chase(); controls: Controls = { steer: 0, throttle: 0, brake: 0, weight: 0 }; view!: View; t = 0;
  static async start(canvas: HTMLCanvasElement, w: number, h: number, parts: Make[], o: { dpr?: number; hour?: string; base?: string; density?: number; samples?: number; progress?: (k: number) => void } = {}) {
    let got = 0; const step = () => o.progress?.(++got / (parts.length + 2)); // how far the loading is, 0 to 1
    const a = new App(), base = files.base = o.base ?? './'; const [world, wasm] = await Promise.all([World.load(readFrom(base)), fetch(base + 'sea.wasm').then(r => r.arrayBuffer())]); step(); a.world = world; a.sea = await Sea.load(wasm, world); a.traffic = new Traffic(a.sea, world); a.stage = new Stage(canvas, world, w, h, o); if (o.density) a.stage.density = o.density; const hour = HOURS[o.hour ?? 'gold'] ?? HOURS.gold;
    a.me = new Ski(a.sea, world); a.me.place(-900, 700, 3.3); a.view = { t: 0, dt: TICK, frame: 0, cam: a.stage.cam, x: 0, z: 0, sea: a.sea, world, skis: [{ craft: a.me, look: 0, me: true }], boats: a.traffic.boats, shocks: [], stage: a.stage, hour }; a.stage.light(hour); a.sea.chop = hour.chop; a.sea.surge = hour.surge; for (const p of parts) a.stage.add(p(a.sea, world)); step(); await Promise.all(a.stage.parts.map(p => Promise.resolve(p.ready).then(step))); return a;
  }
  hour(name: string) { const h = HOURS[name]; if (!h) return; this.view.hour = h; this.stage.light(h); this.sea.chop = h.chop; this.sea.surge = h.surge; }
  /** Another rider on the water. */
  rival(x: number, z: number, yaw: number, speed: number, look: number, mind: Mind, cls = 'stock') { const ski = new Ski(this.sea, this.world, cls); ski.place(x, z, yaw, speed); this.rivals.push({ ski, mind }); this.view.skis.push({ craft: ski, look, me: false }); return ski; }
  /** Puts a rider to sleep where it is, or wakes it: nobody needs to ride when the player is a kilometre away. */
  rest(ski: Ski, on: boolean) { const r = this.rivals.find(q => q.ski === ski); if (r) r.rest = on; }
  /** One tick of everything that is simulated. */
  tick() {
    const m = this.me, l = Math.max(1, Math.hypot(m.vx, m.vz)), out = this.rivals.filter(r => !r.rest), all = [m, ...out.map(r => r.ski)]; this.sea.step(m.x + m.vx / l * 14, m.z + m.vz / l * 14, all.map(s => s.press())); for (const s of all) s.hits.length = 0;
    this.traffic.riders = all.slice(1); this.traffic.tick(TICK, m.x, m.z);
    m.tick(TICK, this.controls); for (const r of out) r.ski.tick(TICK, r.mind(r.ski, TICK)); bump(all, this.traffic.boats, this.floats); all.forEach(s => { for (const h of s.hits) if (this.view.shocks.length < 64) this.view.shocks.push({ ...h, ski: s === m ? 0 : 1 + this.rivals.findIndex(r => r.ski === s) }); }); this.t += TICK;
  }
  /** Draws the state as it is now, `dt` after the last picture. */
  draw(dt: number) { const v = this.view, m = this.me; this.chase.update(this.stage.cam, m, dt, this.sea); v.t = this.t; v.dt = dt; v.frame++; v.x = m.x; v.z = m.z; this.stage.speed = Math.min(1, Math.max(0, (m.speed - 22) / 18)); this.stage.draw(v); v.shocks.length = 0; }
}
export { THREE };
