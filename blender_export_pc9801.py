import os
import sys
import bpy
from mathutils import Vector

argv = sys.argv
args = argv[argv.index("--") + 1:] if "--" in argv else []
fbx_path = args[0]
tex_dir = args[1]
out_glb = args[2]

bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)

bpy.ops.import_scene.fbx(filepath=fbx_path)

# Remove stray far-right floor floppies (FD3, FD4) so the PC + Monitor + Keyboard centers large & bold
for stray in ("FD3", "FD4"):
    obj = bpy.data.objects.get(stray)
    if obj:
        bpy.data.objects.remove(obj, do_unlink=True)

mesh_objs = [o for o in bpy.context.scene.objects if o.type == 'MESH']
if not mesh_objs:
    raise RuntimeError("No meshes found in PC-9801UX.fbx")

bpy.ops.object.select_all(action='DESELECT')
for obj in mesh_objs:
    obj.select_set(True)
bpy.context.view_layer.objects.active = mesh_objs[0]
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

def load_img(filename):
    p = os.path.join(tex_dir, filename)
    if os.path.exists(p):
        return bpy.data.images.load(p, check_existing=True)
    return None

def apply_pbr(mat, base_file):
    if not mat:
        return
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    if not bsdf:
        return
    img_base = load_img(base_file)
    if img_base:
        tex = nt.nodes.new("ShaderNodeTexImage")
        tex.image = img_base
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])

apply_pbr(bpy.data.materials.get("PC9801UX.001"), "PC-9801 UX_Base_Color.png")
apply_pbr(bpy.data.materials.get("PCKD854n.001"), "PCKD854n_Base_Color.png")
apply_pbr(bpy.data.materials.get("PC9801U.001"), "PC9801U_Base_Color.png")

# Project clean 0..1 planar UVs onto Monitor so video fills the CRT screen edge-to-edge
mon_obj = bpy.data.objects.get("Monitor")
if mon_obj:
    mesh = mon_obj.data
    if not mesh.uv_layers:
        mesh.uv_layers.new(name="UVMap")
    uv_layer = mesh.uv_layers.active.data
    xs = [(mon_obj.matrix_world @ v.co).x for v in mesh.vertices]
    zs = [(mon_obj.matrix_world @ v.co).z for v in mesh.vertices]
    min_x, max_x = min(xs), max(xs)
    min_z, max_z = min(zs), max(zs)
    span_x = max(max_x - min_x, 0.001)
    span_z = max(max_z - min_z, 0.001)
    for poly in mesh.polygons:
        for loop_idx in poly.loop_indices:
            v_idx = mesh.loops[loop_idx].vertex_index
            co = mon_obj.matrix_world @ mesh.vertices[v_idx].co
            u = (co.x - min_x) / span_x
            v = (co.z - min_z) / span_z
            uv_layer[loop_idx].uv = (u, v)

    scr_mat = bpy.data.materials.new(name="CRT_Screen")
    scr_mat.use_nodes = True
    bsdf = scr_mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = (0.02, 0.025, 0.02, 1.0)
        bsdf.inputs["Roughness"].default_value = 0.12
    mon_obj.data.materials.clear()
    mon_obj.data.materials.append(scr_mat)

# Center bounding box at origin and normalize max dimension to 3.1 units
min_co = Vector((float('inf'), float('inf'), float('inf')))
max_co = Vector((float('-inf'), float('-inf'), float('-inf')))
for obj in mesh_objs:
    for corner in obj.bound_box:
        wc = obj.matrix_world @ Vector(corner)
        min_co.x = min(min_co.x, wc.x); min_co.y = min(min_co.y, wc.y); min_co.z = min(min_co.z, wc.z)
        max_co.x = max(max_co.x, wc.x); max_co.y = max(max_co.y, wc.y); max_co.z = max(max_co.z, wc.z)

center = (min_co + max_co) * 0.5
size = max(max_co.x - min_co.x, max_co.y - min_co.y, max_co.z - min_co.z, 0.001)
norm = 3.1 / size

for obj in mesh_objs:
    obj.location -= center
    obj.scale *= norm
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

os.makedirs(os.path.dirname(out_glb), exist_ok=True)
bpy.ops.export_scene.gltf(filepath=out_glb, export_format='GLB', use_selection=True, export_apply=True)
print("EXPORTED_PC9801_CLEAN=", out_glb)
