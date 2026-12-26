import math
import os
import sys
import bpy
from mathutils import Vector

argv = sys.argv
args = argv[argv.index("--") + 1:] if "--" in argv else []
fbx_path = args[0]
out_glb = args[1]

bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)

bpy.ops.import_scene.fbx(filepath=fbx_path)

mesh_objs = [o for o in bpy.context.scene.objects if o.type == 'MESH']
if not mesh_objs:
    raise RuntimeError("No meshes found in phone FBX")

# Apply FBX import rotation first so dimensions reflect real world axes
bpy.ops.object.select_all(action='DESELECT')
for obj in mesh_objs:
    obj.select_set(True)
bpy.context.view_layer.objects.active = mesh_objs[0]
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

# Check which axis is tallest; ensure phone stands upright along Blender Z (which exports as glTF +Y)
dims = mesh_objs[0].dimensions
if dims.y > dims.z and dims.y > dims.x:
    # Phone is lying along Y; stand it upright by rotating +90 deg around X
    for obj in mesh_objs:
        obj.rotation_euler[0] += math.radians(90)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
elif dims.x > dims.z and dims.x > dims.y:
    # Phone is lying along X; stand it upright by rotating +90 deg around Y
    for obj in mesh_objs:
        obj.rotation_euler[1] += math.radians(90)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

# Ensure screen (phone_high.002) faces -Y in Blender (which exports as glTF +Z toward camera)
screen_obj = next((o for o in mesh_objs if "002" in o.name), None)
body_obj = next((o for o in mesh_objs if "001" in o.name), mesh_objs[0])
if screen_obj:
    s_y = sum((screen_obj.matrix_world @ Vector(c)).y for c in screen_obj.bound_box) / 8.0
    b_y = sum((body_obj.matrix_world @ Vector(c)).y for c in body_obj.bound_box) / 8.0
    if s_y > b_y:
        # Screen is on +Y side; rotate 180 deg around Z so screen faces -Y (glTF +Z)
        for obj in mesh_objs:
            obj.rotation_euler[2] += math.radians(180)
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

# Materials: Acid-Lime Green (#c8ff00) body + Dark Glass Screen
lime_mat = bpy.data.materials.new(name="Phone_Lime_Green")
lime_mat.use_nodes = True
bsdf = lime_mat.node_tree.nodes.get("Principled BSDF")
if bsdf:
    bsdf.inputs["Base Color"].default_value = (0.784, 1.0, 0.0, 1.0)
    bsdf.inputs["Metallic"].default_value = 0.25
    bsdf.inputs["Roughness"].default_value = 0.22

dark_screen_mat = bpy.data.materials.new(name="Phone_Screen_Dark")
dark_screen_mat.use_nodes = True
bsdf2 = dark_screen_mat.node_tree.nodes.get("Principled BSDF")
if bsdf2:
    bsdf2.inputs["Base Color"].default_value = (0.03, 0.035, 0.045, 1.0)
    bsdf2.inputs["Roughness"].default_value = 0.08

for obj in mesh_objs:
    is_screen = "002" in obj.name or "screen" in obj.name.lower()
    target_mat = dark_screen_mat if is_screen else lime_mat
    if len(obj.data.materials) == 0:
        obj.data.materials.append(target_mat)
    else:
        for i in range(len(obj.data.materials)):
            obj.data.materials[i] = target_mat
    for poly in obj.data.polygons:
        poly.material_index = 0

# Center at origin & normalize height to 3.2 units
min_co = Vector((float('inf'), float('inf'), float('inf')))
max_co = Vector((float('-inf'), float('-inf'), float('-inf')))
for obj in mesh_objs:
    for corner in obj.bound_box:
        wc = obj.matrix_world @ Vector(corner)
        min_co.x = min(min_co.x, wc.x); min_co.y = min(min_co.y, wc.y); min_co.z = min(min_co.z, wc.z)
        max_co.x = max(max_co.x, wc.x); max_co.y = max(max_co.y, wc.y); max_co.z = max(max_co.z, wc.z)

center = (min_co + max_co) * 0.5
size = max(max_co.x - min_co.x, max_co.y - min_co.y, max_co.z - min_co.z, 0.001)
norm = 3.2 / size

for obj in mesh_objs:
    obj.location -= center
    obj.scale *= norm
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

os.makedirs(os.path.dirname(out_glb), exist_ok=True)
bpy.ops.export_scene.gltf(filepath=out_glb, export_format='GLB', use_selection=True, export_apply=True)
print("FINAL_DIMS:", [(o.name, [round(d, 3) for d in o.dimensions]) for o in mesh_objs])
