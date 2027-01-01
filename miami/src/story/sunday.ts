// Sunday and Monday: Renan at the stove in his shed, the captain who wants a word about a drifting boat, and Kesia with one sheet of paper. Then ten to five on Monday morning,
// when she comes for his ski (docs/GAME.md, "Sunday and Monday").
import { type Bay } from '../game/bay.ts';
import { Mate } from '../game/mate.ts';
import { isOn } from '../core/parts.ts';
import { type Ski } from '../core/craft.ts';
import { MPH } from '../core/types.ts';
import { TICK } from '../core/sea.ts';
import { type Play, type Script } from '../game/script.ts';
import { type Beat } from './week.ts';

/** Where people stand at his place: on the finger dock beside his berth, at the bench, and where a boat comes alongside. */
const DOCK = { x: -84.3, y: 1.07, z: -110.9 }, BENCH = { x: -83.8, y: 1.07, z: -112 };
const FROM: [number, number, number] = [-80.6, 1.5, -107.4];
/** The camera looks up at somebody on the dock, from beside his ski. */
const face = (s: Script, p: { x: number; y: number; z: number }, high = 1.25, glide = 1.4) => s.shot({ at: () => FROM, look: () => [p.x, p.y + high, p.z], fov: 34 }, glide);

/** Out in the dark off his dock, where her one light is. */
const OUT = { x: -300, z: -178 }, IDLE = { steer: 0, throttle: 0, brake: 0, weight: 0 };
const this_board = (b: Bay, clock: string, under: string) => { b.week.board = { clock, under }; };

