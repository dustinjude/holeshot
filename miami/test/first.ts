// The first ride of all: somebody who only steers at the marker and holds the throttle gets from the port to the crew without touching anything that stands still.
// Boats are another matter: this rider does not look out for them, so what he does to them is only told.
import { check, done, load } from './node.ts';
import { FEELS, Ski } from '../src/core/craft.ts';
import { TICK } from '../src/core/sea.ts';
import { bump } from '../src/core/bump.ts';
import { Traffic } from '../src/core/traffic.ts';
import { FIRST, PLACES } from '../src/game/places.ts';
import { clamp, wrapPi } from '../src/core/types.ts';

const { world, sea } = await load();
const [x0, z0, h0] = PLACES.find(p => p.key === 'port')!.at;
for (const [name, feel] of Object.entries(FEELS))
  for (const hold of [1, .7]) {
    const traffic = new Traffic(sea, world), me = new Ski(sea, world);
    traffic.fill(); me.feel = feel; me.boats = traffic.boats; me.place(x0, z0, h0 * Math.PI / 180);
    let i = 0, t = 0, solid = 0, boats = 0;
    for (; i < FIRST.length && t < 240; t += TICK) {
      const a = FIRST[i], b = FIRST[i + 1] ?? { x: -792, z: 673 }, d = Math.hypot(a.x - me.x, a.z - me.z);
      if (d < a.r || Math.hypot(b.x - me.x, b.z - me.z) < Math.hypot(b.x - a.x, b.z - a.z)) { i++; continue; }
      const turn = wrapPi(Math.atan2(a.z - me.z, a.x - me.x) - me.yaw);
      me.hits.length = 0; sea.step(me.x, me.z, [me.press()]); traffic.tick(TICK, me.x, me.z);
      me.tick(TICK, { steer: clamp(turn * 2.2, -1, 1), throttle: hold, brake: 0, weight: 0 });
      bump([me], traffic.boats, traffic.marks);
      for (const h of me.hits) { if (h.kind === 'boat') boats++; else if (h.kind === 'wall' || h.kind === 'dock' || h.kind === 'beach' || h.kind === 'buoy') solid++; }
    }
    check(`${name}, throttle ${hold}: reaches the crew`, i === FIRST.length && !solid, `${t.toFixed(0)} s, ${boats} knocks against boats`);
  }
done();
