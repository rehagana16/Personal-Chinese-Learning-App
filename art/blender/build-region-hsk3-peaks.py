"""Build Region 8: HSK 3 Emerald Peaks GLB (Draco compressed) with Nature, Arena, Academy, and Feelings Hall."""

import argparse
from math import pi
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from diorama_kit import (  # noqa: E402
    anchor, barrier_gate, box, build_palette, curved_roof, cylinder, export_draco_glb,
    lantern_post, prop_group, reset_scene, sphere, stone_path, stylized_tree,
    terrace, torus,
)

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--output', type=Path, required=True)
args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])

scene = reset_scene()
pal = build_palette()

# Alpine emerald cloud plateau surrounded by mist sea and twin highland crags.
cylinder('Region 8 cloud sea', (0.0, 0.0, -.52), 21.0, .34, pal['water'], vertices=48)
torus('Peaks mist ring', (0.0, 0.0, -.33), 13.8, .09, pal['water_mark'])
terrace('Emerald Peaks main plateau', 0.0, 0.0, .20, 12.8, 8.8, 1.15, pal['meadow'], pal['slate'], pal['jade'], vertices=16)

# Scenic emerald mountain spires on the far west ridge
for idx, (mx, my, rx, rz) in enumerate([(-9.8, -4.4, 1.25, 2.25), (-10.6, -2.0, .95, 1.65), (9.8, 5.2, 1.15, 2.05)]):
    sphere(f'Emerald crag {idx}', (mx, my, .55), (rx, rx * .92, rz), pal['slate'])
    sphere(f'Emerald snowcap {idx}', (mx, my, .55 + rz * .72), (rx * .42, rx * .38, rz * .26), pal['porcelain'])

# ---------------------------------------------------------------------------
# 1. Peaks Nature & Seasons Reserve (hsk3-nature-3-1) at (-4.8, -1.8)
# ---------------------------------------------------------------------------
nt_x, nt_y = -4.8, -1.8
terrace('Nature terrace', nt_x, nt_y, .34, 3.6, 2.7, .28, pal['sand_light'], pal['slate'], pal['jade'], vertices=10)
for dx in (-1.50, 1.50):
    for dy in (-1.05, 1.05):
        box('Nature column plinth', (nt_x + dx, nt_y + dy, .46), (.32, .32, .20), pal['slate'], .02)
        cylinder('Nature column', (nt_x + dx, nt_y + dy, 1.42), .095, 1.80, pal['dark_wood'], vertices=14)
curved_roof(scene, 'PeaksNatureRoof', nt_x, nt_y, 2.32, 4.05, 2.90, .88, pal['jade'])
sphere('Nature roof finial', (nt_x, nt_y, 3.26), (.11, .11, .13), pal['gold'])
box('Nature counter base', (nt_x, nt_y - .18, .68), (2.68, .86, .58), pal['dark_wood'], .04)
box('Nature counter top', (nt_x, nt_y - .18, 1.02), (2.82, .96, .09), pal['sand'], .03)

n_sp = prop_group(scene, 'NatureSpring', (nt_x - .86, nt_y - .18, 1.08))
cylinder('Spring pot', (0, 0, .09), .16, .16, pal['amber'], vertices=18, parent=n_sp)
cylinder('Spring stem', (0, 0, .24), .03, .22, pal['jade'], vertices=12, parent=n_sp)
sphere('Spring blossom', (0, 0, .36), (.16, .16, .12), pal['gold'], parent=n_sp)

n_au = prop_group(scene, 'NatureAutumn', (nt_x, nt_y - .18, 1.08))
sphere('Autumn peak left', (-.10, 0, .16), (.18, .16, .24), pal['amber'], parent=n_au)
sphere('Autumn peak right', (.12, .04, .12), (.14, .13, .18), pal['slate'], parent=n_au)
box('Autumn base plate', (0, 0, .03), (.50, .34, .05), pal['meadow'], .01, n_au)

n_se = prop_group(scene, 'NatureSea', (nt_x + .86, nt_y - .18, 1.08))
box('Sea basin', (0, 0, .06), (.50, .34, .10), pal['water'], .02, n_se)
torus('Wave crest', (0, 0, .14), .14, .03, pal['porcelain'], parent=n_se)
sphere('Horizon sun', (.14, .08, .26), (.09, .09, .09), pal['gold'], parent=n_se)

