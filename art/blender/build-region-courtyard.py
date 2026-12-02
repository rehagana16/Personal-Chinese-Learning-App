"""Build Region 1: Courtyard & School GLB (Draco compressed) with all 6 landmarks."""

import argparse
from math import pi, sin
from pathlib import Path
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from diorama_kit import (  # noqa: E402
    anchor, arched_bridge, barrier_gate, box, build_palette, curved_roof, cylinder,
    export_draco_glb, finish, lantern_post, prop_group, reset_scene, segment, sphere,
    stone_path, stylized_tree, terrace, torus,
)

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--output', type=Path, required=True)
args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])

scene = reset_scene()
pal = build_palette()

# Spacious floating hillside courtyard over dusk water.
cylinder('Region 1 water base', (.5, -.6, -.52), 20.0, .34, pal['water'], vertices=48)
terrace('Courtyard main terrace', .2, -.4, .18, 12.6, 8.8, 1.05, pal['meadow'], pal['slate'], pal['edge'], vertices=16)

# ---------------------------------------------------------------------------
# 1. Lantern Courtyard (first-numbers-1-1) at (-7.8, -4.4)
# ---------------------------------------------------------------------------
lc_x, lc_y = -7.8, -4.4
terrace('Lantern plaza', lc_x, lc_y, .24, 3.1, 2.4, .22, pal['sand'], pal['edge'], vertices=10)


def make_practice_lantern(slot, x, y):
    cylinder('Marker base', (x, y, .26), .64, .12, pal['edge'], vertices=8, bevel=.04)
    cylinder('Marker top', (x, y, .33), .54, .10, pal['porcelain'], vertices=8, bevel=.03)
    for dot in range(slot):
        sphere('Quantity dot', (x + (dot - (slot - 1) / 2) * .18, y - .38, .39), (.05, .05, .02), pal['gold'])
    parent = prop_group(scene, f'Lantern_{slot:02}', (x, y, .36))
    parent['interactive'] = True
    parent['quantity'] = slot
    cylinder('Lantern foot', (0, 0, .11), .28, .20, pal['slate'], vertices=16, bevel=.04, parent=parent)
    cylinder('Lantern collar', (0, 0, .23), .27, .035, pal['gold'], vertices=16, bevel=.012, parent=parent)
    sphere('Lantern shade', (0, 0, .54), (.32, .32, .34), pal['amber'], parent=parent)
    for z, r in [(.32, .20), (.53, .31), (.75, .21)]:
        torus('Lantern hoop', (0, 0, z), r, .014, pal['gold'], parent=parent)
    cylinder('Lantern cap', (0, 0, .86), .16, .06, pal['rough_brass'], vertices=14, parent=parent)
    sphere('Lantern finial', (0, 0, .94), (.055, .055, .07), pal['gold'], parent=parent)
    # Keyframed bounce animation matching Lantern_0X_activate
    base_z = parent.location.z
    for frame, lift, sc in [(1, 0, 1), (7, .14, 1.07), (13, .17, 1.05), (21, 0, 1)]:
        parent.location.z = base_z + lift
        parent.scale = (sc, sc, sc)
        parent.keyframe_insert(data_path='location', frame=frame)
        parent.keyframe_insert(data_path='scale', frame=frame)
    parent.animation_data.action.name = f'Lantern_{slot:02}_activate'
    anchor(scene, f'Sound_{slot}', (x, y, 1.25))


for slot, (dx, dy) in [(1, (-1.75, -.25)), (2, (0.0, -.55)), (3, (1.75, -.15))]:
    make_practice_lantern(slot, lc_x + dx, lc_y + dy)
scene.frame_set(1)
anchor(scene, 'Stop_Listening', (lc_x, lc_y - 1.55, .95))

# ---------------------------------------------------------------------------
# 2. Recognition Bridge & Pond (first-numbers-1-2) at (-2.6, -3.6)
# ---------------------------------------------------------------------------
br_x, br_y = -2.6, -3.6
pond_basin = cylinder('Pond stone basin', (br_x, br_y, .17), 1.65, .22, pal['porcelain'], vertices=36, bevel=.06)
pond_basin.scale.y = .78
pond_water = cylinder('Pond water', (br_x, br_y, .27), 1.50, .05, pal['water'], vertices=36)
pond_water.scale.y = .76
for rx, ry, rr in [(-.45, -.18, .30), (.42, .12, .22), (-.10, .35, .16)]:
    torus('Pond ripple', (br_x + rx, br_y + ry, .305), rr, .01, pal['water_mark'])
