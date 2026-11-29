"""Generate the editable courtyard, animated GLB, and app artwork in Blender."""

import argparse
from math import cos, pi, sin
from pathlib import Path
from random import Random
import sys

import bpy
from mathutils import Vector

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
random = Random(73)
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--output-dir', type=Path, required=True)
parser.add_argument('--skip-render', action='store_true')
args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])
output = args.output_dir.resolve()
output.mkdir(parents=True, exist_ok=True)


def material(name, color, roughness=0.76, emission=0):
    item = bpy.data.materials.new(name)
    item.diffuse_color = (*color, 1)
    item.use_nodes = True
    shader = item.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = (*color, 1)
    shader.inputs['Roughness'].default_value = roughness
    shader.inputs['Emission Color'].default_value = (*color, 1)
    shader.inputs['Emission Strength'].default_value = emission
    return item


slate = material('Ink blue stone', (0.047, 0.123, 0.13))
edge = material('Glazed stone trim', (0.098, 0.26, 0.228))
moss = material('Moss green', (0.17, 0.33, 0.19))
sand = material('Warm limestone', (0.48, 0.44, 0.32))
sand_light = material('Step ivory', (0.66, 0.57, 0.41))
porcelain = material('Porcelain blue', (0.135, 0.34, 0.37), 0.42)
roof_tiles = material('Indigo jade tiles', (0.055, 0.2, 0.23), 0.39)
rough_brass = material('Oxidized copper', (0.37, 0.16, 0.074), 0.42)
dark_wood = material('Redwood', (0.205, 0.05, 0.028))
tile = material('Inside pavilion', (0.27, 0.16, 0.095))
keeper_glow = material('Pavilion paper lamp', (0.92, 0.31, 0.052), 0.64, 1.05)
amber = material('Practice lantern paper', (0.98, 0.5, 0.093), 0.54, 0.55)
gold = material('Lantern leaf gold', (0.59, 0.34, 0.092), 0.44)
water = material('Blue-green pond', (0.035, 0.31, 0.33), 0.29)
water_mark = material('Water rings', (0.155, 0.55, 0.5), 0.58)
reed = material('Young reeds', (0.31, 0.45, 0.14))
leaves = [material('Autumn canopy ' + str(i), color) for i, color in enumerate([
    (0.69, 0.17, 0.055), (0.77, 0.28, 0.07), (0.52, 0.12, 0.05), (0.61, 0.32, 0.079),
])]
background = material('Night teal studio', (0.033, 0.078, 0.085), 0.93)


def finish(obj, name, surface, bevel=0, parent=None):
    obj.name = name
    obj.data.materials.append(surface)
    if bevel:
        modifier = obj.modifiers.new('Soft carved edges', 'BEVEL')
        modifier.width = bevel
        modifier.segments = 3
        obj.modifiers.new('Weighted highlights', 'WEIGHTED_NORMAL')
    if parent:
        obj.parent = parent
    return obj


def box(name, xyz, size, surface, bevel=0, parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=xyz)
    obj = bpy.context.object
    obj.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(obj, name, surface, bevel, parent)


def cylinder(name, xyz, radius, depth, surface, vertices=32, parent=None, bevel=0):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=depth, location=xyz)
    return finish(bpy.context.object, name, surface, bevel, parent)


def sphere(name, xyz, scale, surface, parent=None):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=1, location=xyz)
    obj = bpy.context.object
    obj.scale = scale
    for face in obj.data.polygons:
        face.use_smooth = True
    return finish(obj, name, surface, parent=parent)


def segment(name, start, end, radius, surface):
    a, b = Vector(start), Vector(end)
    beam = cylinder(name, (a + b) * 0.5, radius, (b - a).length, surface, vertices=12)
    beam.rotation_euler = (b - a).to_track_quat('Z', 'Y').to_euler()
    return beam


def torus(name, xyz, radius, profile, surface, parent=None):
    bpy.ops.mesh.primitive_torus_add(major_radius=radius, minor_radius=profile, major_segments=28, minor_segments=8, location=xyz)
    return finish(bpy.context.object, name, surface, parent=parent)


def roof(name, cx, cy, z, width, length, height):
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
    return finish(obj, name, roof_tiles, 0.035)


def point_light(name, xyz, color, power, radius):
    data = bpy.data.lights.new(name, 'POINT')
    data.color = color
    data.energy = power
    data.shadow_soft_size = radius
    obj = bpy.data.objects.new(name, data)
    scene.collection.objects.link(obj)
    obj.location = xyz


def area_light(name, xyz, target, color, power, size):
    data = bpy.data.lights.new(name, 'AREA')
    data.color = color
    data.energy = power
    data.shape = 'DISK'
    data.size = size
    obj = bpy.data.objects.new(name, data)
    scene.collection.objects.link(obj)
    obj.location = xyz
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat('-Z', 'Y').to_euler()


def lantern(slot, x, y, flame=amber):
    parent = bpy.data.objects.new(f'Lantern_{slot:02}', None)
    scene.collection.objects.link(parent)
    parent.location = (x, y, 0.25)
    parent['interactive'] = True
    parent['quantity'] = slot
    cylinder('Lower lantern foot', (0, 0, .12), .32, .23, slate, parent=parent, bevel=.055)
    cylinder('Copper rim', (0, 0, .251), .312, .035, gold, parent=parent, bevel=.018)
    sphere('Glowing paper shade', (0, 0, .58), (.35, .35, .36), flame, parent=parent)
    for z, radius in [(.335, .224), (.56, .346), (.803, .24)]:
        torus('Copper hoop', (0, 0, z), radius, .013, gold, parent)
    for angle in range(8):
        radians = angle * pi / 4
        curve = bpy.data.curves.new('Lantern rib', 'CURVE')
        curve.dimensions = '3D'
        curve.bevel_depth = .012
        rib = curve.splines.new('POLY')
        rib.points.add(12)
        for i, point in enumerate(rib.points):
            t = (-.9 + 1.8 * i / 12)
            radius = .353 * (1 - t * t) ** .5
            point.co = (radius * cos(radians), radius * sin(radians), .58 + t * .36, 1)
        obj = bpy.data.objects.new('Copper rib', curve)
        scene.collection.objects.link(obj)
        obj.parent = parent
        obj.data.materials.append(gold)
    cylinder('Lantern lid', (0, 0, .92), .227, .065, slate, parent=parent, bevel=.02)
    torus('Lantern handle', (0, 0, .98), .072, .019, gold, parent).rotation_euler[0] = pi / 2
    point_light('Lantern glow', (x, y, .93), (1, .48, .16), 13, .3)


box('Studio', (0, 0, -.84), (200, 200, .2), background)
box('Floating courtyard foundation', (0, .3, -.41), (11.2, 7.3, .65), slate, .29)
box('Glazed foundation course', (0, .3, -.085), (11.1, 7.2, .2), edge, .12)
box('Courtyard limestone', (0, .3, .055), (10.92, 7.06, .18), sand, .12)
box('Pavilion stone terrace', (1.38, 1.94, .205), (5.4, 3.2, .24), sand_light, .09)

# The forecast kiosk overlooks the north terrace, with a gauge on each side.
box('Weather terrace stone', (3.8, 4.7, -.18), (2.9, 2.4, .52), slate, .14)
box('Weather terrace paving', (3.8, 4.7, .105), (2.8, 2.32, .16), sand_light, .08)
for x in (2.78, 4.82):
    box('Weather canopy post', (x, 4.05, 1.03), (.12, .12, 1.75), dark_wood, .02)
roof('WeatherCanopy', 3.8, 4.28, 1.87, 2.59, 1.33, .50)
box('ForecastBoard', (3.8, 4.46, 1.16), (.86, .12, .70), porcelain, .04)
box('ForecastSlip', (3.80, 4.54, 1.16), (.65, .035, .52), sand_light, .02)
for x, name, fill, height in ((4.56, 'ColdGauge', water, .27), (3.04, 'HotGauge', amber, .65)):
    box('Gauge frame', (x, 4.87, .89), (.39, .13, 1.20), slate, .05)
    box(name, (x, 4.955, .92), (.32, .05, 1.04), sand_light, .03)
    box('Temperature column', (x, 4.995, .60 + height / 2), (.065, .04, height), fill, .02)
    sphere('Thermometer bulb', (x, 5.01, .57), (.12, .065, .12), fill)
    for tick in range(4):
        box('Gauge tick', (x - .09, 4.988, .76 + tick * .15), (.07, .03, .018), slate)

# A west gate joins the bridge path to a fork with two carved direction boards.
gx, gy = -6.42, 2.98
box('Gate terrace', (gx, gy, -.19), (3.05, 2.64, .55), slate, .12)
box('Gate paving', (gx, gy, .13), (3.0, 2.6, .13), sand_light, .06)
for dx in (-.93, .93):
    box('Gate stone foot', (gx + dx, gy + .27, .32), (.38, .4, .25), slate, .05)
    cylinder('Gate red column', (gx + dx, gy + .27, 1.14), .12, 1.55, dark_wood, bevel=.025)
box('GateLintel', (gx, gy + .27, 1.94), (2.38, .31, .26), dark_wood, .045)
roof('GateRoof', gx, gy + .27, 2.09, 2.88, 1.15, .41)
for side, dx in [('Left', -1), ('Right', 1)]:
    x, y = gx + dx * .92, gy - .18
    box('Gate signpost', (x, y, .79), (.11, .14, 1.22), dark_wood, .025)
    box('Gate' + side + 'Arrow', (x, y - .10, 1.32), (.74, .12, .32), porcelain, .045)
    segment('Arrow stem', (x - .20, y - .17, 1.32), (x + .20, y - .17, 1.32), .026, sand_light)
    for dz in (-.085, .085):
        segment('Arrow barb', (x + dx * .20, y - .17, 1.32), (x + dx * .08, y - .17, 1.32 + dz), .026, sand_light)
box('Gate display table', (gx, gy - .45, .42), (1.27, .47, .4), dark_wood, .04)
book = box('GateBook', (gx - .32, gy - .47, .71), (.46, .34, .12), porcelain, .025)
for dx in (-.105, .105):
    page = box('Open book page', (book.location.x + dx, book.location.y, .78), (.21, .32, .055), sand_light, .015)
    page.rotation_euler.y = dx
cylinder('GateBasket', (gx + .33, gy - .46, .78), .21, .24, rough_brass, bevel=.025)
for dx, dy in ((-.075, 0), (.08, -.035), (.015, .08)):
    sphere('Market fruit', (gx + .33 + dx, gy - .46 + dy, .91), (.09, .09, .085), amber)
