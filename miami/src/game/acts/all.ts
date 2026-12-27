// Everything that can come up on the water. The director picks from this list.
import { type Act } from '../director.ts';
import { Gap } from './gap.ts';
import { Look } from './look.ts';
import { Round } from './round.ts';
import { Ship } from './ship.ts';
import { Yacht } from './yacht.ts';

export const ACTS: Act[] = [new Look(), new Round(), new Ship(), new Yacht(), new Gap()];
