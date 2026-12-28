// What every kind of boat may be painted, and where its lamps are.

/** Hull and trim paints a kind may have: places in PAINTS (shade.ts). One pair is picked by the boat's number. */
export const LIVERY: Record<string, [hull: number, trim: number][]> = {
  tender: [[0, 0], [0, 3], [0, 14]],
  pontoon: [[0, 1], [11, 0], [1, 6], [7, 0], [3, 0]],
  console: [[2, 0], [0, 0], [1, 0], [7, 0], [6, 0], [5, 0], [3, 0], [10, 0], [14, 1], [0, 1]],
  patrol: [[14, 1]],
  sail: [[0, 1], [1, 0], [0, 8], [0, 11], [4, 0]],
  cruiser: [[0, 1], [0, 3], [1, 0], [12, 0], [0, 0]],
  fisher: [[0, 0], [2, 0], [1, 0], [14, 0], [4, 0]],
  tour: [[0, 10], [0, 8]],
  yacht: [[0, 0], [1, 0], [0, 0], [12, 0]],
  freighter: [[4, 5], [15, 6], [1, 5]],
  liner: [[0, 1]], liner2: [[0, 22]], cargo: [[3, 10]],
};
/** A boat with a paint of its own: what Boat.paint may say. `model`: it has a shape of its own as well, and lamps under that name in LAMPS. */
export interface Named { hull: number; trim: number; model?: string }
export const NAMED: Record<string, Named> = {
  white: { hull: 0, trim: 1 },
  grey: { hull: 20, trim: 3, model: 'grey' },         // Linwood's: older than the other patrol boats, driven by a jet, with one blue lamp that turns
  tow: { hull: 21, trim: 17, model: 'tow' },          // broad and low, with an amber lamp on a short mast
};
/** What the people aboard wear: places in PAINTS. */
export const SHIRTS = [0, 1, 2, 5, 6, 7, 8, 10, 11, 14, 17, 0];
/** The kinds that are drawn with the big ones, and so show in the reflections round the player. */
export const LARGE = new Set(['yacht', 'freighter', 'liner', 'liner2', 'cargo', 'tour']);

export type Rgb = readonly [number, number, number];
export const RED: Rgb = [6, .3, .15], GREEN: Rgb = [.2, 5, .9], STERN: Rgb = [5, 4.6, 3.61], WHITE: Rgb = [5, 4.6, 3.6], YELLOW: Rgb = [6, 3.6, .3], ORANGE: Rgb = [6, 1.8, .2];
export const TURNS: Rgb = [7, 3.1, .3];               // an amber lamp that turns
export const BLUE: Rgb = [.4, 1.4, 9], AMBER: Rgb = [5, 3, 1.3], GATE: Rgb = [5.5, 5.2, 4.6];

/** Race buoys: the paint (a place in PAINTS) and the lamp on top. */
export const BUOY = { red: { paint: 16, lamp: RED }, yellow: { paint: 17, lamp: YELLOW }, orange: { paint: 18, lamp: ORANGE } };

export type Lamp = [x: number, y: number, z: number, colour: Rgb, size: number];
/** A row of lamps along both sides of a deck. */
function row(from: number, to: number, step: number, y: number, z: number, colour: Rgb, size: number) {
  const l: Lamp[] = [];
  for (let x = from; x <= to; x += step) l.push([x, y, -z, colour, size], [x, y, z, colour, size]);
  return l;
}
/** A string of lamps that hangs between two spots, `sag` metres deep in the middle. tools/boats/boats.py hangs its wire and its bulbs in the same places. */
type Spot3 = [x: number, y: number, z: number];
function string(a: Spot3, b: Spot3, sag: number, n: number) {
  const l: Lamp[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    l.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - sag * 4 * u * (1 - u), a[2] + (b[2] - a[2]) * u, BULB, .42]);
  }
  return l;
}
export const BULB: Rgb = [5.2, 3.3, 1.35], DECK: Rgb = [4.6, 3.5, 2.1];
/** The strings that are lit when a boat has every light on: from the bow over the arch to the stern, and round the roof. */
export const STRINGS: Record<string, Lamp[]> = {
  cruiser: [
    ...string([7.1, 2.75, 0], [-3.95, 5.1, 0], .75, 17), ...string([-3.95, 5.1, 0], [-7.6, 2.0, 0], .3, 7),
    ...string([1.7, 3.5, -1.85], [-5.4, 3.5, -1.95], .16, 11), ...string([1.7, 3.5, 1.85], [-5.4, 3.5, 1.95], .16, 11),
  ],
};

