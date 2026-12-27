# Makes the pictures of leaves that the palms, trees and shrubs are built from: every leaflet is modelled as a folded blade, laid out, and photographed from
# straight above with Blender. For each tile three pictures come out: colour, cover (alpha) and the way the surface faces. trees.py puts them on one sheet.
#   python leaves.py <work folder>      (needs Blender as a Python module, numpy)
import sys, math
import numpy as np, bpy
OUT = sys.argv[1]; ONLY = sys.argv[2].split(',') if len(sys.argv) > 2 else None
R = np.random.default_rng(11)

def srgb(c): return np.array(c, float) / 255
def lerp(a, b, t): return a + (b - a) * t

class Bag:
    """Collects quads with a colour at each corner."""
    def __init__(s): s.v = []; s.f = []; s.c = []; s.n = 0
    def add(s, v, f, c): s.v.append(np.asarray(v, float)); s.c.append(np.asarray(c, float)); s.f += [[i + s.n for i in q] for q in f]; s.n += len(v)

def blade(b, at, ang, length, width, c0, c1, z=0., lift=.0, droop=.3, fold=.5, roll=0., bend=0., seg=6, prof=None, mid=1.12, split=0.):
    """One leaf: starts at `at` in the picture plane, runs along `ang`, folded along its middle, drooping toward its tip."""
    t = np.linspace(0, 1, seg + 1); w = (prof(t) if prof else np.sin(np.pi * np.clip(t * .93 + .07, 0, 1)) ** .6) * width / 2; w[-1] = width * .03
    a = ang + bend * t ** 1.5; dx = np.cos(a); dy = np.sin(a); s = length / seg
    x = at[0] + np.r_[0, np.cumsum((dx[1:] + dx[:-1]) / 2 * s)]; y = at[1] + np.r_[0, np.cumsum((dy[1:] + dy[:-1]) / 2 * s)]
    zz = z + lift * length * t - droop * length * t ** 2
    px, py = -dy, dx; V = []; C = []
    for i in range(seg + 1):
        h = w[i] * math.sin(fold); q = w[i] * math.cos(fold); base = lerp(c0, c1, t[i] ** 1.3)
        for k, (o, up) in enumerate(((-1, 1), (0, 0), (1, 1))):
            V.append([x[i] + px[i] * o * q, y[i] + py[i] * o * q, zz[i] + up * h + o * q * math.sin(roll)]); C.append(np.clip(base * (mid if k == 1 else 1. - .05 * o), 0, 1))
    F = []
    for i in range(seg):
        for k in range(2): j = 3 * i + k; F.append([j, j + 3, j + 4, j + 1])
    b.add(V, F, C)

def rod(b, p, r0, r1, c, z=.02):
    p = np.asarray(p, float); n = len(p); d = np.gradient(p, axis=0); d /= np.linalg.norm(d, axis=1)[:, None]; V = []; C = []
    for i in range(n):
        r = lerp(r0, r1, i / (n - 1))
        for k in range(5): a = math.pi * k / 4; V.append([p[i, 0] - d[i, 1] * r * math.cos(a), p[i, 1] + d[i, 0] * r * math.cos(a), z + (p[i, 2] if p.shape[1] > 2 else 0) + r * math.sin(a)]); C.append(np.clip(np.array(c) * (.8 + .3 * math.sin(a)), 0, 1))
    F = [[5 * i + k, 5 * i + 5 + k, 5 * i + 6 + k, 5 * i + 1 + k] for i in range(n - 1) for k in range(4)]; b.add(V, F, C)

# --- a feather-shaped frond along +x: the stalk, then leaflets both sides, longest a third of the way out
def feather(b, L, wide, n, width, green, tip, stalk, plume=0., gap=.03, droop=.35, base=.07, thin=1.):
    rod(b, [[x, .012 * math.sin(x * 2.1), 0] for x in np.linspace(0, L * .985, 30)], .034, .006, stalk, .03)
    for side in (-1, 1):
        for i in range(n):
            u = (i + .5 + R.normal(0, .14)) / n; x = L * (base + (1 - base) * u * .985)
            if R.random() < gap: continue
            env = (min(1, (u + .015) / .13) ** .7) * (1 - .62 * max(0, (u - .38) / .62) ** 1.7) * (.9 + .1 * math.sin(i * 1.7)); ln = wide * env * R.uniform(.9, 1.06)
            a = math.radians(lerp(78, 22, u ** 1.7) + R.normal(0, 2.6)); g = green * R.uniform(.82, 1.15) * np.array([R.uniform(.94, 1.1), 1, R.uniform(.88, 1.08)]); lay = R.uniform(-1, 1) * plume
            blade(b, (x, side * .012), side * a, ln, width * R.uniform(.85, 1.1) * thin * (1 - .35 * u), g * .93, lerp(g, tip * R.uniform(.9, 1.1), .55), z=R.uniform(0, .02) + lay * .03, lift=.25 + lay * .5, droop=droop, fold=.62, roll=side * R.normal(.15, .2), bend=-side * R.uniform(.05, .3), seg=7, mid=1.2,
                  prof=lambda t: np.where(t < .1, .55 + 4.5 * t, 1 - .97 * np.clip((t - .1) / .9, 0, 1) ** 1.7))

