# the full mesh, welded and cut down in Blender, unwrapped afresh: python rider_cut.py name triangles out.npz [texture side for margins]
import sys, os, math, bpy, numpy as np
from mathutils import Vector as V

NM, NT, OUT = sys.argv[1], int(sys.argv[2]), sys.argv[3]
D = np.load(NM + "-high.npz")
P, F, TO, w = D["P"], D["F"], D["TO"], D["w"]
key = np.round(TO * 20000).astype(np.int64)
_, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
inv = inv.reshape(-1)
P = P[first]
TO = TO[first]
w = w[first]
F = inv[F]
F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
F = np.unique(np.sort(F, 1), axis=0, return_index=True)[1]
F = inv[D["F"]][(lambda f: f)(np.arange(len(D["F"])))] if False else inv[D["F"]]
F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
bpy.ops.wm.read_factory_settings(use_empty=True)
me = bpy.data.meshes.new("m")
me.from_pydata([(p[0], -p[2], p[1]) for p in P], [], [tuple(map(int, f)) for f in F])
me.update()
o = bpy.data.objects.new("m", me)
bpy.context.scene.collection.objects.link(o)
bpy.context.view_layer.objects.active = o
o.select_set(True)
# what may be cut most: 1 there, 0 where the shape has to stay
hand = w[:, [9, 10, 11, 12, 16, 17, 18, 19]].sum(1)
head = w[:, 5]
k = 1 - np.clip(hand * float(os.environ.get("HAND", ".75")) + head * float(os.environ.get("HEAD", ".45")), 0, 0.92)
g = o.vertex_groups.new(name="cut")
for i, x in enumerate(k):
    g.add([i], float(x), "REPLACE")
m = o.modifiers.new("d", "DECIMATE")
m.ratio = NT / len(F)
m.vertex_group = "cut"
m.vertex_group_factor = 1.0
m.use_collapse_triangulate = True
bpy.ops.object.modifier_apply(modifier="d")
me = o.data
print("triangles", len(me.polygons))
# fresh seams: charts by direction, then packed with the head and the back given more room
from charts import charts

q = np.array([v.co for v in me.vertices])
q = np.stack([q[:, 0], q[:, 2], -q[:, 1]], 1)
fi = np.array([p.vertices[:] for p in me.polygons])
LAB = charts(q, fi, int(os.environ.get("K", "90")))
print("patches", LAB.max() + 1)
me.uv_layers.new(name="uv")
ek = {}
for i, p in enumerate(me.polygons):
    for e in p.edge_keys:
        ek.setdefault(e, set()).add(int(LAB[i]))
for e in me.edges:
    e.use_seam = len(ek[e.key]) > 1
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.uv.unwrap(method="ANGLE_BASED", margin=0)
bpy.ops.object.mode_set(mode="OBJECT")
import bmesh

bm = bmesh.new()
bm.from_mesh(me)
uv = bm.loops.layers.uv.active
bm.faces.ensure_lookup_table()
# islands
seen = np.full(len(bm.faces), -1)
isl = []
for f0 in bm.faces:
    if seen[f0.index] >= 0:
        continue
    st = [f0]
    seen[f0.index] = len(isl)
    I = [f0]
    while st:
        f = st.pop()
        for l in f.loops:
            e = l.edge
            for l2 in e.link_loops:
                if l2.face is f or seen[l2.face.index] >= 0:
                    continue
                a = {l.vert: l[uv].uv.copy(), l.link_loop_next.vert: l.link_loop_next[uv].uv.copy()}
                b = {l2.vert: l2[uv].uv.copy(), l2.link_loop_next.vert: l2.link_loop_next[uv].uv.copy()}
                if all((a[v] - b[v]).length < 1e-6 for v in a):
                    seen[l2.face.index] = len(isl)
                    I.append(l2.face)
                    st.append(l2.face)
    isl.append(I)
print("charts", len(isl))
from mathutils import kdtree

kd = kdtree.KDTree(len(P))
[kd.insert((p[0], -p[2], p[1]), i) for i, p in enumerate(P)]
kd.balance()
for I in isl:
    A3 = sum(f.calc_area() for f in I)
    A2 = sum(abs(sum((f.loops[i][uv].uv.cross(f.loops[(i + 1) % 3][uv].uv)) for i in range(3))) / 2 for f in I)
    c = sum((f.calc_center_median() * f.calc_area() for f in I), V()) / max(A3, 1e-9)
    j = kd.find(c)[1]
    t = TO[j]
    big = 1.0
    if w[j, 5] > 0.5:
        big = 1.35  # the head
    elif t[1] > 1.0 and abs(t[2]) < 0.25:
        big = 1.25 if t[0] < 0 else 1.0  # the back of the vest is what the camera sees all day
    elif t[1] < 0.03:
        big = 0.45  # soles
    s = math.sqrt(A3 / max(A2, 1e-12)) * big
    for f in I:
        for l in f.loops:
            l[uv].uv *= s
bm.to_mesh(me)
bm.free()
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.uv.select_all(action="SELECT")
bpy.ops.uv.pack_islands(rotate=True, scale=True, margin_method="FRACTION", margin=float(os.environ.get("MARGIN", ".0018")), shape_method="CONCAVE")
bpy.ops.object.mode_set(mode="OBJECT")
q = np.array([v.co for v in me.vertices])
q = np.stack([q[:, 0], q[:, 2], -q[:, 1]], 1)
fi = np.array([p.vertices[:] for p in me.polygons])
L = np.array([l.uv for l in me.uv_layers.active.data]).reshape(-1, 3, 2)
L[..., 1] = 1 - L[..., 1]
# one vertex for each corner that differs
ck = np.concatenate([fi.reshape(-1, 1).astype(float), np.round(L.reshape(-1, 2) * 65535)], 1)
u, ii, iv = np.unique(ck, axis=0, return_index=True, return_inverse=True)
vi = fi.reshape(-1)[ii]
np.savez(OUT, P=q[vi], F=iv.reshape(-1, 3), UV=L.reshape(-1, 2)[ii], V=vi, Q=q, QF=fi, HP=P, HTO=TO, Hw=w, HF=F)
print(
    "vertices",
    len(vi),
    "area used",
    round(float(abs((L[:, 1, 0] - L[:, 0, 0]) * (L[:, 2, 1] - L[:, 0, 1]) - (L[:, 2, 0] - L[:, 0, 0]) * (L[:, 1, 1] - L[:, 0, 1])).sum() / 2), 3),
)