n_bd = prop_group(scene, 'NatureSeasonsBoard', (nt_x, nt_y - .72, .92))
box('Nature board placard', (0, 0, 0), (.92, .07, .32), pal['sand_light'], .02, n_bd)
box('Nature board header', (0, -.04, .06), (.60, .012, .03), pal['jade'], .005, n_bd)
anchor(scene, 'Stop_Hsk3Nature', (nt_x, nt_y, 3.48))

# Peaks Panda & Garden Pavilion (hsk3-nature-3-2) south of Nature Reserve at (-5.2, -5.4)
zo_x, zo_y = -5.2, -5.4
terrace('Panda desk terrace', zo_x, zo_y, .26, 2.3, 1.45, .20, pal['sand_light'], pal['edge'], vertices=8)
box('Panda desk base', (zo_x, zo_y, .62), (2.55, .76, .74), pal['dark_wood'], .04)
box('Panda desk top', (zo_x, zo_y, 1.02), (2.68, .88, .10), pal['sand'], .03)

z_pd = prop_group(scene, 'ZooPanda', (zo_x - .84, zo_y, 1.08))
sphere('Panda body', (0, 0, .14), (.18, .16, .16), pal['porcelain'], parent=z_pd)
sphere('Panda head', (0, -.03, .30), (.13, .12, .12), pal['porcelain'], parent=z_pd)
for ex in (-.09, .09):
    sphere('Panda ear', (ex, -.03, .40), (.045, .04, .045), pal['slate'], parent=z_pd)
cylinder('Bamboo stalk', (.18, .02, .22), .028, .42, pal['jade'], vertices=12, parent=z_pd)

z_hd = prop_group(scene, 'ZooHerd', (zo_x, zo_y, 1.08))
box('Pasture plinth', (0, 0, .04), (.52, .36, .06), pal['meadow'], .015, z_hd)
box('Horse figure', (-.12, 0, .16), (.14, .22, .16), pal['amber'], .02, z_hd)
sphere('Sheep figure', (.13, 0, .14), (.11, .12, .10), pal['porcelain'], parent=z_hd)

z_pk = prop_group(scene, 'ZooPark', (zo_x + .84, zo_y, 1.08))
cylinder('Park pond', (0, 0, .04), .24, .06, pal['water'], vertices=20, parent=z_pk)
curved_roof(scene, 'Mini garden gazebo', 0, 0, .24, .34, .34, .14, pal['jade'], parent=z_pk)
cylinder('Gazebo pillar', (0, 0, .14), .04, .18, pal['dark_wood'], vertices=12, parent=z_pk)

z_bd = prop_group(scene, 'ZooReserveBoard', (zo_x, zo_y - .48, .92))
box('Zoo board placard', (0, 0, 0), (.88, .07, .32), pal['sand_light'], .02, z_bd)
box('Zoo board header', (0, -.04, .06), (.56, .012, .028), pal['jade'], .005, z_bd)

# ---------------------------------------------------------------------------
# 2. Peaks Sports & Arts Arena (hsk3-arena-3-1) at (0.8, -3.4)
# ---------------------------------------------------------------------------
ar_x, ar_y = .8, -3.4
terrace('Arena terrace', ar_x, ar_y, .34, 3.6, 2.7, .28, pal['sand_light'], pal['slate'], pal['gold'], vertices=10)
for dx in (-1.50, 1.50):
    for dy in (-1.05, 1.05):
        box('Arena column plinth', (ar_x + dx, ar_y + dy, .46), (.32, .32, .20), pal['slate'], .02)
        cylinder('Arena column', (ar_x + dx, ar_y + dy, 1.42), .095, 1.80, pal['dark_wood'], vertices=14)
curved_roof(scene, 'ArenaHallRoof', ar_x, ar_y, 2.32, 4.05, 2.90, .88, pal['amber'])
sphere('Arena roof finial', (ar_x, ar_y, 3.26), (.11, .11, .13), pal['gold'])
box('Arena counter base', (ar_x, ar_y - .18, .68), (2.68, .86, .58), pal['dark_wood'], .04)
box('Arena counter top', (ar_x, ar_y - .18, 1.02), (2.82, .96, .09), pal['sand'], .03)

