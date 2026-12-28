// What a memory of a run looks like: a pale shape of light with nothing in it, brightest at its edges, so that the water shows through and nobody takes it for a ski.
// Each shape is drawn twice: first only its depth, so that no inside or far side shows through its front, then the light.
import * as THREE from 'three';
import { dress } from '../common.ts';
import { FIT } from './fit.ts';

const three = (a: number[]) => new THREE.Vector3(a[0], a[1], a[2]);
/** Where a ghost comes in the picture: after everything that is really there. */
const LAST = 900;

/** The materials of one ghost: `ski` for the hull, whose bars turn with the rider's hands, and `man` for whoever is on it. The first of each pair is drawn first. */
export function ghostly(bars: { value: number }) {
  const own = { uBars: bars, uAxis: { value: three(FIT.bars.axis).normalize() }, uPivot: { value: three(FIT.bars.pivot) } };
  const make = (hull: boolean, deep: boolean) => {
    const m = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: deep, colorWrite: !deep });
    if (hull) m.defines = { ...m.defines, HULL: 1 };
    return dress(m, function ghost(s) {
      Object.assign(s.uniforms, own);
      s.vertexShader = s.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
varying vec3 vOut,vEye;
#ifdef HULL
attribute vec4 _fin; uniform float uBars; uniform vec3 uAxis,uPivot;
vec3 about(vec3 v,vec3 k,float a){ float c=cos(a),s=sin(a); return v*c+cross(k,v)*s+k*dot(k,v)*(1.-c); }
#endif`,
        )
        .replace('#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )', '#if 1') // the slopes are wanted for the hull as well
        .replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\nvOut=transformedNormal;')
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
#ifdef HULL
if(_fin.z>.25&&_fin.z<.75) transformed=about(transformed-uPivot,uAxis,-uBars)+uPivot;
#endif`,
        )
        .replace('#include <project_vertex>', '#include <project_vertex>\nvEye=-mvPosition.xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOut,vEye;').replace(
        '#include <opaque_fragment>',
        `float edge=1.-abs(dot(normalize(vOut),normalize(vEye)));
// As bright as white paper would be in this light; by night it has a light of its own.
outgoingLight=(skyDiffuse(vec3(0.,1.,0.))*.9+uSunCol*.16)*vec3(.78,.94,1.)+vec3(.30,.42,.50)*uNight;
diffuseColor.a=.14+.66*edge*edge;
#include <opaque_fragment>`,
      );
    });
  };
  return { ski: [make(true, true), make(true, false)], man: [make(false, true), make(false, false)] };
}
/** Hangs a shape in the picture as a ghost: `make` builds the mesh for each of the two materials. */
export const twice = (m: THREE.Material[], make: (m: THREE.Material) => THREE.Mesh) =>
  m.map((q, i) => {
    const o = make(q);
    o.renderOrder = LAST + i;
    return o;
  });
