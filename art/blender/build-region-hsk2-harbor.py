"""Build Region 6: HSK 2 Cloud Harbor GLB (Draco compressed) with Harbor Transit Hub + reserved HSK 2 plots."""

import argparse
from math import pi
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from diorama_kit import (  # noqa: E402
    anchor, box, build_palette, curved_roof, cylinder, export_draco_glb,
    lantern_post, prop_group, reset_scene, sphere, stone_path, stylized_tree,
    terrace, torus,
)

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--output', type=Path, required=True)
args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])

scene = reset_scene()
pal = build_palette()

# Dusk jade coastal harbor island with stone seawall and waterfront beacon.
cylinder('Region 6 water base', (0.0, 0.0, -.52), 21.0, .34, pal['water'], vertices=48)
torus('Harbor wave ring', (0.0, 0.0, -.33), 13.8, .08, pal['water_mark'])
terrace('Cloud Harbor main terrace', 0.0, 0.0, .18, 12.6, 8.6, 1.05, pal['meadow'], pal['slate'], pal['jade'], vertices=16)

# Harbor lighthouse beacon overlooking the southwest pier
lh_x, lh_y = -9.6, -4.4
cylinder('Beacon plinth', (lh_x, lh_y, .42), .72, .48, pal['slate'], vertices=16)
cylinder('Beacon shaft', (lh_x, lh_y, 1.48), .44, 1.72, pal['porcelain'], vertices=18)
cylinder('Beacon collar', (lh_x, lh_y, 2.38), .52, .12, pal['gold'], vertices=18)
sphere('Beacon lantern orb', (lh_x, lh_y, 2.66), (.34, .34, .34), pal['keeper_glow'])
curved_roof(scene, 'Beacon cap', lh_x, lh_y, 2.94, 1.15, 1.15, .42, pal['jade'])

# ---------------------------------------------------------------------------
# 1. Harbor Transit Hub (hsk2-transit-2-1) on the southwest waterfront at (-4.8, -1.8)
# ---------------------------------------------------------------------------
ht_x, ht_y = -4.8, -1.8
terrace('Transit hub terrace', ht_x, ht_y, .32, 3.6, 2.7, .28, pal['sand_light'], pal['slate'], pal['edge'], vertices=10)
for dx in (-1.50, 1.50):
    for dy in (-1.05, 1.05):
        box('Transit column plinth', (ht_x + dx, ht_y + dy, .44), (.32, .32, .20), pal['slate'], .02)
        cylinder('Transit column', (ht_x + dx, ht_y + dy, 1.40), .095, 1.80, pal['dark_wood'], vertices=14)
curved_roof(scene, 'HarborRoof', ht_x, ht_y, 2.30, 4.05, 2.90, .88, pal['jade'])
sphere('Transit roof finial', (ht_x, ht_y, 3.24), (.10, .10, .12), pal['gold'])
box('Transit counter base', (ht_x, ht_y - .18, .66), (2.68, .86, .58), pal['dark_wood'], .04)
box('Transit counter top', (ht_x, ht_y - .18, 1.00), (2.82, .96, .09), pal['sand'], .03)

# Three HSK 2 city transit props: Subway, City Bus, Taxi
h_sub = prop_group(scene, 'HarborSubway', (ht_x - .88, ht_y - .18, 1.06))
box('Subway body', (0, 0, .16), (.64, .30, .28), pal['porcelain'], .03, h_sub)
box('Subway stripe', (0, -.155, .18), (.56, .02, .08), pal['jade'], .005, h_sub)
box('Subway roof', (0, 0, .32), (.60, .28, .06), pal['slate'], .015, h_sub)

h_bus = prop_group(scene, 'HarborBus', (ht_x, ht_y - .18, 1.06))
box('Bus body', (0, 0, .18), (.66, .32, .32), pal['amber'], .03, h_bus)
box('Bus window band', (0, -.165, .24), (.54, .02, .10), pal['sand_light'], .005, h_bus)
for wx in (-.20, .20):
    w = cylinder('Bus wheel', (wx, -.16, .05), .055, .04, pal['slate'], vertices=12, parent=h_bus)
    w.rotation_euler.x = pi / 2

h_tax = prop_group(scene, 'HarborTaxi', (ht_x + .88, ht_y - .18, 1.06))
box('Taxi chassis', (0, 0, .12), (.58, .32, .18), pal['gold'], .03, h_tax)
box('Taxi cabin', (0, 0, .24), (.34, .28, .12), pal['sand_light'], .02, h_tax)
box('Taxi roof sign', (0, 0, .33), (.14, .08, .06), pal['amber'], .01, h_tax)

h_bd = prop_group(scene, 'HarborTransitBoard', (ht_x, ht_y - .72, .90))
box('Transit board placard', (0, 0, 0), (.92, .07, .32), pal['sand_light'], .02, h_bd)
box('Transit board header', (0, -.04, .06), (.60, .012, .03), pal['jade'], .005, h_bd)
anchor(scene, 'Stop_Hsk2Transit', (ht_x, ht_y, 3.45))

# ---------------------------------------------------------------------------
# Reserved waterfront plots for upcoming HSK 2 landmarks (Cafe, Sports, Home, School)
# ---------------------------------------------------------------------------
terrace('Reserved Cafe terrace', .8, -3.4, .26, 2.5, 1.8, .20, pal['sand'], pal['edge'], vertices=8)
terrace('Reserved Sports terrace', 6.4, -1.6, .26, 2.6, 1.9, .20, pal['sand_light'], pal['edge'], vertices=8)
terrace('Reserved Home terrace', 3.4, 3.6, .26, 2.6, 1.9, .20, pal['sand'], pal['edge'], vertices=8)
terrace('Reserved School terrace', -3.6, 3.8, .26, 2.6, 1.9, .20, pal['sand_light'], pal['edge'], vertices=8)

# Harbor cobblestone promenade, lantern posts & coastal trees
stone_path(scene, 'Harbor', [
    (ht_x, ht_y - 1.1, .24),
    (.8, -3.4, .24),
    (6.4, -1.6, .24),
    (3.4, 3.6, .24),
    (-3.6, 3.8, .24),
], .62, pal)

for idx, (tx, ty, h, sp) in enumerate([
    (-9.8, 1.4, 2.10, 1.14), (-8.2, 5.4, 2.00, 1.08),
    (-.2, 6.2, 2.15, 1.16), (8.4, 4.4, 2.05, 1.10),
    (10.2, -2.4, 2.00, 1.08), (4.2, -5.8, 1.95, 1.04),
]):
    stylized_tree(scene, f'Harbor tree {idx}', (tx, ty, .22), h, sp, pal, seed=700 + idx)

for idx, (lx, ly) in enumerate([
    (-2.0, -3.2), (3.4, -3.2), (6.0, 1.2), (.2, 4.2), (-6.8, 1.2),
]):
    lantern_post(scene, f'Harbor lantern {idx}', (lx, ly, .24), pal, scale=.94)

required = [
    'Stop_Hsk2Transit',
    'HarborRoof', 'HarborSubway', 'HarborBus', 'HarborTaxi', 'HarborTransitBoard',
    'Path_Harbor_00', 'Path_Harbor_04',
]
export_draco_glb(scene, args.output.resolve(), required)
