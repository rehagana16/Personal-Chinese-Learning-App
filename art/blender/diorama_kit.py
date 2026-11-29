"""Shared headless Blender 5.2 diorama kit for Jade Village overworld and regions."""

import json
from math import atan2, cos, pi, sin
from pathlib import Path
from random import Random
import struct

import bpy
from mathutils import Vector


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.fps = 30
    return scene


def make_material(name, color, roughness=0.72, emission=0.0, metallic=0.0, alpha=1.0):
    item = bpy.data.materials.new(name)
    item.diffuse_color = (*color, alpha)
    if not item.use_nodes:
        item.use_nodes = True
    shader = item.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = (*color, 1)
    shader.inputs['Roughness'].default_value = roughness
    shader.inputs['Metallic'].default_value = metallic
    shader.inputs['Emission Color'].default_value = (*color, 1)
    shader.inputs['Emission Strength'].default_value = emission
    if alpha < 1.0:
        shader.inputs['Alpha'].default_value = alpha
        if hasattr(item, 'blend_method'):
            item.blend_method = 'BLEND'
    return item


def build_palette():
    return {
        'slate': make_material('Ink blue stone', (0.047, 0.123, 0.13), 0.78),
        'edge': make_material('Glazed stone trim', (0.098, 0.26, 0.228), 0.56),
        'jade': make_material('Jade terrace', (0.11, 0.30, 0.24), 0.62),
        'moss': make_material('Moss green', (0.17, 0.35, 0.19), 0.84),
        'meadow': make_material('Courtyard grass', (0.21, 0.39, 0.21), 0.86),
        'sand': make_material('Warm limestone', (0.50, 0.45, 0.33), 0.74),
        'sand_light': make_material('Step ivory', (0.69, 0.60, 0.44), 0.68),
        'porcelain': make_material('Porcelain blue', (0.135, 0.36, 0.39), 0.38),
        'roof_tiles': make_material('Indigo jade tiles', (0.055, 0.21, 0.24), 0.36),
        'rough_brass': make_material('Oxidized copper', (0.39, 0.18, 0.08), 0.38, metallic=0.65),
        'dark_wood': make_material('Redwood', (0.21, 0.055, 0.032), 0.68),
        'tile': make_material('Warm timber', (0.30, 0.17, 0.10), 0.66),
        'keeper_glow': make_material('Pavilion paper lamp', (0.95, 0.36, 0.08), 0.58, emission=1.15),
        'amber': make_material('Practice lantern paper', (0.98, 0.54, 0.12), 0.50, emission=0.75),
        'gold': make_material('Lantern leaf gold', (0.65, 0.39, 0.11), 0.34, metallic=0.75),
        'water': make_material('Blue-green pond', (0.04, 0.30, 0.34), 0.18, metallic=0.05),
        'water_mark': make_material('Water rings', (0.18, 0.56, 0.52), 0.48),
        'reed': make_material('Young reeds', (0.31, 0.46, 0.15), 0.78),
        'mist': make_material('Locked mist veil', (0.58, 0.72, 0.69), 0.90, emission=0.18, alpha=0.42),
        'horizon': make_material('Distant horizon jade', (0.12, 0.22, 0.24), 0.88),
        'leaves': [
            make_material(f'Autumn canopy {i}', color, 0.78)
            for i, color in enumerate([
                (0.70, 0.19, 0.06), (0.78, 0.31, 0.08), (0.54, 0.14, 0.06), (0.62, 0.34, 0.09),
            ])
        ],
    }


def finish(obj, name, surface, bevel=0, parent=None):
    obj.name = name
    obj.data.materials.append(surface)
    if bevel:
        modifier = obj.modifiers.new('Bevel', 'BEVEL')
        modifier.width = bevel
        modifier.segments = 2
        obj.modifiers.new('WeightedNormal', 'WEIGHTED_NORMAL')
    if parent:
        obj.parent = parent
    return obj


def prop_group(scene, name, xyz, parent=None):
    group = bpy.data.objects.new(name, None)
    scene.collection.objects.link(group)
    group.location = xyz
    if parent:
        group.parent = parent
    return group


def anchor(scene, name, xyz, parent=None):
    return prop_group(scene, name, xyz, parent)


def box(name, xyz, size, surface, bevel=0, parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=xyz)
    obj = bpy.context.object
    obj.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(obj, name, surface, bevel, parent)


def cylinder(name, xyz, radius, depth, surface, vertices=24, parent=None, bevel=0):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=depth, location=xyz)
    return finish(bpy.context.object, name, surface, bevel, parent)


