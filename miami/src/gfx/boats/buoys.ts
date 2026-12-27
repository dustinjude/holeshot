// The buoys of a race course, as the game lays them and gfx/boats.ts draws them. No picture in here, so the tests can use it too.
import { type Float } from '../../core/bump.ts';

/** A race buoy. Red is left on your left, yellow on your right. */
export interface RaceBuoy extends Float { colour?: 'red' | 'yellow' | 'orange' }
/** Race buoys for a course, ready for Sim.floats and for `buoys` of the boats part: x, z and which way it is turned, -1 left (red) or 1 right (yellow). */
export const makeBuoys = (spots: { x: number; z: number; turn: number }[]): RaceBuoy[] =>
  spots.map(b => ({ x: b.x, z: b.z, r: .7, kind: 'buoy', colour: b.turn < 0 ? 'red' : 'yellow' }));
