"""Build Region 4: Garden & Academy District GLB (Draco compressed) with 3 landmarks."""

import argparse
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from diorama_kit import (  # noqa: E402
    anchor, barrier_gate, box, build_palette, curved_roof, cylinder,
    export_draco_glb, lantern_post, prop_group, reset_scene, sphere,
    stone_path, stylized_tree, terrace, torus,
)

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--output', type=Path, required=True)
args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])

scene = reset_scene()
pal = build_palette()

# Terraced botanical garden and scholar academy courtyard over dusk water.
cylinder('Region 4 water base', (0.0, 0.0, -.52), 20.5, .34, pal['water'], vertices=48)
terrace('Academy main terrace', 0.0, 0.0, .18, 12.8, 8.8, 1.05, pal['meadow'], pal['slate'], pal['edge'], vertices=16)

# Decorative lotus pond in southern center
cylinder('Academy lotus rim', (0.0, -4.4, .20), 1.85, .20, pal['porcelain'], vertices=32, bevel=.04)
cylinder('Academy lotus water', (0.0, -4.4, .29), 1.65, .05, pal['water'], vertices=32)
torus('Lotus ripple', (0.0, -4.4, .32), .48, .012, pal['water_mark'])

# ---------------------------------------------------------------------------
# 1. Garden (garden-1-1 & 1-2) at (-6.8, -2.2)
# ---------------------------------------------------------------------------
ga_x, ga_y = -6.8, -2.2
terrace('Garden terrace', ga_x, ga_y, .28, 3.2, 2.5, .24, pal['sand_light'], pal['edge'], vertices=10)
pergola = prop_group(scene, 'GardenPergola', (ga_x, ga_y, .32))
for dx in (-1.30, 1.30):
    for dy in (-.95, .95):
        box('Pergola post', (dx, dy, .90), (.14, .14, 1.78), pal['dark_wood'], .02, pergola)
for ry in (-.95, -.32, .32, .95):
    box('Pergola slat', (0, ry, 1.82), (3.10, .14, .10), pal['tile'], .018, pergola)
for rx in (-1.0, 0.0, 1.0):
    sphere('Pergola canopy', (rx, .65, 1.98), (.46, .34, .20), pal['moss'], parent=pergola)
box('Garden table', (ga_x, ga_y - .10, .62), (2.20, .74, .56), pal['sand'], .04)
g_bk = prop_group(scene, 'GardenBook', (ga_x - .76, ga_y - .10, .94))
box('Garden book cover', (0, 0, .06), (.48, .36, .10), pal['porcelain'], .018, g_bk)
g_mc = prop_group(scene, 'GardenMic', (ga_x, ga_y - .10, .94))
cylinder('Song stand', (0, 0, .20), .05, .36, pal['gold'], vertices=12, parent=g_mc)
sphere('Song chime', (0, 0, .42), (.13, .13, .15), pal['amber'], parent=g_mc)
g_tv = prop_group(scene, 'GardenTV', (ga_x + .76, ga_y - .10, .94))
box('Theater box', (0, 0, .22), (.54, .32, .40), pal['dark_wood'], .025, g_tv)
box('Theater screen', (0, -.17, .22), (.42, .03, .28), pal['sand_light'], .01, g_tv)
g_pr = prop_group(scene, 'GardenProgram', (ga_x, ga_y - .56, .82))
box('Garden program scroll', (0, 0, 0), (.84, .07, .30), pal['sand_light'], .02, g_pr)
anchor(scene, 'Stop_Garden', (ga_x, ga_y, 2.75))

