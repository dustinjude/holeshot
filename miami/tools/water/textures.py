"""Makes the water's two pictures, both repeating without a seam:
  foam.webp   r: lace, the net that churned foam opens into.  g: threads, what is left later.  b: bubbles and clumps, for light and shade inside the foam.
              r and g are ranked: a value v means that a share v of the tile is thinner than this spot, so a cover of a is simply "show where v > 1 - a".
  floor.webp  r: weed (ranked the same way).  g: sand, light and dark, with ripples.  b: caustics, the net of light on the bottom.
Nothing is taken from anywhere: the foam is a few million specks carried about by a made-up flow, the caustics are rays bent by a made-up surface.
  python miami/tools/water/textures.py out_folder        (numpy, scipy, pillow)"""
import sys, numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates
from PIL import Image

out = sys.argv[1]
rnd = np.random.default_rng(11)


def freq(n):
    k = np.fft.fftfreq(n, 1 / n)
    return np.meshgrid(k, k, indexing='xy')


def noise(n, lo, hi, slope=0.0, seed=None):
    """Repeating noise with waves between lo and hi to the tile."""
    r = np.random.default_rng(seed) if seed is not None else rnd
    kx, ky = freq(n)
    k = np.hypot(kx, ky)
    amp = np.where((k >= lo) & (k <= hi), np.maximum(k, 1e-6) ** slope, 0)
    f = np.fft.ifft2(np.fft.fft2(r.standard_normal((n, n))) * amp).real
    return f / f.std()


def grad(f):
    n = f.shape[0]
    kx, ky = freq(n)
    h = np.fft.fft2(f)
    return np.fft.ifft2(2j * np.pi * kx * h).real, np.fft.ifft2(2j * np.pi * ky * h).real


def rank(a):
    o = np.empty(a.size, np.float32)
    o[np.argsort(a, axis=None, kind='stable')] = np.linspace(0, 1, a.size, dtype=np.float32)
    return o.reshape(a.shape)


def at(f, x, y):
    n = f.shape[0]
    return map_coordinates(f, [y * n, x * n], order=1, mode='grid-wrap')


def carried(n, count, steps, cells, swirl, seed):
    """Specks carried by upwellings of several sizes (which push them into the seams between cells) and by eddies (which stretch the seams)."""
    r = np.random.default_rng(seed)
    x, y = r.random(count).astype(np.float32), r.random(count).astype(np.float32)
    m = 512
    shots = []
    pots = [(noise(m, lo, hi, -1.2), noise(m, lo, hi, -1.2), w) for lo, hi, w in cells]
    eddy = [(noise(m, lo, hi, -1.5), noise(m, lo, hi, -1.5), w) for lo, hi, w in swirl]
    for s in range(steps):
        a = s / steps * np.pi * .8
        vx = np.zeros((m, m)); vy = np.zeros((m, m))
        for p, q, w in pots:
            gx, gy = grad(p * np.cos(a) + q * np.sin(a)); k = w / np.hypot(gx, gy).std()
            vx += gx * k; vy += gy * k
        for p, q, w in eddy:
            gx, gy = grad(p * np.cos(a) + q * np.sin(a)); k = w / np.hypot(gx, gy).std()
            vx += -gy * k; vy += gx * k
        dx, dy = at(vx, x, y), at(vy, x, y)
        x = (x + dx) % 1; y = (y + dy) % 1
        shots.append((x, y))
    return shots


def splat(n, x, y):
    d = np.zeros(n * n)
    fx, fy = x * n, y * n
    i, j = np.floor(fx).astype(int), np.floor(fy).astype(int)
    u, v = fx - i, fy - j
    for a, b, w in ((0, 0, (1 - u) * (1 - v)), (1, 0, u * (1 - v)), (0, 1, (1 - u) * v), (1, 1, u * v)):
        d += np.bincount(((j + b) % n) * n + (i + a) % n, w, n * n)
    return d.reshape(n, n)