for name, y, surface in [('GateHere', gy - 1.03, gold), ('GateThere', gy + .88, porcelain)]:
    cylinder(name, (gx + .28, y, .23), .22, .075, surface, bevel=.025)

# The welcome desk faces arriving learners from the south.
wx, wy = 3.85, -4.75
box('Welcome terrace', (wx, wy, -.20), (3.55, 3.25, .56), slate, .15)
box('Welcome paving', (wx, wy, .13), (3.48, 3.21, .15), sand_light, .09)
for dx in (-1.22, 1.22):
    cylinder('Welcome post', (wx + dx, wy + .84, 1.08), .10, 1.75, dark_wood, bevel=.02)
roof('WelcomeRoof', wx, wy + .77, 1.96, 3.17, 1.15, .52)
skin = material('Warm clay', (.78, .49, .32))
for name, dx, robe in [('WelcomeVisitor', -.80, gold), ('WelcomeHost', .64, porcelain)]:
    figure = bpy.data.objects.new(name, None)
    scene.collection.objects.link(figure)
    figure.location = (wx + dx, wy + .12, .21)
    cylinder('Robe', (0, 0, .47), .255, .84, robe, parent=figure, bevel=.07)
    sphere('Face', (0, -.02, 1.11), (.245, .23, .27), skin, parent=figure)
    sphere('Hair', (0, .015, 1.26), (.25, .235, .155), dark_wood, parent=figure)
    for eye in (-.086, .086):
        sphere('Eye', (eye, -.23, 1.13), (.023, .018, .026), slate, parent=figure)
    cylinder('Collar', (0, 0, .89), .16, .066, sand_light, parent=figure, bevel=.012)
    for arm in (-1, 1):
        sphere('Sleeve', (arm * .245, -.05, .66), (.105, .13, .19), robe, parent=figure)
    if name == 'WelcomeVisitor':
        cylinder('Travel hat brim', (0, 0, 1.30), .36, .048, sand, parent=figure, bevel=.02)
        sphere('Travel hat crown', (0, 0, 1.35), (.24, .22, .13), sand, parent=figure)
    else:
        sphere('Hair knot', (.03, .08, 1.42), (.115, .11, .115), dark_wood, parent=figure)
box('Welcome desk', (wx + .25, wy - .52, .58), (1.53, .55, .67), dark_wood, .055)
box('Writing top', (wx + .25, wy - .52, .93), (1.66, .65, .09), sand, .04)
box('WelcomeLetter', (wx + .25, wy - .55, .995), (.68, .43, .045), sand_light, .02)
for dx in (-.32, .32):
    segment('Envelope fold', (wx + .25 + dx, wy - .36, 1.024), (wx + .25, wy - .60, 1.024), .011, rough_brass)
cylinder('Wax seal', (wx + .25, wy - .60, 1.04), .06, .025, dark_wood)

# Four prepared trays let the learner serve both parts of a guest's preference.
tx, ty = -1.65, -5.22
box('Tea terrace', (tx, ty, -.17), (3.7, 3.5, .59), slate, .15)
box('Tea paving', (tx, ty, .14), (3.63, 3.43, .15), sand_light, .08)
for dx in (-1.4, 1.4):
    cylinder('Tea column', (tx + dx, ty + 1.28, 1.15), .095, 1.9, dark_wood, bevel=.02)
roof('TeaRoof', tx, ty + 1.28, 2.11, 3.65, .93, .52)
box('Tea counter', (tx, ty, .66), (3.1, 2.13, .83), dark_wood, .08)
box('Tea counter top', (tx, ty, 1.10), (3.22, 2.23, .13), sand_light, .04)
apple_skin = material('Apple crimson', (.65, .045, .035))
crumb = material('Golden bread', (.72, .38, .12))
for food, dx in [('Apple', -.76), ('Bread', .76)]:
    for drink, dy in [('Tea', .54), ('Water', -.54)]:
        tray = bpy.data.objects.new('Tray' + food + drink, None)
        scene.collection.objects.link(tray)
        tray.location = (tx + dx, ty + dy, 1.18)
        box('Serving tray', (0, 0, .05), (1.38, .91, .10), rough_brass, .065, tray)
        if food == 'Apple':
            sphere('Apple' + drink, (-.29, 0, .32), (.23, .23, .23), apple_skin, tray)
            cylinder('Apple stem', (-.29, 0, .55), .022, .11, dark_wood, parent=tray)
            sphere('Apple leaf', (-.22, 0, .57), (.09, .05, .024), reed, tray)
        else:
            sphere('Bread' + drink, (-.29, 0, .26), (.34, .22, .16), crumb, tray)
            for offset in (-.13, .04):
                sphere('Bread score', (-.29 + offset, 0, .405), (.025, .10, .014), sand_light, tray)
        cup = drink == 'Tea'
        height = .27 if cup else .43
        vessel = porcelain if cup else water_mark
        cylinder(drink + food, (.33, 0, .1 + height / 2), .20 if cup else .15, height, vessel, parent=tray, bevel=.025)
        cylinder('Drink surface', (.33, 0, .106 + height), .16 if cup else .125, .012, rough_brass if cup else water, parent=tray)
        if cup:
            handle = torus('Cup handle', (.53, 0, .26), .083, .026, porcelain, tray)
            handle.rotation_euler.x = pi / 2
box('Tea slip stand', (tx, ty + 1.10, 1.48), (.93, .11, .65), dark_wood, .04)
box('TeaSlip', (tx, ty + 1.03, 1.49), (.79, .04, .52), sand_light, .025)
for length, z in ((.47, 1.56), (.29, 1.43)):
    box('Slip ink', (tx, ty + 1.003, z), (length, .014, .025), dark_wood)

# The ticket hall has a vehicle display and a bank of departure clocks.
sx, sy = 7.03, -1.45
box('Station platform', (sx, sy, -.19), (3.94, 3.08, .56), slate, .13)
box('Station paving', (sx, sy, .13), (3.88, 3.02, .16), sand_light, .06)
for side in (-1, 1):
    box('Board post', (sx + side * 1.49, sy + .78, 1.20), (.12, .15, 1.98), dark_wood, .025)
box('StationBoard', (sx, sy + .73, 1.72), (3.40, .18, 1.0), roof_tiles, .065)
box('Board cornice', (sx, sy + .73, 2.24), (3.58, .40, .13), gold, .04)
box('Station display', (sx, sy - .29, .54), (3.48, 1.32, .66), porcelain, .055)
box('Display top', (sx, sy - .29, .90), (3.54, 1.37, .11), sand_light, .04)


def prop_group(name, xyz):
    obj = bpy.data.objects.new(name, None)
    scene.collection.objects.link(obj)
    obj.location = xyz
    return obj


for hour in (1, 2, 3):
    clock = prop_group('StationClock' + str(hour), (sx + hour - 2, sy + .60, 1.73))
    dial = cylinder('Clock dial', (0, 0, 0), .35, .08, sand_light, parent=clock, bevel=.012)
    dial.rotation_euler.x = pi / 2
    for tick in range(12):
        angle = tick * pi / 6
        mark = box('Hour mark', (.295 * sin(angle), -.048, .295 * cos(angle)), (.016, .016, .05), slate, parent=clock)
        mark.rotation_euler.y = angle
    for angle, length, width in [(0, .245, .025), (hour * pi / 6, .19, .05)]:
        hand = box('Clock hand', (.5 * length * sin(angle), -.064, .5 * length * cos(angle)),
                   (width, .024, length), slate, .006, parent=clock)
        hand.rotation_euler.y = angle

train = prop_group('StationTrain', (sx - 1.11, sy - .27, .965))
box('Rail chassis', (0, 0, .14), (.94, .38, .17), dark_wood, .04, train)
box('Passenger carriage', (0, 0, .34), (.91, .34, .32), porcelain, .055, train)
for x in (-.31, -.10, .11, .32):
    box('Train window', (x, -.177, .36), (.138, .022, .115), sand_light, .018, train)
for x in (-.30, .30):
    wheel = cylinder('Train wheel', (x, -.17, .095), .10, .085, slate, parent=train)
    wheel.rotation_euler.x = pi / 2
for y in (-.19, .19):
    box('Model rail', (0, y, .016), (1.03, .045, .032), slate, parent=train)
plane = prop_group('StationPlane', (sx, sy - .22, .97))
sphere('Airplane body', (0, 0, .23), (.095, .46, .115), sand_light, plane)
box('Wings', (0, -.045, .23), (.93, .17, .055), porcelain, .027, plane)
box('Tailplane', (0, .295, .255), (.41, .105, .04), porcelain, .018, plane)
box('Tail fin', (0, .31, .34), (.045, .14, .21), rough_brass, .018, plane)
sphere('Cockpit', (0, -.25, .304), (.07, .12, .06), slate, plane)
cab = prop_group('StationTaxi', (sx + 1.11, sy - .27, .965))
box('Cab body', (0, 0, .21), (.88, .42, .22), gold, .065, cab)
box('Cab windows', (0, 0, .37), (.51, .36, .21), slate, .06, cab)
box('Cab roof light', (0, 0, .515), (.18, .09, .085), sand_light, .02, cab)
for x in (-.27, .27):
    wheel = cylinder('Cab wheel', (x, -.175, .11), .11, .105, slate, parent=cab)
    wheel.rotation_euler.x = pi / 2
ticket = prop_group('StationTicket', (sx + .02, sy - .77, .974))
box('Paper ticket', (0, 0, 0), (.79, .29, .035), sand_light, .016, ticket)
box('Ticket stripe', (-.23, 0, .022), (.065, .27, .012), rough_brass, parent=ticket)
for y in (-.048, .042):
    box('Ticket print', (.06, y, .023), (.34, .015, .012), slate, parent=ticket)

# The merchant displays three goods below a row of numbered price tiles.
mx, my = 7.30, 2.45
box('Market paving', (mx, my, -.04), (3.95, 3.25, .49), sand, .11)
box('Merchant counter', (mx, my, .59), (3.5, 1.73, .80), dark_wood, .065)
box('Counter top', (mx, my, 1.0), (3.58, 1.80, .10), sand_light, .045)
for dx in (-1.65, 1.65):
    box('Awning post', (mx + dx, my + .80, 1.61), (.10, .10, 2.83), dark_wood, .015)
awning = prop_group('MarketAwning', (mx, my, 2.97))
box('Price rail', (mx, my + .78, 1.99), (3.3, .12, .23), dark_wood, .025)
for stripe in range(9):
    x = (stripe - 4) * .409
    cloth = leaves[0] if stripe % 2 == 0 else sand_light
    box('Canvas stripe', (x, .65, 0),
        (.413, .92, .10), cloth, .022, awning).rotation_euler.x = .13
    box('Scalloped valance', (x, .20, -.15), (.409, .075, .17), cloth, .045, awning)


