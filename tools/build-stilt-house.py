"""
HOLESHOT Next — Walkable 3D Historic Miami Stiltsville Stilt-House ("STILTSVILLE · BOYD'S OFFSHORE DECK")
Generates a clean, phone-optimized multi-material glTF mesh (<=18 draw calls, <400 KB) with EXACT walkable
multi-elevation coordinates for app/src/world/stiltsville.ts:

Coordinate contract (glTF right-handed Y-up; placed at world (0, 0, STILT_Z = 6.0)):
  - Water surface = y: 0.0 (turquoise seagrass flats seabed = y: -1.35)
  - Floating Timber Launch Dock:  local x in [-4.6, +4.6], local z in [-9.6, -5.8], top surface y = 0.24
  - Wide Timber Boarding Stairs:  local x in [-2.6, +2.6], local z in [-5.8, -3.4], smoothly rising y = 0.24 -> 1.45
  - Main Wraparound Sunset Porch: local x in [-7.4, +7.4], local z in [-3.4, +6.6], top surface y = 1.45
  - Stilt-House Cabin Core:       local x in [-4.2, +4.2], local z in [+1.2, +6.4], y in [1.45, 5.15]
    (Leaves spacious open South Sunset Deck z in [-3.4, +1.2] + wide East & West Breezeways!)
  - East Offshore Rum & Espresso Bar: local x in [+4.8, +6.8], local z in [-1.8, +2.6], top bar y = 2.52
  - Underwater Emerald/Turquoise Snook Lights mounted on front concrete/timber pilings at y = -0.32

Usage:
  blender --background --python tools/build-stilt-house.py -- models/stiltsville/stilt-house
"""
import bpy
import bmesh
import math
import os
import sys
import subprocess

argv = sys.argv
out_dir = argv[argv.index("--") + 1] if "--" in argv else "models/stiltsville/stilt-house"
os.makedirs(out_dir, exist_ok=True)
glb_tmp = os.path.join(out_dir, "_raw.glb")

# Reset scene cleanly
bpy.ops.wm.read_factory_settings(use_empty=True)


def to_bl(gx, gy, gz):
    """glTF (X right, Y up, Z forward/north) -> Blender (X right, Y -Z, Z up)."""
    return (gx, -gz, gy)


# Generate crisp weathered Miami pine deck planks & aqua Key West clapboard textures via system python3 PIL
deck_tex_path = os.path.join(out_dir, "_deck_pine.jpg")
siding_tex_path = os.path.join(out_dir, "_siding_aqua.jpg")
gen_py = f"""
from PIL import Image, ImageDraw
import random
random.seed(77)

# 1. Sun-bleached weathered Miami timber deck planks (512x512)
img = Image.new("RGB", (512, 512), (178, 146, 108))
dr = ImageDraw.Draw(img)
n_planks = 12
pw = 512 / n_planks
for i in range(n_planks):
    x0 = int(i * pw)
    x1 = int((i + 1) * pw)
    v = random.randint(-12, 12)
    base = (min(255, max(0, 182 + v)), min(255, max(0, 149 + v)), min(255, max(0, 110 + v)))
    dr.rectangle([x0, 0, x1 - 3, 511], fill=base)
    # Fine wood grain streaks
    for _ in range(28):
        gx = random.randint(x0 + 2, max(x0 + 2, x1 - 5))
        gcol = (max(0, base[0] - 18), max(0, base[1] - 16), max(0, base[2] - 14))
        dr.line([gx, 0, gx, 511], fill=gcol, width=1)
    # Plank seam
    dr.rectangle([x1 - 3, 0, x1 - 1, 511], fill=(74, 56, 38))
    # Cross butt joint
    jy = (i * 157 + 64) % 480 + 16
    dr.line([x0, jy, x1 - 3, jy], fill=(82, 62, 42), width=2)
img.save({deck_tex_path!r}, quality=88)

# 2. Historic Stiltsville pastel aqua clapboard siding (512x512)
img2 = Image.new("RGB", (512, 512), (146, 206, 204))
dr2 = ImageDraw.Draw(img2)
n_boards = 16
bh = 512 / n_boards
for i in range(n_boards):
    y0 = int(i * bh)
    y1 = int((i + 1) * bh)
    v = random.randint(-7, 7)
    col = (min(255, max(0, 154 + v)), min(255, max(0, 212 + v)), min(255, max(0, 210 + v)))
    dr2.rectangle([0, y0, 511, y1 - 3], fill=col)
    # Top sunlit lip
    dr2.line([0, y0, 511, y0], fill=(192, 236, 234), width=2)
    # Shadow lip under lap
    dr2.rectangle([0, y1 - 3, 511, y1 - 1], fill=(86, 136, 138))
img2.save({siding_tex_path!r}, quality=88)
"""
subprocess.run(["python3", "-c", gen_py], check=True)


