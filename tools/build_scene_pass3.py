"""
HOLESHOT — Backwave-Style Blender Pass 3 Race Landmarks Pipeline
Builds 6 draw-call-batched, UV-mapped, mobile-ready PBR glTF race course landmarks:
  1. models/race/race-tower/     (Pro Motorsport Beach Race Control & Timing Tower)
  2. models/race/lighthouse/     (Tapered Coastal Lighthouse w/ Glowing Fresnel Beacon)
  3. models/race/pier-pavilion/  (Solmar Pier Club Coastal Waterfront Pavilion)
  4. models/race/start-pylon/    (Floating Motorsport Start-Band Gate Pylon)
  5. models/race/turn-buoy-red/  (Sculpted Pro Inflatable Left-Turn Apex Buoy w/ Strobe)
  6. models/race/turn-buoy-yel/  (Sculpted Pro Inflatable Right-Turn Apex Buoy w/ Strobe)

All single-material child meshes are merged per material before export (<= 9 draw calls each)
and rendered in Blender Cycles for visual QA before Three.js integration.

Run:
  blender --background --python tools/build_scene_pass3.py
"""
import os
import math
import json
import bpy
import bmesh
from mathutils import Vector

REPO = "/home/antigravity/dustinjude/holeshot"
ART_DIR = "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/9c2ced09-c739-4ec3-9aa3-5a4574493a6d"
RACE_ROOT = os.path.join(REPO, "models", "race")
PREVIEW_OUT = os.path.join(ART_DIR, "pass3_blender_render.png")


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, base_color=(0.7, 0.7, 0.7, 1.0), metallic=0.0, roughness=0.5,
             emission=None, emission_strength=0.0, image_path=None, emissive_image=False,
             double_sided=False):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    mat.use_backface_culling = not double_sided
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = base_color
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    if image_path:
        tex = nt.nodes.new("ShaderNodeTexImage")
        img = bpy.data.images.load(image_path, check_existing=True)
        tex.image = img
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
        if emissive_image:
            if "Emission Color" in bsdf.inputs:
                nt.links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
                bsdf.inputs["Emission Strength"].default_value = emission_strength
            elif "Emission" in bsdf.inputs:
                nt.links.new(tex.outputs["Color"], bsdf.inputs["Emission"])
    elif emission and emission_strength > 0:
        if "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = (*emission[:3], 1.0)
            bsdf.inputs["Emission Strength"].default_value = emission_strength
        elif "Emission" in bsdf.inputs:
            bsdf.inputs["Emission"].default_value = (*emission[:3], 1.0)
    return mat


def link_obj(name, mesh, mat=None, parent=None, loc=(0, 0, 0), rot=(0, 0, 0)):
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = loc
    obj.rotation_euler = rot
    if mat:
        obj.data.materials.append(mat)
    if parent:
        obj.parent = parent
    return obj


def add_box(name, size, loc, mat, parent=None, rot=(0, 0, 0), bevel=0.0):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
    if bevel > 0:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=2, affect="EDGES")
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = bevel > 0
    return link_obj(name, mesh, mat, parent, loc, rot)


def add_cyl(name, r1, r2, depth, segs, loc, mat, parent=None, rot=(0, 0, 0), smooth=True):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm, cap_ends=True, cap_tris=False, segments=segs,
        radius1=r1, radius2=r2, depth=depth
    )
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = smooth
    return link_obj(name, mesh, mat, parent, loc, rot)


def add_sphere(name, radius, segs, rings, loc, mat, parent=None, scale=(1, 1, 1)):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=radius)
    if scale != (1, 1, 1):
        bmesh.ops.scale(bm, vec=Vector(scale), verts=bm.verts)
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = True
    return link_obj(name, mesh, mat, parent, loc)


def add_torus(name, major_r, minor_r, maj_segs, min_segs, loc, mat, parent=None, rot=(0, 0, 0)):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    rings = []
    for i in range(maj_segs):
        theta = (i / maj_segs) * 2.0 * math.pi
        ct, st = math.cos(theta), math.sin(theta)
        ring = []
        for j in range(min_segs):
            phi = (j / min_segs) * 2.0 * math.pi
            cp, sp = math.cos(phi), math.sin(phi)
            r = major_r + minor_r * cp
            ring.append(bm.verts.new((r * ct, r * st, minor_r * sp)))
        rings.append(ring)
    for i in range(maj_segs):
        r0 = rings[i]
        r1 = rings[(i + 1) % maj_segs]
        for j in range(min_segs):
            jn = (j + 1) % min_segs
            bm.faces.new((r0[j], r1[j], r1[jn], r0[jn]))
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = True
    return link_obj(name, mesh, mat, parent, loc, rot)


