// Pictures of the week's story on the real page, played by a robot that goes where the marker points:
//   node miami/tools/story.mjs out-folder "start:3,12,20" "white:35,42,60" [--say new,in,hers] [--dpr 1]
// Each is a beat and the seconds into it at which a picture is taken. Beats that follow without a break are played on.
import { join, resolve } from 'node:path';
import { mkdirSync } from 'node:fs';
import { browse } from './browser.mjs';

const A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf('--' + k); if (i < 0) return d; const v = A[i + 1]; A.splice(i, 2); return v; };
const say = opt('say', 'new,in').split(','), dpr = Number(opt('dpr', '1')), out = resolve(A.shift()); mkdirSync(out, { recursive: true });

await browse(async (page, url) => {
  const p = await page(440, 956, dpr, { hasTouch: true, isMobile: true });
  await p.goto(url); await p.waitForSelector('.go:not(#sheet .go), #fault', { timeout: 100e3 });
  await p.evaluate(async say => {
    const R = window.ride; R.hold.on = true;
    const { Ways, SKI } = await import('/src/core/ways.ts'), b = R.bay, ways = new Ways(b.sim.world, SKI);
    const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), lim = (v, m) => Math.max(-m, Math.min(m, v));
    let way = null, to = null, k = 0, open = 0;
    const at = (x, z, stop) => {
      const m = b.me, d = Math.hypot(x - m.x, z - m.z);
      if (!to || Math.hypot(to[0] - x, to[1] - z) > 12 || (way && Math.hypot(way.x[k] - m.x, way.z[k] - m.z) > 60)) { to = [x, z]; way = ways.now(m.x, m.z, x, z); k = 0; }
      let gx = x, gz = z; if (way && d > 10) { k = way.nearest(m.x, m.z, k, k + 30); [, , gx, gz] = way.spot(k, m.x, m.z, 6 + m.speed * .5); }
      const t = wrap(Math.atan2(gz - m.z, gx - m.x) - m.yaw), bend = way ? Math.abs(way.bend[Math.min(way.n - 1, k + 4)]) : 0, v = Math.min(stop ? Math.max(0, d - 2) * .5 : 40, bend > .02 ? Math.sqrt(9 / bend) : 40);
      return { steer: lim(t * 2.2, 1), throttle: m.speed < v ? (Math.abs(t) > 1.4 ? .45 : 1) : 0, brake: stop && m.speed > v + 2 ? 1 : 0, weight: 0 };
    };
    R.input.update = () => {
      const m = b.mark, me = b.me;
      if (b.docks.tied) return { steer: 0, throttle: b.docks.stay || b.docks.going || b.face.reading ? 0 : 1, brake: 0, weight: 0 };
      if (b.racing.on) { const g = b.racing.buoy; return g && b.racing.crew.t > .2 ? at(g.x + g.gx * 7, g.z + g.gz * 7) : { steer: 0, throttle: 0, brake: 0, weight: 0 }; }
      if (m) return at(m.x, m.z, !/eye|flats|cut/.test(m.word));
      return at(-300, 700);
    };
    // One tick, and a tap on whatever is asking: the answers wanted, or the last button.
    R.play = s => {
      for (let i = 0; i < s * 60; i++) {
        R.step(); open = b.face.reading ? open + 1 : 0;
        if (open > 150) {
          open = 0;
          const bs = [...document.querySelectorAll('#scene:not(.off) .asks:not(.off) button:not(:disabled), #wall:not(.off) button:not(:disabled), #card:not(.off) button')].filter(e => !e.closest('[hidden]'));
          if (bs.length) (bs.find(e => e.dataset.to && say.includes(e.dataset.to)) ?? bs[0]).click(); else document.querySelector('#scene')?.click();
        }
      }
      return b.save.step;
    };
  }, say);
  await p.tap('.go');
  for (const a of A) {
    const [key, times] = a.split(':'); let t = 0;
    await p.evaluate(k => { const b = window.ride.bay; if (b.save.step !== k || !b.week.on) { b.stop(); if (k !== 'start') b.put(-200, 160, 3); if (k !== 'start') b.week.to(k); } }, key);
    for (const s of times.split(',').map(Number)) {
      const t0 = Date.now(), step = await p.evaluate(n => window.ride.play(n), s - t); t = s;
      await p.evaluate(() => new Promise(r => { const h = window.ride.hold; h.want = 4; const f = () => (h.want > 0 ? requestAnimationFrame(f) : r()); requestAnimationFrame(f); }));
      await p.waitForTimeout(400); await p.screenshot({ path: join(out, `${key}-${s}.png`) });
      console.log(key, s, step, ((Date.now() - t0) / 1000).toFixed(0) + ' s');
    }
  }
  console.log(p.faults.length ? 'faults: ' + p.faults.slice(0, 4).join(' | ') : 'no faults');
}, {});