def make_mat(name, base_col, rough=0.62, metal=0.0, emit_col=None, emit_str=0.0, tex_path=None):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    if tex_path and os.path.exists(tex_path):
        tex = nt.nodes.new("ShaderNodeTexImage")
        tex.image = bpy.data.images.load(tex_path)
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    else:
        bsdf.inputs["Base Color"].default_value = (*base_col, 1.0)
    if emit_col and emit_str > 0:
        bsdf.inputs["Emission Color"].default_value = (*emit_col, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emit_str
    return mat


M_DECK = make_mat("DeckPine", (0.72, 0.58, 0.42), rough=0.66, tex_path=deck_tex_path)
M_SIDING = make_mat("SidingAqua", (0.58, 0.82, 0.80), rough=0.58, tex_path=siding_tex_path)
M_TRIM_WHITE = make_mat("TrimWhite", (0.94, 0.93, 0.89), rough=0.48)
M_TIMBER_DARK = make_mat("TimberDark", (0.28, 0.20, 0.14), rough=0.80)
M_PILING = make_mat("ConcretePiling", (0.52, 0.50, 0.46), rough=0.88)
M_ROOF_METAL = make_mat("MetalRoof", (0.58, 0.65, 0.68), rough=0.34, metal=0.68)
M_SHUTTER = make_mat("ShutterCoral", (0.86, 0.36, 0.28), rough=0.52)
M_BAR_TOP = make_mat("BarMahogany", (0.34, 0.16, 0.09), rough=0.22, metal=0.05)
M_GLASS_WARM = make_mat("SaloonWindow", (0.14, 0.26, 0.32), rough=0.14, metal=0.22, emit_col=(1.0, 0.78, 0.42), emit_str=0.85)
M_LED_WARM = make_mat("BulbWarm", (1.0, 0.86, 0.52), rough=0.2, emit_col=(1.0, 0.84, 0.45), emit_str=2.6)
M_LED_TURQ = make_mat("SnookTurq", (0.08, 0.96, 0.82), rough=0.15, emit_col=(0.08, 1.0, 0.85), emit_str=3.2)
M_CHROME = make_mat("MarineChrome", (0.84, 0.88, 0.92), rough=0.18, metal=0.92)
M_CUSHION = make_mat("TurqCushion", (0.12, 0.74, 0.76), rough=0.72)
M_ORANGE = make_mat("BuoyOrange", (0.96, 0.38, 0.14), rough=0.42)

parts = []


def add_box(name, cx, cy, cz, w, h, d, mat, rot_x=0.0, rot_y=0.0, rot_z=0.0, uv_tile=1.0):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(w, d, h), verts=bm.verts)
    uv_layer = bm.loops.layers.uv.new("UVMap")
    for f in bm.faces:
        n = f.normal
        for lp in f.loops:
            co = lp.vert.co
            if abs(n.z) > 0.5:
                lp[uv_layer].uv = (co.x * 0.28 * uv_tile, co.y * 0.28 * uv_tile)
            elif abs(n.x) > 0.5:
                lp[uv_layer].uv = (co.y * 0.32 * uv_tile, co.z * 0.32 * uv_tile)
            else:
                lp[uv_layer].uv = (co.x * 0.32 * uv_tile, co.z * 0.32 * uv_tile)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = to_bl(cx, cy, cz)
    obj.rotation_euler = (rot_x, rot_z, rot_y)
    obj.data.materials.append(mat)
    parts.append(obj)
    return obj


