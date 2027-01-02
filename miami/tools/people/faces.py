# Paints every body's face as it is seen from in front into the picture of cloth and faces:   python faces.py <work folder> <cloth.png> <out.png>
# Close by, a face has eyes and nostrils of its own. The simpler levels have a handful of corners there, too few to follow the folds in the skin's own layout. They get this
# instead: the head unrolled round its axis, eyes included, which has no folds and fits whatever corners are left. The mouth is taken from here at every level.
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage
import form, rays
from cloth import FACE, STEEP, tile
from people import BODIES

SIZE = (85, 100)  # dots across and up for each face
WIDE = 1.25  # how far round the head it goes to either side, in radians
MORE = 4  # drawn this much larger, then shrunk
ORDER = [n for n in BODIES if "like" not in BODIES[n]]  # the four of the story have theirs in a picture of their own (cast.py)


def front(name):
    """where the face of a body lies in the big picture: left, bottom, width and height, 0 at the bottom. Two of the women's tees have the same layout: one made room."""
    i = ORDER.index(name)
    return (1024 + i % 6 * SIZE[0]) / 2048, 1 - (i // 6 + 1) * SIZE[1] / 1024, SIZE[0] / 2048, SIZE[1] / 1024


def head(eyes):
    """the axis of the head and how high its face goes, from the points of the eyes"""
    x, y = eyes[:, 0].mean(), eyes[:, 1].mean()
    return x - 0.075, y - 0.12, y + 0.075


def unroll(P, h):
    """how far round and how far up a face the points lie, from 0 to 1, and how far from the axis"""
    x, z = P[..., 0] - h[0], P[..., 2]
    return 0.5 + 0.5 * np.arctan2(z, x) / WIDE, (P[..., 1] - h[1]) / (h[2] - h[1]), np.hypot(x, z)


def triangles(part):
    F, T, k = [], [], 0
    for f in part["F"]:
        c = part["uv"][k : k + len(f)]
        F += [(f[0], f[i], f[i + 1]) for i in range(1, len(f) - 1)]
        T += [(c[0], c[i], c[i + 1]) for i in range(1, len(f) - 1)]
        k += len(f)
    return np.array(F), np.array(T)


def seen(P, F, h, w, t):
    """for every dot of the unrolled picture the outermost triangle there, and the shares of its corners"""
    u, v, r = unroll(P, h)
    x, y = u * w - 0.5, (1 - v) * t - 0.5
    far, at, share = np.zeros((t, w)), np.full((t, w), -1), np.zeros((t, w, 3))
    for i, f in enumerate(F):
        X, Y, R = x[f], y[f], r[f]
        if X.min() < -20 or X.max() > w + 20 or Y.max() < 0 or Y.min() > t - 1 or P[f, 0].max() < h[0]:
            continue
        x0, x1, y0, y1 = max(int(np.ceil(X.min())), 0), min(int(X.max()), w - 1), max(int(np.ceil(Y.min())), 0), min(int(Y.max()), t - 1)
        d = (Y[1] - Y[2]) * (X[0] - X[2]) + (X[2] - X[1]) * (Y[0] - Y[2])
        if x1 < x0 or y1 < y0 or abs(d) < 1e-9:
            continue
        gx, gy = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1))
        a = ((Y[1] - Y[2]) * (gx - X[2]) + (X[2] - X[1]) * (gy - Y[2])) / d
        b = ((Y[2] - Y[0]) * (gx - X[2]) + (X[0] - X[2]) * (gy - Y[2])) / d
        c = 1 - a - b
        q = a * R[0] + b * R[1] + c * R[2]
        s = np.s_[y0 : y1 + 1, x0 : x1 + 1]
        ok = (a > -1e-6) & (b > -1e-6) & (c > -1e-6) & (q > far[s])
        far[s] = np.where(ok, q, far[s])
        at[s] = np.where(ok, i, at[s])
        share[s] = np.where(ok[..., None], np.stack([a, b, c], -1), share[s])
    return far, at, share


def pierced(s, on):
    """Dots where the inside of the mouth comes through the lip by a hair: small spots below the nose whose place in the skin's own picture (`s`) is some way from that of the
    dots round them."""
    far = on & (abs(s - ndimage.median_filter(s, (25, 25, 1))).max(-1) > 0.02)
    far[: int(0.6 * len(s))] = False
    part, n = ndimage.label(far)
    return far & (np.bincount(part.ravel(), minlength=n + 1)[part] < 400)


