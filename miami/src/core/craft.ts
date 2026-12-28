// How a ski rides. It knows the water, the shore and what the thumbs ask for, and nothing about courses. Metres, seconds, kilograms.
// The hull touches the water at five spots. Each is held up by how deep it sits and how fast the water comes at it; sideways grip comes from the load on the
// front and on the back; the jet pushes where the bars point it. Everything the rider feels falls out of that and the table of dials below.
// The numbers it has to reach are checked by test/craft.ts; test/feel.ts prints them for every feel.
import { clamp, ease, mix, smooth, wrapPi, type Boat, type Controls, type Craft, type Hit, type Press, type Water } from './types.ts';
import { type Sea } from './sea.ts';
import { type Solid, type World } from './world.ts';

/** Push from rest (m/s2), the speed at which the jet stops pushing (m/s), drag, sideways grip (g), a speed limiter if it has one (m/s),
 *  how long the pump keeps its hold with the hull out of the water (s), and how much too fast it revs because water slips past the impeller (0 to 1). */
export interface Class {
  a0: number;
  vj: number;
  c2: number;
  mu: number;
  lim?: number;
  hook?: number;
  slip?: number;
}
export const CLASS: Record<string, Class> = {
  /** Kesia's white one, on the Monday she comes for his: a touch quicker than stock. */
  hers: { a0: 12.9, vj: 80.5, c2: 0.0042, mu: 1.95 },
  rental: { a0: 8.6, vj: 58, c2: 0.0062, mu: 1.5 },
  showroom: { a0: 12.4, vj: 76, c2: 0.0044, mu: 1.8, lim: 31.3 },
  stock: { a0: 12.6, vj: 79, c2: 0.0042, mu: 1.95 },
  limited: { a0: 14.3, vj: 84, c2: 0.0039, mu: 2.05 },
  open: { a0: 16.6, vj: 92, c2: 0.0038, mu: 2.15 },
};

/** The dials that are about feel rather than about the craft. Each says what turning it up does. */
export const FEEL = {
  // hands
  bars: 9, // the bars answer quicker (one over the seconds they take)
  shift: 8, // the rider moves his weight quicker
  // turning
  hull: 0.43, // more steering from the hull at full bars, radians
  noz: 0.475, // more steering from the jet at full bars, radians
  bite: 1.05, // the bow holds better
  hold: 1.04, // the stern holds better
  power: 0.375, // an open throttle in a turn loosens the stern more
  plant: 0.5, // lifting off drops the bow in harder and tightens the line
  off: 0.15, // more of the bow's grip is left once the throttle has been shut for a while
  pkF: 0.2, // the bow holds best at a bigger angle, radians: smaller is sharper
  pkR: 0.12, // the same for the stern
  fall: 0.29, // more grip is gone when it lets go
  drift: 0.47, // the stern can come out further before something holds it, radians
  spin: 1.9, // and that something is firmer
  steady: 1.25, // it turns less nervously
  lead: 0, // a slide straightens itself sooner when the bars come back
  // leaning
  bank: 0.21, // more lean for each g of turning, radians
  lean: 0.14, // more lean for the bars alone, radians
  phMax: 0.6, // the most lean, radians
  rollK: 26, // it gets there harder
  rollD: 7.5, // it gets there more slowly
  // the water under it
  stiff: 5, // the hull rides harder at speed
  soft: 0.042, // chop is smoothed more, seconds
  stick: 0.7, // the hull stays on the water over small gaps, in g
  in: 0.55, // it takes water coming up at it more firmly
  out: 0.22, // it follows water going away more firmly
  deaden: 0.35, // a landing bounces less
  cap: 5.5, // the most the water can push back, in weights
  slope: 1, // hills of water push harder
  slam: 0.08, // hard hits cost more speed
  stuff: 1.5, // a bow under water costs more speed
  // nose and weight
  trim: 0.085, // the nose rides higher at speed, radians
  rise: 3.2, // the nose comes up more out of the hole
  pdamp: 2.6, // the nose is steadier
  wtW: 5, // the rider's weight does more to the nose on the water
  wtA: 1.9, // and in the air
  soak: 0.45, // weight forward takes more kick out of a wake, weight back adds more to it
  level: 1, // it rights itself more in the air
  whip: 0.8, // the bars turn it more in the air
  brake: 7.5, // it stops harder, m/s2
};
export type Feel = typeof FEEL;

export const GRAV = 12; // gravity a fifth over the real thing, so that jumps do not float
export const MASS = 470; // ski and rider together
const PTS = [
  [1.3, 0, -0.3, 0.13],
  [0.3, -0.5, -0.32, 0.25],
  [0.3, 0.5, -0.32, 0.25],
  [-0.95, -0.46, -0.34, 0.185],
  [-0.95, 0.46, -0.34, 0.185],
]; // spots on the hull: ahead, right, up, share of the weight
const AA = 3.675,
  BB = 0.9232; // sums of the squares of ahead and right over the five spots, to fit a plane to the water under them
