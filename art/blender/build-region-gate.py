"""Build Region 2: Gate & Town Square GLB (Draco compressed) with 3 landmarks."""

import argparse
from math import pi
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

# Windswept hillside pass and stone square overlooking dusk water.
cylinder('Region 2 water base', (0.0, 0.0, -.52), 20.5, .34, pal['water'], vertices=48)
terrace('Gate square main terrace', 0.0, -.1, .18, 12.6, 8.6, 1.05, pal['meadow'], pal['slate'], pal['edge'], vertices=16)

# ---------------------------------------------------------------------------
# 1. Weather Pavilion (weather-pavilion-1-1 & 1-2) at (-6.8, -2.2)
# ---------------------------------------------------------------------------
wp_x, wp_y = -6.8, -2.2
terrace('Weather terrace', wp_x, wp_y, .28, 3.3, 2.7, .24, pal['sand_light'], pal['edge'], vertices=10)
for dx in (-1.35, 1.35):
    for dy in (-1.05, 1.05):
        box('Weather column base', (wp_x + dx, wp_y + dy, .38), (.28, .28, .18), pal['slate'], .02)
        cylinder('Weather column', (wp_x + dx, wp_y + dy, 1.24), .085, 1.60, pal['dark_wood'], vertices=14)
curved_roof(scene, 'WeatherCanopy', wp_x, wp_y, 2.02, 3.60, 2.80, .86, pal['roof_tiles'])
cylinder('Weather spire', (wp_x, wp_y, 2.98), .05, .30, pal['gold'], vertices=12)
sphere('Weather sun orb', (wp_x, wp_y, 3.16), (.11, .11, .11), pal['amber'])
# Forecast table inside pavilion
box('Weather desk', (wp_x, wp_y - .15, .66), (1.30, .62, .62), pal['dark_wood'], .04)
box('Weather sun dial', (wp_x - .32, wp_y - .15, 1.02), (.34, .34, .08), pal['gold'], .015)
sphere('Weather cloud model', (wp_x + .30, wp_y - .15, 1.08), (.20, .14, .12), pal['sand_light'])
anchor(scene, 'Stop_Weather', (wp_x, wp_y, 3.35))

# Rain & Snow Stand (weather-pavilion-1-2) at (-4.6, -4.6)
rs_x, rs_y = -4.6, -4.6
box('Rain stand base', (rs_x, rs_y, .60), (2.70, .74, .74), pal['dark_wood'], .04)
box('Rain stand shelf', (rs_x, rs_y, 1.00), (2.84, .88, .10), pal['sand'], .03)
for name, dx, mat, drops in [
    ('RainTodayRain', -1.02, pal['porcelain'], 3),
    ('RainTodaySnow', -.34, pal['sand_light'], 2),
    ('RainTomorrowRain', .34, pal['water'], 3),
    ('RainTomorrowSnow', 1.02, pal['sand_light'], 3),
]:
    card = prop_group(scene, name, (rs_x + dx, rs_y, 1.06))
    box(name + ' plaque', (0, 0, .28), (.52, .16, .52), pal['slate'], .025, card)
    sphere(name + ' cloud', (0, -.09, .38), (.16, .08, .11), mat, parent=card)
    for idx in range(drops):
        sphere(name + ' drop', ((idx - (drops - 1) / 2) * .11, -.10, .16), (.04, .04, .06), mat, parent=card)
slip = prop_group(scene, 'RainWeatherSlip', (rs_x, rs_y - .48, .92))
box('Rain forecast slip', (0, 0, 0), (.84, .07, .30), pal['sand_light'], .02, slip)
box('Rain slip lines', (0, -.04, .04), (.54, .012, .025), pal['slate'], .004, slip)

# ---------------------------------------------------------------------------
# 2. Village Gate (village-gate-1-1 & 1-2) at (0.0, 2.4)
# ---------------------------------------------------------------------------
vg_x, vg_y = 0.0, 2.4
terrace('Gate plaza', vg_x, vg_y, .30, 3.4, 2.5, .26, pal['sand'], pal['edge'], vertices=10)
for side in (-1.35, 1.35):
    box('Gate plinth', (vg_x + side, vg_y, .46), (.48, .48, .32), pal['slate'], .03)
    cylinder('Gate main pillar', (vg_x + side, vg_y, 1.65), .14, 2.18, pal['dark_wood'], vertices=16)
    cylinder('Gate lantern cord', (vg_x + side * .80, vg_y - .26, 2.36), .015, .24, pal['rough_brass'], vertices=8)
    sphere('Gate hanging lantern', (vg_x + side * .80, vg_y - .26, 2.10), (.18, .18, .22), pal['keeper_glow'])