for dx, price in enumerate((3, 5, 8), -1):
    plaque = prop_group('MarketPrice' + str(price), (mx + dx * 1.08, my + .65, 1.99))
    box('Price tile', (0, 0, 0), (.74, .14, .58), porcelain, .065, plaque)
    bpy.ops.object.text_add(location=(0, -.078, -.015), rotation=(pi / 2, 0, 0))
    numeral = bpy.context.object
    numeral.data.body = str(price)
    numeral.data.align_x = 'CENTER'
    numeral.data.align_y = 'CENTER'
    numeral.data.size = .55
    bpy.ops.object.convert(target='MESH')
    finish(bpy.context.object, 'Yuan numeral', sand_light, parent=plaque)
milk = prop_group('MarketMilk', (mx - 1.08, my - .22, 1.05))
box('Carton', (0, 0, .29), (.42, .36, .58), sand_light, .025, milk)
box('Milk band', (0, 0, .29), (.437, .374, .21), porcelain, .015, milk)
for side in (-1, 1):
    box('Carton fold', (side * .103, 0, .64), (.25, .36, .036), sand_light, .008, milk).rotation_euler.y = side * .56
box('Carton seam', (0, 0, .73), (.042, .36, .07), porcelain, .008, milk)
loaf = prop_group('MarketBread', (mx, my - .22, 1.05))
sphere('Loaf', (0, 0, .21), (.46, .27, .22), crumb, loaf)
for dx in (-.19, 0, .19):
    sphere('Loaf scoring', (dx, -.02, .42 - abs(dx) * .13), (.030, .11, .018), sand_light, loaf)
cup = prop_group('MarketCup', (mx + 1.08, my - .22, 1.05))
cylinder('Glazed mug', (0, 0, .24), .24, .48, porcelain, parent=cup, bevel=.035)
cylinder('Mug interior', (0, 0, .482), .195, .012, slate, parent=cup)
torus('Mug rim', (0, 0, .49), .218, .023, porcelain, cup)
torus('Mug handle', (.25, 0, .25), .13, .043, porcelain, cup).rotation_euler.x = pi / 2
labels = prop_group('MarketLabels', (mx, my - .87, .99))
box('Shelf label card', (0, 0, 0), (.90, .14, .37), sand_light, .035, labels)
for z in (-.092, 0, .092):
    box('Label print', (0, -.076, z), (.56, .016, .025), slate, .004, labels)

# Clinic models double as answer choices for the patient and clipboard activities.
cx, cy = -5.40, 6.70
box('Clinic foundation', (cx, cy, -.04), (3.92, 3.1, .48), slate, .12)
box('Clinic floor', (cx, cy, .22), (3.80, 3.0, .12), sand_light, .04)
box('Clinic paneling', (cx, cy + .92, 1.15), (3.66, .15, 1.80), porcelain, .065)
for dx in (-1.65, 1.65):
    box('Clinic beam', (cx + dx, cy + .87, 1.42), (.13, .18, 2.34), dark_wood, .025)
sign = prop_group('ClinicSign', (cx, cy + .86, 2.30))
box('Apothecary sign', (0, 0, 0), (2.64, .20, .55), sand_light, .065, sign)
box('Jade cross upright', (0, -.12, 0), (.14, .052, .40), edge, .025, sign)
box('Jade cross arms', (0, -.125, 0), (.40, .055, .14), edge, .025, sign)
box('Clinic counter', (cx, cy, .57), (3.54, 1.65, .61), edge, .065)
box('Clinic display top', (cx, cy, .93), (3.60, 1.72, .12), sand_light, .045)
doctor = prop_group('ClinicDoctor', (cx - 1.08, cy, .99))
cylinder('Doctor coat', (0, 0, .27), .23, .53, sand_light, parent=doctor, bevel=.055)
sphere('Doctor face', (0, -.015, .71), (.20, .19, .21), skin, doctor)
sphere('Doctor hair', (0, .015, .83), (.205, .19, .115), dark_wood, doctor)
for side in (-1, 1):
    sphere('Doctor eye', (side * .077, -.185, .73), (.017, .014, .02), slate, doctor)
    box('Stethoscope tube', (side * .068, -.213, .39), (.026, .027, .17), slate, .009, doctor)
sphere('Stethoscope bell', (.068, -.215, .282), (.043, .025, .043), slate, doctor)
bed = prop_group('ClinicBed', (cx, cy, .99))
box('Bed frame', (0, 0, .17), (.94, .50, .18), dark_wood, .04, bed)
box('Mattress', (0, 0, .29), (.90, .48, .12), sand_light, .035, bed)
box('Bed blanket', (.16, 0, .35), (.53, .49, .10), water_mark, .035, bed)
box('Bed pillow', (-.29, 0, .38), (.25, .38, .12), sand_light, .048, bed)
for dx in (-.40, .40):
    for dy in (-.19, .19):
        box('Bed leg', (dx, dy, .083), (.068, .068, .17), dark_wood, .015, bed)
glass = prop_group('ClinicWater', (cx + 1.08, cy, .99))
cylinder('Blue tumbler', (0, 0, .26), .22, .52, water_mark, parent=glass, bevel=.026)
cylinder('Water surface', (0, 0, .523), .187, .016, water, parent=glass)
torus('Glass lip', (0, 0, .535), .205, .019, sand_light, glass)
pad = prop_group('ClinicClipboard', (cx, cy - .77, 1.01))
box('Clipboard back', (0, 0, .03), (.86, .13, .42), rough_brass, .035, pad)
box('Patient note', (0, -.08, .03), (.75, .025, .33), sand_light, .018, pad)
box('Brass clip', (0, -.11, .20), (.26, .04, .09), gold, .022, pad)
for z in (.055, -.046):
    box('Note pencil line', (0, -.098, z), (.51, .012, .022), slate, parent=pad)

# Three activity plinths face the posted program beneath a flowering pergola.
garden_x, garden_y = .05, 7.35
box('Garden terrace', (garden_x, garden_y, .01), (4.12, 3.12, .43), slate, .13)
box('Garden lawn', (garden_x, garden_y, .23), (4.02, 3.02, .16), moss, .085)
pergola = prop_group('GardenPergola', (garden_x, garden_y + .88, .31))
for side in (-1, 1):
    box('Trellis post', (side * 1.73, 0, .92), (.105, .13, 1.85), dark_wood, .025, pergola)
    box('Flower bed', (side * 1.59, -.02, .11), (.56, .89, .22), sand_light, .045, pergola)
    for i in range(6):
        x = side * (1.72 + .065 * sin(i))
        z = .28 + .27 * i
        sphere('Climbing leaf', (x, -.095, z), (.17, .10, .15), reed, pergola)
        sphere('Blossom', (x - side * .115, -.16, z + .065), (.092, .077, .085), leaves[1], pergola)
box('Pergola beam', (0, 0, 1.83), (3.94, .23, .15), dark_wood, .035, pergola)
for i in range(9):
    box('Pergola slat', ((i - 4) * .43, .04, 1.94), (.12, .81, .10), rough_brass, .025, pergola)
for i in range(3):
    cylinder('Activity plinth', (garden_x + (i - 1) * 1.12, garden_y, .48), .49, .34, sand, bevel=.045)
book = prop_group('GardenBook', (garden_x - 1.12, garden_y, .66))
for side in (-1, 1):
    x = side * .208
    box('Book cover', (x, 0, .077), (.44, .59, .06), dark_wood, .025, book).rotation_euler.y = side * .16
    box('Open pages', (x, 0, .13), (.41, .55, .085), sand_light, .023, book).rotation_euler.y = side * .16
    for y in (-.14, -.02, .10):
        box('Printed text', (x, y, .18), (.27, .022, .016), tile, parent=book).rotation_euler.y = side * .16
mic = prop_group('GardenMic', (garden_x, garden_y, .65))
cylinder('Microphone foot', (0, 0, .04), .205, .08, dark_wood, parent=mic, bevel=.018)
cylinder('Microphone stem', (0, 0, .31), .038, .52, gold, parent=mic)
sphere('Microphone grille', (0, -.012, .59), (.136, .12, .186), slate, mic)
for z in (.53, .62):
    torus('Grille band', (0, -.012, z), .117, .014, sand_light, mic)
tv = prop_group('GardenTV', (garden_x + 1.12, garden_y, .65))
box('Television foot', (0, 0, .06), (.50, .30, .12), dark_wood, .027, tv)
box('Television cabinet', (0, 0, .36), (.87, .28, .51), rough_brass, .065, tv)
box('Television glass', (-.06, -.149, .36), (.63, .031, .37), water_mark, .045, tv)
for z in (.31, .44):
    sphere('Tuning knob', (.322, -.16, z), (.043, .036, .043), gold, tv)
program = prop_group('GardenProgram', (garden_x, garden_y - .84, .65))
box('Program easel', (0, 0, .03), (.83, .13, .42), dark_wood, .035, program)
box('Program paper', (0, -.078, .03), (.72, .028, .33), sand_light, .018, program)
for z in (-.061, .025, .111):
    box('Activity listing', (0, -.10, z), (.48, .016, .019), slate, parent=program)

# Three subject desks face the learner. The chalkboard carries the class timetable.
class_x, class_y = 4.2, -8.2
box('Classroom foundation', (class_x, class_y, .05), (4.18, 2.76, .42), slate, .10)
box('Classroom oak floor', (class_x, class_y, .29), (4.08, 2.66, .15), sand, .06)
board = prop_group('ClassTimetable', (class_x, class_y + .92, 1.54))
box('Chalkboard frame', (0, 0, 0), (3.02, .16, 1.04), dark_wood, .045, board)
box('Green chalkboard', (0, -.09, 0), (2.86, .035, .90), edge, .025, board)
for x in (-.48, .43):
    box('Timetable column', (x, -.12, .01), (.018, .015, .70), sand_light, parent=board)
for z in (-.16, .12):
    box('Timetable rule', (0, -.12, z), (2.58, .015, .016), sand_light, parent=board)
box('Chalk tray', (0, -.12, -.49), (3.08, .24, .075), rough_brass, .025, board)
for x in (-1.33, 1.33):
    box('Board leg', (x, 0, -.81), (.11, .12, .76), dark_wood, .015, board)
for x in (-1.16, 0, 1.16):
    box('Desk base', (class_x + x, class_y - .22, .57), (.72, .48, .44), dark_wood, .035)
    box('Desk top', (class_x + x, class_y - .22, .83), (1.04, .79, .12), rough_brass, .04)