a_tn = prop_group(scene, 'ArenaTennis', (ar_x - .86, ar_y - .18, 1.08))
torus('Tennis racket hoop', (0, 0, .24), .14, .025, pal['jade'], parent=a_tn)
cylinder('Tennis handle', (0, 0, .06), .024, .14, pal['dark_wood'], vertices=12, parent=a_tn)
sphere('Tennis ball', (.16, -.04, .10), (.07, .07, .07), pal['gold'], parent=a_tn)

a_bm = prop_group(scene, 'ArenaBadminton', (ar_x, ar_y - .18, 1.08))
sphere('Shuttle cork', (0, 0, .09), (.07, .07, .07), pal['amber'], parent=a_bm)
cylinder('Shuttle feathers', (0, 0, .22), .12, .20, pal['porcelain'], vertices=18, parent=a_bm)
torus('Shuttle band', (0, 0, .14), .085, .016, pal['gold'], parent=a_bm)

a_jp = prop_group(scene, 'ArenaJump', (ar_x + .86, ar_y - .18, 1.08))
box('Podium base', (0, 0, .08), (.48, .30, .14), pal['slate'], .015, a_jp)
box('Podium top', (0, 0, .18), (.22, .26, .12), pal['gold'], .015, a_jp)
sphere('Trophy cup', (0, 0, .31), (.09, .09, .10), pal['keeper_glow'], parent=a_jp)

a_bd = prop_group(scene, 'ArenaMatchBoard', (ar_x, ar_y - .72, .92))
box('Arena board placard', (0, 0, 0), (.92, .07, .32), pal['sand_light'], .02, a_bd)
box('Arena board header', (0, -.04, .06), (.60, .012, .03), pal['amber'], .005, a_bd)
anchor(scene, 'Stop_Hsk3Arena', (ar_x, ar_y, 3.48))

# Peaks Arts & Photo Stage (hsk3-arena-3-2) south of Sports Arena at (0.9, -6.5)
at_x, at_y = .9, -6.5
terrace('Arts stage terrace', at_x, at_y, .26, 2.3, 1.45, .20, pal['sand_light'], pal['edge'], vertices=8)
box('Arts desk base', (at_x, at_y, .62), (2.55, .76, .74), pal['dark_wood'], .04)
box('Arts desk top', (at_x, at_y, 1.02), (2.68, .88, .10), pal['sand'], .03)

g_cn = prop_group(scene, 'ArtsConcert', (at_x - .84, at_y, 1.08))
torus('Headphone band', (0, 0, .20), .15, .024, pal['gold'], parent=g_cn).rotation_euler.x = pi / 2
for hx in (-.15, .15):
    cylinder('Ear cup', (hx, 0, .14), .06, .08, pal['jade'], vertices=16, parent=g_cn).rotation_euler.y = pi / 2

g_cm = prop_group(scene, 'ArtsCamera', (at_x, at_y, 1.08))
box('Camera body', (0, 0, .14), (.44, .22, .24), pal['slate'], .02, g_cm)
cylinder('Camera lens', (0, -.14, .14), .09, .10, pal['gold'], vertices=18, parent=g_cm).rotation_euler.x = pi / 2
box('Camera shutter', (.14, 0, .28), (.09, .09, .05), pal['amber'], .01, g_cm)

g_nw = prop_group(scene, 'ArtsNews', (at_x + .84, at_y, 1.08))
box('Newspaper base', (0, 0, .05), (.50, .36, .07), pal['porcelain'], .012, g_nw)
box('Newspaper masthead', (0, .10, .095), (.38, .06, .012), pal['slate'], .004, g_nw)
box('Newspaper column', (-.08, -.04, .095), (.20, .14, .012), pal['amber'], .004, g_nw)

g_bd = prop_group(scene, 'ArtsStageBoard', (at_x, at_y - .48, .92))
box('Arts board placard', (0, 0, 0), (.88, .07, .32), pal['sand_light'], .02, g_bd)
box('Arts board header', (0, -.04, .06), (.56, .012, .028), pal['gold'], .005, g_bd)

