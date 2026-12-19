import bpy, math, time, sys, os
out = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else os.path.dirname(__file__)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

def mat(name, rgb, rough=.6, metal=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*rgb, 1); b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    return m

wood, water, trunk, leaf = mat('wood', (.35, .2, .1)), mat('water', (.02, .08, .12), .05), mat('trunk', (.3, .22, .14), .8), mat('leaf', (.08, .3, .06), .5)

# water
bpy.ops.mesh.primitive_plane_add(size=200); w = bpy.context.object; w.name = 'water'; w.data.materials.append(water)
# dock: posts and planks
for i in range(14):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, i * .55, .6)); p = bpy.context.object
    p.scale = (3, .24, .06); p.rotation_euler.z = (i % 3 - 1) * .01; p.data.materials.append(wood)
for x in (-1.4, 1.4):
    for y in (0, 3.6, 7.2):
        bpy.ops.mesh.primitive_cylinder_add(radius=.12, depth=2, location=(x, y, 0)); bpy.context.object.data.materials.append(wood)
# palms: a leaning trunk of stacked cylinders and a crown of flattened cones
def palm(x, y, h, lean):
    segs = 8
    for s in range(segs):
        t = s / segs
        bpy.ops.mesh.primitive_cylinder_add(radius=.18 - .07 * t, depth=h / segs * 1.05,
            location=(x + lean * t * t * h, y, h * (t + .5 / segs)))
        o = bpy.context.object; o.rotation_euler.y = math.atan(2 * lean * t); o.data.materials.append(trunk)
    tx, tz = x + lean * h, h
    for k in range(7):
        a = k / 7 * math.tau
        bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=.5, depth=3, location=(tx + math.cos(a) * 1.3, y + math.sin(a) * 1.3, tz - .3))
        o = bpy.context.object; o.scale = (1, .25, 1); o.rotation_euler = (0, math.radians(70), a); o.data.materials.append(leaf)
for x, y, h, l in [(-6, 10, 7, .12), (-8, 4, 6, -.08), (6, 12, 8, -.1), (9, 6, 5.5, .15), (-4, 16, 7.5, .05)]:
    palm(x, y, h, l)
# sun at dusk: low, warm
bpy.ops.object.light_add(type='SUN', rotation=(math.radians(84), 0, math.radians(200))); s = bpy.context.object
s.data.energy = 4; s.data.color = (1, .55, .3); s.data.angle = math.radians(2)
wd = bpy.data.worlds.new('w'); sc.world = wd; wd.use_nodes = True
wd.node_tree.nodes['Background'].inputs['Color'].default_value = (.5, .25, .3, 1)
wd.node_tree.nodes['Background'].inputs['Strength'].default_value = .6
bpy.ops.object.camera_add(location=(4, -9, 2.4), rotation=(math.radians(84), 0, math.radians(22))); sc.camera = bpy.context.object
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 1280, 720, 100
print('tris', sum(len(o.data.polygons) for o in sc.objects if o.type == 'MESH'))

def render(engine, path, **kw):
    sc.render.engine = engine
    for k, v in kw.items(): setattr(sc.cycles, k, v)
    sc.render.filepath = path; t = time.time()
    bpy.ops.render.render(write_still=True)
    print(engine, 'render s', round(time.time() - t, 1))

if 'eevee' not in sys.argv:
    render('CYCLES', out + '/dusk-cycles.png', device='CPU', samples=64, use_denoising=True)
t = time.time()
bpy.ops.export_scene.gltf(filepath=out + '/dusk.glb', export_format='GLB')
print('glb s', round(time.time() - t, 1))
if 'eevee' in sys.argv:
    try:
        eng = [e for e in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT') if e in [i.identifier for i in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items]]
        print('eevee ids', eng)
        render(eng[0], out + '/dusk-eevee.png')
    except Exception as e:
        print('EEVEE failed:', repr(e))
