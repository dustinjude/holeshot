// The strip: an eighth of a mile from the end of his dock to the low bridge, straight and clear. He stops on the line, points at the bridge and opens it: his last run
// rides beside him as a pale ski, and while he coasts a card says what the last change was worth.
import { type Bay, type Board } from './bay.ts';

/** Where the run begins, which way it points, and how long it is to the middle span of the bridge. */
export const STRIP = { x: -128, z: -98, yaw: 205 * Math.PI / 180, long: 201 };

export class Strip {
  /** A run is going on, or he is on the line. */
  on = false;
  private bay: Bay;
  constructor(bay: Bay) { this.bay = bay; }
  tick(_dt: number) { /* still to come */ void this.bay; }
  board(): Board | null { return null; }
}