language = prop_group('ClassPhrasebook', (class_x - 1.16, class_y - .22, .90))
box('Phrasebook cover', (0, 0, .09), (.68, .52, .16), tile, .035, language)
box('Phrasebook pages', (0, -.015, .09), (.62, .53, .088), sand_light, .015, language)
box('Speech bubble', (0, -.02, .19), (.41, .25, .035), sand_light, .06, language)
box('Bubble tail', (-.12, -.15, .19), (.10, .08, .03), sand_light, .02, language)
computer = prop_group('ClassComputer', (class_x, class_y - .22, .90))
box('Laptop base', (0, -.04, .04), (.76, .49, .08), slate, .026, computer)
box('Laptop lid', (0, .15, .29), (.75, .09, .48), slate, .035, computer)
box('Laptop display', (0, .097, .29), (.65, .016, .36), water_mark, .018, computer)
for y in (-.16, -.08, 0):
    box('Keyboard row', (0, y, .084), (.57, .028, .012), sand_light, parent=computer)
brush = prop_group('ClassBrush', (class_x + 1.16, class_y - .22, .90))
box('Practice paper', (0, -.06, .02), (.74, .56, .03), sand_light, .012, brush)
for x in (-.16, .12):
    box('Ink stroke', (x, -.10, .045), (.16, .035, .018), slate, .008, brush)
cylinder('Brush cup', (.24, .16, .13), .15, .26, edge, parent=brush, bevel=.02)
cylinder('Brush handle', (.24, .16, .40), .037, .47, rough_brass, parent=brush)
sphere('Brush tip', (.24, .16, .66), (.05, .05, .095), slate, brush)

# A reading seat, song stand and writing slate face three individual student cards.
yard_x, yard_y = 8.55, -7.40
box('Yard foundation', (yard_x, yard_y, .05), (4.16, 2.65, .40), slate, .1)
box('Yard grass', (yard_x, yard_y, .28), (4.05, 2.54, .16), moss, .07)
rack = prop_group('YardRack', (yard_x, yard_y + .70, 1.36))
for x in (-1.63, 1.63):
    box('Card rail upright', (x, 0, -.18), (.14, .16, 1.6), dark_wood, .025, rack)
box('Card hanging rail', (0, 0, .40), (3.47, .17, .14), rough_brass, .025, rack)
for i in range(3):
    card = prop_group(f'YardCard{i + 1}', (yard_x + (i - 1) * 1.06, yard_y + .60, 1.39))
    box('Student card backing', (0, 0, 0), (.84, .10, .64), porcelain, .045, card)
    box('Student card paper', (0, -.065, 0), (.75, .025, .54), sand_light, .025, card)
    box('Card clip', (0, -.055, .31), (.16, .10, .17), gold, .02, card)
    for dot in range(i + 1):
        sphere('Card number dot', ((dot - i / 2) * .15, -.088, .06), (.052, .018, .052), slate, card)
    box('Card entry line', (0, -.086, -.13), (.54, .015, .022), rough_brass, parent=card)
book = prop_group('YardBook', (yard_x - 1.13, yard_y - .36, .39))
box('Reading bench seat', (0, 0, .21), (1.02, .68, .14), dark_wood, .035, book)
for side in (-1, 1):
    box('Bench leg', (side * .35, 0, .11), (.12, .51, .22), dark_wood, .025, book)
    box('Storybook cover', (side * .20, 0, .34), (.44, .56, .07), porcelain, .025, book).rotation_euler.y = side * .13
    box('Storybook pages', (side * .20, 0, .39), (.40, .51, .08), sand_light, .02, book).rotation_euler.y = side * .13
    for y in (-.10, .04):
        box('Storybook line', (side * .20, y, .44), (.24, .025, .018), tile, parent=book).rotation_euler.y = side * .13
song = prop_group('YardSong', (yard_x, yard_y - .36, .38))
cylinder('Song stand foot', (0, 0, .05), .27, .10, dark_wood, parent=song, bevel=.02)
cylinder('Song stand pole', (0, 0, .39), .045, .65, gold, parent=song)
sphere('Singing microphone', (0, 0, .74), (.14, .13, .18), slate, song)
torus('Microphone grille band', (0, 0, .76), .127, .018, sand_light, song)
slate_pad = prop_group('YardSlate', (yard_x + 1.13, yard_y - .35, .42))
box('Slate legs', (0, .04, .22), (.36, .21, .42), dark_wood, .03, slate_pad)
box('Writing slate frame', (0, 0, .45), (.87, .13, .57), rough_brass, .045, slate_pad)
box('Writing slate face', (0, -.083, .45), (.76, .04, .46), edge, .025, slate_pad)
for z, width in ((.57, .35), (.47, .28), (.37, .50)):
    box('Chalk stroke', (0, -.109, z), (width, .016, .025), sand_light, parent=slate_pad)
box('Chalk ledge', (0, -.10, .17), (.86, .17, .07), dark_wood, .018, slate_pad)

# A model maker's bench holds three workplace miniatures and a shift board.
work_x, work_y = -7.75, -.74
box('Workshop foundation', (work_x, work_y, .05), (4.14, 2.60, .42), slate, .1)
box('Workshop bench top', (work_x, work_y, .31), (4.07, 2.54, .16), tile, .06)
roster = prop_group('WorkRoster', (work_x, work_y + .77, 1.33))
for side in (-1, 1):
    box('Work board upright', (side * 1.12, .05, -.39), (.11, .16, 1.12), dark_wood, .02, roster)
box('Roster frame', (0, 0, .09), (2.49, .16, 1.00), rough_brass, .045, roster)
box('Roster enamel', (0, -.1, .09), (2.32, .06, .85), edge, .025, roster)
for row in range(3):
    for col in range(3):
        box('Shift slip', (-.71 + .71 * col, -.143, .33 - .23 * row), (.52, .035, .11),
            sand_light if col != 1 else gold, .015, roster)

school = prop_group('WorkSchool', (work_x - 1.14, work_y - .41, .40))
box('School hall', (0, 0, .29), (.94, .57, .56), sand_light, .03, school)
for side in (-1, 1):
    box('School window', (.30 * side, -.30, .32), (.16, .04, .18), porcelain, .01, school)
    panel = box('School roof slope', (0, side * .17, .63), (1.04, .39, .09), roof_tiles, .015, school)
    panel.rotation_euler.x = -side * .43
box('Bell tower', (0, 0, .80), (.24, .24, .31), dark_wood, .02, school)
sphere('School bell', (0, -.14, .80), (.115, .09, .12), gold, school)
box('Bell tower cap', (0, 0, .98), (.35, .34, .08), roof_tiles, .015, school)

hospital = prop_group('WorkHospital', (work_x, work_y - .40, .40))
box('Hospital walls', (0, 0, .37), (.83, .60, .74), sand_light, .045, hospital)
box('Hospital roof trim', (0, 0, .76), (.89, .66, .09), porcelain, .017, hospital)
box('Hospital door', (0, -.31, .14), (.25, .04, .26), porcelain, .01, hospital)
for width, height in ((.30, .10), (.10, .30)):
    box('Medical cross', (0, -.33, .52), (width, .055, height), edge, .008, hospital)

office = prop_group('WorkCompany', (work_x + 1.14, work_y - .41, .40))
box('Office tower', (0, 0, .50), (.64, .55, 1), porcelain, .045, office)
box('Office parapet', (0, 0, 1.01), (.69, .6, .07), slate, .012, office)
for row in range(3):
    for col in range(2):
        box('Office window', (-.14 + col * .28, -.287, .30 + row * .25), (.20, .035, .14),
            sand_light, .01, office)

# The kitchen cart fits between the lantern path and the pavilion steps.
kitchen = prop_group('KitchenCart', (-.90, -.04, .22))
kitchen.scale = (.54, .54, .54)
box('Kitchen cart body', (0, 0, .41), (3.70, 1.43, .49), dark_wood, .06, kitchen)
box('Serving counter', (0, 0, .70), (4.03, 1.77, .14), gold, .04, kitchen)
for x in (-1.43, 1.43):
    wheel = cylinder('Wooden cart wheel', (x, -.64, .27), .26, .13, tile, parent=kitchen)
    wheel.rotation_euler.x = pi / 2

def kitchen_prop(name, xyz):
    group = prop_group(name, xyz)
    group.parent = kitchen
    return group

menu = kitchen_prop('KitchenMenu', (0, .67, 1.63))
for side in (-1, 1):
    box('Menu post', (side * 1.18, .03, -.41), (.10, .14, .91), dark_wood, .015, menu)
box('Menu frame', (0, 0, .06), (2.57, .15, 1.00), dark_wood, .04, menu)
box('Festival menu paper', (0, -.091, .06), (2.43, .065, .85), sand_light, .02, menu)
for row in range(3):
    z = .32 - row * .25
    for x, width in ((-.58, .77), (.57, .53)):
        box('Menu brush line', (x, -.135, z), (width, .022, .055), tile, .009, menu)

buns = kitchen_prop('KitchenBuns', (-1.15, -.36, .78))
cylinder('Bamboo steamer', (0, 0, .12), .48, .24, rough_brass, parent=buns, bevel=.025)
torus('Steamer lip', (0, 0, .24), .45, .038, gold, buns)
for x, y in ((-.18, -.07), (.17, .06)):
    sphere('Round steamed bun', (x, y, .32), (.235, .215, .19), sand_light, buns)
    for i in range(5):
        angle = 2 * pi * i / 5
        pleat = sphere('Gathered bun top', (x + .060 * cos(angle), y + .060 * sin(angle), .496),
                       (.074, .025, .026), sand_light, buns)
        pleat.rotation_euler.z = angle
dumplings = kitchen_prop('KitchenDumplings', (0, -.36, .78))
cylinder('Dumpling plate', (0, 0, .065), .47, .13, porcelain, parent=dumplings, bevel=.035)
for x, y, angle in ((-.09, .16, -.25), (.08, -.16, .23)):
    dumpling = sphere('Folded dumpling', (x, y, .25), (.32, .14, .16), sand_light, dumplings)
    for vertex in dumpling.data.vertices:
        vertex.co.y += .58 * vertex.co.x ** 2
        vertex.co.z += .46 * vertex.co.x ** 2
    dumpling.rotation_euler.z = angle
    for i in range(-2, 3):
        along = i * .10
        fold = box('Crimped edge', (x + along * cos(angle), y + along * sin(angle) + .008 * i ** 2,
                   .408 - abs(i) * .008), (.092, .044, .077), sand_light, .015, dumplings)
        fold.rotation_euler.y = i * .21
