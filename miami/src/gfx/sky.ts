// The sky: for now the library's computed one. It is drawn last, behind everything, and once more into the cubes that light the rest.
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { PROBE, U } from './common.ts';
import { type Part, type View } from './stage.ts';
export function makeSky(): Part & { disc(on: boolean): void } {
  const sky = new Sky(); sky.scale.setScalar(8000); sky.layers.enable(PROBE); sky.renderOrder = 100; sky.frustumCulled = false; const u = sky.material.uniforms as Record<string, THREE.IUniform>; const gain = { value: 1 }; sky.material.toneMapped = false;
  sky.material.onBeforeCompile = s => { s.uniforms.gain = gain; s.fragmentShader = 'uniform float gain;\n' + s.fragmentShader.replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb*=gain;').replace('#include <colorspace_fragment>', ''); };
  return { name: 'sky', object: sky, disc(on) { if (u.showSunDisc) u.showSunDisc.value = on ? 1 : 0; }, hour(h) { u.turbidity.value = h.sky.turbidity ?? 3; u.rayleigh.value = h.sky.rayleigh ?? 2; u.mieCoefficient.value = h.sky.mie ?? .003; u.mieDirectionalG.value = .8; u.sunPosition.value.copy(U.uSun.value); gain.value = h.sky.gain ?? 1; if (u.cloudCoverage) { u.cloudCoverage.value = .42; u.cloudDensity.value = .5; u.cloudElevation.value = .5; } }, update(v: View) { sky.position.set(v.cam.position.x, 0, v.cam.position.z); if (u.time) u.time.value = v.t; } };
}