def sphere(name, xyz, scale, surface, parent=None, subdivisions=2):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=subdivisions, radius=1, location=xyz)
    obj = bpy.context.object
    obj.scale = scale
    for face in obj.data.polygons:
        face.use_smooth = True
    return finish(obj, name, surface, parent=parent)


def torus(name, xyz, radius, profile, surface, parent=None):
    bpy.ops.mesh.primitive_torus_add(
        major_radius=radius, minor_radius=profile, major_segments=24, minor_segments=8, location=xyz,
    )
    return finish(bpy.context.object, name, surface, parent=parent)


def segment(name, start, end, radius, surface, parent=None):
    a, b = Vector(start), Vector(end)
    beam = cylinder(name, (a + b) * 0.5, radius, (b - a).length, surface, vertices=10, parent=parent)
    beam.rotation_euler = (b - a).to_track_quat('Z', 'Y').to_euler()
    return beam


def curved_roof(scene, name, cx, cy, z, width, length, height, surface, parent=None):
    rings = [(1, 0), (.95, .075), (.80, .21), (.64, .42), (.43, .67), (.18, .91), (.085, 1)]
    vertices = [
        (cx + sx * width * factor / 2, cy + sy * length * factor / 2, z + h * height)
        for factor, h in rings for sx, sy in [(-1, -1), (1, -1), (1, 1), (-1, 1)]
    ]
    faces = [tuple(reversed(range(4)))]
    for i in range(len(rings) - 1):
        faces.extend((4 * i + j, 4 * i + (j + 1) % 4, 4 * (i + 1) + (j + 1) % 4, 4 * (i + 1) + j) for j in range(4))
    faces.append(tuple(range(len(vertices) - 4, len(vertices))))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    return finish(obj, name, surface, 0.03, parent=parent)


def terrace(name, cx, cy, z_top, rx, ry, height, top_mat, cliff_mat, rim_mat=None, vertices=12, parent=None):
    base = cylinder(name + ' cliff', (cx, cy, z_top - height / 2), 1.0, height, cliff_mat, vertices=vertices, bevel=.06, parent=parent)
    base.scale = (rx, ry, 1.0)
    bpy.context.view_layer.objects.active = base
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    cap = cylinder(name + ' surface', (cx, cy, z_top + .04), 1.0, .10, top_mat, vertices=vertices, bevel=.04, parent=parent)
    cap.scale = (rx * .94, ry * .94, 1.0)
    bpy.context.view_layer.objects.active = cap
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if rim_mat:
        rim = cylinder(name + ' trim', (cx, cy, z_top - .03), 1.0, .11, rim_mat, vertices=vertices, bevel=.03, parent=parent)
        rim.scale = (rx * 1.02, ry * 1.02, 1.0)
        bpy.context.view_layer.objects.active = rim
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return base


