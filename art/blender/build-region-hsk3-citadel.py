"""Build Region 7: HSK 3 Jade Citadel GLB (Draco compressed) with all 5 landmarks (Errands, Office, Dining, Rail, Clinic)."""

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

# Citadel Workflow Desk (hsk3-office-3-2) south of Office Tower at (0.9, -6.5)
cr_x, cr_y = .9, -6.5
terrace('Workflow desk terrace', cr_x, cr_y, .26, 2.3, 1.45, .20, pal['sand_light'], pal['edge'], vertices=8)
box('Workflow desk base', (cr_x, cr_y, .62), (2.55, .76, .74), pal['dark_wood'], .04)
box('Workflow desk top', (cr_x, cr_y, 1.02), (2.68, .88, .10), pal['sand'], .03)

w_em = prop_group(scene, 'CareerInbox', (cr_x - .84, cr_y, 1.08))
box('Inbox tray base', (0, 0, .06), (.48, .38, .08), pal['jade'], .015, w_em)
box('Inbox envelope', (0, 0, .14), (.38, .26, .06), pal['porcelain'], .01, w_em)
box('Inbox brass bar', (0, -.12, .18), (.28, .03, .03), pal['gold'], .005, w_em)

w_lt = prop_group(scene, 'CareerLetter', (cr_x, cr_y, 1.08))
box('Letter parchment', (0, 0, .05), (.48, .34, .06), pal['porcelain'], .012, w_lt)
cylinder('Letter wax seal', (0, -.02, .10), .08, .035, pal['amber'], vertices=18, parent=w_lt)
box('Letter gold band', (0, 0, .085), (.48, .05, .012), pal['gold'], .004, w_lt)

w_wb = prop_group(scene, 'CareerWebsite', (cr_x + .84, cr_y, 1.08))
box('Monitor stand', (0, .06, .05), (.26, .18, .08), pal['slate'], .015, w_wb)
box('Monitor bezel', (0, .02, .26), (.52, .07, .34), pal['dark_wood'], .02, w_wb)
box('Monitor screen', (0, -.02, .26), (.44, .02, .26), pal['jade'], .008, w_wb)

w_bd = prop_group(scene, 'CareerWorkBoard', (cr_x, cr_y - .48, .92))
box('Workflow board placard', (0, 0, 0), (.88, .07, .32), pal['sand_light'], .02, w_bd)
box('Workflow board header', (0, -.04, .06), (.56, .012, .028), pal['gold'], .005, w_bd)

# Citadel Reports Alcove (hsk3-office-3-3) north of Office Tower at (0.4, 0.2)
rp_x, rp_y = .4, .2
terrace('Reports alcove terrace', rp_x, rp_y, .26, 2.3, 1.45, .20, pal['sand_light'], pal['edge'], vertices=8)
box('Reports desk base', (rp_x, rp_y, .62), (2.55, .76, .74), pal['dark_wood'], .04)
box('Reports desk top', (rp_x, rp_y, 1.02), (2.68, .88, .10), pal['sand'], .03)

r_im = prop_group(scene, 'ReportStairs', (rp_x - .84, rp_y, 1.08))
box('Step bar one', (-.16, 0, .08), (.14, .26, .14), pal['slate'], .015, r_im)
box('Step bar two', (0, 0, .14), (.14, .26, .26), pal['jade'], .015, r_im)
box('Step bar three', (.16, 0, .20), (.14, .26, .38), pal['gold'], .015, r_im)

r_dv = prop_group(scene, 'ReportCompass', (rp_x, rp_y, 1.08))
cylinder('Growth compass base', (0, 0, .06), .22, .10, pal['slate'], vertices=20, parent=r_dv)
sphere('Growth globe', (0, 0, .22), (.16, .16, .16), pal['jade'], parent=r_dv)
torus('Growth brass ring', (0, 0, .22), .20, .022, pal['gold'], parent=r_dv).rotation_euler.x = pi / 3