bridge_group = prop_group(scene, 'RecognitionBridge', (br_x, br_y, .32))
for index in range(9):
    bx = -1.16 + index * .29
    bz = .18 + .26 * sin(index * pi / 8)
    box('Bridge plank', (bx, 0, bz), (.30, .92, .12), pal['dark_wood'], .025, bridge_group)
    if index % 2 == 0:
        for side in (-.44, .44):
            box('Bridge post', (bx, side, bz + .22), (.08, .08, .46), pal['dark_wood'], .012, bridge_group)
    if index > 0:
        prev_z = .18 + .26 * sin((index - 1) * pi / 8)
        for side in (-.44, .44):
            segment('Bridge rail', (bx - .29, side, prev_z + .42), (bx, side, bz + .42), .038, pal['dark_wood'], parent=bridge_group)
anchor(scene, 'Stop_Recognition', (br_x, br_y, 1.55))

# ---------------------------------------------------------------------------
# 3. Writing Pavilion (first-numbers-1-3) at (3.2, -4.0)
# ---------------------------------------------------------------------------
wp_x, wp_y = 3.2, -4.0
terrace('Pavilion plinth', wp_x, wp_y, .34, 2.55, 1.95, .36, pal['sand_light'], pal['slate'], pal['edge'], vertices=8)
for dx in (-1.55, 1.55):
    for dy in (-1.05, 1.05):
        box('Column plinth', (wp_x + dx, wp_y + dy, .46), (.38, .38, .20), pal['slate'], .03)
        cylinder('Pavilion column', (wp_x + dx, wp_y + dy, 1.48), .10, 1.95, pal['dark_wood'], vertices=14, bevel=.008)
        cylinder('Column collar', (wp_x + dx, wp_y + dy, 2.34), .13, .10, pal['rough_brass'], vertices=14, bevel=.01)
for dy in (-1.08, 1.08):
    box('Pavilion beam x', (wp_x, wp_y + dy, 2.52), (3.55, .16, .20), pal['dark_wood'], .03)
for dx in (-1.58, 1.58):
    box('Pavilion beam y', (wp_x + dx, wp_y, 2.52), (.18, 2.48, .18), pal['dark_wood'], .03)
box('Pavilion ceiling', (wp_x, wp_y, 2.64), (3.85, 2.55, .09), pal['tile'], .05)
curved_roof(scene, 'Primary curved roof', wp_x, wp_y, 2.68, 4.35, 2.95, .95, pal['roof_tiles'])
curved_roof(scene, 'Raised roof cap', wp_x, wp_y, 3.26, 2.45, 1.55, .66, pal['roof_tiles'])
cylinder('Pavilion finial', (wp_x, wp_y, 3.98), .065, .18, pal['gold'], vertices=14)
sphere('Pavilion bead', (wp_x, wp_y, 4.12), (.08, .08, .10), pal['gold'])
for dx in (-.75, .75):
    cylinder('Pavilion lamp cord', (wp_x + dx, wp_y - .96, 2.28), .014, .30, pal['rough_brass'], vertices=8)
    sphere('Pavilion lantern', (wp_x + dx, wp_y - .96, 1.98), (.16, .16, .22), pal['keeper_glow'])
    torus('Pavilion lantern ring', (wp_x + dx, wp_y - .96, 1.97), .165, .016, pal['dark_wood'])
for step in range(3):
    box('Pavilion step', (wp_x, wp_y - 1.48 - step * .24, .30 - step * .05), (1.85 + step * .22, .36, .10), pal['sand_light'], .03)
anchor(scene, 'Stop_Writing', (wp_x, wp_y, 4.35))

# ---------------------------------------------------------------------------
# 4. Village School (introductions-1-1..1-4) at (-6.0, 2.8)
# ---------------------------------------------------------------------------
vs_x, vs_y = -6.0, 2.8
terrace('School floor terrace', vs_x, vs_y, .28, 2.6, 2.0, .24, pal['sand_light'], pal['edge'], vertices=8)
box('Village school floor', (vs_x, vs_y, .34), (2.40, 1.55, .18), pal['sand_light'], .04)
box('Village school rear screen', (vs_x, vs_y + .62, 1.12), (2.25, .14, 1.46), pal['dark_wood'], .035)
for dx in (-1.05, 1.05):
    box('Village school post', (vs_x + dx, vs_y - .52, 1.10), (.14, .14, 1.58), pal['dark_wood'], .02)
