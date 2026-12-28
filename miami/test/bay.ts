// The bay as a whole, played by a robot: the first ride, a race from the start line, a chase, tying up, a scene, and that nothing is left behind by what was broken off.
import { check, done } from './node.ts';
import { HANDS, stand } from './stand.ts';
import { DOCKS } from '../src/game/docks.ts';
import { Act, type State } from '../src/game/director.ts';
import { type Bay } from '../src/game/bay.ts';
import { TICK } from '../src/core/sea.ts';

const { bay, face, sim, save, ride, at } = await stand();
// A first visit: led from the port to the crew.
check('a first visit begins at the port with a marker', !!bay.mark || ride(.1) > 0 && !!bay.mark, bay.mark?.word);
const secs = ride(150, () => bay.mark ? at(bay.mark.x, bay.mark.z, .9) : HANDS, () => bay.week.now === null);
check('the marker leads to the crew', bay.week.now === null && save.step !== 'start', `${secs.toFixed(0)} s, now "${save.step}"`);
check('and is gone after that', bay.mark === null);

// From here on the bay is his alone: the week's own story has a test of its own, test/week.ts.
bay.stop(); save.step = 'done'; ride(.5);

// Riding into the start line begins a race.
const box = bay.racing.crew.box;
let t = ride(60, () => at(box.x, box.z, .8, true), () => bay.racing.on);
check('stopping at the start line begins a race', bay.busy === 'race', `${t.toFixed(0)} s`);
ride(14, () => ({ ...HANDS, throttle: bay.racing.crew.t > .15 ? 1 : 0, steer: 0 }));
check('the race is away', bay.racing.crew.state === 'race' && face.all('say').some(q => q.startsWith('Go')), bay.board().clock + ' ' + bay.board().under);
bay.go('downtown'); ride(1);
check('going somewhere else ends it', bay.busy === '' && !bay.racing.on);

// Trouble, and paying for it by stopping.
bay.chase(); ride(2);
check('the patrol comes', bay.busy === 'chase' && face.all('voice').length > 0, face.all('voice').at(-1));
t = ride(60, HANDS, () => !bay.law.on);
check('and has him when he stands still', !bay.law.on && face.all('say').some(q => q.startsWith('Caught')), `${t.toFixed(0)} s`);
ride(20, HANDS, () => !face.playing.length);           // his boat goes home, and howls a little longer

// Something that comes up, with one of everything in it, broken off in the middle.
class Try extends Act {
  readonly key = 'try'; t = 0;
  fits() { return 1; }
  protected lay() {
    const m = this.b.me, x = m.x + 60, z = m.z;
    this.on.ski(x, z, 0, 5, 3, () => ({ ...HANDS, throttle: .5 })); this.on.boat('tender', x, z + 20, 0, 4); this.on.person({ look: 'crew', x, y: 1, z, yaw: 0, pose: 'wave' });
    this.on.play('horn'); this.on.mark({ x, z, word: 'There' }); this.on.out('kesia', { x, z });
  }
  tick(dt: number): State { this.t += dt; return this.t < 1 ? 'offer' : this.t < 30 ? 'on' : 'won'; }
}
// The five of the crew may be out there or not: that is a race's doing. Whoever is out there besides them is not.
const count = (b: Bay) => [Math.max(0, sim.rivals.filter(r => !r.off).length - 5), sim.helms.length, sim.people.length, face.playing.length, b.mark ? 1 : 0, Object.keys(b.out).length].join();
bay.acts.acts.push(new Try()); const before = count(bay);
bay.acts.start('try'); ride(2, { ...HANDS, throttle: .4 });
check('something comes up', bay.busy === 'act' && count(bay) !== before, count(bay));
bay.race(); ride(1);
check('a race breaks it off and nothing of it is left', count(bay) === before && bay.busy === 'race', `was ${before}, is ${count(bay)}`);
bay.go('downtown'); ride(1);
bay.acts.start('try'); bay.acts.now!.end('over'); bay.acts.now = null;   // even ended by hand
check('nor when it ends by itself', count(bay) === before, count(bay));
ride(.5); bay.acts.acts.pop();

// Money is safe once he ties up at home.
const home = DOCKS[0]; save.carry = 85; const cash = save.cash;
bay.put(home.x + 24, home.z + 40, Math.PI * 1.3);
// He comes in from the open side and lets go, as a thumb would.
t = ride(40, () => Math.hypot(home.x - bay.me.x, home.z - bay.me.z) > 7 ? at(home.x - 2, home.z + 5, .5, true) : HANDS, () => bay.docks.tied !== null);
check('he can tie up at home', bay.docks.tied?.key === 'home' && save.carry === 0 && save.cash === cash + 85, `${t.toFixed(0)} s, $${save.cash}`);
ride(2); check('and stays there', bay.docks.tied !== null && bay.me.speed < 1.5, bay.me.speed.toFixed(2));
ride(2, { ...HANDS, throttle: 1 }); check('until he opens the throttle', bay.docks.tied === null && bay.me.speed > 3, bay.me.speed.toFixed(1));
ride(3, { ...HANDS, throttle: 1 });

// A script: lines, a scene with an answer, then what comes of it; and one that is broken off while somebody is speaking.
let got = '', whole: boolean | null = null;
bay.play(function* (s) { yield* s.tell(['wait', 'home']); got = yield* s.scene({ still: 'x', lines: ['there'], asks: [{ say: 'No', to: 'no', off: true }, { say: 'Yes', to: 'yes' }] }); }, w => { whole = w; });
t = ride(60, () => ({ ...HANDS, throttle: .2 }), () => whole !== null);
check('a script tells, asks and ends', got === 'yes' && whole === true && !face.reading, `${t.toFixed(0)} s`);
let left = 0; whole = null;
const s = bay.play(function* (q) { q.after(() => { left++; }); try { yield* q.tell(['wait', 'home', 'small']); } finally { left++; } left += 10; }, w => { whole = w; });
ride(2); s.cut(); ride(20);
check('one that is broken off does not go on', left === 2 && whole === false && !bay.voice.full && bay.scripts.size === 0, `${left} ${whole}`);
console.log('   ', ((performance.now()) / 1000).toFixed(1), 's for', sim.t.toFixed(0), 's on the water, a tick', TICK.toFixed(4));
done();