# Weekend Plans Bench (garden-1-2) at (-6.6, 2.2)
pl_x, pl_y = -6.6, 2.2
box('Plan bench base', (pl_x, pl_y, .60), (2.55, .76, .74), pal['dark_wood'], .04)
box('Plan bench top', (pl_x, pl_y, 1.00), (2.68, .88, .10), pal['sand'], .03)
p_mv = prop_group(scene, 'PlanMovie', (pl_x - .84, pl_y, 1.06))
box('Movie frame', (0, 0, .24), (.54, .18, .42), pal['slate'], .02, p_mv)
box('Movie glow', (0, -.10, .24), (.40, .03, .26), pal['amber'], .01, p_mv)
p_mu = prop_group(scene, 'PlanMusic', (pl_x, pl_y, 1.06))
box('Music board', (0, 0, .14), (.58, .24, .16), pal['tile'], .02, p_mu)
cylinder('Music note bell', (0, 0, .32), .10, .20, pal['gold'], vertices=16, parent=p_mu)
p_pl = prop_group(scene, 'PlanPlay', (pl_x + .84, pl_y, 1.06))
box('Game board', (0, 0, .08), (.48, .44, .12), pal['sand_light'], .015, p_pl)
sphere('Game piece', (0, 0, .22), (.10, .10, .10), pal['porcelain'], parent=p_pl)
p_inv = prop_group(scene, 'PlanInvite', (pl_x, pl_y - .48, .92))
box('Sunday invite card', (0, 0, 0), (.84, .07, .30), pal['sand_light'], .02, p_inv)

# ---------------------------------------------------------------------------
# 2. Classroom (classroom-1-1 & 1-2) at (0.4, 2.6)
# ---------------------------------------------------------------------------
cr_x, cr_y = .4, 2.6
terrace('Classroom terrace', cr_x, cr_y, .30, 3.4, 2.5, .24, pal['sand_light'], pal['edge'], vertices=10)
for dx in (-1.40, 1.40):
    for dy in (-.95, .95):
        cylinder('Class column', (cr_x + dx, cr_y + dy, 1.28), .085, 1.66, pal['dark_wood'], vertices=14)
curved_roof(scene, 'Classroom roof', cr_x, cr_y, 2.10, 3.65, 2.65, .86, pal['roof_tiles'])
box('ClassTimetable', (cr_x, cr_y + .66, 1.36), (1.95, .14, .86), pal['slate'], .03)
box('Class desk', (cr_x, cr_y - .22, .62), (2.20, .72, .56), pal['tile'], .035)
c_ph = prop_group(scene, 'ClassPhrasebook', (cr_x - .76, cr_y - .22, .94))
box('Phrasebook', (0, 0, .07), (.48, .36, .12), pal['amber'], .018, c_ph)
c_cm = prop_group(scene, 'ClassComputer', (cr_x, cr_y - .22, .94))
box('Laptop base', (0, 0, .04), (.48, .34, .06), pal['slate'], .012, c_cm)
box('Laptop screen', (0, .14, .22), (.48, .05, .32), pal['porcelain'], .012, c_cm)
c_br = prop_group(scene, 'ClassBrush', (cr_x + .76, cr_y - .22, .94))
cylinder('Brush pot', (0, 0, .16), .12, .28, pal['gold'], vertices=16, parent=c_br)
box('Ink stone', (-.22, 0, .04), (.22, .30, .06), pal['slate'], .01, c_br)
anchor(scene, 'Stop_Classroom', (cr_x, cr_y, 3.20))

# Study Skills Profile Stand (classroom-1-2) at (1.8, 5.4)
su_x, su_y = 1.8, 5.4
box('Study stand base', (su_x, su_y, .60), (2.55, .76, .74), pal['dark_wood'], .04)
box('Study stand top', (su_x, su_y, 1.00), (2.68, .88, .10), pal['sand'], .03)
for name, dx, h, mat in [
    ('StudyPrimary', -.84, .34, pal['amber']),
    ('StudyMiddle', 0.0, .44, pal['porcelain']),
    ('StudyUniversity', .84, .56, pal['gold']),
]:
    crest = prop_group(scene, name, (su_x + dx, su_y, 1.06))
    box(name + ' plinth', (0, 0, h / 2), (.48, .34, h), mat, .025, crest)
s_pr = prop_group(scene, 'StudyProfile', (su_x, su_y - .48, .92))
box('Study profile board', (0, 0, 0), (.84, .07, .30), pal['sand_light'], .02, s_pr)