noodles = kitchen_prop('KitchenNoodles', (1.15, -.36, .78))
bpy.ops.mesh.primitive_cone_add(vertices=40, radius1=.23, radius2=.42, depth=.32, location=(0, 0, .16))
finish(bpy.context.object, 'Noodle bowl', porcelain, .028, noodles)
cylinder('Broth', (0, 0, .325), .39, .022, rough_brass, parent=noodles)
torus('Bowl rim', (0, 0, .34), .40, .035, porcelain, noodles)
for i in range(5):
    curve = bpy.data.curves.new('Wavy noodle', 'CURVE')
    curve.dimensions = '3D'
    curve.bevel_depth = .017
    curve.bevel_resolution = 2
    strand = curve.splines.new('POLY')
    strand.points.add(24)
    for j, point in enumerate(strand.points):
        t = j / 24
        point.co = ((t - .5) * .54, (i - 2) * .074 + .048 * sin(3 * pi * t + i * .5), .35, 1)
    noodle = bpy.data.objects.new('Noodle strand', curve)
    scene.collection.objects.link(noodle)
    finish(noodle, 'Noodle strand', sand_light, parent=noodles)
for i in range(2):
    stick = cylinder('Chopstick', (.18 + i * .08, .08, .53), .018, .91, dark_wood, vertices=12, parent=noodles)
    stick.rotation_euler = (.72, -.34, .2)

# Stone paving leads through the interactive props toward the pavilion.
for row in range(6):
    for col in range(8):
        y = -2.95 + row * .54
        x = -2.55 + col * .63
        if ((x + .12) ** 2 + (y + .4) ** 2) < 10:
            stone = box('Courtyard paver', (x + random.uniform(-.03, .03), y, .17),
                        (.61, .51, .075), sand_light if random.random() > .25 else sand, .028)
            stone.rotation_euler[2] = random.uniform(-.028, .028)

# A low pavilion, beams and roof are separate editable parts.
box('Village school floor', (-.9, 2.95, .28), (2.05, 1.24, .22), sand_light, .05)
box('Village school rear screen', (-.9, 3.47, 1.05), (1.9, .14, 1.42), dark_wood, .04)
for x in (-1.8, 0):
    box('Village school post', (x, 2.52, 1.03), (.13, .13, 1.55), dark_wood, .02)
roof('Village school roof', -.9, 2.94, 1.72, 2.24, 1.42, .49)
box('Student desk', (-.9, 2.61, .65), (.91, .42, .13), gold, .05)
box('Student card', (-.9, 2.60, .729), (.32, .21, .025), sand_light, .02)
for y in (-2.42, -1.43):
    box('Notice board cedar post', (4.34, y, .93), (.13, .13, 1.64), dark_wood, .025)
box('Notice board walnut frame', (4.34, -1.93, 1.31), (.19, 1.19, .92), dark_wood, .06)
box('Notice board paper', (4.448, -1.93, 1.31), (.04, .97, .72), sand_light, .034)
for z, width in ((1.51, .49), (1.32, .65), (1.16, .54)):
    box('Notice brush line', (4.475, -1.93, z), (.015, width, .035), slate, .007)
box('Notice board awning', (4.39, -1.93, 1.9), (.66, 1.42, .18), roof_tiles, .06)
for side, x in [('Left', 3.55), ('Right', 5.0)]:
    box('Calendar' + side, (x, -2.24, .94), (.60, .11, .69), sand_light, .04)
    box('Calendar binding', (x, -2.306, 1.18), (.60, .04, .13), dark_wood, .02)
    for mark in range(1 if side == 'Left' else 2):
        box('Calendar date', (x - .08 + .15 * mark, -2.31, .93), (.07, .035, .18), slate, .012)
clock = cylinder('SchoolClock', (4.34, -2.13, 2.28), .36, .12, sand_light, bevel=.025)
clock.rotation_euler.x = pi / 2
segment('Minute hand', (4.34, -2.21, 2.28), (4.34, -2.21, 2.55), .022, slate)
segment('Hour hand', (4.34, -2.21, 2.28), (4.50, -2.21, 2.37), .023, dark_wood)
sphere('SchoolBell', (3.55, -2.24, 1.83), (.24, .24, .29), gold)
cylinder('Bell rim', (3.55, -2.24, 1.66), .27, .08, rough_brass)
# A low shop counter at the village entrance leaves its stock visible from above.
box('SupplyCounter', (-3.75, -2.38, .62), (1.64, .75, .68), dark_wood, .05)
box('Stall counter top', (-3.75, -2.38, .99), (1.78, .87, .12), sand_light, .04)
box('BookStock', (-4.13, -2.37, 1.12), (.5, .4, .12), porcelain, .02)
box('Paper pages', (-4.13, -2.37, 1.20), (.46, .37, .05), sand_light, .012)
box('Cloth cover', (-4.13, -2.37, 1.24), (.50, .40, .035), porcelain, .012)
cylinder('PenStock', (-3.28, -2.37, 1.20), .13, .30, gold)
for offset in [-.06, 0, .06]:
    segment('Brush pen', (-3.28 + offset, -2.37, 1.28), (-3.28 + offset * 1.5, -2.35, 1.55 + offset), .023, slate)
# The second display belongs to the same stall. Each size is a separate pickable object.
shelf_x, shelf_y = -5.96, -2.65
box('Size display base', (shelf_x, shelf_y, .58), (2.80, .72, .80), dark_wood, .055)
box('Size display shelf', (shelf_x, shelf_y, 1.00), (2.95, .90, .10), sand, .035)
for name, dx, scale in [('Large', -1.01, 1.0), ('Small', -.29, .64)]:
    bag = prop_group('Size' + name + 'Bag', (shelf_x + dx, shelf_y, 1.05))
    bag.scale = (scale,) * 3
    box('Canvas schoolbag', (0, 0, .36), (.64, .32, .72), porcelain, .105, bag)
    box('Front pocket', (0, -.17, .22), (.47, .12, .27), edge, .05, bag)
    box('Pocket zip', (0, -.24, .30), (.39, .018, .025), gold, .008, bag)
    torus('Schoolbag carry loop', (0, 0, .74), .107, .029, dark_wood, bag).rotation_euler.x = pi / 2
for name, dx, scale in [('Large', .39, 1.0), ('Small', 1.08, .62)]:
    mug = prop_group('Size' + name + 'Cup', (shelf_x + dx, shelf_y, 1.05))
    mug.scale = (scale,) * 3
    cylinder('Amber cup', (0, 0, .24), .22, .48, gold, parent=mug, bevel=.035)
    cylinder('Cup interior', (0, 0, .483), .19, .012, dark_wood, parent=mug)
    torus('Cream lip', (0, 0, .49), .204, .020, sand_light, mug)
    torus('Cup handle', (.225, 0, .25), .105, .034, gold, mug).rotation_euler.x = pi / 2
tag = prop_group('SizeShelfLabel', (shelf_x, shelf_y - .46, .89))
box('Ivory stock label', (0, 0, 0), (.80, .07, .28), sand_light, .025, tag)
for z, width in [(.046, .53), (-.047, .35)]:
    box('Stock label print', (0, -.039, z), (width, .012, .024), slate, .004, tag)
# A rain-and-snow forecast stand sits east of Weather Pavilion with four pickable plaques.
rain_x, rain_y = 6.75, 6.20
box('Rain display base', (rain_x, rain_y, .58), (2.88, .72, .80), slate, .055)
box('Rain display shelf', (rain_x, rain_y, 1.00), (3.02, .90, .10), sand_light, .035)
for name, dx, days, is_rain in [
    ('RainTodayRain', -1.06, 1, True),
    ('RainTodaySnow', -.35, 1, False),
    ('RainTomorrowRain', .35, 2, True),
    ('RainTomorrowSnow', 1.06, 2, False),
]:
    plaque = prop_group(name, (rain_x + dx, rain_y, 1.05))
    box('Forecast plaque', (0, 0, .36), (.58, .12, .68), porcelain if is_rain else edge, .04, plaque)
    cloud_surface = slate if is_rain else sand_light
    for cx_off, cz_off, scale in [(-.09, .50, .10), (.01, .54, .12), (.11, .50, .09)]:
        sphere('Forecast cloud', (cx_off, -.075, cz_off), (scale, .05, scale * .8), cloud_surface, plaque)
    if is_rain:
        for drop_x in (-.11, 0, .11):
            drop = cylinder('Raindrop', (drop_x, -.08, .31), .024, .14, water_mark, vertices=12, parent=plaque)
            drop.rotation_euler.y = .22
    else:
        for angle in (0, pi / 3, -pi / 3):
            arm = box('Snowflake arm', (0, -.08, .31), (.22, .022, .032), sand_light, .006, plaque)
            arm.rotation_euler.y = angle
    for dot in range(days):
        sphere('Day marker', ((dot - (days - 1) / 2) * .13, -.08, .12), (.042, .024, .042), gold, plaque)
rain_slip = prop_group('RainWeatherSlip', (rain_x, rain_y - .46, .89))
box('Ivory forecast slip', (0, 0, 0), (.80, .07, .28), sand_light, .025, rain_slip)
for z, width in [(.046, .55), (-.047, .38)]:
    box('Forecast slip print', (0, -.039, z), (width, .012, .024), slate, .004, rain_slip)
# A neighborhood display sits west of Village Gate with three miniature places and a guide board.
places_x, places_y = -9.75, 3.20
box('Places display base', (places_x, places_y, .58), (2.88, .72, .80), dark_wood, .055)
box('Places display shelf', (places_x, places_y, 1.00), (3.02, .90, .10), sand_light, .035)
shop = prop_group('GatePlaceShop', (places_x - .96, places_y, 1.05))
box('Shop walls', (0, 0, .28), (.72, .50, .56), sand_light, .03, shop)
box('Shop window', (0, -.26, .28), (.44, .03, .22), water_mark, .01, shop)
box('Shop awning', (0, -.29, .49), (.78, .22, .08), porcelain, .02, shop).rotation_euler.x = .28
box('Shop cornice', (0, 0, .58), (.78, .56, .08), roof_tiles, .02, shop)
restaurant = prop_group('GatePlaceRestaurant', (places_x, places_y, 1.05))
box('Restaurant walls', (0, 0, .29), (.74, .52, .58), tile, .03, restaurant)
box('Restaurant door', (0, -.27, .17), (.22, .03, .30), dark_wood, .01, restaurant)
for side in (-1, 1):
    sphere('Restaurant lamp', (side * .23, -.29, .42), (.07, .06, .09), amber, restaurant)
    slope = box('Restaurant roof slope', (0, side * .15, .64), (.84, .34, .08), roof_tiles, .015, restaurant)
    slope.rotation_euler.x = -side * .42
