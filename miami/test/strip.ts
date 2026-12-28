// The strip, played by a robot: three pulls with a change in between, then two changes at once, a run that goes wrong, a shaky thumb, and one that is broken off.
// It checks the number, that the pale ski is exactly his last run and starts when he does, what the card says, what is kept, and that nothing stays on the water.
import { check, done } from './node.ts';
import { HANDS, stand } from './stand.ts';
import { STRIP, where, fromBay } from '../src/game/strip.ts';
import { put } from '../src/core/parts.ts';
import { TICK } from '../src/core/sea.ts';
import { clamp, wrapPi, MPH, rng, type Controls } from '../src/core/types.ts';

const { bay, face, sim, save, ride, at } = await stand({ step: 'done', light: 'dusk' }), S = bay.strip, m = () => bay.me;
const C0 = Math.cos(STRIP.yaw), S0 = Math.sin(STRIP.yaw), along = (p: { x: number; z: number }) => (p.x - STRIP.x) * C0 + (p.z - STRIP.z) * S0;
const others = () => sim.rivals.filter(r => !r.off).length, before = others();
const said = (k: string) => face.all('say').filter(q => q.startsWith(k)).length;

/** To the line as somebody would do it: past it on one side, round in a bend, and slowly up to it with the bow at the bridge. */
function toLine() {
  const spot = (a: number, r: number) => ({ x: STRIP.x + C0 * a - S0 * r, z: STRIP.z + S0 * a + C0 * r }), past = spot(-26, 12), n = said('On the line');
  ride(60, () => at(past.x, past.z, m().speed < 11 || Math.hypot(past.x - m().x, past.z - m().z) > 60 ? .8 : 0), () => Math.hypot(past.x - m().x, past.z - m().z) < 8);
  const t = ride(25, () => {
    const a = along(m()), r = (m().z - STRIP.z) * C0 - (m().x - STRIP.x) * S0, turn = wrapPi(STRIP.yaw + clamp(-r * .12, -1.2, 1.2) - m().yaw), v = clamp((1 - a) * .5, 0, 6);
    return { ...HANDS, steer: clamp(turn * 2.4, -1, 1), throttle: m().speed < v ? .3 : 0, brake: m().speed > v + 1 ? 1 : 0 };
  }, () => said('On the line') > n);
  ride(1.2);
  return t < 25;
}
/** Down it, flat out, straight at the bridge; `hand` may spoil it. `off` is how far the pale ski was at most from where his last run had been at that moment, metres. */
function down(hand: (t: number, c: Controls) => Controls = (_, c) => c, secs = 14) {
  const g = S.ghost, p = g?.pull ?? null, runs = S.runs, from = along(m());
  let off = 0, t = 0, began = -1, start = from, gap = 0;
  for (; t < secs && S.runs === runs; t += TICK) {
    ride(TICK, hand(t, { ...HANDS, steer: clamp(wrapPi(STRIP.yaw - m().yaw) * 2.2 - m().vyaw * .2, -1, 1), throttle: 1 }));
    if (!g || !p || S.ghost !== g) continue;
    // What was written down begins as he opens it, or, if it is one from out on the bay, as he passes 20.
    if (began < 0 && (!fromBay(p) || m().speed >= 20 * MPH)) { began = t; start = along(m()); }
    const w = began < 0 ? null : where(p, t - began);
    if (w && t - began > 1.2) { off = Math.max(off, Math.abs(along(g.ski) - start - w.far)); gap = along(m()) - along(g.ski); }
  }
  return { t, off, gap, card: S.last!, ended: S.runs > runs };
}
/** The card goes, and nothing of the strip is left. */
function clear() { ride(9); return !S.on && !S.ghost && others() === before && !bay.acts.hold; }

// Out on the bay: his best run is written down as he rides it, by the same clock that says "20 to 65".
bay.put(-900, 700, 3.3); ride(3); ride(9, { ...HANDS, throttle: 1 }); ride(2);
const first = save.pulls[0];
check('his best run out on the bay is written down', save.pulls.length === 1 && fromBay(first) && Math.abs(first.run - save.run) < .002, `${first?.run} s, the clock says ${save.run.toFixed(3)}, ${first?.far.length} notes`);