curved_roof(scene, 'Village school roof', vs_x, vs_y + .02, 1.82, 2.68, 1.72, .56, pal['roof_tiles'])
box('Student desk', (vs_x, vs_y - .30, .68), (1.02, .48, .14), pal['gold'], .04)
box('Student card', (vs_x, vs_y - .30, .77), (.36, .24, .03), pal['sand_light'], .018)
anchor(scene, 'Stop_Introductions', (vs_x, vs_y, 2.55))

# ---------------------------------------------------------------------------
# 5. School Notice Board (notice-board-1-1..1-2) at (0.6, 2.8)
# ---------------------------------------------------------------------------
nb_x, nb_y = .6, 2.8
terrace('Notice terrace', nb_x, nb_y, .26, 2.45, 1.85, .20, pal['sand'], pal['edge'], vertices=8)
for dx in (-.62, .62):
    box('Notice cedar post', (nb_x + dx, nb_y + .22, 1.02), (.13, .13, 1.66), pal['dark_wood'], .022)
box('Notice board walnut frame', (nb_x, nb_y + .22, 1.40), (1.32, .19, .96), pal['dark_wood'], .05)
box('Notice board paper', (nb_x, nb_y + .11, 1.40), (1.08, .04, .76), pal['sand_light'], .028)
for z, w in ((1.60, .56), (1.41, .74), (1.24, .60)):
    box('Notice brush line', (nb_x, nb_y + .08, z), (w, .016, .035), pal['slate'], .006)
box('Notice board awning', (nb_x, nb_y + .15, 1.98), (1.58, .66, .18), pal['roof_tiles'], .05)
for side, dx in [('Left', -.92), ('Right', .92)]:
    box('Calendar' + side, (nb_x + dx, nb_y - .36, .98), (.62, .11, .70), pal['sand_light'], .035)
    box('Calendar binding', (nb_x + dx, nb_y - .42, 1.22), (.62, .04, .13), pal['dark_wood'], .018)
    for mark in range(1 if side == 'Left' else 2):
        box('Calendar date', (nb_x + dx - .08 + .15 * mark, nb_y - .425, .96), (.07, .035, .18), pal['slate'], .01)
clock = cylinder('SchoolClock', (nb_x, nb_y + .06, 2.38), .36, .12, pal['sand_light'], vertices=24, bevel=.02)
clock.rotation_euler.x = pi / 2
segment('Minute hand', (nb_x, nb_y - .02, 2.38), (nb_x, nb_y - .02, 2.65), .022, pal['slate'])
segment('Hour hand', (nb_x, nb_y - .02, 2.38), (nb_x + .16, nb_y - .02, 2.47), .023, pal['dark_wood'])
sphere('SchoolBell', (nb_x - .92, nb_y - .36, 1.88), (.24, .24, .29), pal['gold'])
cylinder('Bell rim', (nb_x - .92, nb_y - .36, 1.71), .27, .08, pal['rough_brass'], vertices=20)
anchor(scene, 'Stop_NoticeBoard', (nb_x, nb_y + .22, 2.85))

# Calendar & Exact-Time Stand (notice-board-1-3) on the sunlit south terrace opposite Notice Board
cal_x, cal_y = .4, -.4
terrace('Calendar stand terrace', cal_x, cal_y, .26, 2.25, 1.45, .20, pal['sand_light'], pal['edge'], vertices=8)
box('Calendar stand base', (cal_x, cal_y, .62), (2.55, .76, .74), pal['dark_wood'], .04)
box('Calendar stand top', (cal_x, cal_y, 1.02), (2.68, .88, .10), pal['sand'], .03)
c_early = prop_group(scene, 'CalEarlyClock', (cal_x - .84, cal_y, 1.08))
box('Early clock plinth', (0, 0, .06), (.42, .26, .12), pal['dark_wood'], .02, c_early)
early_dial = cylinder('Early clock dial', (0, 0, .30), .24, .10, pal['sand_light'], vertices=24, bevel=.02, parent=c_early)
early_dial.rotation_euler.x = pi / 2
early_rim = torus('Early clock rim', (0, 0, .30), .24, .022, pal['gold'], parent=c_early)
early_rim.rotation_euler.x = pi / 2
segment('Early clock hand 1', (0, -.06, .30), (0, -.06, .47), .016, pal['slate'], parent=c_early)
segment('Early clock hand 2', (0, -.06, .30), (.11, -.06, .37), .017, pal['dark_wood'], parent=c_early)
sphere('Early bell left', (-.16, 0, .54), (.07, .07, .06), pal['gold'], parent=c_early)
sphere('Early bell right', (.16, 0, .54), (.07, .07, .06), pal['gold'], parent=c_early)
c_half = prop_group(scene, 'CalHalfDial', (cal_x, cal_y, 1.08))
cylinder('Half glass base', (0, 0, .04), .22, .08, pal['dark_wood'], vertices=20, parent=c_half)
cylinder('Half glass top', (0, 0, .48), .22, .08, pal['dark_wood'], vertices=20, parent=c_half)
cylinder('Half glass column', (0, 0, .26), .16, .38, pal['porcelain'], vertices=20, parent=c_half)
cylinder('Half sand lower', (0, 0, .16), .13, .16, pal['amber'], vertices=18, parent=c_half)
torus('Half brass waist', (0, 0, .26), .165, .022, pal['gold'], parent=c_half)
for hx in (-.17, .17):
    cylinder('Half pillar rod', (hx, 0, .26), .022, .40, pal['rough_brass'], vertices=10, parent=c_half)
