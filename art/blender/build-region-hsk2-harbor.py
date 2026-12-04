"""Build Region 6: HSK 2 Cloud Harbor GLB (Draco compressed) with Harbor Transit Hub + reserved HSK 2 plots."""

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

# Harbor Travel Desk (hsk2-transit-2-2) south of Harbor Transit Hub at (-5.2, -5.4)
tv_x, tv_y = -5.2, -5.4
terrace('Travel desk terrace', tv_x, tv_y, .26, 2.3, 1.45, .20, pal['sand_light'], pal['edge'], vertices=8)
box('Travel desk base', (tv_x, tv_y, .62), (2.55, .76, .74), pal['dark_wood'], .04)
box('Travel desk top', (tv_x, tv_y, 1.02), (2.68, .88, .10), pal['sand'], .03)
t_pl = prop_group(scene, 'TravelPlane', (tv_x - .84, tv_y, 1.08))
box('Travel jet body', (0, 0, .18), (.60, .16, .16), pal['porcelain'], .03, t_pl)
box('Travel jet wings', (0, 0, .18), (.20, .66, .05), pal['gold'], .015, t_pl)
box('Travel jet tail', (-.24, 0, .28), (.10, .06, .16), pal['jade'], .01, t_pl)
t_ht = prop_group(scene, 'TravelHotel', (tv_x, tv_y, 1.08))
box('Hotel tower base', (0, 0, .22), (.46, .38, .42), pal['sand_light'], .02, t_ht)
box('Hotel tower upper', (0, 0, .48), (.36, .30, .20), pal['porcelain'], .02, t_ht)
curved_roof(scene, 'Hotel roof', 0, 0, .58, .52, .44, .18, pal['jade'], parent=t_ht)
t_tr = prop_group(scene, 'TravelTour', (tv_x + .84, tv_y, 1.08))
cylinder('Tour compass base', (0, 0, .08), .24, .12, pal['slate'], vertices=20, parent=t_tr)
cylinder('Tour compass face', (0, 0, .16), .20, .06, pal['amber'], vertices=20, parent=t_tr)
sphere('Tour lantern orb', (0, 0, .34), (.14, .14, .16), pal['gold'], parent=t_tr)
t_bd = prop_group(scene, 'TravelPlanBoard', (tv_x, tv_y - .48, .92))
box('Travel plan placard', (0, 0, 0), (.88, .07, .32), pal['sand_light'], .02, t_bd)
box('Travel plan header', (0, -.04, .06), (.56, .012, .028), pal['gold'], .005, t_bd)

# ---------------------------------------------------------------------------
# 2. Harbor Teahouse & Cafe (hsk2-cafe-2-1) at (0.8, -3.4)
# ---------------------------------------------------------------------------
cf_x, cf_y = .8, -3.4
terrace('Cafe terrace', cf_x, cf_y, .32, 3.5, 2.6, .28, pal['sand_light'], pal['slate'], pal['edge'], vertices=10)
for dx in (-1.45, 1.45):
    for dy in (-1.00, 1.00):
        box('Cafe column plinth', (cf_x + dx, cf_y + dy, .44), (.30, .30, .18), pal['slate'], .02)
        cylinder('Cafe column', (cf_x + dx, cf_y + dy, 1.38), .09, 1.76, pal['dark_wood'], vertices=14)