# ---------------------------------------------------------------------------
# 3. Peaks Academy & Library (hsk3-academy-3-1) at (6.4, -1.6)
# ---------------------------------------------------------------------------
ac_x, ac_y = 6.4, -1.6
terrace('Peaks Academy terrace', ac_x, ac_y, .34, 3.6, 2.7, .28, pal['sand'], pal['slate'], pal['gold'], vertices=10)
for dx in (-1.50, 1.50):
    for dy in (-1.05, 1.05):
        box('Academy column plinth', (ac_x + dx, ac_y + dy, .46), (.32, .32, .20), pal['slate'], .02)
        cylinder('Academy column', (ac_x + dx, ac_y + dy, 1.42), .095, 1.80, pal['dark_wood'], vertices=14)
curved_roof(scene, 'PeaksAcademyRoof', ac_x, ac_y, 2.32, 4.05, 2.90, .88, pal['roof_tiles'])
sphere('Academy roof finial', (ac_x, ac_y, 3.26), (.11, .11, .13), pal['gold'])
box('Academy counter base', (ac_x, ac_y - .18, .68), (2.68, .86, .58), pal['dark_wood'], .04)
box('Academy counter top', (ac_x, ac_y - .18, 1.02), (2.82, .96, .09), pal['sand_light'], .03)

c_eb = prop_group(scene, 'AcademyEbook', (ac_x - .86, ac_y - .18, 1.08))
box('Ebook stand', (0, .06, .05), (.32, .16, .08), pal['slate'], .015, c_eb)
eb = box('Ebook frame', (0, 0, .20), (.36, .05, .28), pal['dark_wood'], .015, c_eb)
eb.rotation_euler.x = -.16
sc = box('Ebook screen', (0, -.03, .20), (.30, .02, .22), pal['porcelain'], .006, c_eb)
sc.rotation_euler.x = -.16

c_nt = prop_group(scene, 'AcademyNotes', (ac_x, ac_y - .18, 1.08))
box('Notebook cover', (-.05, 0, .06), (.38, .44, .08), pal['jade'], .015, c_nt)
box('Notebook pages', (-.05, 0, .11), (.32, .38, .03), pal['porcelain'], .008, c_nt)
cylinder('Yellow pencil', (.20, 0, .08), .022, .36, pal['gold'], vertices=10, parent=c_nt).rotation_euler.x = pi / 2

c_hw = prop_group(scene, 'AcademyHomework', (ac_x + .86, ac_y - .18, 1.08))
box('Textbook lower', (0, 0, .06), (.46, .34, .09), pal['amber'], .015, c_hw)
box('Homework stack', (0, 0, .14), (.40, .30, .06), pal['porcelain'], .01, c_hw)
box('Homework clasp', (0, -.15, .14), (.12, .02, .05), pal['gold'], .005, c_hw)

c_bd = prop_group(scene, 'AcademyHallBoard', (ac_x, ac_y - .72, .92))
box('Academy board placard', (0, 0, 0), (.92, .07, .32), pal['sand_light'], .02, c_bd)
box('Academy board header', (0, -.04, .06), (.60, .012, .03), pal['jade'], .005, c_bd)
anchor(scene, 'Stop_Hsk3Academy', (ac_x, ac_y, 3.48))

# Peaks Language & Math Seminar Desk (hsk3-academy-3-2) south of Academy at (7.2, -5.0)
st_x, st_y = 7.2, -5.0
terrace('Seminar desk terrace', st_x, st_y, .26, 2.3, 1.45, .20, pal['sand_light'], pal['edge'], vertices=8)
box('Seminar desk base', (st_x, st_y, .62), (2.55, .76, .74), pal['dark_wood'], .04)
box('Seminar desk top', (st_x, st_y, 1.02), (2.68, .88, .10), pal['sand'], .03)

s_dc = prop_group(scene, 'StudyDict', (st_x - .84, st_y, 1.08))
box('Word dictionary', (-.10, 0, .18), (.14, .28, .34), pal['jade'], .015, s_dc)
box('Char dictionary', (.10, 0, .16), (.14, .28, .30), pal['amber'], .015, s_dc)

s_rv = prop_group(scene, 'StudyReview', (st_x, st_y, 1.08))
box('Open text left', (-.13, 0, .05), (.24, .34, .06), pal['porcelain'], .01, s_rv)
box('Open text right', (.13, 0, .05), (.24, .34, .06), pal['porcelain'], .01, s_rv)
box('Gold bookmark', (0, 0, .085), (.04, .36, .015), pal['gold'], .004, s_rv)