const IYAW = 0.8,
  IPITCH = 0.78,
  IROLL = 0.17; // how hard it is to turn, for each kilogram
const SUBS = 3; // small steps in a tick
export const HALF = 1.1,
  SIDE = 0.55; // the hull as a thick line for running into things: half its length less the radius, and the radius
const EDGE = 150; // this far from the edge of the map the ski begins to come round
const { sin, cos, atan2, min, max, abs, sqrt, exp, sign, hypot, PI } = Math;

export class Ski implements Craft {
  x = 0;
  y = 0.06;
  z = 0;
  vx = 0;
  vy = 0;
  vz = 0;
  yaw = 0;
  pitch = 0;
  roll = 0;
  vyaw = 0;
  vpitch = 0;
  vroll = 0;
  speed = 0;
  slide = 0;
  rpm = 0;
  throttle = 0;
  steer = 0;
  brake = 0;
  weight = 0;
  air = 0;
  wet = 1;
  plane = 0;
  load = 1;
  hits: Hit[] = [];
  class: Class;
  feel: Feel;
  world: World | null;
  sea: Sea;
  boats: Boat[] = []; // the boats of the bay, put here by bump() so that the camera can keep out of them
  jolt = 0; // every knock so far added up: whoever wants to shake compares it with what it was
  sand = 0; // 0 afloat to 1 high on a beach
  rescues = 0; // how often it had to be lifted out of somewhere it should never have got into
  two = 0; // somebody on the back seat, 0 to 1: less push, less grip
  private jet = 1; // how much water the intake has
  private flow = 0; // how much of the jet's steering there is: it fades when the throttle shuts
  private top = 0; // the throttle a moment ago
  private fall = 0; // falling speed before the hull touched
  private sink = 0; // just landed, 1 fading to 0: the water gives way and takes the bounce out
  private g = 0; // sideways g now
  private own = 1; // the load, smoothed: what the hull presses with
  private pin = 0;
  private held = false;
  private bumped = 0; // seconds for which the last contact still counts, so that bouncing off and straight back is one hold
  private help = 0;
  private tries = 0;
  private tryX = 0;
  private tryZ = 0;
  private outX = 0;
  private outZ = 0; // see wayOut
  private N = new Float64Array(5); // push on each spot
  private a = new Float64Array(5); // height of the water at each spot a tick ago,
  private b = new Float64Array(5); // at the end of this one,
  private f = new Float64Array(5); // as the hull feels it,
  private dent = new Float64Array(5); // and the part of it that this very hull has pressed
  private o: Water & { p?: number } = { y: 0, sx: 0, sz: 0, vy: 0, p: 0 };
  // the solid things close by, and where they were looked up
  private near: Solid[] = [];
  private nx = 1e9;
  private nz = 1e9;
  private beach: Solid[] = [];
  private sandy = false;

  constructor(sea: Sea, world: World | null, c: string | Class = 'stock', feel: Feel = FEEL) {
    this.sea = sea;
    this.world = world;
    this.class = typeof c === 'string' ? CLASS[c] : c;
    this.feel = feel;
  }

  place(x: number, z: number, yaw: number, speed = 0) {
    this.x = x;
    this.z = z;
    this.yaw = yaw;
    this.vx = cos(yaw) * speed;
    this.vz = sin(yaw) * speed;
    this.speed = speed;
    this.vy = this.vyaw = this.vpitch = this.vroll = this.pitch = this.roll = this.air = this.pin = this.help = this.bumped = this.fall = this.sink = this.g = this.sand = 0;
    this.jet = this.own = this.load = this.wet = 1;
    this.top = this.throttle;
    this.flow = min(1, this.throttle * 3);
    this.hits.length = 0;
    this.nx = 1e9;
    this.y = 0.06;
    this.dent.fill(0);
    this.sandy = false;
    this.look(0, 1);
    this.a.set(this.b);
    this.f.set(this.b);
    this.y = (this.b[1] + this.b[2]) / 2 + mix(0.06, 0.2, min(1, speed / 12));
  }
  /** Another ski just like this one, to try something out on. */
  copy(): Ski {
    const s = Object.assign(new Ski(this.sea, this.world, this.class, this.feel), this) as Ski;
    s.hits = [];
    s.near = [];
    s.beach = [];
    s.nx = 1e9;
    for (const k of ['N', 'a', 'b', 'f', 'dent'] as const) s[k] = this[k].slice();
    s.o = { ...this.o };
    return s;
  }
  /** What this hull presses on the water with, for the live wake patch. Slow at rest, or the hull would bob on the rings it makes itself. */
  press(): Press {
    const up = this.air > 0.05 ? 0 : 1,
      f = min(2.2, mix(this.own, this.load, min(1, abs(this.speed) / 8)));
    return {
      x: this.x - cos(this.yaw) * 0.6,
      z: this.z - sin(this.yaw) * 0.6,
      yaw: this.yaw,
      len: 1.5,
      wid: 0.55,
      force: 4700 * f * up * (1 - this.sand),
      foam: up * min(1, abs(this.speed) / 14) * 11,
    };
  }

