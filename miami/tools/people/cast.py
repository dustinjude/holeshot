# The picture of the four people of the story:   python cast.py <work folder> <out.png>
# On the left their faces, unrolled round the head as in faces.py and taken from the portraits their heads were shaped after (likeness.py); on the right the folds of the jacket
# outfit, which the crowd does not wear, packed as in cloth.py; below, their hair, unrolled all the way round from the crown. In the faces the light of the portrait is taken out: what is left is the colour of the skin itself, which the
# game lights again. Towards its edge every face runs out into the plain skin colour of the rest of the body (src/gfx/people/cast.json).
import json, os, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image
from scipy import ndimage
import faces, form, mh
from people import BODIES

HERE = os.path.dirname(os.path.abspath(__file__))
LOOK = json.load(open(os.path.join(HERE, "..", "..", "src", "gfx", "people", "cast.json")))
CAST = [n for n in BODIES if "like" in BODIES[n]]
W, H, N, MORE = 2048, 1024, 512, 2
WIDE = 384  # of a picture of hair


def spot(name):
    """where a face lies in the picture: left, bottom, width and height, 0 at the bottom"""
    i = CAST.index(name)
    return i / 4, 1 / 2, 1 / 4, 1 / 2


def crown(name):
    """and where its hair lies"""
    return CAST.index(name) * WIDE / W, 0, WIDE / W, 1 / 2


SUIT = (3 / 4, 0, 1 / 4, 1 / 2)
OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109]


OTHER = [  # brows, eyes, mouth
    [70, 63, 105, 66, 107, 55, 65, 52, 53, 46],
    [300, 293, 334, 296, 336, 285, 295, 282, 283, 276],
    [33, 246, 161, 160, 159, 158, 157, 173, 133, 155, 154, 153, 145, 144, 163, 7],
    [263, 466, 388, 387, 386, 385, 384, 398, 362, 382, 381, 380, 374, 373, 390, 249],
    [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17, 84, 181, 91, 146],
]


def head(eyes):
    """as faces.head, but up to where the hair begins"""
    x, low, high = faces.head(eyes)
    return x, low, high + 0.018


def comb(P, h):
    """Where a spot of the hair lies in its picture, 0 to 1: across, how far round from straight ahead, the front wider than the back; up, how near to the crown, which lies a
    little behind the top."""
    lean = np.radians(24)
    q = P - np.array([h[0] - 0.005, h[1] + 0.145, 0])
    x, y, z = q[..., 0] * np.cos(lean) + q[..., 1] * np.sin(lean), q[..., 1] * np.cos(lean) - q[..., 0] * np.sin(lean), q[..., 2]
    a, r = np.degrees(np.arctan2(z, x)), np.linalg.norm(q, axis=-1)
    u = np.where(abs(a) < 80, abs(a) / 80 * 0.33, 0.33 + (abs(a) - 80) / 100 * 0.17)
    return 0.5 + np.sign(a) * u, (np.degrees(np.arcsin(np.clip(y / np.maximum(r, 1e-6), -1, 1))) + 62) / 152, r


