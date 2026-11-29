const school = { label: 'Meet', name: 'Village School', anchor: 'Stop_Introductions', mesh: 'Village school roof', scene: 'school' } as const;
const noticeBoard = { label: 'Notice', name: 'School Notice Board', anchor: 'Stop_NoticeBoard', mesh: 'Notice board awning', scene: 'notice' } as const;
const supplyStall = { label: 'Shop', name: 'Supply Stall', anchor: 'Stop_SupplyStall', mesh: 'SupplyCounter', scene: 'stall' } as const;
const weatherPavilion = { label: 'Weather', name: 'Weather Pavilion', anchor: 'Stop_Weather', mesh: 'WeatherCanopy', scene: 'weather' } as const;
const villageGate = { label: 'Gate', name: 'Village Gate', anchor: 'Stop_Gate', mesh: 'GateRoof', scene: 'gate' } as const;
const welcomePavilion = { label: 'Welcome', name: 'Welcome Pavilion', anchor: 'Stop_Welcome', mesh: 'WelcomeRoof', scene: 'welcome' } as const;
const teaHouse = { label: 'Tea', name: 'Tea House', anchor: 'Stop_Tea', mesh: 'TeaRoof', scene: 'tea' } as const;
const villageStation = { label: 'Station', name: 'Village Station', anchor: 'Stop_Station', mesh: 'StationBoard', scene: 'station' } as const;
const market = { label: 'Market', name: 'Market', anchor: 'Stop_Market', mesh: 'MarketAwning', scene: 'market' } as const;
const clinic = { label: 'Clinic', name: 'Clinic', anchor: 'Stop_Clinic', mesh: 'ClinicSign', scene: 'clinic' } as const;
const garden = { label: 'Garden', name: 'Garden', anchor: 'Stop_Garden', mesh: 'GardenPergola', scene: 'garden' } as const;
const classroom = { label: 'Class', name: 'Classroom', anchor: 'Stop_Classroom', mesh: 'ClassTimetable', scene: 'classroom' } as const;
const schoolYard = { label: 'Yard', name: 'School Yard', anchor: 'Stop_SchoolYard', mesh: 'YardRack', scene: 'yard' } as const;

export const villageStops = {
  'first-numbers-1-1': { label: 'Listen', name: 'Lantern Courtyard', anchor: 'Stop_Listening', mesh: 'Lantern_02', scene: 'listen' },
  'first-numbers-1-2': { label: 'Recognize', name: 'Recognition Bridge', anchor: 'Stop_Recognition', mesh: 'Bridge plank', scene: 'recognize' },
  'first-numbers-1-3': { label: 'Write', name: 'Writing Pavilion', anchor: 'Stop_Writing', mesh: 'Primary curved roof', scene: 'write' },
  'introductions-1-1': school,
  'introductions-1-2': school,
  'introductions-1-3': school,
  'introductions-1-4': school,
  'notice-board-1-1': noticeBoard,
  'notice-board-1-2': noticeBoard,
  'supply-stall-1-1': supplyStall,
  'supply-stall-1-2': { ...supplyStall, scene: 'stock' },
  'weather-pavilion-1-1': weatherPavilion,
  'weather-pavilion-1-2': { ...weatherPavilion, scene: 'rain' },
  'village-gate-1-1': villageGate,
  'village-gate-1-2': { ...villageGate, scene: 'places' },
  'welcome-pavilion-1-1': welcomePavilion,
  'welcome-pavilion-1-2': { ...welcomePavilion, scene: 'guest' },
  'tea-house-1-1': teaHouse,
  'tea-house-1-2': { ...teaHouse, scene: 'meals' },
  'village-station-1-1': villageStation,
  'village-station-1-2': { ...villageStation, scene: 'trips' },
  'market-1-1': market,
  'market-1-2': { ...market, scene: 'shopping' },
  'clinic-1-1': clinic,
  'clinic-1-2': { ...clinic, scene: 'care' },
  'garden-1-1': garden,
  'garden-1-2': { ...garden, scene: 'plans' },
  'classroom-1-1': classroom,
  'classroom-1-2': { ...classroom, scene: 'studies' },
  'school-yard-1-1': schoolYard,
  'school-yard-1-2': { ...schoolYard, scene: 'campus' },
  'workshop-1-1': { label: 'Work', name: 'Workshop', anchor: 'Stop_Workshop', mesh: 'WorkRoster', scene: 'workshop' },
  'festival-kitchen-1-1': { label: 'Cook', name: 'Festival Kitchen', anchor: 'Stop_FestivalKitchen', mesh: 'KitchenMenu', scene: 'kitchen' },
} as const;

export function villageStop(id: string) {
  return Object.hasOwn(villageStops, id) ? villageStops[id as keyof typeof villageStops] : undefined;
}