cinema = prop_group('GatePlaceCinema', (places_x + .96, places_y, 1.05))
box('Cinema hall', (0, 0, .34), (.74, .50, .68), porcelain, .035, cinema)
box('Cinema marquee', (0, -.28, .44), (.62, .12, .18), gold, .02, cinema)
box('Cinema entrance', (0, -.26, .16), (.34, .03, .28), slate, .01, cinema)
box('Cinema crown', (0, 0, .72), (.56, .42, .12), rough_brass, .02, cinema)
place_board = prop_group('GatePlaceBoard', (places_x, places_y - .46, .89))
box('Ivory village guide', (0, 0, 0), (.84, .07, .32), sand_light, .025, place_board)
for z, width in [(.075, .56), (0, .48), (-.075, .60)]:
    box('Guide board print', (0, -.039, z), (width, .012, .022), slate, .004, place_board)
# A guest desk east of Welcome Pavilion holds a desk phone, warm medallion, busy ledger stack and note.
guest_x, guest_y = 7.80, -4.55
box('Guest desk base', (guest_x, guest_y, .58), (2.88, .72, .80), dark_wood, .055)
box('Guest desk shelf', (guest_x, guest_y, 1.00), (3.02, .90, .10), sand_light, .035)
guest_phone = prop_group('GuestPhone', (guest_x - .96, guest_y, 1.05))
box('Phone body', (0, 0, .16), (.56, .46, .30), slate, .03, guest_phone)
cylinder('Phone dial', (0, -.22, .18), .14, .05, gold, vertices=24, bevel=.01, parent=guest_phone).rotation_euler.x = pi / 2
for side in (-1, 1):
    box('Phone cradle post', (side * .18, 0, .34), (.08, .12, .10), rough_brass, .01, guest_phone)
    sphere('Phone earpiece', (side * .28, 0, .42), (.11, .11, .09), dark_wood, guest_phone)
cylinder('Phone handset', (0, 0, .42), .055, .52, dark_wood, bevel=.01, parent=guest_phone).rotation_euler.y = pi / 2
guest_happy = prop_group('GuestHappy', (guest_x, guest_y, 1.05))
box('Happy stand base', (0, 0, .06), (.58, .36, .12), dark_wood, .02, guest_happy)
cylinder('Happy plaque', (0, 0, .38), .28, .09, amber, vertices=28, bevel=.02, parent=guest_happy).rotation_euler.x = pi / 2
torus('Happy plaque rim', (0, 0, .38), .28, .028, gold, guest_happy).rotation_euler.x = pi / 2
for side in (-1, 1):
    sphere('Happy lantern bead', (side * .10, -.06, .43), (.035, .03, .035), dark_wood, guest_happy)
box('Happy smile bar', (0, -.06, .30), (.20, .03, .04), dark_wood, .01, guest_happy)
guest_busy = prop_group('GuestBusy', (guest_x + .96, guest_y, 1.05))
box('Busy tray base', (0, 0, .08), (.68, .50, .14), dark_wood, .02, guest_busy)
for idx, (mat, rot) in enumerate([(porcelain, .06), (sand_light, -.05), (tile, .04), (porcelain, -.03)]):
    ledger = box('Busy ledger', (0, 0, .19 + idx * .10), (.56, .40, .08), mat, .015, guest_busy)
    ledger.rotation_euler.z = rot
cylinder('Busy stamp seal', (.18, -.16, .62), .06, .14, rough_brass, bevel=.01, parent=guest_busy)
guest_note = prop_group('GuestNote', (guest_x, guest_y - .46, .89))
box('Ivory guest note', (0, 0, 0), (.84, .07, .32), sand_light, .025, guest_note)
for z, width in [(.075, .58), (0, .44), (-.075, .52)]:
    box('Guest note print', (0, -.039, z), (width, .012, .022), slate, .004, guest_note)
# A daily meals table southwest of Tea House holds breakfast, lunch, dinner and a meal plan card.
meals_x, meals_y = -5.80, -6.40
box('Meals table base', (meals_x, meals_y, .58), (2.88, .72, .80), dark_wood, .055)
box('Meals table top', (meals_x, meals_y, 1.00), (3.02, .90, .10), sand_light, .035)
breakfast = prop_group('MealBreakfast', (meals_x - .96, meals_y, 1.05))
box('Breakfast tray', (0, 0, .04), (.74, .52, .07), dark_wood, .02, breakfast)
cylinder('Egg plate', (-.12, 0, .10), .20, .06, porcelain, vertices=24, bevel=.015, parent=breakfast)
for dx in (-.06, .06):
    sphere('Breakfast egg', (-.12 + dx, 0, .16), (.075, .06, .055), sand_light, breakfast)
cylinder('Morning cup', (.22, .02, .18), .10, .20, amber, vertices=20, bevel=.015, parent=breakfast)
lunch = prop_group('MealLunch', (meals_x, meals_y, 1.05))
cylinder('Rice bowl', (0, 0, .14), .26, .24, porcelain, vertices=28, bevel=.03, parent=lunch)
torus('Rice bowl rim', (0, 0, .26), .25, .022, tile, lunch)
sphere('Steamed rice mound', (0, 0, .27), (.22, .22, .12), sand_light, lunch)
for dy in (-.04, .04):
    box('Chopstick', (.04, dy - .18, .31), (.56, .022, .022), dark_wood, .006, lunch)
dinner = prop_group('MealDinner', (meals_x + .96, meals_y, 1.05))
cylinder('Cooking pot', (0, .04, .18), .28, .30, slate, vertices=28, bevel=.025, parent=dinner)
cylinder('Pot lid', (0, .04, .35), .27, .05, rough_brass, vertices=28, bevel=.015, parent=dinner)
sphere('Pot lid knob', (0, .04, .40), (.06, .06, .05), gold, dinner)
for side in (-1, 1):
    torus('Pot handle', (side * .30, .04, .22), .07, .02, rough_brass, dinner).rotation_euler.y = pi / 2
cylinder('Vegetable dish', (0, -.22, .08), .18, .06, porcelain, vertices=24, bevel=.012, parent=dinner)
for dx in (-.06, 0, .06):
    sphere('Cooked greens', (dx, -.22, .13), (.065, .055, .04), moss, dinner)
meal_menu = prop_group('MealMenu', (meals_x, meals_y - .46, .89))
box('Ivory meal plan', (0, 0, 0), (.84, .07, .32), sand_light, .025, meal_menu)
for z, width in [(.075, .56), (0, .48), (-.075, .52)]:
    box('Meal plan print', (0, -.039, z), (width, .012, .022), slate, .004, meal_menu)
# A route display east of Village Station shows model school, hospital, home and travel board.
trips_x, trips_y = 11.10, -1.45
box('Trips display base', (trips_x, trips_y, .58), (2.88, .72, .80), dark_wood, .055)
box('Trips display shelf', (trips_x, trips_y, 1.00), (3.02, .90, .10), sand_light, .035)
trip_school = prop_group('TripSchool', (trips_x - .96, trips_y, 1.05))
box('Trip school walls', (0, 0, .26), (.72, .48, .52), porcelain, .03, trip_school)
box('Trip school door', (0, -.25, .15), (.20, .03, .28), dark_wood, .01, trip_school)
for side in (-1, 1):
    slope = box('Trip school roof', (0, side * .14, .58), (.80, .32, .08), roof_tiles, .015, trip_school)
    slope.rotation_euler.x = -side * .42
cylinder('Trip school bell', (0, 0, .70), .09, .14, gold, vertices=20, bevel=.015, parent=trip_school)
trip_hospital = prop_group('TripHospital', (trips_x, trips_y, 1.05))
box('Trip hospital walls', (0, 0, .30), (.74, .50, .60), sand_light, .03, trip_hospital)
box('Trip hospital cross upright', (0, -.26, .42), (.07, .03, .22), edge, .008, trip_hospital)
box('Trip hospital cross arms', (0, -.26, .42), (.22, .03, .07), edge, .008, trip_hospital)
box('Trip hospital entry', (0, -.26, .14), (.26, .03, .24), water_mark, .01, trip_hospital)
box('Trip hospital cornice', (0, 0, .62), (.78, .54, .06), slate, .015, trip_hospital)
trip_home = prop_group('TripHome', (trips_x + .96, trips_y, 1.05))
box('Trip home walls', (0, 0, .25), (.70, .48, .50), tile, .03, trip_home)
box('Trip home door', (0, -.25, .15), (.20, .03, .26), dark_wood, .01, trip_home)
sphere('Trip home lantern', (.22, -.28, .36), (.065, .06, .08), amber, trip_home)
for side in (-1, 1):
    slope = box('Trip home roof', (0, side * .15, .57), (.80, .34, .08), roof_tiles, .015, trip_home)
    slope.rotation_euler.x = -side * .45
trip_board = prop_group('TripBoard', (trips_x, trips_y - .46, .89))
box('Ivory travel board', (0, 0, 0), (.84, .07, .32), sand_light, .025, trip_board)
for z, width in [(.075, .58), (0, .52), (-.075, .56)]:
    box('Travel board print', (0, -.039, z), (width, .012, .022), slate, .004, trip_board)
# A shopping stall east of Market displays clothes, fruit, a mobile phone and a store board.
shop_x, shop_y = 11.30, 2.65
box('Shopping stall base', (shop_x, shop_y, .58), (2.88, .72, .80), dark_wood, .055)
box('Shopping stall top', (shop_x, shop_y, 1.00), (3.02, .90, .10), sand_light, .035)
shop_clothes = prop_group('ShopClothes', (shop_x - .96, shop_y, 1.05))
box('Clothes stand base', (0, 0, .04), (.62, .38, .08), dark_wood, .02, shop_clothes)
box('Clothes folded stack', (0, 0, .18), (.52, .34, .20), water_mark, .03, shop_clothes)
box('Clothes collar fold', (0, -.04, .31), (.44, .28, .08), porcelain, .02, shop_clothes)
for dx in (-.12, .12):
    sphere('Clothes button', (dx, -.18, .22), (.03, .02, .03), gold, shop_clothes)
shop_fruit = prop_group('ShopFruit', (shop_x, shop_y, 1.05))
cylinder('Fruit basket', (0, 0, .12), .30, .20, rough_brass, vertices=24, bevel=.025, parent=shop_fruit)
for pos, mat in [((-.10, -.04, .25), tile), ((.10, -.03, .25), amber), ((0, .09, .26), moss), ((0, -.02, .33), tile)]:
    sphere('Market fruit piece', pos, (.095, .095, .09), mat, shop_fruit)
