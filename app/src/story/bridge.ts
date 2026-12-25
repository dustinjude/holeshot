// HOLESHOT Next: the 3D Miami's window onto the story.
//
// There is one story, one save and one wallet: Plate One's, in src/tour/. This file holds none of it. It asks the story
// (window.parent.CITY.town, src/tour/town.js) who is where and what is going on, gives the 3D world what it needs to
// draw that (a body, a colour, a place to stand), and sends taps back. The only thing kept here is which clothes the
// hero wears, a convenience on this device.

export type SlotId = 'm' | 'a' | 'e' | 'n';
export type WorldLocationId = 'basin' | 'sandbar' | 'stiltsville' | 'home';
export type StorySet = Exclude<WorldLocationId, 'home'>;

export type HeroOutfitId =
  | 'hero-casual'
  | 'hero-race'
  | 'hero-club'
  | 'hero-m2'
  | 'hero-yacht'
  | 'hero-neon'
  | 'hero-miami'
  | 'hero-f1'
  | 'hero-f2'
  | 'hero-f3'
  | 'hero-f4'
  | 'hero-f5'
  | 'hero-f6'
  | 'hero-f7'
  | 'hero-f8';

export interface HeroOutfitMeta {
  id: HeroOutfitId;
  label: string;
  vibe: string;
  gender: 'male' | 'female';
}

export const HERO_OUTFITS: readonly HeroOutfitMeta[] = [
  { id: 'hero-f7', label: 'Havana Curve', vibe: 'Voluptuous curls · Crimson cutout · Gold mesh', gender: 'female' },
  { id: 'hero-f8', label: 'Sunset Bombshell', vibe: 'Curvy copper redhead · Emerald bikini · Lace', gender: 'female' },
  { id: 'hero-f3', label: 'Velvet Lace Siren', vibe: 'Sheer black lace · Emerald bikini · Chain', gender: 'female' },
  { id: 'hero-f6', label: 'South Beach Crimson', vibe: 'Plunging crimson satin · Lace-up sides', gender: 'female' },
  { id: 'hero-f4', label: 'Haulover Gold', vibe: 'White crochet ring monokini · Sheer sarong', gender: 'female' },
  { id: 'hero-f5', label: 'Neon South Beach', vibe: 'Unzipped magenta-black vest · Micro shorts', gender: 'female' },
  { id: 'hero-f1', label: 'Turquoise Racer', vibe: 'Racing bikini · Open vest · Chain', gender: 'female' },
  { id: 'hero-f2', label: 'Coral Crochet', vibe: 'Cutout lace beach mini · Heels', gender: 'female' },
  { id: 'hero-miami', label: 'Miami Race Kit', vibe: 'Black, pink and cyan · Your number on the back', gender: 'male' },
  { id: 'hero-yacht', label: 'Brickell Key Linen', vibe: 'Sheer white lace shirt · Cuban medallion', gender: 'male' },
  { id: 'hero-neon', label: 'Midnight Heat Rider', vibe: 'Holographic neon vest · Full ink sleeves', gender: 'male' },
  { id: 'hero-casual', label: 'South Beach Ombré', vibe: 'Open resort shirt · Teal trunks', gender: 'male' },
  { id: 'hero-race', label: 'Cyan Race Vest', vibe: 'Unzipped race vest · Full sleeve', gender: 'male' },
  { id: 'hero-club', label: 'Velvet Midnight', vibe: 'Sheer black silk · Tailored shorts', gender: 'male' },
  { id: 'hero-m2', label: 'Gold Trim Pro', vibe: 'Black/red vest · Gold shorts', gender: 'male' },
] as const;

export interface WaterfrontSpot {
  x: number;
  z: number;
  yaw: number;
  zone: 'basin' | 'bay7' | 'bar' | 'stage';
  zoneLabel: string;
  preferDance?: boolean;
}

export interface CastDef {
  id: string;
  name: string;
  role: string;
  gender: 'male' | 'female';
  height: number;
  accent: string;
  model3d: string;
  /** A face in the crowd: no name over them and nobody to talk to. */
  extra: boolean;
}

/** Who the story has here (src/tour/town.js, scene()). */
export interface ScenePerson {
  id: string;
  name: string;
  role: string;
  at: string;
  cold: boolean;
  met: boolean;
  beat: string | null;
  chat: boolean;
  banter: string[];
}

export interface TownScene {
  loc: StorySet;
  at: string;
  day: number;
  slot: string;
  places: Record<string, string>;
  people: ScenePerson[];
  comp: string | null;
  look: string | null;
  seen: boolean;
  busy: boolean;
  num: number;
  hero: 'm' | 'w';
  wear: number;
  wins: number;
  top: number;
  bottom: number;
  snd: boolean;
}