s_mt = prop_group(scene, 'StudyMath', (st_x + .84, st_y, 1.08))
box('Abacus frame', (0, 0, .16), (.48, .10, .28), pal['dark_wood'], .015, s_mt)
for az in (.10, .16, .22):
    cylinder('Abacus rod', (0, 0, az), .012, .42, pal['gold'], vertices=10, parent=s_mt).rotation_euler.y = pi / 2
    sphere('Abacus bead', (-.08, 0, az), (.035, .035, .03), pal['jade'], parent=s_mt)

s_bd = prop_group(scene, 'StudySeminarBoard', (st_x, st_y - .48, .92))
box('Seminar board placard', (0, 0, 0), (.88, .07, .32), pal['sand_light'], .02, s_bd)
box('Seminar board header', (0, -.04, .06), (.56, .012, .028), pal['amber'], .005, s_bd)

# Peaks Usage & Advice Desk (hsk3-academy-3-3) northeast of Academy at (8.6, 1.0)
us_x, us_y = 8.6, 1.0
terrace('Usage desk terrace', us_x, us_y, .26, 2.3, 1.45, .20, pal['sand_light'], pal['edge'], vertices=8)
box('Usage desk base', (us_x, us_y, .62), (2.55, .76, .74), pal['dark_wood'], .04)
box('Usage desk top', (us_x, us_y, 1.02), (2.68, .88, .10), pal['sand'], .03)

u_cm = prop_group(scene, 'UsageCommon', (us_x - .84, us_y, 1.08))
box('Stamp block', (0, 0, .12), (.26, .26, .22), pal['jade'], .015, u_cm)
sphere('Stamp knob', (0, 0, .28), (.07, .07, .07), pal['gold'], parent=u_cm)
cylinder('Ink dish', (.20, -.04, .04), .08, .06, pal['amber'], vertices=16, parent=u_cm)

u_al = prop_group(scene, 'UsageAlmost', (us_x, us_y, 1.08))
cylinder('Scale pillar', (0, 0, .16), .028, .30, pal['gold'], vertices=12, parent=u_al)
box('Scale beam', (0, 0, .28), (.46, .04, .03), pal['gold'], .006, u_al)
for sx in (-.19, .19):
    cylinder('Scale pan', (sx, 0, .15), .09, .03, pal['porcelain'], vertices=16, parent=u_al)

u_ms = prop_group(scene, 'UsageMust', (us_x + .84, us_y, 1.08))
cylinder('Seal plinth', (0, 0, .05), .20, .08, pal['slate'], vertices=18, parent=u_ms)
cylinder('Seal column', (0, 0, .18), .10, .18, pal['amber'], vertices=16, parent=u_ms)
sphere('Seal jewel', (0, 0, .31), (.08, .08, .08), pal['keeper_glow'], parent=u_ms)

u_bd = prop_group(scene, 'UsageAdviceBoard', (us_x, us_y - .48, .92))
box('Usage board placard', (0, 0, 0), (.88, .07, .32), pal['sand_light'], .02, u_bd)
box('Usage board header', (0, -.04, .06), (.56, .012, .028), pal['jade'], .005, u_bd)

# ---------------------------------------------------------------------------
# 4. Peaks Feelings & Fellowship Hall (hsk3-feelings-3-1) at (3.4, 3.6)
# ---------------------------------------------------------------------------
fl_x, fl_y = 3.4, 3.6
terrace('Peaks Feelings terrace', fl_x, fl_y, .34, 3.6, 2.7, .28, pal['sand_light'], pal['slate'], pal['gold'], vertices=10)
for dx in (-1.50, 1.50):
    for dy in (-1.05, 1.05):
        box('Feelings column plinth', (fl_x + dx, fl_y + dy, .46), (.32, .32, .20), pal['slate'], .02)
        cylinder('Feelings column', (fl_x + dx, fl_y + dy, 1.42), .095, 1.80, pal['dark_wood'], vertices=14)
