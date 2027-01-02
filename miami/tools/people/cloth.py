# Makes the one picture that gives the people their folds, seams and faces:   python cloth.py <out.png> [sheet.jpg]
# Eight tiles of 512 dots, two rows of four. Red and blue say how the surface slopes across and up the picture, green how light or dark it is (half is "as it is").
# The outfits' own pictures (CC0, see mh.py) give the folds. Some of their tops are flat, and all their tees have a sign or a name on them: the colours of tops are never
# used, and the flat ones get the folds of another tee, looked up at the same place on the body.
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage
from scipy.spatial import cKDTree
import body, form, mh, rays
from bake import raster

Image.MAX_IMAGE_PIXELS = None
N = 512
CLOTH = ("female_casualsuit02", "female_elegantsuit01", "female_casualsuit01", "male_casualsuit04", "male_casualsuit03", "male_casualsuit06", "male_casualsuit01")
SMALL = ("face-w", "face-m", "shoes02", "shoes01")  # four quarters of the last tile
FACE = (0.655, 0.33, 0.96, 0.635)  # where the front of the head lies in the skin's own layout
STEEP = 0.4  # red and blue: 0.5 + 0.4 x slope


def tile(pic):
    """where a picture lies in the big one: left, bottom, width and height, from 0 to 1 with 0 at the bottom"""
    if pic in CLOTH:
        i = CLOTH.index(pic)
        return i % 4 / 4, (1 - i // 4) / 2, 1 / 4, 1 / 2
    if pic in SMALL:
        i = SMALL.index(pic)
        return 3 / 4 + i % 2 / 8, (1 - i // 2) / 4, 1 / 8, 1 / 4
    return None


def shrink(a, n):
    k = a.shape[0] // n
    return a[: k * n, : k * n].reshape(n, k, n, k, *a.shape[2:]).mean((1, 3))


def load(path, n=None, linear=False):
    n = n or N
    a = np.asarray(Image.open(path).convert("RGB"), np.float32) / 255
    if linear:
        a = a**2.2
    return a if a.shape[0] == n else shrink(a, n)


def slopes(name):
    a = load(os.path.join(mh.SRC, "sys", "clothes", name, name + "_normal.png"), 1024) * 2 - 1
    flat = abs(np.linalg.norm(a, axis=-1) - 1) > 0.35  # what is not cloth is black or has letters on it
    z = np.maximum(a[..., 2], 0.25)
    s = np.stack([a[..., 0] / z, a[..., 1] / z], -1)
    s[ndimage.binary_dilation(flat, iterations=3)] = 0
    return shrink(np.clip(s, -1.6, 1.6), N)


def height(s):
    """the relief whose slopes these are, in dots"""
    k = np.fft.fftfreq(N) * 2 * np.pi
    ky, kx = np.meshgrid(-k, k, indexing="ij")  # up is minus a row
    p, q = np.fft.fft2(-s[..., 0]), np.fft.fft2(-s[..., 1])
    d = kx**2 + ky**2
    d[0, 0] = 1
    return np.real(np.fft.ifft2((-1j * kx * p - 1j * ky * q) / d))


class Piece:
    """a garment on a body: for every dot of its picture where on the body it is, which way the picture runs there, and which kind of thing it is"""

    def __init__(self, name, V, J):
        g = mh.wear("clothes", name)
        Q = mh.turned(g.on(V))
        kind = body.kinds(g, Q, J)
        F, T = mh.triangles(g.F), mh.triangles(g.FT)
        k = np.concatenate([[q] * (len(f) - 2) for f, q in zip(g.F, kind)])
        uv = g.T * [1, -1] + [0, 1]
        self.tri, ba = raster(uv, T, N)
        self.on = self.tri >= 0
        t = np.where(self.on, self.tri, 0)
        self.kind = np.where(self.on, k[t], 0)
        self.P = np.einsum("yxk,yxkj->yxj", ba, Q[F[t]])
        e1, e2 = Q[F[:, 1]] - Q[F[:, 0]], Q[F[:, 2]] - Q[F[:, 0]]
        a, b = g.T[T[:, 1]] - g.T[T[:, 0]], g.T[T[:, 2]] - g.T[T[:, 0]]
        d = a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0]
        d = np.where(abs(d) < 1e-14, 1e-14, d)[:, None]
        U, W = (e1 * b[:, 1:] - e2 * a[:, 1:]) / d, (e2 * a[:, :1] - e1 * b[:, :1]) / d
        n = form.unit(np.cross(e1, e2))
        U = form.unit(U - (U * n).sum(-1, keepdims=True) * n)
        W = form.unit(W - (W * n).sum(-1, keepdims=True) * n - (W * U).sum(-1, keepdims=True) * U)
        self.U, self.W = U[t], W[t]


def grey(rgb):
    return rgb @ [0.2126, 0.7152, 0.0722]


def spread(a, on, n=10):
    """what lies along the edge of a piece goes on past it, so that nothing else bleeds in when the picture is drawn small"""
    far, i = ndimage.distance_transform_edt(~on, return_indices=True)
    k = np.clip(1.6 - far / n, 0, 1)[..., None]
    return a[i[0], i[1]] * k + np.array([0.0, 0.0, 1.0]) * (1 - k)


def cloth(name, V, J, tee):
    g = Piece(name, V, J)
    s = slopes(name)
    top, low = g.kind == 2, g.kind == 3
    if name in ("female_casualsuit02", "female_casualsuit01", "male_casualsuit04"):
        # these tees are flat: the folds of another, turned from the way that picture runs to the way this one does
        t = tee["male_casualsuit06"]
        m = t[0].kind == 2
        S = t[1][m][:, :1] * t[0].U[m] + t[1][m][:, 1:] * t[0].W[m]
        d, i = cKDTree(t[0].P[m]).query(g.P[top], k=6)
        w = 1 / (d + 0.002)
        S = (S[i] * w[..., None]).sum(1) / w.sum(1, keepdims=True)
        s[top] = 1.9 * np.stack([(S * g.U[top]).sum(-1), (S * g.W[top]).sum(-1)], -1)
    elif name == "male_casualsuit06":
        s[top] *= 1.9
    s[~g.on] = 0
    h = height(s)
    hollow = h - ndimage.gaussian_filter(h, 11)
    lum = 1 + np.clip(hollow * 0.09, -0.3, 0.12)
    if name != "female_elegantsuit01":  # the wear and the seams of the trousers, without the colour they had
        c = grey(load(os.path.join(mh.SRC, "sys", "clothes", name, name + "_diffuse.png"), linear=True))
        v = np.clip(c / np.median(c[low]), 0.2, 2.2) ** 0.75
        lum = np.where(low, lum * v, lum)
    return spread(np.dstack([s, np.clip(lum, 0.1, 1.95)]), g.on)


def brows(name, V, uvs, F, FT, n):
    """how much of every dot of the face's tile is eyebrow"""
    e = mh.wear("eyebrows", name)
    Q = e.on(V)
    d = os.path.join(mh.SRC, "sys", "eyebrows", name)
    a = np.asarray(Image.open(os.path.join(d, next(f for f in sorted(os.listdir(d)) if f.endswith(".png")))).convert("RGBA"), np.float32)[..., 3] / 255
    rays.init(V, F)
    # every point of the brow goes to the nearest point of the skin, and from there to the skin's picture
    use = np.unique(F)
    kd = cKDTree(V[use])
    near = [[] for _ in range(len(V))]
    for i, f in enumerate(F):
        for v in f:
            near[v].append(i)
    P2 = np.zeros((len(Q), 2))
    for i, q in enumerate(Q):
        best = (1e9, None)
        for v in use[kd.query(q, k=6)[1]]:
            for t in near[v]:
                a0, b0, c0 = V[F[t]]
                e1, e2, w = b0 - a0, c0 - a0, q - a0
                m = np.array([[e1 @ e1, e1 @ e2], [e1 @ e2, e2 @ e2]])
                y, z = np.linalg.solve(m + np.eye(2) * 1e-12, [w @ e1, w @ e2])
                y, z = max(y, 0), max(z, 0)
                y, z = (y, z) if y + z <= 1 else (y / (y + z), z / (y + z))
                r = np.linalg.norm(a0 + y * e1 + z * e2 - q)
                if r < best[0]:
                    best = (r, (1 - y - z) * uvs[FT[t][0]] + y * uvs[FT[t][1]] + z * uvs[FT[t][2]])
        P2[i] = best[1]
    x0, y0, x1, y1 = FACE
    P2 = (P2 - [x0, y0]) / [x1 - x0, y1 - y0]
    tri, ba = raster(P2 * [1, -1] + [0, 1], mh.triangles(e.F), n)
    uv = np.einsum("yxk,yxkj->yxj", ba, e.T[mh.triangles(e.FT)[np.maximum(tri, 0)]])
    h, w = a.shape
    got = a[np.clip(((1 - uv[..., 1]) * h).astype(int), 0, h - 1), np.clip((uv[..., 0] * w).astype(int), 0, w - 1)]
    return np.where(tri >= 0, got, 0)


def face(sex, skin, brow, V):
    _, T, F, FT, G = mh.base()
    on = [i for i, g in enumerate(G) if g == "body"]
    d = os.path.join(mh.SRC, "sys", "skins", skin)
    im = Image.open(os.path.join(d, next(f for f in sorted(os.listdir(d)) if f.endswith("diffuse.png")))).convert("RGB")
    w = im.size[0]
    x0, y0, x1, y1 = FACE
    n = N // 2
    a = np.asarray(im.crop((round(x0 * w), round((1 - y1) * w), round(x1 * w), round((1 - y0) * w))).resize((n, n), Image.LANCZOS), np.float32) / 255
    c = grey(a**2.2)
    c = c / ndimage.gaussian_filter(c, 34)
    c = np.clip(c, 0.2, 1.4) ** (0.8 if sex == "w" else 0.65)
    # eyes, nose and mouth as they are; the rest of the skin only faintly uneven
    x, y = np.meshgrid((np.arange(n) + 0.5) / n, abs((np.arange(n) + 0.5) / n - 0.5))
    soft = lambda d: np.clip(1.7 - d, 0, 1)
    part = np.maximum.reduce([soft(np.hypot((x - 0.83) / 0.06, y / 0.09)), soft(np.hypot((x - 0.71) / 0.07, y / 0.06)), soft(np.hypot((x - 0.6) / 0.05, (y - 0.12) / 0.07))])
    c = 1 + (c - 1) * (0.25 + 0.75 * part)
    c = np.maximum(c, 0.66 * soft(np.hypot((x - 0.83) / 0.07, y / 0.11)))  # the gap between the lips stays a faint line
    big = brows(brow, V, T, mh.triangles([F[i] for i in on]), mh.triangles([FT[i] for i in on]), n * 3)
    c *= 1 - (0.62 if sex == "w" else 0.74) * np.clip(1.4 * ndimage.gaussian_filter(shrink(big, n), 0.5), 0, 1)
    # the rest of the skin has no picture: along the edge this one fades into it
    e = np.minimum(np.arange(n), np.arange(n)[::-1]) / 26
    k = np.clip(np.minimum(e[None], e[:, None]), 0, 1)
    return np.dstack([np.zeros((n, n, 2)), 1 + (c - 1) * k])


def shoe(name):
    im = Image.open(os.path.join(mh.SRC, "sys", "clothes", name, name + "_diffuse.png")).convert("RGBA").resize((N // 2, N // 2), Image.LANCZOS)
    a = np.asarray(im, np.float32) / 255
    on = a[..., 3] > 0.5
    c = grey(a[..., :3] ** 2.2)
    k = ndimage.gaussian_filter(c * on, 16) / np.maximum(ndimage.gaussian_filter(on * 1.0, 16), 1e-3)
    c = np.clip(c / np.maximum(k, 1e-3), 0.25, 1.7) ** 0.7
    # soles have a maker's pattern: they stay plain
    g = mh.wear("clothes", name)
    n = N // 2
    tri, _ = raster(g.T * [1, -1] + [0, 1], mh.triangles(g.FT), n)
    V = mh.base()[0]
    Q = g.on(V)
    f = mh.triangles(g.F)
    nrm = np.cross(Q[f[:, 1]] - Q[f[:, 0]], Q[f[:, 2]] - Q[f[:, 0]])
    down = form.unit(nrm)[:, 1] < -0.6
    sole = ndimage.binary_dilation((tri >= 0) & down[np.maximum(tri, 0)], iterations=3)
    c = np.where(sole, 1, c)
    h = ndimage.gaussian_filter(c, 0.8) * 1.6  # laces and seams stand out a little
    s = np.stack([-ndimage.sobel(h, 1) / 8, ndimage.sobel(h, 0) / 8], -1)
    return spread(np.dstack([np.clip(s, -0.8, 0.8), c]), on & (tri >= 0), 5)


if __name__ == "__main__":
    out = np.zeros((2 * N, 4 * N, 3), np.float32)

    def put(pic, a):
        x, y, w, h = tile(pic)
        r, c = round((1 - y - h) * 2 * N), round(x * 4 * N)
        out[r : r + a.shape[0], c : c + a.shape[1]] = a

    shape = {s: mh.shaped(sex=s) for s in ("male", "female")}
    where = {s: {k: mh.turned(v) for k, v in mh.joints(V).items()} for s, V in shape.items()}
    tee = {}
    for s in ("male", "female"):
        tee[s] = {"male_casualsuit06": (Piece("male_casualsuit06", shape[s], where[s]), slopes("male_casualsuit06"))}
    for n in CLOTH:
        s = n.split("_")[0]
        put(n, cloth(n, shape[s], where[s], tee[s]))
        print(n, flush=True)
    put("face-w", face("w", "young_caucasian_female", "eyebrow001", shape["female"]))
    put("face-m", face("m", "young_caucasian_male", "eyebrow009", shape["male"]))
    for n in ("shoes02", "shoes01"):
        put(n, shoe(n))
    px = np.dstack([0.5 + STEEP * out[..., 0], out[..., 2] / 2, 0.5 + STEEP * out[..., 1]])
    Image.fromarray((np.clip(px, 0, 1) * 255).round().astype(np.uint8)).save(sys.argv[1])
    if len(sys.argv) > 2:  # to look at: the relief lit from the upper left
        L = form.unit(np.array([-0.5, 0.6, 0.62]))
        n = form.unit(np.dstack([out[..., 0], out[..., 1], np.ones(out.shape[:2])]))
        v = np.clip(n @ L, 0, 1) * out[..., 2] / L[2] * 0.42
        Image.fromarray((np.clip(v, 0, 1) ** (1 / 1.6) * 255).astype(np.uint8)).save(sys.argv[2], quality=92)