def add_strut(name, p0, p1, radius, mat, parent=None, segs=6):
    v0 = Vector(p0)
    v1 = Vector(p1)
    d = v1 - v0
    length = d.length
    if length < 1e-4:
        return None
    mid = (v0 + v1) * 0.5
    q = Vector((0, 0, 1)).rotation_difference(d.normalized())
    return add_cyl(name, radius, radius, length, segs, mid, mat, parent, rot=q.to_euler(), smooth=True)


def add_uv_quad(name, bl, br, tr, tl, mat, parent=None):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    v0 = bm.verts.new(bl)
    v1 = bm.verts.new(br)
    v2 = bm.verts.new(tr)
    v3 = bm.verts.new(tl)
    f = bm.faces.new((v0, v1, v2, v3))
    uv_layer = bm.loops.layers.uv.new("UVMap")
    uvs = [(0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0)]
    for loop, uv in zip(f.loops, uvs):
        loop[uv_layer].uv = uv
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    return link_obj(name, mesh, mat, parent)


def join_by_material(root_obj):
    groups = {}
    for ch in list(root_obj.children):
        if ch.type == "MESH" and len(ch.data.materials) == 1:
            groups.setdefault(ch.data.materials[0].name, []).append(ch)
    for key, objs in groups.items():
        if len(objs) < 2:
            continue
        bpy.ops.object.select_all(action="DESELECT")
        for o in objs:
            o.select_set(True)
        bpy.context.view_layer.objects.active = objs[0]
        bpy.ops.object.join()
        objs[0].name = f"Merged_{key}"


def export_model(root_obj, out_dir):
    os.makedirs(out_dir, exist_ok=True)
    join_by_material(root_obj)
    bpy.ops.object.select_all(action="DESELECT")

    def sel_rec(o):
        o.select_set(True)
        for ch in o.children:
            sel_rec(ch)

    sel_rec(root_obj)
    bpy.context.view_layer.objects.active = root_obj

    gltf_path = os.path.join(out_dir, "model.gltf")
    bpy.ops.export_scene.gltf(
        filepath=gltf_path,
        export_format="GLTF_SEPARATE",
        use_selection=True,
        export_yup=True,
        export_apply=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
        export_image_format="JPEG",
        export_jpeg_quality=88,
        export_keep_originals=True,
    )
    json_path = os.path.join(out_dir, "model.json")
    with open(gltf_path, "r", encoding="utf-8") as f:
        data = json.load(f)
    data.pop("extensionsRequired", None)
    if "extensionsUsed" in data:
        data["extensionsUsed"] = [e for e in data["extensionsUsed"] if e != "KHR_materials_emissive_strength"]
        if not data["extensionsUsed"]:
            data.pop("extensionsUsed", None)
    for m in data.get("materials", []):
        if "extensions" in m and "KHR_materials_emissive_strength" in m["extensions"]:
            m["extensions"].pop("KHR_materials_emissive_strength", None)
            if not m["extensions"]:
                m.pop("extensions", None)
    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(data, f, separators=(",", ":"))
    os.remove(gltf_path)
    return json_path


