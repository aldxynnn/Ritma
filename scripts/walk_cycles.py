"""Generate Cycles irradiance and reflection probes. Run through scripts/walk_assets.cjs."""

from pathlib import Path
import os
import math
import bpy
import numpy as np
from mathutils import Vector

root = Path("build/maps")
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.max_bounces = 4
scene.cycles.diffuse_bounces = 3
scene.cycles.sample_clamp_indirect = 5
scene.render.threads_mode = "FIXED"
scene.render.threads = min(8, os.cpu_count() or 2)
scene.world = bpy.data.worlds.new("Skylight")
scene.world.use_nodes = True
sky = scene.world.node_tree.nodes.get("Background")
sky.inputs[0].default_value = (0.58, 0.74, 1, 1)
sky.inputs[1].default_value = 0.68
scene.view_settings.view_transform = "AgX"


def light(name, kind, point, target, color, power, size):
    data = bpy.data.lights.new(name, type=kind)
    data.energy, data.color = power, color
    if kind == "SUN":
        data.angle = size
    elif kind == "AREA":
        data.size = size
    else:
        data.shadow_soft_size = size
    obj = bpy.data.objects.new(name, data)
    scene.collection.objects.link(obj)
    obj.location = point
    obj.rotation_euler = (
        (Vector(target) - Vector(point)).to_track_quat("-Z", "Y").to_euler()
    )
    return data


light("West sun", "SUN", (10, 6.8, 5.4), (0, 0, 0), (1, 0.78, 0.54), 8.8, 0.026)
for z in [-2, 3, 8, 13, 19, 24]:
    panel = light(
        "Ceiling bounce", "AREA", (0, z, 3.82), (0, z, 0), (1, 0.82, 0.65), 45, 2.5
    )
    panel.shape = "RECTANGLE"
    panel.size_y = 4.7
for x in [-3.8, -2.6]:
    light("Desk pool", "AREA", (x, 3, 2.19), (x, 3, 1), (1, 0.69, 0.37), 25, 0.25)
for x in [-2.45, 2.45]:
    for j in range(4):
        z = 17.75 + 2.89 * j
        light("Linen", "AREA", (x, z, 2.78), (x, z, 0), (1, 0.74, 0.46), 32, 0.54)
for x in [-3.22, 0, 3.22]:
    light("Arch", "AREA", (x, 26.88, 3.35), (x, 27.55, 2.1), (1, 0.63, 0.34), 29, 1.4)
for z in [0, 16]:
    for side in [-1, 1]:
        light(
            "Entry wash",
            "AREA",
            (side * 2.6, z - 0.65, 0.24),
            (side * 2.6, z, 2.6),
            (1, 0.67, 0.35),
            36,
            1.26,
        )
        light(
            "Entrance",
            "AREA",
            (side * 1.7, z - 0.94, 3.52),
            (side * 1.7, z, 1.8),
            (1, 0.75, 0.5),
            36,
            0.63,
        )

# The runtime is Y-up, Blender Z-up. Correct the winding before baking.
raw = np.fromfile(root / "vertices.bin", "<f4").reshape(-1, 3, 13)
uv = np.fromfile(root / "uv.bin", "<u2").reshape(-1, 3, 2) / 4096.0
material = raw[:, 0, 9]
solid = (
    ((material < 8) | (material == 9) | (material == 40))
    & (material != 6)
    & (raw[:, 0, 12] == 0)
)
lit = uv[:, 0, 0] > 0
atlas = bpy.data.images.new(
    "Irradiance", width=2048, height=2048, alpha=False, float_buffer=True
)
atlas.colorspace_settings.name = "Non-Color"
mats = {}


def finish(color, kind):
    key = (tuple(color), kind)
    if key in mats:
        return mats[key]
    mat = bpy.data.materials.new(f"finish {len(mats)}")
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    p = nodes.get("Principled BSDF")
    p.inputs["Base Color"].default_value = (*np.power(color, 2.2), 1)
    p.inputs["Roughness"].default_value = 0.32 if kind == 5 else 0.62
    if kind == 5:
        p.inputs["Metallic"].default_value = 0.65
    if kind in (4, 9):
        p.inputs["Emission Color"].default_value = (1, 0.68, 0.39, 1)
        p.inputs["Emission Strength"].default_value = 5 if kind == 4 else 1.6
    tex = nodes.new("ShaderNodeTexImage")
    tex.image = atlas
    nodes.active = tex
    mats[key] = mat
    return mat


