"""Build Region 3: Market & Station Quarter GLB (Draco compressed) with 4 landmarks."""

import argparse
from math import pi
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from diorama_kit import (  # noqa: E402
    anchor, barrier_gate, box, build_palette, curved_roof, cylinder,
    export_draco_glb, lantern_post, prop_group, reset_scene, segment, sphere,
    stone_path, stylized_tree, terrace, torus,
)

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--output', type=Path, required=True)
args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])

scene = reset_scene()
pal = build_palette()

# Bustling lantern market waterfront terrace over dusk water.
cylinder('Region 3 water base', (0.0, 0.0, -.52), 21.5, .34, pal['water'], vertices=48)
terrace('Market quarter main terrace', 0.0, 0.0, .18, 13.4, 9.2, 1.05, pal['meadow'], pal['slate'], pal['edge'], vertices=16)

# ---------------------------------------------------------------------------
# 1. Tea House (tea-house-1-1 & 1-2) at (-7.2, -3.4)
# ---------------------------------------------------------------------------
th_x, th_y = -7.2, -3.4
terrace('Tea house terrace', th_x, th_y, .28, 3.2, 2.5, .24, pal['sand_light'], pal['edge'], vertices=10)
for dx in (-1.35, 1.35):
    for dy in (-1.00, 1.00):
        cylinder('Tea pillar', (th_x + dx, th_y + dy, 1.26), .085, 1.65, pal['dark_wood'], vertices=14)
curved_roof(scene, 'TeaRoof', th_x, th_y, 2.08, 3.55, 2.75, .86, pal['roof_tiles'])
box('Tea counter', (th_x, th_y - .15, .64), (2.40, .82, .60), pal['dark_wood'], .04)
box('Tea counter top', (th_x, th_y - .15, .98), (2.52, .94, .09), pal['sand'], .03)
for name, dx, food_mat, drink_mat in [
    ('TrayAppleTea', -.88, pal['amber'], pal['jade']),
    ('TrayAppleWater', -.30, pal['amber'], pal['porcelain']),
    ('TrayBreadTea', .30, pal['sand_light'], pal['jade']),
    ('TrayBreadWater', .88, pal['sand_light'], pal['porcelain']),
]:
    tray = prop_group(scene, name, (th_x + dx, th_y - .15, 1.05))
    box(name + ' board', (0, 0, .02), (.48, .56, .04), pal['tile'], .012, tray)
    sphere(name + ' food', (-.09, 0, .12), (.11, .11, .10), food_mat, parent=tray)
    cylinder(name + ' cup', (.11, 0, .14), .08, .20, drink_mat, vertices=14, parent=tray)
t_slip = prop_group(scene, 'TeaSlip', (th_x, th_y - .66, .90))
box('Tea tray slip', (0, 0, 0), (.84, .07, .28), pal['sand_light'], .02, t_slip)
box('Tea slip line', (0, -.04, .03), (.52, .012, .024), pal['slate'], .004, t_slip)
anchor(scene, 'Stop_Tea', (th_x, th_y, 3.20))

# Daily Meals Table (tea-house-1-2) at (-8.8, -.1)
ml_x, ml_y = -8.8, -.1
box('Meal table base', (ml_x, ml_y, .60), (2.50, .78, .74), pal['dark_wood'], .04)
box('Meal table top', (ml_x, ml_y, 1.00), (2.64, .90, .10), pal['sand_light'], .03)
for name, dx, bowl_mat in [
    ('MealBreakfast', -.82, pal['amber']),
    ('MealLunch', 0.0, pal['porcelain']),
    ('MealDinner', .82, pal['gold']),
]:
    m_set = prop_group(scene, name, (ml_x + dx, ml_y, 1.06))
    box(name + ' mat', (0, 0, .02), (.60, .48, .04), pal['slate'], .01, m_set)
    cylinder(name + ' bowl', (0, 0, .14), .18, .20, bowl_mat, vertices=18, parent=m_set)
    sphere(name + ' dish', (0, 0, .24), (.14, .14, .08), pal['sand_light'], parent=m_set)
m_menu = prop_group(scene, 'MealMenu', (ml_x, ml_y - .48, .92))
box('Meal menu card', (0, 0, 0), (.84, .07, .30), pal['sand_light'], .02, m_menu)
box('Meal menu line', (0, -.04, .04), (.54, .012, .025), pal['slate'], .004, m_menu)

