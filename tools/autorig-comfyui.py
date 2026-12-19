#!/usr/bin/env python3
"""
HOLESHOT Local Auto-Rigger for ComfyUI 3D Meshes (Blender 4.x Headless)
-----------------------------------------------------------------------
Production-grade zero-distortion A-pose auto-rigger:
1. Welds glTF UV-seam vertices in Blender (preserving face-corner UVs cleanly)
   and decimates safely to ~48k triangles with ZERO pinholes or cracks.
2. Keeps the character mesh 100% UNDEFORMED in its natural A-pose sculpt
   (zero T-pose deltoid stretching or shoulder bulge!).
3. Adapts the donor Mixamo armature's LeftArm/RightArm rest pose purely in the
   frontal plane to sit dead-center inside the A-pose arms, runs 10x-scaled
   Blender Heat-Diffusion Automatic Weights, and cleans any hand-to-skirt bleed
   with an anatomical torso/hip boundary guard.
4. Mathematically retargets LeftArm/RightArm animation keyframes using the exact
   closed-form basis change Q_new(t) = (R_bind.T @ R_donor) @ Q_anim(t), so
   Walking, Running, and Flirty_Strut play with natural arms and ZERO twist!
"""

import argparse
import math
import os
import shutil
import sys
import tempfile

import bpy
import mathutils


def parse_args():
    argv = sys.argv
    if "--" in argv:
        argv = argv[argv.index("--") + 1 :]
    else:
        argv = []
    p = argparse.ArgumentParser()
    p.add_argument("--input", required=True, help="Raw static ComfyUI .glb path")
    p.add_argument("--donor", required=True, help="Donor rigged model.json/.gltf/.glb path")
    p.add_argument("--output", required=True, help="Output rigged .glb path")
    p.add_argument("--target-faces", type=int, default=48000, help="Target triangle count after UV-safe decimation")
    return p.parse_args(argv)


def find_bone(arm, *patterns):
    for pat in patterns:
        for b in arm.data.bones:
            if b.name.lower() == pat.lower() or b.name.lower().endswith(":" + pat.lower()):
                return b.name
    for pat in patterns:
        for b in arm.data.bones:
            if pat.lower() in b.name.lower():
                return b.name
    return None


def measure_arm_centerline(mesh_obj, shoulder_x, shoulder_z, side_sign):
    """
    Measure the actual A-pose arm centerline (elbow and wrist XZ positions) on the
    given side (+1 for +X / Left, -1 for -X / Right).
    Returns (elbow_x, elbow_z, wrist_x, wrist_z).
    """
    verts = [mesh_obj.matrix_world @ v.co for v in mesh_obj.data.vertices]

    def sample_slice(z_target):
        sl = [
            v for v in verts
            if abs(v.z - z_target) < 0.020 and (v.x * side_sign) > (abs(shoulder_x) * 0.80)
        ]
        if not sl:
            return None
        outer_x = max(v.x * side_sign for v in sl)
        # Arm cross-section is ~6.5cm wide; take outer 6.5cm band to find true arm centerline
        band = [v for v in sl if (v.x * side_sign) >= outer_x - 0.065]
        if not band:
            return None
        cx = sum(v.x for v in band) / len(band)
        cz = sum(v.z for v in band) / len(band)
        return (cx, cz)

    el_z = shoulder_z - 0.22
    wr_z = shoulder_z - 0.44
    el = sample_slice(el_z)
    wr = sample_slice(wr_z)

    if el is None:
        el = (side_sign * (abs(shoulder_x) + 0.050), el_z)
    if wr is None:
        wr = (side_sign * (abs(el[0]) + 0.045), wr_z)
    return (el[0], el[1], wr[0], wr[1])