# ==============================================================================
# 1. PRO MOTORSPORT RACE CONTROL & TIMING TOWER (units match r3.js tower ~96h)
# ==============================================================================
def build_race_tower(sign_img_path, loc=(0, 0, 0)):
    root = bpy.data.objects.new("RaceTower", None)
    bpy.context.collection.objects.link(root)
    root.location = loc

    steel_m = make_mat("TowerSteel", (0.20, 0.24, 0.29, 1.0), metallic=0.72, roughness=0.36)
    alu_m = make_mat("TowerAlu", (0.80, 0.84, 0.88, 1.0), metallic=0.80, roughness=0.28)
    white_m = make_mat("TowerWhite", (0.93, 0.95, 0.97, 1.0), metallic=0.06, roughness=0.34)
    glass_m = make_mat("TowerGlass", (0.06, 0.14, 0.22, 1.0), metallic=0.72, roughness=0.10)
    red_m = make_mat("TowerRedAccent", (0.88, 0.18, 0.14, 1.0), metallic=0.15, roughness=0.32)
    cyan_m = make_mat("TowerLedCyan", (0.14, 0.88, 1.0, 1.0), roughness=0.18,
                      emission=(0.14, 0.88, 1.0), emission_strength=1.0)
    amber_m = make_mat("TowerLedAmber", (1.0, 0.72, 0.16, 1.0), roughness=0.18,
                       emission=(1.0, 0.70, 0.14), emission_strength=1.0)
    sign_m = make_mat("TowerSignMat", image_path=sign_img_path, roughness=0.30, metallic=0.06,
                      emissive_image=True, emission_strength=0.42)

    # Heavy concrete footings & 4 steel corner I-beam legs + X-bracing (z = -2 .. 40)
    s = 16.5
    for sx in (-s, s):
        for sy in (-s, s):
            add_box(f"Footing_{sx}_{sy}", (5.6, 5.6, 4.5), (sx, sy, 0.25), steel_m, root, bevel=0.3)
            add_box(f"Leg_{sx}_{sy}", (2.4, 2.4, 42.0), (sx, sy, 21.0), steel_m, root)
    # Two-tier X-bracing on all 4 sides + mid crossbeams
    for lv, (z0, z1) in enumerate([(2.0, 21.0), (21.0, 39.5)]):
        for sx in (-s, s):
            add_strut(f"BrX1_{lv}_{sx}", (sx, -s, z0), (sx, s, z1), 0.75, alu_m, root)
            add_strut(f"BrX2_{lv}_{sx}", (sx, s, z0), (sx, -s, z1), 0.75, alu_m, root)
        for sy in (-s, s):
            add_strut(f"BrY1_{lv}_{sy}", (-s, sy, z0), (s, sy, z1), 0.75, alu_m, root)
            add_strut(f"BrY2_{lv}_{sy}", (s, sy, z0), (-s, sy, z1), 0.75, alu_m, root)
        # Horizontal girth beams
        for side in (-s, s):
            add_strut(f"GirthX_{lv}_{side}", (-s, side, z1), (s, side, z1), 0.85, steel_m, root)
            add_strut(f"GirthY_{lv}_{side}", (side, -s, z1), (side, s, z1), 0.85, steel_m, root)

    # Cantilevered observation catwalk platform at z = 40 + perimeter safety railings
    add_box("CatwalkDeck", (46.0, 46.0, 3.0), (0, 0, 40.5), steel_m, root, bevel=0.3)
    add_box("CatwalkTrim", (46.6, 46.6, 0.9), (0, 0, 41.6), red_m, root)
    rs = 22.2
    for z_r in (44.0, 46.8):
        for side in (-rs, rs):
            add_strut(f"RailX_{z_r}_{side}", (-rs, side, z_r), (rs, side, z_r), 0.35, alu_m, root)
            add_strut(f"RailY_{z_r}_{side}", (side, -rs, z_r), (side, rs, z_r), 0.35, alu_m, root)
    for side in (-rs, rs):
        for p in (-rs, -11.0, 0.0, 11.0, rs):
            add_cyl(f"RPostX_{side}_{p}", 0.32, 0.32, 5.2, 6, (p, side, 44.4), alu_m, root)
            add_cyl(f"RPostY_{side}_{p}", 0.32, 0.32, 5.2, 6, (side, p, 44.4), alu_m, root)

    # Enclosed steward & race timing booth (z = 42 .. 66)
    add_box("BoothLower", (34.0, 34.0, 7.0), (0, 0, 45.5), white_m, root, bevel=0.4)
    # Wraparound tinted panoramic observation glass (z = 49 .. 59)
    add_box("BoothGlass", (35.2, 35.2, 10.5), (0, 0, 54.0), glass_m, root, bevel=0.25)
    for sx in (-17.6, 17.6):
        for sy in (-17.6, 17.6):
            add_box(f"GlassMullion_{sx}_{sy}", (1.6, 1.6, 11.2), (sx, sy, 54.0), steel_m, root)
    # Upper fascia header box (z = 59 .. 70) carrying RACE CONTROL signage!
    add_box("BoothHeader", (38.0, 38.0, 11.0), (0, 0, 64.5), steel_m, root, bevel=0.4)
    add_box("RoofSlab", (47.0, 47.0, 2.6), (0, 0, 71.0), white_m, root, bevel=0.5)
    add_box("RoofGlowCyan", (47.4, 47.4, 0.8), (0, 0, 70.0), cyan_m, root)

    # Crisp UV-mapped RACE CONTROL banners on BOTH primary visible faces (+X water side & -Y/+Y approach sides!)
    bhw, bhh, bcz = 17.5, 4.9, 64.5
    # +X face (viewer left = -Y, viewer right = +Y)
    add_uv_quad("TowerSign_PosX", (19.15, -bhw, bcz - bhh), (19.15, bhw, bcz - bhh),
                (19.15, bhw, bcz + bhh), (19.15, -bhw, bcz + bhh), sign_m, root)
    # -Y face (Three.js +Z, viewer left = -X, viewer right = +X)
    add_uv_quad("TowerSign_NegY", (-bhw, -19.15, bcz - bhh), (bhw, -19.15, bcz - bhh),
                (bhw, -19.15, bcz + bhh), (-bhw, -19.15, bcz + bhh), sign_m, root)
    # +Y face (Three.js -Z, viewer left = +X, viewer right = -X)
    add_uv_quad("TowerSign_PosY", (bhw, 19.15, bcz - bhh), (-bhw, 19.15, bcz - bhh),
                (-bhw, 19.15, bcz + bhh), (bhw, 19.15, bcz + bhh), sign_m, root)

    # Rooftop telemetry mast, rotating-style radar bar, sat dish & amber warning strobes
    add_cyl("CommsMast", 1.1, 0.65, 24.0, 10, (0, 0, 84.0), alu_m, root)
    add_box("RadarBar", (14.0, 1.6, 1.4), (0, 0, 83.5), white_m, root, bevel=0.25)
    add_sphere("MastStrobe", 1.6, 10, 8, (0, 0, 96.5), amber_m, root)
    for sx in (-16.0, 16.0):
        add_box(f"RoofLight_{sx}", (3.2, 2.2, 2.0), (sx, -18.0, 73.2), amber_m, root)

    return root


