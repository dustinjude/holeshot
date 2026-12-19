import * as THREE from "three";
import type { TimeOfDay, WeatherMode } from "../types";
import { setWaveScale, WATER_Y, WAVE_GLSL } from "./waves";

interface SkyPalette {
  zenith: string;
  horizon: string;
  sunCol: string;
  sunDir: [number, number, number];
  fogCol: string;
  fogDensity: number;
  deep: string;
  shallow: string;
  hemiSky: number;
  hemiGnd: number;
  hemiInt: number;
  sunInt: number;
  rimCol: number;
  rimInt: number;
  exposure: number;
  nightFactor: number;
  warmFactor: number;
}

const PALETTES: Record<TimeOfDay, SkyPalette> = {
  dawn: {
    zenith: "#254980",
    horizon: "#f8b892",
    sunCol: "#ffdca8",
    sunDir: [0.58, 0.24, -0.78],
    fogCol: "#d8a894",
    fogDensity: 0.0020,
    deep: "#0d3d5c",
    shallow: "#2da6a8",
    hemiSky: 0xffd7b8,
    hemiGnd: 0x3a6472,
    hemiInt: 1.05,
    sunInt: 2.45,
    rimCol: 0x99d6ff,
    rimInt: 0.72,
    exposure: 1.08,
    nightFactor: 0.08,
    warmFactor: 0.65
  },
  noon: {
    zenith: "#1862b8",
    horizon: "#a4def0",
    sunCol: "#fff8e4",
    sunDir: [0.36, 0.72, -0.58],
    fogCol: "#9fd6e8",
    fogDensity: 0.0013,
    deep: "#074b78",
    shallow: "#22cbd4",
    hemiSky: 0xdff4ff,
    hemiGnd: 0x2c8a98,
    hemiInt: 1.15,
    sunInt: 2.75,
    rimCol: 0xbcecff,
    rimInt: 0.68,
    exposure: 1.05,
    nightFactor: 0.0,
    warmFactor: 0.15
  },
  sunset: {
    zenith: "#1b1c4a",
    horizon: "#ff6e54",
    sunCol: "#ffb366",
    sunDir: [-0.46, 0.15, -0.87],
    fogCol: "#8f4552",
    fogDensity: 0.0020,
    deep: "#10284a",
    shallow: "#25889c",
    hemiSky: 0xffae82,
    hemiGnd: 0x2a314c,
    hemiInt: 1.02,
    sunInt: 2.55,
    rimCol: 0x5ce0ff,
    rimInt: 0.78,
    exposure: 1.12,
    nightFactor: 0.22,
    warmFactor: 0.95
  },
  night: {
    zenith: "#040814",
    horizon: "#15233d",
    sunCol: "#bdd6ff",
    sunDir: [0.28, 0.48, -0.83],
    fogCol: "#0b1426",
    fogDensity: 0.0029,
    deep: "#041224",
    shallow: "#0d3852",
    hemiSky: 0x4b74b8,
    hemiGnd: 0x101c30,
    hemiInt: 0.95,
    sunInt: 1.35,
    rimCol: 0x35e2f5,
    rimInt: 0.88,
    exposure: 1.22,
    nightFactor: 1.0,
    warmFactor: 0.10
  }
};