r_vc = prop_group(scene, 'ReportCalendar', (rp_x + .84, rp_y, 1.08))
box('Holiday stand', (0, .05, .14), (.44, .18, .26), pal['dark_wood'], .02, r_vc)
box('Holiday page', (0, -.04, .16), (.38, .04, .22), pal['porcelain'], .01, r_vc)
box('Holiday tab', (0, -.06, .24), (.34, .02, .05), pal['amber'], .005, r_vc)

r_bd = prop_group(scene, 'ReportPlanBoard', (rp_x, rp_y - .48, .92))
box('Reports board placard', (0, 0, 0), (.88, .07, .32), pal['sand_light'], .02, r_bd)
box('Reports board header', (0, -.04, .06), (.56, .012, .028), pal['jade'], .005, r_bd)

# ---------------------------------------------------------------------------
# 3. Citadel Dining & Market Hall (hsk3-market-3-1) at (6.4, -1.6)
# ---------------------------------------------------------------------------
mk_x, mk_y = 6.4, -1.6
terrace('Dining Hall terrace', mk_x, mk_y, .34, 3.6, 2.7, .28, pal['sand'], pal['slate'], pal['gold'], vertices=10)
for dx in (-1.50, 1.50):
    for dy in (-1.05, 1.05):
        box('Dining column plinth', (mk_x + dx, mk_y + dy, .46), (.32, .32, .20), pal['slate'], .02)
        cylinder('Dining column', (mk_x + dx, mk_y + dy, 1.42), .095, 1.80, pal['dark_wood'], vertices=14)
curved_roof(scene, 'DiningHallRoof', mk_x, mk_y, 2.32, 4.05, 2.90, .88, pal['amber'])
sphere('Dining roof finial', (mk_x, mk_y, 3.26), (.11, .11, .13), pal['gold'])
box('Dining counter base', (mk_x, mk_y - .18, .68), (2.68, .86, .58), pal['dark_wood'], .04)
box('Dining counter top', (mk_x, mk_y - .18, 1.02), (2.82, .96, .09), pal['sand_light'], .03)

d_ck = prop_group(scene, 'DiningCake', (mk_x - .86, mk_y - .18, 1.08))
cylinder('Cake plate', (0, 0, .03), .26, .04, pal['slate'], vertices=22, parent=d_ck)
cylinder('Cake lower tier', (0, 0, .13), .21, .16, pal['porcelain'], vertices=22, parent=d_ck)
cylinder('Cake upper tier', (0, 0, .25), .14, .12, pal['amber'], vertices=20, parent=d_ck)
sphere('Cake topper', (0, 0, .34), (.05, .05, .05), pal['gold'], parent=d_ck)

d_nd = prop_group(scene, 'DiningNoodles', (mk_x, mk_y - .18, 1.08))
cylinder('Noodle bowl', (0, 0, .12), .22, .22, pal['jade'], vertices=22, parent=d_nd)
cylinder('Noodle broth', (0, 0, .22), .19, .04, pal['gold'], vertices=20, parent=d_nd)
c1 = cylinder('Chopstick one', (.06, -.02, .28), .015, .42, pal['dark_wood'], vertices=10, parent=d_nd)
c1.rotation_euler.y = pi / 3
c2 = cylinder('Chopstick two', (.06, .04, .28), .015, .42, pal['dark_wood'], vertices=10, parent=d_nd)
c2.rotation_euler.y = pi / 3.4

d_dr = prop_group(scene, 'DiningDrinks', (mk_x + .86, mk_y - .18, 1.08))
cylinder('Beverage bottle', (-.10, 0, .18), .10, .34, pal['jade'], vertices=18, parent=d_dr)
cylinder('Beverage cap', (-.10, 0, .37), .055, .06, pal['gold'], vertices=14, parent=d_dr)
cylinder('Water flask', (.12, 0, .15), .09, .28, pal['porcelain'], vertices=18, parent=d_dr)
cylinder('Water cap', (.12, 0, .31), .05, .05, pal['slate'], vertices=14, parent=d_dr)