box('Gate crossbeam', (vg_x, vg_y, 2.56), (3.45, .24, .26), pal['dark_wood'], .03)
box('Gate plaque', (vg_x, vg_y - .15, 2.56), (1.05, .08, .38), pal['gold'], .02)
curved_roof(scene, 'GateRoof', vg_x, vg_y, 2.74, 4.10, 1.55, .86, pal['roof_tiles'])

# Directional left/right signpost in front of gate
cylinder('Signpost pole', (vg_x, vg_y - 1.25, .92), .06, 1.30, pal['dark_wood'], vertices=12)
left_arrow = prop_group(scene, 'GateLeftArrow', (vg_x - .58, vg_y - 1.25, 1.32))
box('Left arrow board', (0, 0, 0), (.95, .10, .28), pal['amber'], .025, left_arrow)
box('Left arrow tip', (-.52, 0, 0), (.24, .10, .24), pal['gold'], .02, left_arrow).rotation_euler.y = pi / 4
right_arrow = prop_group(scene, 'GateRightArrow', (vg_x + .58, vg_y - 1.25, 1.04))
box('Right arrow board', (0, 0, 0), (.95, .10, .28), pal['porcelain'], .025, right_arrow)
box('Right arrow tip', (.52, 0, 0), (.24, .10, .24), pal['gold'], .02, right_arrow).rotation_euler.y = pi / 4
anchor(scene, 'Stop_Gate', (vg_x, vg_y, 3.75))

# Village Places Guide Stand (village-gate-1-2) at (-3.2, 4.4)
vp_x, vp_y = -3.2, 4.4
box('Places guide base', (vp_x, vp_y, .60), (2.75, .82, .74), pal['dark_wood'], .04)
box('Places guide top', (vp_x, vp_y, 1.00), (2.88, .94, .10), pal['sand_light'], .03)
# Shop miniature
p_shop = prop_group(scene, 'GatePlaceShop', (vp_x - .86, vp_y, 1.06))
box('Shop kiosk', (0, 0, .24), (.54, .44, .46), pal['sand'], .02, p_shop)
curved_roof(scene, 'Shop roof', 0, 0, .48, .72, .58, .26, pal['porcelain'], parent=p_shop)
# Restaurant miniature
p_rest = prop_group(scene, 'GatePlaceRestaurant', (vp_x, vp_y, 1.06))
box('Restaurant hall', (0, 0, .26), (.58, .46, .50), pal['dark_wood'], .02, p_rest)
curved_roof(scene, 'Restaurant roof', 0, 0, .52, .76, .62, .28, pal['amber'], parent=p_rest)
# Cinema / Theater miniature
p_cin = prop_group(scene, 'GatePlaceCinema', (vp_x + .86, vp_y, 1.06))
box('Cinema facade', (0, 0, .28), (.56, .46, .54), pal['slate'], .02, p_cin)
box('Cinema screen', (0, -.24, .30), (.36, .04, .24), pal['gold'], .01, p_cin)
curved_roof(scene, 'Cinema roof', 0, 0, .56, .74, .60, .24, pal['roof_tiles'], parent=p_cin)
p_board = prop_group(scene, 'GatePlaceBoard', (vp_x, vp_y - .50, .92))
box('Places guide placard', (0, 0, 0), (.92, .07, .32), pal['sand_light'], .02, p_board)
box('Places placard line', (0, -.04, .04), (.60, .012, .025), pal['slate'], .004, p_board)

# Home Directions & Devices Stand (village-gate-1-3) east of Village Gate at (3.4, 3.8)
hd_x, hd_y = 3.4, 3.8
terrace('Home directions terrace', hd_x, hd_y, .26, 2.25, 1.45, .20, pal['sand_light'], pal['edge'], vertices=8)
box('Home stand base', (hd_x, hd_y, .62), (2.55, .76, .74), pal['dark_wood'], .04)
box('Home stand top', (hd_x, hd_y, 1.02), (2.68, .88, .10), pal['sand'], .03)
h_car = prop_group(scene, 'HomeCar', (hd_x - .84, hd_y, 1.08))
box('Home car body', (0, 0, .14), (.58, .34, .20), pal['amber'], .03, h_car)
box('Home car cab', (0, 0, .28), (.34, .30, .14), pal['porcelain'], .02, h_car)
for wx in (-.18, .18):
    for wy in (-.17, .17):
        w = cylinder('Home car wheel', (wx, wy, .06), .06, .04, pal['slate'], vertices=14, parent=h_car)
        w.rotation_euler.x = pi / 2