# ==============================================================================
# 2. CLASSIC TAPERED COASTAL LIGHTHOUSE (units match r3.js light ~102h)
# ==============================================================================
def build_lighthouse(loc=(0, 0, 0)):
    root = bpy.data.objects.new("Lighthouse", None)
    bpy.context.collection.objects.link(root)
    root.location = loc

    stone_m = make_mat("LhStoneBase", (0.50, 0.52, 0.54, 1.0), metallic=0.05, roughness=0.82)
    white_m = make_mat("LhWhitewash", (0.94, 0.95, 0.94, 1.0), metallic=0.04, roughness=0.58)
    red_m = make_mat("LhCrimson", (0.84, 0.14, 0.12, 1.0), metallic=0.12, roughness=0.38)
    iron_m = make_mat("LhDarkIron", (0.12, 0.15, 0.18, 1.0), metallic=0.72, roughness=0.38)
    glass_m = make_mat("LhLanternGlass", (0.72, 0.88, 0.94, 1.0), metallic=0.35, roughness=0.08)
    beacon_m = make_mat("LhFresnelBeacon", (1.0, 0.88, 0.52, 1.0), roughness=0.10,
                        emission=(1.0, 0.84, 0.42), emission_strength=1.0)
    gold_m = make_mat("LhCopperGold", (0.86, 0.66, 0.24, 1.0), metallic=0.88, roughness=0.22)

    # Heavy octagonal stone foundation plinth extending below ground (z = -4 .. 10)
    add_cyl("StonePlinth", 16.5, 14.5, 14.0, 8, (0, 0, 3.0), stone_m, root, smooth=False)
    add_cyl("PlinthCap", 15.0, 14.2, 2.0, 12, (0, 0, 10.5), iron_m, root)

    # Tapered lighthouse masonry shaft with two proud crimson daymark bands (z = 10 .. 72)
    add_cyl("ShaftWhite", 13.4, 8.6, 62.0, 16, (0, 0, 41.0), white_m, root)
    add_cyl("RedBandLow", 12.65, 11.75, 11.0, 16, (0, 0, 29.5), red_m, root)
    add_cyl("RedBandHigh", 10.75, 9.90, 11.0, 16, (0, 0, 54.0), red_m, root)

    # Recessed arched entryway portico + vertical porthole windows
    add_box("DoorFrame", (4.5, 7.6, 11.5), (12.8, 0, 15.5), white_m, root, bevel=0.4)
    add_box("DoorLeaf", (1.2, 5.2, 9.2), (14.8, 0, 14.6), iron_m, root)
    for wz, wr in [(21.0, 12.4), (42.0, 10.8), (64.0, 9.1)]:
        for ang in (0, math.pi * 0.5, math.pi, math.pi * 1.5):
            wx, wy = math.cos(ang) * wr, math.sin(ang) * wr
            add_box(f"Win_{wz}_{ang:.1f}", (2.2, 2.2, 3.6), (wx, wy, wz), iron_m, root, rot=(0, 0, ang))

    # Cantilevered iron gallery deck (z = 72 .. 75) + corbel brackets + circular railing
    add_cyl("GalleryCorbel", 8.8, 13.8, 3.6, 16, (0, 0, 71.2), iron_m, root)
    add_cyl("GalleryDeck", 14.2, 14.2, 2.2, 16, (0, 0, 74.0), iron_m, root)
    add_torus("GalleryRailTop", 13.5, 0.35, 18, 6, (0, 0, 78.6), iron_m, root)
    add_torus("GalleryRailMid", 13.5, 0.25, 18, 6, (0, 0, 76.6), iron_m, root)
    for i in range(12):
        a = (i / 12) * 2.0 * math.pi
        add_cyl(f"GalPost_{i}", 0.28, 0.28, 4.2, 6, (math.cos(a) * 13.5, math.sin(a) * 13.5, 76.8), iron_m, root)

    # Glowing Fresnel Lantern Room (z = 75 .. 86) + dark iron glazing bars
    add_cyl("LanternBase", 8.4, 8.4, 2.8, 12, (0, 0, 76.2), red_m, root)
    add_cyl("BeaconCore", 5.8, 5.8, 8.6, 12, (0, 0, 81.8), beacon_m, root)
    add_cyl("LanternRingTop", 8.6, 8.6, 1.4, 12, (0, 0, 86.2), iron_m, root)
    for i in range(8):
        a = (i / 8) * 2.0 * math.pi
        add_cyl(f"Mullion_{i}", 0.36, 0.36, 9.2, 6, (math.cos(a) * 7.6, math.sin(a) * 7.6, 81.8), iron_m, root)

    # Crimson conical cupola dome + gilded weather finial & lightning rod
    add_cyl("CupolaRoof", 9.6, 1.2, 10.5, 14, (0, 0, 92.0), red_m, root)
    add_sphere("FinialBall", 1.5, 10, 8, (0, 0, 98.0), gold_m, root)
    add_cyl("LightningSpire", 0.35, 0.12, 6.5, 8, (0, 0, 102.0), gold_m, root)

    return root