  /** One tick. The sea has already moved; the hull goes through it in small steps. */
  tick(dt: number, c: Controls) {
    const X = this.x,
      Z = this.z,
      Y = this.yaw,
      h = dt / SUBS;
    this.around();
    this.look(dt, 1 - exp(-dt * mix(0.5, 2.4, this.plane)));
    for (let i = 0; i < SUBS; i++) {
      this.step(h, c, (i + 1) / SUBS);
      this.touch(h);
    }
    if (this.world) this.wayOut(dt, c);
    this.held = false; // what bump() finds after this counts for the next tick
    const ch = cos(this.yaw),
      sh = sin(this.yaw);
    this.speed = this.vx * ch + this.vz * sh;
    this.slide = -this.vx * sh + this.vz * ch;
    this.plane = smooth(4, 10.5, this.speed);
    this.own = ease(this.own, this.load, 1.5, dt);
    for (const k of this.hits) this.jolt += k.force;
    if (!Number.isFinite(this.x + this.y + this.z + this.yaw + this.pitch + this.roll + this.vx + this.vy + this.vz + this.vyaw)) {
      this.place(X, Z, Y);
      this.rescues++;
    }
  }

  // Looks at the water under the five spots where they will be at the end of the tick. The live patch also holds the hollow this very hull makes. That stays with
  // the hull, so whatever part of the patch has been under a spot for a while is taken out, and what sweeps past (another ski's wake, its own old one) is felt.
  private look(dt: number, learn: number) {
    const s = this,
      W = s.o,
      ch = cos(s.yaw + s.vyaw * dt),
      sh = sin(s.yaw + s.vyaw * dt),
      X = s.x + s.vx * dt,
      Z = s.z + s.vz * dt;
    for (let i = 0; i < 5; i++) {
      const p = PTS[i],
        x = X + ch * p[0] - sh * p[1],
        z = Z + sh * p[0] + ch * p[1];
      W.p = 0;
      s.sea.at(x, z, W);
      s.a[i] = s.b[i];
      const own = W.p ?? 0;
      s.dent[i] += (own - s.dent[i]) * learn;
      let y = W.y - s.dent[i];
      if (s.sandy) y = max(y, (0.3 - s.world!.dist(x, z)) * 0.11); // sand rises out of the water and lifts the bow
      s.b[i] = Number.isFinite(y) ? y : 0;
    }
  }

