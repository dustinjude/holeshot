# Photographs every near plant from its sides with Blender, for the far pictures. Two renders a side: colour with cover, and the normals.
#   python bake.py <work folder>        (after trees.py and pack.py near)
import sys, json, math
import numpy as np, bpy
W = sys.argv[1]; head = json.load(open(f'{W}/head.json')); Z = np.load(f'{W}/far.npz'); PAL = {1: (.46, .37, .26), 2: (.27, .36, .15), 3: (.42, .44, .18), 4: (.62, .56, .36)}
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 20; sc.cycles.use_denoising = False; sc.cycles.transparent_max_bounces = 40; sc.render.film_transparent = True; sc.render.threads_mode = 'FIXED'; sc.render.threads = 2; sc.view_settings.view_transform = 'Raw'; s = sc.render.image_settings; s.file_format = 'PNG'; s.color_mode = 'RGBA'; s.color_depth = '16'; sc.cycles.filter_width = 1.2
img = bpy.data.images.load(f'{W}/sheet.png'); img.colorspace_settings.name = 'Non-Color'; img.alpha_mode = 'CHANNEL_PACKED'
def mat(what):
    m = bpy.data.materials.new(what); N = m.node_tree.nodes; L = m.node_tree.links; N.clear(); out = N.new('ShaderNodeOutputMaterial'); em = N.new('ShaderNodeEmission'); tr = N.new('ShaderNodeBsdfTransparent'); mx = N.new('ShaderNodeMixShader'); t = N.new('ShaderNodeTexImage'); t.image = img; t.interpolation = 'Linear'; st = N.new('ShaderNodeMath'); st.operation = 'GREATER_THAN'; st.inputs[1].default_value = .4; L.new(t.outputs[1], st.inputs[0]); L.new(st.outputs[0], mx.inputs[0]); L.new(tr.outputs[0], mx.inputs[1]); L.new(em.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], out.inputs[0]); a = N.new('ShaderNodeVertexColor'); a.layer_name = what
    if what == 'nor': L.new(a.outputs[0], em.inputs[0])
    else: # colour as the shader turns it: plain, or the lightness of the picture times a colour; then its own shade
        mu = N.new('ShaderNodeVectorMath'); mu.operation = 'MULTIPLY'; L.new(t.outputs[0], mu.inputs[0]); L.new(a.outputs[0], mu.inputs[1]); bw = N.new('ShaderNodeRGBToBW'); L.new(t.outputs[0], bw.inputs[0]); b = N.new('ShaderNodeVertexColor'); b.layer_name = 'pal'; m2 = N.new('ShaderNodeVectorMath'); m2.operation = 'MULTIPLY_ADD'; L.new(bw.outputs[0], m2.inputs[0]); L.new(b.outputs[0], m2.inputs[1]); L.new(mu.outputs[0], m2.inputs[2]); L.new(m2.outputs[0], em.inputs[0])
    return m
M = {k: mat(k) for k in ('col', 'nor')}; cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.clip_end = 200; k = bpy.data.objects.new('k', cam); sc.collection.objects.link(k); sc.camera = k
for name, c in head['cells'].items():
    P, N_, U, E, K, I = [Z[f'{name}_{i}'] for i in range(6)]; f = lambda a: np.stack([a[:, 0], -a[:, 2], a[:, 1]], -1); me = bpy.data.meshes.new(name); me.from_pydata(f(P).tolist(), [], I.reshape(-1, 3).tolist()); uv = me.uv_layers.new(name='u'); uv.data.foreach_set('uv', np.c_[U[I][:, 0], 1 - U[I][:, 1]].ravel())
    ao = E[:, 2] ** (1 / 1.6); tone = K[:, 0].astype(int); pal = np.array([PAL.get(t, (0, 0, 0)) for t in tone]) / .42; plain = (tone == 0)[:, None]; one = np.ones(len(P))
    for nm, v in (('col', np.c_[plain * np.ones(3) * ao[:, None], one]), ('pal', np.c_[pal * ao[:, None], one]), ('nor', np.c_[f(N_) * .5 + .5, one])): q = me.color_attributes.new(nm, 'FLOAT_COLOR', 'POINT'); q.data.foreach_set('color', v.ravel())
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); w, h = c['size']; W_ = 2 * c['half']; H = c['hi'] - c['lo']; o.scale = (1, 1, W_ / H * h / w); cam.ortho_scale = max(W_, W_ * h / w); sc.render.resolution_x = w; sc.render.resolution_y = h
    for s in range(len(c['px'])): # side s is seen by an eye that stands at the angle s * 90 degrees from the plant's +z, turning toward +x
        a = s * math.pi / 2 if len(c['px']) == 4 else s * math.pi; d = np.array([math.sin(a), -math.cos(a), 0]); k.location = tuple(d * 60 + [0, 0, (c['hi'] + c['lo']) / 2 * o.scale[2]]); k.rotation_euler = (math.pi / 2, 0, a); right = np.array([math.cos(a), math.sin(a), 0]); np.save(f'{W}/far_{name}_{s}.npy', np.array([right, [0, 0, 1], d]))
        for what in ('col', 'nor'): me.materials.clear(); me.materials.append(M[what]); sc.render.filepath = f'{W}/far_{name}_{s}_{what}.png'; bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(o)
