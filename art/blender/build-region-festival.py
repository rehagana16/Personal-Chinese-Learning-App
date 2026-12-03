"""Build Region 5: Crafts & Festival Hall GLB (Draco compressed) with 2 landmarks + reserved future plots."""

import argparse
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

# Golden-lantern festival hilltop overlooking dusk water.
cylinder('Region 5 water base', (0.0, 0.0, -.52), 19.5, .34, pal['water'], vertices=48)
terrace('Festival hall main terrace', 0.0, 0.0, .18, 11.4, 7.8, 1.05, pal['meadow'], pal['slate'], pal['edge'], vertices=16)

# ---------------------------------------------------------------------------
# 1. Workshop (workshop-1-1, plus reserved open plaza for workshop-1-2) at (-4.8, -0.6)
# ---------------------------------------------------------------------------
wk_x, wk_y = -4.8, -.6
terrace('Workshop terrace', wk_x, wk_y, .30, 3.5, 2.7, .26, pal['sand'], pal['edge'], vertices=10)
for dx in (-1.45, 1.45):
    for dy in (-1.05, 1.05):
        cylinder('Workshop pillar', (wk_x + dx, wk_y + dy, 1.28), .09, 1.66, pal['dark_wood'], vertices=14)
curved_roof(scene, 'Workshop roof', wk_x, wk_y, 2.12, 3.75, 2.80, .86, pal['roof_tiles'])
box('WorkRoster', (wk_x, wk_y + .72, 1.38), (2.05, .14, .82), pal['slate'], .03)
box('Workshop bench', (wk_x, wk_y - .20, .64), (2.45, .82, .58), pal['tile'], .04)

# Three workplace miniatures
w_sc = prop_group(scene, 'WorkSchool', (wk_x - .82, wk_y - .20, .96))
box('Work school hall', (0, 0, .20), (.52, .42, .38), pal['sand_light'], .02, w_sc)
curved_roof(scene, 'Work school roof', 0, 0, .40, .68, .54, .22, pal['porcelain'], parent=w_sc)
w_ho = prop_group(scene, 'WorkHospital', (wk_x, wk_y - .20, .96))
box('Work hospital hall', (0, 0, .22), (.54, .44, .42), pal['sand_light'], .02, w_ho)
box('Work hospital cross h', (0, -.23, .24), (.20, .03, .06), pal['jade'], .005, w_ho)
box('Work hospital cross v', (0, -.23, .24), (.06, .03, .20), pal['jade'], .005, w_ho)
w_co = prop_group(scene, 'WorkCompany', (wk_x + .82, wk_y - .20, .96))
box('Work company tower', (0, 0, .28), (.48, .42, .54), pal['slate'], .02, w_co)
box('Work company trim', (0, -.22, .34), (.34, .03, .16), pal['gold'], .008, w_co)
anchor(scene, 'Stop_Workshop', (wk_x, wk_y, 3.25))

# Occupations & Daily Work Schedule Stand (workshop-1-2) on the reserved south craft terrace
jb_x, jb_y = -5.4, -4.4
terrace('Workshop jobs terrace', jb_x, jb_y, .26, 2.3, 1.5, .20, pal['sand_light'], pal['edge'], vertices=8)
box('Job stand base', (jb_x, jb_y, .62), (2.55, .76, .74), pal['dark_wood'], .04)
box('Job stand top', (jb_x, jb_y, 1.02), (2.68, .88, .10), pal['sand'], .03)
j_tc = prop_group(scene, 'JobTeacher', (jb_x - .84, jb_y, 1.08))
box('Teacher board frame', (0, .06, .28), (.54, .10, .46), pal['dark_wood'], .02, j_tc)
box('Teacher slate', (0, .00, .28), (.44, .04, .34), pal['slate'], .01, j_tc)
box('Teacher book', (0, -.16, .06), (.34, .22, .08), pal['porcelain'], .012, j_tc)
j_dr = prop_group(scene, 'JobDoctor', (jb_x, jb_y, 1.08))
box('Doctor medical chest', (0, 0, .18), (.52, .38, .32), pal['sand_light'], .025, j_dr)
box('Doctor cross h', (0, -.20, .18), (.22, .03, .07), pal['jade'], .005, j_dr)
box('Doctor cross v', (0, -.20, .18), (.07, .03, .22), pal['jade'], .005, j_dr)
box('Doctor handle', (0, 0, .37), (.24, .06, .06), pal['gold'], .01, j_dr)
j_of = prop_group(scene, 'JobOffice', (jb_x + .84, jb_y, 1.08))
box('Office briefcase', (0, 0, .20), (.54, .22, .36), pal['tile'], .025, j_of)
box('Office clasp', (0, -.12, .22), (.16, .04, .08), pal['gold'], .008, j_of)
box('Office ledger', (0, .18, .06), (.42, .24, .08), pal['amber'], .012, j_of)
j_bd = prop_group(scene, 'JobScheduleBoard', (jb_x, jb_y - .48, .92))
box('Job schedule placard', (0, 0, 0), (.88, .07, .32), pal['sand_light'], .02, j_bd)
box('Job schedule header', (0, -.04, .06), (.56, .012, .028), pal['gold'], .005, j_bd)