def add_cyl(name, cx, cy, cz, r, h, mat, segs=12, rot_x=0.0, rot_y=0.0, rot_z=0.0):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs, radius1=r, radius2=r, depth=h)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = to_bl(cx, cy, cz)
    obj.rotation_euler = (rot_x, rot_z, rot_y)
    obj.data.materials.append(mat)
    for p in mesh.polygons:
        p.use_smooth = True
    parts.append(obj)
    return obj


# ---------- 1. Concrete & Timber Stiltsville Pilings (driven into seabed y = -2.2 up to deck y = 1.45) ----------
piling_xs = (-6.8, -3.4, 0.0, 3.4, 6.8)
piling_zs = (-3.0, 0.2, 3.4, 6.2)
for px in piling_xs:
    for pz in piling_zs:
        add_cyl(f"Pile_{px}_{pz}", px, -0.45, pz, 0.24, 3.55, M_PILING, segs=10)
        # Weathered barnacle waterline collar
        add_cyl(f"Collar_{px}_{pz}", px, -0.05, pz, 0.27, 0.34, M_TIMBER_DARK, segs=10)
# Cross-bracing timber beams under the stilt-house (iconic Stiltsville silhouette!)
for pz in (-3.0, 6.2):
    add_box(f"GirderZ_{pz}", 0.0, 1.12, pz, 14.2, 0.28, 0.26, M_TIMBER_DARK)
for px in (-6.8, -3.4, 3.4, 6.8):
    add_box(f"GirderX_{px}", px, 1.12, 1.6, 0.26, 0.28, 9.8, M_TIMBER_DARK)
# Diagonal storm cross-braces on South & East bays
for sx in (-5.1, 5.1):
    add_box(f"BraceS1_{sx}", sx, 0.35, -3.0, 3.6, 0.14, 0.14, M_TIMBER_DARK, rot_z=0.44)
    add_box(f"BraceS2_{sx}", sx, 0.35, -3.0, 3.6, 0.14, 0.14, M_TIMBER_DARK, rot_z=-0.44)

# Underwater Emerald/Turquoise Snook Lights along South pilings!
for sx in (-6.8, -3.4, 0.0, 3.4, 6.8):
    add_box(f"SnookLed_{sx}", sx, -0.28, -3.26, 0.42, 0.14, 0.12, M_LED_TURQ)

# ---------- 2. Floating Timber Launch Dock (local z in [-9.6, -5.8], top y = 0.24) ----------
add_box("FloatDockBase", 0.0, 0.02, -7.7, 9.4, 0.36, 3.9, M_TIMBER_DARK)
add_box("FloatDockPlanks", 0.0, 0.21, -7.7, 9.2, 0.06, 3.8, M_DECK, uv_tile=1.4)
# Mooring pilings & orange bumpers on floating dock corners
for fx in (-4.6, 4.6):
    for fz in (-9.5, -5.9):
        add_cyl(f"DockPile_{fx}_{fz}", fx, 0.1, fz, 0.20, 3.2, M_TIMBER_DARK, segs=10)
        add_cyl(f"DockCap_{fx}_{fz}", fx, 1.72, fz, 0.22, 0.08, M_TRIM_WHITE, segs=10)
        add_box(f"DockBumper_{fx}_{fz}", fx, 0.22, fz - 0.16 if fz < -7 else fz, 0.16, 0.26, 0.55, M_ORANGE)
# Chrome cleats along front dock edge
for cx in (-3.0, 0.0, 3.0):
    add_box(f"Cleat_{cx}", cx, 0.28, -9.45, 0.32, 0.07, 0.10, M_CHROME)