def arched_bridge(scene, name, p1, p2, width, arch_height, pal, steps=9, parent=None):
    a, b = Vector(p1), Vector(p2)
    delta = b - a
    length = delta.length
    angle = atan2(delta.y, delta.x)
    group = prop_group(scene, name, ((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2), parent=parent)
    group.rotation_euler.z = angle
    plank_len = length / steps * 1.06
    for i in range(steps):
        t = (i + 0.5) / steps
        x = (t - 0.5) * length
        z = (t - 0.5) * delta.z + arch_height * sin(t * pi)
        box(f'{name} plank', (x, 0, z), (plank_len, width, .11), pal['dark_wood'], .025, group)
        if i % 2 == 0 or i == steps - 1:
            for side in (-1, 1):
                box(f'{name} post', (x, side * (width / 2 - .04), z + .22), (.08, .08, .44), pal['dark_wood'], .012, group)
        if i > 0:
            pt = (i - 0.5) / steps
            px = (pt - 0.5) * length
            pz = (pt - 0.5) * delta.z + arch_height * sin(pt * pi)
            for side in (-1, 1):
                ry = side * (width / 2 - .04)
                segment(f'{name} rail', (px, ry, pz + .40), (x, ry, z + .40), .036, pal['dark_wood'], parent=group)
    return group


def lantern_post(scene, name, xyz, pal, scale=1.0, parent=None):
    group = prop_group(scene, name, xyz, parent=parent)
    group.scale = (scale, scale, scale)
    cylinder('Post foot', (0, 0, .09), .13, .18, pal['slate'], vertices=12, bevel=.02, parent=group)
    cylinder('Post shaft', (0, 0, .72), .045, 1.24, pal['dark_wood'], vertices=10, parent=group)
    box('Post arm', (.14, 0, 1.28), (.34, .06, .06), pal['dark_wood'], .01, group)
    cylinder('Lamp cord', (.26, 0, 1.18), .012, .16, pal['rough_brass'], vertices=8, parent=group)
    sphere('Lamp glow', (.26, 0, 1.00), (.13, .13, .16), pal['amber'], parent=group)
    torus('Lamp cap', (.26, 0, 1.12), .09, .016, pal['gold'], parent=group)
    return group


def barrier_gate(scene, name, xyz, angle_z, pal, span=1.45, height=1.55):
    group = prop_group(scene, name, xyz)
    group.rotation_euler.z = angle_z
    for side in (-1, 1):
        box(f'{name} pillar', (0, side * span / 2, height / 2), (.16, .16, height), pal['dark_wood'], .02, group)
        box(f'{name} plinth', (0, side * span / 2, .12), (.26, .26, .24), pal['slate'], .02, group)
        sphere(f'{name} orb', (0, side * span / 2, height + .12), (.09, .09, .10), pal['gold'], parent=group)
    box(f'{name} lintel', (0, 0, height - .10), (.18, span + .55, .14), pal['roof_tiles'], .025, group)
    box(f'{name} bar', (0, 0, height * .48), (.09, span - .06, .10), pal['rough_brass'], .015, group)
    box(f'{name} mist', (0, 0, height * .46), (.05, span - .12, height * .82), pal['mist'], 0, group)
    return group


def stone_path(scene, prefix, waypoints, width, pal):
    for idx, pt in enumerate(waypoints):
        anchor(scene, f'Path_{prefix}_{idx:02}', pt)
    for idx in range(len(waypoints) - 1):
        a, b = Vector(waypoints[idx]), Vector(waypoints[idx + 1])
        dist = (b - a).length
        steps = max(2, int(dist / .62))
        angle = atan2(b.y - a.y, b.x - a.x)
        for s in range(steps):
            t = (s + 0.5) / steps
            pos = a.lerp(b, t)
            paver = box(
                f'Path paver {prefix}', (pos.x, pos.y, pos.z + .03),
                (.48, width * (.86 + .10 * ((s + idx) % 2)), .07),
                pal['sand_light'] if (s + idx) % 3 != 0 else pal['sand'], .022,
            )
            paver.rotation_euler.z = angle + (0.04 if s % 2 == 0 else -0.04)


def stylized_tree(scene, name, xyz, height, spread, pal, seed):
    rng = Random(seed)
    group = prop_group(scene, name, xyz)
    sphere('Tree moss', (0, 0, .08), (.58 * spread, .50 * spread, .14), pal['moss'], parent=group)
    segment('Tree trunk', (0, 0, .06), (.08, 0, height * .88), .07 * max(.7, spread), pal['dark_wood'], parent=group)
    for i in range(7):
        ang = i * 2 * pi / 7 + rng.uniform(-.15, .15)
        dist = spread * rng.uniform(.32, .68)
        xx, yy = sin(ang) * dist, cos(ang) * dist
        zz = height * rng.uniform(.78, 1.08)
        r = spread * rng.uniform(.26, .44)
        sphere('Tree leaves', (xx, yy, zz), (r * 1.18, r, r * .78), rng.choice(pal['leaves']), parent=group)
    return group


def export_draco_glb(scene, output_path: Path, required_nodes):
    output_path.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.object.select_all(action='DESELECT')
    for obj in scene.objects:
        if obj.type in {'MESH', 'CURVE', 'EMPTY'}:
            obj.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=str(output_path),
        export_format='GLB',
        use_selection=True,
        export_apply=True,
        export_animations=True,
        export_extras=True,
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
    )
    data = output_path.read_bytes()
    length, chunk_type = struct.unpack_from('<II', data, 12)
    assert chunk_type == 0x4E4F534A, 'Invalid GLB JSON chunk'
    gltf = json.loads(data[20:20 + length].decode('utf-8'))
    names = {n['name'] for n in gltf.get('nodes', []) if 'name' in n}
    missing = [name for name in required_nodes if name not in names]
    assert not missing, f'Missing required GLB nodes in {output_path.name}: {missing}'
    print(f'EXPORTED {output_path} ({len(data)} bytes, verified {len(required_nodes)} nodes)')
