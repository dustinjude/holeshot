// Everybody who is not riding: on decks and docks, on foot, in the water. View.people says who, where and what they do. What they do with their arms, legs and eyes is in
// people/life.ts, what they wear in people/looks.ts, and how forty of them are drawn at once in people/folk.ts.
//
// Where `y` lies: under the soles of whoever stands or walks; for somebody who sits it is what he sits on (a seat on a boat, with his feet lower down; the planks themselves on
// a dock or on land, with his knees drawn up). On a boat it only has to be roughly right: he is put on the deck, bench or roof that is nearest (people/decks.ts), and
// whoever stands finds a free, level spot close by. In the water it does not matter: whoever swims, or waves from well under sea level, floats on the waves that are there.
import * as THREE from 'three';
import { type Part, type View } from './stage.ts';
import { type Boat, clamp, ease, mix, smooth, type Person, type Water } from '../core/types.ts';
import { U } from './common.ts';
import { drop, planks, spot } from './people/decks.ts';
import { Folk, MOST } from './people/folk.ts';
import { type Around, Life } from './people/life.ts';
import { dressed, type Dress, pick } from './people/looks.ts';

const DOES = ['stand', 'wave', 'cheer', 'sit', 'work', 'steer', 'swim'] as const;
const NEAR = 5.2,
  MID = 15, // metres from the eye at which somebody becomes simpler, on a lens as wide as the one behind the ski
  CLOSE = 4, // so many at most are drawn with every fold at once
  SHADOW = 44, // beyond this nobody casts a shadow
  GONE = 700, // and beyond this he is smaller than two dots
  FEW = 6, // so many at most come up in one picture when nobody is near enough to see them do it
  LAMP = 1.7; // how bright the strings of lamps on a boat are on whoever stands under them

/** Somebody on screen. */
interface One {
  p: Person;
  row: number;
  dress: Dress;
  life: Life;
  m: THREE.Matrix4;
  far: number; // from the eye, for this lens
  level: number;
  due: number;
  late: number;
  x: number;
  z: number;
  speed: number;
  dx: number; // how far he has stepped aside from where he was put down
  dz: number;
  y: number; // the water under a swimmer, the planks under whoever is on a boat
  given: number; // his height as the story had it last
  firm: number; // 1 with his feet on the ground, less while the story lifts him over to somewhere else
  wet: number;
  ashore: number;
  lamp: number; // light on him from a boat with every lamp on
}