# ---------- 3. Wide Timber Boarding Stairs (local z in [-5.8, -3.4], rising y = 0.24 -> 1.45) ----------
# 6 crisp steps spanning x in [-2.6, +2.6] with warm brass riser strips & side handrails!
n_steps = 6
for i in range(n_steps):
    u = (i + 0.5) / n_steps
    sz = -5.8 + u * 2.4
    sy = 0.24 + ((i + 1) / n_steps) * (1.45 - 0.24)
    add_box(f"StairTread_{i}", 0.0, sy - 0.04, sz, 5.2, 0.08, 0.44, M_DECK, uv_tile=1.0)
    add_box(f"StairRiser_{i}", 0.0, sy - 0.13, sz - 0.20, 5.1, 0.14, 0.06, M_TIMBER_DARK)
    add_box(f"StairLed_{i}", 0.0, sy - 0.09, sz - 0.22, 4.6, 0.03, 0.03, M_LED_WARM)
# Stair stringers & handrails
for side in (-1, 1):
    add_box(f"Stringer_{side}", side * 2.66, 0.78, -4.6, 0.14, 0.26, 2.85, M_TIMBER_DARK, rot_x=0.46)
    add_box(f"StairRail_{side}", side * 2.66, 1.72, -4.6, 0.09, 0.09, 2.85, M_TRIM_WHITE, rot_x=0.46)
    add_box(f"StairPostBot_{side}", side * 2.66, 0.72, -5.8, 0.12, 0.98, 0.12, M_TRIM_WHITE)
    add_box(f"StairPostTop_{side}", side * 2.66, 1.92, -3.4, 0.12, 0.98, 0.12, M_TRIM_WHITE)

# ---------- 4. Main Wraparound Elevated Sunset Deck (local z in [-3.4, +6.6], top y = 1.45) ----------
add_box("MainDeckSub", 0.0, 1.28, 1.6, 15.0, 0.24, 10.2, M_TIMBER_DARK)
add_box("MainDeckPlanks", 0.0, 1.42, 1.6, 14.8, 0.06, 10.0, M_DECK, uv_tile=1.6)

# Perimeter white timber railing posts & top rails (leaving South stair entry x in [-2.6, +2.6] wide open!)
# South railing left & right segments
for sx in (-5.05, 5.05):
    add_box(f"RailTopS_{sx}", sx, 2.38, -3.35, 4.65, 0.09, 0.12, M_TRIM_WHITE)
    add_box(f"RailMidS_{sx}", sx, 1.94, -3.35, 4.65, 0.04, 0.04, M_CHROME)
    add_box(f"RailLowS_{sx}", sx, 1.68, -3.35, 4.65, 0.04, 0.04, M_CHROME)
# West & East side railings
for side in (-1, 1):
    add_box(f"RailTopSide_{side}", side * 7.35, 2.38, 1.6, 0.12, 0.09, 10.0, M_TRIM_WHITE)
    add_box(f"RailMidSide_{side}", side * 7.35, 1.94, 1.6, 0.04, 0.04, 10.0, M_CHROME)
    add_box(f"RailLowSide_{side}", side * 7.35, 1.68, 1.6, 0.04, 0.04, 10.0, M_CHROME)
# North back railing
add_box("RailTopN", 0.0, 2.38, 6.55, 14.8, 0.09, 0.12, M_TRIM_WHITE)
add_box("RailMidN", 0.0, 1.94, 6.55, 14.8, 0.04, 0.04, M_CHROME)
# Corner & mid porch posts (supporting roof overhang along South deck!)
for px in (-7.35, -4.6, 4.6, 7.35):
    add_box(f"PorchColS_{px}", px, 3.05, -3.32, 0.18, 3.22, 0.18, M_TRIM_WHITE)
for side in (-1, 1):
    for pz in (-0.4, 3.2, 6.52):
        add_box(f"PorchColSide_{side}_{pz}", side * 7.35, 3.05, pz, 0.18, 3.22, 0.18, M_TRIM_WHITE)

# ---------- 5. Historic Pastel-Aqua Stilt-House Cabin Core (x in [-4.2, +4.2], z in [+1.4, +6.2]) ----------
add_box("CabinBody", 0.0, 3.28, 3.8, 8.4, 3.65, 4.8, M_SIDING, uv_tile=1.4)
# Crisp white corner trims & base skirt
for side in (-1, 1):
    add_box(f"CabTrimS_{side}", side * 4.22, 3.28, 1.38, 0.14, 3.68, 0.14, M_TRIM_WHITE)
    add_box(f"CabTrimN_{side}", side * 4.22, 3.28, 6.22, 0.14, 3.68, 0.14, M_TRIM_WHITE)