d_bd = prop_group(scene, 'DiningHallBoard', (mk_x, mk_y - .72, .92))
box('Dining board placard', (0, 0, 0), (.92, .07, .32), pal['sand_light'], .02, d_bd)
box('Dining board header', (0, -.04, .06), (.60, .012, .03), pal['amber'], .005, d_bd)
anchor(scene, 'Stop_Hsk3Market', (mk_x, mk_y, 3.48))

# Citadel Produce & Wardrobe Counter (hsk3-market-3-2) south of Dining Hall at (7.2, -5.0)
wd_x, wd_y = 7.2, -5.0
terrace('Wardrobe counter terrace', wd_x, wd_y, .26, 2.3, 1.45, .20, pal['sand_light'], pal['edge'], vertices=8)
box('Wardrobe desk base', (wd_x, wd_y, .62), (2.55, .76, .74), pal['dark_wood'], .04)
box('Wardrobe desk top', (wd_x, wd_y, 1.02), (2.68, .88, .10), pal['sand'], .03)

m_fr = prop_group(scene, 'MarketFruit', (wd_x - .84, wd_y, 1.08))
box('Fruit crate', (0, 0, .08), (.52, .38, .14), pal['dark_wood'], .015, m_fr)
sphere('Watermelon', (-.10, 0, .20), (.14, .14, .13), pal['jade'], parent=m_fr)
box('Banana bunch', (.14, 0, .18), (.18, .10, .08), pal['gold'], .02, m_fr)

m_ct = prop_group(scene, 'MarketCoat', (wd_x, wd_y, 1.08))
box('Overcoat fold', (0, 0, .10), (.50, .36, .16), pal['slate'], .025, m_ct)
box('Shirt collar fold', (0, 0, .22), (.42, .30, .09), pal['porcelain'], .02, m_ct)
box('Shirt gold buttons', (0, -.14, .22), (.05, .02, .08), pal['gold'], .005, m_ct)

m_br = prop_group(scene, 'MarketBeer', (wd_x + .84, wd_y, 1.08))
cylinder('Ice pail', (0, 0, .10), .20, .18, pal['porcelain'], vertices=20, parent=m_br)
cylinder('Beer bottle one', (-.07, 0, .24), .06, .26, pal['amber'], vertices=16, parent=m_br)
cylinder('Beer bottle two', (.07, .02, .22), .06, .24, pal['jade'], vertices=16, parent=m_br)

m_bd = prop_group(scene, 'MarketLedgerBoard', (wd_x, wd_y - .48, .92))
box('Market ledger placard', (0, 0, 0), (.88, .07, .32), pal['sand_light'], .02, m_bd)
box('Market ledger header', (0, -.04, .06), (.56, .012, .028), pal['gold'], .005, m_bd)

# Citadel Gift Boutique Counter (hsk3-market-3-3) northeast of Dining Hall at (8.6, 1.6)
gf_x, gf_y = 8.6, 1.6
terrace('Gift boutique terrace', gf_x, gf_y, .26, 2.3, 1.45, .20, pal['sand_light'], pal['edge'], vertices=8)
box('Gift desk base', (gf_x, gf_y, .62), (2.55, .76, .74), pal['dark_wood'], .04)
box('Gift desk top', (gf_x, gf_y, 1.02), (2.68, .88, .10), pal['sand'], .03)

g_sh = prop_group(scene, 'GiftShoes', (gf_x - .84, gf_y, 1.08))
box('Shoe left', (-.12, 0, .08), (.16, .34, .12), pal['jade'], .025, g_sh)
box('Shoe right', (.12, 0, .08), (.16, .34, .12), pal['jade'], .025, g_sh)
box('Shoe box trim', (0, .14, .14), (.44, .08, .06), pal['gold'], .01, g_sh)

