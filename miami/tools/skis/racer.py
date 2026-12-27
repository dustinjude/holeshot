# the racers' kit as masks, so that one body can wear anybody's colours: red the first colour, green the second, blue what it is (0 cloth, half helmet or lens, 1 skin), alpha how open to the sky
import numpy as np, json, cv2, bake, ras, export, os
from scipy import ndimage as nd
from scipy.spatial import cKDTree
from PIL import Image

NM = "racer"
OUT = os.path.dirname(os.path.abspath(__file__)) + "/../../public/skis/"
D = np.load(NM + "-l0.npz")
Z = np.load(NM + "-maps.npz")
m = Z["m"]
n = m.shape[0]
S = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
fill = lambda a: bake.spread(a, m)
C = fill(Z["col"])
T = fill(Z["to"])
nw = fill(Z["nw"])
at = json.load(open("racer-joints.json"))
x, y, z = T[..., 0], T[..., 1], T[..., 2]
az = abs(z)
R, G, B = C[..., 0], C[..., 1], C[..., 2]
mx = C.max(-1)
Y = 0.3 * R + 0.59 * G + 0.11 * B
e = 0.0016
blue = nd.gaussian_filter(cv2.medianBlur((S(25, 60, B - R) * 255).astype(np.uint8), 9).astype(np.float32) / 255, 0.8)
warm = S(12, 28, R - B) * S(45, 75, mx) * (1 - S(70, 110, R - G))
q = warm[m & (az > 0.5) & (y > 1.2)]
cuff = az[m & (blue > 0.5) & (az > 0.55) & (y > 1.2)].min()
print("cuff", cuff)
head = ((y > 1.514 + 0.75 * np.clip(az - 0.075, 0, 1)) | ((y > 1.50) & (x > 0.075) & (az < 0.07))) & (az < 0.14) & ~((warm > 0.5) & (y < 1.585) & (az < 0.095) & (abs(x) < 0.12))
arm = (az > 0.205) & (az < cuff) & (y > 1.2)
wm = cv2.medianBlur((warm * 255).astype(np.uint8), 13) / 255.0
skin = np.where(
    arm,
    1.0,
    np.where(
        (y > 1.455) & (az < 0.088) & ~head,
        cv2.medianBlur((wm * 255).astype(np.uint8), 31) / 255.0,
        np.where((y > 1.2) & (az > 0.165) & (az < 0.205), wm, 0),
    ),
)
skin = np.where((az > 0.17) & (az <= 0.205) & (y > 1.2) & (blue > 0.4) & (abs(T[..., 1] - 1.42) < 0.09), 1, skin)
skin = nd.gaussian_filter(skin.astype(np.float32), 1)
one = np.zeros((n, n), np.float32)
two = one.copy()
put = lambda M, w: M * (1 - w)


def lay(w, c):
    global one, two
    one = one * (1 - w)
    two = two * (1 - w)
    if c == 1:
        one = one + w
    if c == 2:
        two = two + w


# helmet: first colour above a sweep that rises to the back, a line of the second under it, black below; two lines over the crown; black where he looks out
c = 1.628 - 0.30 * x + 1.1 * np.clip(-x - 0.02, 0, 0.2) ** 1.5
H = head.astype(np.float32)
lay(H * S(-e, e, y - c), 1)
lay(H * S(-e, e, 0.0085 - abs(y - c + 0.012)), 2)
lay(H * S(-e, e, 0.007 - abs(az - 0.030)) * S(1.68, 1.70, y), 2)
see = H * S(0.075, 0.082, x) * S(1.582, 1.587, y) * (1 - S(1.660, 1.664, y)) * (1 - S(55, 85, Y))
see = nd.gaussian_filter(nd.maximum_filter(see, 5), 1)
lay(see, 0)
chin = H * S(0.10, 0.11, x) * S(-e, e, 1.578 - y) * S(-e, e, 0.062 - az - 0.4 * (1.578 - y))
lay(chin, 1)
lay(H * S(0.115, 0.12, x) * S(-e, e, 0.016 - az) * S(1.522, 1.526, y) * (1 - S(1.560, 1.564, y)), 0)
# vest: a yoke over the shoulders and a wedge down each side, edged with the second colour; the number goes on the black between them
vest = ((y > 1.005) & (y < 1.56) & (az < 0.215) & ~head).astype(np.float32) * (1 - skin)
w0 = 0.118 + 0.075 * S(1.36, 1.12, y) * 0 + 0.05 * np.clip((1.33 - y) / 0.3, 0, 1)
edge = np.minimum(1.385 - 0.10 * np.clip(az / 0.2, 0, 1) - y, w0 - az)
belt = S(-e, e, edge)
yoke = vest * (1 - belt)
lay(yoke, 1)
lay(vest * S(-e, e, 0.0055 - abs(edge - 0.009)), 2)
black = ((mx < 60) & (az > 0.10) & (y < 1.24)).astype(np.float32)
black = nd.gaussian_filter(cv2.medianBlur((black * 255).astype(np.uint8), 11).astype(np.float32) / 255, 1)
lay(vest * black, 0)
lay(((y > 0.985) & (y < 1.03) & (az < 0.2)).astype(np.float32) * blue, 1)
# what makes it a life vest: a zip with piping, three straps round the front with a buckle on each, and stitching between the foam panels
dark = np.zeros((n, n), np.float32)
front = vest * S(0.0, 0.02, x)
lay(front * S(-e, e, 0.011 - az), 0)
lay(front * S(-e, e, 0.0028 - abs(az - 0.0135)), 2)
for h0 in (1.10, 1.205, 1.31):
    strap = front * S(-e, e, 0.0125 - abs(y - h0))
    lay(strap, 0)
    lay(front * S(-e, e, 0.0022 - abs(abs(y - h0) - 0.0145)), 1)
    lay(front * S(-e, e, 0.017 - abs(y - h0)) * S(-e, e, 0.030 - az), 2)
    lay(front * S(-e, e, 0.0125 - abs(y - h0)) * S(-e, e, 0.0245 - az), 0)
    dark = np.maximum(dark, front * S(-2 * e, 2 * e, 0.004 - abs(abs(y - h0) - 0.019)))
