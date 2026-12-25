# Takes the main character out of his Blender file, ready for tools/hero/pack.mjs. Run it with Blender:
#
#   blender -b models-source/people/hero-miami.blend --python tools/hero/export_blend.py -- <new folder>
#   node tools/hero/pack.mjs <new folder> <new folder> hero-miami
#
# The folder gets hero.gltf, hero.bin and the pictures under the names the Blender file gives them. Keep the names of the
# bones, the materials (skin, eyes, kit, number, hair) and the three actions: the game looks for them.
import bpy
import json
import math
import os
import struct
import sys
from mathutils import Quaternion, Vector

def turn(folder, back=True):
    """The game's people hang under a node called Armature that is turned a quarter about x, and the hips are written in
    its frame. In Blender the skeleton stands upright instead. This rewrites the hips from one to the other in place."""
    f = os.path.join(folder, 'hero.gltf')
    g = json.load(open(f))
    path = os.path.join(folder, g['buffers'][0]['uri'])
    raw = bytearray(open(path, 'rb').read())
    s = math.sqrt(.5)
    q = Quaternion((s, s, 0, 0))                      # w, x, y, z
    d = q.inverted() if back else q
    names = [n.get('name', '') for n in g['nodes']]
    hips = names.index('mixamorig:Hips')
    top = next(k for k, n in enumerate(g['nodes']) if hips in n.get('children', []))
    move = lambda v: list(d @ Vector(v))
    def spin(r):
        o = d @ Quaternion((r[3], r[0], r[1], r[2]))
        return [o.x, o.y, o.z, o.w]
    h = g['nodes'][hips]
    h['translation'] = move(h.get('translation', [0, 0, 0]))
    h['rotation'] = spin(h.get('rotation', [0, 0, 0, 1]))
    h.pop('scale', None)
    g['nodes'][top].update(name='Armature', rotation=[s, 0, 0, s] if back else [0, 0, 0, 1])
    done = set()
    for an in g['animations']:
        for c in an['channels']:
            kind = c['target']['path']
            k = an['samplers'][c['sampler']]['output']
            if c['target']['node'] != hips or kind not in ('translation', 'rotation') or k in done:
                continue
            done.add(k)
            acc = g['accessors'][k]
            view = g['bufferViews'][acc['bufferView']]
            at = view.get('byteOffset', 0) + acc.get('byteOffset', 0)
            n = 3 if kind == 'translation' else 4
            short = acc['componentType'] == 5122      # whole numbers standing for -1 to 1
            form, size, unit = ('<%dh' % n, 2 * n, 32767) if short else ('<%df' % n, 4 * n, 1)
            for i in range(acc['count']):
                v = [x / unit for x in struct.unpack_from(form, raw, at + i * size)]
                v = move(v) if n == 3 else spin(v)
                struct.pack_into(form, raw, at + i * size, *([round(x * unit) for x in v] if short else v))
            acc.pop('min', None)
            acc.pop('max', None)
    open(path, 'wb').write(raw)
    json.dump(g, open(f, 'w'))
    return g


if __name__ == '__main__':
    out = sys.argv[sys.argv.index('--') + 1]
    os.makedirs(out, exist_ok=True)
    bpy.context.scene.frame_set(0)
    for o in bpy.data.objects:
        o.select_set(o.name in ('Hero', 'Hero rig'))
    bpy.ops.export_scene.gltf(
        filepath=os.path.join(out, 'hero.gltf'), export_format='GLTF_SEPARATE', use_selection=True,
        export_image_format='AUTO', export_texcoords=True, export_normals=True, export_tangents=False,
        export_vertex_color='MATERIAL', export_skins=True, export_influence_nb=4, export_def_bones=False,
        export_animations=True, export_animation_mode='ACTIONS', export_force_sampling=False, export_yup=True, export_apply=False)
    g = turn(out)
    print('exported', sum(g['accessors'][p['indices']]['count'] // 3 for m in g['meshes'] for p in m['primitives']), 'triangles,',
          len(g['skins'][0]['joints']), 'bones, clips', [a['name'] for a in g['animations']], 'pictures', [i['uri'] for i in g['images']])