curved_roof(scene, 'CafeRoof', cf_x, cf_y, 2.26, 3.95, 2.80, .86, pal['roof_tiles'])
sphere('Cafe finial', (cf_x, cf_y, 3.18), (.10, .10, .12), pal['gold'])
box('Cafe counter base', (cf_x, cf_y - .18, .66), (2.60, .84, .58), pal['dark_wood'], .04)
box('Cafe counter top', (cf_x, cf_y - .18, 1.00), (2.74, .94, .09), pal['sand'], .03)
c_cf = prop_group(scene, 'CafeCoffee', (cf_x - .84, cf_y - .18, 1.06))
cylinder('Coffee saucer', (0, 0, .03), .24, .05, pal['sand_light'], vertices=20, parent=c_cf)
cylinder('Coffee mug', (0, 0, .18), .16, .28, pal['dark_wood'], vertices=18, parent=c_cf)
torus('Coffee handle', (.17, 0, .18), .07, .02, pal['gold'], parent=c_cf).rotation_euler.x = pi / 2
c_gt = prop_group(scene, 'CafeGreenTea', (cf_x, cf_y - .18, 1.06))
sphere('Green teapot', (0, 0, .18), (.20, .20, .16), pal['jade'], parent=c_gt)
cylinder('Green tea lid', (0, 0, .34), .09, .05, pal['gold'], vertices=16, parent=c_gt)
cylinder('Green tea cup', (.24, -.06, .09), .08, .14, pal['porcelain'], vertices=16, parent=c_gt)
c_mt = prop_group(scene, 'CafeMilkTea', (cf_x + .84, cf_y - .18, 1.06))
cylinder('Milk tea cup', (0, 0, .20), .15, .36, pal['amber'], vertices=18, parent=c_mt)
cylinder('Milk tea lid', (0, 0, .39), .16, .05, pal['sand_light'], vertices=18, parent=c_mt)
cylinder('Milk tea straw', (.03, 0, .48), .022, .22, pal['dark_wood'], vertices=10, parent=c_mt)
c_bd = prop_group(scene, 'CafeDrinkBoard', (cf_x, cf_y - .70, .90))
box('Cafe board placard', (0, 0, 0), (.92, .07, .32), pal['sand_light'], .02, c_bd)
box('Cafe board header', (0, -.04, .06), (.60, .012, .03), pal['amber'], .005, c_bd)
anchor(scene, 'Stop_Hsk2Cafe', (cf_x, cf_y, 3.40))

# Harbor Boutique Counter (hsk2-cafe-2-2) south of Harbor Teahouse & Cafe at (0.9, -6.5)
sb_x, sb_y = .9, -6.5
terrace('Boutique terrace', sb_x, sb_y, .26, 2.3, 1.45, .20, pal['sand_light'], pal['edge'], vertices=8)
box('Boutique desk base', (sb_x, sb_y, .62), (2.55, .76, .74), pal['dark_wood'], .04)
box('Boutique desk top', (sb_x, sb_y, 1.02), (2.68, .88, .10), pal['sand'], .03)
s_pt = prop_group(scene, 'ShopPants', (sb_x - .84, sb_y, 1.08))
box('Pants folded stack', (0, 0, .12), (.54, .36, .20), pal['jade'], .03, s_pt)
box('Pants top fold', (0, 0, .25), (.48, .30, .09), pal['slate'], .02, s_pt)
box('Pants belt accent', (0, -.16, .25), (.38, .02, .04), pal['gold'], .005, s_pt)
s_bg = prop_group(scene, 'ShopBag', (sb_x, sb_y, 1.08))
box('Bag body', (0, 0, .18), (.46, .26, .34), pal['roof_tiles'], .03, s_bg)
box('Bag clasp', (0, -.14, .22), (.12, .03, .08), pal['gold'], .008, s_bg)
torus('Bag handle', (0, 0, .36), .12, .024, pal['dark_wood'], parent=s_bg).rotation_euler.x = pi / 2
s_wt = prop_group(scene, 'ShopWatch', (sb_x + .84, sb_y, 1.08))
box('Watch cushion', (0, 0, .08), (.42, .34, .14), pal['slate'], .03, s_wt)
cylinder('Watch bezel', (0, 0, .20), .16, .08, pal['gold'], vertices=20, parent=s_wt)
cylinder('Watch dial', (0, 0, .25), .12, .02, pal['porcelain'], vertices=20, parent=s_wt)
box('Watch strap', (0, 0, .17), (.48, .10, .04), pal['dark_wood'], .01, s_wt)
s_bd = prop_group(scene, 'ShopColorBoard', (sb_x, sb_y - .48, .92))
box('Boutique board placard', (0, 0, 0), (.88, .07, .32), pal['sand_light'], .02, s_bd)
box('Boutique board header', (0, -.04, .06), (.56, .012, .028), pal['roof_tiles'], .005, s_bd)