for h0 in (1.06, 1.155, 1.36):
    dark = np.maximum(dark, vest * S(-2 * e, 2 * e, 0.003 - abs(y - h0)) * S(0.0, 0.02, abs(x) - 0.01))
# long sleeves carry a blade of the first colour over the top and back of the arm with a thin line under it; bare arms do not show it
for s, sd in ((-1, "Left"), (1, "Right")):
    a0, a1, a2 = (np.array(at[sd + k]) for k in ("Arm", "ForeArm", "Hand"))
    mid = np.stack([np.interp(az, [abs(a0[2]), abs(a1[2]), abs(a2[2])], [a0[i], a1[i], a2[i]]) for i in (0, 1)], -1)
    phi = np.degrees(np.arctan2(y - mid[..., 1], -(x - mid[..., 0])))
    on = (skin * (z * s > 0) * (az > 0.18)).astype(np.float32)
    half = np.interp(az, [0.18, 0.42, 0.70], [46, 30, 13])
    lay(on * S(-2, 2, half - abs(phi - 55)), 1)
    lay(on * S(-1.5, 1.5, 3.5 - abs(phi - 55 + half + 9)), 2)
# trousers: a broad blade down the outside of the leg and a thin one behind it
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
    on = ((y > 0.60) & (y < 0.985) & (z * s > 0)).astype(np.float32)
    bl = (
        lambda c0, c1, a, b, t0, t1: on
        * S(-1.2, 1.2, np.interp(t, [t0, t1], [a, b]) - abs(phi - np.interp(t, [t0, t1], [c0, c1])))
        * S(t0 - 0.006, t0 + 0.006, t)
        * (1 - S(t1 - 0.006, t1 + 0.006, t))
    )
    lay(bl(-20, 40, 30, 16, -0.15, 0.93), 1)
    lay(bl(-66, 14, 2, 5, -0.02, 0.93), 2)
    lay(bl(-86, -14, 2, 9, 0.15, 0.93), 1)
low = ((y < 0.60) & (az < 0.45)).astype(np.float32)
lay(low * blue, 1)
glove = ((az >= cuff - 0.004) & (y > 1.2)).astype(np.float32)
lay(glove * blue, 1)
lay(glove * S(cuff + 0.045, cuff + 0.047, az) * (1 - S(cuff + 0.052, cuff + 0.054, az)), 2)
# printed letters leave no trace in the relief of cloth
k = ((1 - skin) * (1 - H) * (y > 0.45))[..., None]
prt = nd.maximum_filter((np.hypot(nd.sobel(Y, 0), nd.sobel(Y, 1)) > 60).astype(np.float32), 7)
prt = nd.gaussian_filter(prt, 2.5)[..., None] * k
prt = np.maximum(prt, (H * (1 - see) * 0.6)[..., None])
nb = np.stack([nd.gaussian_filter(nw[..., i], 9) for i in range(3)], -1)
nw = nw * (1 - prt) + nb * prt
nw /= np.linalg.norm(nw, axis=-1, keepdims=True) + 1e-9
kind = np.where(head, 0.5, skin)
kind = np.where(see > 0.5, 0.5, kind)
Tt, Bb, N, w = Z["T"][m], Z["B"][m], Z["N"][m], nw[m]
c = np.linalg.solve(np.stack([Tt, Bb, N], 2), w[..., None])[..., 0]
c /= np.linalg.norm(c, axis=1, keepdims=True) + 1e-9
c[:, 2] = np.maximum(c[:, 2], 0.25)
c /= np.linalg.norm(c, axis=1, keepdims=True)
im = np.zeros((n, n, 3), np.float32)
im[m] = c
im = bake.spread(im, m)
Image.fromarray(((im * 0.5 + 0.5) * 255).round().clip(0, 255).astype(np.uint8)).resize((1024, 1024), Image.LANCZOS).save(
    OUT + NM + "-n.webp", quality=88, method=6
)
ao = Z["ao"].astype(np.float32)
cloth = 1 + np.clip((Y - nd.gaussian_filter(Y, 12)) / 120, -0.15, 0.15) * (1 - prt[..., 0])
px = np.stack([one, two, kind, (ao * cloth * 0.95 * (1 - 0.55 * dark)).clip(0, 1)], -1)
px = bake.spread(px.astype(np.float32), m)
u8 = (px.clip(0, 1) * 255).round().astype(np.uint8)
Image.fromarray(u8, "RGBA").resize((1024, 1024), Image.BOX).save(OUT + NM + "-c.webp", quality=88, alpha_quality=80, method=6, exact=True)
kd = cKDTree(D["HP"])