# ---------------------------------------------------------------------------
# 2. Festival Kitchen (festival-kitchen-1-1, plus reserved plot for 1-2) at (4.6, 0.8)
# ---------------------------------------------------------------------------
fk_x, fk_y = 4.6, .8
terrace('Festival kitchen terrace', fk_x, fk_y, .34, 3.6, 2.8, .32, pal['sand_light'], pal['slate'], pal['edge'], vertices=10)
for dx in (-1.50, 1.50):
    for dy in (-1.08, 1.08):
        box('Kitchen plinth', (fk_x + dx, fk_y + dy, .46), (.34, .34, .20), pal['slate'], .025)
        cylinder('Kitchen column', (fk_x + dx, fk_y + dy, 1.44), .10, 1.84, pal['dark_wood'], vertices=14)
curved_roof(scene, 'Festival hall lower roof', fk_x, fk_y, 2.38, 4.10, 3.00, .92, pal['roof_tiles'])
curved_roof(scene, 'Festival hall upper roof', fk_x, fk_y, 3.04, 2.35, 1.65, .64, pal['roof_tiles'])
sphere('Festival hall finial', (fk_x, fk_y, 3.78), (.10, .10, .12), pal['gold'])
for dx in (-.95, .95):
    cylinder('Festival lamp cord', (fk_x + dx, fk_y - 1.02, 2.16), .015, .28, pal['rough_brass'], vertices=8)
    sphere('Festival lantern', (fk_x + dx, fk_y - 1.02, 1.86), (.18, .18, .24), pal['keeper_glow'])

# Banquet counter + festival dishes
box('Kitchen banquet table', (fk_x, fk_y - .15, .68), (2.40, .86, .58), pal['dark_wood'], .04)
box('Kitchen banquet top', (fk_x, fk_y - .15, 1.02), (2.52, .96, .09), pal['sand'], .03)
k_buns = prop_group(scene, 'KitchenBuns', (fk_x - .82, fk_y - .15, 1.08))
cylinder('Steamer basket', (0, 0, .12), .26, .22, pal['tile'], vertices=20, parent=k_buns)
for bx, by in [(-.09, -.05), (.09, -.05), (0.0, .09)]:
    sphere('Steamed bun', (bx, by, .24), (.09, .09, .08), pal['sand_light'], parent=k_buns)
k_dump = prop_group(scene, 'KitchenDumplings', (fk_x, fk_y - .15, 1.08))
cylinder('Dumpling plate', (0, 0, .04), .28, .06, pal['porcelain'], vertices=20, parent=k_dump)
for dx_d, dy_d in [(-.10, -.06), (.10, -.06), (0.0, .09)]:
    sphere('Dumpling', (dx_d, dy_d, .11), (.11, .07, .07), pal['sand_light'], parent=k_dump)
k_nood = prop_group(scene, 'KitchenNoodles', (fk_x + .82, fk_y - .15, 1.08))
cylinder('Noodle bowl', (0, 0, .14), .24, .24, pal['amber'], vertices=20, parent=k_nood)
torus('Noodle swirl', (0, 0, .25), .12, .04, pal['sand_light'], parent=k_nood)
segment('Chopstick 1', (.04, 0, .26), (.28, .05, .44), .015, pal['dark_wood'], parent=k_nood)
segment('Chopstick 2', (.08, -.05, .26), (.32, .00, .44), .015, pal['dark_wood'], parent=k_nood)
k_menu = prop_group(scene, 'KitchenMenu', (fk_x, fk_y - .72, .92))
box('Festival menu board', (0, 0, 0), (.88, .07, .32), pal['sand_light'], .02, k_menu)
box('Festival menu header', (0, -.04, .06), (.56, .012, .03), pal['amber'], .005, k_menu)
anchor(scene, 'Stop_FestivalKitchen', (fk_x, fk_y, 3.95))