export function makePeople(): Part {
  const folk = new Folk(),
    ones = new Map<Person, One>(),
    rows: number[] = [],
    spare: Record<string, Life[]> = {},
    used: Record<string, number> = {},
    order: One[] = [];
  const cone = new THREE.Frustum(),
    ball = new THREE.Sphere(new THREE.Vector3(), 1.35),
    A = new THREE.Matrix4(),
    B = new THREE.Matrix4(),
    P = new THREE.Vector3(),
    S = new THREE.Vector3(),
    Q = new THREE.Quaternion(),
    E = new THREE.Euler(),
    Y = new THREE.Vector3(0, 1, 0),
    sea: Water = { y: 0, sx: 0, sz: 0, vy: 0 },
    round: Around = { him: 0, far: 0, high: 0, fast: 0, up: new THREE.Vector3(0, 1, 0), yaw: 0, speed: 0, seat: 0 },
    free = { x: 0, z: 0 },
    beside: { x: number; z: number; y: number }[] = [];
  let up = false,
    night = false,
    were = { x: 0, z: 0, fast: 0 };

  const ready = folk.load().then(() => {
    for (let i = MOST - 1; i >= 0; i--) rows.push(i);
    // Bodies that can be posed lie ready before anybody needs one: a party of thirty can come up on deck from one picture to the next.
    // Each has moved once by then, so that the browser has the way they move ready as well.
    for (const n of Object.keys(folk.shapes)) {
      used[n] = 0;
      spare[n] = Array.from({ length: n[0] === 'w' || n[0] === 'm' ? 5 : 2 }, (_, i) => new Life(folk.shapes[n], i));
      for (const l of spare[n]) for (const does of DOES) l.update(does, does === 'swim', round, 0.02);
    }
    up = true;
  });

  const least = (of: string[]) => of.reduce((a, b) => (used[b] < used[a] ? b : a));
  const meet = (p: Person): One | null => {
    const row = rows.pop();
    if (row === undefined) return null;
    const seed = pick(p.x * 0.137 + p.z * 0.071 + row * 0.31, 3),
      d = dressed(p.look, seed, least),
      life = spare[d.body].pop() ?? new Life(folk.shapes[d.body], seed);
    used[d.body]++;
    life.begin(seed, p.pose, p.yaw);
    folk.wear(row, d);
    free.x = p.x;
    free.z = p.z;
    if (p.on && p.pose !== 'walk' && p.pose !== 'sit') {
      beside.length = 0;
      for (const q of ones.values()) if (q.p.on === p.on) beside.push({ x: q.p.x + q.dx, z: q.p.z + q.dz, y: q.y });
      spot(p, p.look === 'guest' ? 1.2 : 0.8, beside, free);
    }
    const o: One = {
      p, row, dress: d, life, m: new THREE.Matrix4(),
      far: 0, level: -1, due: 0, late: 0,
      x: p.x, z: p.z, speed: 0,
      dx: free.x - p.x, dz: free.z - p.z,
      y: planks(p, free.x, free.z, p.y), given: p.y, firm: 1,
      wet: 0, ashore: 0, lamp: 0,
    };
    ones.set(p, o);
    return o;
  };
  const leave = (o: One) => {
    folk.put(o.row, o.dress.body, o.m, -1, false);
    rows.push(o.row);
    spare[o.dress.body].push(o.life);
    used[o.dress.body]--;
    ones.delete(o.p);
  };

  /** Where he stands and what is round him, then where his bones go. */
  const pose = (o: One, v: View) => {
    const p = o.p,
      px = p.x + o.dx,
      pz = p.z + o.dz,
      dt = o.late,
      water = p.pose === 'swim' || (!p.on && p.y < -0.3);
    // How fast he really is moved, so that the feet of somebody who walks never slide.
    const went = Math.hypot(p.x - o.x, p.z - o.z);
    if (dt > 0) o.speed = ease(o.speed, went > 2 ? 0 : clamp(went / dt, 0, 5), 9, dt);
    o.x = p.x;
    o.z = p.z;
    A.identity();
    if (p.on) A.compose(P.set(p.on.x, p.on.y, p.on.z), Q.setFromEuler(E.set(p.on.roll, -p.on.yaw, p.on.pitch, 'YZX')), S.setScalar(1));
    o.firm = Math.abs(p.y - o.given) > 0.4 * dt && dt > 0 ? 0 : Math.min(1, o.firm + dt * 4);
    o.given = p.y;
    let y = p.y;
    if (water) {
      v.sea.at(px, pz, sea, 1);
      y = o.y = o.wet === 0 && o.ashore === 0 ? sea.y : ease(o.y, sea.y, 7, dt);
      o.wet = 1;
    } else {
      o.wet = o.wet > 0 ? Math.max(0.35, o.wet - dt * 0.02) : 0;
      if (p.on) {
        const h = planks(p, px, pz, p.y);
        o.y = o.ashore ? ease(o.y, h, 14, dt) : h;
        y = mix(p.y, o.y, smooth(0, 1, o.firm));
      }
    }
    o.ashore = 1;
    P.set(px, y, pz).applyMatrix4(A);
    const dx = v.x - P.x,
      dz = v.z - P.z,
      turn = p.on ? p.on.yaw : 0;
    round.him = Math.atan2(dz, dx) - turn;
    round.far = Math.hypot(dx, dz);
    round.high = Math.max(1.35, v.cam.position.y - 0.1) - P.y; // close by he looks into the eye of whoever sees him, which stands a little over the player's
    round.fast = were.fast;
    round.yaw = p.yaw;
    round.speed = p.pose === 'walk' ? o.speed : 0;
    round.seat = p.on && p.pose === 'sit' ? drop(p, px, pz, y) : 0;
    // straight up, as the deck sees it, and then as he does
    round.up.set(0, 1, 0);
    if (p.on) round.up.applyQuaternion(Q.invert());
    round.up.applyAxisAngle(Y, o.life.yaw);
    o.life.update(p.pose, water, round, dt);
    folk.bones(o.row, o.life);
    // On a dock or a lawn he stands in the light of its lamps.
    o.lamp = ease(o.lamp, (p.on as Partial<Boat> | undefined)?.lit ? U.uNight.value : !p.on && !water ? U.uNight.value * .6 : 0, 9, dt);
    folk.state(o.row, o.wet, o.dress.glasses && (o.dress.wire || (!night && !water)), o.lamp * LAMP);
    const k = o.dress.tall;
    B.compose(P.set(px, y, pz), Q.setFromAxisAngle(Y, -o.life.yaw), S.setScalar(k));
    o.m.multiplyMatrices(A, B);
    o.late = 0;
  };

  const nearest = (a: One, b: One) => a.far - b.far;
  return {
    name: 'people',
    object: folk.object,
    ready,
    hour(h) {
      night = h.name === 'night' || h.name === 'dusk';
    },
    update(v) {
      if (!up) return;
      for (const o of ones.values()) if (!v.people.includes(o.p)) leave(o);
      let few = FEW;
      for (const p of v.people) {
        if (ones.has(p)) continue;
        const by = p.on ?? p;
        if (Math.hypot(by.x - v.cam.position.x, by.z - v.cam.position.z) > 60 && --few < 0) continue; // the rest of them in the next picture
        meet(p);
      }
      const n = v.dt > 0 ? Math.hypot(v.x - were.x, v.z - were.z) / v.dt : 0;
      were.fast = n < 60 ? ease(were.fast, n, 6, v.dt) : 0;
      were.x = v.x;
      were.z = v.z;
      if (!ones.size) {
        folk.patch.count = 0;
        return;
      }
      v.cam.updateMatrixWorld();
      cone.setFromProjectionMatrix(A.multiplyMatrices(v.cam.projectionMatrix, v.cam.matrixWorldInverse));
      const lens = Math.tan((v.cam.fov * Math.PI) / 360) / Math.tan((33 * Math.PI) / 180);
      order.length = 0;
      for (const o of ones.values()) {
        const p = o.p;
        o.late += v.dt;
        if (o.ashore === 0) pose(o, v);
        P.setFromMatrixPosition(o.m);
        ball.center.set(P.x, P.y + 0.85, P.z);
        const d = ball.center.distanceTo(v.cam.position),
          seen = d * lens < GONE && cone.intersectsSphere(ball);
        o.far = seen ? d * lens : 1e9;
        // Somebody out of sight or far away does not need his elbows worked out sixty times a second. Whoever is moved about is placed every time.
        if (--o.due <= 0 || (p.on && d < 90)) {
          pose(o, v);
          o.due = !seen ? (d < SHADOW ? 3 : 20) : o.far > 120 ? 4 : o.far > 45 ? 2 : 1;
        }
        order.push(o);
      }
      order.sort(nearest);
      let patches = 0;
      for (let i = 0; i < order.length; i++) {
        const o = order[i],
          was = o.level,
          near = NEAR * (was === 0 ? 1.12 : 1),
          mid = MID * (was === 1 || was === 0 ? 1.08 : 1);
        o.level = o.far > GONE ? -1 : o.far < near && i < CLOSE ? 0 : o.far < mid ? 1 : 2;
        P.setFromMatrixPosition(o.m);
        const d = P.distanceTo(v.cam.position);
        folk.put(o.row, o.dress.body, o.m, o.level, d < SHADOW);
        if (o.level >= 0 && o.far < 70 && !o.wet) {
          const k = 0.36 * smooth(70, 45, o.far) * o.firm;
          B.makeScale(k, 1, k).setPosition(0, 0.012, 0);
          folk.patch.setMatrixAt(patches++, A.multiplyMatrices(o.m, B));
        }
      }
      folk.patch.count = patches;
      folk.patch.instanceMatrix.needsUpdate = true;
      folk.send(v.stage.r);
    },
  };
}