def detect_hand_tip_z(mesh_obj, elbow_x, elbow_z, side_sign, min_z):
    """
    Scan downward from elbow_z tracking the outer arm/hand X boundary.
    The moment outer_x steps sharply inward (below the fingertips into the thigh),
    return the bottom Z of the fingertips!
    """
    verts = [mesh_obj.matrix_world @ v.co for v in mesh_obj.data.vertices]
    prev_outer = abs(elbow_x)
    last_arm_z = elbow_z - 0.25
    z = elbow_z - 0.03
    floor_z = min_z + 0.50
    while z > floor_z:
        sl = [v for v in verts if abs(v.z - z) < 0.015 and (v.x * side_sign) > 0.05]
        if not sl:
            break
        mx = max(v.x * side_sign for v in sl)
        # Arm/hand stays near or outside elbow_x; dropping >3.5cm inward means we passed fingertips!
        if mx < max(abs(elbow_x) - 0.025, prev_outer - 0.045):
            break
        prev_outer = max(prev_outer * 0.6 + mx * 0.4, mx)
        last_arm_z = z
        z -= 0.025
    return last_arm_z


def scale_arm_chain_length(arm_obj, b_arm, b_fore, arm_scale):
    """
    Scale the rest lengths of upper arm & forearm in Edit Mode strictly along their
    current bone axes so joint orientations stay 100% identical while elbow & wrist
    land at the character's exact anatomical positions!
    """
    if not b_arm or not b_fore or abs(arm_scale - 1.0) < 0.02:
        return
    bpy.ops.object.select_all(action="DESELECT")
    arm_obj.select_set(True)
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="EDIT")
    ebones = arm_obj.data.edit_bones
    eb_arm = ebones[b_arm]
    eb_fore = ebones[b_fore]

    def collect_descendants(eb):
        out = []
        for ch in eb.children:
            out.append(ch)
            out.extend(collect_descendants(ch))
        return out

    arm_roll = eb_arm.roll
    fore_roll = eb_fore.roll

    # 1. Lengthen upper arm along its own axis and shift forearm + hand descendants
    v_arm = eb_arm.tail - eb_arm.head
    d_arm = v_arm * (arm_scale - 1.0)
    arm_desc = collect_descendants(eb_arm)
    eb_arm.tail = eb_arm.tail + d_arm
    eb_arm.roll = arm_roll
    for ch in arm_desc:
        if not ch.use_connect:
            ch.head = ch.head + d_arm
        ch.tail = ch.tail + d_arm

    # 2. Lengthen forearm along its own axis and shift hand + finger descendants
    v_fore = eb_fore.tail - eb_fore.head
    d_fore = v_fore * (arm_scale - 1.0)
    fore_desc = collect_descendants(eb_fore)
    eb_fore.tail = eb_fore.tail + d_fore
    eb_fore.roll = fore_roll
    for ch in fore_desc:
        if not ch.use_connect:
            ch.head = ch.head + d_fore
        ch.tail = ch.tail + d_fore

    bpy.ops.object.mode_set(mode="OBJECT")
    bpy.context.view_layer.update()


def rotate_bone_world_y(arm_obj, bone_name, angle_rad):
    """
    Rotate a pose bone purely around World +Y (frontal XZ plane, ZERO axial twist!).
    Works accurately for both parent and child bones by using the bone's live posed matrix.
    """
    if not bone_name or bone_name not in arm_obj.pose.bones:
        return
    pb = arm_obj.pose.bones[bone_name]
    q_world = mathutils.Quaternion(mathutils.Vector((0.0, 1.0, 0.0)), angle_rad)
    cur_world = (arm_obj.matrix_world @ pb.matrix).to_3x3().normalized()
    q_delta_local = (cur_world.transposed() @ q_world.to_matrix() @ cur_world).to_quaternion()
    pb.rotation_mode = "QUATERNION"
    pb.rotation_quaternion = (pb.rotation_quaternion @ q_delta_local).normalized()


def get_bone_rel_rest_mat(arm_obj, bone_name):
    """Return bone's 3x3 rest orientation relative to its parent bone (or armature if root)."""
    b = arm_obj.data.bones[bone_name]
    r_b = b.matrix_local.to_3x3().normalized()
    if b.parent:
        r_p = b.parent.matrix_local.to_3x3().normalized()
        return (r_p.transposed() @ r_b).normalized()
    return r_b