def foam():
    n = 1024
    cells = [(4, 9, .00050), (10, 22, .00055), (26, 60, .00042)]
    swirl = [(2, 6, .00075), (8, 20, .00045)]
    shots = carried(n, 5_000_000, 34, cells, swirl, 5)
    old = carried(n, 4_000_000, 40, [(3, 7, .00055), (8, 16, .00030)], [(2, 5, .0011), (6, 14, .0008), (20, 44, .0003)], 8)
    soft = lambda a, s: gaussian_filter(a, s, mode='wrap')
    early = splat(n, *shots[15]); late = splat(n, *old[39]); mid = splat(n, *shots[32])
    # Round bubbles: many small, few large, each a bright rim round a darker middle.
    b = np.zeros((n, n)); yy, xx = np.mgrid[-24:25, -24:25]
    for q in range(26000):
        rad = min(20, 1.3 + rnd.pareto(2.3) * 1.5); R = int(rad + 3); w = slice(24 - R, 25 + R)
        d = np.hypot(xx[w, w], yy[w, w]); rim = np.exp(-((d - rad) / .9) ** 2) - .5 * (d < rad)
        cx, cy = rnd.integers(0, n, 2); I = np.arange(cx - R, cx + R + 1) % n; K = np.arange(cy - R, cy + R + 1) % n
        b[np.ix_(K, I)] = np.maximum(b[np.ix_(K, I)] * .6, rim)
    b = b - soft(b, 14)
    e = np.log1p(soft(early, .8)) + .55 * np.log1p(soft(mid, 1.4)); e += .045 * b / b.std() * e.std()
    l = np.log1p(soft(late, .9)) + .35 * np.log1p(soft(late, 2.6)); l += .02 * b / b.std() * l.std()
    clump = np.log1p(soft(early, 2.2)); clump = (clump - soft(clump, 40)); c = clump / clump.std() + .5 * b / b.std() + .2 * noise(n, 40, 160, -.8)
    c = np.clip(.5 + c / c.std() * .19, 0, 1)
    save('foam', rank(e), rank(l), c, 70)


def floor():
    n = 512
    # Weed: patches with torn edges, thinner inside, on every size from meadow to tuft. 48 m to the tile.
    base = noise(n, 1, 5, -1.1, 21) + .55 * noise(n, 5, 20, -1.0, 22) + .42 * noise(n, 20, 110, -.6, 23)
    warp = noise(n, 3, 14, -1.2, 24), noise(n, 3, 14, -1.2, 25)
    y, x = np.mgrid[0:n, 0:n] / n
    weed = rank(at(base, x + warp[0] * .004, y + warp[1] * .004))
    # Sand: ripples that wander and fork, over soft mottling.
    ph = 34 * y * 2 * np.pi + 5 * 0 + 2.2 * noise(n, 1, 6, -1.2, 26) + .9 * noise(n, 6, 18, -1, 27)
    rip = np.sin(ph) + .35 * np.sin(2 * ph + 1.2)
    sand = .5 + .13 * rip * (.45 + .55 * np.clip(noise(n, 1, 7, -1, 28) * .6 + .6, 0, 1)) + .10 * noise(n, 2, 30, -1.0, 29) + .05 * noise(n, 60, 250, 0, 30)
    # Caustics: a fine grid of rays through a rippled surface, counted where they land.
    h = noise(n, 4, 9, -1.6, 31); gx, gy = grad(h); k = .0165 / np.hypot(gx, gy).std(); m = 2600
    v, u = np.mgrid[0:m, 0:m] / m; u, v = u.ravel(), v.ravel(); c = 0
    for s in (.9, 1.0, 1.1): c = c + splat(n, (u + at(gx, u, v) * k * s) % 1, (v + at(gy, u, v) * k * s) % 1)
    c = gaussian_filter(c, .6, mode='wrap'); c /= c.mean(); print('caustics', np.percentile(c, [5, 50, 95, 99.5]))
    save('floor', weed, np.clip(sand, 0, 1), np.clip(c / 4, 0, 1) ** .5, 80)     # the shader squares b and multiplies by 4: the mean light is then 1


def save(name, r, g, b, q):
    im = Image.fromarray((np.stack([r, g, b], -1) * 255 + .5).astype(np.uint8))
    im.save(f'{out}/{name}.webp', quality=q, method=6); im.save(f'{out}/../{name}-look.png') if len(sys.argv) > 2 else None
    import os; print(name, im.size, os.path.getsize(f'{out}/{name}.webp') // 1024, 'KB')


foam()
floor()
