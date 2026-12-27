// The real crew on the water, the start line, the clock and the races, with everything that is said about them on the screen. Only facts: nobody in the crew ever speaks.
import { makeBuoys } from '../gfx/boats/buoys.ts';
import { TICK } from '../core/sea.ts';
import { LOOKS } from '../gfx/skis/looks.ts';
import { type Bay, type Board } from './bay.ts';
import { COURSES, type Course } from './courses.ts';
import { Crew, type Cue, type Row } from './crew.ts';
import { clock, Lap } from './lap.ts';
import { type Script } from './script.ts';

const CREW = ['Vanjae', 'Vaylon', 'Garrett', 'JJ', 'Chris'];
export const nth = (n: number) => n + (['th', 'st', 'nd', 'rd'][n % 10 < 4 && (n % 100 < 11 || n % 100 > 13) ? n % 10 : 0]);

export class Racing {
  readonly crew: Crew;
  chosen: Course = COURSES[0];
  lap = new Lap();
  over = 0;                                   // seconds the course stays closed to boats after a race
  private bay: Bay;
  private stood = 0; private asked = false;
  /** Who hears how a race ended, instead of the table being shown: the rows, or nothing if he left the course. Set by whoever holds a meeting (story/saturday.ts), for one race. */
  then: ((rows: Row[] | null) => void) | null = null;

  constructor(bay: Bay) {
    const s = bay.sim;
    this.bay = bay;
    this.crew = new Crew({ me: s.me, boats: s.traffic.boats, add: (name, hands) => s.rival(0, 0, 0, 0, Math.max(1, LOOKS.findIndex(l => l.name === name)), hands), rest: (q, on) => s.rest(q, on) }, COURSES[0], CREW);
    this.crew.pace = bay.save.pace;
  }
  get on() { return this.crew.state !== 'practice'; }
  /** On the line with the easy controls the throttle waits for "Go" like everybody's. */
  get wait() { return this.bay.easy && this.crew.state === 'line' && this.crew.t < .25; }

  /** Lays a course: its buoys are in the water, the crew rides it, and the clock knows it. */
  course(c: Course) {
    this.chosen = c; this.crew.course(c); this.lap = new Lap(c.line); this.lap.best = this.bay.save.laps[c.key] ?? 0;
    const list = makeBuoys(this.crew.buoys);
    this.bay.sim.floats = [...list, ...this.bay.sim.traffic.marks];
    this.bay.face.buoys(list, { ...this.crew.box });
  }
  /** Everybody to the start line of a course, or of the last one again. `order`: who gets the best gate, the next best and so on; left out, they are drawn. */
  race(k = this.chosen.key, order: string[] = []) {
    const b = this.bay;
    this.course(COURSES.find(c => c.key === k) ?? COURSES[0]);
    this.crew.pace = b.save.pace; b.sim.traffic.clear(this.crew.line, true); this.crew.grid(Date.now() % 1e9 | 0, order);
    b.face.snap(); b.face.lineUp(); b.sim.traffic.fill();
  }
  /** Back to riding laps, wherever they are. */
  stop() { if (this.on) this.crew.practice(); this.then = null; this.lap.reset(); }

  tick(dt: number, throttle: number) {
    const b = this.bay, c = this.crew;
    if (b.law.on || b.acts.on) { c.sprint = null; c.pause = 3; }       // nobody challenges him to a sprint in the middle of something else
    this.over = b.face.reading ? 1 : Math.max(0, this.over - dt);
    b.sim.traffic.clear(!this.on && !this.over ? null : c.line);       // the marshals hold the boats back while a race is on, and until the table is shut
    for (const q of c.tick(dt, throttle)) this.told(q);
    if (!b.riding || this.on || b.busy) return;
    if (this.atLine()) return;
    this.round(this.lap.tick(b.me.x, b.me.z, TICK));
  }
  /** Riding into the start line and stopping there is how a race begins without the menu. */
  private atLine() {
    const b = this.bay, { x, z } = this.crew.box, d = Math.hypot(b.me.x - x, b.me.z - z);
    if (d > 70) this.asked = false; else if (d < 42 && !this.asked && !this.lap.on && b.me.speed < 24) { this.asked = true; b.face.say('Start line', 'Stop here to race the crew', 2.6); }
    this.stood = d < 13 && b.me.speed < 4.5 ? this.stood + TICK : 0;
    if (this.stood < .9 || b.held) return false;
    this.stood = 0; b.race();
    return true;
  }
  /** A lap on his own, against the clock. */
  private round(n: ReturnType<Lap['tick']>) {
    const f = this.bay.face, late = 'Wrong side, 3 s added';
    if (!n) return;
    if (n.kind === 'go') { f.note(660, .22); f.note(990, .3, 1, .1); f.say('Go', n.late ? late : '', n.late ? 1.8 : 1.2); }
    if (n.kind === 'buoy') f.note(880, .14, .8);
    if (n.kind === 'missed') { f.note(220, .3, 1.2); f.say('Wrong side', '3 s added', 1.8); }
    if (n.kind === 'lap') { f.note(784, .2); f.note(1175, .4, 1, .12); f.say(clock(n.time), n.late ? late : n.best ? 'Your best lap' : `Best ${clock(this.lap.best)}`, 4); this.best(n.time); }
  }
  /** Keeps a lap if it is the best yet on that course. */
  private best(t: number) { const s = this.bay.save, k = this.chosen.key; if (!t || (s.laps[k] && t >= s.laps[k])) return; s.laps[k] = this.lap.best = t; this.bay.keep(); }

