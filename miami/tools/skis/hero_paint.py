# the hero's kit: every maker's mark out of paint and relief, the vest plain black, the suit in the ski's colours
import numpy as np, json, cv2
from scipy import ndimage as nd
from PIL import Image
import bake

Z = np.load("hero-maps.npz")
m = Z["m"]
n = m.shape[0]
lin = lambda c: (np.asarray(c, np.float32) / 255.0) ** 2.2
S = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
fill = lambda a: bake.spread(a, m)
C = fill(Z["col"])
T = fill(Z["to"])
ro = fill(Z["ro"])
nw = fill(Z["nw"])
N = fill(Z["N"])
ao = Z["ao"]
at = json.load(open("hero-joints.json"))
k = 1.80 / 1.70
x, y, z = T[..., 0], T[..., 1], T[..., 2]
R, G, B = C[..., 0], C[..., 1], C[..., 2]
mx = C.max(-1)
mn = C.min(-1)
lime = S(0.10, 0.36, (G - B) / 255.0 - 0.55 * np.maximum(0, (R - G)) / 255.0) * S(-0.02, 0.03, (G - R) / 255.0)
az = abs(z)
# where skin is: beyond the sleeve, above the collar, between the hem and the boot; told apart by its warm colour as well
warm = S(8, 30, R - B) * S(38, 70, mx) * (1 - lime)
arm = az > 0.36 * k
leg = (y < 0.62 * k) & (y > 0.24 * k)
head = y > 1.415 * k
skin = warm * np.where(arm | leg | head, 1, 0)
skin = np.where(y > 1.47 * k, 1, skin)
hair = np.where(y > 1.44 * k, 1 - S(70, 120, mx), 0)
skin = np.where((y > 1.38 * k) & (y < 1.485 * k) & (nd.maximum_filter(lime * (nd.uniform_filter(lime, 5) > 0.2), 31) > 0.3), 0, skin)
sq = (np.clip(skin, 0, 1) * 255).astype(np.uint8)
s1 = cv2.medianBlur(sq, 9)
s2 = cv2.medianBlur(sq, 41)
skin = np.where(y > 1.3 * k, s1, np.where((s2 > 127) | ((s1 > 127) & (nd.maximum_filter(s2, 31) > 127)), s1, 0)).astype(np.float32) / 255.0
skin = nd.gaussian_filter(skin, 1.0)
skin = np.where(y > 1.485 * k, 1, skin)
white = S(70, 120, mn) * (1 - skin) * (1 - lime)
vest = (az < 0.235 * k) & (y > 0.885 * k) & (y < 1.40 * k)
shorts = (y > 0.43 * k) & (y < 0.93 * k) & ~vest
boots = y < 0.36 * k
sleeve = ~vest & (y > 1.0 * k) & (y < 1.45 * k) & (az > 0.15 * k)
q = (lime * 255).astype(np.uint8)
b1 = cv2.medianBlur(q, 15)
b2 = cv2.medianBlur(q, 33)
big = np.where(vest, np.minimum(b1, nd.maximum_filter(b2, 25)), b1).astype(np.float32) / 255
big = nd.gaussian_filter(big, 0.8)
small = np.clip(abs(lime - big) * 1.6 + white * 1.5, 0, 1)
mark = nd.gaussian_filter(nd.maximum_filter(np.where(small > 0.35, 1.0, 0.0).astype(np.float32), 9), 3.0)
edge = nd.gaussian_filter(nd.maximum_filter(np.where((lime > 0.25) & (lime < 0.75) | (white > 0.3), 1.0, 0.0).astype(np.float32), 11), 3.5)
# relief: in the marks and round every printed edge of the suit it is laid back to the plain cloth
flat = np.where(vest, mark, np.where(shorts | sleeve | boots | ((y > 1.33 * k) & (skin < 0.5)), np.maximum(mark, edge), 0)) * (1 - skin)
flat = np.clip(flat * 1.4, 0, 1)[..., None]
nb = np.stack([nd.gaussian_filter(nw[..., i], 14) for i in range(3)], -1)
nb /= np.linalg.norm(nb, axis=-1, keepdims=True) + 1e-9
nw = nw * (1 - flat) + nb * flat
nw /= np.linalg.norm(nw, axis=-1, keepdims=True) + 1e-9
# cloth: dark, with what little grain the black parts have
Y = C @ np.array([0.3, 0.59, 0.11], np.float32)
cl = (lime < 0.08) & (white < 0.08) & (skin < 0.05) & m & (edge < 0.03) & (mark < 0.03)
base = np.where(cl, Y, 0)
wt = nd.gaussian_filter(cl.astype(np.float32), 6) + 1e-4
soft = nd.gaussian_filter(base.astype(np.float32), 6) / wt
grain = np.where(cl, np.clip(Y / np.maximum(soft, 4), 0.6, 1.8), 1)
lum = np.clip(soft / 18.0, 0.7, 1.8) * grain
lum = np.where(shorts, 1.15, lum)
black = np.array([0.0125, 0.0135, 0.0155], np.float32)
graph = np.array([0.034, 0.036, 0.041], np.float32)
cyan = np.array([0.012, 0.52, 0.60], np.float32)
pink = np.array([0.80, 0.022, 0.30], np.float32)
big = np.where(vest & (y > 1.165 * k) & (y < 1.31 * k) & (az < 0.135 * k), 0, big)
col = black * lum[..., None]
shade = np.clip(np.where(big > 0.3, Y / 190.0, 1), 0.55, 1.15)[..., None]
v = np.where(vest, big, 0)[..., None]
col = col * (1 - v) + graph * (0.75 + 0.25 * shade) * v
pipe = np.where(sleeve & (mark < 0.25), lime, 0)
pipe = np.maximum(pipe, np.where(sleeve, big, 0) * 0)
bt = np.where(boots, big * (1 - S(0.2, 0.5, white)), 0)
a = np.clip(pipe + bt, 0, 1)[..., None]
col = col * (1 - a) + cyan * shade * a
# the shorts: two blades that run down round the thigh from the hip to the hem
for si, sd in enumerate(("Left", "Right")):
    h, kn = np.array(at[sd + "UpLeg"]), np.array(at[sd + "Leg"])
    s = -1 if si == 0 else 1
    d = kn - h
    L = np.linalg.norm(d)
    d /= L
    q = T - h
    t = (q @ d) / L
    r = q - (q @ d)[..., None] * d
    phi = np.degrees(np.arctan2(r[..., 0], r[..., 2] * s))
    on = shorts & (z * s > 0) & (t > -0.35)
    px = 0.35 / np.maximum(np.linalg.norm(r, axis=-1), 0.03) * 0.17  # degrees that are about a texel and a half
    blade = (
        lambda c0, c1, w0, w1, a0, a1: S(-1.2, 1.2, (np.interp(t, [a0, a1], [w0, w1]) - abs(phi - np.interp(t, [a0, a1], [c0, c1]))))
        * S(a0 - 0.006, a0 + 0.006, t)
        * (1 - S(a1 - 0.006, a1 + 0.006, t))
    )
    c = blade(-62, 38, 3, 34, -0.12, 1.2) * on
    g = blade(-30, 78, 1.5, 9, 0.02, 1.2) * on
    c2 = blade(-96, -12, 1, 7, 0.18, 1.2) * on
    hem = 0
    for mk, cc in ((c, cyan), (c2, cyan * 0.55), (g, pink)):
        col = col * (1 - mk[..., None]) + cc * mk[..., None]