def carry(P):
    d, i = kd.query(P, k=6)
    w = 1 / (d + 0.0006) ** 2
    w /= w.sum(1, keepdims=True)
    W = (D["Hw"][i] * w[..., None]).sum(1)
    J = np.argsort(-W, 1)[:, :4]
    w4 = np.take_along_axis(W, J, 1)
    t = (D["HTO"][i] * w[..., None]).sum(1)
    return J, w4 / w4.sum(1, keepdims=True), t


J, W, t = carry(D["P"])
N0 = np.load(NM + "-l0n.npy")


def foam(t):
    """how much of the vest's thickness a point has: none at the neck, the armholes and below the hem"""
    a = abs(t[:, 2])
    neck = S(0.075, 0.10, np.hypot(a, np.clip(t[:, 1] - 1.50, None, 0) * 0.9 + 0.0))
    return S(1.012, 1.032, t[:, 1]) * (1 - S(1.485, 1.515, t[:, 1])) * (1 - S(0.158, 0.182, a)) * np.where(t[:, 1] > 1.44, neck, 1)


back = (t[:, 0] < -0.02) & (t[:, 1] > 1.0) & (t[:, 1] < 1.5) & (abs(t[:, 2]) < 0.21)
bk = np.stack([t[:, 2] / 0.25 + 0.5, (1.345 - t[:, 1]) / 0.150], 1)
bk[~back] += np.where(bk[~back][:, :1] < 0.5, -9, 9)
E = np.load(NM + "-l2.npz")
J2, W2, t2 = carry(E["Q"])
ys, xs = np.nonzero(m)
sub = np.random.default_rng(1).permutation(len(ys))[:200000]
tri = bake.raster(D["UV"], D["F"], n)[0]
pp = (D["P"][D["F"][tri[ys[sub], xs[sub]]]]).mean(1)
ii = cKDTree(pp).query(E["Q"], k=16)[1]
H0 = np.load(NM + "-high.npz")
jo = at
ex = {"joints": {k: [round(v, 5) for v in a] for k, a in jo.items() if any(a)}, "knuckles": [[round(float(v), 5) for v in a] for a in H0["KN"]]}
export.write(
    NM + ".glb",
    [
        ("near", dict(P=D["P"] + N0 * foam(t)[:, None] * 0.019, N=N0, UV=D["UV"], F=D["F"], J=J, W=W, _BACK=bk)),
        ("far", dict(P=E["Q"] + ras.normals(E["Q"], E["QF"]) * foam(t2)[:, None] * 0.019, N=ras.normals(E["Q"], E["QF"]), F=E["QF"], C=np.concatenate([px[ys, xs][sub][ii].mean(1)], 1), J=J2, W=W2)),
    ],
    ex,
)
# a look at it in one set of colours
A = lambda c: np.array(c, np.float32)
im = (A((0.02, 0.022, 0.026)) * (1 - one - two)[..., None] + A((0.9, 0.25, 0.03)) * one[..., None] + A((0.85, 0.85, 0.85)) * two[..., None]) * (
    1 - S(0.7, 0.9, kind)
)[..., None] + A((0.32, 0.16, 0.09)) * S(0.7, 0.9, kind)[..., None]
Image.fromarray(((im * (ao * 0.6 + 0.4)[..., None]).clip(0, 1) ** (1 / 2.2) * 255).astype(np.uint8)).save("pics/racer-new.png")
json.dump(ex["knuckles"], open("racer-kn.json", "w"))
