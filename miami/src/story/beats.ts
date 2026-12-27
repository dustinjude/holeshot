// The beats of the first week, in order. See week.ts for what a beat is, and docs/GAME.md for the story they tell.
import { type Beat } from './week.ts';
import { THURSDAY } from './thursday.ts';
import { FRIDAY } from './friday.ts';
import { SATURDAY } from './saturday.ts';
import { SUNDAY } from './sunday.ts';

export const BEATS: Beat[] = [...THURSDAY, ...FRIDAY, ...SATURDAY, ...SUNDAY];
