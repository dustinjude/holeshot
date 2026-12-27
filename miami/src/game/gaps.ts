// The gaps everybody on the bay knows: under a bridge, between two docks, over a bar. Kesia races him to them, he gets away through them, and Linwood learns which.
// The post at each one wears the colour of whoever was first through it last (save.marks).
import { type Band } from '../core/types.ts';
import { type Bay } from './bay.ts';

/** A gap: the line across it from one post to the other, and the post that wears the colour. */
export interface Gap { key: string; name: string; a: [x: number, z: number]; b: [x: number, z: number]; post: { x: number; z: number; r: number } }
export const GAPS: Gap[] = [];
/** The colours that are on the posts now. */
export function bands(_b: Bay): Band[] { return []; }