# ==============================================================================
# 3. SOLMAR PIER CLUB COASTAL PAVILION (sits on pier deck at (L-22, 18.5, 0))
# ==============================================================================
def build_pier_pavilion(sign_img_path, loc=(0, 0, 0)):
    root = bpy.data.objects.new("PierPavilion", None)
    bpy.context.collection.objects.link(root)
    root.location = loc

    wood_m = make_mat("PierTeak", (0.50, 0.34, 0.20, 1.0), metallic=0.04, roughness=0.64)
    plaster_m = make_mat("PierPlasterCream", (0.94, 0.91, 0.84, 1.0), metallic=0.02, roughness=0.62)
    teal_m = make_mat("PierOceanTeal", (0.07, 0.42, 0.52, 1.0), metallic=0.08, roughness=0.36)
    coral_m = make_mat("PierTerracottaRoof", (0.84, 0.32, 0.22, 1.0), metallic=0.06, roughness=0.46)
    glass_m = make_mat("PierLoungeGlass", (0.14, 0.26, 0.34, 1.0), metallic=0.58, roughness=0.14)
    warm_m = make_mat("PierWarmLantern", (1.0, 0.86, 0.56, 1.0), roughness=0.18,
                      emission=(1.0, 0.84, 0.52), emission_strength=0.95)
    sign_m = make_mat("PierClubSignMat", image_path=sign_img_path, roughness=0.32, metallic=0.06,
                      emissive_image=True, emission_strength=0.40)

    # Raised wraparound teak promenade plinth (40 x 34 x 2.0)
    add_box("PavPlinth", (40.0, 34.0, 2.0), (0, 0, 1.0), wood_m, root, bevel=0.25)

    # Coastal resort lounge core (30 x 24 x 15) w/ ocean-teal wainscoting & backlit windows
    add_box("WallLower", (30.0, 24.0, 6.2), (0, 0, 5.1), teal_m, root, bevel=0.2)
    add_box("WallUpper", (29.4, 23.4, 9.2), (0, 0, 12.8), plaster_m, root, bevel=0.2)
    # Warm glowing lounge window band around all 4 sides
    add_box("WindowBandX", (30.2, 18.0, 5.2), (0, 0, 11.4), glass_m, root)
    add_box("WindowBandY", (24.0, 24.2, 5.2), (0, 0, 11.4), glass_m, root)
    add_box("InnerGlow", (28.0, 22.0, 3.6), (0, 0, 11.4), warm_m, root)

    # Perimeter timber veranda colonnade posts + warm hanging porch globes
    for sx in (-18.2, -6.0, 6.0, 18.2):
        for sy in (-15.2, 15.2):
            add_cyl(f"Col_{sx}_{sy}", 0.9, 1.05, 16.5, 8, (sx, sy, 10.2), plaster_m, root)
    for sy in (-5.0, 5.0):
        add_cyl(f"ColEnd_{sy}", 0.9, 1.05, 16.5, 8, (18.2, sy, 10.2), plaster_m, root)
    for sx in (-12.0, 0.0, 12.0):
        for sy in (-14.6, 14.6):
            add_sphere(f"PorchGlobe_{sx}_{sy}", 1.15, 8, 6, (sx, sy, 16.0), warm_m, root)

    # Overhanging tropical fascia band + tiered terracotta hip roof + clerestory skylight cupola
    add_box("EaveFascia", (42.5, 36.5, 2.4), (0, 0, 18.6), plaster_m, root, bevel=0.3)

    # Custom hipped lower roof frustum (bmesh)
    rmesh = bpy.data.meshes.new("PavHipRoof")
    bm = bmesh.new()
    b0 = [bm.verts.new(p) for p in [(-22.5, -19.5, 19.6), (22.5, -19.5, 19.6), (22.5, 19.5, 19.6), (-22.5, 19.5, 19.6)]]
    b1 = [bm.verts.new(p) for p in [(-11.0, -8.5, 28.5), (11.0, -8.5, 28.5), (11.0, 8.5, 28.5), (-11.0, 8.5, 28.5)]]
    for i in range(4):
        ni = (i + 1) % 4
        bm.faces.new((b0[i], b0[ni], b1[ni], b1[i]))
    bm.faces.new(b1)
    bm.normal_update()
    bm.to_mesh(rmesh)
    bm.free()
    link_obj("PavHipRoof", rmesh, coral_m, root)

    # Clerestory glowing lantern band + upper monitor roof cap
    add_box("ClerestoryGlow", (19.5, 14.5, 3.0), (0, 0, 29.8), warm_m, root)
    umesh = bpy.data.meshes.new("PavUpperRoof")
    bm2 = bmesh.new()
    u0 = [bm2.verts.new(p) for p in [(-12.2, -9.6, 31.2), (12.2, -9.6, 31.2), (12.2, 9.6, 31.2), (-12.2, 9.6, 31.2)]]
    peak = bm2.verts.new((0, 0, 36.4))
    for i in range(4):
        bm2.faces.new((u0[i], u0[(i + 1) % 4], peak))
    bm2.normal_update()
    bm2.to_mesh(umesh)
    bm2.free()
    link_obj("PavUpperRoof", umesh, coral_m, root)

    # Crisp SOLMAR PIER CLUB fascia signboards mounted cleanly on the eave fascia on BOTH sides (-Y / +Y) AND seaward end (+X)!
    shw, shh, scz = 11.4, 3.8, 19.0
    # -Y side (Three.js +Z, facing south side of pier)
    add_box("SignBoxNegY", (shw * 2 + 1.0, 1.0, shh * 2 + 0.8), (0, -19.2, scz), teal_m, root, bevel=0.2)
    add_uv_quad("SignPier_NegY", (-shw, -19.76, scz - shh), (shw, -19.76, scz - shh),
                (shw, -19.76, scz + shh), (-shw, -19.76, scz + shh), sign_m, root)
    # +Y side (Three.js -Z, facing north side of pier)
    add_box("SignBoxPosY", (shw * 2 + 1.0, 1.0, shh * 2 + 0.8), (0, 19.2, scz), teal_m, root, bevel=0.2)
    add_uv_quad("SignPier_PosY", (shw, 19.76, scz - shh), (-shw, 19.76, scz - shh),
                (-shw, 19.76, scz + shh), (shw, 19.76, scz + shh), sign_m, root)
    # +X seaward face (viewer left = -Y, viewer right = +Y)
    add_box("SignBoxPosX", (1.0, shw * 2 + 1.0, shh * 2 + 0.8), (22.2, 0, scz), teal_m, root, bevel=0.2)
    add_uv_quad("SignPier_PosX", (22.76, -shw, scz - shh), (22.76, shw, scz - shh),
                (22.76, shw, scz + shh), (22.76, -shw, scz + shh), sign_m, root)

    return root