# ---------------------------------------------------------------------------
# 2. Village Station (village-station-1-1 & 1-2) at (-0.8, -3.6)
# ---------------------------------------------------------------------------
st_x, st_y = -.8, -3.6
terrace('Station terrace', st_x, st_y, .28, 3.4, 2.5, .24, pal['sand'], pal['edge'], vertices=10)
box('Station platform', (st_x, st_y, .42), (3.10, 1.75, .26), pal['sand_light'], .04)
for dx in (-1.30, 1.30):
    box('Station pillar', (st_x + dx, st_y + .62, 1.32), (.16, .16, 1.66), pal['dark_wood'], .02)
curved_roof(scene, 'Station canopy', st_x, st_y + .35, 2.12, 3.40, 1.60, .62, pal['roof_tiles'])
box('StationBoard', (st_x, st_y + .62, 1.44), (2.25, .14, .82), pal['slate'], .03)
for idx, (name, dx) in enumerate([('StationClock1', -.72), ('StationClock2', 0.0), ('StationClock3', .72)]):
    clk = prop_group(scene, name, (st_x + dx, st_y + .52, 1.50))
    c_face = cylinder(name + ' face', (0, 0, 0), .24, .07, pal['sand_light'], vertices=20, parent=clk)
    c_face.rotation_euler.x = pi / 2
    segment(name + ' hand', (0, -.05, 0), (.06 * (idx + 1), -.05, .14), .02, pal['dark_wood'], parent=clk)
# Miniature transport models on front ledge
tr = prop_group(scene, 'StationTrain', (st_x - .88, st_y - .35, .64))
box('Train carriage', (0, 0, .18), (.64, .30, .30), pal['porcelain'], .03, tr)
box('Train roof', (0, 0, .35), (.60, .28, .06), pal['slate'], .02, tr)
pl = prop_group(scene, 'StationPlane', (st_x, st_y - .35, .64))
box('Plane body', (0, 0, .18), (.62, .16, .16), pal['sand_light'], .03, pl)
box('Plane wings', (0, 0, .18), (.20, .66, .05), pal['porcelain'], .015, pl)
tx = prop_group(scene, 'StationTaxi', (st_x + .88, st_y - .35, .64))
box('Taxi body', (0, 0, .14), (.54, .32, .22), pal['amber'], .03, tx)
box('Taxi cab', (0, 0, .28), (.32, .28, .12), pal['gold'], .02, tx)
tkt = prop_group(scene, 'StationTicket', (st_x, st_y - .88, .72))
box('Station ticket board', (0, 0, 0), (.84, .07, .30), pal['sand_light'], .02, tkt)
anchor(scene, 'Stop_Station', (st_x, st_y + .35, 3.00))

# Travel Routes Board (village-station-1-2) at (1.6, -5.8)
tr_x, tr_y = 1.6, -5.8
box('Trip stand base', (tr_x, tr_y, .60), (2.55, .76, .74), pal['dark_wood'], .04)
box('Trip stand shelf', (tr_x, tr_y, 1.00), (2.68, .88, .10), pal['sand'], .03)
for name, dx, roof_mat in [
    ('TripSchool', -.84, pal['porcelain']),
    ('TripHospital', 0.0, pal['sand_light']),
    ('TripHome', .84, pal['amber']),
]:
    model = prop_group(scene, name, (tr_x + dx, tr_y, 1.06))
    box(name + ' walls', (0, 0, .22), (.52, .42, .42), pal['sand'], .02, model)
    curved_roof(scene, name + ' roof', 0, 0, .44, .68, .54, .24, roof_mat, parent=model)
t_board = prop_group(scene, 'TripBoard', (tr_x, tr_y - .48, .92))
box('Trip board placard', (0, 0, 0), (.84, .07, .30), pal['sand_light'], .02, t_board)

# ---------------------------------------------------------------------------
# 3. Market (market-1-1 & 1-2) at (6.4, -0.6)
# ---------------------------------------------------------------------------
mk_x, mk_y = 6.4, -.6
terrace('Market terrace', mk_x, mk_y, .28, 3.5, 2.8, .24, pal['sand_light'], pal['edge'], vertices=10)
for dx in (-1.35, 1.35):
    box('Market post', (mk_x + dx, mk_y + .42, 1.24), (.14, .14, 1.72), pal['dark_wood'], .02)
