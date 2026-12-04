// Shared CPU + GLSL Ocean Wave Math — guarantees jet ski buoyancy & water mesh match identically!

export const WATER_Y = -1.15;
let currentWaveScale = 1.0;

export function setWaveScale(s: number) {
  currentWaveScale = Math.max(0.55, Math.min(2.4, s));
}

export function getWaveScale(): number {
  return currentWaveScale;
}

export function waveHeight(x: number, z: number, t: number): number {
  const s1 = Math.sin(x * 0.055 + z * 0.028 + t * 1.45) * 0.34;
  const s2 = Math.cos(z * 0.068 - x * 0.032 - t * 1.15) * 0.24;
  const s3 = Math.sin((x - z) * 0.115 + t * 2.15) * 0.13;
  const s4 = Math.cos((x + z) * 0.19 - t * 2.65) * 0.06;
  // Calm the swell slightly right inside the sheltered marina slips & sandbar/stiltsville shallows
  const dMarina = Math.hypot(x, z + 4);
  const calm = dMarina < 28 ? 0.36 + 0.64 * Math.max(0, (dMarina - 12) / 16) : 1.0;
  return WATER_Y + (s1 + s2 + s3 + s4) * calm * currentWaveScale;
}

export function waveSlope(x: number, z: number, t: number): { nx: number; nz: number } {
  const e = 0.6;
  const hx = (waveHeight(x + e, z, t) - waveHeight(x - e, z, t)) / (2 * e);
  const hz = (waveHeight(x, z + e, t) - waveHeight(x, z - e, t)) / (2 * e);
  return { nx: -hx, nz: -hz };
}

export const WAVE_GLSL = /* glsl */ `
uniform float uWaveScale;
float waveH(vec2 p, float t) {
  float s1 = sin(p.x * 0.055 + p.y * 0.028 + t * 1.45) * 0.34;
  float s2 = cos(p.y * 0.068 - p.x * 0.032 - t * 1.15) * 0.24;
  float s3 = sin((p.x - p.y) * 0.115 + t * 2.15) * 0.13;
  float s4 = cos((p.x + p.y) * 0.19 - t * 2.65) * 0.06;
  float dM = length(p - vec2(0.0, -4.0));
  float calm = mix(0.36, 1.0, clamp((dM - 12.0) / 16.0, 0.0, 1.0));
  return (s1 + s2 + s3 + s4) * calm * uWaveScale;
}
`;
