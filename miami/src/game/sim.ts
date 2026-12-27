// Everything on the bay that moves, without a picture: the water, the skis, the boats, the people. The tests and the riding bots run this in Node;
// app.ts puts the picture on top of it.
import { bump, type Float } from '../core/bump.ts';
import { Ski } from '../core/craft.ts';
import { Helm } from '../core/helm.ts';
import { Sea, TICK } from '../core/sea.ts';
import { Traffic } from '../core/traffic.ts';
import { type Band, type Boat, type Controls, type Person } from '../core/types.ts';
import { type World } from '../core/world.ts';
import { HOURS } from '../gfx/hours.ts';
import { type Shock, type SkiView } from '../gfx/stage.ts';

/** Whoever steers a ski that is not the player's. */
export type Mind = (s: Ski, dt: number) => Controls;
/** Another rider. `off` is off the water altogether: its place in the lists is kept, because trails, spray and sounds go by it, and the next one to come gets it. */
export interface Rival { ski: Ski; mind: Mind; rest: boolean; off: boolean }
const AWAY = 3e4;                             // where skis are put that are off the water: too far for anybody to see, hear or feel

export class Sim {
  world!: World;
  sea!: Sea;
  traffic!: Traffic;
  me!: Ski;
  readonly rivals: Rival[] = [];
  /** Everything there is to draw of the skis, the player first, then the rivals in their order. */
  readonly skis: SkiView[] = [];
  readonly helms: Helm[] = [];
  readonly people: Person[] = [];
  /** Colours round posts: see game/gaps.ts. */
  readonly bands: Band[] = [];
  /** What has happened to the skis since the last picture. */
  readonly shocks: Shock[] = [];
  floats: Float[] = [];
  controls: Controls = { steer: 0, throttle: 0, brake: 0, weight: 0 };
  t = 0;

  /** The water and the player's ski. The world has to be there already. */
  begin(world: World, sea: Sea) {
    this.world = world; this.sea = sea; this.traffic = new Traffic(sea, world);
    this.me = new Ski(sea, world); this.me.place(-900, 700, 3.3);
    this.skis.push({ craft: this.me, look: 0, me: true });
  }

  /** Another rider on the water. */
  rival(x: number, z: number, yaw: number, speed: number, look: number, mind: Mind, cls = 'stock') {
    // A place that is free is used again, best one that looked the same: painting a new ski and its rider takes a moment.
    const free = this.rivals.filter(r => r.off), at = free.find(r => this.skis[1 + this.rivals.indexOf(r)].look === look) ?? free[0];
    const r = at ?? { ski: new Ski(this.sea, this.world, cls), mind, rest: false, off: false }, i = at ? this.rivals.indexOf(at) : this.rivals.push(r) - 1;
    if (at) { const s = r.ski, n = new Ski(this.sea, this.world, cls); s.class = n.class; s.feel = n.feel; s.two = 0; r.mind = mind; r.rest = r.off = false; }
    r.ski.place(x, z, yaw, speed);
    if (at) { const v = this.skis[i + 1]; v.look = look; v.back = v.ghost = v.does = v.point = undefined; } else this.skis.push({ craft: r.ski, look, me: false });
    return r.ski;
  }
  /** Takes a rider off the water. */
  gone(ski: Ski) { const r = this.rivals.find(q => q.ski === ski); if (!r) return; ski.place(AWAY, AWAY, 0); r.rest = r.off = true; }
  /** Puts a rider to sleep where it is, or wakes it: nobody needs to ride when the player is a kilometre away. */
  rest(ski: Ski, on: boolean) { const r = this.rivals.find(q => q.ski === ski); if (r) r.rest = on || r.off; }
  /** How a ski is drawn: whose colours, who sits behind, whether it is only a memory. */
  viewOf(ski: Ski) { return this.skis.find(s => s.craft === ski); }

  /** A boat that somebody steers. */
  boat(kind: string, x: number, z: number, yaw: number, speed = 0) { const h = new Helm(kind, x, z, yaw, speed); this.helm(h); return h; }
  helm(h: Helm) { this.helms.push(h); if (!this.traffic.boats.includes(h.b)) this.traffic.boats.push(h.b); if (!this.sea.wakes.tracks.includes(h.track)) this.sea.wakes.tracks.push(h.track); }
  /** Takes it off the water, and its wake with it. */
  sink(h: Helm) { for (const [l, o] of [[this.helms, h], [this.traffic.boats, h.b], [this.sea.wakes.tracks, h.track]] as [unknown[], unknown][]) { const i = l.indexOf(o); if (i >= 0) l.splice(i, 1); } }

  /** Somebody on a deck, on a dock or in the water. */
  person(p: Omit<Person, 'since'>) { const q: Person = { ...p, since: this.t }; this.people.push(q); return q; }
  leave(p: Person) { const i = this.people.indexOf(p); if (i >= 0) this.people.splice(i, 1); }
  pose(p: Person, pose: Person['pose']) { if (p.pose !== pose) { p.pose = pose; p.since = this.t; } }

  get boats(): Boat[] { return this.traffic.boats; }
  /** The water that goes with a time of day. app.ts turns the light as well. */
  hour(name: string) { const h = HOURS[name]; if (h) { this.sea.chop = h.chop; this.sea.surge = h.surge; } }

  /** One tick of everything that is simulated. */
  tick() {
    const m = this.me, l = Math.max(1, Math.hypot(m.vx, m.vz)), out = this.rivals.filter(r => !r.rest), all = [m, ...out.map(r => r.ski)];
    this.sea.step(m.x + m.vx / l * 14, m.z + m.vz / l * 14, all.map(s => s.press()));
    for (const s of all) s.hits.length = 0;
    this.traffic.riders = all.slice(1);
    this.traffic.tick(TICK, m.x, m.z);
    for (const h of this.helms) h.tick(TICK, this.sea, this.world);
    m.tick(TICK, this.controls);
    for (const r of out) r.ski.tick(TICK, r.mind(r.ski, TICK));
    bump(all.filter((_, i) => !i || !this.skis[1 + this.rivals.indexOf(out[i - 1])].ghost), this.traffic.boats, this.floats);
    for (const s of all) {
      if (!s.hits.length) continue;
      const i = s === m ? 0 : 1 + this.rivals.findIndex(r => r.ski === s);
      for (const h of s.hits) if (this.shocks.length < 64) this.shocks.push({ ...h, ski: i });
    }
    this.t += TICK;
  }
}
