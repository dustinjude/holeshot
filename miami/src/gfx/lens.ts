// Water on the lens: drops that hit when the camera meets spray, creep and run with the wind of the ride, and are gone within two seconds.
// They are drawn into a small picture of their own (stage.lens). Red and green say which way the drop bends what is behind it, blue how much; the last pass
// in stage.ts does the bending. With a dry lens there is no picture and nothing to pay.
import * as THREE from 'three';
import { type View } from './stage.ts';
import { clamp, smooth } from '../core/types.ts';
import { type World } from '../core/world.ts';

const MOST = 44, HIGH = 576;                  // drops at once, and how tall the picture is
const { min, max, hypot, random, sin, cos, atan2 } = Math;

const VERT = /* glsl */`
attribute vec4 a,b; varying vec2 vP; varying vec4 vB; varying float vL; uniform float aspect;
void main(){ // a: middle (0 to 1, up), radius as a share of the height, how long its tail is in radii. b: which way it runs, how wet, 1 for a film, its own number
  float c=cos(b.x),s=sin(b.x); vec2 q=position.xy*1.1; if(b.z<.5) q.x=q.x>0.?q.x:q.x*(1.+a.w); vP=q; vB=b; vL=1.+a.w; vec2 o=vec2(c*q.x-s*q.y,s*q.x+c*q.y)*a.z;
    gl_Position=vec4((a.xy+o/vec2(aspect,1.))*2.-1.,0.,1.); }`;
const FRAG = /* glsl */`
varying vec2 vP; varying vec4 vB; varying float vL;
float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
void main(){ float c=cos(vB.x),s=sin(vB.x); vec2 g; float k;
  if(vB.z>.5){ // a film running off: long ripples, thinning to nothing at its edges
    vec2 p=vP*vec2(2.2,7.)+vB.w*40.; float e=.12,m=n(p)+.5*n(p*2.3); g=vec2(n(p+vec2(e,0.))+.5*n((p+vec2(e,0.))*2.3)-m,n(p+vec2(0.,e))+.5*n((p+vec2(0.,e))*2.3)-m)*3.;
      k=(1.-smoothstep(.2,1.,length(vP)))*smoothstep(.35,.9,m);
  } else { // a drop: a bulging lens, round in front, with a slightly uneven outline. One that runs has a tail that narrows and thins; one that sits still is round behind too
    vec2 p=vP; k=1.; if(p.x<0.){ p.y/=mix(1.,.30,smoothstep(0.,2.6,-p.x)); p.x/=vL; k=1.-min(1.,(vL-1.)*.5)*smoothstep(.2,1.,-p.x); }
      float d=length(p)*(1.+.16*(n(vP*2.3+vB.w*50.)-.5)); g=-p*(.55+.45*d*d); k*=1.-smoothstep(.72,1.,d); }
  g=vec2(c*g.x-s*g.y,s*g.x+c*g.y); gl_FragColor=vec4(clamp(g*.5+.5,0.,1.),clamp(vB.y,0.,1.),k*smoothstep(0.,.25,vB.y)); }`;

interface Bead { x: number; y: number; r: number; age: number; life: number; vx: number; vy: number; film: number; n: number; wet: number }