# ---------------------------------------------------------------------------
# 3. Harbor Sports Park (hsk2-sports-2-1) on the east promenade at (6.4, -1.6)
# ---------------------------------------------------------------------------
sp_x, sp_y = 6.4, -1.6
terrace('Sports terrace', sp_x, sp_y, .32, 3.5, 2.6, .28, pal['sand_light'], pal['slate'], pal['edge'], vertices=10)
for dx in (-1.45, 1.45):
    for dy in (-1.00, 1.00):
        box('Sports column plinth', (sp_x + dx, sp_y + dy, .44), (.30, .30, .18), pal['slate'], .02)
        cylinder('Sports column', (sp_x + dx, sp_y + dy, 1.38), .09, 1.76, pal['dark_wood'], vertices=14)
curved_roof(scene, 'SportsRoof', sp_x, sp_y, 2.26, 3.95, 2.80, .86, pal['jade'])
sphere('Sports finial', (sp_x, sp_y, 3.18), (.10, .10, .12), pal['gold'])
box('Sports counter base', (sp_x, sp_y - .18, .66), (2.60, .84, .58), pal['dark_wood'], .04)
box('Sports counter top', (sp_x, sp_y - .18, 1.00), (2.74, .94, .09), pal['sand'], .03)
p_rn = prop_group(scene, 'SportsTrack', (sp_x - .84, sp_y - .18, 1.06))
box('Track lane slab', (0, 0, .04), (.54, .36, .06), pal['roof_tiles'], .015, p_rn)
box('Track stripe', (0, 0, .075), (.46, .04, .01), pal['sand_light'], .003, p_rn)
cylinder('Sprint baton', (0, 0, .24), .055, .34, pal['gold'], vertices=16, parent=p_rn)
p_bb = prop_group(scene, 'SportsBasketball', (sp_x, sp_y - .18, 1.06))
sphere('Basketball sphere', (0, -.06, .18), (.18, .18, .18), pal['amber'], parent=p_bb)
box('Hoop backboard', (0, .14, .34), (.40, .04, .26), pal['porcelain'], .01, p_bb)
torus('Hoop rim', (0, .02, .26), .11, .018, pal['roof_tiles'], parent=p_bb)
p_sc = prop_group(scene, 'SportsSoccer', (sp_x + .84, sp_y - .18, 1.06))
sphere('Soccer ball', (0, -.04, .17), (.17, .17, .17), pal['porcelain'], parent=p_sc)
sphere('Soccer patch', (0, -.19, .20), (.055, .035, .055), pal['slate'], parent=p_sc)
box('Goal left post', (-.20, .12, .20), (.04, .04, .36), pal['sand_light'], .005, p_sc)
box('Goal right post', (.20, .12, .20), (.04, .04, .36), pal['sand_light'], .005, p_sc)
box('Goal crossbar', (0, .12, .38), (.44, .04, .04), pal['sand_light'], .005, p_sc)
p_bd = prop_group(scene, 'SportsScheduleBoard', (sp_x, sp_y - .70, .90))
box('Sports board placard', (0, 0, 0), (.92, .07, .32), pal['sand_light'], .02, p_bd)
box('Sports board header', (0, -.04, .06), (.60, .012, .03), pal['jade'], .005, p_bd)
anchor(scene, 'Stop_Hsk2Sports', (sp_x, sp_y, 3.40))

