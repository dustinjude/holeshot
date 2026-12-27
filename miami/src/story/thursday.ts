// Thursday: sunset at the port to the ship leaving at dusk. The first ten minutes of the game (docs/GAME.md).
import { type Beat } from './week.ts';
import { FIRST } from '../game/places.ts';

export const THURSDAY: Beat[] = [
  // The first ride of all: a marker leads from the port to the crew.
  { key: 'start', day: 'thu', light: 'gold', quiet: true, once: true,
    *play(s, b) {
      b.face.say('Miami', 'Follow the marker to the crew', 3.6);
      const far = (p: { x: number; z: number }) => Math.hypot(p.x - b.me.x, p.z - b.me.z);
      for (let i = 0; i < FIRST.length; i++) {
        const p = FIRST[i], q = FIRST[i + 1] ?? b.racing.crew.box;
        s.mark({ x: p.x, z: p.z, word: p.word });
        // On to the next one once this is reached, or once the one after it is nearer.
        yield* s.until(() => far(p) < p.r || far(q) < Math.hypot(q.x - p.x, q.z - p.z));
      }
    } },
];
