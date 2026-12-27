// Sunday and Monday: Renan at the stove in his shed, the captain who wants a word about a drifting boat, and Kesia with one sheet of paper. Then ten to five on Monday morning,
// when she comes for his ski (docs/GAME.md, "Sunday and Monday").
import { type Bay } from '../game/bay.ts';
import { type Play, type Script } from '../game/script.ts';
import { type Beat } from './week.ts';

/** Where people stand at his place: on the finger dock beside his berth, at the bench, and where a boat comes alongside. */
const DOCK = { x: -85.2, y: 1.15, z: -111.6 }, BENCH = { x: -78.2, y: 1.1, z: -126.2 };
const FROM: [number, number, number] = [-80.6, 1.5, -107.4];
/** The camera looks up at somebody on the dock, from beside his ski. */
const face = (s: Script, p: { x: number; y: number; z: number }, high = 1.25, glide = 1.4) => s.shot({ at: () => FROM, look: () => [p.x, p.y + high, p.z], fov: 34 }, glide);

export const SUNDAY: Beat[] = [
  { key: 'eggs', day: 'sun', light: 'noon', title: 'Sunday', quiet: true, tied: true,
    *play(s, b) {
      const rode = !['', 'no'].includes(b.deed('friday')), cook = s.person({ look: 'renan', ...BENCH, yaw: 2.1, pose: 'work' });
      yield* s.wake();
      s.shot({ at: () => [-80.8, 1.9, -122.6], look: () => [cook.x, cook.y + 1, cook.z], fov: 40 }, 1.2);
      yield* s.pause(1.3);
      // He has answered the phone, too: whatever impeller was lying on the bench is gone, and there is $60.
      const spare = ['wheel0', 'wheel-1', 'wheel1'].find(k => b.save.parts.includes(k) && !fitted(b, k));
      yield* s.scene({ still: '', lines: ['r-eggs', ...(rode ? ['r-zero'] : []), ...(spare ? ['r-phone'] : [])] });
      if (spare) { b.save.parts = b.save.parts.filter(k => k !== spare); b.pay(60, 'For the spare impeller'); yield* s.pause(1.8); }
      const name = yield* s.scene({ still: '', lines: ['r-who'], asks: [{ say: 'Kesia Monteiro', to: 'told' }, { say: 'Never met her', to: 'kept' }] });
      b.did('name', name, true);
      yield* s.scene({ still: '', lines: [name === 'told' ? 'r-boss' : 'r-liar'] });
      if (rode) yield* alongside(s, b);
      s.shot({ at: () => [-80.8, 1.9, -122.6], look: () => [cook.x, cook.y + 1, cook.z], fov: 30 }, 1.2);
      yield* s.pause(1.6);
      yield* s.scene({ still: '', lines: ['r-small'] });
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
      const a = yield* s.scene({ still: '', lines: ['k-sheet', 'k-five'], asks: [{ say: 'I have the money', to: 'money' }, { say: "Then don't come", to: 'dont' }, { say: 'Stay', to: 'stay' }] });
      b.did('sheet', a, true);
      yield* s.scene({ still: '', lines: [a === 'money' ? 'k-know' : a === 'dont' ? 'k-nice' : b.deed('ring') === 'old' ? 'k-let' : 'k-ask', 'k-moving'] });
      yield* s.pause(1);
    } },
];

const fitted = (b: Bay, k: string) => { const f = b.save.fit as Record<string, unknown>; return `wheel${f.wheel ?? 0}` === k; };

/** The tow boat comes alongside: she put her line on the white boat on Friday night, and wants to hear from him that it was adrift. */
function* alongside(s: Script, b: Bay): Play {
  const boat = s.boat('console', -97, -92, 2.2), her = s.person({ look: 'philomene', x: 1.2, y: 1, z: 1.1, yaw: 0, pose: 'stand', on: boat.b });
  boat.b.paint = 'tow'; s.out('philomene', her); s.play('diesel', () => boat.b, .8);
  s.shot({ at: () => [-84.6, 2.3, -109.4], look: () => [boat.b.x, boat.b.y + 1.9, boat.b.z], fov: 34 }, 1.4);
  yield* s.pause(1.6); b.meet('philomene');
  const a = yield* s.scene({ still: '', lines: ['p-say'], asks: [{ say: 'It was drifting', to: 'hers' }, { say: 'We left it like that', to: 'his' }] });
  b.did('boat', a, true);
  yield* s.scene({ still: '', lines: a === 'hers' ? ['p-bon', 'p-free'] : ['p-all'] });
  yield* s.pause(.6);
}
