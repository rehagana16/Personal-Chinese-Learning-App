"""Build Region 7: HSK 3 Jade Citadel GLB (Draco compressed) with Errands Office, Registry Desk, and Office Tower."""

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

# Citadel Registry Desk (hsk3-errands-3-2) south of Citadel Errands Office at (-5.2, -5.4)
pr_x, pr_y = -5.2, -5.4
terrace('Registry desk terrace', pr_x, pr_y, .26, 2.3, 1.45, .20, pal['sand_light'], pal['edge'], vertices=8)
box('Registry desk base', (pr_x, pr_y, .62), (2.55, .76, .74), pal['dark_wood'], .04)
box('Registry desk top', (pr_x, pr_y, 1.02), (2.68, .88, .10), pal['sand'], .03)

p_pp = prop_group(scene, 'ProfilePassport', (pr_x - .84, pr_y, 1.08))
box('Passport cover', (0, 0, .06), (.38, .48, .08), pal['amber'], .015, p_pp)
box('Passport pages', (0, 0, .11), (.32, .42, .03), pal['porcelain'], .008, p_pp)
cylinder('Passport gold crest', (0, 0, .135), .07, .015, pal['gold'], vertices=18, parent=p_pp)

p_cd = prop_group(scene, 'ProfileCard', (pr_x, pr_y, 1.08))
box('Card stand', (0, .06, .08), (.46, .16, .14), pal['slate'], .02, p_cd)
card = box('Service card face', (0, -.02, .22), (.48, .05, .30), pal['jade'], .015, p_cd)
card.rotation_euler.x = -.18
box('Card gold chip', (-.12, -.05, .24), (.10, .02, .08), pal['gold'], .005, p_cd)

p_lv = prop_group(scene, 'ProfileLeaveSlip', (pr_x + .84, pr_y, 1.08))
box('Leave slip sheet', (0, 0, .04), (.46, .34, .05), pal['porcelain'], .01, p_lv)
box('Leave slip header', (0, .09, .07), (.32, .05, .012), pal['jade'], .004, p_lv)
cylinder('Leave stamp base', (.14, -.06, .10), .08, .08, pal['dark_wood'], vertices=16, parent=p_lv)
cylinder('Leave stamp knob', (.14, -.06, .20), .045, .14, pal['gold'], vertices=14, parent=p_lv)

p_bd = prop_group(scene, 'ProfileDeskBoard', (pr_x, pr_y - .48, .92))
box('Registry board placard', (0, 0, 0), (.88, .07, .32), pal['sand_light'], .02, p_bd)
box('Registry board header', (0, -.04, .06), (.56, .012, .028), pal['jade'], .005, p_bd)

# ---------------------------------------------------------------------------
# 2. Citadel Office & Career Tower (hsk3-office-3-1) at (0.8, -3.4)
# ---------------------------------------------------------------------------
of_x, of_y = .8, -3.4
terrace('Office terrace', of_x, of_y, .34, 3.6, 2.7, .28, pal['sand_light'], pal['slate'], pal['gold'], vertices=10)
for dx in (-1.50, 1.50):
    for dy in (-1.05, 1.05):
        box('Office column plinth', (of_x + dx, of_y + dy, .46), (.32, .32, .20), pal['slate'], .02)
        cylinder('Office column', (of_x + dx, of_y + dy, 1.42), .095, 1.80, pal['dark_wood'], vertices=14)
curved_roof(scene, 'OfficeTowerRoof', of_x, of_y, 2.32, 4.05, 2.90, .88, pal['roof_tiles'])
sphere('Office roof finial', (of_x, of_y, 3.26), (.11, .11, .13), pal['gold'])
box('Office counter base', (of_x, of_y - .18, .68), (2.68, .86, .58), pal['dark_wood'], .04)
box('Office counter top', (of_x, of_y - .18, 1.02), (2.82, .96, .09), pal['sand'], .03)

o_gv = prop_group(scene, 'OfficeGavel', (of_x - .86, of_y - .18, 1.08))
cylinder('Meeting bell base', (0, 0, .05), .22, .08, pal['slate'], vertices=22, parent=o_gv)
sphere('Meeting bell dome', (0, 0, .16), (.19, .19, .15), pal['jade'], parent=o_gv)
cylinder('Meeting bell striker', (0, 0, .32), .045, .07, pal['gold'], vertices=14, parent=o_gv)

o_rs = prop_group(scene, 'OfficeRoster', (of_x, of_y - .18, 1.08))
box('Roster board', (0, 0, .06), (.46, .52, .07), pal['dark_wood'], .015, o_rs)
box('Roster sheet', (0, -.01, .11), (.38, .44, .03), pal['porcelain'], .008, o_rs)
box('Roster gold clip', (0, .20, .14), (.18, .08, .05), pal['gold'], .01, o_rs)

o_st = prop_group(scene, 'OfficeStamp', (of_x + .86, of_y - .18, 1.08))
box('Decision seal pad', (-.12, 0, .05), (.28, .28, .07), pal['amber'], .015, o_st)
box('Decision brass cube', (.14, 0, .11), (.20, .20, .18), pal['gold'], .015, o_st)
sphere('Decision seal crown', (.14, 0, .25), (.08, .08, .09), pal['jade'], parent=o_st)

o_bd = prop_group(scene, 'OfficeTowerBoard', (of_x, of_y - .72, .92))
box('Office board placard', (0, 0, 0), (.92, .07, .32), pal['sand_light'], .02, o_bd)
box('Office board header', (0, -.04, .06), (.60, .012, .03), pal['amber'], .005, o_bd)
anchor(scene, 'Stop_Hsk3Office', (of_x, of_y, 3.48))

# Reserved highland plots for upcoming Jade Citadel landmarks (Market, Rail, Clinic)
terrace('Reserved Market terrace', 6.4, -1.6, .28, 2.7, 1.9, .22, pal['sand'], pal['edge'], vertices=8)
terrace('Reserved Rail terrace', 3.4, 3.6, .28, 2.7, 1.9, .22, pal['sand_light'], pal['edge'], vertices=8)
terrace('Reserved Clinic terrace', -3.6, 3.8, .28, 2.7, 1.9, .22, pal['sand'], pal['edge'], vertices=8)

# Citadel cobblestone grand avenue, progression barrier, lantern posts & highland pines
stone_path(scene, 'Citadel', [
    (er_x, er_y - 1.1, .26),
    (of_x, of_y - 1.0, .26),
    (6.4, -1.6, .26),
    (3.4, 3.6, .26),
    (-3.6, 3.8, .26),
], .64, pal)

barrier_gate(scene, 'Barrier_Hsk3Office', (-2.1, -3.0, .24), -.24, pal, span=1.35, height=1.45)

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
    'Stop_Hsk3Errands', 'Stop_Hsk3Office',
    'CitadelRoof', 'CitadelBoxes', 'CitadelBroom', 'CitadelLedger', 'CitadelErrandsBoard',
    'ProfilePassport', 'ProfileCard', 'ProfileLeaveSlip', 'ProfileDeskBoard',
    'OfficeTowerRoof', 'OfficeGavel', 'OfficeRoster', 'OfficeStamp', 'OfficeTowerBoard',
    'Barrier_Hsk3Office',
    'Path_Citadel_00', 'Path_Citadel_04',
]
export_draco_glb(scene, args.output.resolve(), required)
