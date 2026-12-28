// The white yacht and the money on her wake: the longer in the air, the more. See docs/GAME.md, "What comes up on the water".
//   given.most   the most it pays this time, dollars (40 before the first Friday)
// 'won': he took money off her. 'lost': he landed on his nose and it was gone. 'no': he never jumped.
//
// She is one of the bay's own boats, brought to where he will meet her, and she goes on when it is over. What counts is real air off her own wake: the take-off has to be on one of
// her waves, and the landing on the bottom of the ski. The money stands on the screen until he rides sixty metres off (it is his) or lands on his nose (it is gone).
import { OLD, Wakes } from '../../core/wakes.ts';
import { wrapPi, type Boat, type Person, type Water } from '../../core/types.ts';
import { type Way } from '../../core/ways.ts';
import { type Bay, type Board } from '../bay.ts';
import { Act, type How, type State } from '../director.ts';
import { DOCKS } from '../docks.ts';

const STEPS: [secs: number, pays: number][] = [[.7, 20], [.9, 40], [1.1, 80], [1.25, 160]];
const FIRST_WEEK = 40;                        // no more than this before he knows the bay
const KNOTS = 11;
const LANES = ['port south', 'ship channel']; // along the port on either side, and out through the cut
const OFF = 60, SURE = 1;                     // so far off her and her wake, for so many seconds, and the money is his
const TAIL = 24;                              // so much of her wake counts as part of her, in seconds: about 140 m
const NOSE = .4;                              // an ordinary hop off the chop that ends badly takes nothing: only a jump of so many seconds does
const PATIENCE = 100;                         // so long after he has first come near she is just another boat

export class Yacht extends Act {
  readonly key = 'yacht';
  override readonly quiet = true;
  private y: Boat | null = null;
  private wake = new Wakes();                 // her wake alone, to see what he takes off from
  private w: Water = { y: 0, sx: 0, sz: 0, vy: 0 };
  private most = 0;
  private pot = 0;
  private swell = 0;                          // how much of the water under him was hers a moment ago, metres
  private hers = false;                       // the jump he is in began on it
  private up = 0;                             // how long he has been in the air
  private off = 0; private sure = 0;          // how far off he is, and for how long already
  private near = 0; private away = 0;
  private far = 1300;                         // further off than this he will not meet her any more
  private told = false;
  private guests: { p: Person; x: number; z: number }[] = [];

  /** Once an evening, when there is somewhere for her to come from. */
  fits(b: Bay) {
    const { save, sim, light } = b, was = save.deeds.yacht;
    if ((light !== 'dusk' && light !== 'night') || (was && was.week === save.week && was.day === save.day) || sim.traffic.fairway) return 0;
    return sim.traffic.could('yacht', LANES, KNOTS, meeting(b, null)) ? 1.2 : 0;
  }

  protected lay() {
    this.y = null;
    const { b } = this, story = this.given.most !== undefined, t = b.sim.traffic, home = DOCKS[0];
    this.most = Number(this.given.most ?? (b.save.week <= 1 ? FIRST_WEEK : 1e9));
    this.pot = this.swell = this.up = this.sure = this.near = this.away = 0; this.off = 1e9; this.hers = this.told = false; this.guests = [];
    this.far = story ? 3000 : 1300;
    // In the story he is on his way home, so she crosses that way, or else she comes by his dock. Otherwise, or if neither can be, she is somewhere ahead of him.
    const bring = (good: Good) => t.bring('yacht', LANES, KNOTS, good);
    if (story) this.y = bring(meeting(b, b.ways.now(b.me.x, b.me.z, home.x, home.z))) ?? bring(meeting(b, null, home));
    this.y ??= bring(meeting(b, null));
    if (!this.y) return;
    const y = this.y;
    this.on.after(() => t.let(y));
    this.wake.tracks = y.track ? [y.track] : [];
  }

  tick(dt: number): State {
    const { b, y } = this, m = b.me;
    if (!y) return 'no';
    this.off = this.apart();
    if (this.off < OFF) this.near += dt;
    this.away = this.off > 380 && this.near > 0 || this.off > this.far ? this.away + dt : 0;
    if (b.docks.tied) return this.pot ? this.keep() : 'no';
    if (!this.told && this.off < 90 && this.c.last !== 'won' && this.c.n <= 3) { this.told = true; b.face.say('Jump her wake', 'The longer in the air, the more', 3.2); }
    this.rail(dt);

    // On the water: how much of what is under him is hers. In the air: how long.
    if (m.air === 0) {
      if (this.up > 0) { const s = this.down(this.up, m.hits.some(h => h.kind === 'stuff')); this.up = 0; if (s) return s; }
      const o = this.w; o.y = o.sx = o.sz = o.vy = 0;
      this.wake.at(m.x, m.z, b.sim.sea.t, o);
      this.swell = Math.max(Math.abs(o.y), this.swell - dt * 1.4);
    } else { if (this.up === 0) this.hers = this.swell > .2; this.up = m.air; }

    this.sure = this.pot && this.off > OFF && m.air === 0 ? this.sure + dt : 0;
    if (this.sure > SURE) return this.keep();
    if (!this.pot && (this.near > PATIENCE || this.away > 12)) return 'no';
    return this.pot || this.off < OFF ? 'on' : 'offer';
  }

