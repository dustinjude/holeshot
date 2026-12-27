# Step 1 of a rider: turns a standing figure into the ski's axes, closes its fists round the grips and sits it on the ski, on the full mesh: python rider_bind.py source.glb name height
import numpy as np, json, subprocess, sys, os
import glb, ras
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = sys.argv[1]
NM = sys.argv[2]
TALL = float(sys.argv[3])
G = glb.load(SRC)
k = TALL / 1.70


def fr(a):
    return np.stack([a[..., 2], a[..., 1], -a[..., 0]], -1)


P = fr(G["P"]) * k
at = {n: fr(b[:3, 3]) * k for n, b in zip(G["names"], G["bind"])}
BONES = json.loads(
    subprocess.run(
        [
            "node",
            "--experimental-strip-types",
            "--no-warnings",
            "-e",
            "import('" + HERE + "/../../src/gfx/skis/rig.ts').then(m=>console.log(JSON.stringify(m.BONES)))",
        ],
        capture_output=True,
        text=True,
    ).stdout
)
json.dump({b: list(at.get(b, np.zeros(3))) for b in BONES}, open(NM + "-joints.json", "w"))
print(
    subprocess.run(
        ["node", "--experimental-strip-types", "--no-warnings", HERE + "/bind.mjs", NM + "-joints.json", NM + "-bind.json"],
        capture_output=True,
        text=True,
    )
)
B = json.load(open(NM + "-bind.json"))
M = np.array(B["m"]).reshape(-1, 4, 4)
# weights gathered onto our bones
nb = len(G["names"])
W = np.zeros((len(P), nb))
for i in range(4):
    np.add.at(W, (np.arange(len(P)), G["J"][:, i]), G["W"][:, i])
W /= W.sum(1, keepdims=True)
w = np.zeros((len(P), 28))
ix = {n: i for i, n in enumerate(BONES)}


def up(n):
    if n in ix:
        return ix[n]
    if "HandThumb" in n:
        return ix[n[: n.index("Hand")] + "Hand"]
    if "Hand" in n:
        return ix[n[: n.index("Hand")] + "Hand"]
    if n in ("HeadTop_End", "headfront"):
        return ix["Head"]
    if "Toe_End" in n:
        return ix[n.replace("Toe_End", "ToeBase")]
    pa = G["parent"][G["names"].index(n)] if n in G["names"] else -1
    if pa is not None and pa >= 0 and pa < len(G["names"]):
        return up(G["names"][pa])
    return ix["Head"]


for i, n in enumerate(G["names"]):
    w[:, up(n)] += W[:, i]


def rot(p, o, a, t):
    a = a / np.linalg.norm(a)
    d = p - o
    t = np.asarray(t)[:, None]
    c, s = np.cos(t), np.sin(t)
    return o + d * c + np.cross(a, d) * s + a * (d @ a)[:, None] * (1 - c)


S = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
KN = []
fw = np.zeros((len(P), 2, 3))
for si, sd in enumerate(("Left", "Right")):
    m = -1 if si == 0 else 1
    o = at[sd + "Hand"]
    h = at[sd + "HandMiddle1"] - o
    h /= np.linalg.norm(h)
    t = np.array([1.0, 0, 0])
    t -= h * (t @ h)
    t /= np.linalg.norm(t)
    p = np.cross(h, t) * (1 if si == 0 else -1)  # knuckles, thumb, palm
    d = P - o
    H, T, Q = d @ h, d @ t, d @ p
    hand = (w[:, ix[sd + "Hand"]] > 0.35) & (H > 0.02 * k)
    fg = np.zeros((len(P), 5))
    for f, n in enumerate(("Thumb", "Index", "Middle", "Ring", "Pinky")):
        fg[:, f] = sum(W[:, G["names"].index(f"{sd}Hand{n}{j}")] for j in (1, 2, 3, 4) if f"{sd}Hand{n}{j}" in G["names"])
    if NM.endswith("look"):
        print(sd, "hand span", H[hand].min(), H[hand].max(), T[hand].min(), T[hand].max(), Q[hand].min(), Q[hand].max())
    thumb = np.zeros(len(P))
    ax = -m * 0 + np.cross(h, p)  # turning about this takes the knuckles to the palm
    curl = {"Index": (66, 92, 48), "Middle": (66, 94, 50), "Ring": (66, 94, 50), "Pinky": (68, 92, 48)}
    if si == 1:
        curl["Index"] = (48, 66, 30)  # the finger on the lever
    P2 = P.copy()
    names = ("Index", "Middle", "Ring", "Pinky")
    lat = np.array([(at[f"{sd}Hand{n}2"] - o) @ t for n in names])
    wf = fg[:, 1:]
    own = np.where(wf.sum(1) > 0.15, wf.argmax(1), np.abs(T[:, None] - lat).argmin(1))
    isth = (fg[:, 0] > 0.5) | ((T > lat[0] + 0.018 * k) & (H > 0.045 * k) & (H < 0.125 * k))
    J1, J2, J3 = 0.094 * k, 0.131 * k, 0.156 * k
    short = {"Index": 0.004, "Middle": 0, "Ring": 0.002, "Pinky": 0.013}
    fist = np.zeros((len(P), 3))
    for f, n in enumerate(names):
        s = hand & (own == f) & ~isth
        hh = H[s]
        e = short[n] * k
        a1 = S(J1 - 0.016 - e, J1 + 0.012 - e, hh)
        a2 = S(J2 - 0.010 - e * 1.5, J2 + 0.010 - e * 1.5, hh)
        a3 = S(J3 - 0.008 - e * 2, J3 + 0.008 - e * 2, hh)
        c = np.radians(curl[n])
        q = P[s]
        cen = lambda J: o + h * J + t * lat[f] + p * (-0.001 * k)
        q = rot(q, cen(J3 - e * 2), ax, a3 * c[2])
        q = rot(q, cen(J2 - e * 1.5), ax, a2 * c[1])
        q = rot(q, cen(J1 - e) + p * 0.004, ax, a1 * c[0])
        P2[s] = q
        fist[s, 0] = a1 * (1 - a2)
        fist[s, 1] = a1 * a2
    s = hand & isth
    b = o + h * 0.040 * k + t * 0.022 * k
    tip = o + h * 0.118 * k + t * 0.075 * k
    td = tip - b
    td /= np.linalg.norm(td)
    L = (P[s] - b) @ td
    a1 = S(-0.005, 0.03, L)
    q = P[s]
    j2 = b + td * 0.050 * k
    tax = np.cross(td, p)
    a2 = S(0.036 * k, 0.058 * k, L)
    q = rot(q, j2, tax, a2 * np.radians(38))
    q = rot(q, b, h, a1 * np.radians(52) * (1 if si == 0 else -1))
    q = rot(q, b, np.cross(h, t) * 1.0, a1 * np.radians(-16) * (1))
    P2[s] = q
    fist[s, 2] = a1
    P = P2
    fw[:, si] = fist
    A = ix[sd + "Hand"]
    wh = w[:, A].copy()
    for j in range(3):
        w[:, A + 1 + j] = wh * fist[:, j]
    w[:, A] = wh * (1 - fist.sum(1))
    X = M[A]
    tr = lambda v: list((X[:3, :3] @ v + X[:3, 3]))
    KN += [tr(o + h * J1 + t * lat[1]), tr(o + h * J2 + t * lat[1]), tr(b)]
Mb = M.copy()
for sd in ("Left", "Right"):
    A = ix[sd + "Hand"]
    Mb[A + 1] = Mb[A + 2] = Mb[A + 3] = Mb[A]


# dual quaternions keep the volume of knees, hips and shoulders in the bend
def quat(R):
    from scipy.spatial.transform import Rotation as Ro

    return Ro.from_matrix(R).as_quat()


q = np.array([quat(m[:3, :3]) for m in Mb])
t = Mb[:, :3, 3]


def qm(a, b):
    x1, y1, z1, w1 = np.moveaxis(a, -1, 0)
    x2, y2, z2, w2 = np.moveaxis(b, -1, 0)
    return np.stack(
        [
            w1 * x2 + x1 * w2 + y1 * z2 - z1 * y2,
            w1 * y2 - x1 * z2 + y1 * w2 + z1 * x2,
            w1 * z2 + x1 * y2 - y1 * x2 + z1 * w2,
            w1 * w2 - x1 * x2 - y1 * y2 - z1 * z2,
        ],
        -1,
    )


qd = 0.5 * qm(np.concatenate([t, np.zeros((len(t), 1))], 1), q)
piv = w.argmax(1)
sg = np.sign((q[piv][:, None, :] * q[None]).sum(-1))
sg[sg == 0] = 1
ww = w * sg
r = ww @ q
d = ww @ qd
l = np.linalg.norm(r, axis=1, keepdims=True)
r /= l
d /= l


def qrot(q, v):
    u = q[:, :3]
    return v + 2 * np.cross(u, np.cross(u, v) + q[:, 3:] * v)


conj = r * [-1, -1, -1, 1]
tr = 2 * qm(d, conj)[:, :3]
Pd = qrot(r, P) + tr
Pl = np.einsum("vb,bij,vj->vi", w, Mb[:, :3, :], np.concatenate([P, np.ones((len(P), 1))], 1))
np.savez(NM + "-high.npz", T=P, P=Pd, F=G["F"], UV=G["UV"], w=w, KN=np.array(KN), TO=fr(G["P"]) * k)
print("ok", Pd.min(0), Pd.max(0))