export function makeLens() {
  const beads: Bead[] = Array.from({ length: MOST }, () => ({ x: 0, y: 0, r: 0, age: 1, life: 0, vx: 0, vy: 0, film: 0, n: 0, wet: 0 }));
    let rt: THREE.WebGLRenderTarget | null = null, live = 0, debt = 0, hold = 0;
  const data = new Float32Array(MOST * 8), buf = new THREE.InstancedInterleavedBuffer(data, 8, 1), geo = new THREE.InstancedBufferGeometry();
    buf.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); geo.setIndex([0, 1, 2, 0, 2, 3]);
    geo.setAttribute('a', new THREE.InterleavedBufferAttribute(buf, 4, 0)); geo.setAttribute('b', new THREE.InterleavedBufferAttribute(buf, 4, 4));
  const mat = new THREE.ShaderMaterial({ uniforms: { aspect: { value: .46 } }, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthTest: false,
    depthWrite: false }), mesh = new THREE.Mesh(geo, mat), scene = new THREE.Scene(), cam = new THREE.Camera(), was = new THREE.Color(),
    flat = new THREE.Color().setRGB(.5, .5, 0); mesh.frustumCulled = false; scene.add(mesh);
  /** One more drop. Where the way ahead is (the middle), it is small and dries at once. */
  const hit = (size: number, film = 0) => {
    let b = beads[0]; for (const q of beads) if (q.age >= q.life) { b = q; break; } else if (q.age / q.life > b.age / b.life) b = q;
    b.x = random(); b.y = random() * 1.02; const way = 1 - smooth(.14, .34, hypot((b.x - .5) * .8, b.y - .50));
      b.r = film ? .16 + .14 * random() : size * (.5 + random() ** 2 * 1.3) * (1 - .55 * way); b.age = 0;
      b.life = film ? .45 + .35 * random() : (.55 + 1.2 * random()) * (1 - .6 * way); b.vx = b.vy = 0; b.film = film; b.n = random();
      b.wet = film ? .32 * (1 - .6 * way) : .75 + .25 * random(); };

  return {
    update(v: View, world: World) {
      void world; const dt = min(.05, v.dt), s = v.skis.find(q => q.me); if (!s || dt <= 0) return;
        const c = s.craft, sp = smooth(3, 32, c.speed), eye = v.cam.position, close = hypot(eye.x - c.x, eye.z - c.z) < 12; let rate = 0, film = 0;
      if (close) {
        rate = sp * .5 + min(1, Math.abs(c.vyaw * c.speed) / 16) * 5 * sp;
        for (const h of v.shocks) if (v.skis[h.ski] === s) { if (h.kind === 'slap') { if (random() < h.force * .5) hit(.010);
          } else if (h.force > .12) { const n = 3 + 15 * h.force; for (let i = 0; i < n; i++) hit(.009 + .010 * h.force * random()); if (h.force > .45) { hit(0, 1);
          hit(0, 1); } } }
        // in somebody's jet, or in the sheet off their side
        for (const q of v.skis) { if (q === s || q.ghost) continue; const o = q.craft, C = cos(o.yaw), S = sin(o.yaw), dx = eye.x - o.x, dz = eye.z - o.z,
          back = -(dx * C + dz * S), side = Math.abs(-dx * S + dz * C); if (back < 1 || back > 17 || o.speed < 5) continue;
          const jet = (1 - smooth(.9 + back * .10, 1.8 + back * .16, side)) * o.throttle * (o.air < .05 ? 1 : 0) * smooth(17, 7, back),
            sheet = back < 8 ? (1 - smooth(2.5, 5, side)) * .25 : 0; rate += jet * 34 + sheet * 16; film = max(film, jet); }
        for (const b of v.boats) { if (b.speed < 4) continue; const C = cos(b.yaw), S = sin(b.yaw), dx = eye.x - b.x, dz = eye.z - b.z, along = dx * C + dz * S,
          side = Math.abs(-dx * S + dz * C); if (along < b.len * .3 && along > -b.len * .8 && side < b.beam * .5 + 3.5) rate += 9; }
      }
      debt += min(38, rate) * dt; while (debt > 1) { debt--; hit(.009 + .007 * random()); } hold -= dt; if (film > .55 && hold < 0) { hit(0, 1); hold = .28; }
      live = 0; const aspect = v.cam.aspect; mat.uniforms.aspect.value = aspect;
      for (const b of beads) {
        // the wind pushes them out from the middle and back; without it they run down
        if (b.age >= b.life) continue; b.age += dt; const left = 1 - b.age / b.life; if (left <= 0) continue;
        const heavy = b.film ? 1.2 : smooth(.007, .022, b.r), dx = (b.x - .5) * aspect, dy = b.y - .56, l = max(.08, hypot(dx, dy)),
          go = heavy * (.35 + .65 * max(0, sin(b.age * 9 + b.n * 40))), wx = dx / l * .62 * sp * go, wy = (dy / l * .5 * sp - .42 * (1.15 - sp)) * go,
          e = min(1, dt * 8);
        b.vx += (wx - b.vx) * e; b.vy += (wy - b.vy) * e; b.x += b.vx * dt / aspect; b.y += b.vy * dt; const run = hypot(b.vx, b.vy), i = 8 * live++;
        data[i] = b.x; data[i + 1] = b.y; data[i + 2] = b.r * (b.film ? 1 + b.age : .55 + .45 * clamp(left * 2.2, 0, 1)) * (b.film ? 1 : min(1, .6 + b.age * 14));
          data[i + 3] = min(3.2, run * .055 / max(.004, b.r)); data[i + 4] = b.film ? atan2(dy, dx) : run > .01 ? atan2(b.vy, b.vx) : -1.57;
          data[i + 5] = b.wet * min(1, left * 2.6); data[i + 6] = b.film; data[i + 7] = b.n;
      }
      geo.instanceCount = live; if (live) buf.needsUpdate = true;
    },
    draw(v: View) {
      if (!live && rt) { v.stage.lens = null; return; }
      if (!live) geo.instanceCount = 1;           // the very first picture, behind the cover: one drop of no size, so that nothing has to be built at the first splash
      const r = v.stage.r, w = max(16, Math.round(HIGH * min(2, v.cam.aspect)));
        rt ??= new THREE.WebGLRenderTarget(w, HIGH, { depthBuffer: false, generateMipmaps: false }); if (rt.width !== w) rt.setSize(w, HIGH);
      r.getClearColor(was); const a = r.getClearAlpha(); r.setRenderTarget(rt); r.setClearColor(flat, 1); r.clear(true, false, false); r.render(scene, cam);
        r.setClearColor(was, a); r.setRenderTarget(null); v.stage.lens = live ? rt.texture : null;
    },
  };
}
