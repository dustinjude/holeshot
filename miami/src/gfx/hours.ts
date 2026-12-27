// The light at each hour. One of these sets everything: sun, sky, air, exposure, colour and the sea that goes with it.
//
// The numbers are in one scale. A white card square to the sun shows sunCol; a white card lying flat under the open sky, in shade, shows sky.gain.
// So sunCol over sky.gain is the contrast between sun and shade, and it is near what a light meter reads: about 5 to 1 at midday, 6 to 1 in the last sun.
// The scene is then multiplied by `exposure`, where .18 is middle grey (see film.ts).
export interface Hour {
  name: string;
  label: string;
  /** Degrees. Azimuth like a heading: 0 east, 90 south, 180 west, 270 north. By night this is the moon, at dusk the middle of the afterglow. */
  sun: [azimuth: number, height: number];
  /** Light on a surface that faces it. */
  sunCol: [number, number, number];
  sky: {
    /** The photograph in public/sky, without an ending. It is turned so that its sun is at ours. */
    file: string;
    /** How bright: the light on a flat card under the whole sky. */
    gain: number;
    /** Colour of the sky, laid over the photograph. */
    tint: [number, number, number];
    /** Brightness of the disc over sunCol, and its radius in degrees. 0 for none. */
    disc: number; size: number;
    /** The soft glow of the air round the sun, over sunCol. */
    glow: number;
    /** What the sky within some ten degrees of the sun is multiplied by: a film holds the colour of a low sun where the photograph went white. */
    near: [number, number, number];
    /** 0 to 1. */
    stars: number;
    /** The light of the city on the air above it. */
    city: [number, number, number];
  };
  /** How thick the air is a metre, how fast it thins with height, how much it glows toward the sun. */
  haze: [thick: number, fall: number, glow: number];
  /** How much of the sun a passing cloud takes from the ground, 0 to 1. */
  clouds: number;
  exposure: number;
  /** What the eye settles on: the usual brightness of the picture at this hour, exposed. Brighter views are held back a little, darker ones lifted. */
  eye: number;
  /** Lamps and windows, 0 to 1. */
  night: number;
  /** contrast and sat are round 1; warm and lift round 0. shade and light tint the dark and the bright end. */
  grade: { contrast: number; sat: number; warm: number; lift: number; shade?: [number, number, number]; light?: [number, number, number] };
  chop: number; surge: number;
}

export const HOURS: Record<string, Hour> = {
  noon: {
    name: 'noon', label: 'Midday',
    sun: [105, 48], sunCol: [5.4, 5.05, 4.5],
    sky: { file: 'noon', gain: .95, tint: [1, 1, 1], disc: 14, size: .36, glow: .05, near: [1, 1, 1], stars: 0, city: [0, 0, 0] },
    haze: [1 / 9000, 1 / 420, .25], clouds: .6, exposure: .41, eye: .3, night: 0,
    grade: { contrast: 1, sat: 1.1, warm: 0, lift: 0 }, chop: 1, surge: 1,
  },
  gold: {
    name: 'gold', label: 'Golden hour',
    sun: [201, 11], sunCol: [4.9, 2.75, 1.15],
    sky: { file: 'gold', gain: .66, tint: [1, 1, 1], disc: 16, size: .5, glow: .16, near: [.74, .52, .28], stars: 0, city: [0, 0, 0] },
    haze: [1 / 5200, 1 / 330, .8], clouds: .35, exposure: .42, eye: .3, night: .25,
    grade: { contrast: 1, sat: 1.16, warm: .04, lift: 0 }, chop: .9, surge: .9,
  },
  dusk: {
    name: 'dusk', label: 'Dusk',
    sun: [201, 7], sunCol: [.012, .006, .005],
    sky: { file: 'dusk', gain: .28, tint: [1.04, .93, 1.02], disc: 0, size: .4, glow: 0, near: [.8, .66, .6], stars: .15, city: [.02, .012, .008] },
    haze: [1 / 4800, 1 / 300, .3], clouds: 0, exposure: 1.1, eye: .3, night: .8,
    grade: { contrast: 1, sat: 1.12, warm: 0, lift: 0 }, chop: .45, surge: .6,
  },
  night: {
    name: 'night', label: 'Night',
    sun: [60, 38], sunCol: [.10, .125, .17],
    sky: { file: 'night', gain: .018, tint: [.56, .87, 1.45], disc: 26, size: .5, glow: .07, near: [1, 1, 1], stars: 1, city: [.055, .031, .020] },
    haze: [1 / 5200, 1 / 260, .2], clouds: .4, exposure: 3, eye: .12, night: 1,
    grade: { contrast: 1, sat: 1.1, warm: 0, lift: 0 }, chop: .6, surge: .7,
  },
};