g_um = prop_group(scene, 'GiftUmbrella', (gf_x, gf_y, 1.08))
cylinder('Umbrella canopy', (0, 0, .26), .24, .12, pal['gold'], vertices=18, parent=g_um)
cylinder('Umbrella shaft', (0, 0, .14), .025, .26, pal['dark_wood'], vertices=12, parent=g_um)
box('Raincoat fold', (.16, .06, .07), (.24, .22, .10), pal['amber'], .015, g_um)

g_st = prop_group(scene, 'GiftShorts', (gf_x + .84, gf_y, 1.08))
box('Shorts tray', (0, 0, .04), (.50, .38, .06), pal['porcelain'], .015, g_st)
box('Blue shorts left', (-.10, 0, .12), (.18, .28, .10), pal['roof_tiles'], .02, g_st)
box('Blue shorts right', (.10, 0, .12), (.18, .28, .10), pal['roof_tiles'], .02, g_st)

g_bd = prop_group(scene, 'GiftBoutiqueBoard', (gf_x, gf_y - .48, .92))
box('Gift board placard', (0, 0, 0), (.88, .07, .32), pal['sand_light'], .02, g_bd)
box('Gift board header', (0, -.04, .06), (.56, .012, .028), pal['amber'], .005, g_bd)

# ---------------------------------------------------------------------------
# 4. Citadel High-Speed Rail Station (hsk3-rail-3-1) at (3.4, 3.6)
# ---------------------------------------------------------------------------
rl_x, rl_y = 3.4, 3.6
terrace('Rail Station terrace', rl_x, rl_y, .34, 3.6, 2.7, .28, pal['sand_light'], pal['slate'], pal['gold'], vertices=10)
for dx in (-1.50, 1.50):
    for dy in (-1.05, 1.05):
        box('Rail column plinth', (rl_x + dx, rl_y + dy, .46), (.32, .32, .20), pal['slate'], .02)
        cylinder('Rail column', (rl_x + dx, rl_y + dy, 1.42), .095, 1.80, pal['dark_wood'], vertices=14)
curved_roof(scene, 'RailStationRoof', rl_x, rl_y, 2.32, 4.05, 2.90, .88, pal['slate'])
sphere('Rail roof finial', (rl_x, rl_y, 3.26), (.11, .11, .13), pal['gold'])
box('Rail counter base', (rl_x, rl_y - .18, .68), (2.68, .86, .58), pal['dark_wood'], .04)
box('Rail counter top', (rl_x, rl_y - .18, 1.02), (2.82, .96, .09), pal['sand'], .03)

t_hs = prop_group(scene, 'RailTrain', (rl_x - .86, rl_y - .18, 1.08))
box('Rail track', (0, 0, .03), (.66, .28, .04), pal['slate'], .01, t_hs)
box('Bullet train body', (-.04, 0, .15), (.54, .22, .18), pal['porcelain'], .04, t_hs)
box('Bullet train stripe', (-.04, -.112, .15), (.52, .012, .04), pal['jade'], .004, t_hs)
sphere('Bullet train nose', (.24, 0, .14), (.12, .11, .09), pal['gold'], parent=t_hs)

t_cr = prop_group(scene, 'RailCar', (rl_x, rl_y - .18, 1.08))
box('Car chassis', (0, 0, .11), (.56, .30, .16), pal['jade'], .03, t_cr)
box('Car cabin', (0, 0, .23), (.34, .26, .12), pal['porcelain'], .02, t_cr)
for wx in (-.18, .18):
    w = cylinder('Car wheel', (wx, -.16, .06), .06, .05, pal['dark_wood'], vertices=14, parent=t_cr)
    w.rotation_euler.x = pi / 2

t_bk = prop_group(scene, 'RailBike', (rl_x + .86, rl_y - .18, 1.08))
for bx in (-.18, .18):
    wh = torus('Bike wheel', (bx, -.04, .13), .11, .022, pal['slate'], parent=t_bk)
    wh.rotation_euler.x = pi / 2
