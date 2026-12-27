// Trouble with the patrol, as the rider meets it: what is said, what it costs and what is remembered. patrol.ts moves the boats and keeps the score.
import { type Board, type Bay } from './bay.ts';
import { clock } from './lap.ts';
import { GIVE, Patrol, type Word } from './patrol.ts';

export class Law {
  readonly patrol: Patrol;
  private bay: Bay;
  private blind = false; private afar = false;
  /** How the last one ended: he got away, they had him, or he stopped when he was told to. '' before the first. */
  last: '' | 'away' | 'caught' | 'stopped' = '';
  /** What is in Linwood's boat, by what Forty did for him on Thursday (deed 'ring'): the sick pump (62 mph), a new ring (75), or the old one cleaned up and called new (60). */
  get pump(): 'sick' | 'new' | 'old' { const r = this.bay.deed('ring'); return r === 'new' || r === 'old' ? r : 'sick'; }

  constructor(bay: Bay) {
    const { me, sea, world, traffic } = bay.sim;
    this.bay = bay;
    // A patrol boat that takes up the chase leaves the ordinary traffic, if the traffic can spare it.
    this.patrol = new Patrol({ me, sea, world, boats: traffic.boats, take: b => traffic.take(b) });
  }
  get on() { return this.patrol.on; }
  /** The patrol comes for him without a reason: from the menu, or from the story, which can say where the first boat comes from and what is said first. */
  start(o: { from?: { x: number; z: number; yaw?: number }; say?: string[] } = {}) { this.patrol.start(); this.bay.voice.say(o.say ?? ['wait'], true); }
  end() { this.patrol.end(); this.blind = this.afar = false; }

  tick(dt: number) {
    const b = this.bay, p = this.patrol, quiet = b.racing.on || !b.riding || b.racing.lap.on || b.face.reading || b.docks.tied !== null || b.week.quiet || b.acts.quiet;
    for (const w of p.tick(dt, quiet)) this.heard(w);
    if (!p.on) { this.blind = this.afar = false; return; }
    const near = p.hunters.reduce((a, q) => Math.min(a, q.far), 1e9), say = (...k: string[]) => b.voice.say(k);
    // What he says while it goes on: that he cannot see you, that he can again, that you should take it easy.
    if (p.cool > 1.4 && !this.blind) this.blind = say('sight');
    if (p.cool <= 0 && near < 110 && (this.blind || this.afar) && p.time > 4 && say('there')) this.blind = this.afar = false;
    if (near > 200) this.afar = true;
    if (p.grip > .55) say('easy');
  }
  private heard(w: Word) {
    const { face, voice, save, racing } = this.bay, secs = (t: number) => clock(t).slice(0, -3);
    if (w.kind === 'on') { racing.lap.reset(); face.say('Patrol', 'Get out of their sight', 2.8); voice.say(['close', 'saw']); }
    if (w.kind === 'more') { face.say('One more ahead', '', 1.6); voice.say(['two']); }
    if (w.kind === 'hit') voice.say(['county']);
    if (w.kind === 'lost') {
      this.last = 'away';
      save.lost++; this.bay.keep();
      for (const [f, l, at] of [[784, .3, 0], [988, .3, .13], [1319, .5, .26]]) face.note(f, l, 1, at);
      face.say('Lost them', `After ${secs(w.time)}`, 3.4); voice.say(['home', 'small'], true);
    }
    if (w.kind === 'caught') {
      this.last = 'caught';
      // What he has on him is gone; what is at home stays his.
      const had = save.carry; save.carry = 0; this.bay.held = 2.4; this.bay.keep();
      face.note(196, .5, 1.2); face.say('Caught', had ? `They kept your $${had}` : `You held out for ${secs(w.time)}`, 3.4); voice.say(['hard', 'breathe'], true);
    }
  }
  board(): Board {
    const p = this.patrol, n = p.hunters.length;
    return { clock: clock(p.time).slice(0, -3), under: p.cool > .4 ? `Out of sight, ${Math.ceil(GIVE - p.cool)}` : p.grip > .3 ? 'They nearly have you' : `${n} ${n > 1 ? 'boats' : 'boat'} after you` };
  }
}