curved_roof(scene, 'PeaksFeelingsRoof', fl_x, fl_y, 2.32, 4.05, 2.90, .88, pal['amber'])
sphere('Feelings roof finial', (fl_x, fl_y, 3.26), (.11, .11, .13), pal['gold'])
box('Feelings counter base', (fl_x, fl_y - .18, .68), (2.68, .86, .58), pal['dark_wood'], .04)
box('Feelings counter top', (fl_x, fl_y - .18, 1.02), (2.82, .96, .09), pal['sand'], .03)

f_ln = prop_group(scene, 'FeelingsLantern', (fl_x - .86, fl_y - .18, 1.08))
cylinder('Lantern base', (0, 0, .05), .14, .08, pal['dark_wood'], vertices=16, parent=f_ln)
sphere('Lantern orb', (0, 0, .22), (.16, .16, .18), pal['keeper_glow'], parent=f_ln)
cylinder('Lantern cap', (0, 0, .38), .11, .05, pal['gold'], vertices=16, parent=f_ln)

f_cl = prop_group(scene, 'FeelingsCloud', (fl_x, fl_y - .18, 1.08))
box('Cloud tray', (0, 0, .04), (.46, .30, .06), pal['slate'], .015, f_cl)
sphere('Cloud center', (0, 0, .20), (.15, .12, .12), pal['porcelain'], parent=f_cl)
sphere('Cloud left', (-.13, 0, .16), (.11, .10, .10), pal['slate'], parent=f_cl)
sphere('Cloud right', (.13, 0, .16), (.11, .10, .10), pal['porcelain'], parent=f_cl)

f_mk = prop_group(scene, 'FeelingsMask', (fl_x + .86, fl_y - .18, 1.08))
box('Mask stand', (0, .04, .05), (.30, .18, .08), pal['dark_wood'], .015, f_mk)
sphere('Mask face', (0, -.02, .22), (.16, .09, .18), pal['jade'], parent=f_mk)
torus('Mask brow ring', (0, -.08, .26), .08, .016, pal['gold'], parent=f_mk).rotation_euler.x = pi / 2

f_bd = prop_group(scene, 'FeelingsHallBoard', (fl_x, fl_y - .72, .92))
box('Feelings board placard', (0, 0, 0), (.92, .07, .32), pal['sand_light'], .02, f_bd)
box('Feelings board header', (0, -.04, .06), (.60, .012, .03), pal['amber'], .005, f_bd)
anchor(scene, 'Stop_Hsk3Feelings', (fl_x, fl_y, 3.48))

# Peaks Fellowship & Holiday Table (hsk3-feelings-3-2) north of Feelings Hall at (3.4, 6.8)
fw_x, fw_y = 3.4, 6.8
terrace('Fellowship desk terrace', fw_x, fw_y, .26, 2.3, 1.45, .20, pal['sand_light'], pal['edge'], vertices=8)
box('Fellowship desk base', (fw_x, fw_y, .62), (2.55, .76, .74), pal['dark_wood'], .04)
box('Fellowship desk top', (fw_x, fw_y, 1.02), (2.68, .88, .10), pal['sand'], .03)

w_te = prop_group(scene, 'FellowshipTea', (fw_x - .84, fw_y, 1.08))
box('Tea tray', (0, 0, .03), (.48, .34, .05), pal['dark_wood'], .012, w_te)
sphere('Teapot body', (-.08, 0, .14), (.12, .12, .10), pal['jade'], parent=w_te)
cylinder('Teapot lid', (-.08, 0, .24), .05, .03, pal['gold'], vertices=14, parent=w_te)
for cx in (.10, .16):
    cylinder('Tea cup', (cx, -.04 if cx > .12 else .06, .09), .04, .08, pal['porcelain'], vertices=14, parent=w_te)

w_ar = prop_group(scene, 'FellowshipArch', (fw_x, fw_y, 1.08))
for px in (-.16, .16):
    cylinder('Arch post', (px, 0, .16), .03, .30, pal['amber'], vertices=12, parent=w_ar)
box('Arch beam', (0, 0, .30), (.46, .08, .07), pal['gold'], .015, w_ar)

