// The standard set of pictures, to judge the whole game at once and to compare one day with the next:
//   node miami/tools/look.mjs out-folder [--only noon,night] [--dpr 2] [--wide]
// It runs tools/shot.mjs once with every picture, then puts them together as sheets of six with their names (sheet-1.jpg and so on).
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { mkdirSync } from 'node:fs';

const HERE = dirname(fileURLToPath(import.meta.url)), A = process.argv.slice(2);
const opt = (k, d) => { const i = A.indexOf('--' + k); if (i < 0) return d; const v = A[i + 1]; A.splice(i, 2); return v; };
const flag = k => { const i = A.indexOf('--' + k); if (i >= 0) A.splice(i, 1); return i >= 0; };
const wide = flag('wide'), dpr = opt('dpr', '1'), only = opt('only', ''), out = resolve(A[0] ?? 'look');
mkdirSync(out, { recursive: true });

// Where to stand: x, z, heading in degrees. Each of these shows something the others do not.
const SPOTS = {
  downtown: 'at=-838,662,198&speed=30&throttle=1&secs=3&life=1',
  turn: 'at=-900,700,150&speed=24&throttle=.8&steer=.8&secs=1.6&rivals=3',
  islands: 'at=-215,-640,270&speed=22&secs=2&life=1',
  port: 'at=-600,-230,205&speed=26&secs=2&life=1',
  marina: 'at=700,250,60&speed=12&secs=2&life=1',
  cut: 'at=700,430,22&speed=28&throttle=1&secs=2&life=1',
  ocean: 'at=1900,300,60&speed=28&throttle=1&secs=3',
  beach: 'at=1560,-600,265&speed=18&secs=2',
  river: 'at=-1330,250,190&speed=9&throttle=.3&secs=2&life=1',
  mangroves: 'at=-620,1500,45&speed=24&secs=2',
  wake: 'at=-700,400,200&speed=26&throttle=1&secs=2.4&boat=yacht:36:-6:70:14',
  close: 'at=-900,700,190&speed=25&throttle=1&secs=2&view=-2.4,1.5,3.2,46',
};
const HOURS = ['noon', 'gold', 'dusk', 'night'], jobs = [], keep = only ? only.split(',') : null;
for (const [k, q] of Object.entries(SPOTS)) for (const h of HOURS) if (!keep || keep.includes(k) || keep.includes(h) || keep.includes(`${k}-${h}`)) jobs.push([`${k}-${h}`, `hour=${h}&${q}`]);
const size = wide ? '956x440' : '440x956';
const r = spawnSync('node', [join(HERE, 'shot.mjs'), ...jobs.flatMap(([n, q]) => [join(out, n + '.png'), q]), '--size', size, '--dpr', dpr], { stdio: 'inherit' });

const py = `
import sys, os
from PIL import Image, ImageDraw
out, w, n = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
names = [x for x in sys.argv[4:] if os.path.exists(os.path.join(out, x + '.png'))]
for s in range(0, len(names), n):
    ims = []
    for x in names[s:s + n]:
        im = Image.open(os.path.join(out, x + '.png')).convert('RGB'); im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        ImageDraw.Draw(im).text((8, 8), x, fill=(255, 255, 255), stroke_width=2, stroke_fill=(0, 0, 0)); ims.append(im)
    cols = 6 if ims[0].height > ims[0].width else 2
    rows = -(-len(ims) // cols); sheet = Image.new('RGB', (cols * w, rows * ims[0].height))
    for i, im in enumerate(ims): sheet.paste(im, ((i % cols) * w, (i // cols) * im.height))
    sheet.save(os.path.join(out, 'sheet-%d.jpg' % (s // n + 1)), quality=88)
print(len(names), 'pictures in', out)
`;
spawnSync(process.env.PY ?? 'python3', ['-c', py, out, wide ? '780' : '330', wide ? '4' : '6', ...jobs.map(j => j[0])], { stdio: 'inherit' });
process.exit(r.status ?? 1);
