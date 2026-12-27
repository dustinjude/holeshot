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
  liner: [[0, 1]], liner2: [[0, 4]], cargo: [[3, 10]],
};
/** What the people aboard wear: places in PAINTS. */
export const SHIRTS = [0, 1, 2, 5, 6, 7, 8, 10, 11, 14, 17, 0];
/** The kinds that are drawn with the big ones, and so show in the reflections round the player. */
export const LARGE = new Set(['yacht', 'freighter', 'liner', 'liner2', 'cargo', 'tour']);

export type Rgb = readonly [number, number, number];
const RED: Rgb = [6, .3, .15], GREEN: Rgb = [.2, 5, .9], WHITE: Rgb = [5, 4.6, 3.6], YELLOW: Rgb = [6, 3.6, .3], ORANGE: Rgb = [6, 1.8, .2];
export const BLUE: Rgb = [.4, 1.4, 9], AMBER: Rgb = [5, 3, 1.3], GATE: Rgb = [5.5, 5.2, 4.6];

/** Race buoys: the paint (a place in PAINTS) and the lamp on top. */
export const BUOY = { red: { paint: 16, lamp: RED }, yellow: { paint: 17, lamp: YELLOW }, orange: { paint: 18, lamp: ORANGE } };

/** Navigation and other lamps: x, y, z on the boat, colour, size. Red on the left side, green on the right, white behind and on top. */
export const LAMPS: Record<string, [x: number, y: number, z: number, colour: Rgb, size: number][]> = {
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
};
