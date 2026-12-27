// The beats of the first week, in order. See week.ts for what a beat is, and docs/GAME.md for the story they tell.
import { type Beat } from './week.ts';
import { FIRST } from '../game/places.ts';

export const BEATS: Beat[] = [
  // The first ride of all: a marker leads from the port to the crew.
  { key: 'start', day: 'thu', light: 'gold', quiet: true, once: true,
    *play(s, b) {
      const far = (p: { x: number; z: number }) => Math.hypot(p.x - b.me.x, p.z - b.me.z);
      for (let i = 0; i < FIRST.length; i++) {
        const p = FIRST[i], q = FIRST[i + 1] ?? b.racing.crew.box;
        s.mark({ x: p.x, z: p.z, word: p.word });
        // On to the next one once this is reached, or once the one after it is nearer.
        yield* s.until(() => far(p) < p.r || far(q) < Math.hypot(q.x - p.x, q.z - p.z));
      }
    } },
];