def albedo(name, L):
    """The portrait without its light. How the colour of bare skin changes across the face is the light, and it is taken to go on over the hair."""
    from PIL import ImageDraw

    im = Image.open(str(L["pic"])).convert("RGB")
    full = np.log(np.maximum(line(np.asarray(im, float) / 255), 0.002))
    small = im.resize((im.width // 4, im.height // 4), Image.BOX)  # light has no small details
    w, h = small.size
    l = np.log(np.maximum(line(np.asarray(small, float) / 255), 0.002))
    m = L["marks"] * [w, h]
    other = Image.new("L", (w, h))  # what has a colour of its own
    for spots in OTHER:
        ImageDraw.Draw(other).polygon([tuple(p) for p in m[spots]], fill=255)
    k = Image.new("L", (w, h))
    ImageDraw.Draw(k).polygon([tuple(p) for p in m[OVAL]], fill=255)
    wide = np.ptp(m[OVAL, 0])
    inside = ndimage.binary_erosion(np.asarray(k) > 0, iterations=max(1, int(0.035 * wide)))
    inside &= ~ndimage.binary_dilation(np.asarray(other) > 0, iterations=max(1, int(0.018 * wide)))
    usual = np.median(l[inside], 0)
    skin = inside & ((l - usual).mean(-1) > -0.8)
    for s in (0.3, 0.16, 0.1, 0.075):
        far = [ndimage.gaussian_filter(skin * 1.0, g * wide) for g in (s, 0.6)]
        lit = [ndimage.gaussian_filter(l * skin[..., None], (g * wide, g * wide, 0)) / np.maximum(f, 1e-9)[..., None] for g, f in zip((s, 0.6), far)]
        t = form.smooth(0.02, 0.25, far[0])[..., None]
        light = lit[0] * t + lit[1] * (1 - t)
        r = l - light
        skin = inside & (r.mean(-1) > -0.25)  # not a beard, and no nostrils; what is brighter than the rest is light
    gy, gx = np.mgrid[0 : im.height, 0 : im.width]
    light = np.stack([ndimage.map_coordinates(light[..., i], [(gy + 0.5) * h / im.height - 0.5, (gx + 0.5) * w / im.width - 0.5], order=1, mode="nearest") for i in range(3)], -1)
    return full - 0.9 * light - 0.1 * usual


SUIT_DOTS = 512
line = lambda a: np.where(a < 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)
back = lambda a: np.where(a < 0.0031308, a * 12.92, 1.055 * np.maximum(a, 1e-9) ** (1 / 2.4) - 0.055)
hexed = lambda s: line(np.array([int(s[i : i + 2], 16) for i in (1, 3, 5)]) / 255)


def face(name, W):
    D, L = np.load(os.path.join(W, name + ".npz"), allow_pickle=True), np.load(os.path.join(W, name + "-like.npz"), allow_pickle=True)
    part = {p["name"]: p for p in D["parts"]}
    F, _ = faces.triangles(part["skin"])
    E, _ = faces.triangles(part["eyes"])
    P, n = part["skin"]["P"], N * MORE
    far, at, share = faces.seen(P, np.concatenate([F, E]), head(P[np.unique(E)]), n, n)
    on, v = at >= 0, np.concatenate([F, E])[np.maximum(at, 0)]
    q = np.einsum("yxk,yxkj->yxj", share, L["at"][v])
    sure = np.where(on, form.smooth(0.12, 0.5, np.einsum("yxk,yxk->yx", share, L["seen"][v])), 0)
    sure = np.where(at >= len(F), ndimage.minimum_filter(ndimage.maximum_filter(sure, 31), 5), sure)  # an eyeball counts as its lids do
    bare = taken(albedo(name, L), q)
    x, y = np.meshgrid((np.arange(n) + 0.5) / n, 1 - (np.arange(n) + 0.5) / n)
    # the side that is turned away from the camera gets what the other one has
    m = sure + 1e-3
    other, mo = bare[:, ::-1], m[:, ::-1] * (1 - form.smooth(0.3, 0.7, sure)) + 1e-4
    bare = (bare * m[..., None] + other * mo[..., None]) / (m + mo)[..., None]
    k = form.smooth(0.01, 0.10, np.minimum(x, 1 - x)) * form.smooth(0.03, 0.15, y)
    k = np.maximum(k, form.smooth(0.72, 0.85, y))  # under the hair it goes on to the edge
    k = k * np.clip(ndimage.gaussian_filter(np.maximum(sure, sure[:, ::-1]), 9) * 1.6, 0, 1)
    out = np.exp(bare * k[..., None]) * hexed(LOOK[name]["skin"])
    return back(np.clip(out, 0, 1).reshape(N, MORE, N, MORE, 3).mean((1, 3)))


def taken(pic, q):
    h, w = pic.shape[:2]
    return np.stack([ndimage.map_coordinates(pic[..., k], [q[..., 1] * h - 0.5, q[..., 0] * w - 0.5], order=1, mode="nearest") for k in range(3)], -1)


# How the hair of each of them lies: how many locks there are round the head, how wavy they are, how long a wisp is (1 from the edge to the crown), how light and dark they are.
LIES = {"kesia": (46, 0.3, 1.0, 0.42), "linwood": (190, 1.2, 0.03, 0.30), "philomene": (60, 3.0, 0.16, 0.26), "renan": (30, 2.6, 0.6, 0.55)}


def strands(name, w, t):
    """Combed hair in the picture's own layout: light and dark that runs up to the crown, in locks and in single hairs, as a logarithm round 0."""
    locks, wavy, long, deep = LIES[name]
    g = np.random.default_rng(7)
    A, B = 1440, t  # a quarter of a degree, and the same rows as the picture

    def streaks(each, run):
        n = ndimage.gaussian_filter(g.standard_normal((B, A)), (max(run * B * 0.25, each * 0.7), each), mode=("nearest", "wrap"))
        return n / n.std()

    each = A / locks / 3
    a = 0.55 * streaks(each, long) + 0.5 * streaks(each / 3, long * 0.7) + 0.55 * streaks(max(each / 9, 0.8), long * 0.5)
    bend = ndimage.gaussian_filter(g.standard_normal((B, A)), (B * 0.07, each * 2.2), mode=("nearest", "wrap"))
    bend = bend / bend.std() * wavy * 4 * 2.2
    u = (np.arange(w) + 0.5) / w - 0.5
    k = abs(u)
    deg = np.sign(u) * np.where(k < 0.33, k / 0.33 * 80, 80 + (k - 0.33) / 0.17 * 100)
    x, y = np.meshgrid((deg + 180) * 4, np.arange(B))
    x = x + ndimage.map_coordinates(bend, [y, x], order=1, mode="grid-wrap")
    return deep * ndimage.map_coordinates(a, [y, x], order=1, mode="grid-wrap")


def hair(name):
    """The hair: combed up to the crown all round. Where it ends the shader (folk.ts) lets it run out in single hairs over the hairline that is painted on the face."""
    w, t = WIDE * MORE, N * MORE
    full = np.log(hexed(LOOK[name]["hair"])) + strands(name, w, t)[..., None] * [1.0, 0.97, 0.92]
    return back(np.clip(np.exp(full), 0, 1).reshape(N, MORE, WIDE, MORE, 3).mean((1, 3)))


def suit():
    """Slopes in red and blue, light and dark in green. The buttons of its shirt are left out, and so is the sign beside the pieces."""
    import cloth

    was, cloth.N = cloth.N, SUIT_DOTS
    V = mh.shaped(sex="male")
    J = {k: mh.turned(v) for k, v in mh.joints(V).items()}
    a = cloth.cloth("male_casualsuit05", V, J, {})
    cloth.N = was
    return np.dstack([0.5 + cloth.STEEP * a[..., 0], a[..., 2] / 2, 0.5 + cloth.STEEP * a[..., 1]])


if __name__ == "__main__":
    work, dst = (os.path.abspath(a) for a in sys.argv[1:3])
    out = np.full((H, W, 3), 0.5)

    def put(at, a):
        x, y, w, h = at
        out[round((1 - y - h) * H) : round((1 - y) * H), round(x * W) : round((x + w) * W)] = a

    only = sys.argv[3].split(",") if len(sys.argv) > 3 else CAST
    with Pool(4) as pool:
        both = [(pool.apply_async(face, (n, work)), pool.apply_async(hair, (n,))) for n in only]
        put(SUIT, pool.apply_async(suit).get())
        for n, (a, b) in zip(only, both):
            put(spot(n), a.get()), put(crown(n), b.get())
    Image.fromarray((np.clip(out, 0, 1) * 255).round().astype(np.uint8)).save(dst)
