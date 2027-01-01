// Thursday: sunset at the port to the ship leaving at dusk. The first ten minutes of the game (docs/GAME.md, "The first ten minutes"). Here the story starts things
// itself, one after the other; from Friday on the director does. Nothing in it can be failed: whatever he does or leaves is what happened.
import { Rail } from '../core/helm.ts';
import { DOCKS } from '../game/docks.ts';
import { FIRST } from '../game/places.ts';
import { STRIP } from '../game/strip.ts';
import { type Bay } from '../game/bay.ts';
import { type Play, type Script } from '../game/script.ts';
import { type Beat } from './week.ts';

const HOME = DOCKS[0], QUAY = { x: -288, z: -14 };       // his dock, and where the cruise ship lies
const far = (b: Bay, p: { x: number; z: number }) => Math.hypot(p.x - b.me.x, p.z - b.me.z);

/** Has the director bring this up now, and waits until it is over, or for so long. */
function* act(s: Script, b: Bay, key: string, given: Record<string, unknown>, secs: number): Play {
  b.acts.start(key, given);
  const mine = b.acts.now;
  s.after(() => { if (b.acts.now === mine && mine) b.acts.end(); });
  yield* s.until(() => b.acts.now !== mine, secs);
  if (b.acts.now === mine) b.acts.end();
}
/** Linwood's grey boat, tied up on the other side of his dock, and Linwood beside it. */
function visit(s: Script, b: Bay) {
  const boat = s.boat('patrol', -89.6, -113.2, 106 * Math.PI / 180);
  boat.b.empty = true; boat.b.paint = 'grey';
  const man = s.person({ look: 'linwood', x: -85.2, y: 1.15, z: -111.6, yaw: 20 * Math.PI / 180, pose: 'work' });
  s.out('linwood', man);
  return { boat, man, b };
}