# --- a fan-shaped leaf with its hub at (hub, 0) opening toward +x: ribs folded together for most of their length, then free, hanging tips
def fan(b, hub, rad, n, green, tip, stalk):
    rod(b, [[0, 0, 0], [hub, 0, 0], [hub + rad * .45, .0, 0]], .02, .008, stalk, .02)
    for i in range(n):
        u = (i + .5) / n * 2 - 1; a = u * math.radians(158) + R.normal(0, .012); at = (hub + rad * .42 * (1 - abs(u)) ** 1.2, 0); ln = rad * (1. - .22 * abs(u) ** 2) * R.uniform(.93, 1.05) - .3 * rad * (1 - abs(u)) ** 1.5
        g = green * R.uniform(.86, 1.12); blade(b, at, a, ln, rad * .115, g * .9, lerp(g, tip, .5), z=R.uniform(0, .012), lift=.18, droop=.3, fold=.75, roll=R.normal(0, .12), bend=R.normal(0, .1), seg=8, mid=1.22, prof=lambda t: np.where(t < .55, .3 + 1.3 * t, np.clip(1.02 - (np.clip(t - .55, 0, 1) / .45) ** .9, .03, 1)))

# --- a spray of leaves that covers most of a square, open and ragged at its rim
def spray(b, n, size, ratio, greens, tips, round_=False, twigs=9, reach=.47, cup=.35, bark=(92, 80, 62), seg=5, cluster=6):
    T = []
    for k in range(twigs):
        a = 2 * math.pi * (k + R.uniform(-.3, .3)) / twigs; r = reach * R.uniform(.55, .95); q = [[.5 + math.cos(a + .25 * s * R.uniform(-1, 1)) * r * s, .5 + math.sin(a + .2 * s) * r * s, .02 + .1 * s] for s in np.linspace(0, 1, 6)]; rod(b, q, .006, .002, srgb(bark), .0); T.append(q)
    made = 0
    while made < n:
        q = T[int(R.integers(len(T)))]; s = R.random() ** .6; i = min(4, int(s * 5)); c = np.array(q[i]) + (np.array(q[i + 1]) - np.array(q[i])) * (s * 5 - i) + np.r_[R.normal(0, .05, 2), 0]; a0 = R.random() * 7; level = R.uniform(0, .28); dark = .62 + .5 * (level / .28)
        for k in range(cluster):
            a = a0 + 2 * math.pi * k / cluster * R.uniform(.8, 1.2); ln = size * R.uniform(.7, 1.12); e = (c[0] + math.cos(a) * ln - .5, c[1] + math.sin(a) * ln - .5)
            if math.hypot(*e) > .488: continue
            j = int(R.integers(len(greens))); g = srgb(greens[j]) * dark * R.uniform(.88, 1.12); tp = srgb(tips[j]) * dark
            blade(b, (c[0], c[1]), a, ln, ln * ratio, g, lerp(g, tp, .6), z=level + R.uniform(0, .02), lift=R.uniform(-.1, .55), droop=cup, fold=.32, roll=R.normal(0, .45), bend=R.normal(0, .2), seg=seg, mid=1.22, prof=(lambda t: np.sqrt(np.clip(1 - (2 * np.clip(t, 0, 1) * .98 - .98) ** 2, .02, 1))) if round_ else None); made += 1