box('Bike crossbar', (0, -.04, .18), (.36, .03, .03), pal['gold'], .006, t_bk)
box('Ferry hull', (0, .12, .08), (.46, .16, .10), pal['amber'], .02, t_bk)

t_bd = prop_group(scene, 'RailStationBoard', (rl_x, rl_y - .72, .92))
box('Rail board placard', (0, 0, 0), (.92, .07, .32), pal['sand_light'], .02, t_bd)
box('Rail board header', (0, -.04, .06), (.60, .012, .03), pal['jade'], .005, t_bd)
anchor(scene, 'Stop_Hsk3Rail', (rl_x, rl_y, 3.48))

# Citadel Compass & Map Kiosk (hsk3-rail-3-2) north of Rail Station at (3.4, 6.8)
cp_x, cp_y = 3.4, 6.8
terrace('Compass kiosk terrace', cp_x, cp_y, .26, 2.3, 1.45, .20, pal['sand_light'], pal['edge'], vertices=8)
box('Compass desk base', (cp_x, cp_y, .62), (2.55, .76, .74), pal['dark_wood'], .04)
box('Compass desk top', (cp_x, cp_y, 1.02), (2.68, .88, .10), pal['sand'], .03)

q_ht = prop_group(scene, 'CompassHotel', (cp_x - .84, cp_y, 1.08))
box('Guest hotel base', (0, 0, .20), (.42, .34, .38), pal['porcelain'], .02, q_ht)
curved_roof(scene, 'Guest hotel roof', 0, 0, .42, .50, .42, .16, pal['jade'], parent=q_ht)
sphere('Guest hotel finial', (0, 0, .60), (.05, .05, .05), pal['gold'], parent=q_ht)

q_st = prop_group(scene, 'CompassStreet', (cp_x, cp_y, 1.08))
cylinder('Signpost base', (0, 0, .05), .18, .08, pal['slate'], vertices=18, parent=q_st)
cylinder('Signpost pole', (0, 0, .26), .035, .42, pal['dark_wood'], vertices=14, parent=q_st)
box('Signpost east arm', (.12, 0, .38), (.32, .05, .08), pal['gold'], .01, q_st)
box('Signpost west arm', (-.12, 0, .28), (.32, .05, .08), pal['jade'], .01, q_st)

q_mp = prop_group(scene, 'CompassMap', (cp_x + .84, cp_y, 1.08))
box('Map parchment', (0, 0, .04), (.54, .38, .05), pal['sand_light'], .012, q_mp)
cylinder('Compass dial ring', (0, 0, .09), .13, .04, pal['gold'], vertices=20, parent=q_mp)
cylinder('Compass dial needle', (0, 0, .12), .04, .03, pal['amber'], vertices=14, parent=q_mp)

q_bd = prop_group(scene, 'CompassGuideBoard', (cp_x, cp_y - .48, .92))
box('Compass board placard', (0, 0, 0), (.88, .07, .32), pal['sand_light'], .02, q_bd)
box('Compass board header', (0, -.04, .06), (.56, .012, .028), pal['gold'], .005, q_bd)

# ---------------------------------------------------------------------------
# 5. Citadel Wellness & Home Clinic (hsk3-clinic-3-1) at (-3.6, 3.8)
# ---------------------------------------------------------------------------
cl_x, cl_y = -3.6, 3.8
terrace('Clinic terrace', cl_x, cl_y, .34, 3.6, 2.7, .28, pal['sand'], pal['slate'], pal['gold'], vertices=10)
for dx in (-1.50, 1.50):
    for dy in (-1.05, 1.05):
        box('Clinic column plinth', (cl_x + dx, cl_y + dy, .46), (.32, .32, .20), pal['slate'], .02)
        cylinder('Clinic column', (cl_x + dx, cl_y + dy, 1.42), .095, 1.80, pal['dark_wood'], vertices=14)