curved_roof(scene, 'MarketAwning', mk_x, mk_y + .15, 2.08, 3.40, 1.95, .64, pal['porcelain'])
box('Market counter', (mk_x, mk_y - .10, .64), (2.56, .88, .60), pal['dark_wood'], .04)
box('Market counter top', (mk_x, mk_y - .10, .98), (2.68, .98, .09), pal['sand'], .03)
mk_milk = prop_group(scene, 'MarketMilk', (mk_x - .86, mk_y - .10, 1.05))
cylinder('Milk bottle', (0, 0, .20), .12, .40, pal['sand_light'], vertices=16, parent=mk_milk)
cylinder('Milk cap', (0, 0, .42), .09, .06, pal['porcelain'], vertices=14, parent=mk_milk)
mk_bread = prop_group(scene, 'MarketBread', (mk_x, mk_y - .10, 1.05))
sphere('Bread loaf', (0, 0, .16), (.26, .18, .15), pal['amber'], parent=mk_bread)
mk_cup = prop_group(scene, 'MarketCup', (mk_x + .86, mk_y - .10, 1.05))
cylinder('Market mug', (0, 0, .18), .15, .34, pal['gold'], vertices=18, parent=mk_cup)
torus('Market mug handle', (.16, 0, .18), .08, .022, pal['gold'], parent=mk_cup).rotation_euler.x = pi / 2
for name, dx in [('MarketPrice3', -.86), ('MarketPrice5', 0.0), ('MarketPrice8', .86)]:
    tag = prop_group(scene, name, (mk_x + dx, mk_y - .58, .88))
    box(name + ' plaque', (0, 0, 0), (.42, .06, .24), pal['gold'], .015, tag)
m_lbl = prop_group(scene, 'MarketLabels', (mk_x, mk_y - .66, .58))
box('Market labels sheet', (0, 0, 0), (.92, .06, .26), pal['sand_light'], .018, m_lbl)
anchor(scene, 'Stop_Market', (mk_x, mk_y + .15, 2.95))

# Stock & Value Counter (market-1-2) at (8.4, 2.8)
sh_x, sh_y = 8.4, 2.8
box('Shop counter base', (sh_x, sh_y, .60), (2.55, .76, .74), pal['dark_wood'], .04)
box('Shop counter top', (sh_x, sh_y, 1.00), (2.68, .88, .10), pal['sand_light'], .03)
s_cl = prop_group(scene, 'ShopClothes', (sh_x - .84, sh_y, 1.06))
box('Folded tunic', (0, 0, .14), (.52, .42, .26), pal['porcelain'], .03, s_cl)
box('Tunic sash', (0, 0, .16), (.54, .12, .28), pal['gold'], .015, s_cl)
s_fr = prop_group(scene, 'ShopFruit', (sh_x, sh_y, 1.06))
cylinder('Fruit basket', (0, 0, .12), .26, .22, pal['tile'], vertices=18, parent=s_fr)
for fx, fy in [(-.08, -.05), (.09, -.04), (0.0, .08)]:
    sphere('Fruit orb', (fx, fy, .26), (.09, .09, .09), pal['amber'], parent=s_fr)
s_ph = prop_group(scene, 'ShopPhone', (sh_x + .84, sh_y, 1.06))
box('Phone display', (0, 0, .24), (.26, .08, .44), pal['slate'], .02, s_ph)
box('Phone screen', (0, -.045, .24), (.20, .02, .34), pal['porcelain'], .008, s_ph)
s_tag = prop_group(scene, 'ShopTag', (sh_x, sh_y - .48, .92))
box('Shop tag board', (0, 0, 0), (.84, .07, .30), pal['sand_light'], .02, s_tag)