# Panoramic Warm-Glowing Saloon Sliding Doors & Coral Hurricane Shutters facing South (-Z)
add_box("SaloonDoorFrame", 0.0, 2.82, 1.36, 3.4, 2.55, 0.12, M_TRIM_WHITE)
add_box("SaloonDoorGlass", 0.0, 2.82, 1.33, 3.1, 2.32, 0.08, M_GLASS_WARM)
add_box("SaloonMullion", 0.0, 2.82, 1.30, 0.08, 2.35, 0.10, M_TRIM_WHITE)

for wx in (-2.95, 2.95):
    add_box(f"WinFrame_{wx}", wx, 3.15, 1.36, 1.55, 1.35, 0.12, M_TRIM_WHITE)
    add_box(f"WinGlass_{wx}", wx, 3.15, 1.33, 1.32, 1.12, 0.08, M_GLASS_WARM)
    # Flanked open coral Key West hurricane shutters!
    add_box(f"ShutterL_{wx}", wx - 0.96, 3.15, 1.34, 0.36, 1.34, 0.07, M_SHUTTER)
    add_box(f"ShutterR_{wx}", wx + 0.96, 3.15, 1.34, 0.36, 1.34, 0.07, M_SHUTTER)

# Side cabin windows facing East & West decks
for side in (-1, 1):
    add_box(f"SideWinF_{side}", side * 4.23, 3.15, 3.8, 0.12, 1.35, 2.2, M_TRIM_WHITE)
    add_box(f"SideWinG_{side}", side * 4.25, 3.15, 3.8, 0.08, 1.12, 1.95, M_GLASS_WARM)

# ---------- 6. Iconic Stiltsville Galvanized Hip Roof, Shaded Porch Overhang & Cupola ----------
# Wide wraparound porch roof eaves + fascia beam
add_box("PorchFasciaS", 0.0, 4.68, -3.32, 15.2, 0.24, 0.20, M_TRIM_WHITE)
add_box("PorchFasciaN", 0.0, 4.68, 6.52, 15.2, 0.24, 0.20, M_TRIM_WHITE)
for side in (-1, 1):
    add_box(f"PorchFasciaSide_{side}", side * 7.38, 4.68, 1.6, 0.20, 0.24, 10.2, M_TRIM_WHITE)

# Sculpted 4-sided hip roof using clean bmesh pyramid frustum
bm_roof = bmesh.new()
# Bottom eave ring (y = 4.76)
b0 = bm_roof.verts.new(to_bl(-7.9, 4.76, -3.8))
b1 = bm_roof.verts.new(to_bl( 7.9, 4.76, -3.8))
b2 = bm_roof.verts.new(to_bl( 7.9, 4.76,  7.0))
b3 = bm_roof.verts.new(to_bl(-7.9, 4.76,  7.0))
# Upper ridge ring (y = 6.75)
t0 = bm_roof.verts.new(to_bl(-2.8, 6.75, 1.2))
t1 = bm_roof.verts.new(to_bl( 2.8, 6.75, 1.2))
t2 = bm_roof.verts.new(to_bl( 2.8, 6.75, 2.6))
t3 = bm_roof.verts.new(to_bl(-2.8, 6.75, 2.6))
bm_roof.faces.new((b0, b1, t1, t0))  # South slope
bm_roof.faces.new((b1, b2, t2, t1))  # East slope
bm_roof.faces.new((b2, b3, t3, t2))  # North slope
bm_roof.faces.new((b3, b0, t0, t3))  # West slope
bm_roof.faces.new((t0, t1, t2, t3))  # Top ridge cap
bm_roof.faces.new((b3, b2, b1, b0))  # Underside ceiling
bmesh.ops.recalc_face_normals(bm_roof, faces=bm_roof.faces)
roof_mesh = bpy.data.meshes.new("HipRoof")
bm_roof.to_mesh(roof_mesh)
bm_roof.free()
roof_obj = bpy.data.objects.new("HipRoof", roof_mesh)
bpy.context.collection.objects.link(roof_obj)
roof_obj.data.materials.append(M_ROOF_METAL)
parts.append(roof_obj)

