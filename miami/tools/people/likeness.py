# Shapes a head after a portrait:   python likeness.py <work folder> <name> <picture>
# A face finder marks 478 spots in the picture; marks.py has found the same spots on the base mesh. The head's own shape controls, the same on both sides, and the camera are
# turned until the spots of the mesh lie on those of the picture. What is left over is taken up by bending the picture. Writes <work>/<name>-like.npz:
#   more   the shape controls with their amounts, for mh.shaped         at     where in the picture (0 to 1) every point of the base mesh lies         seen   how squarely
#   it faces the camera
import json, os, sys
import numpy as np
from PIL import Image
from scipy.interpolate import RBFInterpolator
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation
import form, mh
from people import BODIES

GROUPS = ("head", "forehead", "eyebrows", "eyes", "nose", "mouth", "chin", "cheek")
# no lopsided faces, and nothing that only shows from the side: no mark says how much of that there is
NOT = ("-trans-in", "-trans-out", "head-trans", "head-back", "head-angle", "head-age", "head-scale-depth", "chin-cleft", "epicanthus", "mouth-laugh", "septum", "eye-push")
OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109]
AWAY = 1.6  # metres from the camera: what a portrait is usually taken from


def finder():
    import mediapipe as mp
    from mediapipe.tasks.python import BaseOptions, vision

    f = vision.FaceLandmarker.create_from_options(vision.FaceLandmarkerOptions(base_options=BaseOptions(model_asset_path=os.environ["TASK"]), min_face_detection_confidence=0.3))

    def marks(pic):
        r = f.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=np.ascontiguousarray(pic))).face_landmarks
        return np.array([[p.x, p.y, p.z] for p in r[0]]) if r else None

    return marks


def controls():
    """name of every control, with the files that belong to it: what there is for the left and the right side goes together"""
    out = {}
    for g in GROUPS:
        for f in sorted(os.listdir(os.path.join(mh.DATA, "targets", g))):
            n = f.replace(".target.gz", "")
            if n.startswith(("l-", "r-")):
                n = n[2:]
                if g == "eyes" or g == "cheek":
                    out.setdefault(f"{g}/*{n}", []).append(f"{g}/{f[:-10]}")
                continue
            if not any(x in n for x in NOT):
                out[f"{g}/{n}"] = [f"{g}/{n}"]
    return {k: v for k, v in out.items() if not any(x in k for x in ("epicanthus", "eye-push", "bag"))}


def fit(name, pic, M, marks, firm=2.2):
    spec = BODIES[name]["shape"]
    V = mh.shaped(**spec)
    h, w = pic.shape[:2]
    m = marks(pic)
    goal = m[:, :2] * [w, h]
    wide = np.ptp(goal[OVAL, 0])
    C = controls()
    names = list(C)
    tri, bar = M["tri"], M["bar"]
    spot = lambda A: np.einsum("vk,vkj->vj", bar, A[tri])
    A = spot(mh.turned(V))
    B = np.zeros((len(names), len(A), 3))
    for i, n in enumerate(names):
        D = np.zeros_like(V)
        for t in C[n]:
            j, d = mh.target(t)
            D[j] += d
        B[i] = spot(mh.turned(D))
    weight = np.ones(len(A))
    weight[OVAL] = 0.45
    weight[468:] = 0.5
    mid = A.mean(0)
    mm = 150 / wide  # a face is about 15 cm across
    zs = -(m[:, 2] - m[:, 2].mean()) * w * mm

    def seen(x, P):
        R = Rotation.from_rotvec(x[:3]).as_matrix()
        q = (P - mid) @ R.T
        f = np.exp(x[5]) * wide / 0.15 * AWAY
        k = f / (AWAY - q[:, 0])
        return np.stack([x[3] * wide + goal[:, 0].mean() + q[:, 2] * k, x[4] * wide + goal[:, 1].mean() - q[:, 1] * k], 1), q

    def off(x):
        p, q = seen(x, A + np.tensordot(x[6:], B, 1))
        z = q[:, 0] * 1000
        return np.concatenate([((p - goal) * mm * weight[:, None]).ravel(), 0.12 * (z - z.mean() - zs), firm * 2.4 * x[6:]])

    n = len(names)
    lo, hi = np.r_[[-np.inf] * 6, np.zeros(n)], np.r_[[np.inf] * 6, np.ones(n) * 1.0]
    r = least_squares(off, np.r_[np.zeros(6), np.full(n, 0.02)], bounds=(lo, hi), max_nfev=60, x_scale=np.r_[np.full(6, 0.1), np.full(n, 0.3)])
    x = r.x
    more = [(t, float(round(x[6 + i], 3))) for i, k in enumerate(names) if x[6 + i] > 0.015 for t in C[k]]
    W = mh.turned(mh.shaped(**spec, more=more))
    p, _ = seen(x, spot(W))
    left = goal - p
    at, q = seen(x, W)
    bend = RBFInterpolator(p / wide, left, smoothing=0.002, kernel="thin_plate_spline", neighbors=90)
    near = abs(at / wide - p.mean(0) / wide).max(1) < 1.2
    at[near] += bend(at[near] / wide) * form.smooth(1.1, 0.7, abs(at[near] / wide - p.mean(0) / wide).max(1))[:, None]
    _, _, F, _, G = mh.base()
    T = mh.triangles([f for f, g in zip(F, G) if g == "body"])
    R = Rotation.from_rotvec(x[:3]).as_matrix()
    facing = (form.normals(W, T) @ R.T)[:, 0]
    print(name, "turned", np.degrees(x[:3]).round(1), "off by mm", round(float((np.linalg.norm(left, axis=1) * mm).mean()), 2), "controls", len(more), flush=True)
    return dict(more=np.array(more, object), at=at / [w, h], seen=facing, marks=goal / [w, h])


if __name__ == "__main__":
    W, name, src = sys.argv[1:4]
    M = np.load(os.path.join(W, "marks.npz"))
    pic = np.asarray(Image.open(src).convert("RGB"))
    np.savez(os.path.join(W, name + "-like.npz"), pic=os.path.abspath(src), **fit(name, pic, M, finder()))