# Harbor Arts & Hobby Stage (hsk2-sports-2-2) south of Harbor Sports Park at (7.2, -5.0)
hb_x, hb_y = 7.2, -5.0
terrace('Hobby terrace', hb_x, hb_y, .26, 2.3, 1.45, .20, pal['sand_light'], pal['edge'], vertices=8)
box('Hobby desk base', (hb_x, hb_y, .62), (2.55, .76, .74), pal['dark_wood'], .04)
box('Hobby desk top', (hb_x, hb_y, 1.02), (2.68, .88, .10), pal['sand'], .03)
h_dn = prop_group(scene, 'HobbyDance', (hb_x - .84, hb_y, 1.08))
cylinder('Dance fan stand', (0, 0, .06), .18, .08, pal['dark_wood'], vertices=18, parent=h_dn)
box('Dance silk fan', (0, 0, .24), (.46, .06, .28), pal['amber'], .02, h_dn)
box('Dance gold trim', (0, -.035, .34), (.40, .015, .04), pal['gold'], .005, h_dn)
h_pt = prop_group(scene, 'HobbyPaint', (hb_x, hb_y, 1.08))
box('Easel frame', (0, .06, .24), (.44, .06, .42), pal['dark_wood'], .015, h_pt)
box('Easel scroll canvas', (0, .02, .25), (.34, .02, .32), pal['porcelain'], .005, h_pt)
cylinder('Paint brush', (.22, -.06, .18), .025, .28, pal['jade'], vertices=12, parent=h_pt)
h_bd = prop_group(scene, 'HobbyBird', (hb_x + .84, hb_y, 1.08))
box('Perch branch', (0, 0, .10), (.48, .10, .08), pal['dark_wood'], .015, h_bd)
sphere('Songbird body', (0, 0, .24), (.16, .13, .13), pal['jade'], parent=h_bd)
sphere('Songbird head', (.12, 0, .34), (.09, .09, .09), pal['gold'], parent=h_bd)
h_pl = prop_group(scene, 'HobbyClubBoard', (hb_x, hb_y - .48, .92))
box('Hobby board placard', (0, 0, 0), (.88, .07, .32), pal['sand_light'], .02, h_pl)
box('Hobby board header', (0, -.04, .06), (.56, .012, .028), pal['amber'], .005, h_pl)

# ---------------------------------------------------------------------------
# 4. Harbor Pharmacy & Home (hsk2-home-2-1) on the northeast promenade at (3.4, 3.6)
# ---------------------------------------------------------------------------
hm_x, hm_y = 3.4, 3.6
terrace('Home terrace', hm_x, hm_y, .32, 3.5, 2.6, .28, pal['sand_light'], pal['slate'], pal['edge'], vertices=10)
for dx in (-1.45, 1.45):
    for dy in (-1.00, 1.00):
        box('Home column plinth', (hm_x + dx, hm_y + dy, .44), (.30, .30, .18), pal['slate'], .02)
        cylinder('Home column', (hm_x + dx, hm_y + dy, 1.38), .09, 1.76, pal['dark_wood'], vertices=14)
curved_roof(scene, 'HomeRoof', hm_x, hm_y, 2.26, 3.95, 2.80, .86, pal['roof_tiles'])
sphere('Home finial', (hm_x, hm_y, 3.18), (.10, .10, .12), pal['gold'])
box('Home counter base', (hm_x, hm_y - .18, .66), (2.60, .84, .58), pal['dark_wood'], .04)
box('Home counter top', (hm_x, hm_y - .18, 1.00), (2.74, .94, .09), pal['sand'], .03)
m_md = prop_group(scene, 'HealthMedicine', (hm_x - .84, hm_y - .18, 1.06))
cylinder('Apothecary jar', (0, 0, .18), .16, .32, pal['jade'], vertices=20, parent=m_md)
cylinder('Apothecary lid', (0, 0, .36), .11, .06, pal['gold'], vertices=16, parent=m_md)
box('Medicine label', (0, -.165, .18), (.16, .015, .12), pal['porcelain'], .005, m_md)
m_bs = prop_group(scene, 'HealthBasin', (hm_x, hm_y - .18, 1.06))
cylinder('Wash basin rim', (0, 0, .12), .22, .16, pal['porcelain'], vertices=22, parent=m_bs)
cylinder('Wash water', (0, 0, .19), .17, .02, pal['water'], vertices=20, parent=m_bs)
box('Brass faucet', (0, .18, .22), (.06, .06, .22), pal['gold'], .01, m_bs)
m_bd = prop_group(scene, 'HealthBed', (hm_x + .84, hm_y - .18, 1.06))
box('Bed frame', (0, 0, .09), (.60, .38, .14), pal['dark_wood'], .02, m_bd)
box('Bed quilt', (.06, 0, .18), (.44, .34, .08), pal['amber'], .02, m_bd)
box('Bed pillow', (-.19, 0, .20), (.14, .28, .08), pal['porcelain'], .02, m_bd)
m_pl = prop_group(scene, 'HealthCareBoard', (hm_x, hm_y - .70, .90))
box('Health board placard', (0, 0, 0), (.92, .07, .32), pal['sand_light'], .02, m_pl)
box('Health board header', (0, -.04, .06), (.60, .012, .03), pal['jade'], .005, m_pl)
anchor(scene, 'Stop_Hsk2Home', (hm_x, hm_y, 3.40))

