// The page as the bay knows it (Face in game/bay.ts): the display, the sound and the camera. main.ts puts it together and keeps it moving.
import { type App } from './game/app.ts';
import { type Card, type Entry, type Face, type Heard, type Noise, type Open, type Scene, type Shot, type Wall } from './game/bay.ts';
import { type Light } from './game/save.ts';
import { type Shots } from './game/shots.ts';
import { shown } from './game/voice.ts';
import { Around } from './audio/around.ts';
import { Radio } from './audio/radio.ts';
import { Sound } from './audio/sound.ts';
import { Station } from './audio/station.ts';
import { type BoatsPart, type RaceBuoy } from './gfx/boats.ts';
import { CardPanel } from './ui/card.ts';
import { ScenePanel } from './ui/scene.ts';
import { Veil } from './ui/veil.ts';
import { WallPanel } from './ui/wall.ts';
import { type UI } from './ui/ui.ts';

export class Page implements Face {
  readonly sound = new Sound();
  readonly radio = new Radio(this.sound, './');
  readonly around = new Around(this.sound);
  readonly station = new Station(this.sound, './');
  readonly pegs = new WallPanel();
  readonly cards = new CardPanel();
  readonly still: ScenePanel;
  readonly veil = new Veil();
  /** Something has changed that has to be drawn, even while the ride waits. */
  dirty = true;
  /** Whom he has met: set once the save is there. */
  met: string[] = [];
  private ui: UI;
  private app!: App;
  private shots!: Shots;

  constructor(ui: UI) {
    this.ui = ui;
    this.still = new ScenePanel(k => { this.radio.play(k); return shown(k, this.met); }, () => this.radio.stop());
    // The one that goes in last lies underneath.
    ui.panel(this.veil.el); ui.panel(this.still.el); ui.panel(this.pegs.el); ui.panel(this.cards.el);
  }
  /** The picture is there. */
  begin(app: App, shots: Shots) { this.app = app; this.shots = shots; }

  // ---- words and sounds ----
  say(big: string, small = '', secs = 2.6) { this.ui.say(big, small, secs); }
  caption(who: string, text: string, hue = '') { this.ui.radio(who, text, hue); }
  speak(key: string) { return this.radio.play(key); }
  hush() { this.radio.stop(); }
  note(hz: number, secs = .2, loud = 1, after = 0) { this.sound.note(hz, secs, loud, after); }
  play(name: Heard, at?: () => { x: number; z: number }, loud?: number): Noise { return this.around.play(name, at, loud); }
  flash(up: boolean) { this.ui.flash(up); }

  // ---- panels ----
  scene(s: Scene): Open {
    const p = this.still;
    p.open(s, s.still && `./still/${s.still}.jpg`);
    return { get answer() { return p.answer; }, shut: () => p.shut() };
  }
  wall(w: Wall): Open { return this.pegs.open(w); }
  card(c: Card | null) { this.cards.show(c); }
  song(key: string) { this.station.play(key); }
  table(title: string, small: string, rows: Entry[], again = true) { this.ui.results(title, small, rows, again); }
  shut() { this.ui.shut(); this.still.shut(); this.pegs.shut(); this.cards.show(null); }
  get reading() { return this.ui.reading || this.still.on || this.pegs.on; }

  // ---- the picture ----
  buoys(list: RaceBuoy[], start: { x: number; z: number; yaw: number }) {
    const p = this.app.stage.part<BoatsPart>('boats');
    if (p) { p.buoys = list; p.start = start; }
    this.dirty = true;
  }
  shot(s: Shot | null, glide?: number) { this.shots?.shot(s, glide); }
  lineUp() { this.shots?.lineUp(); this.dirty = true; }
  snap() { this.shots?.cut(); this.app.chase.snap(this.app.me); this.dirty = true; }
  light(l: Light, words?: string) { this.veil.over(() => { this.app.hour(l); this.dirty = true; }, words); }
  /** Once a frame. */
  tick(dt: number) { this.ui.talk(this.still.on || this.pegs.on); this.still.tick(dt); this.veil.tick(dt, !this.app.stage.stale); }
}