  /** What the race has to say. */
  private told(q: Cue) {
    const { face: f, save, easy } = this.bay, c = this.crew;
    switch (q.kind) {
      case 'ready': f.note(440, .12); f.say('Ready', `${this.chosen.laps > 1 ? this.chosen.laps + ' laps. ' : ''}${easy ? 'It goes by itself on "Go".' : 'Throttle on "Go", not before.'}`, 2.4); break;
      case 'set': f.note(440, .12); f.say('Set', '', 4); break;
      case 'green': f.note(880, .55, 1.5); f.say('Go', '', .9); break;
      case 'early': f.note(180, .4, 1.3); f.say('Too early', 'Held at the line', 1.4); break;
      case 'away': f.say(`${q.secs.toFixed(2)} s`, q.secs < .3 ? 'A sharp start' : 'Your reaction', 1.3); break;
      case 'holeshot': f.say(q.me ? 'Holeshot' : `${q.name} has the holeshot`, q.me ? 'First to the first buoy' : '', 2); if (q.me) { f.note(988, .2); f.note(1319, .35, 1, .1); } break;
      case 'lap': f.note(784, .2); f.say(clock(q.time), q.left === 1 ? 'Last lap' : `${q.left} laps to go`, 2.6); this.best(q.time); break;
      case 'missed': f.note(220, .3, 1.2); f.say('Wrong side', '3 s added', 1.6); break;
      case 'place': f.flash(q.up); if (q.up) f.note(1047, .12, .7); break;
      case 'sprint': f.note(660, .14); f.note(880, .22, 1, .1); f.say(q.name, `First to the ${q.buoy.turn < 0 ? 'red' : 'yellow'} buoy`, 2); break;
      case 'first': f.note(q.me ? 1175 : 330, .3); if (q.me) f.note(1568, .4, 1, .1); f.say(q.me ? 'First' : `${q.name} was first`, '', 1.8); break;
      case 'left': { const t = this.then; this.then = null; f.say('Out of the race', 'You left the course', 2.6); t?.(null); break; }
      case 'finish': {
        const r = c.results(), i = r.findIndex(a => a.me);
        this.bay.law.end(); this.over = 3; save.pace = c.pace; if (!i) save.wins++;
        this.best(r[i].best); this.bay.keep();
        for (const [n, at] of i ? [[784, 0], [988, .14]] : [[784, 0], [988, .14], [1319, .28]]) f.note(n, .35, 1.1, at);
        f.say(i ? nth(i + 1) : 'You won', '', 1.6);
        const t = this.then; this.then = null;
        if (t) { t(r); break; }
        this.bay.play(function* (this: Racing, s: Script) {
          yield* s.pause(1.5);
          if (!this.on) f.table(nth(i + 1), i ? `${r[i].gap.toFixed(2)} s behind ${r[0].name}` : `Won by ${r[1].gap.toFixed(2)} s`, r.map(a => ({ place: nth(a.place), name: a.name, time: a.place === 1 ? clock(a.time) : `+${a.gap.toFixed(2)}`, me: a.me })));
        }.bind(this));
      }
    }
  }
  /** The buoy to go for: in a race the next one, in a sprint the one it is for. */
  get buoy() { const run = this.on ? this.crew.me.lap : this.lap; return this.crew.sprint?.buoy ?? (run.on ? run.buoys[run.next] : null); }
  board(): Board | null {
    const c = this.crew, me = c.me, l = this.lap, n = c.buoys.length;
    if (this.on) return { clock: nth(me.place), under: `${c.laps > 1 ? `Lap ${Math.min(c.laps, Math.floor(Math.max(0, me.passed - 1) / n) + 1)} of ${c.laps}` : `Buoy ${Math.min(me.passed, n)} of ${n}`}, ${clock(Math.max(0, c.t)).slice(0, -1)}` };
    return l.on ? { clock: clock(l.time), under: l.best ? `Best ${clock(l.best)}` : `Buoy ${l.next || l.buoys.length} of ${l.buoys.length}` } : null;
  }
}
