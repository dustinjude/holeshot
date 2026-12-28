// Plays everybody on screen in Node, without a page: node --experimental-strip-types --no-warnings tools/people/check.ts [poses|crowd|two]
//   poses  every body in everything people do, on a deck that rolls, while the player rides past: hands reach, feet stay where they are put, nobody jerks
//   crowd  the part itself with a party of thirty-one on a boat, and people coming and going: what it costs, and that nobody is left over
//   two    a rider and a passenger on the real craft over real water, with sure hands and with a shaky thumb: neither goes through the other, and hands and feet stay put
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { check, done, load } from '../../test/node.ts';
import { Ski } from '../../src/core/craft.ts';
import { TICK } from '../../src/core/sea.ts';
import { clamp, type Controls, type Person, type Pose as Doing } from '../../src/core/types.ts';
import { files } from '../../src/gfx/common.ts';
import { makePeople } from '../../src/gfx/people.ts';
import { Folk } from '../../src/gfx/people/folk.ts';
import { type Around, Life } from '../../src/gfx/people/life.ts';
import { shapes } from '../../src/gfx/skis/body.ts';
import { Passenger } from '../../src/gfx/skis/passenger.ts';
import { bindPose, Rider } from '../../src/gfx/skis/rider.ts';
import { BONES, Pose, Rig } from '../../src/gfx/skis/rig.ts';
import { type View } from '../../src/gfx/stage.ts';

// The parts fetch their files as a page does. Here they come from the folder, and pictures are empty.
const PUBLIC = new URL('../../public/', import.meta.url);
files.base = 'http://here/';
globalThis.fetch = (async (r: Request) => {
  const b = readFileSync(new URL(new URL(r.url).pathname.slice(1), PUBLIC));
  const bytes = () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
  return { status: 200, ok: true, headers: new Headers(), arrayBuffer: async () => bytes(), json: async () => JSON.parse(b.toString()) };
}) as unknown as typeof fetch;
THREE.TextureLoader.prototype.loadAsync = async () => new THREE.Texture();

const only = process.argv[2],
  cm = (m: number) => (m * 100).toFixed(1) + ' cm',
  HAND = [9, 16],
  FOOT = [22, 26],
  HEAD = 5;
// Other work on the machine must not count: what this thread really took is at most the smaller of the clock and the processor time of the whole process.
const clock = () => {
  const t = performance.now(), c = process.cpuUsage();
  return () => {
    const d = process.cpuUsage(c);
    return Math.min(performance.now() - t, (d.user + d.system) / 1000);
  };
};