# Harbor Family Courtyard Table (hsk2-home-2-2) north of Harbor Pharmacy & Home at (3.4, 6.8)
fm_x, fm_y = 3.4, 6.8
terrace('Family terrace', fm_x, fm_y, .26, 2.3, 1.45, .20, pal['sand_light'], pal['edge'], vertices=8)
box('Family desk base', (fm_x, fm_y, .62), (2.55, .76, .74), pal['dark_wood'], .04)
box('Family desk top', (fm_x, fm_y, 1.02), (2.68, .88, .10), pal['sand'], .03)
f_ck = prop_group(scene, 'FamilyCake', (fm_x - .84, fm_y, 1.08))
cylinder('Cake base tier', (0, 0, .10), .22, .16, pal['porcelain'], vertices=22, parent=f_ck)
cylinder('Cake top tier', (0, 0, .23), .15, .10, pal['amber'], vertices=20, parent=f_ck)
cylinder('Cake candle', (0, 0, .34), .022, .12, pal['gold'], vertices=10, parent=f_ck)
f_ln = prop_group(scene, 'FamilyLantern', (fm_x, fm_y, 1.08))
cylinder('NewYear stand', (0, 0, .06), .16, .08, pal['dark_wood'], vertices=18, parent=f_ln)
sphere('NewYear lantern body', (0, 0, .24), (.19, .19, .18), pal['roof_tiles'], parent=f_ln)
cylinder('NewYear lantern cap', (0, 0, .42), .10, .05, pal['gold'], vertices=16, parent=f_ln)
f_cd = prop_group(scene, 'FamilyCard', (fm_x + .84, fm_y, 1.08))
box('Guestbook cover', (0, 0, .08), (.46, .34, .12), pal['jade'], .02, f_cd)
box('Guestbook seal', (.12, -.06, .16), (.12, .12, .08), pal['gold'], .01, f_cd)
f_pl = prop_group(scene, 'FamilyEventBoard', (fm_x, fm_y - .48, .92))
box('Family board placard', (0, 0, 0), (.88, .07, .32), pal['sand_light'], .02, f_pl)
box('Family board header', (0, -.04, .06), (.56, .012, .028), pal['roof_tiles'], .005, f_pl)

# ---------------------------------------------------------------------------
# 5. Harbor High School & Hall (hsk2-school-2-1) on the northwest promenade at (-3.6, 3.8)
# ---------------------------------------------------------------------------
sc_x, sc_y = -3.6, 3.8
terrace('School terrace', sc_x, sc_y, .32, 3.5, 2.6, .28, pal['sand_light'], pal['slate'], pal['edge'], vertices=10)
for dx in (-1.45, 1.45):
    for dy in (-1.00, 1.00):
        box('School column plinth', (sc_x + dx, sc_y + dy, .44), (.30, .30, .18), pal['slate'], .02)
        cylinder('School column', (sc_x + dx, sc_y + dy, 1.38), .09, 1.76, pal['dark_wood'], vertices=14)
