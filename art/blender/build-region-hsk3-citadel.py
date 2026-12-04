"""Build Region 7: HSK 3 Jade Citadel GLB (Draco compressed) with Citadel Errands Office + reserved HSK 3 plots."""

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

# Highland jade citadel plateau surrounded by mist clouds and mountain moat.
cylinder('Region 7 moat base', (0.0, 0.0, -.52), 21.0, .34, pal['water'], vertices=48)
torus('Citadel cloud ring', (0.0, 0.0, -.33), 13.8, .09, pal['water_mark'])
terrace('Jade Citadel main plateau', 0.0, 0.0, .20, 12.6, 8.6, 1.12, pal['meadow'], pal['slate'], pal['gold'], vertices=16)

# Citadel stone watchtower spire on the western cliff
wt_x, wt_y = -9.5, -4.2
box('Watchtower plinth', (wt_x, wt_y, .46), (1.35, 1.35, .52), pal['slate'], .03)
box('Watchtower shaft', (wt_x, wt_y, 1.62), (.92, .92, 1.84), pal['porcelain'], .03)
curved_roof(scene, 'Watchtower roof', wt_x, wt_y, 2.58, 1.55, 1.55, .62, pal['gold'])
sphere('Watchtower finial', (wt_x, wt_y, 3.26), (.14, .14, .16), pal['keeper_glow'])

# ---------------------------------------------------------------------------
# 1. Citadel Errands Office (hsk3-errands-3-1) on the southwest terrace at (-4.8, -1.8)
# ---------------------------------------------------------------------------
er_x, er_y = -4.8, -1.8
terrace('Errands terrace', er_x, er_y, .34, 3.6, 2.7, .28, pal['sand_light'], pal['slate'], pal['gold'], vertices=10)
for dx in (-1.50, 1.50):
    for dy in (-1.05, 1.05):
        box('Errands column plinth', (er_x + dx, er_y + dy, .46), (.32, .32, .20), pal['slate'], .02)
        cylinder('Errands column', (er_x + dx, er_y + dy, 1.42), .095, 1.80, pal['dark_wood'], vertices=14)
curved_roof(scene, 'CitadelRoof', er_x, er_y, 2.32, 4.05, 2.90, .88, pal['jade'])
sphere('Errands roof finial', (er_x, er_y, 3.26), (.11, .11, .13), pal['gold'])
box('Errands counter base', (er_x, er_y - .18, .68), (2.68, .86, .58), pal['dark_wood'], .04)
box('Errands counter top', (er_x, er_y - .18, 1.02), (2.82, .96, .09), pal['sand'], .03)

# Three HSK 3 office errand props: Moving Crates, Cleaning Broom & Pail, Lost-Item Ledger
c_mv = prop_group(scene, 'CitadelBoxes', (er_x - .88, er_y - .18, 1.08))
box('Moving crate lower', (0, 0, .14), (.52, .36, .26), pal['amber'], .02, c_mv)
box('Moving crate upper', (.04, 0, .33), (.38, .28, .16), pal['sand_light'], .02, c_mv)
box('Crate gold cord', (0, -.185, .14), (.06, .015, .26), pal['gold'], .005, c_mv)

c_cl = prop_group(scene, 'CitadelBroom', (er_x, er_y - .18, 1.08))
cylinder('Cleaning pail', (-.12, 0, .14), .15, .26, pal['jade'], vertices=18, parent=c_cl)
cylinder('Broom handle', (.16, 0, .24), .028, .46, pal['dark_wood'], vertices=12, parent=c_cl)
box('Broom bristles', (.16, 0, .06), (.22, .10, .12), pal['gold'], .015, c_cl)

c_ck = prop_group(scene, 'CitadelLedger', (er_x + .88, er_y - .18, 1.08))
box('Ledger cover', (0, 0, .06), (.52, .34, .08), pal['slate'], .015, c_ck)
box('Ledger pages', (0, 0, .11), (.44, .28, .04), pal['porcelain'], .01, c_ck)
torus('Loupe lens rim', (.10, -.04, .22), .09, .02, pal['gold'], parent=c_ck)
cylinder('Loupe handle', (.20, -.12, .17), .02, .14, pal['dark_wood'], vertices=10, parent=c_ck).rotation_euler.y = pi / 4

c_bd = prop_group(scene, 'CitadelErrandsBoard', (er_x, er_y - .72, .92))
box('Errands board placard', (0, 0, 0), (.92, .07, .32), pal['sand_light'], .02, c_bd)
box('Errands board header', (0, -.04, .06), (.60, .012, .03), pal['gold'], .005, c_bd)
anchor(scene, 'Stop_Hsk3Errands', (er_x, er_y, 3.48))

# Reserved highland plots for upcoming Jade Citadel landmarks (Office, Market, Rail, Clinic)
terrace('Reserved Office terrace', .8, -3.4, .28, 2.7, 1.9, .22, pal['sand_light'], pal['edge'], vertices=8)
terrace('Reserved Market terrace', 6.4, -1.6, .28, 2.7, 1.9, .22, pal['sand'], pal['edge'], vertices=8)
terrace('Reserved Rail terrace', 3.4, 3.6, .28, 2.7, 1.9, .22, pal['sand_light'], pal['edge'], vertices=8)
terrace('Reserved Clinic terrace', -3.6, 3.8, .28, 2.7, 1.9, .22, pal['sand'], pal['edge'], vertices=8)

# Citadel cobblestone grand avenue, lantern posts & highland pines
stone_path(scene, 'Citadel', [
    (er_x, er_y - 1.1, .26),
    (.8, -3.4, .26),
    (6.4, -1.6, .26),
    (3.4, 3.6, .26),
    (-3.6, 3.8, .26),
], .64, pal)

for idx, (tx, ty, h, sp) in enumerate([
    (-9.8, 1.4, 2.25, 1.12), (-8.2, 5.4, 2.15, 1.08),
    (-.2, 6.2, 2.20, 1.14), (8.4, 4.4, 2.10, 1.10),
    (10.2, -2.4, 2.05, 1.08), (4.2, -5.8, 2.00, 1.04),
]):
    stylized_tree(scene, f'Citadel tree {idx}', (tx, ty, .24), h, sp, pal, seed=800 + idx)

for idx, (lx, ly) in enumerate([
    (-2.0, -3.8), (3.4, -3.2), (6.0, 1.2), (.2, 4.2), (-6.8, 1.2),
]):
    lantern_post(scene, f'Citadel lantern {idx}', (lx, ly, .26), pal, scale=.96)

required = [
    'Stop_Hsk3Errands',
    'CitadelRoof', 'CitadelBoxes', 'CitadelBroom', 'CitadelLedger', 'CitadelErrandsBoard',
    'Path_Citadel_00', 'Path_Citadel_04',
]
export_draco_glb(scene, args.output.resolve(), required)
