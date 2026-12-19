# HOLESHOT — Walkable 115ft Miami Superyacht Stern & Beach-Club Party Deck (Blender 4.x Headless)
# Builds exact walkable geometry for Haulover Sandbar so Hero & dancing cast stand flush with zero clipping:
#   - Hydraulic Teak Swim Platform: x in [-5.2, +5.2], z in [-7.6, -4.4], deck top y = 0.22
#   - Wide Teak Stern Stairs (3 steps): z in [-4.4, -2.6], y smoothly rises 0.22 -> 0.78
#   - Main Aft Beach-Club Party Deck: x in [-5.6, +5.6], z in [-2.6, +5.4], deck top y = 0.78
#   - Panoramic Smoked-Glass Saloon & Cantilevered Flybridge + Radar Arch + Transom LED Nameboard ("GOLD COAST 115 · MIAMI")
#   - Glowing Cyan/Magenta Underwater Stern LED Light Strips
#
# Run:
#   blender --background --python tools/build-party-yacht.py -- --out models/sandbar/party-yacht

import bpy
import bmesh
import math
import os
import sys
import json
import base64
import tempfile
import subprocess
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
out_dir = "models/sandbar/party-yacht"
if "--out" in argv:
    out_dir = argv[argv.index("--out") + 1]
out_dir = os.path.abspath(out_dir)
os.makedirs(out_dir, exist_ok=True)

# Clean scene
bpy.ops.wm.read_factory_settings(use_empty=True)

# ---------- Crisp Procedural PBR Texture Generators (via system python3 + PIL) ----------
tmp_tex = tempfile.mkdtemp(prefix="hs-yacht-tex-")
teak_jpg = os.path.join(tmp_tex, "teak.jpg")
sign_jpg = os.path.join(tmp_tex, "sign.jpg")

tex_py = r"""
import sys
from PIL import Image, ImageDraw, ImageFont

teak_path, sign_path = sys.argv[1], sys.argv[2]

w, h = 1024, 1024
im = Image.new("RGB", (w, h), (168, 122, 78))
dr = ImageDraw.Draw(im)
plank_w = 64
for i in range(w // plank_w):
    x0 = i * plank_w
    tone = 158 + ((i * 37) % 24) - 12
    r, g, b = min(255, tone + 16), min(255, int(tone * 0.76)), min(255, int(tone * 0.49))
    dr.rectangle([x0 + 3, 0, x0 + plank_w - 3, h], fill=(r, g, b))
    for s in range(6):
        gx = x0 + 6 + s * 9
        dr.line([(gx, 0), (gx, h)], fill=(max(0, r - 12), max(0, g - 10), max(0, b - 8)), width=1)
    dr.rectangle([x0, 0, x0 + 3, h], fill=(28, 24, 22))
    dr.rectangle([x0 + plank_w - 2, 0, x0 + plank_w, h], fill=(28, 24, 22))
    jy = ((i * 257 + 120) % 820) + 80
    dr.rectangle([x0 + 3, jy, x0 + plank_w - 3, jy + 3], fill=(32, 27, 24))
im.save(teak_path, "JPEG", quality=90, optimize=True)

sw, sh = 1024, 256
sim = Image.new("RGB", (sw, sh), (12, 24, 40))
sdr = ImageDraw.Draw(sim)
sdr.rectangle([10, 10, sw - 10, sh - 10], outline=(36, 224, 238), width=5)
sdr.rectangle([20, 20, sw - 20, sh - 20], outline=(255, 196, 62), width=2)
try:
    f_big = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 78)
    f_sub = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 34)
except Exception:
    f_big = ImageFont.load_default()
    f_sub = ImageFont.load_default()
t1 = "GOLD COAST 115"
b1 = sdr.textbbox((0, 0), t1, font=f_big)
sdr.text(((sw - (b1[2] - b1[0])) // 2, 44), t1, fill=(246, 252, 255), font=f_big)
t2 = "MIAMI BEACH · HAULOVER"
b2 = sdr.textbbox((0, 0), t2, font=f_sub)
sdr.text(((sw - (b2[2] - b2[0])) // 2, 152), t2, fill=(36, 224, 238), font=f_sub)
sim.save(sign_path, "JPEG", quality=92, optimize=True)
"""
subprocess.run(["python3", "-c", tex_py, teak_jpg, sign_jpg], check=True)