# Boutique Clothes & Pets Stand (market-1-3) south of Market at (7.2, -3.8)
pt_x, pt_y = 7.2, -3.8
terrace('Shop pets terrace', pt_x, pt_y, .26, 2.25, 1.45, .20, pal['sand_light'], pal['edge'], vertices=8)
box('Pets stand base', (pt_x, pt_y, .62), (2.55, .76, .74), pal['dark_wood'], .04)
box('Pets stand top', (pt_x, pt_y, 1.02), (2.68, .88, .10), pal['sand'], .03)
p_cl = prop_group(scene, 'PetClothes', (pt_x - .84, pt_y, 1.08))
box('Garment tunic', (0, 0, .18), (.50, .38, .30), pal['jade'], .03, p_cl)
box('Garment trim', (0, 0, .20), (.52, .12, .32), pal['gold'], .015, p_cl)
p_cat = prop_group(scene, 'PetCat', (pt_x, pt_y, 1.08))
sphere('Cat body', (0, 0, .16), (.16, .18, .16), pal['porcelain'], parent=p_cat)
sphere('Cat head', (0, -.06, .34), (.12, .12, .11), pal['porcelain'], parent=p_cat)
for ex in (-.07, .07):
    box('Cat ear', (ex, -.06, .45), (.045, .04, .07), pal['porcelain'], .01, p_cat)
p_dog = prop_group(scene, 'PetDog', (pt_x + .84, pt_y, 1.08))
sphere('Dog body', (0, 0, .16), (.17, .22, .16), pal['amber'], parent=p_dog)
sphere('Dog head', (0, -.08, .35), (.13, .14, .12), pal['amber'], parent=p_dog)
torus('Dog collar', (0, -.04, .26), .11, .02, pal['gold'], parent=p_dog)
for ex in (-.10, .10):
    box('Dog ear', (ex, -.08, .34), (.045, .06, .11), pal['dark_wood'], .01, p_dog)
p_bd = prop_group(scene, 'PetPickBoard', (pt_x, pt_y - .48, .92))
box('Pets pick placard', (0, 0, 0), (.88, .07, .32), pal['sand_light'], .02, p_bd)
box('Pets pick header', (0, -.04, .06), (.56, .012, .028), pal['amber'], .005, p_bd)

# ---------------------------------------------------------------------------
# 4. Clinic (clinic-1-1 & 1-2) at (-2.2, 4.0)
# ---------------------------------------------------------------------------
cl_x, cl_y = -2.2, 4.0
terrace('Clinic terrace', cl_x, cl_y, .30, 3.4, 2.5, .24, pal['sand_light'], pal['edge'], vertices=10)
for dx in (-1.35, 1.35):
    for dy in (-.95, .95):
        cylinder('Clinic post', (cl_x + dx, cl_y + dy, 1.24), .085, 1.62, pal['dark_wood'], vertices=14)
curved_roof(scene, 'Clinic roof', cl_x, cl_y, 2.04, 3.55, 2.60, .82, pal['jade'])
sign = prop_group(scene, 'ClinicSign', (cl_x, cl_y - 1.05, 1.92))
box('Clinic emblem plaque', (0, 0, 0), (.68, .10, .44), pal['sand_light'], .02, sign)
box('Clinic cross h', (0, -.06, 0), (.26, .03, .08), pal['jade'], .006, sign)
box('Clinic cross v', (0, -.06, 0), (.08, .03, .26), pal['jade'], .006, sign)
c_doc = prop_group(scene, 'ClinicDoctor', (cl_x - .86, cl_y - .15, .36))
cylinder('Doctor coat', (0, 0, .36), .20, .70, pal['sand_light'], vertices=16, parent=c_doc)
sphere('Doctor head', (0, 0, .84), (.15, .15, .16), pal['amber'], parent=c_doc)
c_bed = prop_group(scene, 'ClinicBed', (cl_x, cl_y - .15, .36))
box('Rest cot frame', (0, 0, .24), (.82, .56, .28), pal['dark_wood'], .025, c_bed)
box('Rest blanket', (0, 0, .42), (.76, .50, .12), pal['porcelain'], .02, c_bed)
c_wat = prop_group(scene, 'ClinicWater', (cl_x + .86, cl_y - .15, .36))
box('Kettle stand', (0, 0, .26), (.50, .46, .48), pal['tile'], .025, c_wat)
cylinder('Warm water jug', (0, 0, .66), .14, .32, pal['porcelain'], vertices=16, parent=c_wat)
c_clip = prop_group(scene, 'ClinicClipboard', (cl_x, cl_y - .86, .84))
box('Patient clipboard', (0, 0, 0), (.78, .07, .32), pal['sand_light'], .02, c_clip)
anchor(scene, 'Stop_Clinic', (cl_x, cl_y, 3.15))