# Study Senses & Rest Desk (classroom-1-3) northwest of Classroom at (-1.4, 5.4)
sn_x, sn_y = -1.4, 5.4
terrace('Study senses terrace', sn_x, sn_y, .26, 2.25, 1.45, .20, pal['sand_light'], pal['edge'], vertices=8)
box('Senses desk base', (sn_x, sn_y, .62), (2.55, .76, .74), pal['dark_wood'], .04)
box('Senses desk top', (sn_x, sn_y, 1.02), (2.68, .88, .10), pal['sand'], .03)
s_bk = prop_group(scene, 'SenseBook', (sn_x - .84, sn_y, 1.08))
box('Sense book cover', (0, 0, .07), (.54, .40, .10), pal['porcelain'], .02, s_bk)
box('Sense book page', (0, 0, .14), (.46, .34, .05), pal['sand_light'], .01, s_bk)
box('Sense book ink', (0, -.04, .175), (.30, .05, .015), pal['slate'], .005, s_bk)
s_ls = prop_group(scene, 'SenseListen', (sn_x, sn_y, 1.08))
cylinder('Listen stand', (0, 0, .18), .07, .32, pal['dark_wood'], vertices=14, parent=s_ls)
sphere('Listen bell', (0, 0, .38), (.18, .18, .20), pal['gold'], parent=s_ls)
torus('Listen ring', (0, 0, .38), .22, .018, pal['amber'], parent=s_ls)
s_rs = prop_group(scene, 'SenseRest', (sn_x + .84, sn_y, 1.08))
box('Rest cushion', (0, 0, .11), (.54, .38, .18), pal['sand_light'], .05, s_rs)
cylinder('Rest teacup', (.14, -.06, .24), .08, .14, pal['jade'], vertices=16, parent=s_rs)
s_bd = prop_group(scene, 'SenseNoteBoard', (sn_x, sn_y - .48, .92))
box('Sense note placard', (0, 0, 0), (.88, .07, .32), pal['sand_light'], .02, s_bd)
box('Sense note header', (0, -.04, .06), (.56, .012, .028), pal['amber'], .005, s_bd)

# ---------------------------------------------------------------------------
# 3. School Yard (school-yard-1-1 & 1-2) at (6.8, -1.8)
# ---------------------------------------------------------------------------
sy_x, sy_y = 6.8, -1.8
terrace('School yard terrace', sy_x, sy_y, .28, 3.3, 2.6, .24, pal['sand'], pal['edge'], vertices=10)
rack = prop_group(scene, 'YardRack', (sy_x, sy_y + .40, .32))
for dx in (-1.15, 1.15):
    box('Rack leg', (dx, 0, .64), (.12, .12, 1.24), pal['dark_wood'], .02, rack)
box('Rack shelf', (0, 0, .74), (2.50, .54, .10), pal['tile'], .02, rack)
box('Rack top bar', (0, 0, 1.24), (2.56, .16, .12), pal['roof_tiles'], .02, rack)
y_bk = prop_group(scene, 'YardBook', (sy_x - .78, sy_y + .40, 1.12))
box('Yard reader book', (0, 0, .06), (.48, .36, .12), pal['porcelain'], .018, y_bk)
y_sg = prop_group(scene, 'YardSong', (sy_x, sy_y + .40, 1.12))
sphere('Yard song bell', (0, 0, .18), (.16, .16, .20), pal['amber'], parent=y_sg)
y_sl = prop_group(scene, 'YardSlate', (sy_x + .78, sy_y + .40, 1.12))
box('Yard writing slate', (0, 0, .18), (.46, .08, .34), pal['slate'], .018, y_sl)
# Three student cards along front of yard
for idx, dx in enumerate([-.82, 0.0, .82], start=1):
    card = prop_group(scene, f'YardCard{idx}', (sy_x + dx, sy_y - .58, .34))
    box(f'Yard easel {idx}', (0, 0, .28), (.52, .12, .50), pal['sand_light'], .02, card)
    box(f'Yard ribbon {idx}', (0, -.07, .40), (.36, .02, .08), pal['gold'], .006, card)
anchor(scene, 'Stop_SchoolYard', (sy_x, sy_y, 2.55))