# ---------- Materials ----------
def make_mat(name, color, rough=0.35, metal=0.05, emit=None, emit_str=1.0, img_path=None):
    m = bpy.data.materials.new(name=name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    if img_path:
        tex = nt.nodes.new("ShaderNodeTexImage")
        tex.image = bpy.data.images.load(img_path)
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
        if emit:
            nt.links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
            bsdf.inputs["Emission Strength"].default_value = emit_str
    elif emit:
        bsdf.inputs["Emission Color"].default_value = (*emit, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emit_str
    return m

M_HULL_WHITE = make_mat("HullWhite", (0.95, 0.96, 0.98), rough=0.14, metal=0.08)
M_HULL_NAVY  = make_mat("HullNavy",  (0.05, 0.11, 0.21), rough=0.18, metal=0.18)
M_TEAK       = make_mat("TeakDeck",  (0.70, 0.50, 0.32), rough=0.58, metal=0.02, img_path=teak_jpg)
M_CHROME     = make_mat("Chrome",    (0.88, 0.91, 0.94), rough=0.12, metal=0.92)
M_GLASS      = make_mat("SaloonGlass", (0.04, 0.10, 0.16), rough=0.08, metal=0.35, emit=(0.18, 0.28, 0.34), emit_str=0.35)
M_SALOON_GLW = make_mat("SaloonWarm",  (0.95, 0.78, 0.52), rough=0.2, metal=0.0, emit=(1.0, 0.78, 0.45), emit_str=0.95)
M_CUSHION    = make_mat("CushionCream", (0.94, 0.93, 0.89), rough=0.72, metal=0.0)
M_TURQ_PIL   = make_mat("TurqPillow",   (0.10, 0.76, 0.80), rough=0.68, metal=0.0)
M_CORAL_PIL  = make_mat("CoralPillow",  (0.96, 0.30, 0.52), rough=0.68, metal=0.0)
M_MARBLE     = make_mat("BarMarble",    (0.92, 0.93, 0.94), rough=0.20, metal=0.05)
M_GOLD       = make_mat("BrushedGold",  (0.88, 0.70, 0.28), rough=0.22, metal=0.88)
M_LED_CYAN   = make_mat("LedCyan",      (0.14, 0.92, 0.98), rough=0.2, metal=0.0, emit=(0.14, 0.94, 1.0), emit_str=2.2)
M_LED_PINK   = make_mat("LedPink",      (1.0, 0.25, 0.62),  rough=0.2, metal=0.0, emit=(1.0, 0.26, 0.62), emit_str=2.0)
M_LED_WARM   = make_mat("LedWarm",      (1.0, 0.86, 0.56),  rough=0.2, metal=0.0, emit=(1.0, 0.84, 0.50), emit_str=1.8)
M_SIGN       = make_mat("TransomSign",  (1.0, 1.0, 1.0),    rough=0.25, metal=0.1, emit=(1.0, 1.0, 1.0), emit_str=0.85, img_path=sign_jpg)

# ---------- Geometry Helpers ----------
# Note: Blender Z-up -> glTF Y-up automatically on export!
# So in Blender:
#   X = beam (right/left, matches glTF X)
#   Y = forward/aft (glTF -Z = Blender +Y! Wait: glTF export maps Blender (X, Y, Z) -> glTF (X, Z, -Y)!)
# Let's define helper pt(gx, gy, gz) converting desired glTF (X, Y-up, Z) -> Blender (X, -Z, Y)!
def to_bl(gx, gy, gz):
    return (gx, -gz, gy)

def add_box(name, gx, gy, gz, sx, sy, sz, mat, rot_x=0.0, rot_y=0.0, rot_z=0.0, uv_tile=1.0):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=to_bl(gx, gy, gz))
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = (sx, sz, sy)
    bpy.ops.object.transform_apply(scale=True)
    obj.rotation_euler = (rot_x, rot_z, rot_y)
    obj.data.materials.append(mat)
    if uv_tile != 1.0 and obj.data.uv_layers:
        uv = obj.data.uv_layers.active.data
        for l in uv:
            l.uv = (l.uv[0] * uv_tile, l.uv[1] * uv_tile)
    return obj

def add_cyl(name, gx, gy, gz, rad, height, mat, segs=16, axis='Y'):
    bpy.ops.mesh.primitive_cylinder_add(vertices=segs, radius=rad, depth=height, location=to_bl(gx, gy, gz))
    obj = bpy.context.active_object
    obj.name = name
    if axis == 'X':
        obj.rotation_euler = (0, math.pi / 2, 0)
    elif axis == 'Z':
        obj.rotation_euler = (math.pi / 2, 0, 0)
    obj.data.materials.append(mat)
    return obj

def add_sculpted_hull():
    # Sweeping 115ft superyacht hull from transom (gz = -4.6) to sculpted bow (gz = +24.5)
    # Cross sections along gz: (gz, half_beam_top, half_beam_chine, top_y, bottom_y)
    sections = [
        (-4.6, 5.85, 5.20, 0.88, -1.55),
        (-2.0, 6.00, 5.35, 1.35, -1.65),
        ( 2.0, 6.15, 5.50, 1.75, -1.75),
        ( 6.5, 6.20, 5.55, 2.25, -1.80),
        (11.5, 5.85, 5.05, 2.55, -1.75),
        (16.5, 4.70, 3.85, 2.85, -1.60),
        (20.5, 2.85, 2.05, 3.10, -1.35),
        (23.2, 1.10, 0.55, 3.30, -0.95),
        (24.6, 0.14, 0.08, 3.45, -0.25),
    ]
    bm = bmesh.new()
    rings = []
    for gz, hb_t, hb_c, ty, by in sections:
        # 6-point symmetric hull profile (deck port -> chine port -> keel -> chine stbd -> deck stbd -> inner gunwale)
        pts_gl = [
            (-hb_t, ty, gz),
            (-hb_c, 0.05, gz),
            (-hb_c * 0.72, by, gz),
            ( hb_c * 0.72, by, gz),
            ( hb_c, 0.05, gz),
            ( hb_t, ty, gz),
        ]
        rings.append([bm.verts.new(to_bl(*p)) for p in pts_gl])
    for i in range(len(rings) - 1):
        r0, r1 = rings[i], rings[i + 1]
        for j in range(len(r0) - 1):
            bm.faces.new((r0[j], r0[j + 1], r1[j + 1], r1[j]))
        # Cap top deck forward of gz = 5.4 (foredeck roof)
        if sections[i][0] >= 5.0:
            bm.faces.new((r0[0], r1[0], r1[-1], r0[-1]))
    # Cap transom & bow
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("SuperyachtHull")
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new("SuperyachtHull", mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(M_HULL_WHITE)
    for p in mesh.polygons:
        p.use_smooth = True
    return obj

add_sculpted_hull()

# Metallic Navy Hull Accent Band along waterline & hull sides
for side in (-1, 1):
    add_box(f"NavyBand_{side}", side * 5.65, -0.35, 3.5, 0.35, 0.72, 16.5, M_HULL_NAVY)
    add_box(f"HullWindow_{side}", side * 5.95, 1.10, 9.5, 0.25, 0.56, 7.6, M_GLASS)

# ---------- 1. Walkable Hydraulic Teak Swim Platform (gz in [-7.6, -4.4], top y = 0.22) ----------
add_box("SwimPlatformHull", 0, -0.22, -6.0, 10.6, 0.80, 3.3, M_HULL_WHITE)
add_box("SwimPlatformTeak", 0, 0.19, -6.0, 10.4, 0.06, 3.2, M_TEAK, uv_tile=2.6)
# Chrome rub-rail around swim platform
add_box("SwimRailS", 0, 0.21, -7.62, 10.65, 0.09, 0.12, M_CHROME)
add_box("SwimRailW", -5.32, 0.21, -6.0, 0.12, 0.09, 3.35, M_CHROME)
add_box("SwimRailE",  5.32, 0.21, -6.0, 0.12, 0.09, 3.35, M_CHROME)

# Underwater Glowing Cyan & Hot-Pink Stern LED Strips (visible right through the shallow sandbar water!)
add_box("UnderLedCyanC",  0.0, -0.26, -7.65, 7.2, 0.14, 0.12, M_LED_CYAN)
add_box("UnderLedPinkL", -4.4, -0.26, -7.65, 1.6, 0.14, 0.12, M_LED_PINK)
add_box("UnderLedPinkR",  4.4, -0.26, -7.65, 1.6, 0.14, 0.12, M_LED_PINK)
add_box("UnderLedSideL", -5.45, -0.32, -3.5, 0.14, 0.14, 8.2, M_LED_CYAN)
add_box("UnderLedSideR",  5.45, -0.32, -3.5, 0.14, 0.14, 8.2, M_LED_CYAN)

# ---------- 2. Wide Teak Stern Stairs (gz in [-4.4, -2.6], y rises 0.22 -> 0.78) ----------
# 3 crisp wide teak stair treads spanning x in [-4.2, +4.2] with glowing LED step risers!
for idx, (sz, sy) in enumerate([(-4.1, 0.36), (-3.5, 0.52), (-2.9, 0.68)]):
    add_box(f"SternStepBase_{idx}", 0, sy - 0.18, sz, 8.6, 0.32, 0.62, M_HULL_WHITE)
    add_box(f"SternStepTeak_{idx}", 0, sy - 0.01, sz, 8.4, 0.04, 0.58, M_TEAK, uv_tile=1.8)
    add_box(f"SternStepLed_{idx}",  0, sy - 0.07, sz - 0.30, 8.1, 0.035, 0.03, M_LED_WARM)

# Flanking Transom Bulwarks & Illuminated Nameplate on Starboard/Port Aft Wings
for side in (-1, 1):
    add_box(f"AftWing_{side}", side * 5.05, 0.85, -3.6, 1.5, 1.35, 2.2, M_HULL_WHITE)
    add_box(f"AftWingCap_{side}", side * 5.05, 1.54, -3.6, 1.56, 0.08, 2.26, M_TEAK, uv_tile=0.8)

# ---------- 3. Main Walkable Aft Party Deck (gz in [-2.6, +5.4], top y = 0.78) ----------
add_box("AftDeckSub",  0, 0.36, 1.4, 11.4, 0.78, 8.2, M_HULL_WHITE)
add_box("AftDeckTeak", 0, 0.75, 1.4, 11.2, 0.06, 8.0, M_TEAK, uv_tile=4.0)

# Sculpted Side Bulwarks + Stainless Chrome Safety Handrails
for side in (-1, 1):
    add_box(f"DeckBulwark_{side}", side * 5.72, 1.18, 1.6, 0.36, 0.84, 8.4, M_HULL_WHITE)
    add_box(f"DeckRailTop_{side}", side * 5.72, 1.76, 1.6, 0.07, 0.07, 8.4, M_CHROME)
    for rz in (-2.2, 0.2, 2.6, 5.0):
        add_cyl(f"Stanchion_{side}_{rz}", side * 5.72, 1.68, rz, 0.025, 0.22, M_CHROME)

# ---------- 4. Luxury Aft VIP Sunpad Lounge (Starboard) & Champagne Bar (Port) ----------
# Starboard VIP Curved Lounge Sofa (x in [2.6, 5.3], z in [0.8, 4.6])
add_box("VipBaseS",   4.1, 1.02, 2.7, 2.4, 0.48, 3.8, M_HULL_WHITE)
add_box("VipCushS",   4.0, 1.32, 2.7, 2.2, 0.18, 3.6, M_CUSHION)
add_box("VipBackS",   5.1, 1.62, 2.7, 0.34, 0.62, 3.6, M_CUSHION)
add_box("VipTableS",  2.45, 1.08, 2.7, 0.85, 0.08, 1.9, M_TEAK, uv_tile=0.7)
add_cyl("VipTabLeg1", 2.45, 0.92, 2.1, 0.06, 0.32, M_CHROME)
add_cyl("VipTabLeg2", 2.45, 0.92, 3.3, 0.06, 0.32, M_CHROME)
# Vibrant Miami Throw Pillows
for pz, pm in [(1.5, M_TURQ_PIL), (2.7, M_CORAL_PIL), (3.9, M_TURQ_PIL)]:
    add_box(f"Pillow_{pz}", 4.78, 1.56, pz, 0.24, 0.36, 0.48, pm, rot_z=0.18)

# Port Marble Champagne Bar Counter (x in [-5.3, -3.2], z in [1.0, 4.6])
add_box("BarBody",   -4.35, 1.32, 2.8, 1.25, 1.08, 3.6, M_HULL_NAVY)
add_box("BarTop",    -4.25, 1.88, 2.8, 1.48, 0.09, 3.76, M_MARBLE)
add_box("BarLed",    -3.71, 1.81, 2.8, 0.05, 0.05, 3.55, M_LED_CYAN)
add_box("BarKick",   -3.72, 0.86, 2.8, 0.06, 0.14, 3.55, M_LED_WARM)
# Gold Champagne Ice Buckets & Chrome Bar Stools
for bz in (1.7, 2.8, 3.9):
    add_cyl(f"Bucket_{bz}", -4.25, 2.06, bz, 0.16, 0.28, M_GOLD)
    add_cyl(f"StoolBase_{bz}", -3.15, 0.80, bz, 0.22, 0.04, M_CHROME)
    add_cyl(f"StoolPost_{bz}", -3.15, 1.16, bz, 0.04, 0.70, M_CHROME)
    add_cyl(f"StoolSeat_{bz}", -3.15, 1.52, bz, 0.21, 0.09, M_TURQ_PIL)

# ---------- 5. Panoramic Glass Saloon Cabin, Flybridge Superstructure & Radar Arch ----------
# Main Deck Saloon (z in [5.4, 15.8], y in [0.78, 3.85])
add_box("SaloonCore",      0, 2.32, 10.6, 9.6, 3.05, 10.2, M_HULL_WHITE)
add_box("SaloonGlassAft",  0, 2.34,  5.45, 7.6, 2.45, 0.16, M_GLASS)
add_box("SaloonWarmGlow",  0, 2.34,  5.68, 6.8, 2.15, 0.10, M_SALOON_GLW)
# Chrome sliding door mullions
for mx in (-3.6, -1.8, 0.0, 1.8, 3.6):
    add_box(f"Mullion_{mx}", mx, 2.34, 5.42, 0.09, 2.52, 0.20, M_CHROME)

# Cantilevered Aft Overhang Roof (sheltering rear half of party deck) + Warm Recessed Ceiling Strip Lights
add_box("OverhangDeck", 0, 3.96, 7.6, 10.6, 0.34, 13.6, M_HULL_WHITE)
add_box("OverhangTrim", 0, 3.82, 0.78, 10.7, 0.12, 0.14, M_LED_CYAN)
for lx in (-3.2, 0.0, 3.2):
    add_box(f"CeilLed_{lx}", lx, 3.78, 3.2, 0.22, 0.04, 3.8, M_LED_WARM)

# Sweeping Support Pillars (port & starboard far outside walk path, x = +-5.15, z = 1.2)
for side in (-1, 1):
    add_box(f"RoofPillar_{side}", side * 5.25, 2.40, 1.4, 0.42, 3.10, 0.95, M_HULL_WHITE, rot_x=0.14)

# Illuminated "GOLD COAST 115 · MIAMI" Nameboard mounted proudly on the aft overhang fascia!
add_box("TransomSignBack", 0, 4.18, 0.78, 5.1, 0.90, 0.14, M_HULL_NAVY)
bpy.ops.mesh.primitive_plane_add(size=1.0, location=to_bl(0, 4.18, 0.64))
sign_obj = bpy.context.active_object
sign_obj.name = "TransomSignFace"
sign_obj.scale = (4.85, 0.82, 1.0)
bpy.ops.object.transform_apply(scale=True)
# Blender XYZ Euler: Rx(+90) maps Y->+Z (glTF +Y up) and Z->-Y; then Rz(180) flips X->-X (viewer right) and -Y->+Y (glTF -Z South)!
sign_obj.rotation_euler = (math.pi / 2, 0, math.pi)
M_SIGN.use_backface_culling = False
sign_obj.data.materials.append(M_SIGN)

# Upper Flybridge Helm & Sweeping Radar Arch (solidly anchored onto Flybridge deck y = 4.13 -> 6.55)
add_box("FlyBridgeWindshield", 0, 4.72, 13.4, 7.6, 1.18, 3.8, M_GLASS, rot_x=0.22)
add_box("FlyBridgeLounge",     0, 4.46,  6.4, 8.8, 0.96, 9.2, M_HULL_WHITE)
add_box("FlyBridgeRail",       0, 5.05,  1.6, 9.6, 0.08, 0.08, M_CHROME)
# Radar Arch Wings & Roof Hardtop (firmly rooted inside FlyBridgeLounge at y = 4.25!)
for side in (-1, 1):
    add_box(f"ArchLeg_{side}", side * 3.85, 5.38, 7.4, 0.58, 2.55, 1.65, M_HULL_WHITE, rot_x=-0.16)
    add_box(f"ArchLed_{side}", side * 3.54, 5.42, 6.6, 0.09, 1.95, 0.12, M_LED_PINK, rot_x=-0.16)
add_box("Hardtop", 0, 6.58, 8.2, 8.8, 0.30, 6.6, M_HULL_WHITE)
add_box("HardtopGlow", 0, 6.44, 4.9, 8.5, 0.09, 0.10, M_LED_CYAN)
# Twin White Satcom Radar Domes & Mast
for side in (-1.4, 1.4):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=0.48, location=to_bl(side, 7.05, 8.6))
    bpy.context.active_object.data.materials.append(M_HULL_WHITE)
add_cyl("RadarMast", 0, 7.52, 9.3, 0.06, 1.8, M_CHROME)

# Foredeck Sunpad Cushion (visible in silhouette & wide shots)
add_box("ForeSunpad", 0, 2.86, 17.5, 4.2, 0.22, 4.2, M_CUSHION)

# Merge all mesh objects into ONE single multi-material mesh at world origin (cuts mobile draw calls from ~90 down to 15!)
bpy.ops.object.select_all(action="DESELECT")
mesh_objs = [o for o in bpy.data.objects if o.type == "MESH"]
for o in mesh_objs:
    o.select_set(True)
bpy.context.view_layer.objects.active = bpy.data.objects.get("SuperyachtHull", mesh_objs[0])
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
bpy.ops.object.join()
bpy.context.active_object.name = "GoldCoast115_PartyYacht"

# ---------- Export to GLB -> Quantize -> Game-Ready model.json + JPEGs ----------
raw_glb = os.path.join(tmp_tex, "party_yacht_raw.glb")
bpy.ops.export_scene.gltf(
    filepath=raw_glb,
    export_format="GLB",
    export_yup=True,
    export_apply=True,
    export_materials="EXPORT",
)

q_glb = os.path.join(tmp_tex, "party_yacht_q.glb")
subprocess.run(["npx", "-y", "@gltf-transform/cli@4.1.1", "quantize", raw_glb, q_glb], check=True)
gltf_dir = os.path.join(tmp_tex, "gltf_out")
os.makedirs(gltf_dir, exist_ok=True)
subprocess.run(["npx", "-y", "@gltf-transform/cli@4.1.1", "copy", q_glb, os.path.join(gltf_dir, "model.gltf")], check=True)

with open(os.path.join(gltf_dir, "model.gltf"), "r", encoding="utf-8") as f:
    g = json.load(f)

for b in g.get("buffers", []):
    bin_path = os.path.join(gltf_dir, b["uri"])
    with open(bin_path, "rb") as bf:
        b["uri"] = "data:application/octet-stream;base64," + base64.b64encode(bf.read()).decode("ascii")

for f_old in os.listdir(out_dir):
    try:
        os.remove(os.path.join(out_dir, f_old))
    except Exception:
        pass

for idx, im_entry in enumerate(g.get("images", [])):
    src_img = os.path.join(gltf_dir, im_entry["uri"])
    dst_jpg = os.path.join(out_dir, f"tex{idx}.jpg")
    subprocess.run([
        "python3", "-c",
        f'from PIL import Image; Image.open({src_img!r}).convert("RGB").save({dst_jpg!r}, "JPEG", quality=90, optimize=True)'
    ], check=True)
    im_entry["uri"] = f"tex{idx}.jpg"
    im_entry["mimeType"] = "image/jpeg"

with open(os.path.join(out_dir, "model.json"), "w", encoding="utf-8") as f:
    json.dump(g, f)

tris = sum(
    (g["accessors"][p["indices"]]["count"] if "indices" in p else g["accessors"][p["attributes"]["POSITION"]]["count"]) // 3
    for m in g.get("meshes", [])
    for p in m.get("primitives", [])
)
size_kb = sum(os.path.getsize(os.path.join(out_dir, fn)) for fn in os.listdir(out_dir)) / 1024
print(f"READY -> {out_dir}/ : {tris:,} tris | {size_kb:.0f} KB")