curved_roof(scene, 'SchoolHallRoof', sc_x, sc_y, 2.26, 3.95, 2.80, .86, pal['jade'])
sphere('School finial', (sc_x, sc_y, 3.18), (.10, .10, .12), pal['gold'])
box('School counter base', (sc_x, sc_y - .18, .66), (2.60, .84, .58), pal['dark_wood'], .04)
box('School counter top', (sc_x, sc_y - .18, 1.00), (2.74, .94, .09), pal['sand'], .03)
s_nb = prop_group(scene, 'SchoolNotebook', (sc_x - .84, sc_y - .18, 1.06))
box('Notebook cover', (0, 0, .09), (.46, .34, .12), pal['jade'], .02, s_nb)
box('Notebook pages', (.02, 0, .15), (.40, .30, .05), pal['porcelain'], .01, s_nb)
box('Notebook ribbon', (-.16, -.16, .12), (.05, .04, .12), pal['amber'], .005, s_nb)
s_lx = prop_group(scene, 'SchoolLexicon', (sc_x, sc_y - .18, 1.06))
box('Lexicon stand', (0, 0, .07), (.48, .28, .10), pal['dark_wood'], .015, s_lx)
box('Lexicon card front', (0, -.05, .24), (.36, .04, .26), pal['porcelain'], .01, s_lx)
box('Lexicon card back', (0, .06, .28), (.36, .04, .26), pal['gold'], .01, s_lx)
s_ex = prop_group(scene, 'SchoolExamScroll', (sc_x + .84, sc_y - .18, 1.06))
box('Exam tray', (0, 0, .05), (.52, .34, .06), pal['slate'], .01, s_ex)
cylinder('Exam scroll', (0, 0, .14), .08, .44, pal['porcelain'], vertices=18, parent=s_ex).rotation_euler.y = pi / 2
cylinder('Exam wax seal', (0, -.08, .15), .055, .03, pal['roof_tiles'], vertices=16, parent=s_ex).rotation_euler.x = pi / 2
s_pl = prop_group(scene, 'SchoolHallBoard', (sc_x, sc_y - .70, .90))
box('School board placard', (0, 0, 0), (.92, .07, .32), pal['sand_light'], .02, s_pl)
box('School board header', (0, -.04, .06), (.60, .012, .03), pal['jade'], .005, s_pl)
anchor(scene, 'Stop_Hsk2School', (sc_x, sc_y, 3.40))

# Harbor Study Lounge Desk (hsk2-school-2-2) north of Harbor High School & Hall at (-4.0, 6.8)
ol_x, ol_y = -4.0, 6.8
terrace('Online terrace', ol_x, ol_y, .26, 2.3, 1.45, .20, pal['sand_light'], pal['edge'], vertices=8)
box('Online desk base', (ol_x, ol_y, .62), (2.55, .76, .74), pal['dark_wood'], .04)
box('Online desk top', (ol_x, ol_y, 1.02), (2.68, .88, .10), pal['sand'], .03)
o_lp = prop_group(scene, 'OnlineLaptop', (ol_x - .84, ol_y, 1.08))
box('Laptop base', (0, -.04, .04), (.46, .32, .05), pal['slate'], .01, o_lp)
box('Laptop lid', (0, .12, .20), (.46, .04, .30), pal['slate'], .01, o_lp)
box('Laptop screen', (0, .095, .20), (.38, .015, .22), pal['jade'], .005, o_lp)
o_mm = prop_group(scene, 'OnlineMemo', (ol_x, ol_y, 1.08))
box('Memo stand', (0, 0, .06), (.40, .24, .08), pal['dark_wood'], .015, o_mm)
box('Memo board', (0, 0, .24), (.42, .05, .30), pal['amber'], .015, o_mm)
sphere('Memo gold pin', (0, -.04, .33), (.045, .03, .045), pal['gold'], parent=o_mm)
o_lg = prop_group(scene, 'OnlineLogic', (ol_x + .84, ol_y, 1.08))
cylinder('Scale pillar', (0, 0, .18), .05, .34, pal['gold'], vertices=14, parent=o_lg)
box('Scale beam', (0, 0, .34), (.48, .05, .04), pal['dark_wood'], .01, o_lg)
cylinder('Scale pan left', (-.20, 0, .24), .10, .04, pal['jade'], vertices=16, parent=o_lg)
cylinder('Scale pan right', (.20, 0, .24), .10, .04, pal['amber'], vertices=16, parent=o_lg)
o_pl = prop_group(scene, 'OnlineStudyBoard', (ol_x, ol_y - .48, .92))
box('Online board placard', (0, 0, 0), (.88, .07, .32), pal['sand_light'], .02, o_pl)
box('Online board header', (0, -.04, .06), (.56, .012, .028), pal['gold'], .005, o_pl)

