# Which spot of the base mesh each of the 478 marks of a face finder lies on: python marks.py <out.npz>        needs TASK, as likeness.py does
#
# Nobody has written that down for these two, so it is measured: six different heads are drawn as plain pictures, the finder looks for its marks in them, and every mark is followed
# back to the spot of the mesh that was drawn there. Where the six do not agree, the middle one counts.
import os, sys
import numpy as np
from PIL import Image
import mediapipe as mp
from mediapipe.tasks.python import BaseOptions, vision
import form, mh, rays

N, FAR, WIDE = 900, 1.3, 0.34  # dots across, metres to the camera, metres across the picture at the face
HEADS = [
    ("male", 0.1, (0, 0, 1), "young_caucasian_male"),
    ("female", 0.1, (0, 0, 1), "young_caucasian_female"),
    ("male", 0.3, (1, 0, 0), "middleage_african_male"),
    ("female", 0.3, (1, 0, 0), "middleage_african_female"),
    ("female", 0.1, (0.4, 0.3, 0.3), "young_caucasian_female"),
    ("male", 0.5, (0.5, 0, 0.5), "middleage_caucasian_male"),
]
V, T, F0, FT0, G0 = mh.base()
use = [i for i, g in enumerate(G0) if g in ("body", "helper-l-eye", "helper-r-eye")]
F, FT = mh.triangles([F0[i] for i in use]), mh.triangles([FT0[i] for i in use])
eye = np.concatenate([[G0[i] != "body"] * (len(F0[i]) - 2) for i in use])
finder = vision.FaceLandmarker.create_from_options(
    vision.FaceLandmarkerOptions(base_options=BaseOptions(model_asset_path=os.environ["TASK"]), num_faces=1, min_face_detection_confidence=0.3)
)


def drawn(sex, old, race, skin):
    """a head under a lamp: the picture, and for each of its dots which triangle is there and where in it"""
    V = mh.turned(mh.shaped(sex, old, race=race))
    e = V[np.unique(F[eye])]
    d = os.path.join(mh.SRC, "sys", "skins", skin)
    im = np.asarray(Image.open(os.path.join(d, next(f for f in sorted(os.listdir(d)) if f.endswith("diffuse.png")))).convert("RGB"), float) / 255
    X, Y = np.meshgrid((np.arange(N) + 0.5) / N - 0.5, 0.5 - (np.arange(N) + 0.5) / N)
    D = form.unit(np.stack([-np.ones_like(X) * FAR, Y * WIDE, X * WIDE], -1).reshape(-1, 3))
    rays.init(V, F)
    at, uv, _ = rays.cast(np.broadcast_to(e.mean(0) * [1, 1, 0] + [FAR, -0.03, 0], D.shape).copy(), D, 0, 3)
    B = np.column_stack([1 - uv[:, 0] - uv[:, 1], uv]) if uv.shape[1] == 2 else uv
    on, i = at >= 0, np.maximum(at, 0)
    mix = lambda a: np.einsum("vk,vkj->vj", B, a)
    t, q = mix(T[FT[i]]), mix(V[F[i]])
    H, W = im.shape[:2]
    col = im[np.clip(((1 - t[:, 1]) * H).astype(int), 0, H - 1), np.clip((t[:, 0] * W).astype(int), 0, W - 1)]
    mid = np.where(q[:, 2:] < 0, e[e[:, 2] < 0].mean(0), e[e[:, 2] > 0].mean(0))
    r = np.hypot(*(q - mid)[:, 1:].T)[:, None]
    col = np.where(eye[i][:, None], np.where(r < 0.0025, 0.03, np.where(r < 0.006, 0.25, 0.8)), col)
    lit = np.clip(form.unit(mix(form.normals(V, F)[F[i]])) @ form.unit(np.array([0.8, 0.5, 0.3])), 0, 1) * 0.55 + 0.5
    return (np.clip(np.where(on[:, None], col * lit[:, None], 0.6), 0, 1) * 255).astype(np.uint8).reshape(N, N, 3), np.where(on, at, -1), B


V = mh.turned(mh.shaped("male", 0.3, race=(0.34, 0.33, 0.33)))
spots, eyes = [], []
for h in HEADS:
    pic, at, B = drawn(*h)
    found = finder.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=pic)).face_landmarks
    if not found:
        continue
    x, y = np.clip((np.array([[p.x, p.y] for p in found[0]]) * N).astype(int), 0, N - 1).T
    t, b = at[y * N + x], B[y * N + x]
    spots.append(np.where((t >= 0)[:, None], np.einsum("vk,vkj->vj", b, V[F[np.maximum(t, 0)]]), np.nan))
    eyes.append(np.where(t >= 0, eye[t], np.nan))
mid, iseye = np.nanmedian(spots, 0), np.nanmean(eyes, 0) > 0.5
C, tri, bar = V[F].mean(1), [], []
for p, e in zip(mid, iseye):  # the nearest spot of the mesh: an eye's marks stay on an eye, the others on the skin
    if not np.isfinite(p).all():
        tri.append(-1), bar.append(np.zeros(3))
        continue
    k = np.nonzero(eye == e)[0]
    k = k[np.argsort(((C[k] - p) ** 2).sum(1))[:30]]
    d, b, i = min(((*form.nearest_on(p, *V[F[i]]), i) for i in k), key=lambda a: a[0])
    tri.append(i), bar.append(b)
tri = np.array(tri)
np.savez(sys.argv[1], tri=F[np.maximum(tri, 0)], ok=tri >= 0, bar=np.array(bar), eye=iseye)
print(len(spots), "heads,", (tri < 0).sum(), "marks lost,", iseye.sum(), "on the eyes")