export interface TownSeam {
  ready(bodies: Record<string, 'm' | 'w'>): boolean;
  scene(): TownScene | null;
  talk(id: string): boolean;
  walk(place: string): boolean;
  ride(loc: StorySet): boolean;
  follow(id: string | null): boolean;
  ski(): boolean;
  rest(): boolean;
  panel(): boolean;
  map(): boolean;
  full(on: boolean): void;
}

type Zone = WaterfrontSpot['zone'];
type Spot = readonly [x: number, z: number, yaw: number, zone: Zone, dance?: 1];
interface Body {
  g: 'm' | 'f';
  h: number;
  accent: string;
  extra?: true;
  model?: string;   // the folder under models/people/ when it is not the person's own id
  spots: readonly Spot[];
}

// Everyone with a 3D body, and the places on the Basin's decks where they were stood by hand (all known to be walkable
// and clear of the furniture). Names, roles and hours are the story's. Those marked extra are not in the story.
const BODIES: Record<string, Body> = {
  nico: { g: 'm', h: 1.84, accent: '#ff4252', spots: [[1.8, 7.4, -2.6, 'basin'], [4.4, -4.2, -0.7, 'basin'], [-9.4, 0.6, 0.9, 'bar']] },
  rory: { g: 'm', h: 1.84, accent: '#24d8e6', spots: [[-3.2, -5.4, 0.35, 'bay7'], [-3.6, -4.8, 0.4, 'bay7'], [-8.6, -2.4, 1.1, 'bar']] },
  vale: { g: 'f', h: 1.74, accent: '#22d38a', model: 'vale-miami', spots: [[-9.6, 1.8, 1.35, 'bar'], [-10.2, -0.4, 1.2, 'bar'], [9.2, -2.6, -1.1, 'stage', 1]] },
  marlo: { g: 'f', h: 1.74, accent: '#ffc62a', spots: [[3.6, 5.4, -2.2, 'basin'], [-11.55, 2.05, 1, 'bar'], [-8.6, 3.4, 1.5, 'bar']] },
  camille: { g: 'f', h: 1.74, accent: '#ff5268', spots: [[-2.6, 5.8, 2.5, 'basin'], [5.8, -6.3, -0.5, 'basin']] },
  lux: { g: 'f', h: 1.74, accent: '#e83868', spots: [[-9.5, -4.4, 1.3, 'bar'], [-9.5, -1.2, 1.2, 'bar', 1]] },
  marisa: { g: 'f', h: 1.74, accent: '#f0d8a8', spots: [[-1.2, -12.6, 0.1, 'bay7'], [2.2, -1.5, -0.4, 'basin']] },
  sienna: { g: 'f', h: 1.74, accent: '#ff7d6b', spots: [[4.8, 2, -1.8, 'basin'], [8.8, -0.6, -1.6, 'stage']] },
  dalia: { g: 'f', h: 1.74, accent: '#d83a56', spots: [[-5.4, 1.4, 1.2, 'basin'], [-8.2, 4.4, 0.8, 'bar']] },
  jali: { g: 'f', h: 1.74, accent: '#c048c8', spots: [[9.8, -5, -1.4, 'stage', 1], [9.1, -3.5, -1.6, 'stage', 1]] },
  nour: { g: 'f', h: 1.74, accent: '#18a878', spots: [[4.2, 3.4, -2.1, 'basin'], [-9.8, -3.2, 1, 'bar']] },
  quinn: { g: 'f', h: 1.74, accent: '#ff7048', spots: [[-1.8, 0.8, 0.4, 'basin'], [8.4, -1, -1.3, 'stage']] },
  hap: { g: 'm', h: 1.84, accent: '#4ea8de', spots: [[5.2, -1.2, -1.6, 'basin'], [-8.8, -1.8, 1.1, 'bar']] },
  yoyi: { g: 'm', h: 1.84, accent: '#30e6d8', spots: [[9.6, -4.4, -1.4, 'stage'], [8.6, -5.8, -1.2, 'stage', 1]] },
  boyd: { g: 'm', h: 1.84, accent: '#e2b857', spots: [[3.4, 6.2, -2.4, 'basin']] },
  mateo: { g: 'm', h: 1.84, accent: '#8da4b8', spots: [[-5.4, -10.8, 0.6, 'bay7']] },
  ari: { g: 'm', h: 1.84, accent: '#2ec4b6', spots: [[2.8, -3.2, -0.9, 'basin']] },
  teo: { g: 'm', h: 1.84, accent: '#d8b482', spots: [[1.6, -11.4, -0.2, 'bay7']] },
  yanet: { g: 'f', h: 1.74, accent: '#ff7a8a', spots: [[-0.6, -6.4, -0.15, 'bay7'], [-5.8, -5.8, 0.7, 'bay7'], [-7.4, 0.4, 1.4, 'bar']] },
  vos: { g: 'f', h: 1.74, accent: '#e11d48', spots: [[-9.2, 3.4, 1.2, 'bar'], [7.4, -0.6, -1.3, 'stage'], [-11.4, 4, 0.85, 'bar']] },
  soraya: { g: 'f', h: 1.74, accent: '#06d6d6', extra: true, spots: [[8.4, 0.8, -1.6, 'stage'], [7.6, 1.6, -2, 'stage'], [-2.8, 6.2, 0.6, 'basin'], [7.4, 1.2, -1.7, 'stage', 1]] },
  kendra: { g: 'f', h: 1.74, accent: '#00f5d4', extra: true, spots: [[-5.2, 7.8, 0.9, 'basin'], [5.2, -3.2, -1.1, 'basin'], [-1.6, 7.4, 0.5, 'basin']] },
  dante: { g: 'm', h: 1.84, accent: '#c026d3', extra: true, spots: [[-11.4, 1.8, 1, 'bar'], [-7.8, -6.2, 0.6, 'bar'], [-6.8, -1.6, 1.1, 'bar']] },
  zara: { g: 'f', h: 1.74, accent: '#c084fc', extra: true, spots: [[-8.2, -4.4, 1, 'bar'], [-3.4, 5.6, 0.8, 'basin'], [0.8, 4.8, -0.4, 'basin'], [10.6, -0.2, -1.8, 'stage', 1]] },
  paloma: { g: 'f', h: 1.76, accent: '#f59e0b', extra: true, spots: [[-8.6, -6.2, 0.8, 'bar'], [-3.6, -1.8, 0.5, 'basin'], [-6.8, 4.8, 1.2, 'bar']] },
  amara: { g: 'f', h: 1.75, accent: '#facc15', extra: true, spots: [[0.6, 8.6, -3, 'basin'], [10.6, 1.2, -1.5, 'stage', 1], [8.4, -3.2, -1.5, 'stage', 1]] },
  chloe: { g: 'f', h: 1.61, accent: '#f472b6', extra: true, spots: [[4.4, 8.2, -2.4, 'basin'], [-5.2, 2.8, 1, 'basin'], [2.8, 8.4, -2.6, 'basin'], [1.6, 1.8, -0.6, 'basin']] },
  hector: { g: 'm', h: 1.9, accent: '#10b981', extra: true, spots: [[-2.4, -12.4, 0.3, 'bay7'], [2.2, -13.2, -0.4, 'bay7'], [-4.4, -12.6, 0.4, 'bay7'], [4.6, -2.4, -1, 'basin']] },
};