def shoot(name, b, w, h, box):
    """A picture of the bag, box = (x0, y0, x1, y1) filling w by h pixels: colour with soft contact shade and cover, then the normals."""
    if ONLY and name not in ONLY: return
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; me = bpy.data.meshes.new('m'); me.from_pydata(np.concatenate(b.v).tolist(), [], b.f); col = me.color_attributes.new('c', 'FLOAT_COLOR', 'POINT'); C = np.concatenate(b.c); col.data.foreach_set('color', np.c_[C, np.ones(len(C))].ravel()); me.shade_smooth()
    o = bpy.data.objects.new('o', me); sc.collection.objects.link(o); ew = box[2] - box[0]; eh = box[3] - box[1]; o.scale = (1, ew / eh * h / w, 1)
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = ew if w >= h else ew * h / w; k = bpy.data.objects.new('k', cam); sc.collection.objects.link(k); k.location = ((box[0] + box[2]) / 2, (box[1] + box[3]) / 2 * o.scale[1], 9); sc.camera = k
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 48; sc.cycles.use_denoising = False; sc.render.film_transparent = True; sc.render.resolution_x = w; sc.render.resolution_y = h; sc.render.threads_mode = 'FIXED'; sc.render.threads = 2; sc.view_settings.view_transform = 'Raw'; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.image_settings.color_depth = '16'; sc.cycles.filter_width = 1.1
    for what in ('col', 'nor'):
        m = bpy.data.materials.new(what); N = m.node_tree.nodes; L = m.node_tree.links; N.clear(); out = N.new('ShaderNodeOutputMaterial'); em = N.new('ShaderNodeEmission'); L.new(em.outputs[0], out.inputs[0])
        if what == 'col':
            at = N.new('ShaderNodeVertexColor'); at.layer_name = 'c'; ao = N.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = .12; ao.samples = 8; mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = .75; L.new(at.outputs[0], mx.inputs[6]); L.new(ao.outputs[0], mx.inputs[7]); L.new(mx.outputs[2], em.inputs[0])
        else:
            ge = N.new('ShaderNodeNewGeometry'); va = N.new('ShaderNodeVectorMath'); va.operation = 'MULTIPLY_ADD'; va.inputs[1].default_value = (.5, .5, .5); va.inputs[2].default_value = (.5, .5, .5); L.new(ge.outputs['Normal'], va.inputs[0]); L.new(va.outputs[0], em.inputs[0])
        me.materials.clear(); me.materials.append(m); sc.render.filepath = f'{OUT}/{name}_{what}.png'; bpy.ops.render.render(write_still=True)

b = Bag(); feather(b, 4., .86, 104, .06, srgb((66, 104, 40)), srgb((120, 140, 62)), srgb((132, 140, 78)), plume=1., droop=.3); shoot('royal', b, 1024, 256, (0, -.9, 4., .9))
b = Bag(); feather(b, 4.6, .95, 92, .07, srgb((84, 118, 40)), srgb((160, 160, 72)), srgb((172, 160, 84)), droop=.45, gap=.05); shoot('coco', b, 1024, 256, (0, -.94, 4.6, .94))
b = Bag(); fan(b, .30, 1.02, 54, srgb((92, 118, 66)), srgb((158, 160, 104)), srgb((130, 138, 80))); shoot('fan', b, 512, 512, (-.7, -1.08, 1.46, 1.08))
b = Bag(); spray(b, 520, .115, .46, [(58, 92, 34), (74, 108, 40), (96, 124, 50)], [(120, 146, 62), (110, 140, 60), (168, 170, 80)], cup=.25, cluster=7); shoot('mangrove', b, 512, 512, (0, 0, 1, 1))
b = Bag(); spray(b, 900, .078, .5, [(54, 84, 34), (70, 98, 40), (84, 112, 44)], [(98, 126, 54), (120, 142, 64), (128, 148, 66)], twigs=12, cluster=6); shoot('broad', b, 512, 512, (0, 0, 1, 1))
b = Bag(); spray(b, 190, .165, .98, [(78, 110, 52), (92, 122, 56), (116, 118, 54)], [(130, 146, 74), (142, 150, 80), (176, 110, 62)], round_=True, twigs=8, cluster=4, cup=.15, seg=7); shoot('grape', b, 512, 512, (0, 0, 1, 1))
b = Bag(); spray(b, 420, .07, .55, [(58, 90, 38), (74, 104, 42)], [(100, 128, 56), (110, 134, 60)], twigs=12, cluster=6); spray(b, 760, .062, .8, [(196, 30, 110), (214, 44, 128), (180, 24, 104)], [(232, 84, 156), (226, 70, 150), (206, 52, 128)], twigs=12, cluster=3, reach=.46); shoot('bloom', b, 512, 512, (0, 0, 1, 1))
