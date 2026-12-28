// What every part on the wall does, measured where the player feels it: on the strip off his dock, in a tight turn, and on the two courses with the game's own pilot on his ski.
//   node --experimental-strip-types miami/test/parts.ts            the strip and the turn, and whether the wall tells the truth (20 s)
//   node --experimental-strip-types miami/test/parts.ts bay        the best clean lap of a course with every part (some minutes; also: ocean)
// The sentences in game/shop.ts say what this table says. Change a number in core/parts.ts and run it again.
import { load, check, done } from './node.ts';
import { Ski } from '../src/core/craft.ts';
import { build, FRESH, type Fit } from '../src/core/parts.ts';
import { TICK } from '../src/core/sea.ts';
import { MPH, wrapPi } from '../src/core/types.ts';
import { COURSES } from '../src/game/courses.ts';
import { Lap } from '../src/game/lap.ts';
import { Line, Pilot } from '../src/game/pilot.ts';
import { STRIP } from '../src/game/strip.ts';

const { world, sea } = await load(),
  which = COURSES.find(c => c.key === process.argv[2]);
const FITS: [string, Fit][] = [
  ['as it came', {}],
  ['pitched down', { wheel: -1 }],
  ['pitched up', { wheel: 1 }],
  ['ring .017', { gap: 17 }],
  ['ring .024', { gap: 24 }],
  ['ring .036', { gap: 36 }],
  ['short plate', { plate: -1 }],
  ['long plate', { plate: 1 }],
  ['sponsons up', { spon: -1 }],
  ['sponsons down', { spon: 1 }],
];
const ski = (fit: Fit) => {
  const s = new Ski(sea, world),
    b = build(fit);
  s.class = b.class;
  s.feel = b.feel;
  return s;
};
const row = (n: string, v: (string | number)[]) => console.log(n.padEnd(16) + v.map(x => String(x).padStart(11)).join(''));
type Far = { t: number; mid: number; top: number; far: number[]; end: number };