# ---------------------------------------------------------------------------
# 6. HSK 2 Mastery Hall (hsk2-mock-2-1) on the central harbor crest at (0.0, 0.4)
# ---------------------------------------------------------------------------
mk_x, mk_y = 0.0, .4
terrace('Mastery terrace', mk_x, mk_y, .42, 3.8, 2.8, .36, pal['sand_light'], pal['gold'], pal['edge'], vertices=12)
for dx in (-1.62, 1.62):
    for dy in (-1.05, 1.05):
        box('Mastery column plinth', (mk_x + dx, mk_y + dy, .54), (.32, .32, .20), pal['slate'], .02)
        cylinder('Mastery column', (mk_x + dx, mk_y + dy, 1.54), .10, 1.88, pal['dark_wood'], vertices=14)
curved_roof(scene, 'Hsk2MockRoof', mk_x, mk_y, 2.48, 4.35, 3.05, .96, pal['gold'])
sphere('Mastery finial', (mk_x, mk_y, 3.52), (.13, .13, .16), pal['keeper_glow'])
box('Mastery counter base', (mk_x, mk_y - .18, .76), (3.08, .86, .58), pal['dark_wood'], .04)
box('Mastery counter top', (mk_x, mk_y - .18, 1.10), (3.22, .96, .09), pal['sand'], .03)
k_tr = prop_group(scene, 'Hsk2MockTravel', (mk_x - 1.14, mk_y - .18, 1.16))
box('Mastery jet body', (0, 0, .16), (.48, .16, .14), pal['porcelain'], .02, k_tr)
box('Mastery jet wings', (0, 0, .16), (.16, .52, .05), pal['jade'], .01, k_tr)
k_cf = prop_group(scene, 'Hsk2MockCafe', (mk_x - .38, mk_y - .18, 1.16))
cylinder('Mastery cup', (0, 0, .16), .15, .28, pal['amber'], vertices=18, parent=k_cf)
cylinder('Mastery saucer', (0, 0, .03), .21, .05, pal['gold'], vertices=18, parent=k_cf)
k_sp = prop_group(scene, 'Hsk2MockSports', (mk_x + .38, mk_y - .18, 1.16))
sphere('Mastery ball', (0, 0, .17), (.17, .17, .17), pal['roof_tiles'], parent=k_sp)
torus('Mastery hoop', (0, .08, .28), .10, .018, pal['gold'], parent=k_sp)
k_sc = prop_group(scene, 'Hsk2MockSchool', (mk_x + 1.14, mk_y - .18, 1.16))
box('Mastery scroll tray', (0, 0, .05), (.44, .30, .06), pal['slate'], .01, k_sc)
cylinder('Mastery scroll', (0, 0, .14), .075, .38, pal['porcelain'], vertices=16, parent=k_sc).rotation_euler.y = pi / 2
cylinder('Mastery seal', (0, -.075, .15), .05, .025, pal['gold'], vertices=14, parent=k_sc).rotation_euler.x = pi / 2
k_pl = prop_group(scene, 'Hsk2MockBoard', (mk_x, mk_y - .72, 1.00))
box('Mastery board placard', (0, 0, 0), (1.06, .07, .34), pal['sand_light'], .02, k_pl)
box('Mastery board header', (0, -.04, .07), (.72, .012, .032), pal['gold'], .005, k_pl)
anchor(scene, 'Stop_Hsk2Mock', (mk_x, mk_y, 3.74))