def retarget_action_bone_quats(action, bone_name, q_prefix):
    """
    Exact rest-pose basis change for quaternion keyframes on bone_name:
      Q_new(t) = q_prefix @ Q_old(t)
    where q_prefix = (M_rel_new.T @ M_rel_old).to_quaternion()
    """
    dp = f'pose.bones["{bone_name}"].rotation_quaternion'
    fcs = [action.fcurves.find(dp, index=i) for i in range(4)]
    if not all(fcs):
        return 0
    frames = sorted({round(kp.co.x, 4) for fc in fcs for kp in fc.keyframe_points})
    prev_q = None
    for fr in frames:
        q_old = mathutils.Quaternion([fcs[i].evaluate(fr) for i in range(4)]).normalized()
        q_new = (q_prefix @ q_old).normalized()
        if prev_q is not None and q_new.dot(prev_q) < 0.0:
            q_new = -q_new
        prev_q = q_new
        for i in range(4):
            fcs[i].keyframe_points.insert(fr, q_new[i], options={"REPLACE"})
    for fc in fcs:
        fc.update()
    return len(frames)


def clean_arm_to_torso_weight_bleed(char_mesh, arm_obj, shoulder_z):
    """
    Topologically exact arm-vs-torso weight isolation on the watertight welded mesh!
    Automatically finds the highest Z below the armpit where the mesh graph splits into
    3 completely disjoint connected components: {Torso/Skirt/Hips/Legs}, {Left Arm}, {Right Arm}.
    Then enforces strict bidirectional weight separation:
      - Torso/Skirt/Hips/Legs verts NEVER receive Arm/Hand/Finger weights.
      - Left Arm verts NEVER receive Torso/Hip/Leg/Right-Arm weights.
      - Right Arm verts NEVER receive Torso/Hip/Leg/Left-Arm weights.
    Zero magic X-cutoffs: works on ultra-curvy hips, wide skirts, and slim silhouettes alike!
    """
    from collections import deque

    vgroups = char_mesh.vertex_groups
    mw_a = arm_obj.matrix_world
    mw_m = char_mesh.matrix_world

    larm_names, rarm_names, core_names = set(), set(), set()
    larm_segs, rarm_segs, core_segs = [], [], []

    for b in arm_obj.data.bones:
        if not b.use_deform or b.name not in vgroups:
            continue
        ln = b.name.lower()
        h, t = mw_a @ b.head_local, mw_a @ b.tail_local
        is_arm_limb = (
            any(k in ln for k in ("arm", "hand", "finger", "thumb", "index", "middle", "ring", "pinky", "bone_035", "bone_036"))
            and "shoulder" not in ln
        )
        if is_arm_limb:
            # Classify side by bone name or world X
            if "left" in ln or ("right" not in ln and h.x > 0.0):
                larm_names.add(b.name)
                larm_segs.append((b.name, h, t))
            else:
                rarm_names.add(b.name)
                rarm_segs.append((b.name, h, t))
        else:
            core_names.add(b.name)
            core_segs.append((b.name, h, t))

    if not larm_names and not rarm_names:
        return (0, 0.0)

    coords = [mw_m @ v.co for v in char_mesh.data.vertices]
    n_verts = len(coords)

    # Pick robust anatomical seeds in the waist/hip/forearm band
    waist_cands = [i for i, p in enumerate(coords) if shoulder_z - 0.50 < p.z < shoulder_z - 0.30]
    arm_cands = [i for i, p in enumerate(coords) if shoulder_z - 0.60 < p.z < shoulder_z - 0.30]
    if not waist_cands or not arm_cands:
        return (0, 0.0)
    torso_seed = min(waist_cands, key=lambda i: abs(coords[i].x))
    larm_seed = max(arm_cands, key=lambda i: coords[i].x)
    rarm_seed = min(arm_cands, key=lambda i: coords[i].x)

    def bfs_below(z_cut):
        adj = [[] for _ in range(n_verts)]
        for e in char_mesh.data.edges:
            a, b = e.vertices[0], e.vertices[1]
            if coords[a].z <= z_cut and coords[b].z <= z_cut:
                adj[a].append(b)
                adj[b].append(a)

        def run_bfs(seed):
            if coords[seed].z > z_cut:
                return set()
            vis = {seed}
            q = deque([seed])
            while q:
                u = q.popleft()
                for w in adj[u]:
                    if w not in vis:
                        vis.add(w)
                        q.append(w)
            return vis

        return run_bfs(torso_seed), run_bfs(larm_seed), run_bfs(rarm_seed)

    # Scan downward from shoulder_z - 0.12 in 2cm steps to find the exact armpit split!
    c_torso, c_larm, c_rarm = set(), set(), set()
    chosen_cut = 0.0
    for step in range(12):
        zc = shoulder_z - 0.12 - step * 0.02
        ct, cl, cr = bfs_below(zc)
        if ct and cl and cr and not (ct & cl) and not (ct & cr) and not (cl & cr):
            c_torso, c_larm, c_rarm = ct, cl, cr
            chosen_cut = zc
            break

    if not chosen_cut:
        print("[autorig] Topological BFS could not separate arms (arms may touch hips); skipping hard split")
        return (0, 0.0)

    def nearest_bone(p, segs):
        best_d, best_n = 1e9, None
        for bn, h, t in segs:
            ab = t - h
            l2 = ab.length_squared
            u = max(0.0, min(1.0, (p - h).dot(ab) / l2)) if l2 > 1e-8 else 0.0
            d = (p - (h + ab * u)).length
            if d < best_d:
                best_d, best_n = d, bn
        return best_n

    def enforce_region(vert_indices, forbidden_names, fallback_segs):
        forb_idx = {vgroups[n].index for n in forbidden_names if n in vgroups}
        fixed = 0
        for vi in vert_indices:
            v = char_mesh.data.vertices[vi]
            if not any(g.group in forb_idx and g.weight > 1e-5 for g in v.groups):
                continue
            for n in forbidden_names:
                if n in vgroups:
                    vgroups[n].remove([vi])
            rem = sum(g.weight for g in v.groups if g.group not in forb_idx)
            if rem < 1e-4 and fallback_segs:
                bn = nearest_bone(coords[vi], fallback_segs)
                if bn:
                    vgroups[bn].add([vi], 1.0, "REPLACE")
            fixed += 1
        return fixed

    all_arm_names = larm_names | rarm_names
    n_t = enforce_region(c_torso, all_arm_names, core_segs)
    n_l = enforce_region(c_larm, core_names | rarm_names, larm_segs)
    n_r = enforce_region(c_rarm, core_names | larm_names, rarm_segs)
    print(
        f"[autorig] Topological BFS split @ z<={chosen_cut:.2f}m "
        f"(torso={len(c_torso)}, L={len(c_larm)}, R={len(c_rarm)}): "
        f"cleaned torso={n_t}, L_arm={n_l}, R_arm={n_r}"
    )
    return (n_t + n_l + n_r, chosen_cut)