/** From rest down the strip and on to its end: the seconds to 60, from 20 to 65, to the bridge, and what he runs flat out. */
function strip(fit: Fit): Far {
  const s = ski(fit),
    c = Math.cos(STRIP.yaw),
    z = Math.sin(STRIP.yaw),
    o: Far = { t: 0, mid: 0, top: 0, far: [], end: 0 };
  s.place(STRIP.x, STRIP.z, STRIP.yaw, 0);
  for (let i = 0; i < 120; i++) {
    sea.step(s.x, s.z, [s.press()]);
    s.tick(TICK, { steer: 0, throttle: 0, brake: 0, weight: 0 });
  }
  s.place(STRIP.x, STRIP.z, STRIP.yaw, 0);
  let twenty = 0,
    sum = 0,
    n = 0;
  for (let i = 1; i < 60 * 17; i++) {
    const t = i * TICK;
    sea.step(s.x, s.z, [s.press()]);
    s.hits.length = 0;
    s.tick(TICK, { steer: Math.max(-1, Math.min(1, wrapPi(STRIP.yaw - s.yaw) * 2.2)), throttle: 1, brake: 0, weight: 0 });
    const v = s.speed / MPH,
      far = (s.x - STRIP.x) * c + (s.z - STRIP.z) * z;
    if (!twenty && v >= 20) twenty = t;
    if (!o.t && v >= 60) o.t = t;
    if (!o.mid && v >= 65) o.mid = t - twenty;
    if (!o.end && far >= STRIP.long) o.end = t;
    o.far.push(far);
    if (t > 12) {
      sum += v;
      n++;
    }
  }
  o.top = sum / n;
  return o;
}
/** Bars hard over at 60 mph with the throttle open until the ski points back: seconds, and how many metres wide. */
function turn(fit: Fit): [number, number] {
  let secs = 0,
    wide = 0;
  const N = 6;
  for (let k = 0; k < N; k++) {
    const s = ski(fit),
      yaw = (k * Math.PI) / 3;
    s.place(-900, 700, yaw, 60 * MPH);
    let head = 0,
      was = s.yaw,
      most = 0,
      i = 0;
    for (; i < 600 && Math.abs(head) < Math.PI * 0.95; i++) {
      sea.step(s.x, s.z, [s.press()]);
      s.tick(TICK, { steer: k % 2 ? 1 : -1, throttle: 1, brake: 0, weight: 0 });
      head += wrapPi(s.yaw - was);
      was = s.yaw;
      most = Math.max(most, Math.abs(-(s.x + 900) * Math.sin(yaw) + (s.z - 700) * Math.cos(yaw)));
    }
    secs += (i * TICK) / N;
    wide += most / N;
  }
  return [secs, wide];
}
if (!which) {
  row('', ['0 to 60', '20 to 65', 'bridge', 'flat out', 'lengths', 'turn s', 'turn m']);
  const got: Record<string, Far & { turn: [number, number] }> = {};
  for (const [n, f] of FITS) {
    const r = strip(f),
      w = turn(f);
    got[n] = { ...r, turn: w };
    const base = got['as it came'],
      i = Math.round(base.end / TICK) - 1;
    row(n, [r.t.toFixed(2), r.mid.toFixed(2), r.end.toFixed(2), r.top.toFixed(1), ((r.far[i] - base.far[i]) / 3.32).toFixed(1), w[0].toFixed(2), w[1].toFixed(1)]);
  }
  const a = got['as it came'],
    d = (n: string) => ({ mid: got[n].mid - a.mid, top: got[n].top - a.top, turn: got[n].turn[0] - a.turn[0] }),
    say = (n: string) => {
      const q = d(n);
      return `20 to 65 ${q.mid.toFixed(2)} s, ${q.top.toFixed(1)} mph, turn ${q.turn.toFixed(2)} s`;
    };
  check(
    'pitched down is quick out of the hole and a mile an hour slower on top',
    d('pitched down').mid < -0.15 && Math.round(d('pitched down').top) === -1,
    say('pitched down'),
  );
  check('pitched up is a mile an hour faster on top and slow out of the hole', d('pitched up').mid > 0.15 && Math.round(d('pitched up').top) === 1, say('pitched up'));
  check(
    'a ring that has opened up costs push first and speed second',
    d('ring .024').mid > 0.2 && d('ring .024').top < -0.8 && d('ring .036').mid > d('ring .024').mid,
    say('ring .024'),
  );
  check('the short plate is a mile an hour faster', Math.round(d('short plate').top) === 1, say('short plate'));
  check('the long plate is a mile an hour slower', Math.round(d('long plate').top) === -1, say('long plate'));
  check('sponsons up are a touch faster and take a tight turn slower', d('sponsons up').top > 0.2 && d('sponsons up').turn > 0.1, say('sponsons up'));
  check('sponsons down turn tighter and are a mile an hour slower', d('sponsons down').turn < -0.1 && Math.round(d('sponsons down').top) === -1, say('sponsons down'));
  check('a new ring is what the numbers were made for', FRESH === 12);
} else {
  const line = new Line(new Lap(which.line).buoys);
  row(which.key, ['best lap', 'top mph', 'hops/min', 'longest air']);
  let base = 0;
  for (const [n, f] of FITS) {
    let best = 999,
      top = 0,
      hops = 0,
      air = 0,
      m = 0;
    for (const grip of [1, 1.12, 1.24])
      for (const seed of which.key === 'bay' ? [5, 6] : [5]) {
        const s = ski(f),
          p = new Pilot(line, { grip, sharp: 1, gas: 1 }, seed),
          lap = new Lap(which.line),
          k0 = (line.gate[0] - 14 + line.n) % line.n;
        s.place(line.x[k0], line.z[k0], line.heading(k0), 24);
        p.at = k0;
        let up = 0,
          rounds = 0,
          bad = false;
        for (let i = 0; i < 60 * 240 && rounds < (which.key === 'bay' ? 2 : 1); i++) {
          sea.step(s.x, s.z, [s.press()]);
          s.hits.length = 0;
          s.tick(TICK, p.drive(s, [s], [], TICK));
          const e = lap.tick(s.x, s.z, TICK);
          if (e?.kind === 'missed' || (e?.kind === 'lap' && e.late)) bad = true;
          if (e?.kind === 'lap') {
            rounds++;
            if (!bad) best = Math.min(best, e.time);
          }
          if (!lap.on) continue;
          m += TICK / 60;
          top = Math.max(top, s.speed / MPH);
          if (s.air > 0.12 && up <= 0.12) hops++;
          up = s.air;
          air = Math.max(air, s.air);
        }
      }
    base ||= best;
    row(n, [`${best.toFixed(2)} ${(best - base >= 0 ? '+' : '') + (best - base).toFixed(2)}`, top.toFixed(1), (hops / m).toFixed(0), air.toFixed(2)]);
  }
}
done();