# Family Festival Banquet Stand (festival-kitchen-1-2) on the reserved south banquet terrace
fb_x, fb_y = 5.2, -3.6
terrace('Kitchen feast terrace', fb_x, fb_y, .26, 2.3, 1.5, .20, pal['sand_light'], pal['edge'], vertices=8)
box('Feast stand base', (fb_x, fb_y, .62), (2.55, .76, .74), pal['dark_wood'], .04)
box('Feast stand top', (fb_x, fb_y, 1.02), (2.68, .88, .10), pal['sand'], .03)
f_buns = prop_group(scene, 'FeastBuns', (fb_x - .84, fb_y, 1.08))
cylinder('Feast steamer lower', (0, 0, .12), .26, .20, pal['dark_wood'], vertices=20, parent=f_buns)
cylinder('Feast steamer upper', (0, 0, .28), .24, .14, pal['tile'], vertices=20, parent=f_buns)
for bx, by in [(-.08, -.05), (.08, -.05), (0.0, .08)]:
    sphere('Feast bun', (bx, by, .37), (.08, .08, .07), pal['sand_light'], parent=f_buns)
f_dump = prop_group(scene, 'FeastDumplings', (fb_x, fb_y, 1.08))
cylinder('Feast gold platter', (0, 0, .05), .30, .07, pal['gold'], vertices=22, parent=f_dump)
for dx_d, dy_d in [(-.11, -.06), (.11, -.06), (0.0, .10), (0.0, -.02)]:
    sphere('Feast dumpling', (dx_d, dy_d, .12), (.10, .065, .065), pal['sand_light'], parent=f_dump)
f_nood = prop_group(scene, 'FeastNoodles', (fb_x + .84, fb_y, 1.08))
cylinder('Feast noodle bowl', (0, 0, .15), .25, .26, pal['porcelain'], vertices=20, parent=f_nood)
torus('Feast bowl gold rim', (0, 0, .28), .24, .018, pal['gold'], parent=f_nood)
torus('Feast noodle swirl', (0, 0, .26), .12, .04, pal['amber'], parent=f_nood)
segment('Feast chopstick 1', (.04, 0, .28), (.28, .05, .46), .015, pal['gold'], parent=f_nood)
segment('Feast chopstick 2', (.08, -.05, .28), (.32, .00, .46), .015, pal['gold'], parent=f_nood)
f_bd = prop_group(scene, 'FeastHabitBoard', (fb_x, fb_y - .48, .92))
box('Feast habit placard', (0, 0, 0), (.88, .07, .32), pal['sand_light'], .02, f_bd)
box('Feast habit header', (0, -.04, .06), (.56, .012, .028), pal['amber'], .005, f_bd)

# ---------------------------------------------------------------------------
# 3. HSK 1 Mastery Hall (hsk1-mock-1-1) on the north ceremonial hilltop at (0.0, 4.2)
# ---------------------------------------------------------------------------
mk_x, mk_y = 0.0, 4.2
terrace('Mastery hall terrace', mk_x, mk_y, .36, 3.8, 2.7, .34, pal['sand_light'], pal['gold'], pal['edge'], vertices=10)
for dx in (-1.65, 1.65):
    for dy in (-1.05, 1.05):
        box('Mastery plinth', (mk_x + dx, mk_y + dy, .48), (.34, .34, .22), pal['slate'], .025)
        cylinder('Mastery pillar', (mk_x + dx, mk_y + dy, 1.48), .10, 1.88, pal['dark_wood'], vertices=14)