function createWaterDetailTex(): THREE.DataTexture {
  const N = 128;
  const data = new Uint8Array(N * N * 4);
  const hash = (x: number, y: number) => {
    const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
    return s - Math.floor(s);
  };
  const h = new Float32Array(N * N);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      let v = 0;
      for (const [f, a] of [[4, 0.5], [8, 0.28], [16, 0.14], [32, 0.08]]) {
        const fx = (x / N) * f, fy = (y / N) * f;
        const ix = Math.floor(fx), iy = Math.floor(fy);
        const tx = fx - ix, ty = fy - iy;
        const ux = tx * tx * (3 - 2 * tx), uy = ty * ty * (3 - 2 * ty);
        const x0 = ix % f, x1 = (ix + 1) % f;
        const y0 = iy % f, y1 = (iy + 1) % f;
        const a0 = hash(x0, y0), a1 = hash(x1, y0);
        const b0 = hash(x0, y1), b1 = hash(x1, y1);
        v += ((a0 + (a1 - a0) * ux) * (1 - uy) + (b0 + (b1 - b0) * ux) * uy) * a;
      }
      h[y * N + x] = v;
    }
  }
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const idx = y * N + x;
      const dx = (h[y * N + ((x + 1) % N)] - h[y * N + ((x + N - 1) % N)]) * 2.4;
      const dy = (h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x]) * 2.4;
      data[idx * 4] = Math.max(0, Math.min(255, Math.round((dx * 0.5 + 0.5) * 255)));
      data[idx * 4 + 1] = Math.max(0, Math.min(255, Math.round((dy * 0.5 + 0.5) * 255)));
      data[idx * 4 + 2] = Math.max(0, Math.min(255, Math.round(h[idx] * 255)));
      data[idx * 4 + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

export class EngineRenderer {
  public readonly renderer: THREE.WebGLRenderer;
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;
  public readonly sun: THREE.DirectionalLight;
  public readonly hemi: THREE.HemisphereLight;
  public readonly rim: THREE.DirectionalLight;
  public readonly skyMesh: THREE.Mesh;
  public readonly skyMat: THREE.ShaderMaterial;
  public readonly waterMesh: THREE.Mesh;
  public readonly waterMat: THREE.ShaderMaterial;
  public readonly stars: THREE.Points;
  public readonly pmrem: THREE.PMREMGenerator;
  private envRT: THREE.WebGLRenderTarget | null = null;
  private sunDir = new THREE.Vector3();
  public timeOfDay: TimeOfDay = "noon";
  public currentDpr = 1.5;
  private maxDpr = 1.5;
  private isSoftwareGl = false;
  private govAccum = 0;
  private govFrames = 0;
  private govSlowStreak = 0;
  private govFastStreak = 0;

  constructor(canvas: HTMLCanvasElement) {
    const isMobile = (navigator.maxTouchPoints || 0) > 0 || window.innerWidth < 900;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !isMobile,
      powerPreference: "high-performance",
      alpha: false
    });

    const glCtx = this.renderer.getContext();
    const dbg = glCtx.getExtension("WEBGL_debug_renderer_info");
    const gpuStr = dbg ? String(glCtx.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || "") : "";
    this.isSoftwareGl = /swiftshader|llvmpipe|software/i.test(gpuStr);

    const nativeDpr = window.devicePixelRatio || 1;
    this.maxDpr = this.isSoftwareGl ? 1.0 : Math.min(nativeDpr, isMobile ? 1.5 : 1.75);
    this.currentDpr = this.maxDpr;
    this.renderer.setPixelRatio(this.currentDpr);
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x9fd6e8, 0.0014);

    const aspect = Math.max(1, window.innerWidth) / Math.max(1, window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(aspect < 1 ? 62 : 50, aspect, 0.3, 1400);

    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.pmrem.compileEquirectangularShader();

    // 3-Point Coastal Lighting + Lean 1024px Sun Shadow Camera (disabled during water racing for max 60fps!)
    this.hemi = new THREE.HemisphereLight(0xdff4ff, 0x2c8a98, 1.15);
    this.scene.add(this.hemi);

    this.sun = new THREE.DirectionalLight(0xfff8e4, 2.75);
    this.sun.castShadow = !this.isSoftwareGl;
    this.sun.shadow.mapSize.set(1024, 1024);
    this.sun.shadow.camera.left = -28;
    this.sun.shadow.camera.right = 28;
    this.sun.shadow.camera.top = 28;
    this.sun.shadow.camera.bottom = -28;
    this.sun.shadow.camera.near = 6;
    this.sun.shadow.camera.far = 140;
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.04;
    this.scene.add(this.sun);
    this.scene.add(this.sun.target);

    this.rim = new THREE.DirectionalLight(0x5ce0ff, 0.72);
    this.scene.add(this.rim);

    // GLSL Atmospheric Cloud Sky Dome
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uT: { value: 0 },
        uZen: { value: new THREE.Color("#1b1c4a") },
        uHor: { value: new THREE.Color("#ff6e54") },
        uSun: { value: new THREE.Vector3(-0.46, 0.15, -0.87).normalize() },
        uSunCol: { value: new THREE.Color("#ffb366") },
        uNight: { value: 0.22 },
        uWarm: { value: 0.95 }
      },
      vertexShader: /* glsl */ `
        varying vec3 vD;
        void main() {
          vD = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uZen, uHor, uSun, uSunCol;
        uniform float uT, uNight, uWarm;
        varying vec3 vD;
        float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float vn(vec2 p){
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x),
            mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }
        void main() {
          vec3 d = normalize(vD);
          float y = max(d.y, 0.0);
          vec3 col = mix(uHor, uZen, pow(y, 0.50));
          float s = max(dot(d, uSun), 0.0);
          // Rich horizon twilight glow + crisp solar/lunar corona
          col += uSunCol * (pow(s, 5.0) * 0.28 * uWarm * exp(-y * 3.0));
          col += uSunCol * (pow(s, mix(1400.0, 2400.0, uNight)) * 2.6 + pow(s, 120.0) * 0.36 + pow(s, 14.0) * 0.12);
          // Drifting multi-octave coastal clouds
          vec2 cp = d.xz / (y + 0.17) * 1.45 + vec2(uT * 0.008, uT * 0.003);
          float c = vn(cp) * 0.54 + vn(cp * 2.1 + 3.2) * 0.29 + vn(cp * 4.3 + 7.1) * 0.17;
          float mask = smoothstep(0.52, 0.76, c) * smoothstep(0.02, 0.20, y);
          vec3 cCol = mix(vec3(0.97, 0.98, 1.0), uSunCol, 0.42 * uWarm + 0.32 * pow(s, 3.0));
          cCol = mix(cCol, vec3(0.14, 0.22, 0.36), uNight * 0.85);
          col = mix(col, cCol, mask * mix(0.75, 0.32, uNight));
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    this.skyMesh = new THREE.Mesh(new THREE.SphereGeometry(950, 32, 18), this.skyMat);
    this.skyMesh.frustumCulled = false;
    this.scene.add(this.skyMesh);

    // Night Starfield
    const starPos: number[] = [];
    for (let i = 0; i < 420; i++) {
      const th = (i * 2.39996) % (Math.PI * 2);
      const ph = 0.16 + ((i * 0.6180339) % 1) * 1.28;
      starPos.push(Math.cos(th) * Math.cos(ph) * 860, Math.sin(ph) * 860, Math.sin(th) * Math.cos(ph) * 860);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.Float32BufferAttribute(starPos, 3));
    this.stars = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ color: 0xfff4e0, size: 2.2, sizeAttenuation: true, fog: false, transparent: true, opacity: 0.0 })
    );
    this.scene.add(this.stars);

    // Shared-Wave GLSL Biscayne Bay Ocean Shader (lean 68x68 mesh -> 4.2x fewer vertex evals, silky 60fps on iPhone!)
    const detTex = createWaterDetailTex();
    const wGeo = new THREE.PlaneGeometry(1200, 1200, 68, 68);
    wGeo.rotateX(-Math.PI / 2);
    this.waterMat = new THREE.ShaderMaterial({
      uniforms: {
        uT: { value: 0 },
        uDet: { value: detTex },
        uDeep: { value: new THREE.Color("#074b78") },
        uShal: { value: new THREE.Color("#22cbd4") },
        uZen: { value: new THREE.Color("#1862b8") },
        uHor: { value: new THREE.Color("#a4def0") },
        uFogCol: { value: new THREE.Color("#9fd6e8") },
        uFogD: { value: 0.0014 },
        uSun: { value: new THREE.Vector3(0.36, 0.72, -0.58).normalize() },
        uSunCol: { value: new THREE.Color("#fff8e4") },
        uGlow: { value: 0.0 },
        uWaveScale: { value: 1.0 }
      },
      vertexShader: /* glsl */ `
        uniform float uT;
        varying vec3 vW;
        varying float vH;
        ${WAVE_GLSL}
        void main() {
          vec4 w = modelMatrix * vec4(position, 1.0);
          float h = waveH(w.xz, uT);
          w.y += h;
          vH = h;
          vW = w.xyz;
          gl_Position = projectionMatrix * viewMatrix * w;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uT, uFogD, uGlow;
        uniform sampler2D uDet;
        uniform vec3 uDeep, uShal, uZen, uHor, uFogCol, uSun, uSunCol;
        varying vec3 vW;
        varying float vH;

        float boxD(vec2 p, vec2 c, vec2 b) {
          vec2 q = abs(p - c) - b;
          return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
        }

        void main() {
          vec3 V = cameraPosition - vW;
          float d = length(V);
          V /= max(d, 0.001);

          vec2 uv1 = vW.xz * 0.036 + vec2(uT * 0.028, uT * 0.019);
          vec2 uv2 = vW.zx * 0.015 + vec2(-uT * 0.016, uT * 0.012);
          vec3 t1 = texture2D(uDet, uv1).rgb;
          vec3 t2 = texture2D(uDet, uv2).rgb;
          vec2 g = (t1.rg - 0.5) * 0.55 + (t2.rg - 0.5) * 0.72;
          g += vec2(cos(vW.x * 0.055 + vW.z * 0.028 + uT * 1.45) * 0.08, -sin(vW.z * 0.068 - vW.x * 0.032 - uT * 1.15) * 0.07);
          vec3 n = normalize(vec3(-g.x, 1.0, -g.y));

          float nv = max(dot(n, V), 0.0);
          float fres = 0.035 + 0.965 * pow(1.0 - nv, 4.4);
          vec3 R = reflect(-V, n);
          R.y = abs(R.y);
          vec3 sky = mix(uHor, uZen, pow(R.y, 0.52));

          // Pier & Sandbar turquoise shallows + animated shoreline foam
          float dPier = min(
            min(boxD(vW.xz, vec2(0.0, 1.0), vec2(7.0, 10.8)), boxD(vW.xz, vec2(-10.8, -1.6), vec2(4.1, 8.2))),
            min(boxD(vW.xz, vec2(10.2, -3.2), vec2(3.6, 6.5)), boxD(vW.xz, vec2(0.0, -15.5), vec2(15.2, 6.1)))
          );
          float dSand = length(vW.xz - vec2(148.0, 128.0)) - 22.0;
          float dCoast = min(dPier, dSand);
          float shallow = smoothstep(26.0, 0.0, dCoast);

          vec3 body = mix(uDeep, uShal, clamp(0.16 + 0.42 * nv * nv + 0.48 * shallow + 0.25 * vH, 0.0, 1.0));
          vec3 col = mix(body, sky, fres * 0.85);

          // Sun/Moon glitter path
          float sd = max(dot(R, uSun), 0.0);
          col += uSunCol * (pow(sd, 280.0) * 1.65 + pow(sd, 22.0) * 0.14);

          // Vice Neon & Amber Marina water reflections at sunset/night
          if (uGlow > 0.01) {
            float rip = 0.55 + 0.45 * sin(t1.b * 11.0 + uT * 2.8);
            float dBar = length(vW.xz - vec2(-12.5, -2.5));
            float dPierL = length(vW.xz - vec2(0.0, 2.0));
            float dStage = length(vW.xz - vec2(12.2, -5.5));
            float dSandFire = length(vW.xz - vec2(148.0, 128.0));
            col += vec3(1.0, 0.34, 0.66) * exp(-dBar * 0.08) * 0.58 * uGlow * rip;
            col += vec3(1.0, 0.72, 0.34) * (exp(-dPierL * 0.07) * 0.35 + exp(-dSandFire * 0.06) * 0.45) * uGlow * rip;
            col += vec3(0.22, 0.88, 1.0) * exp(-dStage * 0.085) * 0.55 * uGlow * rip;
          }

          // Shoreline + wave-crest foam
          float fNoise = t1.b * 0.6 + t2.b * 0.4;
          float shoreWave = smoothstep(2.0, 0.0, abs(dCoast - 0.3 - sin(uT * 1.9 + fNoise * 5.0) * 0.28));
          float crestFoam = smoothstep(0.42, 0.72, vH) * smoothstep(0.45, 0.72, fNoise) * 0.45;
          float foam = clamp(shoreWave * smoothstep(0.34, 0.68, fNoise + 0.18) * 0.75 + crestFoam, 0.0, 0.82);
          col = mix(col, mix(vec3(0.94, 0.98, 1.0), uHor, 0.2), foam);

          float fg = 1.0 - exp(-pow(d * uFogD, 2.0));
          gl_FragColor = vec4(mix(col, uFogCol, clamp(fg, 0.0, 1.0)), 1.0);
        }
      `
    });
    this.waterMesh = new THREE.Mesh(wGeo, this.waterMat);
    this.waterMesh.position.y = WATER_Y;
    this.scene.add(this.waterMesh);

    this.setTimeOfDay("noon");
    window.addEventListener("resize", this.onResize);
  }

  public setShadowEnabled(on: boolean) {
    if (this.isSoftwareGl) return;
    const want = !!on;
    if (this.sun.castShadow !== want) {
      this.sun.castShadow = want;
      this.renderer.shadowMap.enabled = want;
      this.renderer.shadowMap.needsUpdate = true;
    }
  }

  public govern(dt: number) {
    if (this.isSoftwareGl) return;
    this.govAccum += dt;
    this.govFrames++;
    if (this.govAccum < 1.2) return;
    const avgMs = (this.govAccum / Math.max(1, this.govFrames)) * 1000;
    this.govAccum = 0;
    this.govFrames = 0;
    if (avgMs > 23.5) {
      this.govSlowStreak++;
      this.govFastStreak = 0;
      if (this.govSlowStreak >= 2 && this.currentDpr > 1.0) {
        this.govSlowStreak = 0;
        this.currentDpr = Math.max(1.0, Number((this.currentDpr - 0.25).toFixed(2)));
        this.renderer.setPixelRatio(this.currentDpr);
        this.renderer.setSize(window.innerWidth, window.innerHeight, false);
      }
    } else if (avgMs < 15.5) {
      this.govFastStreak++;
      this.govSlowStreak = 0;
      if (this.govFastStreak >= 4 && this.currentDpr < this.maxDpr) {
        this.govFastStreak = 0;
        this.currentDpr = Math.min(this.maxDpr, Number((this.currentDpr + 0.15).toFixed(2)));
        this.renderer.setPixelRatio(this.currentDpr);
        this.renderer.setSize(window.innerWidth, window.innerHeight, false);
      }
    } else {
      this.govSlowStreak = 0;
      this.govFastStreak = 0;
    }
  }

  public setTimeOfDay(tod: TimeOfDay) {
    this.timeOfDay = tod;
    const p = PALETTES[tod];
    this.sunDir.set(p.sunDir[0], p.sunDir[1], p.sunDir[2]).normalize();

    this.skyMat.uniforms.uZen.value.set(p.zenith);
    this.skyMat.uniforms.uHor.value.set(p.horizon);
    this.skyMat.uniforms.uSun.value.copy(this.sunDir);
    this.skyMat.uniforms.uSunCol.value.set(p.sunCol);
    this.skyMat.uniforms.uNight.value = p.nightFactor;
    this.skyMat.uniforms.uWarm.value = p.warmFactor;

    this.waterMat.uniforms.uDeep.value.set(p.deep);
    this.waterMat.uniforms.uShal.value.set(p.shallow);
    this.waterMat.uniforms.uZen.value.set(p.zenith);
    this.waterMat.uniforms.uHor.value.set(p.horizon);
    this.waterMat.uniforms.uFogCol.value.set(p.fogCol);
    this.waterMat.uniforms.uFogD.value = p.fogDensity;
    this.waterMat.uniforms.uSun.value.copy(this.sunDir);
    this.waterMat.uniforms.uSunCol.value.set(p.sunCol);
    this.waterMat.uniforms.uGlow.value = tod === "night" ? 1.0 : tod === "sunset" ? 0.65 : tod === "dawn" ? 0.30 : 0.0;

    (this.stars.material as THREE.PointsMaterial).opacity = tod === "night" ? 0.92 : tod === "sunset" ? 0.25 : 0.0;

    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.set(p.fogCol);
      this.scene.fog.density = p.fogDensity;
    }

    this.hemi.color.setHex(p.hemiSky);
    this.hemi.groundColor.setHex(p.hemiGnd);
    this.hemi.intensity = p.hemiInt;

    this.sun.color.set(p.sunCol);
    this.sun.intensity = p.sunInt;
    this.sun.position.copy(this.sunDir).multiplyScalar(68);

    this.rim.color.setHex(p.rimCol);
    this.rim.intensity = p.rimInt;
    this.rim.position.set(-this.sun.position.x * 0.6, 22, -this.sun.position.z * 0.6);

    this.renderer.toneMappingExposure = p.exposure;

    // Bake crisp HDR environment map directly from our atmospheric sky dome for PBR reflections!
    const envScene = new THREE.Scene();
    const envDome = new THREE.Mesh(new THREE.SphereGeometry(20, 20, 12), this.skyMat);
    envScene.add(envDome);
    if (this.envRT) this.envRT.dispose();
    this.envRT = this.pmrem.fromScene(envScene, 0.02);
    this.scene.environment = this.envRT.texture;
  }

  public weather: WeatherMode = "chop";
  public lightningFlash = 0;
  private lastEnvBucket: TimeOfDay = "noon";
  private cTmp1 = new THREE.Color();
  private cTmp2 = new THREE.Color();
  private vTmp1 = new THREE.Vector3();
  private vTmp2 = new THREE.Vector3();

  // Smooth continuous Miami clock lighting across Dawn (5..9), Noon (9..16.5), Sunset (16.5..20), Night (20..5)
  public setClockHour(hour: number, weather: WeatherMode) {
    this.weather = weather;
    const stormy = weather === "squall";
    const h = ((hour % 24) + 24) % 24;

    const lerpNum = (a: number, b: number, t: number) => a + (b - a) * t;
    const blend = (pA: SkyPalette, pB: SkyPalette, f: number) => {
      const t = Math.max(0, Math.min(1, f));
      const cA = this.cTmp1;
      const cB = this.cTmp2;
      const mixCol = (a: string | number, b: string | number, out: THREE.Color) => {
        cA.set(a as THREE.ColorRepresentation);
        cB.set(b as THREE.ColorRepresentation);
        out.copy(cA).lerp(cB, t);
      };

      this.vTmp1.set(pA.sunDir[0], pA.sunDir[1], pA.sunDir[2]).normalize();
      this.vTmp2.set(pB.sunDir[0], pB.sunDir[1], pB.sunDir[2]).normalize();
      this.sunDir.copy(this.vTmp1).lerp(this.vTmp2, t).normalize();

      mixCol(pA.zenith, pB.zenith, this.skyMat.uniforms.uZen.value);
      mixCol(pA.horizon, pB.horizon, this.skyMat.uniforms.uHor.value);
      this.skyMat.uniforms.uSun.value.copy(this.sunDir);
      mixCol(pA.sunCol, pB.sunCol, this.skyMat.uniforms.uSunCol.value);
      this.skyMat.uniforms.uNight.value = lerpNum(pA.nightFactor, pB.nightFactor, t);
      this.skyMat.uniforms.uWarm.value = lerpNum(pA.warmFactor, pB.warmFactor, t);

      mixCol(pA.deep, pB.deep, this.waterMat.uniforms.uDeep.value);
      mixCol(pA.shallow, pB.shallow, this.waterMat.uniforms.uShal.value);
      this.waterMat.uniforms.uZen.value.copy(this.skyMat.uniforms.uZen.value);
      this.waterMat.uniforms.uHor.value.copy(this.skyMat.uniforms.uHor.value);
      mixCol(pA.fogCol, pB.fogCol, this.waterMat.uniforms.uFogCol.value);
      const fogD = lerpNum(pA.fogDensity, pB.fogDensity, t);
      this.waterMat.uniforms.uFogD.value = fogD;
      this.waterMat.uniforms.uSun.value.copy(this.sunDir);
      this.waterMat.uniforms.uSunCol.value.copy(this.skyMat.uniforms.uSunCol.value);

      const nightF = this.skyMat.uniforms.uNight.value;
      const warmF = this.skyMat.uniforms.uWarm.value;
      this.waterMat.uniforms.uGlow.value = Math.max(nightF, warmF * 0.65);
      (this.stars.material as THREE.PointsMaterial).opacity = Math.max(0, (nightF - 0.12) * 1.05);

      if (this.scene.fog instanceof THREE.FogExp2) {
        this.scene.fog.color.copy(this.waterMat.uniforms.uFogCol.value);
        this.scene.fog.density = fogD;
      }

      mixCol(pA.hemiSky, pB.hemiSky, this.hemi.color);
      mixCol(pA.hemiGnd, pB.hemiGnd, this.hemi.groundColor);
      this.hemi.intensity = lerpNum(pA.hemiInt, pB.hemiInt, t);

      this.sun.color.copy(this.skyMat.uniforms.uSunCol.value);
      this.sun.intensity = lerpNum(pA.sunInt, pB.sunInt, t);
      mixCol(pA.rimCol, pB.rimCol, this.rim.color);
      this.rim.intensity = lerpNum(pA.rimInt, pB.rimInt, t);
      this.rim.position.set(-this.sun.position.x * 0.6, 22, -this.sun.position.z * 0.6);

      this.renderer.toneMappingExposure = lerpNum(pA.exposure, pB.exposure, t);
    };

    let bucket: TimeOfDay = "night";
    if (h >= 5.0 && h < 8.5) {
      bucket = "dawn";
      blend(PALETTES.night, PALETTES.dawn, (h - 5.0) / 3.5);
    } else if (h >= 8.5 && h < 11.5) {
      bucket = "noon";
      blend(PALETTES.dawn, PALETTES.noon, (h - 8.5) / 3.0);
    } else if (h >= 11.5 && h < 16.0) {
      bucket = "noon";
      blend(PALETTES.noon, PALETTES.noon, 0);
    } else if (h >= 16.0 && h < 18.8) {
      bucket = "sunset";
      blend(PALETTES.noon, PALETTES.sunset, (h - 16.0) / 2.8);
    } else if (h >= 18.8 && h < 21.0) {
      bucket = "night";
      blend(PALETTES.sunset, PALETTES.night, (h - 18.8) / 2.2);
    } else {
      bucket = "night";
      blend(PALETTES.night, PALETTES.night, 0);
    }
    this.timeOfDay = bucket;

    // Apply wave scale & Tropical Squall atmospheric tint cleanly on top of live clock
    const wScale = stormy ? 1.88 : weather === "glass" ? 0.75 : weather === "chop" ? 1.15 : 1.05;
    setWaveScale(wScale);
    this.waterMat.uniforms.uWaveScale.value = wScale;

    if (stormy) {
      this.skyMat.uniforms.uZen.value.lerp(this.cTmp1.set("#0a1420"), 0.85);
      this.skyMat.uniforms.uHor.value.lerp(this.cTmp1.set("#26384a"), 0.85);
      this.waterMat.uniforms.uDeep.value.lerp(this.cTmp1.set("#071c2b"), 0.85);
      this.waterMat.uniforms.uShal.value.lerp(this.cTmp1.set("#165260"), 0.85);
      this.waterMat.uniforms.uFogCol.value.set("#1a2736");
      this.waterMat.uniforms.uFogD.value = 0.0040;
      if (this.scene.fog instanceof THREE.FogExp2) {
        this.scene.fog.color.set("#1a2736");
        this.scene.fog.density = 0.0040;
      }
      this.hemi.intensity = 0.82;
      this.sun.intensity = 1.05;
      (this.stars.material as THREE.PointsMaterial).opacity = 0.0;
    }

    // Only rebake PMREM HDR envMap when transitioning between major time buckets (0 frame stutter!)
    if (bucket !== this.lastEnvBucket) {
      this.lastEnvBucket = bucket;
      const envScene = new THREE.Scene();
      const envDome = new THREE.Mesh(new THREE.SphereGeometry(20, 20, 12), this.skyMat);
      envScene.add(envDome);
      if (this.envRT) this.envRT.dispose();
      this.envRT = this.pmrem.fromScene(envScene, 0.02);
      this.scene.environment = this.envRT.texture;
    }
  }

  public setWeather(w: WeatherMode) {
    this.weather = w;
    if (w === "glass") {
      this.setClockHour(13.0, w);
    } else if (w === "chop") {
      this.setClockHour(17.8, w);
    } else if (w === "neon_night") {
      this.setClockHour(22.2, w);
    } else {
      this.setClockHour(19.5, w);
    }
  }

  public triggerLightning() {
    this.lightningFlash = 1.0;
  }

  public update(timeSec: number, focusX: number, focusZ: number, dt = 0.016) {
    this.skyMat.uniforms.uT.value = timeSec;
    this.waterMat.uniforms.uT.value = timeSec;
    this.skyMesh.position.set(focusX, 0, focusZ);
    this.stars.position.set(focusX, 0, focusZ);

    if (this.lightningFlash > 0) {
      this.lightningFlash = Math.max(0, this.lightningFlash - dt * 3.8);
      this.hemi.intensity = 0.82 + this.lightningFlash * 2.4;
      this.sun.intensity = 1.05 + this.lightningFlash * 3.2;
    }

    if (this.sun.castShadow) {
      this.sun.target.position.set(focusX, 0, focusZ);
      this.sun.position.set(
        focusX + this.sunDir.x * 68,
        Math.max(18, this.sunDir.y * 68),
        focusZ + this.sunDir.z * 68
      );
    }
  }

  public render() {
    this.renderer.render(this.scene, this.camera);
  }

  public onResize = () => {
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    const isMobile = (navigator.maxTouchPoints || 0) > 0 || w < 900;
    this.maxDpr = this.isSoftwareGl ? 1.0 : Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 1.75);
    this.currentDpr = Math.min(this.currentDpr, this.maxDpr);
    this.camera.aspect = w / h;
    this.camera.fov = w < h ? 62 : 50;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(this.currentDpr);
    this.renderer.setSize(w, h, false);
  };
}