c_late = prop_group(scene, 'CalLateLantern', (cal_x + .84, cal_y, 1.08))
box('Late lantern base', (0, 0, .06), (.38, .38, .12), pal['slate'], .02, c_late)
sphere('Late lantern globe', (0, 0, .32), (.22, .22, .24), pal['amber'], parent=c_late)
for lz, lr in [(.18, .15), (.32, .22), (.46, .15)]:
    torus('Late lantern ring', (0, 0, lz), lr, .016, pal['gold'], parent=c_late)
cylinder('Late lantern cap', (0, 0, .55), .14, .06, pal['dark_wood'], vertices=16, parent=c_late)
sphere('Late lantern finial', (0, 0, .61), (.045, .045, .055), pal['gold'], parent=c_late)
c_bd = prop_group(scene, 'CalScheduleBoard', (cal_x, cal_y - .48, .92))
box('Calendar timing placard', (0, 0, 0), (.88, .07, .32), pal['sand_light'], .02, c_bd)
box('Calendar timing header', (0, -.04, .06), (.56, .012, .028), pal['amber'], .005, c_bd)

# ---------------------------------------------------------------------------
# 6. Supply Stall Plaza (supply-stall-1-1 + supply-stall-1-2) at (7.4, 1.8)
# ---------------------------------------------------------------------------
st_x, st_y = 6.6, 2.4
terrace('Stall terrace', 7.6, 1.6, .26, 3.6, 2.6, .22, pal['sand'], pal['edge'], vertices=10)
box('SupplyCounter', (st_x, st_y, .64), (1.72, .78, .68), pal['dark_wood'], .045)
box('Stall counter top', (st_x, st_y, 1.02), (1.86, .90, .11), pal['sand_light'], .035)
box('BookStock', (st_x - .42, st_y, 1.15), (.52, .42, .12), pal['porcelain'], .02)
box('Paper pages', (st_x - .42, st_y, 1.23), (.48, .38, .05), pal['sand_light'], .01)
box('Cloth cover', (st_x - .42, st_y, 1.27), (.52, .42, .035), pal['porcelain'], .01)
cylinder('PenStock', (st_x + .45, st_y, 1.22), .13, .30, pal['gold'], vertices=18)
for offset in [-.06, 0, .06]:
    segment('Brush pen', (st_x + .45 + offset, st_y, 1.30), (st_x + .45 + offset * 1.5, st_y + .02, 1.58 + offset), .022, pal['slate'])

# Size display shelf (supply-stall-1-2) cleanly set in the front-right of the Stall plaza.
sh_x, sh_y = 8.4, .2
box('Size display base', (sh_x, sh_y, .62), (2.86, .74, .78), pal['dark_wood'], .05)
box('Size display shelf', (sh_x, sh_y, 1.04), (3.00, .92, .10), pal['sand'], .035)
for name, dx, sc in [('Large', -1.02, 1.0), ('Small', -.30, .64)]:
    bag = prop_group(scene, 'Size' + name + 'Bag', (sh_x + dx, sh_y, 1.09))
    bag.scale = (sc,) * 3
    box('Canvas schoolbag', (0, 0, .36), (.64, .32, .72), pal['porcelain'], .08, bag)
    box('Front pocket', (0, -.17, .22), (.47, .12, .27), pal['edge'], .04, bag)
    box('Pocket zip', (0, -.24, .30), (.39, .018, .025), pal['gold'], .008, bag)
    torus('Bag loop', (0, 0, .74), .105, .028, pal['dark_wood'], bag).rotation_euler.x = pi / 2