async function poses() {
  console.log('Every body in everything people do');
  const folk = new Folk(),
    DOES: Doing[] = ['stand', 'wave', 'cheer', 'sit', 'walk', 'work', 'swim'],
    dt = 1 / 60,
    at = new THREE.Vector3(),
    spin = new THREE.Quaternion(),
    Y = new THREE.Vector3(0, 1, 0);
  await folk.load();
  const round: Around = { him: 0, far: 20, high: 0, fast: 20, up: new THREE.Vector3(0, 1, 0), yaw: 0, speed: 0, seat: 0 };
  /** One moment: the player goes round and round him, eighty metres off and then close by, once in front and once behind, and the deck rolls four degrees. */
  const moment = (t: number, does: Doing, turn: number) => {
    const x = 80 * Math.cos(t * 0.25), z = 7 * Math.sin(t * 0.25);
    round.him = Math.atan2(z, x);
    round.far = Math.hypot(z, x);
    round.speed = does === 'walk' ? 1.3 : 0;
    round.yaw = turn;
    round.up.set(Math.sin(t * 0.9) * 0.05, 1, Math.sin(t * 1.3) * 0.07).normalize();
  };
  let nan = 0;
  for (const does of DOES) {
    let miss = 0, slip = 0, hand = 0, head = 0, chin = 9, sunk = 0;
    for (const [n, body] of Object.keys(folk.shapes).entries()) {
      const one = new Life(folk.shapes[body], n * 0.37),
        was = [0, 0, 0, 0, 0].map(() => new THREE.Vector3()),
        rest = one.rig.rest[FOOT[0]].y;
      one.begin(n * 0.37, does, 0);
      let went = 0;
      for (let k = 0; k < 24 / dt; k++) {
        const t = k * dt + n * 3;
        moment(t, does, does === 'stand' ? 0.8 * Math.sign(Math.sin(t * 0.4)) : 0);
        one.update(does, does === 'swim', round, dt);
        for (const f of one.rig.skin) if (!Number.isFinite(f)) nan++;
        miss = Math.max(miss, one.rig.miss);
        went += round.speed * dt;
        // Where hands, feet and head are on the deck itself, and how fast they move over it.
        spin.setFromAxisAngle(Y, -one.yaw);
        [...HAND, ...FOOT, HEAD].forEach((b, i) => {
          at.copy(one.rig.at[b]).applyQuaternion(spin);
          at.x += went;
          const v = at.distanceTo(was[i]) / dt, along = Math.hypot(at.x - was[i].x, at.z - was[i].z);
          was[i].copy(at);
          if (k < 2) return;
          if (i < 2) hand = Math.max(hand, v);
          else if (i === 4) head = Math.max(head, v);
          else {
            if (one.rig.at[b].y < rest + 0.003) slip = Math.max(slip, along);
            if (does !== 'swim' && does !== 'sit') sunk = Math.max(sunk, rest - one.rig.at[b].y);
          }
        });
        if (does === 'swim') chin = Math.min(chin, one.rig.at[HEAD].y);
      }
    }
    const hands = `hands short by ${cm(miss)}, at most ${hand.toFixed(1)} m/s; head ${head.toFixed(1)} m/s`;
    const rest = does === 'swim' ? `neck ${cm(chin)} over the water` : `feet slip ${cm(slip)} a picture, sink ${cm(sunk)}`;
    console.log(`  ${does.padEnd(6)} ${hands}; ${rest}`);
    check(`${does}: hands get where they are meant to be`, miss < 0.02);
    check(`${does}: nobody jerks`, hand < 7 && head < 1.6);
    // an ankle goes a little way over a heel or a toe that stays
    if (does !== 'swim' && does !== 'sit') check(`${does}: feet stay where they are put`, slip < 0.006 && sunk < 0.004);
    if (does === 'swim') check('swim: the head stays out of the water', chin > 0.02 && chin < 0.2);
  }
  // From anything into anything else.
  let snap = 0, what = '';
  for (const body of ['w1', 'm1', 'h1']) for (const a of DOES) for (const b of DOES) {
    if (a === b || (a === 'swim') !== (b === 'swim')) continue;
    const one = new Life(folk.shapes[body], 0.61), was = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    one.begin(0.61, a, 0);
    for (let k = 0; k < 3 / dt; k++) {
      const does = k < 1.5 / dt ? a : b;
      moment(k * dt, does, 0);
      one.update(does, a === 'swim', round, dt);
      [...HAND, HEAD].forEach((h, i) => {
        const v = one.rig.at[h].distanceTo(was[i]) / dt;
        if (k > 1.5 / dt - 2 && v > snap) (snap = v), (what = `${a} to ${b}`);
        was[i].copy(one.rig.at[h]);
      });
    }
  }
  check('going from one thing to the next, nothing snaps', snap < 9, `${snap.toFixed(1)} m/s at most, ${what}`);
  check('every number is a number', nan === 0);
}

