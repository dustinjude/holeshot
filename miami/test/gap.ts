// Linwood learns. Twice away through the same gap, and the third time the grey boat is lying in it with its lights off. Then every gap he knows, from both sides, with steady hands
// and with shaky ones: straight past him; and round and away, too slow, and stopping when he is told. What matters: nobody sees him come there; the lights come on 130 m off;
// there are five metres beside him; past him at speed is away with a good start; and nothing is left behind.
//   node test/gap.ts [one,five]      only these gaps
import { check, done } from './node.ts';
import { stand } from './stand.ts';
import { calm, left, Plain, quick, type Stood, Thumbs, ways } from './flee.ts';
import { TICK } from '../src/core/sea.ts';
import { clamp, MPH, type Boat, type Controls } from '../src/core/types.ts';
import { before, gapOf, GAPS } from '../src/game/gaps.ts';

const s = await stand({ step: 'done' }), { bay, face, sim, save } = s, { me, law } = bay, { world } = sim, p = law.patrol;
save.outs = Object.fromEntries(GAPS.map(g => [g.key, 2]));
const KEYS = process.argv[2]?.split(',') ?? GAPS.filter(g => law.learned(g)).map(g => g.key);     // every one that he lies in
bay.acts.hold = true; quick(sim.sea);

/** What he does once the lights are on: straight past him, round and away, past him but slowly, or stopping as he is told. */
type How = 'past' | 'turn' | 'creep' | 'stop';
/** The way that leads past the boat: how wide it is, a spot on it, and where it goes. */
interface Door { wide: number; x: number; z: number; c: number; s: number }

const moored = sim.boats.filter(b => !b.track);
/** Metres of free water round a spot for a ski, with this boat lying there, and the ones that are at anchor. */
function free(x: number, z: number, b: Boat, most: number) {
  let r = Math.min(most, world.dist(x, z));
  if (r <= 0 || world.depth(x, z) < .35) return 0;
  world.near(x, z, most, q => {
    if (q.kind === 'wall') return;
    const dx = q.x1 - q.x0, dz = q.z1 - q.z0, t = clamp(((x - q.x0) * dx + (z - q.z0) * dz) / (dx * dx + dz * dz || 1), 0, 1);
    r = Math.min(r, Math.hypot(x - q.x0 - dx * t, z - q.z0 - dz * t) - q.r);
  });
  for (const o of [b, ...moored]) {
    const c = Math.cos(o.yaw), k = Math.sin(o.yaw), dx = x - o.x, dz = z - o.z;
    if (Math.abs(dx) + Math.abs(dz) < 60) r = Math.min(r, Math.hypot(Math.max(0, Math.abs(dx * c + dz * k) - o.len / 2), Math.max(0, Math.abs(dz * c - dx * k) - o.beam / 2)));
  }
  return Math.max(0, r);
}
/** The widest straight way past the boat, from 45 m before the gap to 45 m after it. */
function door(key: string, b: Boat, north: boolean): Door {
  const g = gapOf(key)!, mx = (g.a[0] + g.b[0]) / 2, mz = (g.a[1] + g.b[1]) / 2, l = Math.hypot(g.b[0] - g.a[0], g.b[1] - g.a[1]);
  const ux = (g.b[0] - g.a[0]) / l, uz = (g.b[1] - g.a[1]) / l, way = (ux > 0) === north ? 1 : -1, best: Door = { wide: 0, x: 0, z: 0, c: 0, s: 0 };
  for (let a = -24; a <= 24; a += 4) for (let q = -26; q <= 26; q += .5) {
    const h = Math.atan2(ux * way, -uz * way) + a * Math.PI / 180, c = Math.cos(h), k = Math.sin(h), x = mx + ux * q, z = mz + uz * q;
    let r = 6;
    for (let d = 0; d <= 45 && r > best.wide / 2; d += 1.5) r = Math.min(r, free(x + c * d, z + k * d, b, 6), free(x - c * d, z - k * d, b, 6));
    if (2 * r > best.wide + .05) Object.assign(best, { wide: 2 * r, x, z, c, s: k });
  }
  return best;
}
/** Open water on one side of a gap, so far from it, and the heading from there. */
function off(key: string, north: boolean, far: number): [number, number, number] {
  const g = gapOf(key)!, mx = (g.a[0] + g.b[0]) / 2, mz = (g.a[1] + g.b[1]) / 2;
  for (let d = far; d > 200; d -= 20) for (const o of [0, .15, -.15, .3, -.3, .5, -.5, .8, -.8]) {
    const a = (north ? -1 : 1) * Math.PI / 2 + o, x = mx + Math.cos(a) * d, z = mz + Math.sin(a) * d;
    if (world.depth(x, z) > .8 && world.open(x, z, 12)) return [x, z, Math.atan2(mz - z, mx - x)];
  }
  throw new Error('no water before ' + key);
}