  // One small step: `u` is how far through the tick it ends. All forces are for each kilogram.
  private step(dt: number, inp: Controls, part: number) {
    const s = this,
      A = s.feel,
      c = s.class,
      N = s.N,
      g = GRAV;
    s.steer += (clamp(inp.steer, -1, 1) - s.steer) * min(1, dt * A.bars);
    s.weight += (clamp(inp.weight, -1, 1) - s.weight) * min(1, dt * A.shift);
    s.throttle += (clamp(inp.throttle, 0, 1) - s.throttle) * min(1, dt * (inp.throttle > s.throttle ? 7 : 6));
    s.brake += (clamp(inp.brake, 0, 1) - s.brake) * min(1, dt * 8);
    s.top = ease(s.top, s.throttle, 1.8, dt);
    {
      const to = min(1, s.throttle * 3);
      s.flow = ease(s.flow, to, to > s.flow ? 9 : 1.6, dt);
    }
    // the hull's own axes: F ahead, R right, U up
    const ch = cos(s.yaw),
      sh = sin(s.yaw),
      ct = cos(s.pitch),
      st = sin(s.pitch),
      cp = cos(s.roll);
    const u = s.vx * ch + s.vz * sh,
      lat = -s.vx * sh + s.vz * ch,
      V = sqrt(s.vx * s.vx + s.vz * s.vz),
      w1 = max(0, s.weight),
      w2 = max(0, -s.weight);
    // a planing hull is held up by its speed: .26 m deep at rest, it skims a few centimetres deep when it runs. Legs that give soak up what comes at them
    const fast = (V * V) / (V * V + 400),
      soft = (s.sink = max(0, s.sink - dt * 2.6)),
      K = (g / 0.26) * (1 + A.stiff * fast * (1 - 0.6 * soft)) * (1 - A.soak * 0.4 * w1 * fast),
      D = 2 * sqrt(K),
      into = A.in * (1 - A.soak * w1),
      away = A.out + A.deaden * soft;
    // the hull is a V: leaning it into a turn lays it on one side of the V and lifts nothing, so only a lean the turn did not ask for digs a chine in
    const ask = clamp(s.g * A.bank + s.steer * A.lean * min(1, V / 7), -A.phMax, A.phMax),
      given = clamp(s.roll, min(0, ask), max(0, ask)),
      free = given * ask > 0 && abs(s.roll) <= abs(ask) ? 0.1 : 1;
    const Ry = -ct * sin(s.roll - given),
      Uy = ct * cos(s.roll - given);
    const tilt = A.trim * fast,
      lag = 1 - exp(-dt / max(1e-3, A.soft * min(1, V / 12)));
    let up = -g,
      Mq = 0,
      Mp = 0,
      wet = 0,
      slam = 0,
      n = 0,
      bow = 0,
      sA = 0,
      sB = 0;
    for (let i = 0; i < 5; i++) {
      const p = PTS[i],
        a = p[0],
        b = p[1],
        w = p[3],
        was = s.f[i],
        h = s.a[i] + (s.b[i] - s.a[i]) * part;
      s.f[i] += (h - was) * lag;
      sA += a * s.f[i];
      sB += b * s.f[i];
      const py = s.y + st * a + Ry * b + Uy * (p[2] - a * tilt),
        d = s.f[i] - py;
      N[i] = 0;
      if (d <= 0) {
        if (d > -0.16 && s.air < 0.22) {
          const k = w * g * A.stick * min(1, V / 9) * (1 + d / 0.16);
          up -= k;
          Mq -= k * a;
          Mp += k * b;
        }
        continue;
      }
      const rise = (s.f[i] - was) / dt - (s.vy + s.vpitch * a * ct - s.vroll * free * b * cp),
        push = clamp(K * w * min(d, 0.45) + D * w * (rise > 0 ? into : away) * rise, 0, g * A.cap * w);
      if (rise > 1.2) slam += D * w * into * (rise - 1.2);
      N[i] = push;
      wet += w;
      n += push;
      Mq += push * a;
      Mp -= push * b;
      if (i === 0) bow = d;
    }
    sA = clamp(sA / AA, -0.7, 0.7);
    sB = clamp(sB / BB, -0.7, 0.7);
    const k = (n * A.slope) / sqrt(1 + sA * sA + sB * sB);
    up += n;
    if (n > 0 && s.vy > 0) up += s.vy * fast * A.soak * (3.2 * w2 - 13 * w1); // legs that give on the way up a face, or push off it
    let fA = -k * sA,
      fB = -k * sB,
      Mr = 0; // along the hull and to its right: a face pushes back, a back slope carries it
    const on = wet > 0,
      Nf = min(2.2 * g, N[0] + 0.6 * (N[1] + N[2])),
      Nr = min(2.2 * g, N[3] + N[4] + 0.4 * (N[1] + N[2]));
    s.wet = wet;
    s.load = n / g;
    s.jet += ((N[3] + N[4] > 0 || s.air < (c.hook ?? 0.05) ? 1 - 0.7 * s.sand : 0) - s.jet) * min(1, dt * 18);
    // the jet: it pushes only while its intake is in the water, less the faster it goes, and it points where the bars point it. The brake turns it round, which also backs off a beach
    const slow = V < 4 ? s.brake : 0,
      pull = s.help > 0 ? clamp(0.25 + 1.2 * (ch * s.outX + sh * s.outZ), 0.1, 1) : 1, // being turned out of a corner: the jet pulls in full only once the bow points out
      T = pull * c.a0 * (1 - 0.16 * s.two) * s.throttle * max(0, 1 - u / c.vj) * s.jet * (1 - s.brake) * (c.lim ? clamp((c.lim + 0.6 - u) * 1.2, 0, 1) : 1);
    const de = s.steer * A.noz * (1 - 0.35 * min(1, V / 36));
    fA += T * cos(de) - slow * 5 * clamp((u + 3.6) / 2, 0, 1);
    fB -= T * sin(de);
    Mr += 1.35 * T * sin(de);
    s.rpm += (clamp(0.12 + s.throttle * (0.5 + 0.38 * min(1, V / 36) + (s.jet < 0.5 ? 0.25 : 0) + 0.22 * (c.slip ?? 0)) + slow * 0.25, 0, 1) - s.rpm) * min(1, dt * (s.jet < 0.5 ? 14 : 7));
    if (on) {
      // sideways grip at the front of the hull and at the back: it grows with the angle, peaks, then lets go, always in proportion to the load. A shut throttle leaves
      // the bars little to work with after a moment, but the instant it shuts the bow drops in and bites: a short lift tightens the line, a long one runs wide
      const grip = min(1, (u / 8.5) * (u / 8.5)),
        uu = max(4, abs(u)),
        have = mix(A.off, 1, min(1, s.flow * 1.6)),
        lift = max(0, s.top - s.throttle);
      const hs = s.steer * A.hull * (1 - 0.6 * min(1, uu / 38)) * (1 + 0.2 * s.weight) * grip,
        bf = atan2(lat + s.vyaw * 0.95, uu) - hs,
        br = atan2(lat - s.vyaw * 0.9, uu);
      const mf = c.mu * (1 - 0.06 * s.two) * A.bite * have * (1 + 0.1 * s.weight + A.plant * lift),
        turn = min(1, abs(s.steer) * 1.3),
        mr = c.mu * (1 - 0.06 * s.two) * A.hold * (1 - 0.1 * s.weight) * (1 - 0.22 * s.brake) * (1 - A.power * s.throttle * s.throttle * turn);
      const cF = curve(bf, A.pkF, A.fall),
        cR = curve(br, A.pkR, A.fall),
        Ff = -mf * Nf * grip * cF,
        Fr = -mr * Nr * grip * cR,
        big = max(0, abs(br) - 0.4);
      fB += Ff * cos(hs) + Fr;
      fA -= abs(Ff * sin(hs));
      Mr += 0.95 * Ff - 0.9 * Fr - s.vyaw * (A.steady + 9 * min(1, big * 2.2) * A.spin);
      s.g = (Ff + Fr) / 9.81;
      const ang = atan2(lat, uu),
        hands = 1 - min(1, abs(s.steer) * 1.4); // the hull likes to run straight: gently once the bars come back, firmly past a set angle of slide
      Mr += grip * (ang * A.lead * 30 * hands + sign(ang) * max(0, abs(ang) - A.drift) * 14 * A.spin);
      if (grip < 1) Mr += (s.steer * (1.5 + 1.4 * slow) - s.vyaw * 1.6) * (1 - grip); // the last bit of way on it still turns it
      // drag: rubbing, the hump before it planes, the square of speed, the brake, a bow under water, hard hits
      const hump = 1.9 * exp(-(((V - 5.5) / 2.6) ** 2)),
        wf = min(1, n / g);
      const drag =
        (0.45 + hump * (1 - 0.5 * w1)) * wf +
        c.c2 * V * V * (0.8 + 0.2 * wf) +
        (1 - slow) * s.brake * A.brake * min(1, V / 4) +
        A.stuff * max(0, bow - 0.16) * V +
        slam * A.slam;
      const q = V > 0.004 ? min(drag / V, 0.5 / dt) : 0;
      fA -= q * u;
      fB -= q * lat + (1 - grip) * lat * 1.2;
    } else {
      const q = c.c2 * 0.6 * V;
      fA -= q * u;
      fB -= q * lat;
      s.g = 0;
      Mr += s.steer * A.whip * 1.6 - s.vyaw * 0.5;
    }
    // the nose: the jet lifts it, more so while it climbs out of the hole; shutting off or braking drops it; the rider's weight does the rest, about five times what
    // a real one could. The lean: into the turn on the water, and with it whatever way the water leans
    const hole = A.rise * s.throttle * exp(-(((V - 5) / 4) ** 2));
    if (on) Mq += T * 0.3 + 1.4 * (1 - fast) + hole - 0.9 * s.brake * min(1, V / 5) - s.weight * A.wtW - s.vpitch * A.pdamp;
    else Mq += T * 0.3 - s.weight * A.wtA * 1.5 - s.vpitch * 1.1 + A.level * 1.5 * (0.03 - s.pitch);
    const slope = atan2(-sB, 1),
      want = clamp(ask + slope * mix(0.9, 0.45, fast), -A.phMax, A.phMax),
      k1 = A.rollK * mix(0.45, 1, fast);
    Mp += on ? k1 * (want - s.roll) - s.vroll * A.rollD * mix(0.5, 1, fast) : 2.5 * (s.steer * 0.3 * A.whip - s.roll * A.level) - s.vroll * 0.6;
    // move
    s.vx += (fA * ch - fB * sh) * dt;
    s.vz += (fA * sh + fB * ch) * dt;
    s.vy += up * dt;
    s.vyaw += (Mr / IYAW) * dt;
    s.vpitch += (Mq / IPITCH) * dt;
    s.vroll += (Mp / IROLL) * dt;
    s.vyaw = clamp(s.vyaw, -5, 5);
    s.vpitch = clamp(s.vpitch, -6, 6);
    s.vroll = clamp(s.vroll, -8, 8);
    s.vy = clamp(s.vy, -25, 14);
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.z += s.vz * dt;
    s.yaw += s.vyaw * dt;
    s.pitch = clamp(s.pitch + s.vpitch * dt, -1, 1.1);
    s.roll = clamp(s.roll + s.vroll * dt, -1.1, 1.1);
    if (!on) {
      s.air += dt;
      s.fall = s.vy;
      return;
    }
    // a landing is judged once, on how the hull meets the slope under it: a little nose up is free, flat slaps, nose down digs in, sideways scrubs
    if (s.air > 0.14) {
      const nose = (s.pitch - atan2(sA * u + sB * lat, max(1, V))) * 57.3,
        hard = clamp((-s.fall - 1) / 5, 0, 1),
        side = abs(atan2(lat, max(1, u)));
      const lost =
        (nose < 4 ? min(0.42, 0.01 + (4 - nose) * 0.0135) : nose < 15 ? 0.01 : min(0.25, 0.01 + (nose - 15) * 0.012)) +
        min(0.25, max(0, side - 0.1) * 0.42) +
        min(0.12, abs(s.roll) * 0.2);
      s.sink = hard;
      const keep = 1 - lost * hard;
      s.vx *= keep;
      s.vz *= keep;
      s.tell(nose < -8 ? 'stuff' : 'land', max(0.05, hard), s.x, s.z, 0, 0);
    } else if (slam > g * 1.2 && s.hits.length < 4) s.tell('slap', min(1, slam / (g * 6)), s.x, s.z, 0, 0);
    s.air = 0;
    s.fall = 0;
  }
  private tell(kind: Hit['kind'], force: number, x: number, z: number, nx: number, nz: number) {
    if (this.hits.length < 8) this.hits.push({ kind, force: clamp(force, 0, 1), x, y: this.y, z, nx, nz });
  }
  /** Something pushed the hull at (px, pz) with a change of speed (dx, dz): it moves and turns. */
  shove(px: number, pz: number, dx: number, dz: number) {
    const rx = px - this.x,
      rz = pz - this.z;
    this.vx += dx;
    this.vz += dz;
    this.vyaw = clamp(this.vyaw + ((rx * dz - rz * dx) / IYAW) * 0.55, -4, 4);
  }