h_pc = prop_group(scene, 'HomeComputer', (hd_x, hd_y, 1.08))
box('Home pc base', (0, 0, .05), (.50, .36, .07), pal['slate'], .015, h_pc)
box('Home pc screen', (0, .15, .24), (.50, .06, .34), pal['dark_wood'], .015, h_pc)
box('Home pc glow', (0, .11, .24), (.40, .02, .25), pal['porcelain'], .008, h_pc)
h_tv = prop_group(scene, 'HomeTv', (hd_x + .84, hd_y, 1.08))
box('Home tv frame', (0, 0, .24), (.56, .26, .42), pal['dark_wood'], .025, h_tv)
box('Home tv screen', (0, -.14, .24), (.44, .03, .30), pal['sand_light'], .01, h_tv)
cylinder('Home tv antenna l', (-.10, 0, .52), .012, .18, pal['gold'], vertices=8, parent=h_tv)
cylinder('Home tv antenna r', (.10, 0, .52), .012, .18, pal['gold'], vertices=8, parent=h_tv)
h_bd = prop_group(scene, 'HomeErrandBoard', (hd_x, hd_y - .48, .92))
box('Home errand placard', (0, 0, 0), (.88, .07, .32), pal['sand_light'], .02, h_bd)
box('Home errand header', (0, -.04, .06), (.56, .012, .028), pal['amber'], .005, h_bd)

# ---------------------------------------------------------------------------
# 3. Welcome Pavilion (welcome-pavilion-1-1 & 1-2) at (6.8, -1.8)
# ---------------------------------------------------------------------------
wl_x, wl_y = 6.8, -1.8
terrace('Welcome terrace', wl_x, wl_y, .30, 3.2, 2.6, .26, pal['sand_light'], pal['edge'], vertices=10)
for dx in (-1.30, 1.30):
    for dy in (-1.00, 1.00):
        cylinder('Welcome pillar', (wl_x + dx, wl_y + dy, 1.24), .085, 1.62, pal['dark_wood'], vertices=14)
curved_roof(scene, 'WelcomeRoof', wl_x, wl_y, 2.04, 3.45, 2.70, .86, pal['roof_tiles'])
sphere('Welcome finial', (wl_x, wl_y, 2.98), (.09, .09, .11), pal['gold'])
# Hospitality table, letter, visitor and host figures
box('Welcome table', (wl_x, wl_y - .10, .64), (1.12, .66, .58), pal['tile'], .035)
letter = prop_group(scene, 'WelcomeLetter', (wl_x, wl_y - .10, .96))
box('Welcome parchment', (0, 0, 0), (.46, .32, .04), pal['sand_light'], .01, letter)
box('Welcome seal', (.14, -.06, .025), (.08, .08, .02), pal['amber'], .005, letter)
for name, dx, robe in [('WelcomeVisitor', -.86, pal['porcelain']), ('WelcomeHost', .86, pal['amber'])]:
    fig = prop_group(scene, name, (wl_x + dx, wl_y - .10, .34))
    cylinder(name + ' robe', (0, 0, .36), .20, .70, robe, vertices=16, parent=fig)
    sphere(name + ' head', (0, 0, .84), (.15, .15, .16), pal['sand_light'], parent=fig)
anchor(scene, 'Stop_Welcome', (wl_x, wl_y, 3.25))

# Guest Desk (welcome-pavilion-1-2) at (8.2, -4.4)
gd_x, gd_y = 8.2, -4.4
box('Guest desk base', (gd_x, gd_y, .60), (2.55, .74, .74), pal['dark_wood'], .04)
box('Guest desk top', (gd_x, gd_y, 1.00), (2.68, .88, .10), pal['sand'], .03)
g_phone = prop_group(scene, 'GuestPhone', (gd_x - .82, gd_y, 1.06))
box('Phone body', (0, 0, .14), (.36, .28, .24), pal['slate'], .025, g_phone)
cylinder('Phone dial', (0, -.15, .14), .09, .04, pal['gold'], vertices=16, parent=g_phone).rotation_euler.x = pi / 2
box('Phone handset', (0, 0, .30), (.44, .10, .10), pal['dark_wood'], .02, g_phone)
g_happy = prop_group(scene, 'GuestHappy', (gd_x, gd_y, 1.06))
sphere('Happy lantern charm', (0, 0, .28), (.24, .24, .26), pal['amber'], parent=g_happy)
torus('Happy crown', (0, 0, .50), .12, .02, pal['gold'], parent=g_happy)
g_busy = prop_group(scene, 'GuestBusy', (gd_x + .82, gd_y, 1.06))
for idx in range(3):
    box(f'Busy ledger {idx}', (0, 0, .08 + idx * .13), (.44 - idx * .04, .34, .10),
        pal['porcelain'] if idx % 2 == 0 else pal['sand_light'], .015, g_busy)
g_note = prop_group(scene, 'GuestNote', (gd_x, gd_y - .48, .92))
box('Guest note card', (0, 0, 0), (.82, .07, .30), pal['sand_light'], .02, g_note)
box('Guest note line', (0, -.04, .04), (.52, .012, .025), pal['slate'], .004, g_note)