bay.put(STRIP.x + 24, STRIP.z - 6, Math.PI); ride(1);
check('the pale ski lies on the line before he is there', !!S.ghost && !!sim.viewOf(S.ghost.ski)?.ghost && Math.abs(along(S.ghost.ski)) < .5);
check('he is told when he is on the line', toLine(), face.all('say').at(-1));
check('and it comes level with him', Math.abs(along(S.ghost!.ski) - along(m())) < .5, (along(S.ghost!.ski) - along(m())).toFixed(2) + ' m');
let d = down();
check('the first pull is measured against that run', d.ended && d.card.small === `was ${first.run.toFixed(2)}` && d.card.what === '' && d.off < .1, `${d.card.big}, ${d.card.small}; ${d.t.toFixed(2)} s to the bridge, the pale ski ${(d.off * 100).toFixed(0)} cm off`);
check('one card, and then it is gone', face.cards.length === 1 && clear(), face.all('card').at(-1));

toLine(); d = down(); const one = d.card;
check('the second one against the first: nothing was changed, nothing is named', one.small === `was ${save.pulls[1].run.toFixed(2)}` && one.what === '' && d.off < .1, `${one.big}, ${one.small}; the pale ski ${(d.off * 100).toFixed(0)} cm off, ${d.gap.toFixed(1)} m apart under the bridge`);
clear();

save.fit = put(save.fit, 'wheel-1'); bay.fit();
toLine(); d = down(); const two = d.card;
check('the third one with the impeller a step down', two.what === 'Pitched down' && two.small === `was ${one.big}` && Number(two.big) < Number(one.big) - .15 && d.off < .1, `${two.big}, ${two.small}: ${two.what}, ${d.gap.toFixed(1)} m ahead under the bridge`);
check('each run is kept with what was on the ski', save.pulls.length === 4 && !save.pulls[2].fit.wheel && save.pulls[3].fit.wheel === -1, save.pulls.map(p => p.run.toFixed(2)).join(' '));
clear();

save.fit = put(put(save.fit, 'wheel0'), 'plate1'); bay.fit();
toLine(); d = down();
check('two changes at once: no verdict', d.card.what === 'Two changes' && d.card.small === '' && d.card.before === null, `${d.card.big} ${d.card.small}| ${d.card.what}`);
clear();

// He lets go for half a second on the way.
const kept = save.pulls.length;
toLine(); d = down((t, c) => t > 2 && t < 2.6 ? { ...c, throttle: 0 } : c);
check('a run he lifted in says so and is not the next one to beat', d.card.what === 'You lifted' && save.pulls.length === kept && d.card.before !== null, `${d.card.big} ${d.card.small}| ${d.card.what}`);
clear();

// A shaky thumb: the throttle comes up slowly and never quite stays, the bars are never still.
const R = rng(7); let n1 = 0, n2 = 0; toLine();
d = down((t, c) => { n1 += (R() - .5) * .3 - n1 * .1; n2 += (R() - .5) * .16 - n2 * .1; return { ...c, steer: clamp(c.steer + n1, -1, 1), throttle: clamp(t * 2.2, 0, 1) * clamp(.97 + n2, .7, 1) }; });
check('a shaky thumb gets a number too', d.ended && d.card.what === '' && Number(d.card.big) > 2 && Number(d.card.big) < 4, `${d.card.big} ${d.card.small}| ${d.card.what}; ${d.t.toFixed(2)} s to the bridge`);
clear();

// Broken off in the middle, and turning away.
toLine(); ride(3, { ...HANDS, throttle: 1 }); bay.go('downtown'); ride(1);
check('going somewhere else ends it', !S.on && others() === before && !bay.acts.hold);
bay.put(STRIP.x, STRIP.z, STRIP.yaw); ride(2); ride(4, { ...HANDS, throttle: 1, steer: .8 });
check('so does turning away, without a card', !S.on && S.runs === 6, `${S.runs} runs`);
ride(12, { ...HANDS, throttle: .8, steer: .1 }); ride(6);
check('nothing is left on the water', others() === before && !S.ghost && !bay.acts.hold);
console.log('   ', (performance.now() / 1000).toFixed(1), 's for', sim.t.toFixed(0), 's on the water');
done();