  // Collects what is close, every few metres.
  private around() {
    const W = this.world;
    if (!W || hypot(this.x - this.nx, this.z - this.nz) < 3) return;
    this.nx = this.x;
    this.nz = this.z;
    this.near.length = 0;
    this.beach.length = 0;
    W.near(this.x, this.z, 18, q => (q.kind === 'beach' ? this.beach : this.near).push(q));
    this.sandy = this.beach.length > 0;
  }
  // Walls, docks and posts: the hull is a short thick line, pushed out and robbed of some of its speed. It is looked at in every small step, so it can never get to the far side of a wall.
  private touch(dt: number) {
    const s = this;
    if (!s.world) return;
    for (const q of s.near) {
      if (q.kind !== 'wall' && q.kind !== 'wild' && s.y > q.y1 + 0.7) continue; // it can jump a dock, never the shore
      const dx = q.x1 - q.x0,
        dz = q.z1 - q.z0,
        l = dx * dx + dz * dz;
      if (abs(s.x - (q.x0 + q.x1) / 2) > abs(dx) / 2 + 3.5 || abs(s.z - (q.z0 + q.z1) / 2) > abs(dz) / 2 + 3.5) continue;
      for (let e = 1; e >= -1; e--) {
        const px = s.x + cos(s.yaw) * e * HALF,
          pz = s.z + sin(s.yaw) * e * HALF,
          t = l ? clamp(((px - q.x0) * dx + (pz - q.z0) * dz) / l, 0, 1) : 0;
        const ex = px - q.x0 - dx * t,
          ez = pz - q.z0 - dz * t,
          d = hypot(ex, ez),
          r = SIDE + q.r;
        if (d >= r) continue;
        const nx = d > 1e-4 ? ex / d : 1,
          nz = d > 1e-4 ? ez / d : 0;
        s.against(px, pz, nx, nz, min(r - d, 0.25), q.kind === 'dock' ? 'dock' : 'wall', 0.3);
      }
    }
    for (let e = 1; e >= 0; e--) this.house(s.x + cos(s.yaw) * e * HALF, s.z + sin(s.yaw) * e * HALF);
    if (!s.sandy) {
      s.sand = 0;
      return;
    } // a beach: it slows, the bow comes up, and it slides back when nothing pushes it
    const d = s.world.dist(s.x, s.z);
    if (d > 1.4 || (s.sand <= 0 && span(s.beach, s.x, s.z) > span(s.near, s.x, s.z))) {
      s.sand = 0;
      return;
    }
    s.sand = smooth(1.4, -1.8, d);
    const gx = s.world.dist(s.x + 2, s.z) - s.world.dist(s.x - 2, s.z),
      gz = s.world.dist(s.x, s.z + 2) - s.world.dist(s.x, s.z - 2),
      gl = hypot(gx, gz) || 1;
    const vn = -(s.vx * gx + s.vz * gz) / gl,
      V = hypot(s.vx, s.vz),
      high = max(0, -d),
      back = s.sand * 3 + min(4, max(0, high - 1.5) * 2);
    const rub = min(0.9, s.sand * (vn > 0 ? 3 / max(V, 0.05) + 1.2 + high * 1.6 * V * 0.16 : 0.8 / max(V, 0.05)) * dt); // it digs in more the higher it gets, and comes down easily
    s.vx += (gx / gl) * back * dt - s.vx * rub;
    s.vz += (gz / gl) * back * dt - s.vz * rub;
    s.held = true;
    if (s.sand > 0.25 && vn > 2 && !s.hits.some(h => h.kind === 'beach')) s.tell('beach', vn / 16, s.x, s.z, gx / gl, gz / gl);
  }
  // A few buildings stand out over the water with no wall drawn round them: the hull bounces off those too, toward whichever side has the most room.
  private house(px: number, pz: number) {
    const W = this.world!;
    if (W.ground(px, pz) !== 7 || W.dist(px, pz) < 0.6) return;
    let nx = 0,
      nz = 0;
    for (let k = 0; k < 16; k++) {
      const a = (k * PI) / 8,
        r = k & 1 ? 3 : 6,
        x = px + cos(a) * r,
        z = pz + sin(a) * r;
      if (W.ground(x, z) === 7 || W.dist(x, z) < 0.6) continue;
      nx += cos(a);
      nz += sin(a);
    }
    const l = hypot(nx, nz);
    if (l > 0.1) this.against(px, pz, nx / l, nz / l, 0.2, 'wall', 0.3);
  }
  /** The hull is `deep` into something at (px, pz) that pushes it along (nx, nz). `bounce` is how much of the speed into it comes back; (wx, wz) is how fast the thing itself moves. */
  against(px: number, pz: number, nx: number, nz: number, deep: number, kind: Hit['kind'], bounce: number, wx = 0, wz = 0) {
    const s = this;
    s.x += nx * deep;
    s.z += nz * deep;
    s.held = true;
    const rx = px - s.x,
      rz = pz - s.z,
      vn = (s.vx - rz * s.vyaw - wx) * nx + (s.vz + rx * s.vyaw - wz) * nz;
    if (vn >= 0) return;
    const arm = (rx * nz - rz * nx) * 0.75,
      j = (-vn * (1 + bounce)) / (1 + (arm * arm) / IYAW);
    s.vx += nx * j;
    s.vz += nz * j;
    s.vyaw = clamp(s.vyaw + (arm * j) / IYAW, -4, 4);
    const rub = min(0.12, -vn * 0.02);
    s.vx -= (s.vx - wx) * rub;
    s.vz -= (s.vz - wz) * rub;
    if (-vn > 0.8) s.tell(kind, -vn / 14, px, pz, nx, nz);
  }