# Social Calls & Circle Desk (welcome-pavilion-1-3) north of Welcome Pavilion at (7.6, 1.8)
sc_x, sc_y = 7.6, 1.8
terrace('Social calls terrace', sc_x, sc_y, .26, 2.25, 1.45, .20, pal['sand_light'], pal['edge'], vertices=8)
box('Social desk base', (sc_x, sc_y, .62), (2.55, .76, .74), pal['dark_wood'], .04)
box('Social desk top', (sc_x, sc_y, 1.02), (2.68, .88, .10), pal['sand'], .03)
c_bf = prop_group(scene, 'CallBoyfriend', (sc_x - .84, sc_y, 1.08))
cylinder('Boyfriend robe', (0, 0, .24), .17, .46, pal['porcelain'], vertices=16, parent=c_bf)
torus('Boyfriend collar', (0, 0, .44), .13, .025, pal['jade'], parent=c_bf)
sphere('Boyfriend head', (0, 0, .58), (.13, .13, .14), pal['sand_light'], parent=c_bf)
c_gf = prop_group(scene, 'CallGirlfriend', (sc_x, sc_y, 1.08))
cylinder('Girlfriend robe', (0, 0, .24), .17, .46, pal['amber'], vertices=16, parent=c_gf)
sphere('Girlfriend head', (0, 0, .58), (.13, .13, .14), pal['sand_light'], parent=c_gf)
torus('Girlfriend hairpin', (0, 0, .70), .09, .02, pal['gold'], parent=c_gf)
c_kd = prop_group(scene, 'CallKid', (sc_x + .84, sc_y, 1.08))
cylinder('Kid robe', (0, 0, .17), .14, .32, pal['jade'], vertices=16, parent=c_kd)
sphere('Kid head', (0, 0, .42), (.12, .12, .12), pal['sand_light'], parent=c_kd)
sphere('Kid charm', (.16, -.06, .26), (.06, .06, .06), pal['gold'], parent=c_kd)
c_bd = prop_group(scene, 'SocialGuestBoard', (sc_x, sc_y - .48, .92))
box('Social guest placard', (0, 0, 0), (.88, .07, .32), pal['sand_light'], .02, c_bd)
box('Social guest header', (0, -.04, .06), (.56, .012, .028), pal['amber'], .005, c_bd)

# ---------------------------------------------------------------------------
# Paths, progression barriers, lantern posts & autumn trees
# ---------------------------------------------------------------------------
stone_path(scene, 'Gate', [
    (wp_x, wp_y, .24),
    (vg_x, vg_y - 1.1, .24),
    (wl_x, wl_y, .24),
], .60, pal)

barrier_gate(scene, 'Barrier_Gate', (-3.4, -.4, .22), .52, pal, span=1.35, height=1.45)
barrier_gate(scene, 'Barrier_Welcome', (3.6, -.1, .22), -.48, pal, span=1.35, height=1.45)

for idx, (tx, ty, h, sp) in enumerate([
    (-10.2, 1.6, 2.15, 1.15), (-8.6, 5.2, 2.00, 1.08),
    (3.8, 5.4, 2.25, 1.20), (10.4, 2.6, 2.05, 1.10),
    (1.2, -5.8, 1.95, 1.05), (-9.8, -5.2, 1.90, 1.00),
]):
    stylized_tree(scene, f'Gate tree {idx}', (tx, ty, .22), h, sp, pal, seed=300 + idx)

for idx, (lx, ly) in enumerate([
    (-4.0, -1.6), (-1.8, .8), (2.2, 1.0), (4.6, -2.6), (9.6, -.4),
]):
    lantern_post(scene, f'Gate lantern {idx}', (lx, ly, .24), pal, scale=.94)

required = [
    'Stop_Weather', 'Stop_Gate', 'Stop_Welcome',
    'WeatherCanopy', 'RainTodayRain', 'RainTodaySnow', 'RainTomorrowRain', 'RainTomorrowSnow', 'RainWeatherSlip',
    'GateRoof', 'GateLeftArrow', 'GateRightArrow',
    'GatePlaceShop', 'GatePlaceRestaurant', 'GatePlaceCinema', 'GatePlaceBoard',
    'HomeCar', 'HomeComputer', 'HomeTv', 'HomeErrandBoard',
    'WelcomeRoof', 'WelcomeLetter', 'WelcomeVisitor', 'WelcomeHost',
    'GuestPhone', 'GuestHappy', 'GuestBusy', 'GuestNote',
    'CallBoyfriend', 'CallGirlfriend', 'CallKid', 'SocialGuestBoard',
    'Barrier_Gate', 'Barrier_Welcome',
    'Path_Gate_00', 'Path_Gate_02',
]
export_draco_glb(scene, args.output.resolve(), required)
