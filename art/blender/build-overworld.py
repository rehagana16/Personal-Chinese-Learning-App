"""Build the Jade Village 3D Overworld archipelago GLB (Draco compressed)."""

import argparse
from math import atan2, pi
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from diorama_kit import (  # noqa: E402
    anchor, arched_bridge, barrier_gate, box, build_palette, curved_roof, cylinder,
    export_draco_glb, lantern_post, prop_group, reset_scene, sphere, stone_path,
    stylized_tree, terrace,
)

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--output', type=Path, required=True)
args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])

scene = reset_scene()
pal = build_palette()

# Tranquil dusk jade sea framing the floating valley archipelago.
sea = cylinder('Overworld sea', (0, 1.0, -.42), 24.0, .30, pal['water'], vertices=48)
for x, y, r in [(-7.2, -4.4, 3.6), (-2.2, -1.6, 3.0), (2.6, -1.8, 3.2), (5.5, 2.6, 3.2), (.4, 5.4, 3.1)]:
    ring = cylinder('Shore ripple', (x, y, -.255), r, .02, pal['water_mark'], vertices=32)

# 1. Region 1: Courtyard & School (SW)
c_x, c_y, c_z = -6.8, -4.4, .45
r1 = prop_group(scene, 'Region_Courtyard', (c_x, c_y, c_z))
terrace('Courtyard island', 0, 0, 0, 2.95, 2.45, .92, pal['meadow'], pal['slate'], pal['edge'], parent=r1)
box('Courtyard mini base', (-.55, -.25, .12), (1.4, 1.1, .14), pal['sand_light'], .03, r1)
curved_roof(scene, 'Courtyard mini pavilion', -.55, -.25, .75, 1.55, 1.15, .58, pal['roof_tiles'], parent=r1)
for dx in (-.52, .52):
    for dy in (-.38, .38):
        cylinder('Courtyard mini pillar', (-.55 + dx, -.25 + dy, .46), .05, .56, pal['dark_wood'], vertices=10, parent=r1)
for i, (lx, ly) in enumerate([(-1.45, -.75), (-.85, -1.05), (-.15, -.88)]):
    sphere(f'Courtyard mini lantern {i}', (lx, ly, .28), (.13, .13, .16), pal['amber'], parent=r1)
# Mini Village School silhouette
box('Mini school body', (.95, .45, .36), (1.05, .72, .52), pal['sand_light'], .03, r1)
curved_roof(scene, 'Mini school roof', .95, .45, .64, 1.25, .92, .38, pal['roof_tiles'], parent=r1)
anchor(scene, 'Anchor_Region_Courtyard', (c_x, c_y, c_z + 1.55))

# 2. Region 2: Gate & Town Square (Center-West)
g_x, g_y, g_z = -2.2, -1.5, .70
r2 = prop_group(scene, 'Region_Gate', (g_x, g_y, g_z))
terrace('Gate island', 0, 0, 0, 2.55, 2.20, 1.15, pal['sand'], pal['slate'], pal['edge'], parent=r2)
for sx in (-.62, .62):
    box('Gate arch post', (sx, .10, .62), (.18, .18, 1.05), pal['dark_wood'], .02, r2)
curved_roof(scene, 'Gate arch roof', 0, .10, 1.12, 1.95, .78, .50, pal['roof_tiles'], parent=r2)
cylinder('Weather spire', (-1.05, .65, .48), .22, .76, pal['porcelain'], vertices=12, bevel=.02, parent=r2)
sphere('Weather finial', (-1.05, .65, .96), (.14, .14, .16), pal['gold'], parent=r2)
box('Welcome kiosk', (.95, -.55, .30), (.78, .64, .42), pal['tile'], .02, r2)
curved_roof(scene, 'Welcome kiosk roof', .95, -.55, .52, .96, .82, .32, pal['roof_tiles'], parent=r2)
anchor(scene, 'Anchor_Region_Gate', (g_x, g_y, g_z + 1.75))

# 3. Region 3: Market & Station Quarter (Center-East)
m_x, m_y, m_z = 2.6, -1.7, .85
r3 = prop_group(scene, 'Region_Market', (m_x, m_y, m_z))
terrace('Market island', 0, 0, 0, 2.75, 2.35, 1.30, pal['sand_light'], pal['slate'], pal['edge'], parent=r3)
for idx, (mx, my, col) in enumerate([(-.85, -.45, pal['porcelain']), (.05, .48, pal['tile']), (1.05, -.35, pal['roof_tiles'])]):
    box(f'Market stall {idx}', (mx, my, .30), (.88, .66, .42), pal['sand'], .02, r3)
    box(f'Market awning {idx}', (mx, my, .56), (1.02, .78, .12), col, .02, r3)
box('Clinic mini cross', (-1.05, .62, .42), (.64, .56, .58), pal['sand_light'], .02, r3)
box('Clinic trim', (-1.05, .62, .74), (.70, .62, .08), pal['porcelain'], .015, r3)
anchor(scene, 'Anchor_Region_Market', (m_x, m_y, m_z + 1.55))