  // No dead ends. A rider who keeps pushing against something is turned toward open water and let go; near the edge of the map the ski comes round by itself;
  // and if it is ever somewhere it cannot be, it is put back on the nearest open water.
  private wayOut(dt: number, c: Controls) {
    const s = this,
      W = s.world!,
      V = hypot(s.vx, s.vz);
    s.bumped = s.held ? 0.7 : max(0, s.bumped - dt);
    s.pin = s.bumped > 0 && V < 2.5 && c.throttle + c.brake > 0.2 ? s.pin + dt : max(0, s.pin - dt * 0.35);
    if (s.pin > 0.4 && s.help <= 0) {
      s.help = 1.4 + min(1.2, s.tries * 0.6); // each try lasts longer than the one before
      s.pin = 0.2;
      s.opening();
      if (hypot(s.x - s.tryX, s.z - s.tryZ) > 7) {
        s.tries = 0;
        s.tryX = s.x;
        s.tryZ = s.z;
      }
      if (++s.tries > 3) {
        s.rescue();
        return;
      }
    }
    if (s.help > 0) {
      s.help -= dt;
      if (c.throttle > c.brake) s.vyaw = ease(s.vyaw, clamp(wrapPi(atan2(s.outZ, s.outX) - s.yaw) * 2.4, -1.9, 1.9), 7, dt);
      s.vx = ease(s.vx, s.outX * 2.8, 3.5, dt);
      s.vz = ease(s.vz, s.outZ * 2.8, 3.5, dt);
    }
    const ex = max(0, abs(s.x) - (W.hx - EDGE)) / EDGE,
      ez = max(0, abs(s.z) - (W.hz - EDGE)) / EDGE,
      e = min(1, hypot(ex, ez));
    if (e > 0) {
      // both the hull and the way it is going are swung round toward the middle of the map, like a long bend, and it keeps most of its speed
      const off = wrapPi(atan2(-s.z, -s.x) - s.yaw),
        w = clamp(off * 1.5, -1, 1) * min(1.15, 0.15 + e * 3) * min(1, V / 6 + 0.3),
        c1 = cos(w * dt),
        s1 = sin(w * dt),
        vx = s.vx;
      s.vx = vx * c1 - s.vz * s1;
      s.vz = vx * s1 + s.vz * c1;
      s.yaw += w * dt;
      s.vx -= sign(s.x) * ex * ex * 12 * dt;
      s.vz -= sign(s.z) * ez * ez * 12 * dt;
      if (abs(s.x) > W.hx - 6) {
        s.x = sign(s.x) * (W.hx - 6);
        s.vx *= s.vx * s.x > 0 ? 0 : 1;
      }
      if (abs(s.z) > W.hz - 6) {
        s.z = sign(s.z) * (W.hz - 6);
        s.vz *= s.vz * s.z > 0 ? 0 : 1;
      }
    }
    if (W.dist(s.x, s.z) < (s.sandy ? -10 : -4)) this.rescue();
  }
  // Which way out: of sixteen directions, the one with the longest clear run for the hull, and rather the way it is facing.
  private opening() {
    let best = -1e9;
    for (let k = 0; k < 16; k++) {
      const a = (k * PI) / 8,
        c = cos(a),
        q = sin(a);
      let run = 0;
      for (; run < 14; run += 1) {
        const x = this.x + c * run,
          z = this.z + q * run;
        if (run > 1 && this.crowded(x, z, 0.75)) break;
        if (this.world!.dist(x, z) < 0.6 && run > 3) break;
      }
      const worth = run + cos(a - this.yaw) * 1.5;
      if (worth > best) {
        best = worth;
        this.outX = c;
        this.outZ = q;
      }
    }
  }
  private crowded(x: number, z: number, r: number) {
    if (span(this.near, x, z) < r) return true;
    for (const b of this.boats)
      if (hypot(b.x - x, b.z - z) < b.len * 0.6) {
        const c = cos(b.yaw),
          s = sin(b.yaw),
          dx = x - b.x,
          dz = z - b.z;
        if (abs(dx * c + dz * s) < b.len / 2 + r && abs(dz * c - dx * s) < b.beam / 2 + r) return true;
      }
    return false;
  }
  /** Puts the ski on the nearest open water, at rest, its bow toward more of it. */
  rescue() {
    const W = this.world;
    if (!W) return;
    const free = (x: number, z: number, r: number) => W.open(x, z, r) && !this.boats.some(b => hypot(b.x - x, b.z - z) < b.len * 0.55 + 3);
    for (const room of [4, 2.2])
      for (let r = 0; r < 220; r += 3)
        for (let k = 0, m = r ? 14 : 1; k < m; k++) {
          const a = (k / m) * 2 * PI + r,
            x = this.x + cos(a) * r,
            z = this.z + sin(a) * r;
          if (!free(x, z, room)) continue;
          const gx = W.dist(x + 6, z) - W.dist(x - 6, z),
            gz = W.dist(x, z + 6) - W.dist(x, z - 6),
            t = this.throttle;
          this.place(x, z, abs(gx) + abs(gz) > 0.5 ? atan2(gz, gx) : this.yaw);
          this.throttle = t;
          this.rescues++;
          return;
        }
  }
}
// How far the nearest of some lines is.
const span = (list: Solid[], x: number, z: number) => {
  let m = 1e9;
  for (const q of list) m = min(m, apart(q, x, z) - q.r);
  return m;
};
const apart = (q: Solid, x: number, z: number) => {
  const dx = q.x1 - q.x0,
    dz = q.z1 - q.z0,
    l = dx * dx + dz * dz,
    t = l ? clamp(((x - q.x0) * dx + (z - q.z0) * dz) / l, 0, 1) : 0;
  return hypot(x - q.x0 - dx * t, z - q.z0 - dz * t);
};
const curve = (b: number, pk: number, fall: number) => {
  const x = b / pk,
    X = abs(x);
  return X <= 1 ? (2 * x) / (1 + x * x) : sign(x) * (1 - fall * (1 - 1 / X));
};