w_dr = prop_group(scene, 'FellowshipDrum', (fw_x + .84, fw_y, 1.08))
box('Drum stand', (0, 0, .06), (.34, .24, .10), pal['dark_wood'], .015, w_dr)
cylinder('Holiday drum', (0, 0, .20), .15, .22, pal['amber'], vertices=18, parent=w_dr).rotation_euler.x = pi / 2
torus('Drum rim', (0, -.11, .20), .14, .016, pal['gold'], parent=w_dr).rotation_euler.x = pi / 2

w_bd = prop_group(scene, 'FellowshipTableBoard', (fw_x, fw_y - .48, .92))
box('Fellowship board placard', (0, 0, 0), (.88, .07, .32), pal['sand_light'], .02, w_bd)
box('Fellowship board header', (0, -.04, .06), (.56, .012, .028), pal['gold'], .005, w_bd)

# Reserved Emerald Peaks highland terraces (Logic, Central HSK 3 Mastery Hall)
terrace('Reserved Peaks Logic terrace', -3.6, 3.8, .28, 2.7, 1.9, .22, pal['sand'], pal['edge'], vertices=8)
terrace('Reserved HSK3 Mastery crest', 0.0, .6, .34, 2.8, 2.0, .26, pal['sand_light'], pal['gold'], vertices=8)

# Alpine cobblestone road, progression barriers, lantern posts & mountain pines
stone_path(scene, 'Peaks', [
    (nt_x, nt_y - 1.1, .26),
    (ar_x, ar_y - 1.0, .26),
    (ac_x, ac_y - 1.0, .26),
    (3.4, 3.6, .26),
    (-3.6, 3.8, .26),
    (0.0, .6, .30),
], .64, pal)

barrier_gate(scene, 'Barrier_Hsk3Arena', (-2.1, -3.0, .24), -.24, pal, span=1.35, height=1.45)
barrier_gate(scene, 'Barrier_Hsk3Academy', (3.8, -2.5, .24), .31, pal, span=1.35, height=1.45)
barrier_gate(scene, 'Barrier_Hsk3Feelings', (5.0, 1.2, .24), 1.05, pal, span=1.35, height=1.45)

for idx, (tx, ty, h, sp) in enumerate([
    (-9.6, 1.8, 2.35, 1.12), (-8.0, 5.6, 2.25, 1.08),
    (-.2, 6.4, 2.30, 1.14), (8.6, 4.2, 2.20, 1.10),
    (10.2, -2.4, 2.15, 1.08), (4.2, -5.8, 2.10, 1.04),
]):
    stylized_tree(scene, f'Peaks pine {idx}', (tx, ty, .24), h, sp, pal, seed=900 + idx)

for idx, (lx, ly) in enumerate([
    (-2.0, -3.8), (3.4, -3.2), (6.2, 2.8), (.2, 4.2), (-6.8, 1.2),
]):
    lantern_post(scene, f'Peaks lantern {idx}', (lx, ly, .26), pal, scale=.96)

required = [
    'Stop_Hsk3Nature', 'Stop_Hsk3Arena', 'Stop_Hsk3Academy', 'Stop_Hsk3Feelings',
    'PeaksNatureRoof', 'NatureSpring', 'NatureAutumn', 'NatureSea', 'NatureSeasonsBoard',
    'ZooPanda', 'ZooHerd', 'ZooPark', 'ZooReserveBoard',
    'ArenaHallRoof', 'ArenaTennis', 'ArenaBadminton', 'ArenaJump', 'ArenaMatchBoard',
    'ArtsConcert', 'ArtsCamera', 'ArtsNews', 'ArtsStageBoard',
    'PeaksAcademyRoof', 'AcademyEbook', 'AcademyNotes', 'AcademyHomework', 'AcademyHallBoard',
    'StudyDict', 'StudyReview', 'StudyMath', 'StudySeminarBoard',
    'UsageCommon', 'UsageAlmost', 'UsageMust', 'UsageAdviceBoard',
    'PeaksFeelingsRoof', 'FeelingsLantern', 'FeelingsCloud', 'FeelingsMask', 'FeelingsHallBoard',
    'FellowshipTea', 'FellowshipArch', 'FellowshipDrum', 'FellowshipTableBoard',
    'Barrier_Hsk3Arena', 'Barrier_Hsk3Academy', 'Barrier_Hsk3Feelings',
    'Path_Peaks_00', 'Path_Peaks_05',
]
export_draco_glb(scene, args.output.resolve(), required)