curved_roof(scene, 'MockPavilionRoof', mk_x, mk_y, 2.44, 4.35, 3.00, .94, pal['jade'])
curved_roof(scene, 'Mastery upper roof', mk_x, mk_y, 3.12, 2.50, 1.70, .68, pal['gold'])
sphere('Mastery finial', (mk_x, mk_y, 3.92), (.12, .12, .14), pal['amber'])
box('Mastery exam table', (mk_x, mk_y - .18, .70), (3.00, .86, .60), pal['dark_wood'], .04)
box('Mastery exam top', (mk_x, mk_y - .18, 1.04), (3.12, .96, .09), pal['sand'], .03)
m_tr = prop_group(scene, 'MockTravel', (mk_x - 1.08, mk_y - .18, 1.10))
box('Mock train car', (0, 0, .15), (.56, .28, .26), pal['porcelain'], .025, m_tr)
box('Mock train roof', (0, 0, .30), (.52, .26, .06), pal['slate'], .015, m_tr)
m_mk = prop_group(scene, 'MockMarket', (mk_x - .36, mk_y - .18, 1.10))
cylinder('Mock basket', (0, 0, .12), .24, .20, pal['gold'], vertices=18, parent=m_mk)
for fx, fy in [(-.07, -.04), (.08, -.04), (0.0, .07)]:
    sphere('Mock fruit', (fx, fy, .25), (.08, .08, .08), pal['amber'], parent=m_mk)
m_st = prop_group(scene, 'MockStudy', (mk_x + .36, mk_y - .18, 1.10))
box('Mock scroll', (0, 0, .07), (.48, .34, .10), pal['sand_light'], .015, m_st)
cylinder('Mock ink pot', (.16, .10, .18), .08, .18, pal['jade'], vertices=14, parent=m_st)
m_fe = prop_group(scene, 'MockFeast', (mk_x + 1.08, mk_y - .18, 1.10))
cylinder('Mock feast platter', (0, 0, .05), .27, .07, pal['gold'], vertices=20, parent=m_fe)
for dx_d, dy_d in [(-.09, -.05), (.09, -.05), (0.0, .08)]:
    sphere('Mock dumpling', (dx_d, dy_d, .12), (.09, .06, .06), pal['sand_light'], parent=m_fe)
m_bd = prop_group(scene, 'MockExamBoard', (mk_x, mk_y - .72, .94))
box('Mock exam placard', (0, 0, 0), (.96, .07, .34), pal['sand_light'], .02, m_bd)
box('Mock exam header', (0, -.04, .06), (.64, .012, .03), pal['gold'], .005, m_bd)
anchor(scene, 'Stop_Hsk1Mock', (mk_x, mk_y, 4.15))

# ---------------------------------------------------------------------------
# Path, progression barrier, lantern posts & autumn trees
# ---------------------------------------------------------------------------
stone_path(scene, 'Festival', [
    (wk_x, wk_y - 1.0, .24),
    (fk_x, fk_y - 1.1, .24),
    (mk_x, mk_y - 1.3, .24),
], .64, pal)

barrier_gate(scene, 'Barrier_FestivalKitchen', (-.1, -.3, .22), .14, pal, span=1.42, height=1.52)
barrier_gate(scene, 'Barrier_Hsk1Mock', (2.3, 2.3, .22), -.68, pal, span=1.38, height=1.48)

for idx, (tx, ty, h, sp) in enumerate([
    (-9.0, 2.4, 2.20, 1.18), (-8.4, -3.8, 2.00, 1.08),
    (-4.2, 5.0, 2.20, 1.18), (4.4, 5.2, 2.15, 1.15),
    (8.8, 3.8, 2.15, 1.15), (9.0, -3.2, 2.05, 1.10), (.4, -5.0, 1.95, 1.05),
]):
    stylized_tree(scene, f'Festival tree {idx}', (tx, ty, .22), h, sp, pal, seed=600 + idx)

for idx, (lx, ly) in enumerate([
    (-2.2, -2.2), (1.8, -1.8), (1.6, 2.6), (-2.2, 2.6), (8.2, .4), (-8.2, -.2),
]):
    lantern_post(scene, f'Festival lantern {idx}', (lx, ly, .24), pal, scale=.96)

required = [
    'Stop_Workshop', 'Stop_FestivalKitchen', 'Stop_Hsk1Mock',
    'WorkRoster', 'WorkSchool', 'WorkHospital', 'WorkCompany',
    'JobTeacher', 'JobDoctor', 'JobOffice', 'JobScheduleBoard',
    'KitchenMenu', 'KitchenBuns', 'KitchenDumplings', 'KitchenNoodles',
    'FeastBuns', 'FeastDumplings', 'FeastNoodles', 'FeastHabitBoard',
    'MockPavilionRoof', 'MockTravel', 'MockMarket', 'MockStudy', 'MockFeast', 'MockExamBoard',
    'Barrier_FestivalKitchen', 'Barrier_Hsk1Mock',
    'Path_Festival_00', 'Path_Festival_01', 'Path_Festival_02',
]
export_draco_glb(scene, args.output.resolve(), required)