async function crowd() {
  console.log('A party of thirty-one on a boat');
  const part = makePeople(), cam = new THREE.PerspectiveCamera(66, 440 / 956, 0.25, 9000), people: Person[] = [], batches: THREE.BatchedMesh[] = [];
  await part.ready;
  part.object!.traverse((o) => { if (o instanceof THREE.BatchedMesh) batches.push(o); });
  part.hour?.({ name: 'gold' } as never, undefined as never);
  const still = { pitch: 0, roll: 0, vx: 0, vz: 0 };
  const boat = { kind: 'cruiser', x: 0, y: 0, z: 0, yaw: 0.4, ...still, len: 16, beam: 4.6, lit: true } as unknown as NonNullable<Person['on']>;
  const sea = { at: (x: number, z: number, o: { y: number }) => ((o.y = 0.2 * Math.sin(x + z)), o) };
  const stage = { r: { initTexture() {} } };
  const v = { t: 0, dt: 1 / 60, frame: 0, cam, x: 0, z: 8, sea, people, skis: [], boats: [], shocks: [], stage } as unknown as View;
  /** Triangles in the picture, and in one shadow map. */
  const drawn = () => batches.map((b) => {
    const m = b as unknown as { _visibilityChanged: boolean; _multiDrawCount: number; _multiDrawCounts: Int32Array };
    m._visibilityChanged = true;
    b.onBeforeRender({} as never, null as never, cam, b.geometry, b.material as THREE.Material, null as never);
    let n = 0;
    for (let i = 0; i < m._multiDrawCount; i++) n += m._multiDrawCounts[i] / 3;
    return n;
  });
  /** How many bodies the batch shows. */
  const up = () => (drawn(), (batches[0] as unknown as { _multiDrawCount: number })._multiDrawCount);
  let worst = 0;
  const play = (secs: number) => {
    let sum = 0, n = 0;
    for (let k = 0; k < secs * 60; k++) {
      v.t += v.dt;
      boat.x += Math.cos(boat.yaw) * 4 * v.dt;
      boat.z += Math.sin(boat.yaw) * 4 * v.dt;
      boat.roll = 0.05 * Math.sin(v.t);
      v.x = boat.x + 2;
      v.z = boat.z + 8;
      cam.position.set(boat.x + 1, 2.2, boat.z + 8);
      cam.lookAt(boat.x, 1.6, boat.z);
      const took = clock();
      part.update(v);
      const ms = took();
      worst = k ? Math.max(worst, ms) : worst;
      sum += ms;
      n++;
    }
    return sum / n;
  };
  play(0.5);
  const DECK = [[2.2, 6.2, 1.1, 1.95], [-6.8, -4.6, 1.7, 1.15], [-3.4, 0.4, 1.2, 3.35]], pick = (i: number) => (i * 0.618034) % 1,
    all: Doing[] = ['stand', 'cheer', 'wave', 'stand', 'cheer'];
  for (let i = 0; i < 31; i++) {
    const d = DECK[i % 5 < 2 ? 0 : i % 5 < 3 ? 1 : 2];
    people.push({ look: 'guest', x: d[0] + (d[1] - d[0]) * pick(i), y: d[3], z: (pick(i * 7 + 3) * 2 - 1) * d[2], yaw: 1.2, pose: all[i % 5], since: 0, on: boat });
  }
  // They come up while the boat is still some way off, as in the story, and then he rides past close by.
  let first = 0;
  cam.position.x -= 90;
  cam.lookAt(boat.x, 1.6, boat.z);
  for (let k = 0; k < 6; k++) {
    const took = clock();
    part.update(v);
    const ms = took();
    first = Math.max(first, ms);
    if (process.env.LOG) console.log('  ', ms.toFixed(2), 'ms');
  }
  const came = up(), mean = play(6), [near, shade] = drawn();
  console.log(`  coming up ${first.toFixed(1)} ms a picture at most, afterwards ${mean.toFixed(2)} ms, ${worst.toFixed(1)} ms at most`);
  console.log(`  at eight metres ${near} triangles, ${shade} in a shadow map, 3 draw calls`);
  check('thirty-one people at eight metres stay under the budget', near + 2 * shade < 40000, near + 2 * shade);
  check('all of them are there within six pictures, without a hitch', came === 31 && first < 12, `${came} people, ${first.toFixed(1)} ms`);
  people.length = 0;
  part.update(v);
  check('nobody is left when they have gone', drawn().every((n) => n === 0));
  const names = ['kesia', 'linwood', 'philomene', 'renan', 'worker', 'patrol'];
  for (let k = 0; k < 12; k++) {
    const wet = k % 3 === 0;
    people.push({ look: names[k % 6], x: v.x + k - 6, y: wet ? -0.7 : 0, z: v.z - 9, yaw: 0, pose: wet ? 'swim' : 'stand', since: 0 });
  }
  play(1);
  for (let k = 0; k < 34; k++) people.push({ look: 'guest', x: DECK[k % 3][0] + pick(k), y: DECK[k % 3][3], z: pick(k * 3) - 0.5, yaw: 0, pose: 'cheer', since: 0, on: boat });
  play(1);
  check('more people than there is room for do no harm', up() > 0, `${people.length} asked for`);
  people.length = 0;
  part.update(v);
  check('nobody is left at the end', drawn().every((n) => n === 0));
}