// The Basin's four decks and the story's places they stand for, with what the pill at the top calls each.
export const DECKS: Record<string, { zone: Zone; label: string; x: number; z: number; yaw: number }> = {
  basin: { zone: 'basin', label: 'THE BASIN · HOME PIER', x: 0, z: 1.6, yaw: 0 },
  bay7: { zone: 'bay7', label: 'BAY 7 · PADDOCK APRON', x: -1.6, z: -8.2, yaw: 2.6 },
  window: { zone: 'bar', label: 'CAFÉ SERENO', x: -8.0, z: 0.6, yaw: -1.4 },
  floodgate: { zone: 'stage', label: 'THE LOWLIGHT', x: 7.6, z: -2.2, yaw: 1.6 },
};

const EXTRAS = Object.keys(BODIES).filter(id => BODIES[id].extra);
const SLOT_IDS: readonly SlotId[] = ['m', 'a', 'e', 'n'];
const OUTFIT_KEY = 'holeshot.next.outfit';

const seam = (): TownSeam | null => {
  try {
    if (window.parent === window) return null;
    return (window.parent as unknown as { CITY?: { town?: TownSeam } }).CITY?.town || null;
  } catch {
    return null;
  }
};

const EMPTY: TownScene = {
  loc: 'basin', at: 'basin', day: 1, slot: 'm', places: { basin: 'The Basin' }, people: [], comp: null, look: null,
  seen: true, busy: false, num: 40, hero: 'm', wear: 0, wins: 0, top: 0, bottom: 0, snd: true,
};

export interface Placed {
  cast: CastDef;
  spot: WaterfrontSpot;
  isObjective: boolean;
}

export class StoryBridge {
  public readonly town = seam();
  public scene: TownScene = EMPTY;
  /** Whoever is up in the loft with you: the one you walked in with. */
  public guestId: string | null = null;
  private outfit: HeroOutfitId | null = null;
  private barkAt: Record<string, number> = {};

  constructor() {
    try {
      const o = localStorage.getItem(OUTFIT_KEY) as HeroOutfitId | null;
      if (o && HERO_OUTFITS.some(h => h.id === o)) this.outfit = o;
    } catch {}
    this.pull();
  }