# Campus Routine Stand (school-yard-1-2) at (8.4, 2.2)
cp_x, cp_y = 8.4, 2.2
box('Campus stand base', (cp_x, cp_y, .60), (2.55, .76, .74), pal['dark_wood'], .04)
box('Campus stand top', (cp_x, cp_y, 1.00), (2.68, .88, .10), pal['sand_light'], .03)
cp_rd = prop_group(scene, 'CampusRead', (cp_x - .84, cp_y, 1.06))
box('Reading lectern', (0, 0, .18), (.50, .38, .28), pal['porcelain'], .02, cp_rd)
cp_tk = prop_group(scene, 'CampusTalk', (cp_x, cp_y, 1.06))
cylinder('Talk stool left', (-.14, 0, .16), .12, .30, pal['amber'], vertices=14, parent=cp_tk)
cylinder('Talk stool right', (.14, 0, .16), .12, .30, pal['amber'], vertices=14, parent=cp_tk)
cp_ak = prop_group(scene, 'CampusAsk', (cp_x + .84, cp_y, 1.06))
cylinder('Ask bell base', (0, 0, .10), .18, .16, pal['slate'], vertices=16, parent=cp_ak)
sphere('Ask bell dome', (0, 0, .26), (.16, .16, .18), pal['gold'], parent=cp_ak)
cp_sc = prop_group(scene, 'CampusSchedule', (cp_x, cp_y - .48, .92))
box('Campus schedule card', (0, 0, 0), (.84, .07, .30), pal['sand_light'], .02, cp_sc)

# ---------------------------------------------------------------------------
# Paths, progression barriers, lantern posts & autumn trees
# ---------------------------------------------------------------------------
stone_path(scene, 'Academy', [
    (ga_x, ga_y, .24),
    (cr_x, cr_y - 1.2, .24),
    (sy_x, sy_y, .24),
], .58, pal)

barrier_gate(scene, 'Barrier_Classroom', (-3.2, -.2, .22), .50, pal, span=1.35, height=1.45)
barrier_gate(scene, 'Barrier_SchoolYard', (3.6, .0, .22), -.48, pal, span=1.35, height=1.45)

for idx, (tx, ty, h, sp) in enumerate([
    (-10.4, -.4, 2.15, 1.15), (-9.2, 5.2, 2.00, 1.08),
    (-3.2, 5.6, 2.20, 1.18), (6.0, 5.4, 2.05, 1.10),
    (10.6, -2.0, 2.10, 1.12), (-3.8, -6.2, 1.90, 1.02),
    (4.0, -6.2, 1.95, 1.05),
]):
    stylized_tree(scene, f'Academy tree {idx}', (tx, ty, .22), h, sp, pal, seed=500 + idx)

for idx, (lx, ly) in enumerate([
    (-4.2, -1.8), (-1.8, 1.0), (2.4, 1.2), (4.6, -2.4), (9.8, -.4),
]):
    lantern_post(scene, f'Academy lantern {idx}', (lx, ly, .24), pal, scale=.92)

required = [
    'Stop_Garden', 'Stop_Classroom', 'Stop_SchoolYard',
    'GardenPergola', 'GardenBook', 'GardenMic', 'GardenTV', 'GardenProgram',
    'PlanMovie', 'PlanMusic', 'PlanPlay', 'PlanInvite',
    'ClassTimetable', 'ClassPhrasebook', 'ClassComputer', 'ClassBrush',
    'StudyPrimary', 'StudyMiddle', 'StudyUniversity', 'StudyProfile',
    'SenseBook', 'SenseListen', 'SenseRest', 'SenseNoteBoard',
    'YardRack', 'YardBook', 'YardSong', 'YardSlate',
    'YardCard1', 'YardCard2', 'YardCard3',
    'CampusRead', 'CampusTalk', 'CampusAsk', 'CampusSchedule',
    'Barrier_Classroom', 'Barrier_SchoolYard',
    'Path_Academy_00', 'Path_Academy_02',
]
export_draco_glb(scene, args.output.resolve(), required)