# 4. Region 4: Garden & Academy District (NE)
a_x, a_y, a_z = 5.4, 2.5, 1.05
r4 = prop_group(scene, 'Region_Academy', (a_x, a_y, a_z))
terrace('Academy island', 0, 0, 0, 2.65, 2.35, 1.50, pal['meadow'], pal['slate'], pal['jade'], parent=r4)
box('Academy hall', (0, .35, .42), (1.45, .88, .64), pal['porcelain'], .03, r4)
curved_roof(scene, 'Academy roof', 0, .35, .76, 1.72, 1.12, .52, pal['roof_tiles'], parent=r4)
cylinder('Garden pond', (-.95, -.55, .10), .56, .08, pal['water'], vertices=20, parent=r4)
sphere('Garden lantern', (.95, -.65, .36), (.14, .14, .18), pal['keeper_glow'], parent=r4)
anchor(scene, 'Anchor_Region_Academy', (a_x, a_y, a_z + 1.65))

# 5. Region 5: Crafts & Festival Hall (North)
f_x, f_y, f_z = .4, 5.2, 1.25
r5 = prop_group(scene, 'Region_Festival', (f_x, f_y, f_z))
terrace('Festival island', 0, 0, 0, 2.65, 2.25, 1.70, pal['sand'], pal['slate'], pal['edge'], parent=r5)
box('Workshop tower', (-.75, .20, .58), (.82, .76, .96), pal['tile'], .03, r5)
curved_roof(scene, 'Workshop tower roof', -.75, .20, 1.08, 1.04, .98, .44, pal['roof_tiles'], parent=r5)
box('Festival pavilion', (.75, -.15, .42), (1.15, .92, .62), pal['dark_wood'], .03, r5)
curved_roof(scene, 'Festival roof', .75, -.15, .75, 1.38, 1.14, .54, pal['roof_tiles'], parent=r5)
sphere('Festival hearth glow', (.75, -.68, .42), (.16, .16, .20), pal['keeper_glow'], parent=r5)
anchor(scene, 'Anchor_Region_Festival', (f_x, f_y, f_z + 1.85))

# 6. Region 6: HSK 2 Cloud Harbor (Northwest - now playable!)
h2_x, h2_y, h2_z = -6.6, 5.4, 1.40
h2 = prop_group(scene, 'Region_HSK2', (h2_x, h2_y, h2_z))
terrace('HSK2 island', 0, 0, 0, 2.75, 2.25, 1.85, pal['meadow'], pal['slate'], pal['jade'], parent=h2)
box('HSK2 harbor hall', (-.35, .15, .44), (1.35, .86, .66), pal['porcelain'], .03, h2)
curved_roof(scene, 'HSK2 pagoda', -.35, .15, .78, 1.65, 1.12, .58, pal['jade'], parent=h2)
cylinder('HSK2 beacon tower', (.95, -.35, .52), .24, .92, pal['dark_wood'], vertices=14, parent=h2)
sphere('HSK2 beacon glow', (.95, -.35, 1.06), (.18, .18, .20), pal['keeper_glow'], parent=h2)
anchor(scene, 'Anchor_Region_HSK2', (h2_x, h2_y, h2_z + 1.85))

# 7. Region 7: HSK 3 Jade Citadel (High North - now playable!)
h3_x, h3_y, h3_z = -1.8, 9.2, 1.75
h3 = prop_group(scene, 'Region_HSK3', (h3_x, h3_y, h3_z))
terrace('HSK3 island', 0, 0, 0, 2.85, 2.20, 2.20, pal['meadow'], pal['slate'], pal['gold'], parent=h3)
box('HSK3 citadel keep', (0, .15, .52), (1.42, .96, .82), pal['porcelain'], .03, h3)
curved_roof(scene, 'HSK3 citadel', 0, .15, .96, 1.82, 1.28, .72, pal['gold'], parent=h3)
sphere('HSK3 citadel beacon', (0, .15, 1.74), (.16, .16, .18), pal['keeper_glow'], parent=h3)
anchor(scene, 'Anchor_Region_HSK3', (h3_x, h3_y, h3_z + 2.05))

# 8. Region 8: HSK 3 Emerald Peaks (High Northeast - now playable!)
p3_x, p3_y, p3_z = 4.4, 9.6, 1.95
p3 = prop_group(scene, 'Region_HSK3_Peaks', (p3_x, p3_y, p3_z))
terrace('HSK3 Peaks island', 0, 0, 0, 2.75, 2.15, 2.35, pal['meadow'], pal['slate'], pal['jade'], parent=p3)
box('HSK3 peaks lodge', (-.25, .10, .48), (1.34, .88, .74), pal['porcelain'], .03, p3)
curved_roof(scene, 'HSK3 peaks roof', -.25, .10, .88, 1.70, 1.18, .66, pal['jade'], parent=p3)
sphere('HSK3 peaks spire', (1.05, .35, .95), (.44, .44, .78), pal['slate'], parent=p3)
sphere('HSK3 peaks beacon', (-.25, .10, 1.62), (.16, .16, .18), pal['keeper_glow'], parent=p3)
anchor(scene, 'Anchor_Region_HSK3_Peaks', (p3_x, p3_y, p3_z + 2.00))