  public pull(): TownScene {
    this.scene = this.town?.scene() || this.scene;
    return this.scene;
  }

  public bodies(): Record<string, 'm' | 'w'> {
    const out: Record<string, 'm' | 'w'> = {};
    for (const [id, b] of Object.entries(BODIES)) if (!b.extra) out[id] = b.g === 'f' ? 'w' : 'm';
    return out;
  }

  get slot(): SlotId {
    return SLOT_IDS.includes(this.scene.slot as SlotId) ? (this.scene.slot as SlotId) : 'a';
  }

  /** The looks for the rider you made, and the one worn. */
  public outfits(): readonly HeroOutfitMeta[] {
    const g = this.scene.hero === 'w' ? 'female' : 'male';
    return HERO_OUTFITS.filter(o => o.gender === g);
  }

  get heroOutfit(): HeroOutfitId {
    const fits = this.outfits();
    if (this.outfit && fits.some(o => o.id === this.outfit)) return this.outfit;
    return this.scene.hero === 'w' ? 'hero-f1' : 'hero-race';
  }

  public setHeroOutfit(id: HeroOutfitId): void {
    this.outfit = id;
    try {
      localStorage.setItem(OUTFIT_KEY, id);
    } catch {}
  }

  public person(id: string | null): ScenePerson | null {
    return (id && this.scene.people.find(p => p.id === id)) || null;
  }

  public getCast(id: string): CastDef | null {
    const b = BODIES[id];
    if (!b) return null;
    const p = this.person(id);
    return {
      id,
      name: p?.name || '',
      role: p?.role || '',
      gender: b.g === 'f' ? 'female' : 'male',
      height: b.h,
      accent: b.accent,
      model3d: b.model ?? id,
      extra: !!b.extra,
    };
  }

  public isCold(id: string): boolean {
    return !!this.person(id)?.cold;
  }

  /** Something they say as you pass: the story's own lines, one after another. */
  public getAmbientBark(id: string): { text: string; tone: 'warm' | 'cold' | 'hype' } | null {
    const lines = this.person(id)?.banter || [];
    if (!lines.length) return null;
    const n = (this.barkAt[id] = (this.barkAt[id] ?? -1) + 1);
    return { text: `“${lines[n % lines.length]}”`, tone: 'warm' };
  }

  /**
   * Everyone to draw in a set. The story says who is at which of its places; each gets a spot on that place's deck, their
   * own if it is free, and keeps it while they stay. A few of the crowd fill in behind. fixed is the set's own list of
   * spots (the sandbar and the stilt house); without it the Basin's decks are used.
   */
  public cast(fixed?: readonly { id: string; spot: WaterfrontSpot }[]): Placed[] {
    const used: Array<{ x: number; z: number }> = [];
    const out: Placed[] = [];
    const free = (s: { x: number; z: number }) => used.every(u => Math.hypot(u.x - s.x, u.z - s.z) > 1.5);
    const put = (id: string, spots: WaterfrontSpot[], beat: boolean) => {
      const cast = this.getCast(id);
      const spot = spots.find(free);
      if (!cast || !spot) return;
      used.push(spot);
      out.push({ cast, spot, isObjective: beat });
    };
    const asSpot = (s: Spot): WaterfrontSpot => ({ x: s[0], z: s[1], yaw: s[2], zone: s[3], zoneLabel: '', preferDance: !!s[4] });
    const all = Object.values(BODIES).flatMap(b => b.spots.map(asSpot));
    // Longest-standing order: by id, so nobody trades places when someone else arrives.
    const people = [...this.scene.people].filter(p => p.id !== this.scene.comp).sort((a, b) => (a.id < b.id ? -1 : 1));
    for (const p of people) {
      if (fixed) {
        put(p.id, [...fixed.filter(f => f.id === p.id), ...fixed].map(f => f.spot), !!p.beat);
      } else {
        const zone = DECKS[p.at]?.zone || 'basin';
        const own = BODIES[p.id].spots.map(asSpot).filter(s => s.zone === zone);
        put(p.id, [...own, ...all.filter(s => s.zone === zone)], !!p.beat);
      }
    }
    const crowd = fixed ? 3 : 2;
    const turn = this.scene.day * 4 + SLOT_IDS.indexOf(this.slot);
    for (let i = 0, n = 0; i < EXTRAS.length && n < crowd && out.length < 9; i++) {
      const id = EXTRAS[(turn * crowd + i) % EXTRAS.length];
      const before = out.length;
      put(id, fixed ? fixed.filter(f => f.id === id).map(f => f.spot) : BODIES[id].spots.map(asSpot), false);
      if (out.length > before) n++;
    }
    return out;
  }
}