/** One of the bodies on a ski, bent on the processor as the graphics chip bends it. */
interface Skin { p: Float32Array; open?: THREE.BufferAttribute; joint: THREE.BufferAttribute; weight: THREE.BufferAttribute; f: Uint32Array; hand: Uint8Array; out: Float32Array }
const HANDS = new Set(BONES.map((n, i) => (/Hand|Fist|Tips|Thumb|ForeArm/.test(n) ? i : -1)));
const skin = (g: THREE.BufferGeometry): Skin => {
  const joint = g.attributes.skinIndex as THREE.BufferAttribute, weight = g.attributes.skinWeight as THREE.BufferAttribute, n = joint.count, hand = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    let w = 0;
    for (let k = 0; k < 4; k++) if (HANDS.has(joint.getComponent(i, k))) w += weight.getComponent(i, k);
    hand[i] = w > 0.35 ? 1 : 0;
  }
  const p = g.attributes.position.array as Float32Array,
    open = (g.attributes._open ?? g.attributes._OPEN) as THREE.BufferAttribute;
  return { p, open, joint, weight, f: Uint32Array.from(g.index!.array), hand, out: new Float32Array(n * 3) };
};
const bend = (s: Skin, m: Float32Array) => {
  for (let i = 0; i < s.joint.count; i++) {
    const side = s.p[i * 3 + 2] < 0 ? 0 : 1, o = s.open ? m[BONES.length * 16 + side] : 0,
      x = s.p[i * 3] + (o ? s.open!.getX(i) * o : 0), y = s.p[i * 3 + 1] + (o ? s.open!.getY(i) * o : 0), z = s.p[i * 3 + 2] + (o ? s.open!.getZ(i) * o : 0);
    let X = 0, Y = 0, Z = 0, W = 0;
    for (let k = 0; k < 4; k++) {
      const w = s.weight.getComponent(i, k), b = s.joint.getComponent(i, k) * 16;
      if (!w) continue;
      W += w;
      X += w * (m[b] * x + m[b + 4] * y + m[b + 8] * z + m[b + 12]);
      Y += w * (m[b + 1] * x + m[b + 5] * y + m[b + 9] * z + m[b + 13]);
      Z += w * (m[b + 2] * x + m[b + 6] * y + m[b + 10] * z + m[b + 14]);
    }
    s.out.set([X / W, Y / W, Z / W], i * 3);
  }
};
const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), P = new THREE.Vector3(), near = new THREE.Vector3(), T = new THREE.Triangle();
/** How far the deepest corner of `a` lies inside the closed shape `b`: of the hands, which are meant to hold on to him, and of everything else. */
const deep = (a: Skin, b: Skin) => {
  const box = new THREE.Box3().setFromArray(b.out as unknown as number[]), d = { body: 0, hands: 0 };
  for (let i = 0; i < a.joint.count; i++) {
    P.fromArray(a.out, i * 3);
    if (!box.containsPoint(P)) continue;
    // Inside is where the shape fills the whole view.
    let seen = 0;
    for (let t = 0; t < b.f.length; t += 3) {
      A.fromArray(b.out, b.f[t] * 3).sub(P);
      B.fromArray(b.out, b.f[t + 1] * 3).sub(P);
      C.fromArray(b.out, b.f[t + 2] * 3).sub(P);
      const la = A.length(), lb = B.length(), lc = C.length(), ab = A.dot(B), bc = B.dot(C), ca = C.dot(A);
      seen += Math.atan2(A.dot(B.cross(C)), la * lb * lc + ab * lc + bc * la + ca * lb);
    }
    if (Math.abs(seen) < Math.PI) continue;
    let least = 9;
    for (let t = 0; t < b.f.length; t += 3) {
      T.setFromAttributeAndIndices(new THREE.BufferAttribute(b.out, 3), b.f[t], b.f[t + 1], b.f[t + 2]);
      least = Math.min(least, T.closestPointToPoint(P, near).distanceTo(P));
    }
    const what = a.hand[i] ? 'hands' : 'body';
    d[what] = Math.max(d[what], least);
  }
  return d;
};