col *= 1 - 0.0 * mark[..., None]
sk = skin[..., None]
sc = lin(C)
# a little sun on the skin, and the grey rings on the fingers painted out
tan = np.where((head | (az < 0.2 * k) & (y > 1.3 * k))[..., None], np.array([0.92, 0.82, 0.72], np.float32), np.array([0.70, 0.60, 0.50], np.float32))
hands = (az > 0.69 * k) & (y > 1.0 * k)
ys = sc @ np.array([0.3, 0.59, 0.11], np.float32)
ref = nd.gaussian_filter(np.where(hands & (ys > 0.30), ys, 0).astype(np.float32), 25) / (
    nd.gaussian_filter((hands & (ys > 0.30)).astype(np.float32), 25) + 1e-3
)
warmth = np.stack([nd.gaussian_filter(np.where(hands & (ys > 0.30), sc[..., i], 0).astype(np.float32), 25) for i in range(3)], -1) / (
    nd.gaussian_filter((hands & (ys > 0.30)).astype(np.float32), 25)[..., None] + 1e-3
)
# the arms: the old ink is painted out with the skin round it, and a pattern of our own drawn round each forearm: waves between two bands
fa = S(0.335 * k, 0.345 * k, az) * (1 - S(0.685 * k, 0.70 * k, az)) * (y > 1.0 * k)
lum = sc @ np.array([0.3, 0.59, 0.11], np.float32)
on = (fa > 0.5) & m
ok = ((lum > np.percentile(lum[on], 62) * 0.80) & on).astype(np.float32)
ws = nd.gaussian_filter(ok, 34) + 1e-4
base = np.stack([nd.gaussian_filter(sc[..., i] * ok, 34) / ws for i in range(3)], -1)
keep = (ok * S(0.2, 0.6, nd.gaussian_filter(ok, 7)))[..., None] * 0.5
sc = sc * (1 - fa[..., None]) + (sc * keep + base * (1 - keep)) * fa[..., None]
ink = np.zeros_like(x)
for sd, s in (("Left", -1), ("Right", 1)):
    e0, w0 = np.array(at[sd + "ForeArm"]), np.array(at[sd + "Hand"])
    L0 = np.linalg.norm(w0 - e0)
    d = (w0 - e0) / L0
    q = T - e0
    u = (q @ d) / L0
    r = q - (q @ d)[..., None] * d
    phi = np.arctan2(r[..., 1], r[..., 0])
    on = (z * s > 0) & (az > 0.36 * k) & (y > 1.0 * k)
    f = lambda c, h: 1 - S(h - 0.006, h + 0.006, abs(u - c))
    wv = lambda c, amp, n, ph: c + amp * np.sin(n * phi + ph) + amp * 0.35 * np.sin(2 * n * phi + ph * 1.7)
    g = (
        np.maximum.reduce(
            [
                f(0.16, 0.012),
                f(0.20, 0.030),
                f(wv(0.33, 0.040, 4, 0), 0.022),
                f(wv(0.40, 0.040, 4, 0.5), 0.013),
                f(wv(0.46, 0.036, 4, 1.0), 0.009),
                f(wv(0.51, 0.030, 4, 1.5), 0.006),
                f(0.59, 0.014),
                f(0.625, 0.005),
            ]
        )
        if s < 0
        else np.maximum.reduce([f(0.24, 0.006), f(0.27, 0.016), f(0.315, 0.006)])
    )
    ink = np.maximum(ink, g * on)
ink = nd.gaussian_filter(ink, 0.8)[..., None] * 0.80
sc = sc * (1 - ink) + np.array([0.030, 0.040, 0.050], np.float32) * ink

ring = (hands * S(0.80, 0.6, ys / np.maximum(ref, 0.05)) * (ref > 0.1))[..., None]
sc = sc * (1 - ring) + warmth * ring
col = col * (1 - sk) + sc * np.where((hair > 0.5)[..., None], np.float32(0.8), tan) * sk
rough = np.where(skin > 0.5, np.where(hair > 0.4, 0.62, 0.46), np.where(vest, 0.62, np.where(boots, 0.5, 0.78)))
rough = rough + (ro / 255.0 - np.median(ro[m]) / 255.0) * 0.25
rough = nd.gaussian_filter(rough.astype(np.float32), 1.2)
np.savez("hero-paint.npz", col=col.astype(np.float32), nw=nw, rough=rough, skin=skin)
Image.fromarray(((col.clip(0, 1) ** (1 / 2.2)) * 255).astype(np.uint8)).save("pics/hero-new.png")
