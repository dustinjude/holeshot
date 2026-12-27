// The light at each hour. One of these sets everything: sun, air, exposure, colour. Tuned by eye, against photographs of the real place.
export interface Hour {
  name: string; label: string;
  sun: [azimuth: number, height: number];    // degrees. Azimuth like a heading: 0 east, 90 south, 180 west, 270 north. By night this is the moon
  sunCol: [number, number, number];          // light on a surface that faces it
  sky: { file?: string; turn?: number; gain?: number; turbidity?: number; rayleigh?: number; mie?: number }; // a photograph of a sky, turned to put its sun in the right place, or a computed one
  haze: [thick: number, fall: number, glow: number]; exposure: number; night: number;
  grade: { contrast: number; sat: number; warm: number; lift: number };
  chop: number; surge: number;               // the sea that goes with it
}
export const HOURS: Record<string, Hour> = {
  noon: { name: 'noon', label: 'Midday', sun: [105, 58], sunCol: [6.2, 5.9, 5.4], sky: { turbidity: 2.2, rayleigh: 1.1, mie: .003, gain: 1 }, haze: [1 / 6500, 1 / 420, .3], exposure: .62, night: 0, grade: { contrast: 1.04, sat: 1.08, warm: 0, lift: 0 }, chop: 1, surge: 1 },
  gold: { name: 'gold', label: 'Golden hour', sun: [201, 9], sunCol: [6.4, 4.2, 2.3], sky: { turbidity: 3.2, rayleigh: 2.3, mie: .0028, gain: 1 }, haze: [1 / 4600, 1 / 380, .8], exposure: .8, night: .25, grade: { contrast: 1.06, sat: 1.1, warm: .04, lift: 0 }, chop: .9, surge: .9 },
  night: { name: 'night', label: 'Night', sun: [60, 38], sunCol: [.05, .06, .09], sky: { turbidity: 1, rayleigh: .2, mie: .001, gain: .02 }, haze: [1 / 5200, 1 / 300, .2], exposure: 2.6, night: 1, grade: { contrast: 1.05, sat: 1.1, warm: 0, lift: .002 }, chop: .6, surge: .7 },
};
