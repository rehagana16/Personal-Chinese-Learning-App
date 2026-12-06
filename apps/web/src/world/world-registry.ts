import overworldUrl from '../assets/worlds/overworld.glb?url';
import courtyardRegionUrl from '../assets/worlds/region-courtyard.glb?url';
import gateRegionUrl from '../assets/worlds/region-gate.glb?url';
import marketRegionUrl from '../assets/worlds/region-market.glb?url';
import academyRegionUrl from '../assets/worlds/region-academy.glb?url';
import festivalRegionUrl from '../assets/worlds/region-festival.glb?url';
import harborRegionUrl from '../assets/worlds/region-hsk2-harbor.glb?url';
import citadelRegionUrl from '../assets/worlds/region-hsk3-citadel.glb?url';
import peaksRegionUrl from '../assets/worlds/region-hsk3-peaks.glb?url';
import type { NoticeObject } from '../drills/lesson-choice.js';

export type Vec3 = readonly [number, number, number];
export type CameraPose = {
  target: Vec3;
  offset: Vec3;
  span: number;
  nearMargin?: number;
};

export type RegionId = 'courtyard' | 'gate' | 'market' | 'academy' | 'festival' | 'harbor' | 'citadel' | 'peaks';

export type RegionSpec = {
  id: RegionId;
  order: number;
  title: string;
  subtitle: string;
  hskBand: string;
  glbUrl: string;
  overworldMesh: string;
  overworldAnchor: string;
  overworldBarrier?: string;
  overworldPosition: Vec3;
  overworldDive: CameraPose;
  overview: CameraPose;
  pathPrefix: string;
};

export type LandmarkSpec = {
  id: string;
  regionId: RegionId;
  order: number;
  label: string;
  name: string;
  anchor: string;
  mesh: string;
  barrier?: string;
  position: Vec3;
  plazaCamera: CameraPose;
  lessonIds: readonly string[];
};

export type ActivitySceneSpec = {
  lessonId: string;
  landmarkId: string;
  regionId: RegionId;
  sceneKey: string;
  camera: CameraPose;
  choiceMeshes?: Record<string, string>;
  noticeObject?: NoticeObject;
  inspectNotice?: boolean;
  speakers?: Record<string, string>;
};

const closeOffset: Vec3 = [2.6, 9.4, 16.0];
const regionOverviewOffset: Vec3 = [6.2, 10.8, 14.2];

export const overworldCamera: CameraPose = {
  target: [0.3, 0.9, -0.1],
  offset: [7.8, 12.2, 16.0],
  span: 17.2,
};

export const coverCamera: CameraPose = {
  target: [-0.8, 0.9, 0.4],
  offset: [8.8, 10.6, 15.2],
  span: 13.8,
};

export const worldRegions: readonly RegionSpec[] = [
  {
    id: 'courtyard',
    order: 1,
    title: 'Courtyard & School',
    subtitle: 'First numbers, introductions, schedules and supplies',
    hskBand: 'HSK 1 · Chapters 1-4',
    glbUrl: courtyardRegionUrl,
    overworldMesh: 'Region_Courtyard',
    overworldAnchor: 'Anchor_Region_Courtyard',
    overworldPosition: [-6.8, 0.45, 4.4],
    overworldDive: { target: [-6.8, 0.85, 4.4], offset: [2.8, 4.5, 6.2], span: 4.8 },
    overview: { target: [-0.2, 0.9, 0.5], offset: regionOverviewOffset, span: 16.8 },
    pathPrefix: 'Path_Courtyard_',
  },
  {
    id: 'gate',
    order: 2,
    title: 'Gate & Town Square',
    subtitle: 'Weather forecasts, village places and warm welcomes',
    hskBand: 'HSK 1 · Chapters 5-7',
    glbUrl: gateRegionUrl,
    overworldMesh: 'Region_Gate',
    overworldAnchor: 'Anchor_Region_Gate',
    overworldBarrier: 'Barrier_Region_Gate',
    overworldPosition: [-2.2, 0.70, 1.5],
    overworldDive: { target: [-2.2, 1.1, 1.5], offset: [2.8, 4.5, 6.2], span: 4.8 },
    overview: { target: [0.0, 0.9, 0.2], offset: regionOverviewOffset, span: 16.5 },
    pathPrefix: 'Path_Gate_',
  },
  {
    id: 'market',
    order: 3,
    title: 'Market & Station Quarter',
    subtitle: 'Tea house meals, travel routes, shopping and clinic care',
    hskBand: 'HSK 1 · Chapters 8-11',
    glbUrl: marketRegionUrl,
    overworldMesh: 'Region_Market',
    overworldAnchor: 'Anchor_Region_Market',
    overworldBarrier: 'Barrier_Region_Market',
    overworldPosition: [2.6, 0.85, 1.7],
    overworldDive: { target: [2.6, 1.25, 1.7], offset: [2.8, 4.5, 6.2], span: 4.8 },
    overview: { target: [0.0, 0.9, 0.2], offset: regionOverviewOffset, span: 17.5 },
    pathPrefix: 'Path_Market_',
  },
  {
    id: 'academy',
    order: 4,
    title: 'Garden & Academy District',
    subtitle: 'Weekend hobbies, study skills and campus daily routines',
    hskBand: 'HSK 1 · Chapters 12-14',
    glbUrl: academyRegionUrl,
    overworldMesh: 'Region_Academy',
    overworldAnchor: 'Anchor_Region_Academy',
    overworldBarrier: 'Barrier_Region_Academy',
    overworldPosition: [5.4, 1.05, -2.5],
    overworldDive: { target: [5.4, 1.45, -2.5], offset: [2.8, 4.5, 6.2], span: 4.8 },
    overview: { target: [0.0, 0.9, 0.1], offset: regionOverviewOffset, span: 16.8 },
    pathPrefix: 'Path_Academy_',
  },
  {
    id: 'festival',
    order: 5,
    title: 'Crafts & Festival Hall',
    subtitle: 'Family workplaces and traditional festival dishes',
    hskBand: 'HSK 1 · Chapters 15-16',
    glbUrl: festivalRegionUrl,
    overworldMesh: 'Region_Festival',
    overworldAnchor: 'Anchor_Region_Festival',
    overworldBarrier: 'Barrier_Region_Festival',
    overworldPosition: [0.4, 1.25, -5.2],
    overworldDive: { target: [0.4, 1.65, -5.2], offset: [2.8, 4.5, 6.2], span: 4.8 },
    overview: { target: [-0.1, 1.0, 0.1], offset: regionOverviewOffset, span: 14.5 },
    pathPrefix: 'Path_Festival_',
  },
  {
    id: 'harbor',
    order: 6,
    title: 'HSK 2 · Cloud Harbor',
    subtitle: 'City transit, directions and waterfront life',
    hskBand: 'HSK 2 · Chapters 18-23',
    glbUrl: harborRegionUrl,
    overworldMesh: 'Region_HSK2',
    overworldAnchor: 'Anchor_Region_HSK2',
    overworldBarrier: 'Barrier_Region_HSK2',
    overworldPosition: [-6.6, 1.40, -5.4],
    overworldDive: { target: [-6.6, 1.80, -5.4], offset: [2.8, 4.5, 6.2], span: 4.8 },
    overview: { target: [0.0, 1.0, 0.2], offset: regionOverviewOffset, span: 16.5 },
    pathPrefix: 'Path_Harbor_',
  },
  {
    id: 'citadel',
    order: 7,
    title: 'HSK 3 · Jade Citadel',
    subtitle: 'Office errands, careers, dining, rail and wellness',
    hskBand: 'HSK 3 · Chapters 24-28',
    glbUrl: citadelRegionUrl,
    overworldMesh: 'Region_HSK3',
    overworldAnchor: 'Anchor_Region_HSK3',
    overworldBarrier: 'Barrier_Region_HSK3',
    overworldPosition: [-1.8, 1.75, -9.2],
    overworldDive: { target: [-1.8, 2.15, -9.2], offset: [2.8, 4.5, 6.2], span: 4.8 },
    overview: { target: [0.0, 1.0, 0.2], offset: regionOverviewOffset, span: 16.5 },
    pathPrefix: 'Path_Citadel_',
  },
  {
    id: 'peaks',
    order: 8,
    title: 'HSK 3 · Emerald Peaks',
    subtitle: 'Seasons, wildlife, sports arena, academy and mastery hall',
    hskBand: 'HSK 3 · Chapters 29-34',
    glbUrl: peaksRegionUrl,
    overworldMesh: 'Region_HSK3_Peaks',
    overworldAnchor: 'Anchor_Region_HSK3_Peaks',
    overworldBarrier: 'Barrier_Region_HSK3_Peaks',
    overworldPosition: [4.4, 1.95, -9.6],
    overworldDive: { target: [4.4, 2.35, -9.6], offset: [2.8, 4.5, 6.2], span: 4.8 },
    overview: { target: [0.0, 1.0, 0.2], offset: regionOverviewOffset, span: 16.5 },
    pathPrefix: 'Path_Peaks_',
  },
];