# Harbor cobblestone promenade, progression barriers, lantern posts & coastal trees
stone_path(scene, 'Harbor', [
    (ht_x, ht_y - 1.1, .24),
    (cf_x, cf_y - 1.0, .24),
    (sp_x, sp_y - 1.0, .24),
    (hm_x, hm_y - 1.0, .24),
    (sc_x, sc_y - 1.0, .24),
    (mk_x, mk_y - 1.1, .26),
], .62, pal)

barrier_gate(scene, 'Barrier_Hsk2Cafe', (-2.1, -3.0, .22), -.24, pal, span=1.35, height=1.45)
barrier_gate(scene, 'Barrier_Hsk2Sports', (3.8, -2.5, .22), .31, pal, span=1.35, height=1.45)
barrier_gate(scene, 'Barrier_Hsk2Home', (4.9, 1.1, .22), -.53, pal, span=1.35, height=1.45)
barrier_gate(scene, 'Barrier_Hsk2School', (-.1, 3.7, .22), .03, pal, span=1.35, height=1.45)
barrier_gate(scene, 'Barrier_Hsk2Mock', (-1.9, 1.9, .24), -.78, pal, span=1.35, height=1.45)

for idx, (tx, ty, h, sp) in enumerate([
    (-9.8, 1.4, 2.10, 1.14), (-8.2, 5.4, 2.00, 1.08),
    (-.2, 6.2, 2.15, 1.16), (8.4, 4.4, 2.05, 1.10),
    (10.2, -2.4, 2.00, 1.08), (4.2, -5.8, 1.95, 1.04),
]):
    stylized_tree(scene, f'Harbor tree {idx}', (tx, ty, .22), h, sp, pal, seed=700 + idx)

for idx, (lx, ly) in enumerate([
    (-2.0, -3.8), (3.4, -3.2), (6.0, 1.2), (.2, 4.2), (-6.8, 1.2),
]):
    lantern_post(scene, f'Harbor lantern {idx}', (lx, ly, .24), pal, scale=.94)

required = [
    'Stop_Hsk2Transit', 'Stop_Hsk2Cafe', 'Stop_Hsk2Sports', 'Stop_Hsk2Home', 'Stop_Hsk2School', 'Stop_Hsk2Mock',
    'HarborRoof', 'HarborSubway', 'HarborBus', 'HarborTaxi', 'HarborTransitBoard',
    'TravelPlane', 'TravelHotel', 'TravelTour', 'TravelPlanBoard',
    'CafeRoof', 'CafeCoffee', 'CafeGreenTea', 'CafeMilkTea', 'CafeDrinkBoard',
    'ShopPants', 'ShopBag', 'ShopWatch', 'ShopColorBoard',
    'SportsRoof', 'SportsTrack', 'SportsBasketball', 'SportsSoccer', 'SportsScheduleBoard',
    'HobbyDance', 'HobbyPaint', 'HobbyBird', 'HobbyClubBoard',
    'HomeRoof', 'HealthMedicine', 'HealthBasin', 'HealthBed', 'HealthCareBoard',
    'FamilyCake', 'FamilyLantern', 'FamilyCard', 'FamilyEventBoard',
    'SchoolHallRoof', 'SchoolNotebook', 'SchoolLexicon', 'SchoolExamScroll', 'SchoolHallBoard',
    'OnlineLaptop', 'OnlineMemo', 'OnlineLogic', 'OnlineStudyBoard',
    'Hsk2MockRoof', 'Hsk2MockTravel', 'Hsk2MockCafe', 'Hsk2MockSports', 'Hsk2MockSchool', 'Hsk2MockBoard',
    'Barrier_Hsk2Cafe', 'Barrier_Hsk2Sports', 'Barrier_Hsk2Home', 'Barrier_Hsk2School', 'Barrier_Hsk2Mock',
    'Path_Harbor_00', 'Path_Harbor_05',
]
export_draco_glb(scene, args.output.resolve(), required)