# ==============================================================================
# 4. FLOATING MOTORSPORT START-BAND GATE PYLON (replaces plain cylinder poles)
# ==============================================================================
def build_start_pylon(loc=(0, 0, 0)):
    root = bpy.data.objects.new("StartPylon", None)
    bpy.context.collection.objects.link(root)
    root.location = loc

    rubber_m = make_mat("PylonRubber", (0.09, 0.11, 0.13, 1.0), metallic=0.10, roughness=0.62)
    red_m = make_mat("PylonRed", (0.90, 0.16, 0.12, 1.0), metallic=0.22, roughness=0.24)
    white_m = make_mat("PylonWhite", (0.96, 0.97, 0.98, 1.0), metallic=0.08, roughness=0.26)
    chrome_m = make_mat("PylonChrome", (0.86, 0.90, 0.94, 1.0), metallic=0.92, roughness=0.14)
    green_m = make_mat("PylonLedGreen", (0.14, 0.96, 0.56, 1.0), roughness=0.15,
                       emission=(0.12, 0.96, 0.52), emission_strength=1.0)
    amber_m = make_mat("PylonStrobe", (1.0, 0.78, 0.16, 1.0), roughness=0.15,
                       emission=(1.0, 0.76, 0.14), emission_strength=1.0)

    # Wide inflatable black stabilizer donut base sitting snugly in water (z = -2 .. 2.8)
    add_torus("FloatRing", 4.6, 2.0, 16, 10, (0, 0, 0.4), rubber_m, root)
    add_cyl("FloatCore", 4.4, 4.0, 3.8, 14, (0, 0, 0.8), rubber_m, root)
    # Tapered glossy race pylon body with crisp white racing stripe & chrome tensioner ring
    add_cyl("PylonLower", 3.6, 3.1, 6.2, 14, (0, 0, 5.4), red_m, root)
    add_cyl("PylonBand", 3.25, 3.05, 3.6, 14, (0, 0, 10.2), white_m, root)
    add_cyl("PylonUpper", 3.0, 2.2, 5.2, 14, (0, 0, 14.5), red_m, root)
    add_torus("BandCollar", 3.28, 0.35, 14, 6, (0, 0, 6.2), chrome_m, root)
    # Glowing emerald start-gate optical laser eye protruding cleanly on both sides + amber top strobe
    add_box("SensorBar", (2.4, 7.0, 2.0), (0, 0, 10.2), green_m, root, bevel=0.25)
    add_sphere("TopStrobe", 1.5, 10, 8, (0, 0, 17.6), amber_m, root)
    add_cyl("WhipAnt", 0.22, 0.10, 6.0, 6, (0, 0, 21.2), chrome_m, root)

    return root