def shell(name, mask):
    data = raw[mask]
    pts = data[:, :, [0, 2, 1]].copy()
    norm = data[:, 0, [3, 5, 4]]
    tex = uv[mask].copy()
    tex[:, :, 1] = 1 - tex[:, :, 1]
    cross = np.cross(pts[:, 1] - pts[:, 0], pts[:, 2] - pts[:, 0])
    flip = (cross * norm).sum(1) < 0
    pts[flip] = pts[flip, ::-1]
    tex[flip] = tex[flip, ::-1]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(
        pts.reshape(-1, 3).tolist(),
        [],
        np.arange(len(data) * 3).reshape(-1, 3).tolist(),
    )
    mesh.update()
    unique, ids = np.unique(data[:, 0, 6:10], axis=0, return_inverse=True)
    for a in unique:
        mesh.materials.append(finish(a[:3], int(a[3])))
    mesh.polygons.foreach_set("material_index", ids.flatten().astype(np.int32))
    if name == "Receiver":
        layer = mesh.uv_layers.new(name="Light")
        layer.data.foreach_set("uv", tex.flatten().astype("f"))
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    return obj


shell("Occluders", solid & ~lit)
receiver = shell("Receiver", solid & lit)
# Reusable hero geometry. Keep all fittings in the Cycles scene for occlusion.
extras = []
iron = (0.14, 0.15, 0.16)
gold = (0.86, 0.64, 0.35)


def add(color, kind=5, smooth=True):
    obj = bpy.context.object
    obj.data.materials.append(finish(color, kind))
    if smooth:
        for poly in obj.data.polygons:
            poly.use_smooth = True
    extras.append(obj)
    return obj


def slab(center, dimensions, bevel, color, kind=5):
    bpy.ops.mesh.primitive_cube_add(size=1, location=center)
    obj = add(color, kind, False)
    obj.dimensions = dimensions
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    mod = obj.modifiers.new("Radiused edges", "BEVEL")
    mod.width = bevel
    mod.segments = 3
    mod.harden_normals = True
    return obj


def tube(points, radius, color):
    curve = bpy.data.curves.new("Forged handle", "CURVE")
    curve.dimensions = "3D"
    curve.bevel_depth = radius
    curve.bevel_resolution = 2
    curve.resolution_u = 4
    path = curve.splines.new("BEZIER")
    path.bezier_points.add(len(points) - 1)
    for knot, position in zip(path.bezier_points, points):
        knot.co = position
        knot.handle_left_type = knot.handle_right_type = "AUTO"
    obj = bpy.data.objects.new("Grip", curve)
    scene.collection.objects.link(obj)
    curve.materials.append(finish(color, 5))
    extras.append(obj)


for x, y in [(-1.84, 5.23), (2.08, 14.05)]:
    for dy in [-0.61, 0.61]:
        slab((x, y + dy, 0.37), (0.092, 0.09, 0.74), 0.012, iron)
        slab((x, y + dy, 0.043), (0.57, 0.12, 0.075), 0.012, iron)
    for level in [0.29, 0.75]:
        slab((x, y, level), (0.4, 1.58, 0.064), 0.024, iron)
        for dx in [-0.19, 0.19]:
            slab((x + dx, y, level + 0.018), (0.015, 1.55, 0.012), 0.005, gold)
        for j in range(5):
            radius = 0.115 + 0.006 * j - (0.012 if level > 0.4 else 0)
            cy = y + (j - 2) * 0.307
            h = level + 0.032 + radius * 0.82
            bpy.ops.mesh.primitive_uv_sphere_add(
                segments=24, ring_count=14, radius=radius, location=(x, cy, h)
            )
            obj = add((0.2, 0.21, 0.22), 0)
            for vert in obj.data.vertices:
                vert.co.z = max(vert.co.z, -radius * 0.82)
            tube(
                [
                    (x, cy + u * radius, h + v * radius)
                    for u, v in [
                        (-0.59, 0.54),
                        (-0.88, 1.47),
                        (-0.59, 1.84),
                        (0.59, 1.84),
                        (0.88, 1.47),
                        (0.59, 0.54),
                    ]
                ],
                0.017,
                iron,
            )
            for sign in [-1, 1]:
                bpy.ops.mesh.primitive_cylinder_add(
                    vertices=16,
                    radius=0.023,
                    depth=0.032,
                    location=(x, cy + sign * radius * 0.71, h + radius * 0.91),
                )
                add(gold)

