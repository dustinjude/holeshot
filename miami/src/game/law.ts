// Trouble with the patrol, as the rider meets it: what is said, what it costs and what is remembered. patrol.ts moves the boats and keeps the score.
import { type Boat, MPH } from '../core/types.ts';
import { type Board, type Bay, type Noise } from './bay.ts';
import { before, GAPS, gapOf, through, type Gap } from './gaps.ts';
import { clock } from './lap.ts';
import { type Hunter, type Lair, Patrol, type Side, TOLD, type Word } from './patrol.ts';

/** What Linwood's boat does, mph, by what is in its pump. */
const PUMP = { sick: 62, new: 75, old: 60 };
const LATE = 120;                            // he got away through a gap if he was in it so many seconds before they lost him
const TWICE = 2;                             // so often through the same one, and Linwood lies in it the next time
const FROM: Record<Side, string> = { left: 'From the left', right: 'From the right', ahead: 'Ahead', behind: 'Behind you' };

type Spot = [x: number, z: number, yaw: number];
/**
 * How the grey boat lies in each gap, by the side Forty comes from: beside the bridge, across the way, so that about five metres are left for a ski to go through straight, and
 * seven at the eighth, which is wider (measured with the posts, the walls, the docks and the boats at anchor: test/gap.ts). He lies in none of the others: the port bridge is far
 * too wide for that, and at the fourth gap and the marina bridge the boats that are moored there leave no room beside him.
 */
const LIES: Record<string, { north: Spot; south: Spot }> = {
  one: { north: [-419.3, -872.3, -.05], south: [-419.6, -858.2, -.05] },
  two: { north: [-375.5, -874.7, 3.09], south: [-374.7, -860.2, 3.09] },
  three: { north: [-218.7, -884.4, -.05], south: [-228.9, -868.3, -.05] },
  five: { north: [-23.3, -894.5, -.05], south: [-31.6, -878.6, -.05] },
  six: { north: [17.9, -895.2, 3.09], south: [28.6, -881.7, 3.09] },
  seven: { north: [165.5, -902.9, -.06], south: [164.8, -888.8, -.06] },
  eight: { north: [320.3, -911, -.05], south: [321, -897.5, -.05] },
};

export class Law {
  readonly patrol: Patrol;
  private bay: Bay;
  private blind = false; private afar = false; private waits = false;     // what Linwood has said already in this chase
  private opening: string[] | null = null;                // what is said first this time
  private howl: Noise | null = null;
  private was = { x: 0, z: 0 };
  private gap = { key: '', at: -1e9 };                    // the gap he last went through, and when
  /** How the last one ended: he got away, they had him, or he stopped when he was told to. '' before the first. */
  last: '' | 'away' | 'caught' | 'stopped' = '';
  /** What is in Linwood's boat, by what Forty did for him on Thursday (deed 'ring'): the sick pump (62 mph), a new ring (75), or the old one cleaned up and called new (60). */
  get pump(): 'sick' | 'new' | 'old' { const r = this.bay.deed('ring'); return r === 'new' || r === 'old' ? r : 'sick'; }
  /** Forty told him to his face that the bad pump was meant for him (deed 'blanket', Saturday): he never speaks to him on the water again, and only the blue lights come. */
  private get silent() { return this.bay.deed('blanket') === 'slow'; }

  constructor(bay: Bay) {
    const { me, sea, world, traffic } = bay.sim;
    this.bay = bay;
    this.patrol = new Patrol({ me, sea, world, boats: traffic.boats, take: b => this.take(b) });
    this.patrol.knows = () => GAPS.filter(g => this.learned(g)).map(g => this.lair(g));
  }
  get on() { return this.patrol.on; }
  /** A patrol boat takes up the chase: it leaves the ordinary traffic, or whoever steers it in the story lets go of the wheel. */
  private take(b: Boat) {
    const { traffic, helms } = this.bay.sim, i = helms.findIndex(h => h.b === b);
    if (i < 0) return traffic.take(b);
    helms.splice(i, 1);
    return true;
  }
  /** The patrol comes for him without a reason: from the menu, or from the story, which can say where the first boat comes from, what is said first, and that Linwood is alone. */
  start(o: { from?: { x: number; z: number; yaw?: number }; say?: string[]; alone?: boolean } = {}) {
    if (this.on) return;
    this.opening = o.say ?? ['wait']; this.patrol.pump = PUMP[this.pump] * MPH;
    this.patrol.start({ from: o.from, alone: o.alone });
  }
  end() { this.patrol.end(); this.blind = this.afar = false; this.opening = null; this.quiet(); }
  private quiet() { this.howl?.stop(); this.howl = null; }
  private say(keys: string[], must = false) { return !this.silent && this.bay.voice.say(keys, must); }

  // ---- the gaps he knows ----
  /** Has Forty got away through this one so often that Linwood lies in it the next time? */
  learned(g: Gap) { return g.key in LIES && (this.bay.save.outs[g.key] ?? 0) >= TWICE; }
  /** This gap as he lies in it for somebody who comes from where Forty is now. */
  private lair(g: Gap): Lair {
    const m = this.bay.me, { tx, tz } = before(g, m.x, m.z), [x, z, yaw] = LIES[g.key][tz > 0 ? 'north' : 'south'];
    return { key: g.key, x, z, yaw, tx, tz };
  }
  /** Linwood lies in this gap now, with his lights off. False if that cannot be: Forty is too near and would see him come there. */
  lie(key: string) {
    const g = gapOf(key);
    this.patrol.pump = PUMP[this.pump] * MPH;
    return !!g && key in LIES && this.patrol.lie(this.lair(g));
  }