/** Navigation and other lamps: x, y, z on the boat, colour, size. Red on the left side, green on the right, white behind and on top. */
export const LAMPS: Record<string, Lamp[]> = {
  tender: [[-2.5, 1.76, 0, WHITE, .5]],
  pontoon: [[-2.2, 2.92, 0, WHITE, .5], [3.4, 1.4, -1.1, RED, .45], [3.4, 1.4, 1.1, GREEN, .45]],
  console: [[-.9, 3.25, 0, WHITE, .55], [3.9, 1.5, -.5, RED, .45], [3.9, 1.5, .5, GREEN, .45]],
  patrol: [[-1.1, 3.24, 0, WHITE, .5], [4.2, 1.5, -.45, RED, .45], [4.2, 1.5, .45, GREEN, .45], [-.35, 2.75, -.4, BLUE, 1.5], [-.35, 2.75, .4, BLUE, 1.5]],
  sail: [[.6, 17.3, 0, WHITE, .55], [5.7, 1.7, -.2, RED, .45], [5.7, 1.7, .2, GREEN, .45]],
  cruiser: [[-3.95, 4.55, 0, WHITE, .6], [5.6, 2.4, -1.1, RED, .5], [5.6, 2.4, 1.1, GREEN, .5], [-4.2, 3.15, 0, AMBER, 1.1]],
  fisher: [[-1.8, 8.16, 0, WHITE, .6], [2, 4.2, -1.95, RED, .5], [2, 4.2, 1.95, GREEN, .5], [-3.9, 3.4, 0, AMBER, 1.2]],
  tour: [[5.3, 8.05, 0, WHITE, .7], [8.2, 5.4, -1.7, RED, .6], [8.2, 5.4, 1.7, GREEN, .6]],
  yacht: [[-4.6, 13.35, 0, WHITE, .8], [5, 7.6, -3.9, RED, .7], [5, 7.6, 3.9, GREEN, .7], [-18, 5.1, 0, AMBER, 2.2], [-12.5, 7.7, 0, AMBER, 2]],
  freighter: [[-15, 13.1, 0, WHITE, .8], [-13, 7.4, -3.3, RED, .7], [-13, 7.4, 3.3, GREEN, .7], [-10.8, 4.6, -1.6, AMBER, 1.6]],
  grey: [[-.5, 3.55, 0, WHITE, .5], [4.2, 1.5, -.45, RED, .45], [4.2, 1.5, .45, GREEN, .45], [.35, 3.42, 0, BLUE, 1.6]],
  tow: [[-1.6, 4.05, 0, TURNS, 1.5], [3.9, 1.45, -.8, RED, .45], [3.9, 1.45, .8, GREEN, .45], [-2.7, 3.0, 0, AMBER, 1.1]],
  // The ships: masthead, sides and stern as the law of the sea has them; and the lamps that tools/boats/ships.py hangs over the open gallery and along the top deck.
  liner2: [[62.4, 67, 0, WHITE, 2.6], [-62.5, 69.4, 0, WHITE, 2.6], [89.6, 37.4, -21.6, RED, 2.6], [89.6, 37.4, 21.6, GREEN, 2.6], [-141.5, 20, 0, STERN, 2.4],
    ...row(-124.06, 82, 7, 20.5, 15.8, DECK, 1.0), ...row(-116.06, 75, 9, 50.2, 16.8, DECK, 1.1)],
  liner: [[74, 71, 0, WHITE, 2.6], [-72, 74, 0, WHITE, 2.6], [102.8, 40.5, -24, RED, 2.6], [102.8, 40.5, 24, GREEN, 2.6], [-162, 20, 0, STERN, 2.4],
    ...row(-143.59, 95, 7, 20.5, 18.3, DECK, 1.0), ...row(-135.59, 87, 9, 56.1, 19.3, DECK, 1.1)],
};