shop_phone = prop_group('ShopPhone', (shop_x + .96, shop_y, 1.05))
box('Phone display plinth', (0, 0, .05), (.44, .34, .10), dark_wood, .02, shop_phone)
phone_body = box('Smartphone body', (0, .02, .32), (.30, .05, .48), slate, .02, shop_phone)
phone_body.rotation_euler.x = -.18
phone_screen = box('Smartphone screen', (0, -.005, .32), (.25, .016, .40), water_mark, .01, shop_phone)
phone_screen.rotation_euler.x = -.18
sphere('Smartphone camera ring', (0, -.02, .50), (.024, .015, .024), gold, shop_phone)
shop_tag = prop_group('ShopTag', (shop_x, shop_y - .46, .89))
box('Ivory store board', (0, 0, 0), (.84, .07, .32), sand_light, .025, shop_tag)
for z, width in [(.075, .58), (0, .46), (-.075, .56)]:
    box('Store board print', (0, -.039, z), (width, .012, .022), slate, .004, shop_tag)
# A care table west of Clinic holds a doctor's kit, evening pillow, warm water pitcher and care note.
care_x, care_y = -9.80, 6.80
box('Care table base', (care_x, care_y, .58), (2.88, .72, .80), dark_wood, .055)
box('Care table top', (care_x, care_y, 1.00), (3.02, .90, .10), sand_light, .035)
care_doctor = prop_group('CareDoctor', (care_x - .96, care_y, 1.05))
box('Medical kit box', (0, 0, .20), (.62, .38, .38), porcelain, .03, care_doctor)
box('Medical kit handle', (0, 0, .43), (.26, .08, .08), dark_wood, .015, care_doctor)
box('Kit cross upright', (0, -.20, .20), (.07, .03, .22), edge, .008, care_doctor)
box('Kit cross arms', (0, -.20, .20), (.22, .03, .07), edge, .008, care_doctor)
for side in (-1, 1):
    box('Kit latch', (side * .18, -.20, .34), (.06, .03, .05), gold, .006, care_doctor)
care_sleep = prop_group('CareSleep', (care_x, care_y, 1.05))
box('Sleep blanket fold', (0, 0, .11), (.72, .50, .18), water_mark, .04, care_sleep)
box('Sleep pillow', (0, -.03, .24), (.54, .34, .14), sand_light, .05, care_sleep)
sphere('Evening bedside glow', (.28, .18, .25), (.08, .08, .10), amber, care_sleep)
care_water = prop_group('CareWater', (care_x + .96, care_y, 1.05))
cylinder('Water pitcher', (-.10, 0, .24), .18, .44, porcelain, vertices=24, bevel=.025, parent=care_water)
torus('Pitcher handle', (.09, 0, .26), .11, .025, rough_brass, care_water).rotation_euler.x = pi / 2
cylinder('Care tumbler', (.22, -.06, .14), .10, .24, water_mark, vertices=20, bevel=.015, parent=care_water)
cylinder('Care water top', (.22, -.06, .26), .085, .012, water, vertices=20, parent=care_water)
care_card = prop_group('CareCard', (care_x, care_y - .46, .89))
box('Ivory care note', (0, 0, 0), (.84, .07, .32), sand_light, .025, care_card)
for z, width in [(.075, .58), (0, .48), (-.075, .54)]:
    box('Care note print', (0, -.039, z), (width, .012, .022), slate, .004, care_card)
# A weekend plans bench north of Garden holds a movie reel, music gramophone, garden kite and invitation card.
plans_x, plans_y = .05, 11.15
box('Plans bench base', (plans_x, plans_y, .58), (2.88, .72, .80), dark_wood, .055)
box('Plans bench top', (plans_x, plans_y, 1.00), (3.02, .90, .10), sand_light, .035)
plan_movie = prop_group('PlanMovie', (plans_x - .96, plans_y, 1.05))
box('Clapperboard base', (0, -.06, .18), (.56, .12, .34), slate, .02, plan_movie)
box('Clapperboard top bar', (0, -.06, .39), (.56, .12, .08), sand_light, .01, plan_movie).rotation_euler.y = .14
cylinder('Film reel disc', (0, .12, .32), .22, .06, rough_brass, vertices=24, bevel=.01, parent=plan_movie).rotation_euler.x = pi / 2
torus('Film reel rim', (0, .12, .32), .22, .022, gold, plan_movie).rotation_euler.x = pi / 2
plan_music = prop_group('PlanMusic', (plans_x, plans_y, 1.05))
box('Music player box', (0, 0, .11), (.52, .44, .20), dark_wood, .025, plan_music)
cylinder('Vinyl record', (0, 0, .23), .20, .02, slate, vertices=24, parent=plan_music)
cylinder('Record label', (0, 0, .245), .07, .01, amber, vertices=20, parent=plan_music)
cylinder('Gramophone neck', (.16, .12, .34), .04, .24, rough_brass, vertices=16, parent=plan_music)
cylinder('Gramophone horn', (.04, -.02, .47), .17, .18, gold, vertices=24, bevel=.02, parent=plan_music).rotation_euler.x = .85
plan_play = prop_group('PlanPlay', (plans_x + .96, plans_y, 1.05))
kite = box('Garden kite body', (0, 0, .34), (.42, .06, .42), tile, .02, plan_play)
kite.rotation_euler.y = pi / 4
box('Kite trim band', (0, -.035, .34), (.24, .015, .24), amber, .01, plan_play).rotation_euler.y = pi / 4
cylinder('Kite spool', (.22, -.12, .12), .08, .18, dark_wood, vertices=18, bevel=.01, parent=plan_play)
sphere('Play ball', (-.20, -.12, .11), (.11, .11, .11), water_mark, plan_play)
plan_invite = prop_group('PlanInvite', (plans_x, plans_y - .46, .89))
box('Ivory Sunday plan', (0, 0, 0), (.84, .07, .32), sand_light, .025, plan_invite)
for z, width in [(.075, .58), (0, .50), (-.075, .48)]:
    box('Sunday plan print', (0, -.039, z), (width, .012, .022), slate, .004, plan_invite)
# A study profile stand west of Classroom shows elementary, middle and university halls plus a study board.
studies_x, studies_y = -.20, -8.60
box('Studies stand base', (studies_x, studies_y, .58), (2.88, .72, .80), dark_wood, .055)
box('Studies stand top', (studies_x, studies_y, 1.00), (3.02, .90, .10), sand_light, .035)
study_primary = prop_group('StudyPrimary', (studies_x - .96, studies_y, 1.05))
box('Primary walls', (0, 0, .22), (.68, .46, .44), tile, .03, study_primary)
box('Primary door', (0, -.24, .13), (.18, .03, .24), dark_wood, .01, study_primary)
for side in (-1, 1):
    slope = box('Primary roof', (0, side * .14, .50), (.76, .32, .08), roof_tiles, .015, study_primary)
    slope.rotation_euler.x = -side * .42
sphere('Primary bell finial', (0, 0, .61), (.065, .065, .075), amber, study_primary)
study_middle = prop_group('StudyMiddle', (studies_x, studies_y, 1.05))
box('Middle hall', (0, 0, .30), (.74, .48, .60), porcelain, .03, study_middle)
for dx in (-.20, .20):
    box('Middle window', (dx, -.25, .28), (.16, .03, .22), water_mark, .01, study_middle)
cylinder('Middle clock face', (0, -.25, .48), .09, .03, gold, vertices=20, parent=study_middle).rotation_euler.x = pi / 2
box('Middle roof slab', (0, 0, .62), (.80, .54, .06), slate, .015, study_middle)
study_university = prop_group('StudyUniversity', (studies_x + .96, studies_y, 1.05))
box('University hall', (0, 0, .28), (.76, .50, .56), sand_light, .03, study_university)
for dx in (-.24, 0, .24):
    cylinder('University pillar', (dx, -.26, .28), .045, .50, porcelain, vertices=16, parent=study_university)
box('University pediment', (0, 0, .59), (.82, .56, .07), rough_brass, .02, study_university)
sphere('University dome', (0, 0, .68), (.24, .24, .18), gold, study_university)
study_profile = prop_group('StudyProfile', (studies_x, studies_y - .46, .89))
box('Ivory study board', (0, 0, 0), (.84, .07, .32), sand_light, .025, study_profile)
for z, width in [(.075, .58), (0, .52), (-.075, .56)]:
    box('Study board print', (0, -.039, z), (width, .012, .022), slate, .004, study_profile)
# A campus routine stand east of School Yard holds a study desk, pair of chairs, question lectern and routine board.
campus_x, campus_y = 12.80, -7.60
box('Campus stand base', (campus_x, campus_y, .58), (2.88, .72, .80), dark_wood, .055)
box('Campus stand top', (campus_x, campus_y, 1.00), (3.02, .90, .10), sand_light, .035)
campus_read = prop_group('CampusRead', (campus_x - .96, campus_y, 1.05))
box('Campus desk top', (0, 0, .34), (.72, .50, .06), tile, .02, campus_read)
for dx in (-.28, .28):
    for dy in (-.18, .18):
        box('Campus desk leg', (dx, dy, .16), (.06, .06, .32), dark_wood, .01, campus_read)
for side in (-1, 1):
    box('Campus book cover', (side * .15, -.02, .41), (.28, .36, .04), porcelain, .015, campus_read).rotation_euler.y = side * .12
    box('Campus book page', (side * .15, -.02, .44), (.24, .32, .03), sand_light, .01, campus_read).rotation_euler.y = side * .12
campus_talk = prop_group('CampusTalk', (campus_x, campus_y, 1.05))
for side in (-1, 1):
    chair_x = side * .25
    box('Campus chair seat', (chair_x, 0, .22), (.30, .32, .05), tile, .015, campus_talk)
    box('Campus chair back', (chair_x + side * .12, 0, .40), (.05, .32, .34), dark_wood, .015, campus_talk)
    for lx in (-.10, .10):
        for ly in (-.11, .11):
            box('Campus chair leg', (chair_x + lx, ly, .10), (.045, .045, .20), dark_wood, .008, campus_talk)