# Clerestory beach cupola + glowing lantern beacon on roof crown (visible across Biscayne Bay while cruising!)
add_box("CupolaBase", 0.0, 7.18, 1.9, 2.8, 0.88, 1.6, M_TRIM_WHITE)
add_box("CupolaGlow", 0.0, 7.22, 1.9, 2.5, 0.56, 1.66, M_LED_WARM)
add_box("CupolaCap", 0.0, 7.72, 1.9, 3.3, 0.16, 2.0, M_ROOF_METAL)

# ---------- 7. East Offshore Rum & Cuban Espresso Bar + Overhead Edison String Lights ----------
# Mahogany tiki/rum bar along East porch (x in [+4.8, +6.8], z in [-1.8, +2.4])
add_box("OffBarBody", 6.0, 1.96, 0.3, 1.15, 1.02, 4.1, M_TIMBER_DARK)
add_box("OffBarTop", 5.85, 2.50, 0.3, 1.45, 0.08, 4.3, M_BAR_TOP)
add_box("OffBarLed", 5.26, 2.42, 0.3, 0.05, 0.05, 4.0, M_LED_WARM)
for sz in (-1.0, 0.3, 1.6):
    add_cyl(f"BarStoolB_{sz}", 4.75, 1.48, sz, 0.22, 0.05, M_CHROME, segs=10)
    add_cyl(f"BarStoolP_{sz}", 4.75, 1.82, sz, 0.04, 0.68, M_CHROME, segs=8)
    add_cyl(f"BarStoolS_{sz}", 4.75, 2.18, sz, 0.21, 0.09, M_CUSHION, segs=10)

# Warm glowing Edison cafe string lights strung across the entire South Sunset Porch!
for i in range(11):
    u = i / 10.0
    lx = -6.8 + u * 13.6
    sag = math.sin(u * math.pi) * 0.32
    add_cyl(f"BulbS_{i}", lx, 4.42 - sag, -3.22, 0.065, 0.12, M_LED_WARM, segs=8)
# West & East porch bulbs
for side in (-1, 1):
    for j in range(5):
        lz = -2.0 + j * 1.9
        add_cyl(f"BulbSide_{side}_{j}", side * 7.22, 4.38, lz, 0.06, 0.11, M_LED_WARM, segs=8)

# Merge all parts into ONE single multi-material mesh (keeps draw calls <= 15 on iPhone!)
bpy.ops.object.select_all(action="DESELECT")
for p in parts:
    p.select_set(True)
bpy.context.view_layer.objects.active = parts[0]
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
bpy.ops.object.join()
merged = bpy.context.active_object
merged.name = "StiltsvilleHouse"
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

tri_count = sum(len(poly.vertices) - 2 for poly in merged.data.polygons)
print(f"StiltsvilleHouse merged: {tri_count} tris, {len(merged.data.materials)} materials")

# Export clean glTF binary then quantize/pack via prep-model.mjs!
bpy.ops.export_scene.gltf(
    filepath=glb_tmp,
    export_format="GLB",
    export_texcoords=True,
    export_normals=True,
    export_materials="EXPORT",
    export_image_format="JPEG",
    export_jpeg_quality=85,
)

import json
import base64
import tempfile
import shutil

tmp_work = tempfile.mkdtemp(prefix="stilt_pack_")
try:
    q_glb = os.path.join(tmp_work, "q.glb")
    gltf_dir = os.path.join(tmp_work, "gltf")
    os.makedirs(gltf_dir, exist_ok=True)
    subprocess.run(["npx", "-y", "@gltf-transform/cli@4.1.1", "quantize", glb_tmp, q_glb], check=True)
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
finally:
    shutil.rmtree(tmp_work, ignore_errors=True)

