// The shed, played by a robot: he ties up, opens the wall, swaps what he owns, buys, runs out of money, rides a wear ring loose and puts a new one in; and the story asks for one outline only.
import { check, done } from './node.ts';
import { HANDS, stand } from './stand.ts';
import { DOCKS } from '../src/game/docks.ts';
import { CLASS } from '../src/core/craft.ts';
import { GONE } from '../src/core/parts.ts';
import { type Wall } from '../src/game/bay.ts';

const { bay, face, sim, save, ride } = await stand({ step: 'done', light: 'dusk' }), home = DOCKS[0], shop = bay.shop;
/** Taps these one after the other, each as soon as the wall can take a tap, and then closes it. */
function taps(...keys: string[]) { const l = [...keys]; let last: Wall | null = null; face.peg = w => { if (w === last) return ''; last = w; return l.shift() ?? ''; }; return () => !l.length; }
const nobody = () => sim.rivals.every(r => r.off) && !sim.people.length && !sim.helms.length;
const peg = (k: string) => shop.look([k]).pegs[0], sounds = () => face.all('sound').filter(q => q === 'ratchet').length;

bay.put(home.x - 2, home.z + 5, home.yaw); ride(2);
check('he is tied up at home', bay.docks.tied?.key === 'home');
ride(2);
check('nothing has to be said, so a sign opens the wall', face.all('wall').at(-1) === 'sign $300' && !face.reading && !!face.camera, face.all('wall').at(-1));
ride(1, { ...HANDS, throttle: 1 });
check('and he can ride off without it', bay.docks.tied === null && face.camera === null);
bay.stop(); ride(4);

const tie = () => { bay.put(home.x + 60, home.z + 40, home.yaw); ride(.5); bay.put(home.x - 2, home.z + 5, home.yaw); ride(3); };
tie();
let all = taps('wheel-1'), n = sounds(); ride(6, HANDS, () => all() && !face.reading && save.fit.wheel === -1);
check('one tap opens it and one puts a part on', save.fit.wheel === -1 && sounds() === n + 1 && bay.me.class.a0 > CLASS.stock.a0 * 1.1 && save.cash === 300, `push ${bay.me.class.a0.toFixed(1)}, $${save.cash}`);
check('what hangs there and what is on the ski', peg('wheel-1').is === 'on' && peg('wheel0').is === 'has' && peg('plate0').is === 'on' && peg('spon1').is === 'has' && peg('wheel0').costs === undefined);
all = taps('wheel0', 'spon1'); ride(8, HANDS, all); ride(1.5);
check('swapping what he owns is free', save.fit.wheel === 0 && save.fit.spon === 1 && save.cash === 300);

check('what he cannot pay for says so', peg('wheel1').is === 'dear' && peg('wheel1').costs === 380 && peg('plate1').is === 'dear');
all = taps('wheel1'); ride(4, HANDS, all); ride(1.5);
check('and stays on the wall', save.fit.wheel === 0 && save.cash === 300 && !save.parts.includes('wheel1'));
save.cash = 420; all = taps('plate1'); ride(4, HANDS, all); ride(1.5);
check('the ride plates come as a pair', save.fit.plate === 1 && save.cash === 80 && peg('plate-1').is === 'has' && peg('plate1').is === 'on' && peg('plate0').is === 'has', `$${save.cash} left, ${save.parts.join(' ')}`);
check('and now he is out of money', peg('wheel1').is === 'dear' && peg('ring').is === 'on' && !shop.put('wheel1') && !shop.put('ring') && save.cash === 80);

// The ring: hardly in deep water, faster over the shallows, fast on sand.
bay.stop(); const gap = () => save.fit.gap!;
const wear = (x: number, z: number, h: number, secs: number) => { save.fit = { ...save.fit, gap: 12 }; bay.fit(); bay.put(x, z, h * Math.PI / 180); ride(secs, { ...HANDS, throttle: 1, steer: .55 }); return (gap() - 12) / secs * 60; };
const deep = wear(-900, -300, 200, 80), shoal = wear(-400, 1000, 120, 30);
check('riding opens the ring, and shallow water does it faster', deep > .05 && deep < .4 && shoal > deep * 4, `${deep.toFixed(2)} thousandths a minute flat out in deep water, ${shoal.toFixed(1)} over the shallows`);
save.fit = { ...save.fit, gap: 26 }; bay.fit(); ride(60, () => ({ ...HANDS, throttle: 1, steer: .55 }));
save.fit = { ...save.fit, gap: 35.9 }; bay.fit(); bay.put(-400, 1000, 2); ride(30, { ...HANDS, throttle: 1, steer: .55 });
check('it is worn out at some point and no further', gap() === GONE && peg('ring').is === 'dear', `${peg('ring').mark}: ${peg('ring').about}`);
bay.go('downtown'); bay.stop(); tie(); save.cash = 90; const slow = bay.me.class.a0;
all = taps('ring'); ride(4, HANDS, all); ride(1.5);
check('a new one costs $85 and the push is back', gap() === 12 && save.cash === 5 && bay.me.class.a0 > slow * 1.2, `push ${slow.toFixed(1)}, now ${bay.me.class.a0.toFixed(1)}, $${save.cash}`);
bay.stop(); ride(2);

// The story asks for one outline only.
let got: string | null = null; taps('wheel-1');
bay.play(function* (s) { got = yield* shop.wall(s, ['wheel-1']); }); ride(3, HANDS, () => got !== null);
check('the story can ask for one outline', got === 'wheel-1' && save.fit.wheel === -1 && !face.reading, String(got));
got = null; taps(); bay.play(function* (s) { got = yield* shop.wall(s, ['wheel0']); }); ride(3, HANDS, () => got !== null);
check('and he may leave it', got === '' && save.fit.wheel === -1 && !face.reading);
const w = shop.look().pegs;
check('every outline has one short sentence', w.length === 10 && w.every(p => p.about.length > 8 && p.about.length < 70), String(Math.max(...w.map(p => p.about.length))));
bay.stop(); ride(3);
check('nothing is left over', bay.scripts.size === 0 && !face.reading && face.camera === null && nobody() && !face.playing.some(q => q !== 'ratchet'), `${bay.scripts.size} scripts, ${face.playing.join(' ')}`);
console.log('   ', (performance.now() / 1000).toFixed(1), 's for', sim.t.toFixed(0), 's on the water');
done();