for name, dx, sc in [('Large', .40, 1.0), ('Small', 1.08, .62)]:
    mug = prop_group(scene, 'Size' + name + 'Cup', (sh_x + dx, sh_y, 1.09))
    mug.scale = (sc,) * 3
    cylinder('Amber cup', (0, 0, .24), .22, .48, pal['gold'], vertices=20, parent=mug, bevel=.03)
    cylinder('Cup inside', (0, 0, .483), .19, .012, pal['dark_wood'], vertices=18, parent=mug)
    torus('Cream lip', (0, 0, .49), .204, .02, pal['sand_light'], mug)
    torus('Cup handle', (.225, 0, .25), .105, .032, pal['gold'], mug).rotation_euler.x = pi / 2
tag = prop_group(scene, 'SizeShelfLabel', (sh_x, sh_y - .48, .92))
box('Ivory stock label', (0, 0, 0), (.84, .07, .30), pal['sand_light'], .022, tag)
for z, width in [(.048, .55), (-.048, .38)]:
    box('Stock label print', (0, -.04, z), (width, .012, .024), pal['slate'], .004, tag)
anchor(scene, 'Stop_SupplyStall', (7.5, 1.4, 2.05))

# ---------------------------------------------------------------------------
# Roads, progression barriers, lantern posts & autumn trees
# ---------------------------------------------------------------------------
stone_path(scene, 'Courtyard', [
    (lc_x, lc_y, .24),
    (br_x, br_y, .24),
    (wp_x, wp_y, .24),
    (vs_x, vs_y - 1.2, .24),
    (nb_x, nb_y - 1.2, .24),
    (7.2, 1.2, .24),
], .56, pal)

for b_name, bx, by, ang in [
    ('Barrier_Recognition', -5.1, -4.0, .15),
    ('Barrier_Writing', .2, -3.8, -.08),
    ('Barrier_Introductions', -4.2, -.4, 1.15),
    ('Barrier_NoticeBoard', -2.6, 2.2, .0),
    ('Barrier_SupplyStall', 3.8, 2.1, -.18),
]:
    barrier_gate(scene, b_name, (bx, by, .22), ang, pal, span=1.30, height=1.42)

for idx, (tx, ty, h, sp) in enumerate([
    (-10.4, -2.0, 2.10, 1.15), (-9.6, 2.8, 1.95, 1.05),
    (-2.8, 5.4, 2.20, 1.20), (4.2, 5.2, 2.05, 1.10),
    (10.6, 3.8, 2.15, 1.15), (7.6, -4.6, 1.90, 1.05),
    (-5.4, -7.2, 1.85, .98),
]):
    stylized_tree(scene, f'Courtyard tree {idx}', (tx, ty, .22), h, sp, pal, seed=200 + idx)

for idx, (lx, ly) in enumerate([
    (-6.0, -5.6), (-.4, -5.0), (5.4, -2.4), (-3.8, 1.6), (3.0, 1.6), (9.8, 2.4),
]):
    lantern_post(scene, f'Courtyard lantern {idx}', (lx, ly, .24), pal, scale=.92)

required = [
    'Stop_Listening', 'Stop_Recognition', 'Stop_Writing',
    'Stop_Introductions', 'Stop_NoticeBoard', 'Stop_SupplyStall',
    'Sound_1', 'Sound_2', 'Sound_3',
    'Lantern_01', 'Lantern_02', 'Lantern_03',
    'Bridge plank', 'Primary curved roof',
    'Village school roof', 'Student desk', 'Student card',
    'Notice board paper', 'Notice board walnut frame', 'Notice board awning',
    'CalendarLeft', 'CalendarRight', 'SchoolClock', 'SchoolBell',
    'CalEarlyClock', 'CalHalfDial', 'CalLateLantern', 'CalScheduleBoard',
    'SupplyCounter', 'BookStock', 'PenStock',
    'SizeLargeBag', 'SizeSmallBag', 'SizeLargeCup', 'SizeSmallCup', 'SizeShelfLabel',
    'Barrier_Recognition', 'Barrier_Writing', 'Barrier_Introductions',
    'Barrier_NoticeBoard', 'Barrier_SupplyStall',
    'Path_Courtyard_00', 'Path_Courtyard_05',
]
export_draco_glb(scene, args.output.resolve(), required)
