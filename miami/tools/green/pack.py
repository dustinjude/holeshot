# Puts the leaf and bark pictures on one 2048 x 2048 sheet, then (second step) the far pictures, and writes the files the game loads:
# leaf.webp (colour), cover.webp (grey: where there is leaf), leafn.webp (red and green: which way it faces), trees.bin (every shape, deflated).
#   python pack.py near <work> <bark folder>          then bake.py          then  python pack.py all <work> <public/green>
import sys, json, zlib, struct
import numpy as np, cv2
from PIL import Image
STEP, W, X = sys.argv[1:4]; S = 2048
TILE = dict(royal=(0, 0, 1024, 256), coco=(0, 256, 1024, 256), fan=(1024, 0, 512, 512), mangrove=(1536, 0, 512, 512), broad=(0, 512, 512, 512), grape=(512, 512, 512, 512), bloom=(1024, 512, 512, 512))
def rd(p): a = cv2.imread(p, cv2.IMREAD_UNCHANGED).astype(np.float32) / 65535; return np.dstack([a[..., 2], a[..., 1], a[..., 0], a[..., 3]])
def spread(c, a, floor=None):
    """Fills what lies outside the leaf with the colour of the nearest leaf, so that smaller copies of the picture do not go dark at the rim."""
    acc = c * a[..., None]; w = a.copy(); out = np.where(a[..., None] > .5, c, 0); have = a > .5; k = 1
    while not have.all() and k < 1024: k *= 2; A = cv2.blur(acc, (2 * k + 1, 2 * k + 1), borderType=cv2.BORDER_CONSTANT); B = cv2.blur(w, (2 * k + 1, 2 * k + 1), borderType=cv2.BORDER_CONSTANT); new = ~have & (B > 1e-3); out[new] = (A / np.maximum(B, 1e-6)[..., None])[new]; have |= new
    out[~have] = np.array([.25, .35, .15]) if c.shape[2] == 3 else .5; return out
def calm(c, n): # leaves in the open are greyer and darker than they look on their own
    if n == 'bloom': return c
    l = c.mean(2, keepdims=True); return (l + (c - l) * .84) * {'mangrove': .76, 'broad': .86, 'coco': .95, 'royal': .95}.get(n, 1.)
if STEP == 'near':
    col = np.zeros((S, S, 3), np.float32) + .3; cov = np.zeros((S, S), np.float32); nor = np.zeros((S, S, 2), np.float32) + .5
    for n, (x, y, w, h) in TILE.items():
        c = rd(f'{W}/{n}_col.png'); a = c[..., 3]; q = rd(f'{W}/{n}_nor.png'); f = q[..., :2]; f = .5 + (f - .5) * np.where(q[..., 2:3] < .5, -1, 1); col[y:y + h, x:x + w] = spread(calm(c[..., :3], n), a); cov[y:y + h, x:x + w] = a; nor[y:y + h, x:x + w] = spread(np.dstack([f, f[..., :1]]), a)[..., :2]
    def bark(name, crop, size, gain, sat, tint, at):
        d = cv2.imread(f'{X}/{name}_diff.jpg')[..., ::-1].astype(np.float32) / 255; g = cv2.imread(f'{X}/{name}_nor_gl.jpg')[..., ::-1].astype(np.float32) / 255; x0, y0, x1, y1 = crop; d = cv2.resize(d[y0:y1, x0:x1], (size, size), interpolation=cv2.INTER_AREA); g = cv2.resize(g[y0:y1, x0:x1], (size, size), interpolation=cv2.INTER_AREA)
        low = cv2.GaussianBlur(d, (0, 0), 60); d = d / np.maximum(low, .05) * low.mean((0, 1)); l = d.mean(2, keepdims=True); d = np.clip((l + (d - l) * sat) * gain * np.array(tint), 0, 1); x, y = at; col[y:y + size, x:x + size] = d; cov[y:y + size, x:x + size] = 1; nor[y:y + size, x:x + size] = g[..., :2]; print(name, d.mean((0, 1)).round(2))
    bark('palm_tree_bark', (420, 260, 1024, 1024), 256, 1.12, .7, (1, .99, .96), (1536, 512)); bark('palm_bark', (0, 0, 1024, 1024), 256, 2.05, .9, (1.02, 1, .95), (1792, 512)); bark('palm_bark', (0, 200, 700, 900), 256, 1.6, .75, (1.03, .99, .92), (1536, 768)); bark('bark_brown_02', (0, 0, 1024, 1024), 256, 1.05, .6, (1.02, 1, .96), (1792, 768))
    np.savez_compressed(f'{W}/sheet.npz', col=(col * 255 + .5).astype(np.uint8), cov=(cov * 255 + .5).astype(np.uint8), nor=(nor * 255 + .5).astype(np.uint8)); Image.fromarray((np.dstack([col, cov]) * 255 + .5).clip(0, 255).astype(np.uint8)).save(f'{W}/sheet.png')
else:
    z = np.load(f'{W}/sheet.npz'); col = z['col'].astype(np.float32) / 255; cov = z['cov'].astype(np.float32) / 255; nor = z['nor'].astype(np.float32) / 255; head = json.load(open(f'{W}/head.json'))
    for n, c in head['cells'].items():
        w, h = c['size']
        for s, (x, y) in enumerate(c['px']):
            q = rd(f'{W}/far_{n}_{s}_col.png'); a = q[..., 3]; f = rd(f'{W}/far_{n}_{s}_nor.png')[..., :3]; r = np.load(f'{W}/far_{n}_{s}.npy'); v = f * 2 - 1; e = np.dstack([v @ r[0], v @ r[1]]); e *= np.where((v @ r[2])[..., None] < 0, -1, 1); a = np.clip(a * 1.15, 0, 1); a[:2] = a[-1:] = 0; a[:, :2] = a[:, -2:] = 0
            col[y:y + h, x:x + w] = spread(q[..., :3], a); cov[y:y + h, x:x + w] = a; nor[y:y + h, x:x + w] = spread(np.dstack([e, e[..., :1]]) * .5 + .5, a)[..., :2]
    u8 = lambda a: (a * 255 + .5).clip(0, 255).astype(np.uint8); half = lambda a: cv2.resize(a, (S // 2, S // 2), interpolation=cv2.INTER_AREA); big = '--big' in sys.argv
    Image.fromarray(u8(col if big else half(col))).save(f'{X}/leaf.webp', quality=80, method=6); Image.fromarray(u8(cov)).save(f'{X}/cover.webp', quality=78, method=6); g = half(nor); Image.fromarray(u8(np.dstack([g, .5 + 0 * g[..., :1]]))).save(f'{X}/leafn.webp', quality=74, method=6)
    body = open(f'{W}/body.bin', 'rb').read(); j = json.dumps(head, separators=(',', ':')).encode(); j += b' ' * (-(len(j) + 4) % 4); c = zlib.compressobj(9, zlib.DEFLATED, -15); open(f'{X}/trees.bin', 'wb').write(c.compress(struct.pack('<I', len(j)) + j + body) + c.flush())
    Image.fromarray(u8(np.dstack([col, cov]))).save(f'{W}/all.png')