# Distant mist-shrouded future island (HSK 4 horizon)
h4 = prop_group(scene, 'Region_HSK4', (10.2, 8.6, 2.25))
terrace('HSK4 island', 0, 0, 0, 2.45, 1.95, 2.65, pal['horizon'], pal['slate'], parent=h4)
curved_roof(scene, 'HSK4 summit', 0, 0, .68, 1.55, 1.18, .82, pal['horizon'], parent=h4)
anchor(scene, 'Anchor_Region_HSK4', (10.2, 8.6, 4.05))

# Connecting bridges and progression barriers between consecutive regions.
links = [
    ('Gate', (-4.4, -2.9, .54), (-3.8, -2.5, .64), (-4.1, -2.7, .60)),
    ('Market', (-.1, -1.55, .74), (.45, -1.62, .80), (.18, -1.58, .78)),
    ('Academy', (3.7, .15, .90), (4.4, 1.05, 1.00), (4.05, .60, .96)),
    ('Festival', (3.4, 3.6, 1.12), (2.2, 4.3, 1.20), (2.8, 3.95, 1.18)),
    ('HSK2', (-2.1, 5.3, 1.30), (-3.9, 5.35, 1.36), (-3.0, 5.32, 1.34)),
    ('HSK3', (-4.8, 6.8, 1.50), (-3.4, 7.9, 1.68), (-4.1, 7.35, 1.60)),
    ('HSK3_Peaks', (.85, 9.35, 1.82), (1.85, 9.45, 1.92), (1.35, 9.40, 1.88)),
]
for target_name, p1, p2, mid in links:
    arched_bridge(scene, f'Bridge_To_{target_name}', p1, p2, .86, .34, pal, steps=7)
    ang = atan2(p2[1] - p1[1], p2[0] - p1[0])
    barrier_gate(scene, f'Barrier_Region_{target_name}', mid, ang, pal, span=1.05, height=1.25)

# Road spline waypoints connecting the 8 playable regions.
stone_path(scene, 'Overworld', [
    (c_x, c_y, c_z + .05),
    (g_x, g_y, g_z + .05),
    (m_x, m_y, m_z + .05),
    (a_x, a_y, a_z + .05),
    (f_x, f_y, f_z + .05),
    (h2_x, h2_y, h2_z + .05),
    (h3_x, h3_y, h3_z + .05),
    (p3_x, p3_y, p3_z + .05),
], .42, pal)

# Warm accent trees and lantern posts across terraces.
for idx, (tx, ty, tz, h, sp) in enumerate([
    (-8.8, -3.2, .50, 1.35, .78), (-5.1, -5.8, .50, 1.25, .72),
    (-3.7, -.2, .75, 1.30, .74), (1.3, -3.3, .90, 1.25, .72),
    (7.2, 1.9, 1.10, 1.45, .82), (4.4, 3.9, 1.10, 1.30, .74),
    (-1.4, 6.2, 1.30, 1.40, .80), (2.1, 6.4, 1.30, 1.25, .72),
]):
    stylized_tree(scene, f'Overworld tree {idx}', (tx, ty, tz), h, sp, pal, seed=100 + idx)

for idx, (lx, ly, lz) in enumerate([
    (-5.5, -3.6, .52), (-1.2, -2.5, .76), (3.8, -2.6, .91), (4.3, 1.7, 1.11), (-.4, 4.3, 1.31),
]):
    lantern_post(scene, f'Overworld lantern {idx}', (lx, ly, lz), pal, scale=.72)

required = [
    'Region_Courtyard', 'Region_Gate', 'Region_Market', 'Region_Academy', 'Region_Festival',
    'Region_HSK2', 'Region_HSK3', 'Region_HSK3_Peaks', 'Region_HSK4',
    'Anchor_Region_Courtyard', 'Anchor_Region_Gate', 'Anchor_Region_Market',
    'Anchor_Region_Academy', 'Anchor_Region_Festival', 'Anchor_Region_HSK2',
    'Anchor_Region_HSK3', 'Anchor_Region_HSK3_Peaks', 'Anchor_Region_HSK4',
    'Barrier_Region_Gate', 'Barrier_Region_Market', 'Barrier_Region_Academy', 'Barrier_Region_Festival',
    'Barrier_Region_HSK2', 'Barrier_Region_HSK3', 'Barrier_Region_HSK3_Peaks',
    'Path_Overworld_00', 'Path_Overworld_07',
]
export_draco_glb(scene, args.output.resolve(), required)