/** Makes for the door, and once the lights are on does as it is told. */
class Threader extends Plain {
  private d: Door; private how: How;
  private from = 170;                          // so far before the gap the straight way through begins
  private out = false;
  /** He has seen the lights. */
  lit = false;
  constructor(s: Stood, d: Door, how: How, b: Boat) {
    super(s, [[-900, 760], [-300, 700], [-2900, -200]]);
    this.d = d; this.how = how;
    for (let k = 10; k < this.from; k += 4) if (free(d.x - d.c * k, d.z - d.s * k, b, 5) < 2.4) this.from = Math.max(40, k - 8);
    this.way = ways(s).ski.now(me.x, me.z, d.x - d.c * this.from, d.z - d.s * this.from);
  }
  /** How far he still has to go to the gap. */
  get left() { return (this.d.x - me.x) * this.d.c + (this.d.z - me.z) * this.d.s; }
  protected override think() { if (this.out) super.think(); /* until he is through he knows where he is going */ }
  protected override shy(b: Boat) { return b === p.hunters.find(h => h.lies)?.b || Math.abs(this.left) < 70 ? 0 : 5; }
  protected override aim() {
    const { d } = this, s = this.left;
    if (this.lit && this.how === 'turn') return Math.atan2(-d.s, -d.c) + .5;
    if (this.lit && this.how === 'creep') this.gas = me.speed > 17 * MPH ? 0 : .5;
    if (s > this.from + 15) return super.aim();
    if (s < -30) {
      if (!this.out) { this.out = true; this.way = ways(this.s).ski.now(me.x, me.z, ...off2(d)); this.at = 0; }
      return super.aim();
    }
    // Along the line that leads through, the more exactly the nearer it is.
    const side = (me.z - d.z) * d.c - (me.x - d.x) * d.s;
    return Math.atan2(d.s, d.c) - clamp(side / 26, -.7, .7);
  }
  override hands(): Controls {
    const c = super.hands();
    return !this.lit ? c : this.how === 'stop' ? { ...c, steer: 0, throttle: 0, brake: 1 } : this.how === 'creep' && me.speed > 24 * MPH ? { ...c, brake: 1 } : c;
  }
}
/** Far out on the other side. */
function off2(d: Door): [number, number] {
  for (let k = 800; k > 100; k -= 50) for (const o of [0, .3, -.3, .6, -.6]) {
    const a = Math.atan2(d.s, d.c) + o, x = d.x + Math.cos(a) * k, z = d.z + Math.sin(a) * k;
    if (world.depth(x, z) > .8 && world.open(x, z, 12)) return [x, z];
  }
  return [d.x + d.c * 100, d.z + d.s * 100];
}

/** What happened: how the thing ended and how the chase did, where he was put and where the lights came on, how wide the way was, how far ahead he was after six seconds. */
interface Went { state: string; last: string; put: number; lit: number; wide: number; ahead: number; secs: number; said: string }
function play(key: string, north: boolean, how: How, thumbs: Thumbs | null): Went {
  const o: Went = { state: 'nobody there', last: '', put: 0, lit: 0, wide: 0, ahead: 0, secs: 0, said: '' };
  calm(s, 'sick'); save.outs = { [key]: 2 };
  (p as unknown as { rest: number }).rest = 1e9;                              // the other patrol boats let him pass today,
  for (const b of sim.boats) delete b.paint;                                 // and none of them is Linwood's
  me.place(...off(key, north, 460), 28);
  if (!bay.acts.start('gap', { gap: key })) return o;
  const b = sim.boats.find(q => q.dark && q.paint === 'grey');
  if (!b) return o;
  o.put = Math.hypot(b.x - me.x, b.z - me.z);
  const d = door(key, b, north), r = new Threader(s, d, how, b);
  o.wide = d.wide;
  let past = -1, lit = -1;
  for (let t = 0; t < 90 && (bay.acts.now || (law.on && how !== 'turn')); t += TICK) {
    const c = r.hands(), far = Math.hypot(b.x - me.x, b.z - me.z);
    bay.tick(thumbs ? thumbs.put(c) : c);
    if (lit < 0 && b.law) { lit = t; o.lit = far; r.lit = true; }
    if (past < 0 && p.trap === 'past') past = t;
    if (past >= 0 && t - past < 6) o.ahead = Math.max(o.ahead, far);
    if (lit >= 0) o.secs = t - lit;
  }
  o.state = bay.acts.state; o.last = law.on ? 'on' : law.last; o.said = face.all('voice').join(' | ');
  return o;
}