box('Campus chat table', (0, 0, .15), (.16, .24, .28), sand_light, .02, campus_talk)
sphere('Campus chat token', (0, 0, .35), (.08, .08, .08), gold, campus_talk)
campus_ask = prop_group('CampusAsk', (campus_x + .96, campus_y, 1.05))
box('Question lectern base', (0, 0, .20), (.50, .42, .40), dark_wood, .03, campus_ask)
box('Question lectern top', (0, -.02, .43), (.60, .46, .07), rough_brass, .02, campus_ask).rotation_euler.x = .18
box('Question placard', (0, .06, .64), (.46, .07, .34), porcelain, .02, campus_ask)
box('Question bar', (0, .02, .69), (.07, .025, .15), gold, .01, campus_ask)
sphere('Question dot', (0, .02, .56), (.045, .025, .045), amber, campus_ask)
campus_schedule = prop_group('CampusSchedule', (campus_x, campus_y - .46, .89))
box('Ivory campus board', (0, 0, 0), (.84, .07, .32), sand_light, .025, campus_schedule)
for z, width in [(.075, .56), (0, .52), (-.075, .60)]:
    box('Campus board print', (0, -.039, z), (width, .012, .022), slate, .004, campus_schedule)
for x in [-.38, 3.14]:
    for y in [.85, 3.04]:
        box('Column plinth', (x, y, .42), (.43, .43, .2), slate, .035)
        cylinder('Red cedar column', (x, y, 1.49), .109, 2.08, dark_wood, bevel=.008)
        cylinder('Column top band', (x, y, 2.37), .139, .11, rough_brass, bevel=.01)
for y in [.79, 3.1]:
    box('Pavilion transverse beam', (1.38, y, 2.56), (4.04, .17, .22), dark_wood, .035)
for x in [-.41, 3.17]:
    box('Pavilion side beam', (x, 1.95, 2.56), (.19, 2.74, .19), dark_wood, .035)
box('Pavilion ceiling', (1.38, 1.95, 2.68), (4.44, 2.8, .095), tile, .075)
roof('Primary curved roof', 1.38, 1.95, 2.73, 4.73, 3.15, 1.01)
roof('Raised roof cap', 1.38, 1.95, 3.33, 2.62, 1.69, .72)
cylinder('Brass roof finial', (1.38, 1.95, 4.1), .069, .18, gold, bevel=.02)
sphere('Finial bead', (1.38, 1.95, 4.23), (.082, .082, .11), gold)
for x in [.48, 2.27]:
    cylinder('Hanging lamp cord', (x, .88, 2.3), .014, .32, rough_brass)
    sphere('Pavilion lantern', (x, .88, 1.99), (.17, .17, .23), keeper_glow)
    torus('Pavilion lantern frame', (x, .88, 1.98), .172, .018, dark_wood)
    point_light('Pavilion glow', (x, .82, 1.94), (1, .37, .13), 28, .38)
for i in range(3):
    box('Pavilion approach step', (1.38, .12 - i * .19, .24 - i * .045), (2.13 + i * .23, .5, .125), sand_light, .045)

# Pond, stepping stones and landscape plants stay outside the playable path.
pond = cylinder('Pond stone basin', (-3.6, 1.93, .172), 1.49, .2, porcelain, vertices=64, bevel=.08)
pond.scale.y = .78
pool = cylinder('Pond water surface', (-3.6, 1.93, .285), 1.37, .036, water, vertices=64, bevel=.02)
pool.scale.y = .77
for x, y, radius in [(-3.95, 1.73, .28), (-3.03, 2.0, .17), (-4.45, 2.24, .14)]:
    torus('Pond ripple', (x, y, .314), radius, .009, water_mark)
for i in range(5):
    sphere('Mossy stepping stone', (-4.25 + i * .32, 2.12 - i * .14, .33), (.14, .115, .06), sand)
for index in range(9):
    x = -4.62 + index * .252
    height = .54 + .22 * sin(index * pi / 8)
    box('Bridge plank', (x, 2.10, height), (.27, .83, .12), dark_wood, .032)
    if index % 2 == 0:
        for side in (1.67, 2.53):
            box('Bridge rail post', (x, side, height + .20), (.09, .09, .47), dark_wood, .014)
    if index > 0:
        previous_height = .54 + .22 * sin((index - 1) * pi / 8)
        for side in (1.67, 2.53):
            segment('Bridge handrail', (x - .252, side, previous_height + .41),
                    (x, side, height + .41), .045, dark_wood)
for i in range(13):
    x, y = -4.8 + random.uniform(-.08, .30), 1.1 + random.uniform(-.32, .4)
    segment('Pond reed', (x, y, .23), (x + random.uniform(-.12, .12), y + random.uniform(-.12, .12), random.uniform(.49, .8)), .019, reed)


def tree(x, y, height, spread):
    sphere('Tree base', (x, y, .22), (.68 * spread, .55 * spread, .17), moss)
    segment('Tapered trunk', (x, y, .23), (x + .12, y, height), .074, dark_wood)
    for i in range(9):
        angle = i * 2 * pi / 9
        xx, yy = x + sin(angle) * spread * random.uniform(.38, .8), y + cos(angle) * spread * random.uniform(.34, .72)
        zz = height * random.uniform(.81, 1.13)
        segment('Canopy branch', (x + .07, y, height * .6), (xx, yy, zz), .033, dark_wood)
        radius = random.uniform(.27, .50) * spread
        sphere('Autumn leaves', (xx, yy, zz), (radius * 1.2, radius, radius * .79), random.choice(leaves))


tree(-4.56, -.40, 1.85, 1.12)
tree(4.55, 2.71, 2.02, 1.21)
tree(-4.42, 3.48, 1.46, .79)
for i in range(35):
    x, y = random.uniform(-5.11, 5.11), random.uniform(-2.93, 3.55)
    if abs(x) > 3.81 and (x > 0 or y < .8):
        radius = random.uniform(.09, .24)
        sphere('Ground cover', (x, y, .19), (radius, radius * .83, radius * .72), random.choice([moss, reed]))

for index, x, y in [(1, -2.26, -1.36), (2, -.10, -1.79), (3, 2.03, -1.20)]:
    cylinder('Practice marker foundation', (x, y, .147), .76, .13, edge, vertices=8, bevel=.065)
    cylinder('Practice marker platform', (x, y, .22), .66, .13, porcelain, vertices=8, bevel=.045)
    for dot in range(index):
        sphere('Quantity inlay', (x + (dot - (index - 1) / 2) * .205, y - .47, .289), (.057, .057, .022), gold)
    lantern(index, x, y)

# Each interactive prop exports an independent activation clip.
scene.render.fps = 30
for index in (1, 2, 3):
    item = bpy.data.objects[f'Lantern_{index:02}']
    base = item.location.z
    for frame, lift, scale in [(1, 0, 1), (7, .13, 1.06), (13, .16, 1.045), (21, 0, 1)]:
        item.location.z = base + lift
        item.scale = (scale, scale, scale)
        item.keyframe_insert(data_path='location', frame=frame)
        item.keyframe_insert(data_path='scale', frame=frame)
    item.animation_data.action.name = f'Lantern_{index:02}_activate'
scene.frame_set(1)

# Fixed labels stay over their props even while the lantern meshes animate.
for name, position in [
    ('Stop_Listening', (.0, -2.90, .70)),
    ('Stop_Recognition', (-3.65, 2.13, 1.65)),
    ('Stop_Writing', (1.38, 1.95, 4.30)),
    ('Stop_Introductions', (-1.6, 3.24, 2.36)),
    ('Stop_NoticeBoard', (4.34, -1.93, 1.99)),
    ('Stop_SupplyStall', (-3.75, -2.38, 1.62)),
    ('Stop_Weather', (3.8, 5.12, 2.50)),
    ('Stop_Gate', (gx, gy + .27, 2.62)),
    ('Stop_Welcome', (wx, wy - .08, 2.32)),
    ('Stop_Tea', (tx, ty - .75, 1.35)),
    ('Stop_Station', (sx + 1.23, sy - .78, 1.03)),
    ('Stop_Market', (mx + .10, my - .45, 1.3)),
    ('Stop_Clinic', (cx + .35, cy + .3, 2.30)),
    ('Stop_Garden', (garden_x + .35, garden_y + .4, 1.85)),
    ('Stop_Classroom', (class_x, class_y, 1.38)),
    ('Stop_SchoolYard', (yard_x, yard_y, 1.40)),
    ('Stop_Workshop', (work_x, work_y, 1.92)),
    ('Stop_FestivalKitchen', (kitchen.location.x, kitchen.location.y, 1.40)),
    ('Sound_1', (-2.26, -1.36, 1.14)),
    ('Sound_2', (-.10, -1.79, 1.14)),
    ('Sound_3', (2.03, -1.20, 1.14)),
]:
    anchor = bpy.data.objects.new(name, None)
    scene.collection.objects.link(anchor)
    anchor.location = position

world = bpy.data.worlds.new('Dusk ambient')
scene.world = world
world.use_nodes = True
world.node_tree.nodes.get('Background').inputs[0].default_value = (.17, .23, .26, 1)
world.node_tree.nodes.get('Background').inputs[1].default_value = .38
area_light('Warm sunset', (-5.2, -4.3, 8.5), (0, 0, 0), (1, .76, .52), 1750, 6.2)
area_light('Cool rim', (3.7, 6.0, 7.6), (0, 0, 0.5), (.54, .78, 1), 1520, 5.1)
area_light('Soft front fill', (8, -9, 4.5), (0, 0, 0.4), (.78, .90, 1), 390, 5.2)
bpy.ops.object.camera_add(location=(8.4, -14.6, 10.0))
camera = bpy.context.object
camera.name = 'Launch camera'
camera.rotation_euler = (Vector((0, .25, .72)) - camera.location).to_track_quat('-Z', 'Y').to_euler()
camera.data.type = 'ORTHO'
camera.data.ortho_scale = 15.6
scene.camera = camera
scene.render.engine = 'CYCLES'
scene.cycles.samples = 28
scene.cycles.use_denoising = True
scene.render.threads_mode = 'FIXED'
scene.render.threads = 8
scene.render.resolution_x = 1440
scene.render.resolution_y = 900
scene.render.resolution_percentage = 100
scene.view_settings.view_transform = 'AgX'
scene.render.image_settings.file_format = 'PNG'
scene.render.filepath = str(output / 'lantern-courtyard.png')
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(output / 'lantern-courtyard.blend'), check_existing=False)

# A compact asset export exposes the three independent lantern transforms.
bpy.ops.object.select_all(action='DESELECT')
for obj in scene.objects:
    if obj.type in {'MESH', 'CURVE', 'EMPTY'} and obj.name != 'Studio':
        obj.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(output / 'lantern-courtyard.glb'), export_format='GLB',
                          use_selection=True, export_apply=True, export_animations=True, export_extras=True)
if not args.skip_render:
    bpy.ops.render.render(write_still=True)