export const THURSDAY: Beat[] = [
  // The first ride of all. One long horn, far off; a marker on the first bridge; and somebody comes level.
  { key: 'start', day: 'thu', light: 'gold', quiet: true, once: true,
    *play(s, b) {
      s.play('horn', () => QUAY, .7);
      s.mark({ x: FIRST[0].x, z: FIRST[0].z, word: FIRST[0].word });
      // She sets out behind him the moment he opens the throttle: it is 300 m to the bridge, and she has two things to say before they race for it.
      yield* s.until(() => b.me.speed > 2.5, 25);
      yield* act(s, b, 'look', { first: true }, 80);
      for (let i = 0; i < FIRST.length; i++) {
        const p = FIRST[i], q = FIRST[i + 1] ?? b.racing.crew.box, over = () => far(b, p) < p.r || far(b, q) < Math.hypot(q.x - p.x, q.z - p.z);
        if (i === 0 && over()) continue;
        s.mark({ x: p.x, z: p.z, word: p.word });
        // On to the next one once this is reached, or once the one after it is nearer.
        yield* s.until(over);
        if (i === 2) b.face.song('water-on-the-left');              // out from under the bridge, and there is downtown
      }
    } },
  // The crew, practising. Whoever rides beside one of them has a race to the next buoy on his hands (crew.ts does that by itself).
  { key: 'crew', day: 'thu', light: 'gold', quiet: true, once: true,
    *play(s, b) {
      const c = b.racing.crew, near = () => c.all.some(a => !a.me && far(b, a.ski) < 75);
      s.mark({ x: c.box.x, z: c.box.z, word: 'To the crew' });
      yield* s.until(near, 90);
      s.mark(null);
      b.face.say('The crew', 'Ride beside one of them', 3);
      c.pause = 0;
      if (yield* s.until(() => !!c.sprint, 35)) yield* s.until(() => !c.sprint, 20);
      yield* s.pause(5);
    } },
  // An engine, flat out, that never comes nearer.
  { key: 'round', day: 'thu', light: 'gold', quiet: true,
    *play(s, b) { yield* act(s, b, 'round', { story: true }, 200); yield* s.pause(6); } },
  // A grey boat with a howling pump. Sixty-two miles an hour is all it has.
  { key: 'grey', day: 'thu', light: 'gold',
    *play(s, b) {
      yield* s.until(() => b.me.speed > 12, 20);
      b.law.start({ say: ['l-noise'] });
      yield* s.pause(5.5);
      if (b.law.on) b.voice.say(['l-sixty'], true);
      yield* s.until(() => !b.law.on, 170);
      if (b.law.on) b.law.end();
      b.did('thursday', b.law.last || 'away');
      yield* s.pause(5);
    } },
  // Home, along the port and through the marina; a white yacht on the way, if he wants her wake. The grey boat is in his berth, and its pump in Linwood's hands.
  { key: 'home', day: 'thu', light: 'gold', quiet: true,
    *play(s, b) {
      const { man } = visit(s, b), chase = b.deed('thursday');
      const radio = function* (): Play { yield* s.pause(4); yield* s.tell(['p-light', 'l-matter', 'p-bulb']); yield* s.until(() => far(b, HOME) < 420); yield* s.tell(['l-place']); };
      const yacht = function* (): Play { yield* s.pause(9); if (far(b, HOME) > 500) b.acts.start('yacht', { most: 40 }); yield* s.until(() => false); };
      yield* s.any(s.home(), s.all(radio(), yacht()));
      yield* s.home();
      b.meet('linwood');
      yield* s.pause(1);
      // From the water side, a little below him, with his boat behind.
      s.shot({ at: () => [-80.6, 1.5, -107.4], look: () => [man.x, man.y + 1.25, man.z], fov: 34 }, 1.6);
      yield* s.pause(1.7);
      const a = yield* s.scene({ still: 'linwood-pump', lines: ['l-screams', chase === 'caught' ? 'l-caught' : chase === 'stopped' ? 'l-asked' : 'l-away', 'l-ring'], asks: [
        { say: 'Put a new ring in it', to: 'new' }, { say: 'Clean the old one, say it is new', to: 'old' }, { say: 'Take it to the county', to: 'county' }] });
      if (a !== 'county') { yield* s.pause(.4); s.play('ratchet'); yield* s.pause(1.6); s.play('ratchet'); yield* s.pause(1.4); }
      yield* s.scene({ still: 'linwood-pump', lines: [a === 'new' ? 'l-new' : a === 'old' ? 'l-old' : 'l-oar'] });
      // Of the 250 a new ring costs 180; the old one costs nothing but what comes of it.
      if (a !== 'county') b.pay(a === 'new' ? 70 : 250, a === 'new' ? 'Linwood paid 250, the ring was 180' : 'Linwood paid for a new ring');
      b.did('ring', a, true);
      yield* s.pause(1.2);
    } },
  // Dusk. One spare impeller on the wall, pitched down, and the strip off the end of his dock.
  { key: 'dusk', day: 'thu', light: 'dusk', quiet: true, tied: true,
    *play(s, b) {
      yield* s.home();
      yield* s.pause(1.6);
      yield* b.shop.wall(s, ['wheel-1']);
      b.docks.stay = false;
      const n = b.strip.runs, line = { x: STRIP.x, z: STRIP.z };
      s.mark({ ...line, word: 'The strip' });
      yield* s.until(() => far(b, line) < 25 || far(b, line) > 700, 120);
      s.mark(null);
      yield* s.until(() => b.strip.runs > n || far(b, line) > 700, 90);
      yield* s.until(() => !b.strip.on, 12);
      yield* s.pause(6);
    } },
  // The long horn. 284 metres of lit windows leave the quay, and the white cruiser goes by with its owner on the radio.
  { key: 'ship', day: 'thu', light: 'dusk', quiet: true,
    *play(s, b) {
      const white = s.boat('cruiser', -640, -235, 0);
      white.along(new Rail([[-640, -235], [-470, -176], [-250, -96], [-60, -40], [140, 40]]), 13);
      s.out('renan', white.b); b.meet('renan');
      const radio = function* (): Play { yield* s.pause(9); yield* s.tell(['r-friday']); };
      yield* s.all(act(s, b, 'ship', { story: true }, 260), radio());
      yield* s.pause(4);
    } },
  // Tying up ends the day.
  { key: 'nine', day: 'thu', light: 'dusk', quiet: true, tied: true,
    *play(s, b) {
      yield* s.tell(['k-nine']);
      yield* s.home();
      yield* s.pause(2.5);
    } },
];
