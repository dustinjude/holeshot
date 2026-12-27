"""Paints the two pictures the spray is drawn with. Run: python miami/tools/spray/make.py   (needs numpy, scipy, pillow)

Each picture is one grey value a pixel: not how bright the water is, but how long it lasts. The shader keeps the pixels above a threshold and
raises the threshold as the water ages. So a whole sheet first gets holes, then is a net of threads, then a scatter of drops, like the real thing.
  sheet.webp   512 square, repeats on every side: a thin film tearing along the borders between growing holes.
  burst.webp   1024 square, four by four pieces: row 0 tongues of a jet, row 1 torn scraps of film, row 2 spatter, row 3 threads with beads. All fly toward +x.
"""
import os
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates
from scipy.spatial import cKDTree

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'public', 'spray')
R = np.random.default_rng(11)


def noise(n, size, seed):
    """Smooth random field that repeats, about 0 with spread 1. `size` is the size of its features in pixels."""
    a = gaussian_filter(np.random.default_rng(seed).standard_normal((n, n)), size, mode='wrap')
    return (a - a.mean()) / a.std()


def web(n, cells, seed, warp, square=1.0):
    """Holes that grow until only the borders between them are left: 0 in the middle of a hole that opens early, 1 on the thickest knots."""
    r = np.random.default_rng(seed)
    p = r.random((cells, 2)) * n
    tree = cKDTree(p, boxsize=n)
    y, x = np.mgrid[0:n, 0:n].astype(float)
    x = (x + noise(n, 14, seed + 1) * warp + noise(n, 5, seed + 2) * warp * .35) % n
    y = (y + noise(n, 14, seed + 3) * warp + noise(n, 5, seed + 4) * warp * .35) % n
    d, i = tree.query(np.stack([x.ravel(), y.ravel()], 1), k=3)
    d = d.reshape(n, n, 3)
    i = i.reshape(n, n, 3)[..., 0]
    s = n / np.sqrt(cells)
    border = np.clip((d[..., 1] - d[..., 0]) / (s * .62), 0, 1)
    knot = np.clip(1 - (d[..., 2] - d[..., 0]) / (s * .34), 0, 1)
    opens = r.random(cells)[i] ** 1.4 * .62
    near = (1 - border) ** 3.2
    return np.clip(opens * .8 + (1 - opens) * near * .74 + knot ** 1.5 * .30, 0, 1)


def sheet(n=512, seed=5):
    a, b = web(n, 46, seed, 9), web(n, 300, seed + 20, 5)
    f = a * .66 + b * .34 + noise(n, 3, seed + 40) * .035 + noise(n, 26, seed + 41) * .045
    # Threads do not thin evenly: they pinch, and what is between two pinches pulls itself into a drop.
    f *= 1 - .22 * np.clip(noise(n, 4.5, seed + 42), 0, 2)
    lo, hi = np.percentile(f, [1, 99.7])
    return np.clip((f - lo) / (hi - lo), 0, 1)


def discs(n, drops):
    """Draws drops as (x, y, radius, how long it lasts, stretch, angle) into one field, keeping the longest lasting at each pixel."""
    f = np.zeros((n, n))
    for x, y, r, k, s, a in drops:
        w = int(np.ceil(r * s)) + 2
        x0, x1, y0, y1 = max(0, int(x) - w), min(n, int(x) + w + 1), max(0, int(y) - w), min(n, int(y) + w + 1)
        if x0 >= x1 or y0 >= y1:
            continue
        yy, xx = np.mgrid[y0:y1, x0:x1]
        c, q = np.cos(a), np.sin(a)
        u, v = ((xx - x) * c + (yy - y) * q) / s, (yy - y) * c - (xx - x) * q
        d = np.sqrt(u * u + v * v) / r
        f[y0:y1, x0:x1] = np.maximum(f[y0:y1, x0:x1], k * np.clip(1.25 - d * d * 1.25, 0, 1) ** .6)
    return f


def path(n, x, y, a, length, wobble, r):
    """A thread of water: points along a wandering line."""
    P = []
    bend = 0
    home = a
    for _ in range(int(length)):
        bend = bend * .95 + r.normal() * wobble
        a += bend * .012 + (home - a) * .03
        x += np.cos(a)
        y += np.sin(a)
        P.append((x, y, a))
    return P