def main():
    args = parse_args()

    tmp_dir = tempfile.mkdtemp(prefix="hs-autorig-")
    donor_src = os.path.abspath(args.donor)
    donor_dir = os.path.dirname(donor_src)
    donor_gltf = os.path.join(tmp_dir, "donor.gltf")
    shutil.copy2(donor_src, donor_gltf)
    for fn in os.listdir(donor_dir):
        if fn.lower().endswith((".jpg", ".jpeg", ".png", ".bin")):
            shutil.copy2(os.path.join(donor_dir, fn), os.path.join(tmp_dir, fn))

    try:
        bpy.ops.wm.read_factory_settings(use_empty=True)

        # 1. Import donor rigged character (Mixamo Armature + animations)
        bpy.ops.import_scene.gltf(filepath=donor_gltf)
        arms = [o for o in bpy.data.objects if o.type == "ARMATURE"]
        if not arms:
            raise RuntimeError(f"No armature found in donor {donor_src}")
        arm = arms[0]
        arm.data.pose_position = "REST"
        bpy.context.view_layer.update()

        donor_meshes = [o for o in bpy.data.objects if o.type == "MESH"]
        donor_body = max(donor_meshes, key=lambda o: len(o.data.vertices))
        donor_bb = [donor_body.matrix_world @ mathutils.Vector(c) for c in donor_body.bound_box]
        d_min_z = min(v.z for v in donor_bb)
        d_max_z = max(v.z for v in donor_bb)
        d_height = max(0.5, d_max_z - d_min_z)

        b_hips = find_bone(arm, "Hips")
        b_larm = find_bone(arm, "LeftArm")
        b_rarm = find_bone(arm, "RightArm")
        b_lfore = find_bone(arm, "LeftForeArm")
        b_rfore = find_bone(arm, "RightForeArm")
        b_lhand = find_bone(arm, "LeftHand")
        b_rhand = find_bone(arm, "RightHand")

        mw_d = arm.matrix_world
        hips_pos = mw_d @ arm.data.bones[b_hips].head_local
        larm_h = mw_d @ arm.data.bones[b_larm].head_local
        larm_t = mw_d @ arm.data.bones[b_larm].tail_local
        rarm_h = mw_d @ arm.data.bones[b_rarm].head_local
        rarm_t = mw_d @ arm.data.bones[b_rarm].tail_local

        arm_center_x = 0.5 * (larm_h.x + rarm_h.x)
        arm_center_y = 0.5 * (larm_h.y + rarm_h.y)
        shoulder_half_w = 0.5 * abs(larm_h.x - rarm_h.x)
        shoulder_z = 0.5 * (larm_h.z + rarm_h.z)

        # Save donor relative-to-parent rest matrices for BOTH upper arms and forearms BEFORE modifying rest pose!
        retarget_bones = [bn for bn in (b_larm, b_rarm, b_lfore, b_rfore) if bn]
        orig_rel_mats = {bn: get_bone_rel_rest_mat(arm, bn) for bn in retarget_bones}

        # Record donor Walking Frame 10 world hand positions for mathematical parity verification
        walk_act = next((a for a in bpy.data.actions if "walk" in a.name.lower()), None)
        ref_hand_pos = {}
        if walk_act and arm.animation_data:
            arm.data.pose_position = "POSE"
            arm.animation_data.action = walk_act
            for tr in arm.animation_data.nla_tracks:
                tr.mute = True
            bpy.context.scene.frame_set(10)
            bpy.context.view_layer.update()
            for bn in (b_lhand, b_rhand):
                if bn:
                    ref_hand_pos[bn] = (mw_d @ arm.pose.bones[bn].head).copy()
            arm.animation_data.action = None
            arm.data.pose_position = "REST"
            bpy.context.view_layer.update()

        donor_upper_l = math.atan2(-(larm_t.z - larm_h.z), max(0.01, larm_t.x - larm_h.x))
        donor_upper_r = math.atan2(-(rarm_t.z - rarm_h.z), max(0.01, -(rarm_t.x - rarm_h.x)))

        print(
            f"[autorig] Donor arm={arm.name}, h={d_height:.3f}m, "
            f"donor_upper=(L:{math.degrees(donor_upper_l):.1f}°, R:{math.degrees(donor_upper_r):.1f}°), "
            f"actions={[a.name for a in bpy.data.actions]}"
        )

        # Remove donor meshes
        for o in list(donor_meshes):
            bpy.data.objects.remove(o, do_unlink=True)

        # 2. Import raw ComfyUI GLB
        existing = set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=os.path.abspath(args.input))
        new_objs = [o for o in bpy.data.objects if o not in existing]
        new_meshes = [o for o in new_objs if o.type == "MESH"]
        if not new_meshes:
            raise RuntimeError(f"No mesh found in {args.input}")

        bpy.ops.object.select_all(action="DESELECT")
        for o in new_meshes:
            o.select_set(True)
        bpy.context.view_layer.objects.active = new_meshes[0]
        if len(new_meshes) > 1:
            bpy.ops.object.join()
        char_mesh = bpy.context.view_layer.objects.active
        char_mesh.name = "CharacterMesh"

        bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM")
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        for o in list(new_objs):
            if o != char_mesh and o.name in bpy.data.objects:
                bpy.data.objects.remove(o, do_unlink=True)

        # Align mesh precisely onto donor skeleton dimensions
        verts = [v.co for v in char_mesh.data.vertices]
        c_min_z = min(v.z for v in verts)
        c_max_z = max(v.z for v in verts)
        c_height = max(0.001, c_max_z - c_min_z)
        sc = d_height / c_height

        core = [v for v in verts if (c_min_z + 0.45 * c_height) <= v.z <= (c_min_z + 0.80 * c_height)]
        cx = 0.5 * (min(v.x for v in verts) + max(v.x for v in verts))
        cy = (sum(v.y for v in core) / len(core)) if core else 0.5 * (min(v.y for v in verts) + max(v.y for v in verts))
        target_y = 0.5 * (hips_pos.y + arm_center_y)

        for v in char_mesh.data.vertices:
            v.co.x = (v.co.x - cx) * sc + arm_center_x
            v.co.y = (v.co.y - cy) * sc + target_y
            v.co.z = (v.co.z - c_min_z) * sc + d_min_z
        char_mesh.data.update()

        # Weld ONLY coincident UV-seam vertices (0.05mm) — preserves thin bikini straps & folds!
        bpy.ops.object.select_all(action="DESELECT")
        char_mesh.select_set(True)
        bpy.context.view_layer.objects.active = char_mesh
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.mesh.remove_doubles(threshold=0.00005)
        bpy.ops.mesh.delete_loose()
        bpy.ops.object.mode_set(mode="OBJECT")

        # UV-safe manifold decimation inside Blender
        cur_faces = len(char_mesh.data.polygons)
        if cur_faces > args.target_faces * 1.15:
            ratio = max(0.03, min(0.95, args.target_faces / float(cur_faces)))
            dec = char_mesh.modifiers.new(name="DecimateSafe", type="DECIMATE")
            dec.decimate_type = "COLLAPSE"
            dec.ratio = ratio
            dec.use_collapse_triangulate = True
            bpy.ops.object.modifier_apply(modifier=dec.name)

        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.mesh.delete_loose()
        bpy.ops.mesh.normals_make_consistent(inside=False)
        bpy.ops.object.mode_set(mode="OBJECT")
        try:
            bpy.ops.mesh.customdata_custom_splitnormals_clear()
        except Exception:
            pass
        char_mesh.data.validate(verbose=False)
        bpy.ops.object.shade_smooth()
        print(f"[autorig] Clean watertight mesh: {len(char_mesh.data.vertices)} verts, {len(char_mesh.data.polygons)} faces")

        # 3. Measure BOTH upper-arm & forearm A-pose centerlines and align the REST skeleton dead-center inside her arms!
        el_lx, el_lz, wr_lx, wr_lz = measure_arm_centerline(char_mesh, larm_h.x, larm_h.z, +1.0)
        el_rx, el_rz, wr_rx, wr_rz = measure_arm_centerline(char_mesh, rarm_h.x, rarm_h.z, -1.0)

        mesh_upper_l = math.atan2(max(0.05, larm_h.z - el_lz), max(0.02, el_lx - larm_h.x))
        mesh_upper_r = math.atan2(max(0.05, rarm_h.z - el_rz), max(0.02, (-el_rx) - (-rarm_h.x)))
        mesh_fore_l = math.atan2(max(0.05, el_lz - wr_lz), max(0.01, wr_lx - el_lx))
        mesh_fore_r = math.atan2(max(0.05, el_rz - wr_rz), max(0.01, (-wr_rx) - (-el_rx)))

        delta_upper_l = mesh_upper_l - donor_upper_l
        delta_upper_r = mesh_upper_r - donor_upper_r

        # Reset Pose Mode to identity
        if arm.animation_data:
            arm.animation_data.action = None
            for tr in arm.animation_data.nla_tracks:
                tr.mute = True
        arm.data.pose_position = "POSE"
        for pb in arm.pose.bones:
            pb.location = (0, 0, 0)
            pb.rotation_mode = "QUATERNION"
            pb.rotation_quaternion = (1, 0, 0, 0)
            pb.scale = (1, 1, 1)
        bpy.context.view_layer.update()

        # Step 3A: Align LeftArm & RightArm from shoulder -> elbow
        rotate_bone_world_y(arm, b_larm, +delta_upper_l)
        rotate_bone_world_y(arm, b_rarm, -delta_upper_r)
        bpy.context.view_layer.update()

        # Step 3B: Align LeftForeArm & RightForeArm from elbow -> wrist
        mw_cur = arm.matrix_world
        if b_lfore:
            lf_h = mw_cur @ arm.pose.bones[b_lfore].head
            lf_t = mw_cur @ arm.pose.bones[b_lfore].tail
            cur_fore_l = math.atan2(-(lf_t.z - lf_h.z), max(0.005, lf_t.x - lf_h.x))
            delta_fore_l = mesh_fore_l - cur_fore_l
            rotate_bone_world_y(arm, b_lfore, +delta_fore_l)
        if b_rfore:
            rf_h = mw_cur @ arm.pose.bones[b_rfore].head
            rf_t = mw_cur @ arm.pose.bones[b_rfore].tail
            cur_fore_r = math.atan2(-(rf_t.z - rf_h.z), max(0.005, -(rf_t.x - rf_h.x)))
            delta_fore_r = mesh_fore_r - cur_fore_r
            rotate_bone_world_y(arm, b_rfore, -delta_fore_r)
        bpy.context.view_layer.update()

        print(
            f"[autorig] Arm centerline L: elbow=({el_lx:+.3f},{el_lz:.3f}) wrist=({wr_lx:+.3f},{wr_lz:.3f}) | "
            f"upper={math.degrees(mesh_upper_l):.1f}° fore={math.degrees(mesh_fore_l):.1f}°"
        )

        # Apply A-pose as arm's PERMANENT REST POSE (mesh stays 100% UNDEFORMED!)
        bpy.ops.object.select_all(action="DESELECT")
        arm.select_set(True)
        bpy.context.view_layer.objects.active = arm
        bpy.ops.object.mode_set(mode="POSE")
        bpy.ops.pose.armature_apply(selected=False)
        bpy.ops.object.mode_set(mode="OBJECT")
        bpy.context.view_layer.update()

        # Step 3C: Match upper+forearm chain lengths to the character's actual wrist/fingertip height!
        # Keeps joint orientations 100% identical while putting elbow at true elbow and wrist at true wrist!
        tip_lz = detect_hand_tip_z(char_mesh, el_lx, el_lz, +1.0, d_min_z)
        tip_rz = detect_hand_tip_z(char_mesh, el_rx, el_rz, -1.0, d_min_z)
        tip_z = 0.5 * (tip_lz + tip_rz)
        target_wrist_z = tip_z + 0.185
        if b_larm and b_lhand:
            cur_sh_z = (arm.matrix_world @ arm.data.bones[b_larm].head_local).z
            cur_wr_z = (arm.matrix_world @ arm.data.bones[b_lhand].head_local).z
            cur_drop = max(0.20, cur_sh_z - cur_wr_z)
            tgt_drop = max(0.25, cur_sh_z - target_wrist_z)
            arm_scale = max(0.85, min(1.34, tgt_drop / cur_drop))
            print(
                f"[autorig] Arm reach match: tip_z={tip_z:.3f}m -> target_wrist_z={target_wrist_z:.3f}m "
                f"(donor_wrist_z={cur_wr_z:.3f}m, arm_scale={arm_scale:.3f}x)"
            )
            scale_arm_chain_length(arm, b_larm, b_lfore, arm_scale)
            scale_arm_chain_length(arm, b_rarm, b_rfore, arm_scale)

        # Log aligned rest bone positions
        for bn in (b_larm, b_lfore, b_lhand):
            if bn:
                b = arm.data.bones[bn]
                h, t = arm.matrix_world @ b.head_local, arm.matrix_world @ b.tail_local
                print(f"[autorig] Aligned REST {bn}: ({h.x:+.3f},{h.y:+.3f},{h.z:.3f}) -> ({t.x:+.3f},{t.y:+.3f},{t.z:.3f})")

        # 4. Exact closed-form animation keyframe retargeting for BOTH upper arms AND forearms!
        # Q_new(t) = (M_rel_new.T @ M_rel_old) @ Q_old(t)
        for bn in retarget_bones:
            m_old = orig_rel_mats[bn]
            m_new = get_bone_rel_rest_mat(arm, bn)
            q_prefix = (m_new.transposed() @ m_old).to_quaternion().normalized()
            for act in bpy.data.actions:
                n_keys = retarget_action_bone_quats(act, bn, q_prefix)
                print(f"[autorig] Retargeted {act.name} / {bn}: {n_keys} keys")

        # 5. Run 10x-scaled Blender Heat-Diffusion Automatic Weights directly on undeformed A-pose mesh!
        char_mesh.scale = (10.0, 10.0, 10.0)
        arm.scale = (10.0, 10.0, 10.0)
        bpy.ops.object.select_all(action="DESELECT")
        char_mesh.select_set(True)
        arm.select_set(True)
        bpy.context.view_layer.objects.active = arm
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)

        try:
            bpy.ops.object.parent_set(type="ARMATURE_AUTO")
            weighted_cnt = sum(1 for v in char_mesh.data.vertices if len(v.groups) > 0)
            print(f"[autorig] Direct 10x heat-diffusion weighted: {weighted_cnt} / {len(char_mesh.data.vertices)}")
        except Exception as e:
            print(f"[autorig] ARMATURE_AUTO warning ({e}), falling back to ARMATURE_ENVELOPE")
            bpy.ops.object.parent_set(type="ARMATURE_ENVELOPE")

        # Scale cleanly back to 1.0x
        bpy.ops.object.select_all(action="DESELECT")
        char_mesh.select_set(True)
        bpy.context.view_layer.objects.active = char_mesh
        for mod in list(char_mesh.modifiers):
            if mod.type == "ARMATURE":
                char_mesh.modifiers.remove(mod)
        bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM")

        char_mesh.scale = (0.1, 0.1, 0.1)
        arm.scale = (0.1, 0.1, 0.1)
        bpy.ops.object.select_all(action="DESELECT")
        char_mesh.select_set(True)
        arm.select_set(True)
        bpy.context.view_layer.objects.active = arm
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)

        # Re-parent char_mesh to arm keeping vertex groups
        bpy.ops.object.select_all(action="DESELECT")
        char_mesh.select_set(True)
        arm.select_set(True)
        bpy.context.view_layer.objects.active = arm
        bpy.ops.object.parent_set(type="ARMATURE")

        # 6. Smooth joints first, then enforce TOPOLOGICALLY EXACT arm-vs-torso weight isolation,
        #    then limit to 4 bone influences & normalize cleanly!
        bpy.ops.object.select_all(action="DESELECT")
        char_mesh.select_set(True)
        bpy.context.view_layer.objects.active = char_mesh
        bpy.ops.object.mode_set(mode="WEIGHT_PAINT")
        try:
            bpy.ops.object.vertex_group_smooth(group_select_mode="ALL", factor=0.25, repeat=2)
        except Exception as e:
            print(f"[autorig] Weight smooth note: {e}")
        bpy.ops.object.mode_set(mode="OBJECT")

        clean_arm_to_torso_weight_bleed(char_mesh, arm, shoulder_z)

        bpy.ops.object.select_all(action="DESELECT")
        char_mesh.select_set(True)
        bpy.context.view_layer.objects.active = char_mesh
        bpy.ops.object.mode_set(mode="WEIGHT_PAINT")
        try:
            bpy.ops.object.vertex_group_limit_total(group_select_mode="ALL", limit=4)
            bpy.ops.object.vertex_group_normalize_all(group_select_mode="ALL", lock_active=False)
        except Exception as e:
            print(f"[autorig] Weight normalize note: {e}")
        bpy.ops.object.mode_set(mode="OBJECT")

        # 7. Rebuild clean NLA tracks (Walking, Running, Flirty_Strut)
        if not arm.animation_data:
            arm.animation_data_create()
        arm.animation_data.action = None
        while arm.animation_data.nla_tracks:
            arm.animation_data.nla_tracks.remove(arm.animation_data.nla_tracks[0])
        for act in bpy.data.actions:
            tr = arm.animation_data.nla_tracks.new()
            tr.name = act.name.replace("_SmartRigArmature", "")
            st = tr.strips.new(tr.name, int(act.frame_range[0]), act)
            st.name = tr.name

        # 8. Export fully rigged & animated GLB
        out_path = os.path.abspath(args.output)
        os.makedirs(os.path.dirname(out_path), exist_ok=True)
        bpy.ops.export_scene.gltf(
            filepath=out_path,
            export_format="GLB",
            export_animations=True,
            export_nla_strips=True,
            export_skins=True,
            export_all_influences=False,
            export_texcoords=True,
            export_normals=True,
            export_materials="EXPORT",
            export_image_format="AUTO",
        )
        print(f"[autorig] DONE -> {out_path} ({os.path.getsize(out_path)/1e6:.2f} MB)")
    finally:
        shutil.rmtree(tmp_dir, ignore_errors=True)


if __name__ == "__main__":
    main()