  tick(dt: number) {
    const b = this.bay, p = this.patrol, m = b.me;
    const quiet = b.racing.on || !b.riding || b.racing.lap.on || b.face.reading || b.docks.tied !== null || b.week.quiet || b.acts.quiet;
    p.pump = PUMP[this.pump] * MPH;
    for (const w of p.tick(dt, quiet)) this.heard(w);
    this.cry(p.grey);
    if (p.on) this.passes();
    this.was.x = m.x; this.was.z = m.z;
    if (!p.on) { this.blind = this.afar = false; return; }
    const near = p.hunters.reduce((a, q) => Math.min(a, q.far), 1e9);
    // What he says while it goes on: that he cannot see you, that he can again, that you should take it easy.
    if (p.ends.how === 'sight' && p.ends.left < 4.6 && !this.blind) this.blind = this.say(['sight']);
    if (!p.ends.how && near < 110 && (this.blind || this.afar) && p.time > TOLD + 2 && this.say(['there'])) this.blind = this.afar = false;
    if (near > 200) this.afar = true;
    if (p.grip > .55) this.say(['easy']);
  }
  /** Notes the gap he goes through, or close by outside its posts. */
  private passes() {
    const { x, z } = this.was, m = this.bay.me;
    if (Math.hypot(m.x - x, m.z - z) > 12) return;                       // he was put somewhere else
    for (const g of GAPS) {
      const wide = g.wide ?? 14;
      if (Math.abs(m.x - g.a[0]) > wide + 30 || Math.abs(m.z - g.a[1]) > wide + 30) continue;
      const q = before(g, x, z);
      if (through(q, x, z, m.x, m.z, wide) >= 0) this.gap = { key: g.key, at: this.bay.t };
    }
  }
  /** The bad pump of the grey boat howls, the louder the harder it runs: going easy, it sounds as if it were farther off. */
  private cry(q: Hunter | null) {
    if (!q || this.pump !== 'sick') { this.quiet(); return; }
    const m = this.bay.me, b = q.b;
    this.howl ??= this.bay.face.play('howl', () => {
      const k = 1 + 3 * (1 - Math.min(1, b.speed / q.top));
      return { x: m.x + (b.x - m.x) * k, z: m.z + (b.z - m.z) * k };
    });
  }

  private heard(w: Word) {
    const { face, racing, save } = this.bay, p = this.patrol, secs = (t: number) => clock(t).slice(0, -3);
    if (w.kind === 'told') {
      const first = this.opening ?? ['close', 'saw'];
      racing.lap.reset();
      face.say('Patrol', p.may ? 'Stop, or get out of his sight' : 'Get out of his sight', 2.8);
      this.say(first, true); this.waits = first.includes('wait'); this.opening = null; this.gap.at = -1e9;
    }
    if (w.kind === 'spot') {
      racing.lap.reset();
      face.say('Patrol', 'Past him, or turn round', 2.8); this.say(['l-spot'], true);
      this.waits = true; save.outs[w.key] = 0; this.bay.keep();          // and he begins to count again
    }
    if (w.kind === 'more') { face.say('One more', FROM[w.from], 1.8); if (w.n === 2) this.say(['two']); }
    if (w.kind === 'wait' && !this.waits) this.waits = this.say(['wait']);
    if (w.kind === 'hit') this.say(['county']);
    if (w.kind === 'lost') {
      this.last = 'away'; save.lost++;
      const twice = this.learns();
      this.bay.keep();
      for (const [f, l, at] of [[784, .3, 0], [988, .3, .13], [1319, .5, .26]]) face.note(f, l, 1, at);
      face.say(p.count > 1 ? 'Lost them' : 'Lost him', `After ${secs(w.time)}`, 3.4); this.say(twice ? ['l-twice'] : ['home', 'small'], true);
    }
    if (w.kind === 'stopped') { this.last = 'stopped'; face.say('Only a word', 'Nothing taken', 3); this.say(['l-stopped'], true); }
    if (w.kind === 'caught') {
      this.last = 'caught';
      // What he has on him is gone; what is at home stays his.
      const had = save.carry; save.carry = 0; this.bay.held = 2.4; this.bay.keep();
      face.note(196, .5, 1.2); face.say('Caught', had ? `They kept your $${had}` : `You held out for ${secs(w.time)}`, 3.4); this.say(['hard', 'breathe'], true);
    }
  }
  /** He got away. If that was through a gap, Linwood notes which one. True the second time it is the same, if it is one that he can lie in. */
  private learns() {
    const { save, t } = this.bay, k = t - this.gap.at < LATE ? this.gap.key : '';
    if (!k) return false;
    save.outs[k] = (save.outs[k] ?? 0) + 1;
    return save.outs[k] === TWICE && k in LIES;
  }

  board(): Board {
    const p = this.patrol, e = p.ends, n = p.hunters.length, left = Math.max(1, Math.ceil(e.left));
    const under = p.may ? (p.time < TOLD ? `Stop within ${Math.ceil(TOLD - p.time)} s` : 'Keep slowing down')
      : p.grip > .3 ? `${n > 1 ? 'They nearly have' : 'He nearly has'} you`
        : e.how === 'sight' ? `Out of sight, ${left}` : e.how === 'far' ? `Too far behind, ${left}` : e.how === 'shut' ? `They can’t get in here, ${left}`
          : `${n} ${n > 1 ? 'boats' : 'boat'} after you`;
    return { clock: clock(p.time).slice(0, -3), under };
  }
}