def threads(n, r, count, spread, fat, x0=.06, long=(.35, .85), beads=1.0):
    D = []
    for _ in range(count):
        a = r.normal() * spread
        P = path(n, n * (x0 + r.random() * .22), n * (.5 + r.normal() * .10), a, n * r.uniform(*long), .5, r)
        w, k = fat * r.lognormal(0, .45), r.uniform(.45, .95)
        m = len(P)
        for j, (x, y, b) in enumerate(P):
            t = j / m
            pinch = .55 + .45 * np.sin(j * .24 + r.random() * .4)
            D.append((x, y, max(.8, w * (1 - t * .72) * (.6 + .4 * pinch)), k * (1 - t * .5) * (.72 + .28 * pinch), 1.3, b))
            if r.random() < .05 * beads:
                D.append((x + r.normal() * 3, y + r.normal() * (3 + 9 * t), r.uniform(1.2, 1.2 + fat * .9), r.uniform(.5, 1), 1.2, b))
    return D


def spatter(n, r, count, cx, cy, sx, sy, small=1.0, big=6.5, stretch=1.25):
    D = []
    # Drops come in strings and clumps, never evenly: scatter clumps first, then drops round them.
    clumps = [(cx + r.normal() * sx, cy + r.normal() * sy, r.uniform(.10, .5), r.normal() * .5) for _ in range(max(3, count // 26))]
    for _ in range(count):
        x, y, s, a = clumps[r.integers(len(clumps))]
        q = r.normal() * s * sx * 1.1
        x, y = x + q * np.cos(a) + r.normal() * sx * .07, y + q * np.sin(a) + r.normal() * sy * .09
        rad = small * (1 - r.random() * .985) ** (-1 / 2.3)
        rad = min(rad, big)
        D.append((x * n, y * n, rad, min(1, .30 + .5 * (rad / big) ** .7 + r.random() * .28), stretch + r.random() * .4, r.normal() * .25))
    return D


def cell(kind, v, n=512):
    r = np.random.default_rng(100 * kind + v + 3)
    y, x = np.mgrid[0:n, 0:n] / n
    if kind == 0:      # tongues of the jet: a ragged white core with threads and drops streaming off it
        f = discs(n, threads(n, r, 30, .16, 5.4, .05, (.4, .86)) + spatter(n, r, 900, .56, .5, .20, .13, 1.05, 5.6, 1.7))
        w = .055 + .15 * np.clip((x - .08) * 1.3, 0, 1)
        core = np.exp(-(((y - .5 - .04 * np.sin(x * 9 + v * 2)) / w) ** 2)) * np.clip((x - .04) * 8, 0, 1) * np.clip((.92 - x) * 2.4, 0, 1)
        body = core * (.44 + .20 * noise(n, 5, v + 7) + .15 * noise(n, 15, v + 17))
        f = np.maximum(f * (.55 + .45 * np.clip(core * 1.6, 0, 1)), np.clip(body, 0, .92))
    elif kind == 1:    # a scrap of film, holes and all, with beads leaving its far side
        t = np.roll(sheet(n, 60 + v * 3), (v * 70, v * 130), (0, 1))
        d = np.hypot((x - .45) / 1.15, (y - .5) / .82)
        edge = .30 + noise(n, 34, 70 + v) * .035 + noise(n, 12, 80 + v) * .022
        s = np.clip((edge - d) / .13, -1, 1)
        f = np.maximum(np.clip(t * .95 * np.clip(s * 1.4 + .55, 0, 1), 0, 1) * (s > -.6), discs(n, spatter(n, r, 620, .56, .5, .20, .20, 1.05, 5, 1.35)) * .95)
        f = np.maximum(f, discs(n, threads(n, r, 12, .55, 3.2, .34, (.25, .52))) * .9)
    elif kind == 2:    # spatter alone
        f = discs(n, spatter(n, r, 1000 + 260 * v, .5, .5, .16, .15, 1.05, 5.8, 1.6))
    else:              # a few long threads pulling into beads
        f = discs(n, threads(n, r, 10 + 3 * v, .34, 3.4, .05, (.5, .9), 2.4) + spatter(n, r, 620, .62, .5, .17, .16, 1.05, 5, 1.6))
    # Nothing may touch the edge of its square.
    m = np.clip(np.minimum(np.minimum(x, 1 - x), np.minimum(y, 1 - y)) / .05, 0, 1)
    f = f * m
    return f.reshape(n // 2, 2, n // 2, 2).mean((1, 3))


def save(f, name, q):
    p = os.path.join(OUT, name)
    Image.fromarray((np.clip(f, 0, 1) * 255 + .5).astype(np.uint8)).convert('RGB').save(p, quality=q, method=6)
    print(name, f.shape, os.path.getsize(p) // 1024, 'kB')


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    save(sheet(), 'sheet.webp', 86)
    save(np.concatenate([np.concatenate([cell(k, v) for v in range(4)], 1) for k in range(4)], 0), 'burst.webp', 86)
