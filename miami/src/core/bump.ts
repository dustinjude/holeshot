// Skis running into each other, into boats and into buoys. Called once a tick, after every ski has moved.
import { type Boat } from './types.ts';
import { type Ski } from './craft.ts';
/** A thing that floats and gives: a race buoy, a channel mark. */
export interface Float { x: number; z: number; r: number; kind: 'buoy' | 'mark' }
export function bump(skis: Ski[], boats: Boat[], floats: Float[]) { void skis; void boats; void floats; }