curved_roof(scene, 'ClinicPavilionRoof', cl_x, cl_y, 2.32, 4.05, 2.90, .88, pal['jade'])
sphere('Clinic roof finial', (cl_x, cl_y, 3.26), (.11, .11, .13), pal['gold'])
box('Clinic counter base', (cl_x, cl_y - .18, .68), (2.68, .86, .58), pal['dark_wood'], .04)
box('Clinic counter top', (cl_x, cl_y - .18, 1.02), (2.82, .96, .09), pal['porcelain'], .03)

k_ct = prop_group(scene, 'ClinicWardCot', (cl_x - .86, cl_y - .18, 1.08))
box('Ward cot frame', (0, 0, .08), (.56, .34, .12), pal['dark_wood'], .015, k_ct)
box('Ward mattress', (0, 0, .16), (.50, .28, .08), pal['porcelain'], .015, k_ct)
box('Ward blanket', (.06, 0, .21), (.32, .26, .05), pal['jade'], .012, k_ct)
box('Ward pillow', (-.16, 0, .22), (.12, .22, .06), pal['sand_light'], .015, k_ct)

k_ex = prop_group(scene, 'ClinicWorkout', (cl_x, cl_y - .18, 1.08))
box('Workout mat', (0, 0, .03), (.56, .36, .04), pal['jade'], .01, k_ex)
cylinder('Dumbbell bar', (0, 0, .12), .022, .34, pal['gold'], vertices=12, parent=k_ex).rotation_euler.y = pi / 2
for dx in (-.16, .16):
    w = cylinder('Dumbbell plate', (dx, 0, .12), .085, .06, pal['slate'], vertices=16, parent=k_ex)
    w.rotation_euler.y = pi / 2

k_hy = prop_group(scene, 'ClinicHygiene', (cl_x + .86, cl_y - .18, 1.08))
cylinder('Wash basin', (-.08, 0, .10), .20, .16, pal['porcelain'], vertices=22, parent=k_hy)
cylinder('Toothbrush cup', (.18, 0, .12), .08, .20, pal['amber'], vertices=16, parent=k_hy)
cylinder('Toothbrush handle', (.18, 0, .26), .016, .18, pal['gold'], vertices=10, parent=k_hy)

k_bd = prop_group(scene, 'ClinicCareBoard', (cl_x, cl_y - .72, .92))
box('Clinic board placard', (0, 0, 0), (.92, .07, .32), pal['sand_light'], .02, k_bd)
box('Clinic board header', (0, -.04, .06), (.60, .012, .03), pal['jade'], .005, k_bd)
anchor(scene, 'Stop_Hsk3Clinic', (cl_x, cl_y, 3.48))

# Citadel Residence & Appliance Alcove (hsk3-clinic-3-2) north of Clinic at (-4.0, 6.8)
hm_x, hm_y = -4.0, 6.8
terrace('Home alcove terrace', hm_x, hm_y, .26, 2.3, 1.45, .20, pal['sand_light'], pal['edge'], vertices=8)
box('Home desk base', (hm_x, hm_y, .62), (2.55, .76, .74), pal['dark_wood'], .04)
box('Home desk top', (hm_x, hm_y, 1.02), (2.68, .88, .10), pal['sand'], .03)

h_ac = prop_group(scene, 'HomeAirCon', (hm_x - .84, hm_y, 1.08))
box('AC housing', (0, 0, .16), (.56, .24, .22), pal['porcelain'], .025, h_ac)
box('AC vent louver', (0, -.12, .12), (.46, .02, .06), pal['slate'], .005, h_ac)
box('AC status bar', (.16, -.12, .22), (.10, .015, .025), pal['jade'], .004, h_ac)

h_fr = prop_group(scene, 'HomeFridge', (hm_x, hm_y, 1.08))
box('Fridge cabinet', (0, 0, .26), (.38, .32, .50), pal['porcelain'], .02, h_fr)
box('Fridge seam', (0, -.162, .26), (.36, .012, .02), pal['slate'], .004, h_fr)
box('Fridge handle upper', (.11, -.17, .36), (.025, .025, .12), pal['gold'], .004, h_fr)
box('Fridge handle lower', (.11, -.17, .16), (.025, .025, .12), pal['gold'], .004, h_fr)