# ==============================================================================
# 5 & 6. PRO INFLATABLE MOTORSPORT TURN BUOYS (Red Left-Turn & Yellow Right-Turn)
# ==============================================================================
def build_turn_buoy(is_yellow=False, loc=(0, 0, 0)):
    tag = "Yel" if is_yellow else "Red"
    root = bpy.data.objects.new(f"TurnBuoy_{tag}", None)
    bpy.context.collection.objects.link(root)
    root.location = loc

    main_col = (0.98, 0.78, 0.10, 1.0) if is_yellow else (0.94, 0.18, 0.14, 1.0)
    main_m = make_mat(f"BuoyBody_{tag}", main_col, metallic=0.14, roughness=0.22)
    rubber_m = make_mat(f"BuoyBase_{tag}", (0.10, 0.12, 0.15, 1.0), metallic=0.08, roughness=0.68)
    white_m = make_mat(f"BuoyBand_{tag}", (0.97, 0.98, 0.99, 1.0), metallic=0.08, roughness=0.22,
                       emission=(0.92, 0.96, 1.0), emission_strength=0.18)
    strobe_col = (1.0, 0.88, 0.32) if is_yellow else (1.0, 0.40, 0.30)
    strobe_m = make_mat(f"BuoyStrobe_{tag}", (*strobe_col, 1.0), roughness=0.12,
                        emission=strobe_col, emission_strength=1.0)

    # Heavy submerged anchor base + ribbed inflatable float donut (z = -3 .. 4.5)
    add_cyl("AnchorSkirt", 11.4, 12.2, 6.2, 16, (0, 0, -0.2), rubber_m, root)
    add_torus("FloatCollar", 10.6, 2.8, 16, 10, (0, 0, 3.2), main_m, root)
    # Sculpted tapered inflatable motorsport race pylon (z = 4 .. 34)
    add_cyl("BodyLower", 11.0, 10.4, 10.0, 16, (0, 0, 9.2), main_m, root)
    add_cyl("WhiteBand", 10.7, 10.2, 6.5, 16, (0, 0, 17.2), white_m, root)
    add_cyl("BodyUpper", 10.1, 8.2, 11.5, 16, (0, 0, 26.0), main_m, root)
    # Ribbed grip collar + rounded nose dome + bright top solar strobe beacon
    add_torus("MidRib", 10.2, 0.7, 16, 6, (0, 0, 20.5), rubber_m, root)
    add_cyl("CapCone", 8.2, 2.4, 6.2, 16, (0, 0, 34.6), main_m, root)
    add_sphere("SolarStrobe", 2.2, 10, 8, (0, 0, 38.4), strobe_m, root)

    return root


