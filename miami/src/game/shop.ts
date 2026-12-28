// The shed behind his dock: the wall with an outline for every part, what he owns, what one costs, and putting it on. What a part does is in core/parts.ts.
// Tied up at home, with nothing left to say, one tap opens the wall and one more puts a part on. The truth about it is on the strip, off the end of the dock.
import { FRESH, GONE, isOn, put, thou } from '../core/parts.ts';
import { TICK } from '../core/sea.ts';
import { clamp } from '../core/types.ts';
import { hang } from '../gfx/shed/hung.ts';
import { type Bay, type Peg, type Shot, type Wall } from './bay.ts';
import { DOCKS } from './docks.ts';
import { type Play, type Script } from './script.ts';

/** What the wall has room for in the first week. Every sentence was measured (test/parts.ts): the figure in it is what the part does flat out on the strip. */
interface Thing { key: string; name: string; about: string; costs?: number; with?: string[] }
const THINGS: Thing[] = [
  { key: 'wheel-1', name: 'Pitched down', about: 'Quick out of the hole, 1 mph less on top.', costs: 380 },
  { key: 'wheel0', name: 'Standard pitch', about: 'In between, everywhere.', costs: 380 },
  { key: 'wheel1', name: 'Pitched up', about: '1 mph more on top, slow out of the hole.', costs: 380 },
  { key: 'ring', name: 'Wear ring', about: '', costs: 85 },
  { key: 'plate-1', name: 'Short plate', about: '1 mph more on top, hops in a chop.', costs: 340, with: ['plate1'] },
  { key: 'plate0', name: 'Standard plate', about: 'In between.', costs: 340 },
  { key: 'plate1', name: 'Long plate', about: 'Stays down in a chop, 1 mph less on top.', costs: 340, with: ['plate-1'] },
  { key: 'spon-1', name: 'Up', about: 'A touch faster, loose in a tight turn.' },
  { key: 'spon0', name: 'Middle', about: 'In between.' },
  { key: 'spon1', name: 'Down', about: 'Holds a tight turn, 1 mph less on top.' },
];
const LOOSE = 2;                               // a ring this many thousandths over a new one can be changed

// How fast a ring opens, in thousandths of an inch for each second with the throttle open: hardly in deep water, faster where the pump picks up sand, and fast on the beach.
const DEEP = .0035, SHOAL = .055, SAND = 1;

export class Shop {
  private bay: Bay;
  private worn = 0;                            // what the ring has lost since it was last put into the numbers
  private hung: unknown[] = [];                // the save as it was when the parts were last hung on the wall of the shed itself
  private night: Script | null = null;
  constructor(bay: Bay) {
    this.bay = bay;
    bay.docks.there.push(d => { if (d.key === 'home') { this.night?.cut(); this.night = bay.play(s => this.evening(s)); } });
  }

  /** How the wall looks now, with all the outlines or only these. */
  look(only?: string[]): Wall {
    const s = this.bay.save, gap = s.fit.gap ?? FRESH;
    const pegs = THINGS.filter(t => !only || only.includes(t.key)).map((t): Peg => {
      const ring = t.key === 'ring', on = ring ? gap < FRESH + LOOSE : isOn(s.fit, t.key), has = !ring && (!t.costs || s.parts.includes(t.key));
      return { key: t.key, name: t.name, is: on ? 'on' : has ? 'has' : s.cash >= t.costs! ? 'buy' : 'dear', costs: on || has ? undefined : t.costs,
        about: ring ? on ? 'Tight. It opens up as you ride, and sand is the worst.' : `Opened up from ${thou()}": less push, high revs.` : t.about, mark: ring ? `${thou(gap)}"` : undefined };
    });
    return { pegs, line: `$${s.cash}` };
  }
  /** Puts this on the ski. What he does not own yet is paid for from home. False if it is on already or he cannot pay for it. */
  put(key: string): boolean {
    const b = this.bay, s = b.save, t = THINGS.find(q => q.key === key), p = this.look([key]).pegs[0];
    if (!t || !p || p.is === 'on' || p.is === 'dear') return false;
    if (p.is === 'buy') { if (key !== 'ring') s.parts = [...new Set([...s.parts, key, ...t.with ?? []])]; b.pay(-t.costs!, t.name); }
    s.fit = put(s.fit, key); this.worn = 0; b.fit(); b.face.play('ratchet'); b.keep();
    return true;
  }

  /** The wall, with these outlines only or with all of them, until something was put on or he goes. Gives what was put on, '' for nothing. */
  *wall(_s: Script, only?: string[]): Play<string> {
    for (;;) {
      const o = this.bay.face.wall(this.look(only));
      let k: string | null = null;
      try { while ((k = o.answer) === null) yield; } finally { o.shut(); }
      if (!k || this.put(k)) return k;
      yield;
    }
  }
  /** The same as a script of its own. */
  open(only?: string[]) { const me = this; return this.bay.play(function* (s) { yield* me.wall(s, only); }); }

  /** Tied up at home. The story goes first; once it has had nothing to say for a moment the camera comes round, and a sign opens the wall. */
  private *evening(s: Script): Play {
    const b = this.bay, here = () => b.docks.tied?.key === 'home', story = () => b.docks.stay || b.docks.going || b.voice.busy;
    for (let quiet = 0; here(); yield) {
      quiet = story() || b.face.reading ? 0 : quiet + TICK;
      if (quiet < .8) continue;
      quiet = 0;
      b.face.shot(HOME, 2.4);
      let o = b.face.wall({ ...this.look(), shut: true }), open = false;
      try {
        while (here() && !(story() && !open)) {
          const k = o.answer;
          if (k !== null) { if (k) this.put(k); open = !!k; o = b.face.wall({ ...this.look(), shut: !open }); }
          yield;
        }
      } finally { o.shut(); }
      if (here()) b.face.shot(null, 1.2);
    }
  }

  /** The ring wears while the pump works. */
  tick(dt: number) {
    const b = this.bay, m = b.me, f = b.save.fit, gap = f.gap ?? FRESH, own = b.save.parts;
    if (this.hung[0] !== f || this.hung[1] !== own) { this.hung = [f, own]; hang(THINGS.filter(t => t.costs && t.key !== 'ring' && own.includes(t.key) && !isOn(f, t.key)).map(t => t.key)); }
    if (b.docks.tied || m.throttle < .05 || m.air > .1 || gap >= GONE) return;
    const shoal = clamp((1.5 - b.sim.world.depth(m.x, m.z)) / .9, 0, 1);
    this.worn += dt * m.throttle * (DEEP + SHOAL * shoal + SAND * m.sand);
    if (this.worn < .2) return;
    b.save.fit = { ...f, gap: Number(Math.min(GONE, gap + this.worn).toFixed(2)) }; this.worn = 0;
    b.fit(); b.keep();
  }
}

// Low in front of the lift, looking home between its posts: he and his ski on the left, the shed with its lamp on the right.
const D = DOCKS[0], c = Math.cos(D.yaw), z = Math.sin(D.yaw), spot = (out: number, right: number, up: number): [number, number, number] => [D.x + c * out - z * right, up, D.z + z * out + c * right];
export const HOME: Shot = { at: () => spot(4.9, -.75, 1), look: () => spot(-8, -.25, 1.5), fov: 58 };