def paint(name, big, W):
    D = np.load(os.path.join(W, name + ".npz"), allow_pickle=True)
    skin, eyes = (next(p for p in D["parts"] if p["name"] == n) for n in ("skin", "eyes"))
    F, T = triangles(skin)
    E, U = triangles(eyes)
    P = skin["P"]
    h = head(P[np.unique(E)])
    w, t = SIZE[0] * MORE, SIZE[1] * MORE
    far, at, share = seen(P, np.concatenate([F, E]), h, w, t)
    on, eye = at >= 0, at >= len(F)
    x0, y0, x1, y1 = FACE
    layout = lambda: (np.einsum("yxk,yxkj->yxj", share, np.concatenate([T, U])[np.maximum(at, 0)]) - [x0, y0]) / [x1 - x0, y1 - y0]
    bad = pierced(layout(), on & ~eye)
    if bad.any():  # they take what is beside them
        y, x = ndimage.distance_transform_edt(bad, return_distances=False, return_indices=True)
        far, at, share = far[y, x], at[y, x], share[y, x]
    i = np.maximum(at, 0)
    f = np.concatenate([F, E])[i]
    q = np.einsum("yxk,yxkj->yxj", share, P[f])
    # the tone of the skin's own picture at the same spot
    s = layout()
    uv = s * [x1 - x0, y1 - y0] + [x0, y0]
    ok = on & ~eye & ((s > 0.004) & (s < 0.996)).all(-1)
    r = tile("face-w" if name[0] == "w" or name == "h2" else "face-m")
    H, B = big.shape[:2]
    tone = ndimage.map_coordinates(big[..., 1], [(1 - r[1] - s[..., 1] * r[3]) * H - 0.5, (r[0] + s[..., 0] * r[2]) * B - 0.5], order=1, mode="nearest") / 128
    tone = np.where(ok, tone, 1.0)
    # what the open sky does not reach: eye sockets, under the nose, between the lips
    n = np.cross(P[f[..., 1]] - P[f[..., 0]], P[f[..., 2]] - P[f[..., 0]])
    n = form.unit(ndimage.gaussian_filter(form.unit(n + [1e-12, 0, 0]), (3, 3, 0)))
    all_ = np.concatenate([P[F], P[E]]).reshape(-1, 3)
    rays.init(all_, np.arange(len(all_)).reshape(-1, 3))
    sky = np.ones((t, w))
    sky[on] = np.nan_to_num(rays.ao(q[on] + n[on] * 0.002, n[on], 96, 0.05), nan=1.0)
    sky = np.clip(ndimage.gaussian_filter(sky, 2), 0.05, 1)
    tone = tone * np.clip(sky * 1.25, 0, 1) ** 0.7
    # The white of an eye is lighter than any skin: tones above 1.6 mean that. The rest of it is a dark ring and a pupil.
    d = np.hypot(uv[..., 0] - 0.5, uv[..., 1] - 0.5) / 0.45
    tone = np.where(eye, np.where(d < 0.5, 0.16, 1.62 + 0.33 * np.clip(sky * 1.3, 0, 1)), tone)
    # the relief that is finer than the corners of these levels
    m = np.array([(h[2] - h[1]) / t, 2 * WIDE * 0.085 / w])  # metres a dot, up and across
    far = np.where(on, far, np.median(far[on]))
    fine = ndimage.gaussian_filter(far, 0.0018 / m) - ndimage.gaussian_filter(far, 0.008 / m)
    sx, sy = -np.gradient(fine, axis=1) / m[1], np.gradient(fine, axis=0) / m[0]
    sx, sy = 0.5 * np.tanh(sx), 0.5 * np.tanh(sy)
    even = (SIZE[1] / 1024 / (h[2] - h[1])) / (SIZE[0] / 2048 / (2 * WIDE * 0.085))  # the shader takes both ways for equally long
    # everything ends before the edge, which is what the rest of the head gets
    gx, gy = np.meshgrid(np.minimum(np.arange(w), np.arange(w)[::-1]) / w, np.minimum(np.arange(t), np.arange(t)[::-1]) / t)
    k = np.clip(np.minimum(gx - 0.03, gy - 0.02) / 0.09, 0, 1)
    out = np.dstack([sx * even * k, sy * k, 1 + (tone - 1) * k])
    return np.clip(out.reshape(SIZE[1], MORE, SIZE[0], MORE, 3).mean((1, 3)), [-1.2, -1.2, 0.05], [1.2, 1.2, 1.98])


if __name__ == "__main__":
    W, src, dst = (os.path.abspath(a) for a in sys.argv[1:4])
    big = np.asarray(Image.open(src).convert("RGB"), np.float32).copy()
    was = big.copy()
    big[:204, 1024:1536] = (128, 128, 128)
    for name in ORDER:
        a = paint(name, was, W)
        x, y, w, h = front(name)
        r, c = round((1 - y - h) * 1024), round(x * 2048)
        big[r : r + SIZE[1], c : c + SIZE[0]] = np.dstack([(0.5 + STEEP * a[..., 0]) * 255, a[..., 2] * 127.5, (0.5 + STEEP * a[..., 1]) * 255])
        print(name, flush=True)
    Image.fromarray(np.clip(big, 0, 255).round().astype(np.uint8)).save(dst)