async function two() {
  console.log('Two on one ski');
  const { sea, world } = await load(), hero = await shapes('skis/hero.glb'), racer = await shapes('skis/racer.glb'),
    noise = (t: number, k: number) => Math.sin(t * 7.3 + k) * 0.5 + Math.sin(t * 13.1 + k * 3) * 0.35 + Math.sin(t * 2.1 + k * 5) * 0.4;
  const RIDES: [string, number, number, number, (t: number) => Partial<Controls>][] = [
    ['from a stand and flat out', 6, 0.6, 0, () => ({ throttle: 1 })],
    ['hard turns', 7, 0.8, 21, (t) => ({ throttle: 0.85, steer: Math.sign(Math.sin(t * 2.2)) })],
    ['rough water', 7, 2.2, 23, (t) => ({ throttle: 1, steer: 0.3 * Math.sin(t * 1.7), weight: Math.sin(t) })],
    ['a shaky thumb', 9, 1.4, 14, (t) => ({
      throttle: clamp(0.55 + 0.6 * noise(t, 1), 0, 1),
      steer: clamp(Math.sin(t * 1.4) + noise(t, 2), -1, 1),
      weight: clamp(noise(t * 0.4, 3), -1, 1),
      brake: Math.sin(t * 0.8) < -0.93 ? 1 : 0,
    })],
    ['stopped', 5, 1, 0, () => ({})],
  ];
  for (const [who, g] of [['his own body', hero], ['a racer', racer]] as const) {
    const front = skin(g.shapes.far), back = skin(racer.shapes.far);
    let into = 0, press = 0, short = 0, nan = 0, air = 0;
    for (const [name, secs, chop, v0, hands] of RIDES) {
      sea.chop = chop;
      const rig = (of: { extras: Record<string, any> }) => new Rig(of.extras.joints, new Float32Array(BONES.length * 16 + 4));
      const s = new Ski(sea, world), one = rig(g), other = rig(racer);
      s.place(-900, 700, 3.3, v0);
      one.bind(bindPose(new Pose()), g.extras.knuckles);
      other.bind(bindPose(new Pose()), racer.extras.knuckles);
      const rider = new Rider(one, 0), mate = new Passenger(other, 3);
      let worst = 0;
      for (let k = 0; k < secs / TICK; k++) {
        sea.step(s.x + s.vx * 0.5, s.z + s.vz * 0.5, [s.press()]);
        s.hits.length = 0;
        s.tick(TICK, { steer: 0, throttle: 0, brake: 0, weight: 0, ...hands(k * TICK) });
        rider.update(s, TICK);
        mate.update(s, rider, TICK);
        short = Math.max(short, one.miss, other.miss);
        air = Math.max(air, s.air);
        for (const f of other.skin) if (!Number.isFinite(f)) nan++;
        if (k % 20) continue;
        bend(front, one.skin);
        bend(back, other.skin);
        const x = deep(back, front), y = deep(front, back);
        worst = Math.max(worst, x.body, y.body);
        press = Math.max(press, x.hands, y.hands);
      }
      into = Math.max(into, worst);
      console.log(`  ${who}, ${name}: one in the other ${cm(worst)}`);
    }
    check(`${who}: neither goes through the other`, into < 0.03, cm(into) + ' at most');
    check(`${who}: hands lie on him and not in him`, press < 0.06, cm(press) + ' at most');
    check(`${who}: hands and feet stay where they belong`, short < 0.015, cm(short) + ' short at most, up to ' + air.toFixed(1) + ' s in the air');
    check(`${who}: every number is a number`, nan === 0);
  }
}

if (!only || only === 'poses') await poses();
if (!only || only === 'crowd') await crowd();
if (!only || only === 'two') await two();
done();
