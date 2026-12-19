import { angDiff, clamp, type World } from './core.generated.js';

// Record at 30 Hz from the fixed 120 Hz clock, independent of display speed.
const fields = ['x','y','h','v','vx','vy','lean','steer','thr','brk','rough','air','z','hw','vz','soft','slip','lands','land','spinV','rpm'] as const;
const airIndex = fields.indexOf('air'), speedIndex = fields.indexOf('v'), headingIndex = fields.indexOf('h');
const stride = fields.length;
const capacity = 2701;
export const shots = ['Auto','Rail','Heli','Chase','Bow'] as const;
export type Shot = typeof shots[number];

export class SprintFilm {
  readonly world: World;
  private start = 0;
  private count = 0;
  private playerOffset: number;
  private frames: {t:number, clock:number, data:Float32Array}[] = [];
  private frame(index: number) { return this.frames[(this.start + index) % capacity]; }
  get end() { return this.count ? this.frame(this.count-1).t : 0; }
  get begin() { return this.count ? this.frame(0).t : 0; }
  get ready() { return this.count > 1; }
  at = 0;
  clock = 0;
  private index = 0;

  constructor(source: World) {
    const skis = source.skis.map(s => ({...s}));
    const me = source.skis.indexOf(source.pl);
    this.playerOffset = me * stride;
    this.world = {...source, env:{...source.env}, skis, pl:skis[me]};
  }

  record(w: World, clock: number, tick: number, last: boolean) {
    if ((this.count && tick % 4 && !last) || (this.count && w.t <= this.end)) return;
    if (this.count === capacity) {
      this.start = (this.start + 1) % capacity;
      this.count--;
    }
    const slot = (this.start + this.count++) % capacity;
    const f = this.frames[slot] ??= { t:0, clock:0, data:new Float32Array(stride*w.skis.length) };
    f.t = w.t;
    f.clock = clock;
    let i = 0;
    for (const s of w.skis) for (const key of fields) f.data[i++] = s[key] ?? 0;
  }

  seek(t: number) {
    if (!this.ready) return;
    this.at = clamp(t, this.begin, this.end);
    let lo = 0, hi = this.count-1;
    while (lo+1 < hi) {
      const mid = (lo+hi) >> 1;
      if (this.frame(mid).t <= this.at) lo = mid;
      else hi = mid;
    }
    this.index = lo;
    const a = this.frame(lo), b = this.frame(hi);
    const f = (this.at-a.t)/(b.t-a.t);
    this.world.t = this.at;
    this.clock = this.world.env.t = a.clock + f*(b.clock-a.clock);
    let j = 0;
    for (const s of this.world.skis) for (const key of fields) {
      const x = a.data[j], y = b.data[j++];
      s[key] = key === 'lands' ? (f < 1 ? x : y) : x + f*(key === 'h' ? angDiff(y,x) : y-x);
    }
  }

  // Rebuild wake history even after a backwards seek. No forward simulation needed.
  trail(ski: number, push: (x:number,z:number,h:number,time:number)=>void) {
    const k = ski*stride;
    for (let j = this.index; j >= 0; j -= 2) {
      const {clock,data} = this.frame(j);
      if (this.clock-clock > 2.4) break;
      if (data[k+speedIndex] > 28 && data[k+airIndex] <= 0) push(data[k],data[k+1],data[k+headingIndex],clock);
    }
  }

  camera(mode: Shot, tall: boolean) {
    const f = (this.at-this.begin)/(this.end-this.begin);
    const shot = mode !== 'Auto' ? mode : f < .21 ? 'Bow' : f < .41 ? 'Rail' : f < .61 ? 'Heli' : f < .87 ? 'Chase' : 'Heli';
    const offset = this.playerOffset+headingIndex;
    let u=0, v=0;
    for (let j=-7; j<=7; j++) {
      const alpha = this.frame(clamp(this.index+j,0,this.count-1)).data[offset], weight=8-Math.abs(j);
      u+=Math.cos(alpha)*weight;
      v+=Math.sin(alpha)*weight;
    }
    const axis=Math.atan2(v,u);
    const heading = shot==='Heli' ? axis+.65*angDiff(this.frame(0).data[offset],axis) : axis;
    const c=Math.cos(heading), b=Math.sin(heading), s=this.world.pl;
    const [along,side,y,lead,aim,lens] = shot==='Rail' ? [36-87*f,tall?92:59,12+7*f,1.7,5.2,tall?60:34]
      : shot==='Heli' ? [-117,121-175*f,212+36*Math.sin(f*Math.PI),5,0,tall?76:52]
      : shot==='Bow' ? [73,19-13*f,17-4*f,-3,6.4,tall?50:29]
      : [-62,22*Math.cos(f*Math.PI),20,24,3.5,tall?63:46];
    return {shot,lens,x:s.x+along*c-side*b,y,z:s.y+along*b+side*c,tx:s.x+c*lead,ty:aim,tz:s.y+b*lead};
  }
}