# Care & Comfort Table (clinic-1-2) at (-6.0, 4.6)
ca_x, ca_y = -6.0, 4.6
box('Care table base', (ca_x, ca_y, .60), (2.50, .76, .74), pal['dark_wood'], .04)
box('Care table top', (ca_x, ca_y, 1.00), (2.64, .88, .10), pal['sand'], .03)
ca_doc = prop_group(scene, 'CareDoctor', (ca_x - .82, ca_y, 1.06))
cylinder('Care kit', (0, 0, .18), .20, .34, pal['jade'], vertices=16, parent=ca_doc)
ca_slp = prop_group(scene, 'CareSleep', (ca_x, ca_y, 1.06))
box('Care pillow', (0, 0, .12), (.52, .34, .20), pal['sand_light'], .05, ca_slp)
ca_wat = prop_group(scene, 'CareWater', (ca_x + .82, ca_y, 1.06))
cylinder('Care carafe', (0, 0, .20), .14, .38, pal['porcelain'], vertices=16, parent=ca_wat)
ca_card = prop_group(scene, 'CareCard', (ca_x, ca_y - .48, .92))
box('Care note card', (0, 0, 0), (.82, .07, .30), pal['sand_light'], .02, ca_card)

# ---------------------------------------------------------------------------
# Paths, progression barriers, lantern posts & autumn trees
# ---------------------------------------------------------------------------
stone_path(scene, 'Market', [
    (th_x, th_y, .24),
    (st_x, st_y - 1.1, .24),
    (mk_x, mk_y - 1.0, .24),
    (cl_x, cl_y - 1.2, .24),
], .58, pal)

barrier_gate(scene, 'Barrier_Station', (-4.0, -3.6, .22), -.04, pal, span=1.32, height=1.42)
barrier_gate(scene, 'Barrier_Market', (2.8, -2.5, .22), .45, pal, span=1.32, height=1.42)
barrier_gate(scene, 'Barrier_Clinic', (1.8, 1.9, .22), 2.55, pal, span=1.32, height=1.42)

for idx, (tx, ty, h, sp) in enumerate([
    (-11.2, -3.4, 2.10, 1.12), (-10.4, 4.0, 2.00, 1.08),
    (2.4, 6.2, 2.20, 1.18), (11.0, -1.2, 2.05, 1.10),
    (8.0, -5.6, 1.95, 1.05), (-4.2, -6.8, 1.90, 1.00),
]):
    stylized_tree(scene, f'Market tree {idx}', (tx, ty, .22), h, sp, pal, seed=400 + idx)

for idx, (lx, ly) in enumerate([
    (-5.2, -4.8), (1.4, -2.2), (4.6, -2.6), (4.2, 2.4), (-4.2, 2.2),
]):
    lantern_post(scene, f'Market lantern {idx}', (lx, ly, .24), pal, scale=.92)

required = [
    'Stop_Tea', 'Stop_Station', 'Stop_Market', 'Stop_Clinic',
    'TeaRoof', 'TrayAppleTea', 'TrayAppleWater', 'TrayBreadTea', 'TrayBreadWater', 'TeaSlip',
    'MealBreakfast', 'MealLunch', 'MealDinner', 'MealMenu',
    'StationBoard', 'StationTrain', 'StationPlane', 'StationTaxi',
    'StationClock1', 'StationClock2', 'StationClock3', 'StationTicket',
    'TripSchool', 'TripHospital', 'TripHome', 'TripBoard',
    'MarketAwning', 'MarketMilk', 'MarketBread', 'MarketCup',
    'MarketPrice3', 'MarketPrice5', 'MarketPrice8', 'MarketLabels',
    'ShopClothes', 'ShopFruit', 'ShopPhone', 'ShopTag',
    'PetClothes', 'PetCat', 'PetDog', 'PetPickBoard',
    'ClinicSign', 'ClinicDoctor', 'ClinicBed', 'ClinicWater', 'ClinicClipboard',
    'CareDoctor', 'CareSleep', 'CareWater', 'CareCard',
    'Barrier_Station', 'Barrier_Market', 'Barrier_Clinic',
    'Path_Market_00', 'Path_Market_03',
]
export_draco_glb(scene, args.output.resolve(), required)