export const futureIslands = [
  { id: 'hsk4', title: 'HSK 4 · Sky Summit', subtitle: 'Coming in Level 4', anchor: 'Anchor_Region_HSK4', mesh: 'Region_HSK4' },
] as const;

export const overworldGlbUrl = overworldUrl;

export const worldLandmarks: readonly LandmarkSpec[] = [
  // Region 1: Courtyard & School (uses new region-courtyard.glb coordinates)
  {
    id: 'lantern-courtyard', regionId: 'courtyard', order: 1, label: 'Listen', name: 'Lantern Courtyard',
    anchor: 'Stop_Listening', mesh: 'Lantern_02', position: [-7.8, 0.65, 4.4],
    plazaCamera: { target: [-7.8, 0.72, 4.6], offset: [2.8, 8.8, 13.5], span: 6.4 },
    lessonIds: ['first-numbers-1-1'],
  },
  {
    id: 'recognition-bridge', regionId: 'courtyard', order: 2, label: 'Recognize', name: 'Recognition Bridge',
    anchor: 'Stop_Recognition', mesh: 'Bridge plank', barrier: 'Barrier_Recognition', position: [-2.6, 0.75, 3.6],
    plazaCamera: { target: [-2.6, 0.85, 3.6], offset: [3.2, 8.6, 13.0], span: 6.2 },
    lessonIds: ['first-numbers-1-2'],
  },
  {
    id: 'writing-pavilion', regionId: 'courtyard', order: 3, label: 'Write', name: 'Writing Pavilion',
    anchor: 'Stop_Writing', mesh: 'Primary curved roof', barrier: 'Barrier_Writing', position: [3.2, 1.5, 4.0],
    plazaCamera: { target: [3.2, 1.75, 4.0], offset: [4.8, 8.5, 13.8], span: 7.4 },
    lessonIds: ['first-numbers-1-3'],
  },
  {
    id: 'village-school', regionId: 'courtyard', order: 4, label: 'Meet', name: 'Village School',
    anchor: 'Stop_Introductions', mesh: 'Village school roof', barrier: 'Barrier_Introductions', position: [-6.0, 1.0, -2.8],
    plazaCamera: { target: [-6.0, 1.15, -2.8], offset: [2.6, 8.8, 14.2], span: 5.2 },
    lessonIds: ['introductions-1-1', 'introductions-1-2', 'introductions-1-3', 'introductions-1-4'],
  },
  {
    id: 'notice-board', regionId: 'courtyard', order: 5, label: 'Notice', name: 'School Notice Board',
    anchor: 'Stop_NoticeBoard', mesh: 'Notice board awning', barrier: 'Barrier_NoticeBoard', position: [0.6, 1.35, -2.8],
    plazaCamera: { target: [0.5, 1.35, -1.2], offset: [2.2, 7.6, 14.5], span: 6.4, nearMargin: 1.5 },
    lessonIds: ['notice-board-1-1', 'notice-board-1-2', 'notice-board-1-3'],
  },
  {
    id: 'supply-stall', regionId: 'courtyard', order: 6, label: 'Shop', name: 'Supply Stall',
    anchor: 'Stop_SupplyStall', mesh: 'SupplyCounter', barrier: 'Barrier_SupplyStall', position: [7.4, 1.1, -1.5],
    plazaCamera: { target: [7.4, 1.2, -1.4], offset: [3.0, 9.2, 15.0], span: 6.2 },
    lessonIds: ['supply-stall-1-1', 'supply-stall-1-2'],
  },
  // Region 2: Gate & Town Square (region-gate.glb)
  {
    id: 'weather-pavilion', regionId: 'gate', order: 7, label: 'Weather', name: 'Weather Pavilion',
    anchor: 'Stop_Weather', mesh: 'WeatherCanopy', position: [-6.8, 1.1, 2.2],
    plazaCamera: { target: [-6.2, 1.1, 2.8], offset: [2.6, 8.8, 14.2], span: 6.2 },
    lessonIds: ['weather-pavilion-1-1', 'weather-pavilion-1-2'],
  },
  {
    id: 'village-gate', regionId: 'gate', order: 8, label: 'Gate', name: 'Village Gate',
    anchor: 'Stop_Gate', mesh: 'GateRoof', barrier: 'Barrier_Gate', position: [0.0, 1.2, -2.4],
    plazaCamera: { target: [0.0, 1.2, -3.0], offset: [2.8, 9.0, 14.5], span: 7.4 },
    lessonIds: ['village-gate-1-1', 'village-gate-1-2', 'village-gate-1-3'],
  },
  {
    id: 'welcome-pavilion', regionId: 'gate', order: 9, label: 'Welcome', name: 'Welcome Pavilion',
    anchor: 'Stop_Welcome', mesh: 'WelcomeRoof', barrier: 'Barrier_Welcome', position: [6.8, 1.1, 1.8],
    plazaCamera: { target: [7.2, 1.1, 1.4], offset: [2.8, 8.8, 14.2], span: 7.2 },
    lessonIds: ['welcome-pavilion-1-1', 'welcome-pavilion-1-2', 'welcome-pavilion-1-3'],
  },
  // Region 3: Market & Station Quarter (region-market.glb)
  {
    id: 'tea-house', regionId: 'market', order: 10, label: 'Tea', name: 'Tea House',
    anchor: 'Stop_Tea', mesh: 'TeaRoof', position: [-7.2, 1.1, 3.4],
    plazaCamera: { target: [-7.6, 1.1, 2.4], offset: [2.6, 9.0, 14.5], span: 6.2 },
    lessonIds: ['tea-house-1-1', 'tea-house-1-2'],
  },
  {
    id: 'village-station', regionId: 'market', order: 11, label: 'Station', name: 'Village Station',
    anchor: 'Stop_Station', mesh: 'StationBoard', barrier: 'Barrier_Station', position: [-0.8, 1.2, 3.6],
    plazaCamera: { target: [0.0, 1.2, 4.2], offset: closeOffset, span: 6.2 },
    lessonIds: ['village-station-1-1', 'village-station-1-2'],
  },
  {
    id: 'market', regionId: 'market', order: 12, label: 'Market', name: 'Market',
    anchor: 'Stop_Market', mesh: 'MarketAwning', barrier: 'Barrier_Market', position: [6.4, 1.1, 0.6],
    plazaCamera: { target: [7.0, 1.1, 0.6], offset: closeOffset, span: 7.4, nearMargin: 1.8 },
    lessonIds: ['market-1-1', 'market-1-2', 'market-1-3'],
  },
  {
    id: 'clinic', regionId: 'market', order: 13, label: 'Clinic', name: 'Clinic',
    anchor: 'Stop_Clinic', mesh: 'ClinicSign', barrier: 'Barrier_Clinic', position: [-2.2, 1.1, -4.0],
    plazaCamera: { target: [-3.4, 1.1, -4.2], offset: closeOffset, span: 6.4, nearMargin: 1.8 },
    lessonIds: ['clinic-1-1', 'clinic-1-2'],
  },
  // Region 4: Garden & Academy District (region-academy.glb)
  {
    id: 'garden', regionId: 'academy', order: 14, label: 'Garden', name: 'Garden',
    anchor: 'Stop_Garden', mesh: 'GardenPergola', position: [-6.8, 1.0, 2.2],
    plazaCamera: { target: [-6.7, 1.0, 0.6], offset: closeOffset, span: 6.2, nearMargin: 1.8 },
    lessonIds: ['garden-1-1', 'garden-1-2'],
  },
  {
    id: 'classroom', regionId: 'academy', order: 15, label: 'Class', name: 'Classroom',
    anchor: 'Stop_Classroom', mesh: 'ClassTimetable', barrier: 'Barrier_Classroom', position: [0.4, 1.2, -2.6],
    plazaCamera: { target: [0.3, 1.2, -3.8], offset: closeOffset, span: 7.2, nearMargin: 1.8 },
    lessonIds: ['classroom-1-1', 'classroom-1-2', 'classroom-1-3'],
  },
  {
    id: 'school-yard', regionId: 'academy', order: 16, label: 'Yard', name: 'School Yard',
    anchor: 'Stop_SchoolYard', mesh: 'YardRack', barrier: 'Barrier_SchoolYard', position: [6.8, 1.0, 1.8],
    plazaCamera: { target: [7.4, 1.0, 0.4], offset: closeOffset, span: 6.4, nearMargin: 1.8 },
    lessonIds: ['school-yard-1-1', 'school-yard-1-2'],
  },
  // Region 5: Crafts & Festival Hall (region-festival.glb)
  {
    id: 'workshop', regionId: 'festival', order: 17, label: 'Work', name: 'Workshop',
    anchor: 'Stop_Workshop', mesh: 'WorkRoster', position: [-4.8, 1.2, 0.6],
    plazaCamera: { target: [-5.0, 1.2, 2.0], offset: closeOffset, span: 6.8, nearMargin: 1.8 },
    lessonIds: ['workshop-1-1', 'workshop-1-2'],
  },
  {
    id: 'festival-kitchen', regionId: 'festival', order: 18, label: 'Cook', name: 'Festival Kitchen',
    anchor: 'Stop_FestivalKitchen', mesh: 'KitchenMenu', barrier: 'Barrier_FestivalKitchen', position: [4.6, 1.3, -0.8],
    plazaCamera: { target: [4.9, 1.25, 1.2], offset: closeOffset, span: 6.8, nearMargin: 1.8 },
    lessonIds: ['festival-kitchen-1-1', 'festival-kitchen-1-2'],
  },
  {
    id: 'hsk1-mock', regionId: 'festival', order: 19, label: 'Exam', name: 'HSK 1 Mastery Hall',
    anchor: 'Stop_Hsk1Mock', mesh: 'MockPavilionRoof', barrier: 'Barrier_Hsk1Mock', position: [0.0, 1.4, -4.2],
    plazaCamera: { target: [0.0, 1.35, -3.5], offset: closeOffset, span: 6.4, nearMargin: 1.8 },
    lessonIds: ['hsk1-mock-1-1'],
  },
  // Region 6: HSK 2 Cloud Harbor (region-hsk2-harbor.glb)
  {
    id: 'hsk2-transit', regionId: 'harbor', order: 20, label: 'Transit', name: 'Harbor Transit Hub',
    anchor: 'Stop_Hsk2Transit', mesh: 'HarborRoof', position: [-4.8, 1.3, 1.8],
    plazaCamera: { target: [-5.0, 1.2, 3.4], offset: closeOffset, span: 7.2, nearMargin: 1.8 },
    lessonIds: ['hsk2-transit-2-1', 'hsk2-transit-2-2'],
  },
  {
    id: 'hsk2-cafe', regionId: 'harbor', order: 21, label: 'Cafe', name: 'Harbor Teahouse & Cafe',
    anchor: 'Stop_Hsk2Cafe', mesh: 'CafeRoof', barrier: 'Barrier_Hsk2Cafe', position: [0.8, 1.3, 3.4],
    plazaCamera: { target: [0.85, 1.2, 4.9], offset: closeOffset, span: 7.2, nearMargin: 1.8 },
    lessonIds: ['hsk2-cafe-2-1', 'hsk2-cafe-2-2'],
  },
  {
    id: 'hsk2-sports', regionId: 'harbor', order: 22, label: 'Sports', name: 'Harbor Sports Park',
    anchor: 'Stop_Hsk2Sports', mesh: 'SportsRoof', barrier: 'Barrier_Hsk2Sports', position: [6.4, 1.3, 1.6],
    plazaCamera: { target: [6.8, 1.2, 3.2], offset: closeOffset, span: 7.2, nearMargin: 1.8 },
    lessonIds: ['hsk2-sports-2-1', 'hsk2-sports-2-2'],
  },
  {
    id: 'hsk2-home', regionId: 'harbor', order: 23, label: 'Home', name: 'Harbor Pharmacy & Home',
    anchor: 'Stop_Hsk2Home', mesh: 'HomeRoof', barrier: 'Barrier_Hsk2Home', position: [3.4, 1.3, -3.6],
    plazaCamera: { target: [3.4, 1.2, -5.0], offset: closeOffset, span: 7.2, nearMargin: 1.8 },
    lessonIds: ['hsk2-home-2-1', 'hsk2-home-2-2'],
  },
  {
    id: 'hsk2-school', regionId: 'harbor', order: 24, label: 'School', name: 'Harbor High School & Hall',
    anchor: 'Stop_Hsk2School', mesh: 'SchoolHallRoof', barrier: 'Barrier_Hsk2School', position: [-3.6, 1.3, -3.8],
    plazaCamera: { target: [-3.6, 1.2, -3.1], offset: closeOffset, span: 5.8, nearMargin: 1.8 },
    lessonIds: ['hsk2-school-2-1', 'hsk2-school-2-2'],
  },
  {
    id: 'hsk2-mock', regionId: 'harbor', order: 25, label: 'Exam', name: 'HSK 2 Mastery Hall',
    anchor: 'Stop_Hsk2Mock', mesh: 'Hsk2MockRoof', barrier: 'Barrier_Hsk2Mock', position: [0.0, 1.4, -0.4],
    plazaCamera: { target: [0.0, 1.3, 0.3], offset: closeOffset, span: 6.4, nearMargin: 1.8 },
    lessonIds: ['hsk2-mock-2-1'],
  },
  // Region 7: HSK 3 Jade Citadel (region-hsk3-citadel.glb)
  {
    id: 'hsk3-errands', regionId: 'citadel', order: 26, label: 'Errands', name: 'Citadel Errands Office',
    anchor: 'Stop_Hsk3Errands', mesh: 'CitadelRoof', position: [-4.8, 1.3, 1.8],
    plazaCamera: { target: [-5.0, 1.2, 3.4], offset: closeOffset, span: 7.2, nearMargin: 1.8 },
    lessonIds: ['hsk3-errands-3-1', 'hsk3-errands-3-2'],
  },
  {
    id: 'hsk3-office', regionId: 'citadel', order: 27, label: 'Office', name: 'Citadel Office & Career Tower',
    anchor: 'Stop_Hsk3Office', mesh: 'OfficeTowerRoof', barrier: 'Barrier_Hsk3Office', position: [0.8, 1.3, 3.4],
    plazaCamera: { target: [0.8, 1.2, 4.1], offset: closeOffset, span: 7.4, nearMargin: 1.8 },
    lessonIds: ['hsk3-office-3-1', 'hsk3-office-3-2', 'hsk3-office-3-3'],
  },
  {
    id: 'hsk3-market', regionId: 'citadel', order: 28, label: 'Dining', name: 'Citadel Dining & Market Hall',
    anchor: 'Stop_Hsk3Market', mesh: 'DiningHallRoof', barrier: 'Barrier_Hsk3Market', position: [6.4, 1.3, 1.6],
    plazaCamera: { target: [6.8, 1.2, 2.6], offset: closeOffset, span: 7.4, nearMargin: 1.8 },
    lessonIds: ['hsk3-market-3-1', 'hsk3-market-3-2', 'hsk3-market-3-3'],
  },
  {
    id: 'hsk3-rail', regionId: 'citadel', order: 29, label: 'Rail', name: 'Citadel High-Speed Rail Station',
    anchor: 'Stop_Hsk3Rail', mesh: 'RailStationRoof', barrier: 'Barrier_Hsk3Rail', position: [3.4, 1.3, -3.6],
    plazaCamera: { target: [3.4, 1.2, -4.6], offset: closeOffset, span: 7.2, nearMargin: 1.8 },
    lessonIds: ['hsk3-rail-3-1', 'hsk3-rail-3-2'],
  },
  {
    id: 'hsk3-clinic', regionId: 'citadel', order: 30, label: 'Clinic', name: 'Citadel Wellness & Home Clinic',
    anchor: 'Stop_Hsk3Clinic', mesh: 'ClinicPavilionRoof', barrier: 'Barrier_Hsk3Clinic', position: [-3.6, 1.3, -3.8],
    plazaCamera: { target: [-3.8, 1.2, -4.8], offset: closeOffset, span: 7.2, nearMargin: 1.8 },
    lessonIds: ['hsk3-clinic-3-1', 'hsk3-clinic-3-2'],
  },
  // Region 8: HSK 3 Emerald Peaks (region-hsk3-peaks.glb)
  {
    id: 'hsk3-nature', regionId: 'peaks', order: 31, label: 'Nature', name: 'Peaks Nature & Seasons Reserve',
    anchor: 'Stop_Hsk3Nature', mesh: 'PeaksNatureRoof', position: [-4.8, 1.3, 1.8],
    plazaCamera: { target: [-5.0, 1.2, 3.4], offset: closeOffset, span: 7.2, nearMargin: 1.8 },
    lessonIds: ['hsk3-nature-3-1', 'hsk3-nature-3-2'],
  },
  {
    id: 'hsk3-arena', regionId: 'peaks', order: 32, label: 'Arena', name: 'Peaks Sports & Arts Arena',
    anchor: 'Stop_Hsk3Arena', mesh: 'ArenaHallRoof', barrier: 'Barrier_Hsk3Arena', position: [0.8, 1.3, 3.4],
    plazaCamera: { target: [0.8, 1.2, 5.0], offset: closeOffset, span: 7.2, nearMargin: 1.8 },
    lessonIds: ['hsk3-arena-3-1', 'hsk3-arena-3-2'],
  },
  {
    id: 'hsk3-academy', regionId: 'peaks', order: 33, label: 'Academy', name: 'Peaks Academy & Library',
    anchor: 'Stop_Hsk3Academy', mesh: 'PeaksAcademyRoof', barrier: 'Barrier_Hsk3Academy', position: [6.4, 1.3, 1.6],
    plazaCamera: { target: [6.8, 1.2, 2.6], offset: closeOffset, span: 7.4, nearMargin: 1.8 },
    lessonIds: ['hsk3-academy-3-1', 'hsk3-academy-3-2', 'hsk3-academy-3-3'],
  },
  {
    id: 'hsk3-feelings', regionId: 'peaks', order: 34, label: 'Feelings', name: 'Peaks Feelings & Fellowship Hall',
    anchor: 'Stop_Hsk3Feelings', mesh: 'PeaksFeelingsRoof', barrier: 'Barrier_Hsk3Feelings', position: [3.4, 1.3, -3.6],
    plazaCamera: { target: [3.4, 1.2, -4.6], offset: closeOffset, span: 7.2, nearMargin: 1.8 },
    lessonIds: ['hsk3-feelings-3-1', 'hsk3-feelings-3-2'],
  },
  {
    id: 'hsk3-logic', regionId: 'peaks', order: 35, label: 'Logic', name: 'Peaks Logic & Time Pavilion',
    anchor: 'Stop_Hsk3Logic', mesh: 'PeaksLogicRoof', barrier: 'Barrier_Hsk3Logic', position: [-3.6, 1.3, -3.8],
    plazaCamera: { target: [-3.8, 1.2, -4.8], offset: closeOffset, span: 7.4, nearMargin: 1.8 },
    lessonIds: ['hsk3-logic-3-1', 'hsk3-logic-3-2', 'hsk3-logic-3-3', 'hsk3-logic-3-4'],
  },
  {
    id: 'hsk3-mock', regionId: 'peaks', order: 36, label: 'HSK 3 Mock', name: 'HSK 3 Mastery Hall',
    anchor: 'Stop_Hsk3Mock', mesh: 'Hsk3MockRoof', barrier: 'Barrier_Hsk3Mock', position: [0.0, 1.4, -0.6],
    plazaCamera: { target: [0.0, 1.35, -0.4], offset: closeOffset, span: 7.4, nearMargin: 1.8 },
    lessonIds: ['hsk3-mock-3-1'],
  },
];