export const SUNDAY: Beat[] = [
  { key: 'eggs', day: 'sun', light: 'noon', title: 'Sunday', quiet: true, tied: true,
    *play(s, b) {
      const rode = !['', 'no'].includes(b.deed('friday')), cook = s.person({ look: 'renan', ...BENCH, yaw: 2.1, pose: 'work' });
      yield* s.wake();
      s.shot({ at: () => FROM, look: () => [cook.x, cook.y + 1, cook.z], fov: 34 }, 1.2);
      yield* s.pause(1.3);
      // He has answered the phone, too: whatever impeller was lying on the bench is gone, and there is $60.
      const spare = ['wheel0', 'wheel-1', 'wheel1'].find(k => b.save.parts.includes(k) && !isOn(b.save.fit, k));
      yield* s.scene({ still: 'renan-eggs', lines: ['r-eggs', ...(rode ? ['r-zero'] : []), ...(spare ? ['r-phone'] : [])] });
      if (spare) { b.save.parts = b.save.parts.filter(k => k !== spare); b.pay(60, 'For the spare impeller'); yield* s.pause(1.8); }
      const name = yield* s.scene({ still: 'renan-eggs', lines: ['r-who'], asks: [{ say: 'Kesia Monteiro', to: 'told' }, { say: 'Never met her', to: 'kept' }] });
      b.did('name', name, true);
      yield* s.scene({ still: 'renan-eggs', lines: [name === 'told' ? 'r-boss' : 'r-liar'] });
      if (rode) yield* alongside(s, b);
      s.shot({ at: () => FROM, look: () => [cook.x, cook.y + 1, cook.z], fov: 30 }, 1.2);
      yield* s.pause(1.6);
      yield* s.scene({ still: 'renan-small', lines: ['r-small'] });
      s.shot(null, 1);
      yield* s.pause(1.5);
      // What Linwood made of Friday goes by what he was given on Thursday.
      if (rode) {
        const fair = b.deed('ring') === 'new';
        yield* s.tell([fair ? 'l-tore' : 'l-three']);
        if (!fair) { b.save.owes.county = { left: 300, by: 'mon', missed: 0 }; b.keep(); }
        yield* s.pause(1.5);
      }
    } },

  // One sheet of paper. If he gave Renan her name she does not come herself.
  { key: 'sheet', day: 'sun', light: 'dusk', title: 'Sunday evening', quiet: true, tied: true,
    *play(s, b) {
      yield* s.wake();
      if (b.deed('name') === 'told') {
        s.shot({ at: () => [-82.2, 1.7, -109.3], look: () => [b.me.x, b.me.y + .75, b.me.z], fov: 32 }, 1);
        yield* s.pause(1.4);
        b.face.say("Monday's sheet", 'Taped to your seat. You are the first name on it', 5);
        yield* s.pause(5.5);
        return;
      }
      const her = s.person({ look: 'kesia', ...DOCK, yaw: 0, pose: 'stand' }); s.out('kesia', her);
      face(s, her); yield* s.pause(1.2);
      const a = yield* s.scene({ still: 'kesia-sheet', lines: ['k-sheet', 'k-five'], asks: [{ say: 'I have the money', to: 'money' }, { say: "Then don't come", to: 'dont' }, { say: 'Stay', to: 'stay' }] });
      b.did('sheet', a, true);
      yield* s.scene({ still: 'kesia-sheet', lines: [a === 'money' ? 'k-know' : a === 'dont' ? 'k-nice' : b.deed('ring') === 'old' ? 'k-let' : 'k-ask', 'k-moving'] });
      yield* s.pause(1);
    } },

  // One white light, far out. It goes off. From two minutes to five until nine she tries to get level with him and lay a hand on his ski; at nine the pay window opens.
  { key: 'monday', day: 'mon', light: 'night', title: 'Monday, 4:58', quiet: true, tied: true,
    *play(s, b) {
      const h = { x: -80.4, z: -111.4 }, m = new Mate(b.sim.world, b.ways, 1), me = b.me;
      m.gap = 2.6; m.ahead = -.4;
      yield* s.wake();
      const her = s.ski(OUT.x, OUT.z, .4, 0, 'kesia-white', (k, dt) => go ? m.drive(k, me, b.sim.skis.map(v => v.craft as Ski), b.sim.traffic.boats, dt) : IDLE, 'hers');
      let go = false;
      s.out('kesia', her);
      s.shot({ at: () => [-92, 2.4, -104], look: () => [OUT.x, 6, OUT.z], fov: 24 }, 1.6);
      yield* s.pause(3.4);
      yield* s.tell(['k-morning']);
      yield* s.pause(.8);
      s.shot(null, .9); b.docks.stay = false;
      b.face.say('Keep it moving till nine', 'She has to get level with you and stay there', 4.5);
      yield* s.until(() => Math.hypot(me.x - h.x, me.z - h.z) > 30, 14);
      go = true; b.face.song('water-on-the-left');
      // A hundred seconds for four hours. What counts is how long she has been level with him: 2.5 s in all.
      let t = 0, held = 0, told = false;
      const LONG = 100, HAND = 2.5;
      while (t < LONG && held < HAND) {
        t += TICK;
        const d = Math.hypot(her.x - me.x, her.z - me.z), near = d < 4.2 && Math.abs(her.speed - me.speed) < 8 * MPH;
        held = near ? held + TICK : Math.max(0, held - TICK * .25);
        const min = 298 + 242 * t / LONG;
        this_board(b, `${Math.floor(min / 60)}:${String(Math.floor(min % 60)).padStart(2, '0')}`, held > .3 ? 'She nearly has it' : d > 90 ? 'She is looking for you' : `${Math.round(d)} m behind you`);
        if (held > 1.2 && !told) { told = true; b.voice.say(['k-nearly'], true); }
        yield;
      }
      b.week.board = null;
      const kept = held < HAND;
      b.did('monday', kept ? 'kept' : 'lost', true);
      if (kept) {
        yield* s.tell(['k-enjoy'], { soon: 2 });
        yield* s.pause(1.5);
        const ski = b.save.owes.ski, due = 600;
        if (b.save.cash >= due) { b.pay(-due, 'Paid at the window'); if (ski) { ski.left -= due; ski.missed = 0; } b.keep(); yield* s.pause(2.4); yield* s.tell(['k-list'], { soon: 2 }); }
        else { b.face.say('The window is open', `$${due - b.save.cash} short. She will be back next Monday`, 4.5); yield* s.pause(4); }
      } else {
        b.held = 2; yield* s.pause(1.2);
        yield* s.tell(['k-off'], { soon: 1 });
        b.save.marks.ski = 'gone'; b.fit(); b.keep();
        b.face.say('Your ski is gone', 'You ride the rental until you have paid $600', 5);
        yield* s.pause(5);
      }
    } },
];

/** The tow boat comes alongside: she put her line on the white boat on Friday night, and wants to hear from him that it was adrift. */
function* alongside(s: Script, b: Bay): Play {
  const boat = s.boat('console', -97, -92, 2.2), her = s.person({ look: 'philomene', x: 1.2, y: 1, z: 1.1, yaw: 0, pose: 'stand', on: boat.b });
  boat.b.paint = 'tow'; s.out('philomene', her); s.play('diesel', () => boat.b, .8);
  s.shot({ at: () => [-84.6, 2.3, -109.4], look: () => [boat.b.x, boat.b.y + 1.9, boat.b.z], fov: 34 }, 1.4);
  yield* s.pause(1.6); b.meet('philomene');
  const a = yield* s.scene({ still: 'philomene-line', lines: ['p-say'], asks: [{ say: 'It was drifting', to: 'hers' }, { say: 'We left it like that', to: 'his' }] });
  b.did('boat', a, true);
  yield* s.scene({ still: 'philomene-line', lines: a === 'hers' ? ['p-bon', 'p-free'] : ['p-all'] });
  yield* s.pause(.6);
}