h_ws = prop_group(scene, 'HomeWasher', (hm_x + .84, hm_y, 1.08))
box('Washer body', (0, 0, .20), (.42, .36, .38), pal['porcelain'], .02, h_ws)
drum = cylinder('Washer drum', (0, -.18, .18), .12, .04, pal['slate'], vertices=20, parent=h_ws)
drum.rotation_euler.x = pi / 2
glass = cylinder('Washer glass', (0, -.195, .18), .085, .02, pal['jade'], vertices=18, parent=h_ws)
glass.rotation_euler.x = pi / 2

h_bd = prop_group(scene, 'HomeResidenceBoard', (hm_x, hm_y - .48, .92))
box('Home board placard', (0, 0, 0), (.88, .07, .32), pal['sand_light'], .02, h_bd)
box('Home board header', (0, -.04, .06), (.56, .012, .028), pal['amber'], .005, h_bd)

# Citadel cobblestone grand avenue, progression barriers, lantern posts & highland pines
stone_path(scene, 'Citadel', [
    (er_x, er_y - 1.1, .26),
    (of_x, of_y - 1.0, .26),
    (mk_x, mk_y - 1.0, .26),
    (rl_x, rl_y - 1.0, .26),
    (cl_x, cl_y - 1.0, .26),
], .64, pal)

barrier_gate(scene, 'Barrier_Hsk3Office', (-2.1, -3.0, .24), -.24, pal, span=1.35, height=1.45)
barrier_gate(scene, 'Barrier_Hsk3Market', (3.8, -2.5, .24), .31, pal, span=1.35, height=1.45)
barrier_gate(scene, 'Barrier_Hsk3Rail', (4.9, 1.1, .24), -.53, pal, span=1.35, height=1.45)
barrier_gate(scene, 'Barrier_Hsk3Clinic', (-.1, 3.7, .24), .03, pal, span=1.35, height=1.45)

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
    'Stop_Hsk3Errands', 'Stop_Hsk3Office', 'Stop_Hsk3Market', 'Stop_Hsk3Rail', 'Stop_Hsk3Clinic',
    'CitadelRoof', 'CitadelBoxes', 'CitadelBroom', 'CitadelLedger', 'CitadelErrandsBoard',
    'ProfilePassport', 'ProfileCard', 'ProfileLeaveSlip', 'ProfileDeskBoard',
    'OfficeTowerRoof', 'OfficeGavel', 'OfficeRoster', 'OfficeStamp', 'OfficeTowerBoard',
    'CareerInbox', 'CareerLetter', 'CareerWebsite', 'CareerWorkBoard',
    'ReportStairs', 'ReportCompass', 'ReportCalendar', 'ReportPlanBoard',
    'DiningHallRoof', 'DiningCake', 'DiningNoodles', 'DiningDrinks', 'DiningHallBoard',
    'MarketFruit', 'MarketCoat', 'MarketBeer', 'MarketLedgerBoard',
    'GiftShoes', 'GiftUmbrella', 'GiftShorts', 'GiftBoutiqueBoard',
    'RailStationRoof', 'RailTrain', 'RailCar', 'RailBike', 'RailStationBoard',
    'CompassHotel', 'CompassStreet', 'CompassMap', 'CompassGuideBoard',
    'ClinicPavilionRoof', 'ClinicWardCot', 'ClinicWorkout', 'ClinicHygiene', 'ClinicCareBoard',
    'HomeAirCon', 'HomeFridge', 'HomeWasher', 'HomeResidenceBoard',
    'Barrier_Hsk3Office', 'Barrier_Hsk3Market', 'Barrier_Hsk3Rail', 'Barrier_Hsk3Clinic',
    'Path_Citadel_00', 'Path_Citadel_04',
]
export_draco_glb(scene, args.output.resolve(), required)