const activities: readonly ActivitySceneSpec[] = [
  // Region 1
  { lessonId: 'first-numbers-1-1', landmarkId: 'lantern-courtyard', regionId: 'courtyard', sceneKey: 'listen', camera: { target: [-7.8, 0.72, 4.6], offset: [2.4, 8.2, 12.8], span: 6.2 } },
  { lessonId: 'first-numbers-1-2', landmarkId: 'recognition-bridge', regionId: 'courtyard', sceneKey: 'recognize', camera: { target: [-2.6, 0.85, 3.6], offset: [3.2, 8.6, 13.0], span: 6.2 } },
  { lessonId: 'first-numbers-1-3', landmarkId: 'writing-pavilion', regionId: 'courtyard', sceneKey: 'write', camera: { target: [3.2, 1.75, 4.0], offset: [4.8, 8.5, 13.8], span: 7.4 } },
  { lessonId: 'introductions-1-1', landmarkId: 'village-school', regionId: 'courtyard', sceneKey: 'school', camera: { target: [-6.0, 1.15, -2.8], offset: [2.4, 8.5, 13.6], span: 4.8 } },
  { lessonId: 'introductions-1-2', landmarkId: 'village-school', regionId: 'courtyard', sceneKey: 'school', camera: { target: [-6.0, 1.15, -2.8], offset: [2.4, 8.5, 13.6], span: 4.8 }, inspectNotice: true },
  { lessonId: 'introductions-1-3', landmarkId: 'village-school', regionId: 'courtyard', sceneKey: 'school', camera: { target: [-6.0, 1.15, -2.8], offset: [2.4, 8.5, 13.6], span: 4.8 }, inspectNotice: true },
  { lessonId: 'introductions-1-4', landmarkId: 'village-school', regionId: 'courtyard', sceneKey: 'school', camera: { target: [-6.0, 1.15, -2.8], offset: [2.4, 8.5, 13.6], span: 4.8 }, noticeObject: { mesh: 'Student card|Student desk', label: 'Open family note' }, inspectNotice: true },
  { lessonId: 'notice-board-1-1', landmarkId: 'notice-board', regionId: 'courtyard', sceneKey: 'notice', camera: { target: [0.6, 1.48, -2.8], offset: [1.8, 7.2, 14.5], span: 4.2, nearMargin: 1.8 } },
  { lessonId: 'notice-board-1-2', landmarkId: 'notice-board', regionId: 'courtyard', sceneKey: 'notice', camera: { target: [0.6, 1.48, -2.8], offset: [1.8, 7.2, 14.5], span: 4.2, nearMargin: 1.8 }, noticeObject: { mesh: 'Notice board paper|Notice board walnut frame|Notice board awning', label: 'Open class posting' }, inspectNotice: true },
  { lessonId: 'notice-board-1-3', landmarkId: 'notice-board', regionId: 'courtyard', sceneKey: 'calendar', camera: { target: [0.4, 1.1, 1.0], offset: closeOffset, span: 4.2, nearMargin: 1.8 }, choiceMeshes: { early: 'CalEarlyClock', half: 'CalHalfDial', late: 'CalLateLantern' }, noticeObject: { mesh: 'CalScheduleBoard', label: 'Read calendar board' }, inspectNotice: true },
  { lessonId: 'supply-stall-1-1', landmarkId: 'supply-stall', regionId: 'courtyard', sceneKey: 'stall', camera: { target: [6.6, 1.05, -2.4], offset: [2.4, 8.6, 14.2], span: 4.2, nearMargin: 1.8 } },
  { lessonId: 'supply-stall-1-2', landmarkId: 'supply-stall', regionId: 'courtyard', sceneKey: 'stock', camera: { target: [8.4, 1.32, -0.2], offset: [2.2, 8.8, 14.8], span: 3.9, nearMargin: 1.8 }, choiceMeshes: { largeBag: 'SizeLargeBag', smallBag: 'SizeSmallBag', largeCup: 'SizeLargeCup', smallCup: 'SizeSmallCup' }, noticeObject: { mesh: 'SizeShelfLabel', label: 'Read shelf label' }, inspectNotice: true },
  // Region 2 (region-gate.glb)
  { lessonId: 'weather-pavilion-1-1', landmarkId: 'weather-pavilion', regionId: 'gate', sceneKey: 'weather', camera: { target: [-6.8, 1.15, 2.2], offset: [2.6, 8.4, 14.2], span: 4.6 } },
  { lessonId: 'weather-pavilion-1-2', landmarkId: 'weather-pavilion', regionId: 'gate', sceneKey: 'rain', camera: { target: [-4.6, 1.15, 4.6], offset: closeOffset, span: 3.9, nearMargin: 1.8 }, choiceMeshes: { todayRain: 'RainTodayRain', todaySnow: 'RainTodaySnow', tomorrowRain: 'RainTomorrowRain', tomorrowSnow: 'RainTomorrowSnow' }, noticeObject: { mesh: 'RainWeatherSlip', label: 'Read forecast slip' }, inspectNotice: true },
  { lessonId: 'village-gate-1-1', landmarkId: 'village-gate', regionId: 'gate', sceneKey: 'gate', camera: { target: [0.0, 1.35, -1.8], offset: [2.4, 8.4, 14.4], span: 4.8 }, choiceMeshes: { left: 'GateLeftArrow', right: 'GateRightArrow' } },
  { lessonId: 'village-gate-1-2', landmarkId: 'village-gate', regionId: 'gate', sceneKey: 'places', camera: { target: [-3.2, 1.15, -4.4], offset: closeOffset, span: 3.9, nearMargin: 1.8 }, choiceMeshes: { shop: 'GatePlaceShop', restaurant: 'GatePlaceRestaurant', cinema: 'GatePlaceCinema' }, noticeObject: { mesh: 'GatePlaceBoard', label: 'Read village guide' }, inspectNotice: true },
  { lessonId: 'village-gate-1-3', landmarkId: 'village-gate', regionId: 'gate', sceneKey: 'directions', camera: { target: [3.4, 1.1, -3.2], offset: closeOffset, span: 4.2, nearMargin: 1.8 }, choiceMeshes: { car: 'HomeCar', computer: 'HomeComputer', tv: 'HomeTv' }, noticeObject: { mesh: 'HomeErrandBoard', label: 'Read location board' }, inspectNotice: true },
  { lessonId: 'welcome-pavilion-1-1', landmarkId: 'welcome-pavilion', regionId: 'gate', sceneKey: 'welcome', camera: { target: [6.8, 1.15, 1.8], offset: [2.4, 8.6, 14.4], span: 4.6 }, noticeObject: { mesh: 'WelcomeLetter', label: 'Read visitor’s message' }, speakers: { visitor: 'WelcomeVisitor', host: 'WelcomeHost' } },
  { lessonId: 'welcome-pavilion-1-2', landmarkId: 'welcome-pavilion', regionId: 'gate', sceneKey: 'guest', camera: { target: [8.2, 1.15, 4.4], offset: closeOffset, span: 3.9, nearMargin: 1.8 }, choiceMeshes: { call: 'GuestPhone', happy: 'GuestHappy', busy: 'GuestBusy' }, noticeObject: { mesh: 'GuestNote', label: 'Read guest note' }, inspectNotice: true },
  { lessonId: 'welcome-pavilion-1-3', landmarkId: 'welcome-pavilion', regionId: 'gate', sceneKey: 'calls', camera: { target: [7.6, 1.1, -1.2], offset: closeOffset, span: 4.2, nearMargin: 1.8 }, choiceMeshes: { boyfriend: 'CallBoyfriend', girlfriend: 'CallGirlfriend', child: 'CallKid' }, noticeObject: { mesh: 'SocialGuestBoard', label: 'Read guest board' }, inspectNotice: true },
  // Region 3 (region-market.glb)
  { lessonId: 'tea-house-1-1', landmarkId: 'tea-house', regionId: 'market', sceneKey: 'tea', camera: { target: [-7.2, 1.15, 3.4], offset: [2.6, 9.2, 14.5], span: 4.5 }, choiceMeshes: { 'apple-tea': 'TrayAppleTea', 'apple-water': 'TrayAppleWater', 'bread-tea': 'TrayBreadTea', 'bread-water': 'TrayBreadWater' }, noticeObject: { mesh: 'TeaSlip', label: 'Read tray slip' } },
  { lessonId: 'tea-house-1-2', landmarkId: 'tea-house', regionId: 'market', sceneKey: 'meals', camera: { target: [-8.8, 1.15, 0.1], offset: closeOffset, span: 3.9, nearMargin: 1.8 }, choiceMeshes: { breakfast: 'MealBreakfast', lunch: 'MealLunch', dinner: 'MealDinner' }, noticeObject: { mesh: 'MealMenu', label: 'Read meal plan' }, inspectNotice: true },
  { lessonId: 'village-station-1-1', landmarkId: 'village-station', regionId: 'market', sceneKey: 'station', camera: { target: [-0.8, 1.25, 3.6], offset: closeOffset, span: 4.5 }, choiceMeshes: { train: 'StationTrain', plane: 'StationPlane', taxi: 'StationTaxi', 'hour-1': 'StationClock1', 'hour-2': 'StationClock2', 'hour-3': 'StationClock3' }, noticeObject: { mesh: 'StationTicket', label: 'Read departure times' } },
  { lessonId: 'village-station-1-2', landmarkId: 'village-station', regionId: 'market', sceneKey: 'trips', camera: { target: [1.6, 1.15, 5.8], offset: closeOffset, span: 3.9, nearMargin: 1.8 }, choiceMeshes: { school: 'TripSchool', hospital: 'TripHospital', home: 'TripHome' }, noticeObject: { mesh: 'TripBoard', label: 'Read travel board' }, inspectNotice: true },
  { lessonId: 'market-1-1', landmarkId: 'market', regionId: 'market', sceneKey: 'market', camera: { target: [6.4, 1.15, 0.6], offset: closeOffset, span: 4.5, nearMargin: 1.8 }, choiceMeshes: { milk: 'MarketMilk', bread: 'MarketBread', cup: 'MarketCup', 'yuan-3': 'MarketPrice3', 'yuan-5': 'MarketPrice5', 'yuan-8': 'MarketPrice8' }, noticeObject: { mesh: 'MarketLabels', label: 'Read shelf labels' } },
  { lessonId: 'market-1-2', landmarkId: 'market', regionId: 'market', sceneKey: 'shopping', camera: { target: [8.4, 1.15, -2.8], offset: closeOffset, span: 3.9, nearMargin: 1.8 }, choiceMeshes: { clothes: 'ShopClothes', fruit: 'ShopFruit', phone: 'ShopPhone' }, noticeObject: { mesh: 'ShopTag', label: 'Read store board' }, inspectNotice: true },
  { lessonId: 'market-1-3', landmarkId: 'market', regionId: 'market', sceneKey: 'pets', camera: { target: [7.2, 1.1, 4.4], offset: closeOffset, span: 4.2, nearMargin: 1.8 }, choiceMeshes: { clothes: 'PetClothes', cat: 'PetCat', dog: 'PetDog' }, noticeObject: { mesh: 'PetPickBoard', label: 'Read shop board' }, inspectNotice: true },
  { lessonId: 'clinic-1-1', landmarkId: 'clinic', regionId: 'market', sceneKey: 'clinic', camera: { target: [-2.2, 1.15, -4.0], offset: closeOffset, span: 4.5, nearMargin: 1.8 }, choiceMeshes: { doctor: 'ClinicDoctor', rest: 'ClinicBed', water: 'ClinicWater' }, noticeObject: { mesh: 'ClinicClipboard', label: 'Read the patient’s plan' } },
  { lessonId: 'clinic-1-2', landmarkId: 'clinic', regionId: 'market', sceneKey: 'care', camera: { target: [-6.0, 1.15, -4.6], offset: closeOffset, span: 3.9, nearMargin: 1.8 }, choiceMeshes: { doctor: 'CareDoctor', sleep: 'CareSleep', water: 'CareWater' }, noticeObject: { mesh: 'CareCard', label: 'Read care note' }, inspectNotice: true },
  // Region 4 (region-academy.glb)
  { lessonId: 'garden-1-1', landmarkId: 'garden', regionId: 'academy', sceneKey: 'garden', camera: { target: [-6.8, 1.1, 2.2], offset: closeOffset, span: 4.5, nearMargin: 1.8 }, choiceMeshes: { book: 'GardenBook', song: 'GardenMic', tv: 'GardenTV' }, noticeObject: { mesh: 'GardenProgram', label: 'Read the activity program' } },
  { lessonId: 'garden-1-2', landmarkId: 'garden', regionId: 'academy', sceneKey: 'plans', camera: { target: [-6.6, 1.15, -2.2], offset: closeOffset, span: 3.9, nearMargin: 1.8 }, choiceMeshes: { movie: 'PlanMovie', music: 'PlanMusic', play: 'PlanPlay' }, noticeObject: { mesh: 'PlanInvite', label: 'Read Sunday plan' }, inspectNotice: true },
  { lessonId: 'classroom-1-1', landmarkId: 'classroom', regionId: 'academy', sceneKey: 'classroom', camera: { target: [0.4, 1.2, -2.6], offset: closeOffset, span: 4.6, nearMargin: 1.8 }, choiceMeshes: { chinese: 'ClassPhrasebook', computer: 'ClassComputer', writing: 'ClassBrush' }, noticeObject: { mesh: 'ClassTimetable', label: 'Read the class timetable' } },
  { lessonId: 'classroom-1-2', landmarkId: 'classroom', regionId: 'academy', sceneKey: 'studies', camera: { target: [1.8, 1.15, -5.4], offset: closeOffset, span: 3.9, nearMargin: 1.8 }, choiceMeshes: { elementary: 'StudyPrimary', middle: 'StudyMiddle', university: 'StudyUniversity' }, noticeObject: { mesh: 'StudyProfile', label: 'Read study board' }, inspectNotice: true },
  { lessonId: 'classroom-1-3', landmarkId: 'classroom', regionId: 'academy', sceneKey: 'senses', camera: { target: [-1.4, 1.1, -4.8], offset: closeOffset, span: 4.2, nearMargin: 1.8 }, choiceMeshes: { see: 'SenseBook', hear: 'SenseListen', rest: 'SenseRest' }, noticeObject: { mesh: 'SenseNoteBoard', label: 'Read study note board' }, inspectNotice: true },
  { lessonId: 'school-yard-1-1', landmarkId: 'school-yard', regionId: 'academy', sceneKey: 'yard', camera: { target: [6.8, 1.1, 1.8], offset: closeOffset, span: 4.6, nearMargin: 1.8 }, choiceMeshes: { book: 'YardBook', song: 'YardSong', slate: 'YardSlate' }, noticeObject: { cards: ['YardCard1', 'YardCard2', 'YardCard3'] } },
  { lessonId: 'school-yard-1-2', landmarkId: 'school-yard', regionId: 'academy', sceneKey: 'campus', camera: { target: [8.4, 1.15, -2.2], offset: closeOffset, span: 3.9, nearMargin: 1.8 }, choiceMeshes: { read: 'CampusRead', talk: 'CampusTalk', ask: 'CampusAsk' }, noticeObject: { mesh: 'CampusSchedule', label: 'Read campus board' }, inspectNotice: true },
  // Region 5 (region-festival.glb)
  { lessonId: 'workshop-1-1', landmarkId: 'workshop', regionId: 'festival', sceneKey: 'workshop', camera: { target: [-4.8, 1.2, 0.6], offset: closeOffset, span: 4.6, nearMargin: 1.8 }, choiceMeshes: { school: 'WorkSchool', hospital: 'WorkHospital', company: 'WorkCompany' }, noticeObject: { mesh: 'WorkRoster', label: 'Read the shift board' } },
  { lessonId: 'workshop-1-2', landmarkId: 'workshop', regionId: 'festival', sceneKey: 'jobs', camera: { target: [-5.4, 1.15, 4.4], offset: closeOffset, span: 3.9, nearMargin: 1.8 }, choiceMeshes: { teacher: 'JobTeacher', doctor: 'JobDoctor', office: 'JobOffice' }, noticeObject: { mesh: 'JobScheduleBoard', label: 'Read work schedule' }, inspectNotice: true },
  { lessonId: 'festival-kitchen-1-1', landmarkId: 'festival-kitchen', regionId: 'festival', sceneKey: 'kitchen', camera: { target: [4.6, 1.25, -0.8], offset: closeOffset, span: 4.6, nearMargin: 1.8 }, choiceMeshes: { buns: 'KitchenBuns', dumplings: 'KitchenDumplings', noodles: 'KitchenNoodles' }, noticeObject: { mesh: 'KitchenMenu', label: 'Open the festival menu' } },
  { lessonId: 'festival-kitchen-1-2', landmarkId: 'festival-kitchen', regionId: 'festival', sceneKey: 'feast', camera: { target: [5.2, 1.1, 4.2], offset: closeOffset, span: 4.2, nearMargin: 1.8 }, choiceMeshes: { buns: 'FeastBuns', dumplings: 'FeastDumplings', noodles: 'FeastNoodles' }, noticeObject: { mesh: 'FeastHabitBoard', label: 'Read banquet board' }, inspectNotice: true },
  { lessonId: 'hsk1-mock-1-1', landmarkId: 'hsk1-mock', regionId: 'festival', sceneKey: 'mock', camera: { target: [0.0, 1.2, -3.4], offset: closeOffset, span: 4.8, nearMargin: 1.8 }, choiceMeshes: { travel: 'MockTravel', market: 'MockMarket', study: 'MockStudy', feast: 'MockFeast' }, noticeObject: { mesh: 'MockExamBoard', label: 'Read HSK 1 exam board' }, inspectNotice: true },
  // Region 6: HSK 2 Cloud Harbor
  { lessonId: 'hsk2-transit-2-1', landmarkId: 'hsk2-transit', regionId: 'harbor', sceneKey: 'transit', camera: { target: [-4.8, 1.15, 2.5], offset: closeOffset, span: 4.6, nearMargin: 1.8 }, choiceMeshes: { subway: 'HarborSubway', bus: 'HarborBus', taxi: 'HarborTaxi' }, noticeObject: { mesh: 'HarborTransitBoard', label: 'Read harbor transit board' }, inspectNotice: true },
  { lessonId: 'hsk2-transit-2-2', landmarkId: 'hsk2-transit', regionId: 'harbor', sceneKey: 'travel', camera: { target: [-5.2, 1.1, 6.0], offset: closeOffset, span: 4.3, nearMargin: 1.8 }, choiceMeshes: { flight: 'TravelPlane', hotel: 'TravelHotel', tour: 'TravelTour' }, noticeObject: { mesh: 'TravelPlanBoard', label: 'Read harbor travel board' }, inspectNotice: true },
  { lessonId: 'hsk2-cafe-2-1', landmarkId: 'hsk2-cafe', regionId: 'harbor', sceneKey: 'cafe', camera: { target: [0.8, 1.15, 4.1], offset: closeOffset, span: 4.6, nearMargin: 1.8 }, choiceMeshes: { coffee: 'CafeCoffee', greentea: 'CafeGreenTea', milktea: 'CafeMilkTea' }, noticeObject: { mesh: 'CafeDrinkBoard', label: 'Read harbor cafe board' }, inspectNotice: true },
  { lessonId: 'hsk2-cafe-2-2', landmarkId: 'hsk2-cafe', regionId: 'harbor', sceneKey: 'shop', camera: { target: [0.9, 1.1, 7.1], offset: closeOffset, span: 4.3, nearMargin: 1.8 }, choiceMeshes: { pants: 'ShopPants', bag: 'ShopBag', watch: 'ShopWatch' }, noticeObject: { mesh: 'ShopColorBoard', label: 'Read harbor boutique board' }, inspectNotice: true },
  { lessonId: 'hsk2-sports-2-1', landmarkId: 'hsk2-sports', regionId: 'harbor', sceneKey: 'sports', camera: { target: [6.4, 1.15, 2.3], offset: closeOffset, span: 4.6, nearMargin: 1.8 }, choiceMeshes: { running: 'SportsTrack', basketball: 'SportsBasketball', soccer: 'SportsSoccer' }, noticeObject: { mesh: 'SportsScheduleBoard', label: 'Read harbor sports board' }, inspectNotice: true },
  { lessonId: 'hsk2-sports-2-2', landmarkId: 'hsk2-sports', regionId: 'harbor', sceneKey: 'hobby', camera: { target: [7.2, 1.1, 5.6], offset: closeOffset, span: 4.3, nearMargin: 1.8 }, choiceMeshes: { dance: 'HobbyDance', paint: 'HobbyPaint', bird: 'HobbyBird' }, noticeObject: { mesh: 'HobbyClubBoard', label: 'Read harbor arts board' }, inspectNotice: true },
  { lessonId: 'hsk2-home-2-1', landmarkId: 'hsk2-home', regionId: 'harbor', sceneKey: 'health', camera: { target: [3.4, 1.15, -2.9], offset: closeOffset, span: 4.6, nearMargin: 1.8 }, choiceMeshes: { medicine: 'HealthMedicine', wash: 'HealthBasin', bed: 'HealthBed' }, noticeObject: { mesh: 'HealthCareBoard', label: 'Read harbor pharmacy board' }, inspectNotice: true },
  { lessonId: 'hsk2-home-2-2', landmarkId: 'hsk2-home', regionId: 'harbor', sceneKey: 'family', camera: { target: [3.4, 1.1, -6.2], offset: closeOffset, span: 4.3, nearMargin: 1.8 }, choiceMeshes: { birthday: 'FamilyCake', newyear: 'FamilyLantern', intro: 'FamilyCard' }, noticeObject: { mesh: 'FamilyEventBoard', label: 'Read harbor family board' }, inspectNotice: true },
  { lessonId: 'hsk2-school-2-1', landmarkId: 'hsk2-school', regionId: 'harbor', sceneKey: 'school2', camera: { target: [-3.6, 1.15, -3.1], offset: closeOffset, span: 4.6, nearMargin: 1.8 }, choiceMeshes: { notebook: 'SchoolNotebook', vocab: 'SchoolLexicon', exam: 'SchoolExamScroll' }, noticeObject: { mesh: 'SchoolHallBoard', label: 'Read harbor school board' }, inspectNotice: true },
  { lessonId: 'hsk2-school-2-2', landmarkId: 'hsk2-school', regionId: 'harbor', sceneKey: 'online', camera: { target: [-4.0, 1.1, -6.2], offset: closeOffset, span: 4.3, nearMargin: 1.8 }, choiceMeshes: { online: 'OnlineLaptop', remember: 'OnlineMemo', reason: 'OnlineLogic' }, noticeObject: { mesh: 'OnlineStudyBoard', label: 'Read harbor lounge board' }, inspectNotice: true },
  { lessonId: 'hsk2-mock-2-1', landmarkId: 'hsk2-mock', regionId: 'harbor', sceneKey: 'mock2', camera: { target: [0.0, 1.25, 0.3], offset: closeOffset, span: 4.8, nearMargin: 1.8 }, choiceMeshes: { travel: 'Hsk2MockTravel', cafe: 'Hsk2MockCafe', sports: 'Hsk2MockSports', school: 'Hsk2MockSchool' }, noticeObject: { mesh: 'Hsk2MockBoard', label: 'Read HSK 2 exam board' }, inspectNotice: true },
  // Region 7: HSK 3 Jade Citadel
  { lessonId: 'hsk3-errands-3-1', landmarkId: 'hsk3-errands', regionId: 'citadel', sceneKey: 'errands', camera: { target: [-4.8, 1.15, 2.5], offset: closeOffset, span: 4.6, nearMargin: 1.8 }, choiceMeshes: { move: 'CitadelBoxes', clean: 'CitadelBroom', check: 'CitadelLedger' }, noticeObject: { mesh: 'CitadelErrandsBoard', label: 'Read citadel service board' }, inspectNotice: true },
  { lessonId: 'hsk3-errands-3-2', landmarkId: 'hsk3-errands', regionId: 'citadel', sceneKey: 'profiles', camera: { target: [-5.2, 1.1, 6.0], offset: closeOffset, span: 4.3, nearMargin: 1.8 }, choiceMeshes: { passport: 'ProfilePassport', card: 'ProfileCard', leave: 'ProfileLeaveSlip' }, noticeObject: { mesh: 'ProfileDeskBoard', label: 'Read citadel registry board' }, inspectNotice: true },
  { lessonId: 'hsk3-office-3-1', landmarkId: 'hsk3-office', regionId: 'citadel', sceneKey: 'office', camera: { target: [0.8, 1.15, 4.1], offset: closeOffset, span: 4.6, nearMargin: 1.8 }, choiceMeshes: { meeting: 'OfficeGavel', roster: 'OfficeRoster', decision: 'OfficeStamp' }, noticeObject: { mesh: 'OfficeTowerBoard', label: 'Read citadel office board' }, inspectNotice: true },
  { lessonId: 'hsk3-office-3-2', landmarkId: 'hsk3-office', regionId: 'citadel', sceneKey: 'career', camera: { target: [0.9, 1.1, 7.1], offset: closeOffset, span: 4.3, nearMargin: 1.8 }, choiceMeshes: { email: 'CareerInbox', letter: 'CareerLetter', website: 'CareerWebsite' }, noticeObject: { mesh: 'CareerWorkBoard', label: 'Read citadel workflow board' }, inspectNotice: true },
  { lessonId: 'hsk3-office-3-3', landmarkId: 'hsk3-office', regionId: 'citadel', sceneKey: 'reports', camera: { target: [0.4, 1.1, 0.4], offset: closeOffset, span: 4.3, nearMargin: 1.8 }, choiceMeshes: { improve: 'ReportStairs', develop: 'ReportCompass', vacation: 'ReportCalendar' }, noticeObject: { mesh: 'ReportPlanBoard', label: 'Read citadel reports board' }, inspectNotice: true },
  { lessonId: 'hsk3-market-3-1', landmarkId: 'hsk3-market', regionId: 'citadel', sceneKey: 'dining', camera: { target: [6.4, 1.15, 2.3], offset: closeOffset, span: 4.6, nearMargin: 1.8 }, choiceMeshes: { cake: 'DiningCake', noodles: 'DiningNoodles', drinks: 'DiningDrinks' }, noticeObject: { mesh: 'DiningHallBoard', label: 'Read citadel dining board' }, inspectNotice: true },
  { lessonId: 'hsk3-market-3-2', landmarkId: 'hsk3-market', regionId: 'citadel', sceneKey: 'wardrobe', camera: { target: [7.2, 1.1, 5.6], offset: closeOffset, span: 4.3, nearMargin: 1.8 }, choiceMeshes: { fruit: 'MarketFruit', coat: 'MarketCoat', drink: 'MarketBeer' }, noticeObject: { mesh: 'MarketLedgerBoard', label: 'Read citadel market ledger' }, inspectNotice: true },
  { lessonId: 'hsk3-market-3-3', landmarkId: 'hsk3-market', regionId: 'citadel', sceneKey: 'gifts', camera: { target: [8.6, 1.1, -1.0], offset: closeOffset, span: 4.3, nearMargin: 1.8 }, choiceMeshes: { shoes: 'GiftShoes', umbrella: 'GiftUmbrella', shorts: 'GiftShorts' }, noticeObject: { mesh: 'GiftBoutiqueBoard', label: 'Read citadel gift board' }, inspectNotice: true },
  { lessonId: 'hsk3-rail-3-1', landmarkId: 'hsk3-rail', regionId: 'citadel', sceneKey: 'rail', camera: { target: [3.4, 1.15, -2.9], offset: closeOffset, span: 4.6, nearMargin: 1.8 }, choiceMeshes: { rail: 'RailTrain', car: 'RailCar', bike: 'RailBike' }, noticeObject: { mesh: 'RailStationBoard', label: 'Read citadel rail board' }, inspectNotice: true },
  { lessonId: 'hsk3-rail-3-2', landmarkId: 'hsk3-rail', regionId: 'citadel', sceneKey: 'compass', camera: { target: [3.4, 1.1, -6.2], offset: closeOffset, span: 4.3, nearMargin: 1.8 }, choiceMeshes: { hotel: 'CompassHotel', street: 'CompassStreet', map: 'CompassMap' }, noticeObject: { mesh: 'CompassGuideBoard', label: 'Read citadel compass board' }, inspectNotice: true },
  { lessonId: 'hsk3-clinic-3-1', landmarkId: 'hsk3-clinic', regionId: 'citadel', sceneKey: 'clinic3', camera: { target: [-3.6, 1.15, -3.1], offset: closeOffset, span: 4.6, nearMargin: 1.8 }, choiceMeshes: { rest: 'ClinicWardCot', exercise: 'ClinicWorkout', care: 'ClinicHygiene' }, noticeObject: { mesh: 'ClinicCareBoard', label: 'Read citadel clinic board' }, inspectNotice: true },
  { lessonId: 'hsk3-clinic-3-2', landmarkId: 'hsk3-clinic', regionId: 'citadel', sceneKey: 'home3', camera: { target: [-4.0, 1.1, -6.2], offset: closeOffset, span: 4.3, nearMargin: 1.8 }, choiceMeshes: { ac: 'HomeAirCon', fridge: 'HomeFridge', washer: 'HomeWasher' }, noticeObject: { mesh: 'HomeResidenceBoard', label: 'Read citadel home board' }, inspectNotice: true },
  // Region 8: HSK 3 Emerald Peaks
  { lessonId: 'hsk3-nature-3-1', landmarkId: 'hsk3-nature', regionId: 'peaks', sceneKey: 'seasons', camera: { target: [-4.8, 1.15, 2.5], offset: closeOffset, span: 4.6, nearMargin: 1.8 }, choiceMeshes: { spring: 'NatureSpring', autumn: 'NatureAutumn', sea: 'NatureSea' }, noticeObject: { mesh: 'NatureSeasonsBoard', label: 'Read peaks seasons board' }, inspectNotice: true },
  { lessonId: 'hsk3-nature-3-2', landmarkId: 'hsk3-nature', regionId: 'peaks', sceneKey: 'zoo', camera: { target: [-5.2, 1.1, 6.0], offset: closeOffset, span: 4.3, nearMargin: 1.8 }, choiceMeshes: { panda: 'ZooPanda', herd: 'ZooHerd', park: 'ZooPark' }, noticeObject: { mesh: 'ZooReserveBoard', label: 'Read peaks reserve board' }, inspectNotice: true },
  { lessonId: 'hsk3-arena-3-1', landmarkId: 'hsk3-arena', regionId: 'peaks', sceneKey: 'arena', camera: { target: [0.8, 1.15, 4.1], offset: closeOffset, span: 4.6, nearMargin: 1.8 }, choiceMeshes: { tennis: 'ArenaTennis', badminton: 'ArenaBadminton', jump: 'ArenaJump' }, noticeObject: { mesh: 'ArenaMatchBoard', label: 'Read peaks arena board' }, inspectNotice: true },
  { lessonId: 'hsk3-arena-3-2', landmarkId: 'hsk3-arena', regionId: 'peaks', sceneKey: 'arts', camera: { target: [0.9, 1.1, 7.1], offset: closeOffset, span: 4.3, nearMargin: 1.8 }, choiceMeshes: { concert: 'ArtsConcert', photo: 'ArtsCamera', news: 'ArtsNews' }, noticeObject: { mesh: 'ArtsStageBoard', label: 'Read peaks arts board' }, inspectNotice: true },
  { lessonId: 'hsk3-academy-3-1', landmarkId: 'hsk3-academy', regionId: 'peaks', sceneKey: 'campus3', camera: { target: [6.4, 1.15, 2.3], offset: closeOffset, span: 4.6, nearMargin: 1.8 }, choiceMeshes: { library: 'AcademyEbook', notes: 'AcademyNotes', homework: 'AcademyHomework' }, noticeObject: { mesh: 'AcademyHallBoard', label: 'Read peaks academy board' }, inspectNotice: true },
  { lessonId: 'hsk3-academy-3-2', landmarkId: 'hsk3-academy', regionId: 'peaks', sceneKey: 'study3', camera: { target: [7.2, 1.1, 5.6], offset: closeOffset, span: 4.3, nearMargin: 1.8 }, choiceMeshes: { dict: 'StudyDict', review: 'StudyReview', math: 'StudyMath' }, noticeObject: { mesh: 'StudySeminarBoard', label: 'Read peaks seminar board' }, inspectNotice: true },
  { lessonId: 'hsk3-academy-3-3', landmarkId: 'hsk3-academy', regionId: 'peaks', sceneKey: 'usage3', camera: { target: [8.6, 1.1, -1.0], offset: closeOffset, span: 4.3, nearMargin: 1.8 }, choiceMeshes: { common: 'UsageCommon', almost: 'UsageAlmost', must: 'UsageMust' }, noticeObject: { mesh: 'UsageAdviceBoard', label: 'Read peaks usage board' }, inspectNotice: true },
  { lessonId: 'hsk3-feelings-3-1', landmarkId: 'hsk3-feelings', regionId: 'peaks', sceneKey: 'feelings3', camera: { target: [3.4, 1.15, -2.9], offset: closeOffset, span: 4.6, nearMargin: 1.8 }, choiceMeshes: { joy: 'FeelingsLantern', worry: 'FeelingsCloud', upset: 'FeelingsMask' }, noticeObject: { mesh: 'FeelingsHallBoard', label: 'Read peaks feelings board' }, inspectNotice: true },
  { lessonId: 'hsk3-feelings-3-2', landmarkId: 'hsk3-feelings', regionId: 'peaks', sceneKey: 'fellowship3', camera: { target: [3.4, 1.1, -6.2], offset: closeOffset, span: 4.3, nearMargin: 1.8 }, choiceMeshes: { chat: 'FellowshipTea', meet: 'FellowshipArch', holiday: 'FellowshipDrum' }, noticeObject: { mesh: 'FellowshipTableBoard', label: 'Read peaks fellowship board' }, inspectNotice: true },
  { lessonId: 'hsk3-logic-3-1', landmarkId: 'hsk3-logic', regionId: 'peaks', sceneKey: 'time3', camera: { target: [-3.6, 1.15, -3.1], offset: closeOffset, span: 4.6, nearMargin: 1.8 }, choiceMeshes: { festival: 'TimeCalendar', justnow: 'TimeHourglass', longtime: 'TimeSundial' }, noticeObject: { mesh: 'TimeHallBoard', label: 'Read peaks time board' }, inspectNotice: true },
  { lessonId: 'hsk3-logic-3-2', landmarkId: 'hsk3-logic', regionId: 'peaks', sceneKey: 'sequence3', camera: { target: [-4.0, 1.1, -6.2], offset: closeOffset, span: 4.3, nearMargin: 1.8 }, choiceMeshes: { first: 'SeqStepping', middle: 'SeqDivider', range: 'SeqRuler' }, noticeObject: { mesh: 'SeqRangeBoard', label: 'Read peaks sequence board' }, inspectNotice: true },
  { lessonId: 'hsk3-logic-3-3', landmarkId: 'hsk3-logic', regionId: 'peaks', sceneKey: 'logic3', camera: { target: [-7.4, 1.1, -3.2], offset: closeOffset, span: 4.3, nearMargin: 1.8 }, choiceMeshes: { condition: 'LogicBridge', both: 'LogicPrism', choice: 'LogicFork' }, noticeObject: { mesh: 'LogicConnectBoard', label: 'Read peaks logic board' }, inspectNotice: true },
  { lessonId: 'hsk3-logic-3-4', landmarkId: 'hsk3-logic', regionId: 'peaks', sceneKey: 'discourse3', camera: { target: [-7.0, 1.1, -0.4], offset: closeOffset, span: 4.3, nearMargin: 1.8 }, choiceMeshes: { seem: 'DiscMirror', heard: 'DiscScroll', turn: 'DiscVessel' }, noticeObject: { mesh: 'DiscViewBoard', label: 'Read peaks discourse board' }, inspectNotice: true },
  { lessonId: 'hsk3-mock-3-1', landmarkId: 'hsk3-mock', regionId: 'peaks', sceneKey: 'mock3', camera: { target: [0.0, 1.25, 0.1], offset: closeOffset, span: 4.8, nearMargin: 1.8 }, choiceMeshes: { citadel: 'Hsk3MockCitadel', nature: 'Hsk3MockNature', arena: 'Hsk3MockArena', academy: 'Hsk3MockAcademy' }, noticeObject: { mesh: 'Hsk3MockBoard', label: 'Read HSK 3 exam board' }, inspectNotice: true },
];

export const regionById = new Map(worldRegions.map((r) => [r.id, r]));
export const landmarkById = new Map(worldLandmarks.map((l) => [l.id, l]));
export const activityByLessonId = new Map(activities.map((a) => [a.lessonId, a]));

export function regionLandmarks(regionId: RegionId): readonly LandmarkSpec[] {
  return worldLandmarks.filter((l) => l.regionId === regionId);
}

export function landmarkForLesson(lessonId: string): LandmarkSpec | undefined {
  const activity = activityByLessonId.get(lessonId);
  return activity ? landmarkById.get(activity.landmarkId) : undefined;
}

export function regionForLesson(lessonId: string): RegionSpec | undefined {
  const activity = activityByLessonId.get(lessonId);
  return activity ? regionById.get(activity.regionId) : undefined;
}