// ---- he learns ----
/** Away through the fifth gap, in a chase that begins some way south of it, and far out into the bay on the other side. */
function run() {
  calm(s, 'sick'); save.outs = keep;
  me.place(-60, -560, -1.4, 26);
  law.start({ say: ['close', 'saw'] });
  const nobody = { ...sim.boats[0], x: 1e5, z: 1e5 } as Boat, r = new Threader(s, door('five', nobody, false), 'past', nobody);
  s.ride(120, () => r.hands(), () => !law.on);
  return law.last;
}
const five = gapOf('five')!;
let keep: Record<string, number> = {};
if (!process.argv[2]) {
  const one = run(), n = { ...save.outs };
  check('away through a gap once: he does not say a word about it', one === 'away' && n.five === 1 && !face.all('voice').some(q => q.includes('twice')), JSON.stringify(n));
  keep = save.outs;
  const two = run();
  check('twice: he says so', two === 'away' && save.outs.five === 2 && face.all('voice').some(q => q.includes('twice')), face.all('voice').at(-1));
  // Right after a chase they let him be. Once that is over he has only to head for it, and Linwood is there.
  const act = bay.acts.acts.find(a => a.key === 'gap')!;
  me.place(five.a[0] - 20, five.a[1] + 560, -1.5, 28); s.ride(.2, () => s.at(-29, -780));
  check('he is not there while they still leave him alone', p.rests && !act.fits(bay, { n: 0, last: '', off: 0 }));
  s.ride(62, () => s.at(-29, five.a[1] + 560, .4));
  me.place(five.a[0] - 20, five.a[1] + 560, -1.5, 28); s.ride(.2, () => s.at(-29, -780));
  check('and the next time he heads for it, he is', act.fits(bay, { n: 0, last: '', off: 0 }) > 1);
  bay.stop();
  me.place(-60, -480, -1.4, 26); (p as unknown as { rest: number }).rest = 0; law.start({ say: ['close', 'saw'] });
  const first = p.hunters[0];
  check('if they come for him near there, it is one of the others, and Linwood lies in it', p.trap === 'dark' && !!first && !first.lin && !p.grey);
  bay.stop();
}

// ---- every gap, from both sides ----
const all: Went[] = [], shaky: Went[] = [];
for (const list of [all, shaky]) for (const key of KEYS) for (const from of [true, false]) {
  const w = play(key, from, 'past', list === shaky ? new Thumbs(KEYS.indexOf(key) * 7 + (from ? 1 : 2)) : null);
  list.push(w);
  console.log(`  ${key} from the ${from ? 'north' : 'south'}${list === shaky ? ', shaky' : ''}: ${w.state}, ${w.last}; put ${w.put.toFixed(0)} m off, lights at ${w.lit.toFixed(0)} m, `
    + `${w.wide.toFixed(1)} m left, ${w.secs.toFixed(0)} s, ${w.ahead.toFixed(0)} m ahead after 6 s`);
}
const both = [...all, ...shaky], won = (l: Went[]) => l.filter(w => w.state === 'won' && w.last === 'away').length;
check('he is there before anybody could see him come', both.every(w => w.put > 380), Math.min(...both.map(w => w.put)).toFixed(0));
check('his lights come on at 130 m', both.every(w => w.lit > 118 && w.lit < 132), Math.min(...both.map(w => w.lit)).toFixed(0));
check('he says that he likes this spot', both.every(w => w.said.includes('I like this spot')));
check('more than four metres beside him', both.every(w => w.wide > 4.2 && w.wide < 7.8), Math.min(...both.map(w => w.wide)).toFixed(1));
check('steady hands get past him and away', won(all) >= all.length - 1, `${won(all)} of ${all.length}`);
check('and so do shaky ones, mostly', won(shaky) >= shaky.length * .7, `${won(shaky)} of ${shaky.length}`);
check('with a good start', both.filter(w => w.state === 'won' && w.ahead > 100).length >= won(both) * .8);
const OTHER: [How, string, string, string][] = [
  ['turn', 'no', 'on', 'round and away: the chase goes on'],
  ['creep', 'lost', 'caught', 'slowly past him: he has him'],
  ['stop', 'over', 'stopped', 'stopping as he is told: only a word'],
];
for (const [how, state, last, words] of OTHER) for (const key of ['one', 'five', 'seven'].filter(k => KEYS.includes(k))) {
  const w = play(key, true, how, null);
  check(`${words} (${key})`, w.state === state && w.last === last, `${w.state}, ${w.last}`);
}
bay.stop();
check('nothing is left behind', !left(s), left(s));
done();