/** Three ways the same ski can ride. `FEEL` itself stays the default. */
export const FEELS: Record<string, Feel> = {
  // glued to the water and forgiving: the stern hardly ever comes out, chop is ironed flat, mistakes cost little
  planted: {
    ...FEEL,
    deaden: 0.5,
    bars: 8,
    hull: 0.36,
    noz: 0.51,
    bite: 1.07,
    hold: 1.24,
    power: 0.46,
    drift: 0.38,
    spin: 0.85,
    lead: 0.06,
    steady: 4,
    plant: 0.85,
    pkF: 0.245,
    pkR: 0.235,
    fall: 0.28,
    bank: 0.17,
    lean: 0.12,
    stiff: 4,
    soft: 0.06,
    stick: 1.1,
    in: 0.48,
    soak: 0.55,
  },
  // slides early, far and slowly, and steers on the throttle: open it to hang the stern out, ease it to bring it in
  loose: {
    ...FEEL,
    bars: 8.5,
    hull: 0.36,
    noz: 0.36,
    bite: 0.95,
    hold: 0.94,
    power: 0.42,
    drift: 0.51,
    spin: 0.9,
    steady: 1.2,
    plant: 0.8,
    pkF: 0.255,
    pkR: 0.14,
    fall: 0.36,
    bank: 0.2,
    lean: 0.17,
    rollD: 6.5,
    stick: 0.5,
  },
  // sharp and light: quick hands, hard grip that lets go all at once, a hull that talks, big work from the rider's weight
  race: {
    ...FEEL,
    deaden: 0.2,
    bars: 15,
    shift: 12,
    hull: 0.37,
    noz: 0.395,
    bite: 1.34,
    hold: 1.2,
    power: 0.515,
    drift: 0.4,
    spin: 3,
    steady: 3,
    plant: 0.3,
    pkF: 0.153,
    pkR: 0.12,
    fall: 0.26,
    bank: 0.19,
    lean: 0.2,
    rollK: 36,
    rollD: 5,
    stiff: 6.5,
    soft: 0.025,
    stick: 0.45,
    wtW: 6.5,
    wtA: 2.8,
    soak: 0.6,
    whip: 1.4,
    brake: 9.5,
    trim: 0.065,
  },
};