# ==============================================================================
# CYCLES SHOWCASE RENDERER
# ==============================================================================
def main():
    tower_dir = os.path.join(RACE_ROOT, "race-tower")
    light_dir = os.path.join(RACE_ROOT, "lighthouse")
    pier_dir = os.path.join(RACE_ROOT, "pier-pavilion")
    pylon_dir = os.path.join(RACE_ROOT, "start-pylon")
    buoy_r_dir = os.path.join(RACE_ROOT, "turn-buoy-red")
    buoy_y_dir = os.path.join(RACE_ROOT, "turn-buoy-yel")

    tower_sign = os.path.join(tower_dir, "sign_tower.jpg")
    pier_sign = os.path.join(pier_dir, "sign_pier.jpg")

    clear_scene()
    export_model(build_race_tower(tower_sign), tower_dir)

    clear_scene()
    export_model(build_lighthouse(), light_dir)

    clear_scene()
    export_model(build_pier_pavilion(pier_sign), pier_dir)

    clear_scene()
    export_model(build_start_pylon(), pylon_dir)

    clear_scene()
    export_model(build_turn_buoy(is_yellow=False), buoy_r_dir)

    clear_scene()
    export_model(build_turn_buoy(is_yellow=True), buoy_y_dir)

    if os.environ.get("SKIP_CYCLES") != "1":
        clear_scene()
        scene = bpy.context.scene
        scene.render.engine = "CYCLES"
        scene.cycles.device = "CPU"
        scene.cycles.samples = 22
        scene.cycles.use_denoising = False
        scene.render.resolution_x = 1280
        scene.render.resolution_y = 720
        scene.render.filepath = PREVIEW_OUT
        scene.view_settings.view_transform = (
            "AgX" if "AgX" in [i.identifier for i in scene.view_settings.bl_rna.properties["view_transform"].enum_items]
            else "Filmic"
        )
        scene.view_settings.exposure = 0.15

        world = bpy.data.worlds.new("CoastalWorld")
        scene.world = world
        world.use_nodes = True
        bg = world.node_tree.nodes.get("Background")
        if bg:
            bg.inputs[0].default_value = (0.28, 0.52, 0.78, 1.0)
            bg.inputs[1].default_value = 0.85

        sun_d = bpy.data.lights.new("Sun", "SUN")
        sun_d.energy = 3.8
        sun_d.color = (1.0, 0.94, 0.84)
        sun_o = bpy.data.objects.new("Sun", sun_d)
        bpy.context.collection.objects.link(sun_o)
        sun_o.rotation_euler = (math.radians(52), math.radians(14), math.radians(-35))

        sand_m = make_mat("PrevSand", (0.82, 0.72, 0.54, 1.0), roughness=0.80)
        water_m = make_mat("PrevWater", (0.04, 0.38, 0.52, 1.0), metallic=0.1, roughness=0.07)
        add_box("PrevBeach", (220.0, 90.0, 2.0), (0, 35.0, -1.0), sand_m)
        add_box("PrevSea", (900.0, 900.0, 0.2), (0, 0, -0.5), water_m)

        # Showcase all 6 Pass 3 Race Landmarks cleanly facing the camera (-Y)!
        build_race_tower(tower_sign, loc=(-56.0, 28.0, 0.0))
        build_lighthouse(loc=(62.0, 32.0, 0.0))
        build_pier_pavilion(pier_sign, loc=(0.0, 12.0, 0.0))
        build_turn_buoy(is_yellow=False, loc=(-36.0, -42.0, 0.0))
        build_turn_buoy(is_yellow=True, loc=(34.0, -42.0, 0.0))
        build_start_pylon(loc=(-16.0, -56.0, 0.0))

        cam_d = bpy.data.cameras.new("PreviewCam")
        cam_d.lens = 28
        cam_d.clip_end = 1200.0
        cam_o = bpy.data.objects.new("PreviewCam", cam_d)
        bpy.context.collection.objects.link(cam_o)
        cam_o.location = (0.0, -150.0, 36.0)
        direction = Vector((0.0, 12.0, 34.0)) - cam_o.location
        cam_o.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        scene.camera = cam_o

        bpy.ops.render.render(write_still=True)

    for label, d in [
        ("models/race/race-tower", tower_dir),
        ("models/race/lighthouse", light_dir),
        ("models/race/pier-pavilion", pier_dir),
        ("models/race/start-pylon", pylon_dir),
        ("models/race/turn-buoy-red", buoy_r_dir),
        ("models/race/turn-buoy-yel", buoy_y_dir),
    ]:
        data = json.load(open(os.path.join(d, "model.json")))
        sz = sum(os.path.getsize(os.path.join(d, f)) for f in os.listdir(d))
        print(f"Exported {label}/ ({sz / 1024:.1f} KB, meshes={len(data['meshes'])}):", sorted(os.listdir(d)))
    print("Rendered Cycles preview:", PREVIEW_OUT)


if __name__ == "__main__":
    main()
