import * as THREE from 'three';

export interface CoursePalette {
  zen: string;
  hor: string;
  deep: string;
  shal: string;
  sand: string;
  wet: string;
  top: string;
  tree: string;
  rock: string;
  far: string;
  fog: number;
  cloud: number;
  sun: [number, number, number];
  sunCol?: string;
  sunI?: number;
  hemiI?: number;
  snow?: [number, number];
}

export const PALETTES: Record<string, CoursePalette> = {
  havasu: {
    zen: '#193754',
    hor: '#e8b699',
    deep: '#061f2b',
    shal: '#21605f',
    sand: '#e2cc98',
    wet: '#be9f68',
    top: '#c4aa6e',
    tree: '#728b42',
    rock: '#b08256',
    far: '#ae8464',
    fog: 0.000168,
    cloud: 0.43,
    sun: [-0.24, 0.20, -0.95],
    sunCol: '#ffd297',
    sunI: 1.02,
    hemiI: 0.73,
  },
  pattaya: {
    zen: '#1058c4',
    hor: '#d8f2f6',
    deep: '#063670',
    shal: '#1cbcd2',
    sand: '#f3e4b8',
    wet: '#cfb984',
    top: '#43924c',
    tree: '#297d3b',
    rock: '#7a896e',
    far: '#589180',
    fog: 0.00019,
    cloud: 0.68,
    sun: [0.3, 0.6, -0.74],
  },
  bayou: {
    zen: '#6ca4c2',
    hor: '#ece0c6',
    deep: '#152920',
    shal: '#456348',
    sand: '#6d5b3b',
    wet: '#4b3f29',
    top: '#3c7c39',
    tree: '#26582c',
    rock: '#5a5140',
    far: '#3c5941',
    fog: 0.00036,
    cloud: 0.85,
    sun: [0.6, 0.36, 0.71],
  },
  daytona: {
    zen: '#1f6fc4',
    hor: '#dcecf0',
    deep: '#073e56',
    shal: '#22b2ac',
    sand: '#ebdbb4',
    wet: '#c4b086',
    top: '#689854',
    tree: '#387b40',
    rock: '#7a896f',
    far: '#679388',
    fog: 0.00023,
    cloud: 0.55,
    sun: [0.45, 0.5, -0.74],
  },
  stormhead: {
    zen: '#4c708a',
    hor: '#cbd5d8',
    deep: '#092d40',
    shal: '#247c88',
    sand: '#6a7072',
    wet: '#484f53',
    top: '#5a784c',
    tree: '#44663f',
    rock: '#4b5258',
    far: '#576870',
    fog: 0.00031,
    cloud: 0.94,
    sun: [-0.4, 0.42, -0.81],
  },
  redrock: {
    zen: '#1d60bc',
    hor: '#f5dec6',
    deep: '#085468',
    shal: '#2ec4b4',
    sand: '#d67a4e',
    wet: '#a65838',
    top: '#cf7448',
    tree: '#6e8446',
    rock: '#bc6038',
    far: '#bf6c4a',
    fog: 0.00021,
    cloud: 0.35,
    sun: [-0.6, 0.42, 0.68],
  },
  arena: {
    zen: '#20265e',
    hor: '#f8a260',
    deep: '#0c324c',
    shal: '#247c90',
    sand: '#7a7f86',
    wet: '#5a5f66',
    top: '#6b8f4a',
    tree: '#3f6b3a',
    rock: '#6a6f76',
    far: '#4a3f5a',
    fog: 0.00029,
    cloud: 0.48,
    sun: [0.7, 0.16, 0.7],
    sunCol: '#ffb266',
    sunI: 0.72,
    hemiI: 0.74,
  },
  glacier: {
    zen: '#2062b4',
    hor: '#e2ecf2',
    deep: '#083448',
    shal: '#2e92a4',
    sand: '#8b8f8c',
    wet: '#545b5a',
    top: '#3a5e39',
    tree: '#20442c',
    rock: '#7f8686',
    far: '#6a8198',
    fog: 0.00019,
    cloud: 0.4,
    sun: [-0.4, 0.55, -0.73],
    snow: [1100, 760],
  },
  lagoon: {
    zen: '#1070d4',
    hor: '#daf5f8',
    deep: '#076484',
    shal: '#2de0d6',
    sand: '#f7efd6',
    wet: '#dccb98',
    top: '#52a354',
    tree: '#298a42',
    rock: '#9a9a8a',
    far: '#4a8f6a',
    fog: 0.00017,
    cloud: 0.5,
    sun: [0.35, 0.62, -0.7],
  },
  cayman: {
    zen: '#0f68d2',
    hor: '#d8f3f8',
    deep: '#075482',
    shal: '#28d4da',
    sand: '#f8f1dc',
    wet: '#dfcd9a',
    top: '#569e4a',
    tree: '#288a42',
    rock: '#a29d8a',
    far: '#589a72',
    fog: 0.00016,
    cloud: 0.46,
    sun: [0.25, 0.7, -0.66],
  },
  river: {
    zen: '#387ec4',
    hor: '#e0e8ec',
    deep: '#164454',
    shal: '#32838a',
    sand: '#bcb8ae',
    wet: '#8c8a84',
    top: '#568e44',
    tree: '#38723c',
    rock: '#8a8780',
    far: '#8b9aa4',
    fog: 0.00027,
    cloud: 0.56,
    sun: [0.5, 0.5, 0.7],
  },
};

export function getPalette(siteId: string): CoursePalette {
  return PALETTES[siteId] || PALETTES.havasu;
}

export function buildCoastalEnv(renderer: THREE.WebGLRenderer, pal: CoursePalette): THREE.Texture | null {
  try {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const x = c.getContext('2d');
    if (!x) return null;
    const g = x.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, pal.zen);
    const desert = pal === PALETTES.havasu;
    if (desert) {
      g.addColorStop(0.36, '#7593ae');
      g.addColorStop(0.46, pal.hor);
      g.addColorStop(0.50, '#715650');
    } else {
      g.addColorStop(0.38, pal.hor);
      g.addColorStop(0.49, pal.sunCol || '#fffdf2');
    }
    g.addColorStop(0.54, pal.shal);
    g.addColorStop(1, pal.deep);
    x.fillStyle = g;
    x.fillRect(0, 0, 256, 128);
    x.fillStyle = 'rgba(255,252,235,0.92)';
    x.beginPath();
    if (desert) {
      // Match the warm strip of light on the gelcoat to the low sun.
      const [sx, sy, sz] = pal.sun;
      x.ellipse(128 + Math.atan2(sz, sx) * 128 / Math.PI,
        64 - Math.atan2(sy, Math.hypot(sx, sz)) * 128 / Math.PI, 13, 4, 0, 0, Math.PI * 2);
    } else x.ellipse(128, 44, 24, 10, 0, 0, Math.PI * 2);
    x.fill();

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.mapping = THREE.EquirectangularReflectionMapping;
    const pm = new THREE.PMREMGenerator(renderer);
    const rt = pm.fromEquirectangular(tex);
    pm.dispose();
    tex.dispose();
    return rt.texture;
  } catch {
    return null;
  }
}