  /** He is down again after so many seconds. */
  private down(secs: number, nose: boolean): State | null {
    const { b } = this;
    if (nose) {
      if (!this.pot || secs < NOSE) return null;
      this.pot = 0;
      b.face.say('$0', 'Landed on the nose', 2.6);
      b.face.note(196, .5, .5);
      return 'lost';
    }
    if (!this.hers) return null;
    let step = -1;
    while (step + 1 < STEPS.length && secs >= STEPS[step + 1][0] && (step < 0 || STEPS[step][1] < this.most)) step++;
    const pays = step < 0 ? 0 : Math.min(this.most, STEPS[step][1]);
    if (pays <= this.pot) return null;
    this.pot = pays;
    b.face.say(`$${pays}`, `${secs.toFixed(2)} s`, 2.4);
    // One more note for every step, higher and longer: a bigger one is louder without anybody having to say so.
    for (let k = 0; k <= step + 1; k++) b.face.note([523, 659, 784, 1047, 1319][k], k > step ? .6 : .16, .8 + .12 * step, k * .075);
    if (step > 1) b.face.play('cheer', () => this.y!, .4);
    for (const g of this.guests) { g.p.pose = 'cheer'; g.p.since = b.t; }
    this.come();
    return null;
  }
  private keep(): State {
    this.b.earn(this.pot, 'Off her wake');
    this.pot = 0;
    return 'won';
  }
  /** How far he is from her and from the last stretch of her wake. */
  private apart() {
    const y = this.y!, m = this.b.me, t = this.b.sim.sea.t, k = y.track, c = Math.cos(y.yaw), s = Math.sin(y.yaw), dx = m.x - y.x, dz = m.z - y.z;
    let d = Math.hypot(Math.max(0, Math.abs(dx * c + dz * s) - y.len / 2), Math.max(0, Math.abs(dz * c - dx * s) - y.beam / 2));
    if (k) for (let i = k.n - 1; i >= 0 && t - k.t[i] < Math.min(TAIL, OLD); i--) d = Math.min(d, Math.hypot(k.x[i] - m.x, k.z[i] - m.z));
    return d;
  }

  /** Two or three of those on board come to the rail of the after deck, on the side where he is, to see that again. */
  private come() {
    const y = this.y!, m = this.b.me;
    if (this.guests.length) return;
    const side = Math.sign((m.z - y.z) * Math.cos(y.yaw) - (m.x - y.x) * Math.sin(y.yaw)) || 1;
    for (const [x, z] of [[-17.6, 3.15], [-16.2, 3.2], [-14.3, 3.2]]) {
      const p = this.on.person({ look: 'guest', x: -13, y: 5.55, z: side * .8, yaw: side * Math.PI / 2, pose: 'walk', on: y });
      this.guests.push({ p, x, z: z * side });
    }
  }
  private rail(dt: number) {
    for (const g of this.guests) {
      const p = g.p, dx = g.x - p.x, dz = g.z - p.z, d = Math.hypot(dx, dz);
      if (d > .06) { const v = Math.min(d, 1.3 * dt); p.x += dx / d * v; p.z += dz / d * v; p.yaw = Math.atan2(dz, dx); p.speed = 1.3; continue; }
      if (p.pose === 'walk') { p.pose = 'stand'; p.speed = 0; p.since = this.b.t; p.yaw = Math.sign(g.z) * Math.PI / 2; }
      if (p.pose === 'cheer' && this.b.t - p.since > 3.5) { p.pose = 'stand'; p.since = this.b.t; }
    }
  }

  protected override clear(how: How | State) {
    const { b } = this;
    // Broken off by a race or a dock with money still on the screen: it was his.
    if (this.pot) { b.save.carry += this.pot; b.keep(); how = 'won'; }
    if (how === 'won' || how === 'lost') b.did('yacht', how);
  }
  override board(): Board | null {
    if (!this.pot) return null;
    const left = Math.ceil(OFF - this.off);
    return { clock: `$${this.pot}`, under: left < 30 && left > 0 ? `${left} m more and it is yours` : left <= 0 ? 'Yours' : '60 m off keeps it' };
  }
}

type Good = (x: number, z: number, yaw: number) => number;
/** How good a spot is for meeting her: on his way; or on her way past a place; or, without either, ahead of him, a few hundred metres on. With room beside her to jump and to turn round. */
function meeting(b: Bay, way: Way | null, past: { x: number; z: number } | null = null): Good {
  const m = b.me, w = b.sim.world, go = m.speed > 3 ? Math.atan2(m.vz, m.vx) : m.yaw;
  return (x: number, z: number, yaw: number) => {
    const d = Math.hypot(x - m.x, z - m.z);
    if (d < 170 || d > (way || past ? 2600 : 1000)) return 0;
    let v: number;
    if (way) {
      const at = way.nearest(x, z, 0, way.n - 1), off = Math.hypot(way.x[at] - x, way.z[at] - z);
      if (off > 90) return 0;
      v = 3 - off / 60 - Math.abs(at / way.n - .5);
    } else if (past) {
      // She has still to come by there: so many metres as she makes while he rides over.
      const dx = past.x - x, dz = past.z - z, left = dx * Math.cos(yaw) + dz * Math.sin(yaw);
      v = Math.hypot(dx, dz) > 480 ? 0 : 2 - Math.abs(left - Math.min(400, d * .25)) / 300;
    } else v = 2.4 - Math.abs(wrapPi(Math.atan2(z - m.z, x - m.x) - go)) - Math.abs(d - 420) / 500;
    if (v <= 0) return 0;
    // One side of her is enough, as long as he can come at her wake from there and turn round.
    const c = Math.cos(yaw), s = Math.sin(yaw), free = (o: number) => [0, 80, 160, 240].every(q => w.open(x + c * q - s * o, z + s * q + c * o, 3));
    const left = free(-22) && free(-42), right = free(22) && free(42);
    return left && right ? v : left || right ? v * .6 : 0;
  };
}