for j in range(4):
    y = 3.21 + j * 3.12
    for depth, length in [(-0.27, 0.91), (-0.98, 0.435)]:
        slab(
            (2.61, y + depth, 0.492),
            (0.362, length, 0.097),
            0.036,
            (0.22, 0.18, 0.155),
            0,
        )
    for s in [-1, 1]:
        for dz in [-0.72, 0.72]:
            for height in [0.18, 2.34]:
                bpy.ops.mesh.primitive_cylinder_add(
                    vertices=6,
                    radius=0.017,
                    depth=0.018,
                    rotation=(math.pi / 2, 0, 0),
                    location=(2.61 + s * 0.61, y + dz - 0.054, height),
                )
                add(gold, 5, False)

# Radiused upholstery follows the carriage, with contrasting piping and
# turned pivots where the stainless foot bar meets the walnut side rails.
for y in [19, 22.18, 25.36]:
    for x in [-3.37, -1.58, 1.58, 3.37]:
        hide = (0.215, 0.161, 0.136)
        slab((x, y + 0.11, 0.435), (0.68, 1.14, 0.118), 0.035, hide, 0)
        slab((x, y + 0.81, 0.459), (0.308, 0.326, 0.091), 0.03, hide, 0)
        for side in [-1, 1]:
            slab(
                (x + side * 0.23, y + 0.58, 0.562), (0.113, 0.23, 0.202), 0.039, hide, 0
            )
            slab(
                (x + side * 0.321, y + 0.11, 0.492),
                (0.005, 1.072, 0.005),
                0.002,
                (0.57, 0.37, 0.225),
                0,
            )
            bpy.ops.mesh.primitive_cylinder_add(
                vertices=18,
                radius=0.026,
                depth=0.094,
                rotation=(0, math.pi / 2, 0),
                location=(x + side * 0.37, y - 0.88, 0.37),
            )
            add(iron, 5, False)

for y, r, h in [
    (-1.88, 1.45, 3.87),
    (7.66, 1.56, 3.58),
    (12.28, 1.56, 3.58),
    (19, 1.5, 3.53),
    (23.6, 1.5, 3.53),
]:
    for z, minor, mat, col in [
        (h, 0.046, 5, gold),
        (h - 0.045, 0.022, 4, (1, 0.87, 0.66)),
    ]:
        bpy.ops.mesh.primitive_torus_add(
            major_segments=96,
            minor_segments=8,
            major_radius=r,
            minor_radius=minor,
            location=(0, y, z),
        )
        add(col, mat)
    for a in (0, 2.094, 4.189):
        slab(
            (r * math.cos(a), y + r * math.sin(a), (h + 4.2) / 2),
            (0.012, 0.012, 4.2 - h),
            0.002,
            iron,
        )

bpy.ops.object.select_all(action="DESELECT")
for obj in extras:
    obj.select_set(True)
bpy.context.view_layer.objects.active = extras[0]
bpy.ops.object.convert(target="MESH")
bpy.ops.object.join()
bpy.context.object.name = "RITMA | Atelier hardware"
bpy.ops.export_scene.gltf(
    filepath=str((root / "hardware.glb").resolve()),
    use_selection=True,
    export_format="GLB",
    export_materials="EXPORT",
)
bpy.ops.object.select_all(action="DESELECT")
receiver.select_set(True)
bpy.context.view_layer.objects.active = receiver
scene.cycles.samples = int(os.getenv("CYCLES_SAMPLES", "72"))
scene.render.bake.margin = 1
scene.render.bake.margin_type = "EXTEND"
scene.render.bake.use_clear = True
print("Baking Cycles diffuse", flush=True)
bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"})
pixels = np.empty(2048 * 2048 * 4, dtype=np.float32)
atlas.pixels.foreach_get(pixels)
lightmap = pixels.reshape(2048, 2048, 4)[::-1, :, :3]
print("Atlas values", np.percentile(lightmap, [50, 75, 90, 95, 99, 100]), flush=True)
np.clip(255 * np.sqrt(np.maximum(0.0, lightmap) / 3.0), 0, 255).astype("uint8").tofile(
    root / "cycles.bin"
)
bpy.ops.object.camera_add(location=(0.35, 8.5, 1.56), rotation=(math.pi / 2, 0, 0))
cam = bpy.context.object
cam.data.type = "PANO"
cam.data.panorama_type = "EQUIRECTANGULAR"
scene.camera = cam
scene.render.resolution_x = 768
scene.render.resolution_y = 384
scene.render.resolution_percentage = 100
scene.cycles.samples = 18
scene.cycles.use_denoising = True
scene.render.image_settings.file_format = "PNG"
scene.render.filepath = str((root / "probe.png").resolve())
bpy.ops.render.render(write_still=True)
# Save with the panorama camera in place for offline inspection.
bpy.ops.wm.save_as_mainfile(
    filepath=str((root / "ritma.blend").resolve()), compress=True
)
