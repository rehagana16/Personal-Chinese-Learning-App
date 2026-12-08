import type { Answer, LessonNotice, LessonQuestionView, LessonStepView } from '@app/contracts';
import type { NoticeObject } from '../drills/lesson-choice.js';
import type { ActivitySceneSpec } from './world-registry.js';

export type PropPinKind = 'word' | 'choice' | 'notice' | 'speaker';

export type PropPin = {
  id: string;
  kind: PropPinKind;
  anchorMesh: string;
  meshes: readonly string[];
  badge: string;
  label: string;
  sublabel?: string;
  isZh?: boolean;
  ariaLabel: string;
  selected?: boolean;
  disabled?: boolean;
  choiceId?: string;
  wordId?: string;
  lineId?: string;
  noticeIndex?: number;
};

export const wordStepProps: Readonly<Record<string, readonly string[]>> = {
  calendar: ['CalendarLeft', 'CalendarRight'], clock: ['CalendarLeft', 'SchoolClock'],
  two: ['SchoolClock'], bell: ['SchoolBell', 'SchoolClock'], 'name-card': ['Student card'],
  greet: ['Village school roof', 'Student desk'], ask: ['Village school roof', 'Student desk'],
  'ten-age': ['', 'Student card|Student desk'],
  'country-card': ['', 'Student card|Student desk'],
  'afternoon-class': ['SchoolClock', 'SchoolBell'], fields: ['SchoolClock', 'Notice board paper'],
  items: ['BookStock', 'PenStock'], counters: ['BookStock', 'PenStock'], request: ['SupplyCounter', 'BookStock'],
  'size-stock': ['SizeLargeBag|SizeSmallBag', 'SizeLargeCup|SizeSmallCup'],
  'size-pair': ['SizeLargeBag|SizeLargeCup', 'SizeSmallBag|SizeSmallCup'],
  'weather-board': ['WeatherCanopy', 'Weather desk'], temperature: ['Weather cloud model', 'Weather sun orb'],
  'rain-question': ['RainWeatherSlip', 'RainTodayRain|RainTodaySnow'],
  'rain-fall': ['RainWeatherSlip', 'RainTodayRain|RainTomorrowRain'],
  'rain-snow': ['RainTodayRain|RainTomorrowRain', 'RainTodaySnow|RainTomorrowSnow'],
  'rain-days': ['RainTodayRain|RainTodaySnow', 'RainTomorrowRain|RainTomorrowSnow'],
  'rain-not': ['RainWeatherSlip'],
  'gate-places': ['GateLeftArrow', 'GateRightArrow'], 'gate-markers': ['GateLeftArrow', 'GateRightArrow'],
  'gate-question': ['GateLeftArrow', 'Gate plaque'],
  'place-shops': ['GatePlaceShop', 'GatePlaceRestaurant'],
  'place-cinema': ['GatePlaceCinema', 'GatePlaceBoard'],
  'place-qualities': ['GatePlaceShop', 'GatePlaceRestaurant'],
  'place-very': ['GatePlaceBoard', 'GatePlaceCinema'],
  'place-negate': ['GatePlaceBoard', 'GatePlaceShop'],
  'place-self': ['GatePlaceRestaurant', 'GatePlaceCinema'],
  'welcome-greetings': ['WelcomeVisitor', 'WelcomeHost'], 'welcome-thanks': ['WelcomeVisitor', 'WelcomeHost'],
  'welcome-apology': ['WelcomeVisitor', 'WelcomeHost'],
  'welcome-req-ask': ['GuestNote', 'GuestPhone'],
  'welcome-req-actions': ['GuestPhone', 'GuestNote'],
  'welcome-req-sit': ['GuestHappy', 'GuestNote'],
  'welcome-req-feelings': ['GuestHappy', 'GuestBusy'],
  'welcome-req-degree': ['GuestHappy', 'GuestBusy'],
  'welcome-req-people': ['GuestPhone', 'GuestHappy'],
  'tea-foods': ['TrayAppleTea|TrayAppleWater', 'TrayBreadTea|TrayBreadWater'],
  'tea-drinks': ['TrayAppleTea|TrayBreadTea', 'TrayAppleWater|TrayBreadWater'],
  'tea-actions': ['TrayAppleTea|TrayAppleWater|TrayBreadTea|TrayBreadWater', 'TrayAppleTea|TrayBreadTea|TrayAppleWater|TrayBreadWater'],
  'meals-day': ['MealBreakfast', 'MealLunch'],
  'meals-cook': ['MealDinner', 'MealMenu'],
  'meals-dishes': ['MealLunch', 'MealBreakfast'],
  'meals-taste': ['MealDinner', 'MealMenu'],
  'meals-eat': ['MealBreakfast', 'MealDinner'],
  'meals-family': ['MealLunch', 'MealMenu'],
  'meals-questions': ['MealMenu', 'MealDinner'],
  'garden-hobbies': ['GardenBook', 'GardenMic'], 'garden-likes': ['GardenTV'],
  'plans-movie': ['PlanMovie', 'PlanInvite'],
  'plans-music': ['PlanMusic', 'PlanInvite'],
  'plans-play': ['PlanPlay', 'PlanInvite'],
  'plans-verbs': ['PlanMusic', 'PlanPlay'],
  'plans-day': ['PlanInvite', 'PlanMovie'],
  'plans-both': ['PlanMovie', 'PlanMusic'],
  'plans-go': ['PlanPlay', 'PlanMovie'],
  'plans-suggest': ['PlanMusic', 'PlanInvite'],
  'class-subjects': ['ClassPhrasebook', 'ClassComputer'], 'class-attend': ['ClassBrush'],
  'studies-schools': ['StudyPrimary', 'StudyMiddle'],
  'studies-uni': ['StudyUniversity', 'StudyProfile'],
  'studies-learn': ['StudyMiddle', 'StudyProfile'],
  'studies-chars': ['StudyProfile', 'StudyUniversity'],
  'studies-skills': ['StudyPrimary', 'StudyMiddle'],
  'studies-write': ['StudyUniversity', 'StudyProfile'],
  'studies-be': ['StudyPrimary', 'StudyProfile'],
  'studies-ask': ['StudyMiddle', 'StudyUniversity'],
  'yard-activities': ['YardBook', 'YardSong'], 'yard-after': ['YardSlate'],
  'campus-school': ['CampusRead', 'CampusSchedule'],
  'campus-furniture': ['CampusRead', 'CampusTalk'],
  'campus-inside': ['CampusSchedule', 'CampusRead'],
  'campus-morning': ['CampusSchedule', 'CampusTalk'],
  'campus-day': ['CampusRead', 'CampusSchedule'],
  'campus-after': ['CampusSchedule', 'CampusTalk'],
  'campus-read': ['CampusRead', 'CampusTalk'],
  'campus-ask': ['CampusAsk', 'CampusSchedule'],
  'campus-where': ['CampusRead', 'CampusAsk'],
  'work-places': ['WorkSchool', 'WorkHospital'], 'work-office': ['WorkCompany'],
  'jobs-people': ['JobTeacher', 'JobDoctor'],
  'jobs-shifts': ['JobScheduleBoard', 'JobOffice'],
  'jobs-now': ['JobScheduleBoard', 'JobTeacher'],
  'jobs-daytime': ['JobScheduleBoard', 'JobDoctor'],
  'jobs-hours': ['JobScheduleBoard', 'JobOffice'],
  'jobs-feel': ['JobTeacher', 'JobScheduleBoard'],
  'jobs-love': ['JobTeacher', 'JobDoctor'],
  'jobs-roles': ['JobTeacher', 'JobDoctor'],
  'jobs-company': ['JobOffice', 'JobScheduleBoard'],
  'jobs-busy': ['JobScheduleBoard', 'JobOffice'],
  'kitchen-baskets': ['KitchenBuns', 'KitchenDumplings'], 'kitchen-bowl': ['KitchenNoodles'],
  'feast-family': ['FeastHabitBoard', 'FeastDumplings'],
  'feast-kids': ['FeastBuns', 'FeastNoodles'],
  'feast-years': ['FeastHabitBoard', 'FeastBuns'],
  'feast-next': ['FeastHabitBoard', 'FeastNoodles'],
  'feast-portions': ['FeastDumplings', 'FeastBuns'],
  'feast-praise': ['FeastNoodles', 'FeastHabitBoard'],
  'feast-meal': ['FeastDumplings', 'FeastNoodles'],
  'feast-follow': ['FeastBuns', 'FeastHabitBoard'],
  'feast-buns': ['FeastBuns', 'FeastDumplings'],
  'feast-noodles': ['FeastNoodles', 'FeastHabitBoard'],
  'cal-digits': ['CalScheduleBoard', 'CalEarlyClock'],
  'cal-large': ['CalScheduleBoard', 'CalHalfDial'],
  'cal-order': ['CalScheduleBoard', 'CalHalfDial'],
  'cal-yearmonth': ['CalScheduleBoard', 'CalEarlyClock'],
  'cal-date': ['CalScheduleBoard', 'CalLateLantern'],
  'cal-days': ['CalScheduleBoard', 'CalEarlyClock'],
  'cal-week': ['CalScheduleBoard', 'CalHalfDial'],
  'cal-minutes': ['CalEarlyClock', 'CalLateLantern'],
  'cal-earlylate': ['CalEarlyClock', 'CalLateLantern'],
  'cal-anchors': ['CalEarlyClock', 'CalScheduleBoard'],
  'call-know': ['CallBoyfriend', 'CallGirlfriend'],
  'call-polite': ['SocialGuestBoard', 'CallBoyfriend'],
  'call-phone': ['SocialGuestBoard', 'CallBoyfriend'],
  'call-gender': ['CallGirlfriend', 'CallBoyfriend'],
  'call-friends': ['CallGirlfriend', 'CallKid'],
  'call-plurals1': ['CallBoyfriend', 'CallKid'],
  'call-plurals2': ['CallBoyfriend', 'CallGirlfriend'],
  'call-home': ['SocialGuestBoard', 'CallKid'],
  'call-matter': ['SocialGuestBoard', 'CallGirlfriend'],
  'call-anchors': ['CallBoyfriend', 'SocialGuestBoard'],
  'dir-sides': ['HomeErrandBoard', 'HomeCar'],
  'dir-far': ['HomeErrandBoard', 'HomeComputer'],
  'dir-out': ['HomeErrandBoard', 'HomeCar'],
  'dir-front': ['HomeCar', 'HomeErrandBoard'],
  'dir-car': ['HomeCar', 'HomeTv'],
  'dir-arrive': ['HomeCar', 'HomeComputer'],
  'dir-errand': ['HomeComputer', 'HomeTv'],
  'dir-tech': ['HomeComputer', 'HomeTv'],
  'dir-meet': ['HomeErrandBoard', 'HomeTv'],
  'dir-move': ['HomeCar', 'HomeErrandBoard'],
  'pet-shop': ['PetPickBoard', 'PetClothes'],
  'pet-wear': ['PetClothes', 'PetPickBoard'],
  'pet-counters': ['PetCat', 'PetDog'],
  'pet-animals': ['PetCat', 'PetDog'],
  'pet-it': ['PetCat', 'PetDog'],
  'pet-thisthat': ['PetPickBoard', 'PetClothes'],
  'pet-whichsome': ['PetPickBoard', 'PetCat'],
  'pet-thesethose': ['PetClothes', 'PetDog'],
  'pet-whichfew': ['PetPickBoard', 'PetDog'],
  'pet-anchors': ['PetClothes', 'PetPickBoard'],
  'sense-lang': ['SenseBook', 'SenseNoteBoard'],
  'sense-class': ['SenseBook', 'SenseListen'],
  'sense-know': ['SenseNoteBoard', 'SenseBook'],
  'sense-see': ['SenseBook', 'SenseNoteBoard'],
  'sense-hear': ['SenseListen', 'SenseNoteBoard'],
  'sense-some1': ['SenseBook', 'SenseRest'],
  'sense-some2': ['SenseListen', 'SenseRest'],
  'sense-sleep': ['SenseRest', 'SenseNoteBoard'],
  'sense-listen': ['SenseListen', 'SenseNoteBoard'],
  'sense-rest': ['SenseBook', 'SenseRest'],
  'mock-weather': ['MockExamBoard', 'MockTravel'],
  'mock-rain': ['MockExamBoard', 'MockTravel'],
  'mock-transit': ['MockTravel', 'MockExamBoard'],
  'mock-places': ['MockTravel', 'MockMarket'],
  'mock-market': ['MockMarket', 'MockExamBoard'],
  'mock-uni': ['MockMarket', 'MockStudy'],
  'mock-chinese': ['MockStudy', 'MockExamBoard'],
  'mock-work': ['MockStudy', 'MockExamBoard'],
  'mock-family': ['MockFeast', 'MockExamBoard'],
  'mock-feast': ['MockFeast', 'MockExamBoard'],
  'tr-station': ['HarborSubway', 'HarborTransitBoard'],
  'tr-bus': ['HarborBus', 'HarborTaxi'],
  'tr-airport': ['HarborTransitBoard', 'HarborTaxi'],
  'tr-tickets': ['HarborTransitBoard', 'HarborSubway'],
  'tr-walk': ['HarborTransitBoard', 'HarborBus'],
  'tr-road': ['HarborBus', 'HarborTaxi'],
  'tr-distance': ['HarborSubway', 'HarborTransitBoard'],
  'tr-preps': ['HarborTransitBoard', 'HarborSubway'],
  'tr-left': ['HarborSubway', 'HarborTransitBoard'],
  'tr-right': ['HarborTaxi', 'HarborTransitBoard'],
  'tv-abroad': ['TravelPlane', 'TravelTour'],
  'tv-fly': ['TravelPlane', 'TravelPlanBoard'],
  'tv-hotel': ['TravelHotel', 'TravelPlanBoard'],
  'tv-door': ['TravelHotel', 'TravelPlanBoard'],
  'tv-frontback': ['TravelPlanBoard', 'TravelHotel'],
  'tv-inout': ['TravelHotel', 'TravelTour'],
  'tv-updown': ['TravelHotel', 'TravelPlane'],
  'tv-side': ['TravelPlanBoard', 'TravelTour'],
  'tv-speed': ['TravelPlane', 'TravelPlanBoard'],
  'tv-ready': ['TravelTour', 'TravelPlanBoard'],
  'cf-coffee': ['CafeCoffee', 'CafeDrinkBoard'],
  'cf-teas': ['CafeGreenTea', 'CafeDrinkBoard'],
  'cf-milkmeat': ['CafeMilkTea', 'CafeDrinkBoard'],
  'cf-fish': ['CafeGreenTea', 'CafeDrinkBoard'],
  'cf-serve': ['CafeMilkTea', 'CafeCoffee'],
  'cf-flower': ['CafeDrinkBoard', 'CafeMilkTea'],
  'cf-freq': ['CafeDrinkBoard', 'CafeCoffee'],
  'cf-compare': ['CafeGreenTea', 'CafeCoffee'],
  'cf-together': ['CafeCoffee', 'CafeMilkTea'],
  'cf-timing': ['CafeDrinkBoard', 'CafeGreenTea'],
  'sh-mall': ['ShopColorBoard', 'ShopBag'],
  'sh-redwhite': ['ShopBag', 'ShopPants'],
  'sh-blackgreen': ['ShopWatch', 'ShopPants'],
  'sh-pants': ['ShopPants', 'ShopColorBoard'],
  'sh-bagwatch': ['ShopBag', 'ShopWatch'],
  'sh-longtall': ['ShopPants', 'ShopColorBoard'],
  'sh-heightbad': ['ShopColorBoard', 'ShopBag'],
  'sh-wrongtenk': ['ShopWatch', 'ShopColorBoard'],
  'sh-sodegree': ['ShopPants', 'ShopBag'],
  'sh-likethis': ['ShopColorBoard', 'ShopWatch'],
  'sp-sport': ['SportsScheduleBoard', 'SportsTrack'],
  'sp-jogswim': ['SportsTrack', 'SportsScheduleBoard'],
  'sp-swimball': ['SportsScheduleBoard', 'SportsBasketball'],
  'sp-bballsocc': ['SportsBasketball', 'SportsSoccer'],
  'sp-playverbs': ['SportsBasketball', 'SportsSoccer'],
  'sp-weather': ['SportsScheduleBoard', 'SportsTrack'],
  'sp-movetired': ['SportsTrack', 'SportsScheduleBoard'],
  'sp-startend': ['SportsScheduleBoard', 'SportsSoccer'],
  'sp-freq': ['SportsScheduleBoard', 'SportsBasketball'],
  'sp-weekstand': ['SportsScheduleBoard', 'SportsTrack'],
  'hb-dance': ['HobbyClubBoard', 'HobbyDance'],
  'hb-paint': ['HobbyPaint', 'HobbyBird'],
  'hb-happy': ['HobbyDance', 'HobbyClubBoard'],
  'hb-meaning': ['HobbyClubBoard', 'HobbyPaint'],
  'hb-boring': ['HobbyClubBoard', 'HobbyBird'],
  'hb-childhood': ['HobbyDance', 'HobbyPaint'],
  'hb-fromtime': ['HobbyClubBoard', 'HobbyBird'],
  'hb-aspect': ['HobbyDance', 'HobbyClubBoard'],
  'hb-self': ['HobbyPaint', 'HobbyClubBoard'],
  'hb-maybe': ['HobbyBird', 'HobbyClubBoard'],
  'hl-body': ['HealthCareBoard', 'HealthMedicine'],
  'hl-eyehand': ['HealthCareBoard', 'HealthBasin'],
  'hl-ache': ['HealthMedicine', 'HealthBed'],
  'hl-pharmacy': ['HealthMedicine', 'HealthCareBoard'],
  'hl-washroom': ['HealthBasin', 'HealthCareBoard'],
  'hl-bedroom': ['HealthBed', 'HealthCareBoard'],
  'hl-help': ['HealthCareBoard', 'HealthMedicine'],
  'hl-polite': ['HealthCareBoard', 'HealthBed'],
  'hl-open': ['HealthMedicine', 'HealthBasin'],
  'hl-rise': ['HealthBed', 'HealthCareBoard'],
  'fm-grand': ['FamilyEventBoard', 'FamilyLantern'],
  'fm-couple': ['FamilyCard', 'FamilyEventBoard'],
  'fm-boygirl': ['FamilyCake', 'FamilyCard'],
  'fm-kidbday': ['FamilyEventBoard', 'FamilyCake'],
  'fm-nyname': ['FamilyLantern', 'FamilyCard'],
  'fm-fullname': ['FamilyCard', 'FamilyEventBoard'],
  'fm-intro': ['FamilyCard', 'FamilyEventBoard'],
  'fm-outback': ['FamilyLantern', 'FamilyEventBoard'],
  'fm-return': ['FamilyCake', 'FamilyEventBoard'],
  'sc-high': ['SchoolHallBoard', 'SchoolNotebook'],
  'sc-room': ['SchoolHallBoard', 'SchoolLexicon'],
  'sc-teach': ['SchoolLexicon', 'SchoolNotebook'],
  'sc-vocab': ['SchoolLexicon', 'SchoolExamScroll'],
  'sc-exam': ['SchoolExamScroll', 'SchoolHallBoard'],
  'sc-know': ['SchoolNotebook', 'SchoolHallBoard'],
  'sc-out': ['SchoolHallBoard', 'SchoolLexicon'],
  'sc-enter': ['SchoolHallBoard', 'SchoolNotebook'],
  'sc-over': ['SchoolExamScroll', 'SchoolHallBoard'],
  'ol-web': ['OnlineLaptop', 'OnlineStudyBoard'],
  'ol-memo': ['OnlineStudyBoard', 'OnlineMemo'],
  'ol-why': ['OnlineMemo', 'OnlineLogic'],
  'ol-cause': ['OnlineLogic', 'OnlineStudyBoard'],
  'ol-but': ['OnlineLogic', 'OnlineMemo'],
  'ol-however': ['OnlineLogic', 'OnlineLaptop'],
  'ol-particles': ['OnlineMemo', 'OnlineStudyBoard'],
  'ol-up': ['OnlineLaptop', 'OnlineStudyBoard'],
  'ol-down': ['OnlineMemo', 'OnlineLogic'],
  'm2-transit': ['Hsk2MockTravel', 'Hsk2MockBoard'],
  'm2-travel': ['Hsk2MockTravel', 'Hsk2MockBoard'],
  'm2-cafe': ['Hsk2MockCafe', 'Hsk2MockBoard'],
  'm2-shop': ['Hsk2MockCafe', 'Hsk2MockBoard'],
  'm2-sport1': ['Hsk2MockSports', 'Hsk2MockBoard'],
  'm2-sport2': ['Hsk2MockSports', 'Hsk2MockBoard'],
  'm2-health': ['Hsk2MockBoard', 'Hsk2MockCafe'],
  'm2-family': ['Hsk2MockBoard', 'Hsk2MockTravel'],
  'm2-school': ['Hsk2MockSchool', 'Hsk2MockBoard'],
  'm2-online': ['Hsk2MockSchool', 'Hsk2MockBoard'],
  'er-office': ['CitadelErrandsBoard', 'CitadelLedger'],
  'er-method': ['CitadelLedger', 'CitadelErrandsBoard'],
  'er-move': ['CitadelBoxes', 'CitadelErrandsBoard'],
  'er-clean': ['CitadelBroom', 'CitadelErrandsBoard'],
  'er-quiet': ['CitadelBroom', 'CitadelBoxes'],
  'er-lift': ['CitadelErrandsBoard', 'CitadelBoxes'],
  'er-lost': ['CitadelLedger', 'CitadelErrandsBoard'],
  'er-service': ['CitadelErrandsBoard', 'CitadelBroom'],
  'er-must': ['CitadelErrandsBoard', 'CitadelLedger'],
  'er-babei': ['CitadelBoxes', 'CitadelBroom'],
  'pr-aunt': ['ProfileDeskBoard', 'ProfilePassport'],
  'pr-spouse': ['ProfilePassport', 'ProfileDeskBoard'],
  'pr-marry': ['ProfilePassport', 'ProfileCard'],
  'pr-age': ['ProfileDeskBoard', 'ProfileLeaveSlip'],
  'pr-build': ['ProfileCard', 'ProfileDeskBoard'],
  'pr-passport': ['ProfileDeskBoard', 'ProfilePassport'],
  'pr-card': ['ProfileCard', 'ProfileDeskBoard'],
  'pr-borrow': ['ProfileCard', 'ProfileLeaveSlip'],
  'pr-leave': ['ProfilePassport', 'ProfileLeaveSlip'],
  'pr-meet': ['ProfileDeskBoard', 'ProfileCard'],
  'of-manager': ['OfficeTowerBoard', 'OfficeGavel'],
  'of-workday': ['OfficeGavel', 'OfficeTowerBoard'],
  'of-attend': ['OfficeGavel', 'OfficeRoster'],
  'of-check': ['OfficeRoster', 'OfficeTowerBoard'],
  'of-decide': ['OfficeTowerBoard', 'OfficeStamp'],
  'of-roster': ['OfficeRoster', 'OfficeTowerBoard'],
  'of-clear': ['OfficeTowerBoard', 'OfficeRoster'],
  'of-effort': ['OfficeGavel', 'OfficeStamp'],
  'of-prompt': ['OfficeStamp', 'OfficeTowerBoard'],
  'of-dispatch': ['OfficeStamp', 'OfficeRoster'],
  'cr-email': ['CareerWorkBoard', 'CareerInbox'],
  'cr-letter': ['CareerInbox', 'CareerLetter'],
  'cr-web': ['CareerLetter', 'CareerWebsite'],
  'cr-power': ['CareerWebsite', 'CareerWorkBoard'],
  'cr-need': ['CareerWorkBoard', 'CareerInbox'],
  'cr-done': ['CareerLetter', 'CareerWorkBoard'],
  'cr-method': ['CareerWebsite', 'CareerWorkBoard'],
  'cr-topic': ['CareerWorkBoard', 'CareerLetter'],
  'cr-main': ['CareerInbox', 'CareerWebsite'],
  'cr-note': ['CareerWorkBoard', 'CareerWebsite'],
  'rp-plan': ['ReportPlanBoard', 'ReportCompass'],
  'rp-keep': ['ReportCompass', 'ReportStairs'],
  'rp-level': ['ReportStairs', 'ReportPlanBoard'],
  'rp-grow': ['ReportCompass', 'ReportPlanBoard'],
  'rp-shift': ['ReportPlanBoard', 'ReportStairs'],
  'rp-link': ['ReportPlanBoard', 'ReportCompass'],
  'rp-watch': ['ReportPlanBoard', 'ReportCalendar'],
  'rp-view': ['ReportCompass', 'ReportPlanBoard'],
  'rp-leave': ['ReportPlanBoard', 'ReportCalendar'],
  'rp-holiday': ['ReportCalendar', 'ReportPlanBoard'],
  'dn-menu': ['DiningHallBoard', 'DiningNoodles'],
  'dn-host': ['DiningHallBoard', 'DiningCake'],
  'dn-hungry': ['DiningCake', 'DiningNoodles'],
  'dn-full': ['DiningDrinks', 'DiningHallBoard'],
  'dn-taste': ['DiningCake', 'DiningHallBoard'],
  'dn-fresh': ['DiningDrinks', 'DiningCake'],
  'dn-food': ['DiningCake', 'DiningNoodles'],
  'dn-drink': ['DiningDrinks', 'DiningHallBoard'],
  'dn-bowl': ['DiningNoodles', 'DiningHallBoard'],
  'dn-plate': ['DiningCake', 'DiningNoodles'],
  'wd-fruit': ['MarketFruit', 'MarketLedgerBoard'],
  'wd-ice': ['MarketBeer', 'MarketFruit'],
  'wd-beer': ['MarketBeer', 'MarketLedgerBoard'],
  'wd-weight': ['MarketBeer', 'MarketFruit'],
  'wd-bank': ['MarketFruit', 'MarketLedgerBoard'],
  'wd-cards': ['MarketLedgerBoard', 'MarketCoat'],
  'wd-total': ['MarketLedgerBoard', 'MarketFruit'],
  'wd-dime': ['MarketLedgerBoard', 'MarketBeer'],
  'wd-top': ['MarketCoat', 'MarketLedgerBoard'],
  'wd-coat': ['MarketCoat', 'MarketLedgerBoard'],
  'gf-shorts': ['GiftShorts', 'GiftBoutiqueBoard'],
  'gf-shoes': ['GiftShoes', 'GiftBoutiqueBoard'],
  'gf-rain': ['GiftUmbrella', 'GiftBoutiqueBoard'],
  'gf-color': ['GiftShorts', 'GiftUmbrella'],
  'gf-fit': ['GiftBoutiqueBoard', 'GiftShoes'],
  'gf-try': ['GiftShoes', 'GiftBoutiqueBoard'],
  'gf-same': ['GiftBoutiqueBoard', 'GiftShorts'],
  'gf-diff': ['GiftBoutiqueBoard', 'GiftUmbrella'],
  'gf-kind': ['GiftBoutiqueBoard', 'GiftShoes'],
  'gf-other': ['GiftUmbrella', 'GiftShorts'],
  'rl-train': ['RailTrain', 'RailStationBoard'],
  'rl-depart': ['RailTrain', 'RailStationBoard'],
  'rl-delay': ['RailStationBoard', 'RailTrain'],
  'rl-pickup': ['RailCar', 'RailStationBoard'],
  'rl-bags': ['RailCar', 'RailTrain'],
  'rl-car': ['RailCar', 'RailStationBoard'],
  'rl-driver': ['RailCar', 'RailBike'],
  'rl-bike': ['RailBike', 'RailStationBoard'],
  'rl-road': ['RailStationBoard', 'RailCar'],
  'rl-signal': ['RailStationBoard', 'RailBike'],
  'cp-ew': ['CompassMap', 'CompassStreet'],
  'cp-sn': ['CompassMap', 'CompassGuideBoard'],
  'cp-ne': ['CompassMap', 'CompassStreet'],
  'cp-nw': ['CompassStreet', 'CompassMap'],
  'cp-ewf': ['CompassGuideBoard', 'CompassMap'],
  'cp-snf': ['CompassGuideBoard', 'CompassStreet'],
  'cp-map': ['CompassMap', 'CompassHotel'],
  'cp-guest': ['CompassHotel', 'CompassGuideBoard'],
  'cp-street': ['CompassStreet', 'CompassGuideBoard'],
  'cp-road': ['CompassStreet', 'CompassHotel'],
  'cl-cold': ['ClinicCareBoard', 'ClinicWardCot'],
  'cl-admit': ['ClinicCareBoard', 'ClinicWardCot'],
  'cl-fit': ['ClinicWorkout', 'ClinicCareBoard'],
  'cl-care': ['ClinicWorkout', 'ClinicWardCot'],
  'cl-slim': ['ClinicCareBoard', 'ClinicWorkout'],
  'cl-face': ['ClinicHygiene', 'ClinicCareBoard'],
  'cl-ear': ['ClinicHygiene', 'ClinicCareBoard'],
  'cl-hair': ['ClinicHygiene', 'ClinicWorkout'],
  'cl-bath': ['ClinicWorkout', 'ClinicHygiene'],
  'cl-brush': ['ClinicHygiene', 'ClinicCareBoard'],
  'hm-house': ['HomeResidenceBoard', 'HomeAirCon'],
  'hm-bath': ['HomeWasher', 'HomeResidenceBoard'],
  'hm-light': ['HomeResidenceBoard', 'HomeFridge'],
  'hm-ac': ['HomeResidenceBoard', 'HomeAirCon'],
  'hm-fridge': ['HomeFridge', 'HomeWasher'],
  'hm-sofa': ['HomeAirCon', 'HomeResidenceBoard'],
  'hm-close': ['HomeWasher', 'HomeResidenceBoard'],
  'hm-place': ['HomeFridge', 'HomeResidenceBoard'],
  'hm-life': ['HomeResidenceBoard', 'HomeAirCon'],
  'hm-week': ['HomeResidenceBoard', 'HomeFridge'],
  'sn-four': ['NatureSeasonsBoard', 'NatureSpring'],
  'sn-spring': ['NatureSeasonsBoard', 'NatureSpring'],
  'sn-autumn': ['NatureSea', 'NatureAutumn'],
  'sn-cool': ['NatureSeasonsBoard', 'NatureAutumn'],
  'sn-wind': ['NatureSea', 'NatureSeasonsBoard'],
  'sn-sky': ['NatureSeasonsBoard', 'NatureSpring'],
  'sn-climb': ['NatureAutumn', 'NatureSeasonsBoard'],
  'sn-water': ['NatureSea', 'NatureSeasonsBoard'],
  'sn-flora': ['NatureSpring', 'NatureAutumn'],
  'sn-bloom': ['NatureSpring', 'NatureSeasonsBoard'],
  'zo-animal': ['ZooReserveBoard', 'ZooPanda'],
  'zo-panda': ['ZooPanda', 'ZooHerd'],
  'zo-herd': ['ZooHerd', 'ZooReserveBoard'],
  'zo-cute': ['ZooHerd', 'ZooPanda'],
  'zo-park': ['ZooReserveBoard', 'ZooPark'],
  'zo-garden': ['ZooPark', 'ZooReserveBoard'],
  'zo-env': ['ZooPark', 'ZooReserveBoard'],
  'zo-nation': ['ZooReserveBoard', 'ZooPark'],
  'zo-world': ['ZooReserveBoard', 'ZooPanda'],
  'zo-fame': ['ZooReserveBoard', 'ZooPark'],
  'ar-gym': ['ArenaMatchBoard', 'ArenaTennis'],
  'ar-meet': ['ArenaMatchBoard', 'ArenaJump'],
  'ar-court': ['ArenaTennis', 'ArenaBadminton'],
  'ar-racket': ['ArenaTennis', 'ArenaBadminton'],
  'ar-score': ['ArenaJump', 'ArenaMatchBoard'],
  'ar-grade': ['ArenaJump', 'ArenaMatchBoard'],
  'ar-game': ['ArenaMatchBoard', 'ArenaJump'],
  'ar-drill': ['ArenaTennis', 'ArenaBadminton'],
  'ar-add': ['ArenaMatchBoard', 'ArenaJump'],
  'ar-grow': ['ArenaMatchBoard', 'ArenaTennis'],
  'at-music': ['ArtsConcert', 'ArtsStageBoard'],
  'at-gala': ['ArtsConcert', 'ArtsStageBoard'],
  'at-fame': ['ArtsCamera', 'ArtsNews'],
  'at-news': ['ArtsNews', 'ArtsStageBoard'],
  'at-culture': ['ArtsNews', 'ArtsStageBoard'],
  'at-sound': ['ArtsNews', 'ArtsConcert'],
  'at-audio': ['ArtsConcert', 'ArtsStageBoard'],
  'at-cam': ['ArtsCamera', 'ArtsStageBoard'],
  'at-snap': ['ArtsCamera', 'ArtsStageBoard'],
  'at-sheet': ['ArtsCamera', 'ArtsNews'],
  'cm-yard': ['AcademyHallBoard', 'AcademyEbook'],
  'cm-grade': ['AcademyHallBoard', 'AcademyNotes'],
  'cm-term': ['AcademyHallBoard', 'AcademyHomework'],
  'cm-abroad': ['AcademyHallBoard', 'AcademyEbook'],
  'cm-lib': ['AcademyHallBoard', 'AcademyEbook'],
  'cm-board': ['AcademyHallBoard', 'AcademyNotes'],
  'cm-ebook': ['AcademyHomework', 'AcademyEbook'],
  'cm-notes': ['AcademyNotes', 'AcademyHallBoard'],
  'cm-paper': ['AcademyNotes', 'AcademyHomework'],
  'cm-hw': ['AcademyHomework', 'AcademyHallBoard'],
  'st-lang': ['StudySeminarBoard', 'StudyDict'],
  'st-math': ['StudyMath', 'StudyReview'],
  'st-sent': ['StudyReview', 'StudySeminarBoard'],
  'st-para': ['StudyReview', 'StudyDict'],
  'st-dict': ['StudyDict', 'StudySeminarBoard'],
  'st-rev': ['StudyReview', 'StudySeminarBoard'],
  'st-mem': ['StudySeminarBoard', 'StudyReview'],
  'st-wise': ['StudyMath', 'StudySeminarBoard'],
  'st-hard': ['StudyMath', 'StudySeminarBoard'],
  'st-use': ['StudyDict', 'StudyMath'],
  'us-often': ['UsageCommon', 'UsageAdviceBoard'],
  'us-common': ['UsageCommon', 'UsageAdviceBoard'],
  'us-general': ['UsageAdviceBoard', 'UsageAlmost'],
  'us-close': ['UsageAlmost', 'UsageAdviceBoard'],
  'us-degree': ['UsageAlmost', 'UsageAdviceBoard'],
  'us-extreme': ['UsageAlmost', 'UsageMust'],
  'us-should': ['UsageAdviceBoard', 'UsageMust'],
  'us-must': ['UsageMust', 'UsageAdviceBoard'],
  'us-ok': ['UsageMust', 'UsageAdviceBoard'],
  'us-best': ['UsageAdviceBoard', 'UsageMust'],
  'fl-heart': ['FeelingsHallBoard', 'FeelingsLantern'],
  'fl-joy': ['FeelingsLantern', 'FeelingsHallBoard'],
  'fl-warm': ['FeelingsLantern', 'FeelingsHallBoard'],
  'fl-will': ['FeelingsHallBoard', 'FeelingsLantern'],
  'fl-worry': ['FeelingsCloud', 'FeelingsHallBoard'],
  'fl-fear': ['FeelingsCloud', 'FeelingsHallBoard'],
  'fl-scared': ['FeelingsCloud', 'FeelingsMask'],
  'fl-sad': ['FeelingsMask', 'FeelingsHallBoard'],
  'fl-harsh': ['FeelingsMask', 'FeelingsHallBoard'],
  'fl-odd': ['FeelingsHallBoard', 'FeelingsMask'],
  'fw-adult': ['FellowshipTableBoard', 'FellowshipArch'],
  'fw-youth': ['FellowshipTableBoard', 'FellowshipDrum'],
  'fw-kin': ['FellowshipTableBoard', 'FellowshipTea'],
  'fw-born': ['FellowshipArch', 'FellowshipTableBoard'],
  'fw-origin': ['FellowshipArch', 'FellowshipTableBoard'],
  'fw-welcome': ['FellowshipDrum', 'FellowshipTableBoard'],
  'fw-chat': ['FellowshipTea', 'FellowshipTableBoard'],
  'fw-near': ['FellowshipTea', 'FellowshipArch'],
  'fw-meet': ['FellowshipArch', 'FellowshipTableBoard'],
  'fw-fest': ['FellowshipArch', 'FellowshipDrum'],
  'tm-fest': ['TimeCalendar', 'TimeHallBoard'],
  'tm-days': ['TimeCalendar', 'TimeHallBoard'],
  'tm-years': ['TimeHallBoard', 'TimeCalendar'],
  'tm-span': ['TimeHallBoard', 'TimeSundial'],
  'tm-recent': ['TimeHallBoard', 'TimeHourglass'],
  'tm-later': ['TimeHallBoard', 'TimeHourglass'],
  'tm-just': ['TimeHourglass', 'TimeHallBoard'],
  'tm-clock': ['TimeHourglass', 'TimeSundial'],
  'tm-long': ['TimeSundial', 'TimeHallBoard'],
  'tm-always': ['TimeSundial', 'TimeHallBoard'],
  'sq-order': ['SeqStepping', 'SeqRangeBoard'],
  'sq-again': ['SeqStepping', 'SeqRangeBoard'],
  'sq-final': ['SeqRangeBoard', 'SeqStepping'],
  'sq-end': ['SeqRangeBoard', 'SeqStepping'],
  'sq-always': ['SeqRangeBoard', 'SeqDivider'],
  'sq-side': ['SeqRangeBoard', 'SeqDivider'],
  'sq-range': ['SeqRuler', 'SeqRangeBoard'],
  'sq-mid': ['SeqRuler', 'SeqDivider'],
  'sq-split': ['SeqDivider', 'SeqRangeBoard'],
  'lg-if': ['LogicBridge', 'LogicConnectBoard'],
  'lg-only': ['LogicBridge', 'LogicConnectBoard'],
  'lg-just': ['LogicConnectBoard', 'LogicBridge'],
  'lg-both': ['LogicPrism', 'LogicConnectBoard'],
  'lg-but': ['LogicConnectBoard', 'LogicPrism'],
  'lg-or': ['LogicFork', 'LogicConnectBoard'],
  'lg-ex': ['LogicFork', 'LogicConnectBoard'],
  'lg-for': ['LogicConnectBoard', 'LogicBridge'],
  'ds-seem': ['DiscMirror', 'DiscViewBoard'],
  'ds-think': ['DiscViewBoard', 'DiscMirror'],
  'ds-fact': ['DiscScroll', 'DiscViewBoard'],
  'ds-hear': ['DiscScroll', 'DiscViewBoard'],
  'ds-turn': ['DiscVessel', 'DiscViewBoard'],
  'ds-bear': ['DiscVessel', 'DiscViewBoard'],
  'ds-miss': ['DiscVessel', 'DiscMirror'],
  'ds-many': ['DiscViewBoard', 'DiscVessel'],
  'm3-office': ['Hsk3MockCitadel', 'Hsk3MockBoard'],
  'm3-rail': ['Hsk3MockNature', 'Hsk3MockCitadel'],
  'm3-health': ['Hsk3MockCitadel', 'Hsk3MockNature'],
  'm3-nature': ['Hsk3MockNature', 'Hsk3MockBoard'],
  'm3-arena': ['Hsk3MockArena', 'Hsk3MockBoard'],
  'm3-study': ['Hsk3MockAcademy', 'Hsk3MockBoard'],
  'm3-feel': ['Hsk3MockAcademy', 'Hsk3MockArena'],
  'm3-fest': ['Hsk3MockBoard', 'Hsk3MockArena'],
  'm3-logic1': ['Hsk3MockBoard', 'Hsk3MockCitadel'],
  'm3-logic2': ['Hsk3MockBoard', 'Hsk3MockAcademy'],
  'clinic-visit': ['ClinicDoctor', 'ClinicBed'], 'clinic-illness': ['ClinicWater'],
  'care-ill': ['CareCard', 'CareDoctor'],
  'care-comfort': ['CareCard', 'CareSleep'],
  'care-advice': ['CareWater', 'CareCard'],
  'care-sleep': ['CareSleep', 'CareCard'],
  'care-evening': ['CareSleep', 'CareDoctor'],
  'care-drink': ['CareWater', 'CareCard'],
  'care-move': ['CareDoctor', 'CareCard'],
  'care-people': ['CareCard', 'CareWater'],
  'market-groceries': ['MarketMilk', 'MarketBread'], 'market-cup': ['MarketCup', 'MarketPrice3'],
  'market-amounts': ['MarketPrice5', 'MarketPrice8'],
  'shop-goods': ['ShopClothes', 'ShopFruit'],
  'shop-phone': ['ShopPhone', 'ShopTag'],
  'shop-stock': ['ShopClothes', 'ShopTag'],
  'shop-value': ['ShopPhone', 'ShopFruit'],
  'shop-too': ['ShopPhone', 'ShopTag'],
  'shop-degree': ['ShopFruit', 'ShopClothes'],
  'shop-intent': ['ShopFruit', 'ShopTag'],
  'shop-ask': ['ShopTag', 'ShopClothes'],
  'station-vehicles': ['StationTrain', 'StationPlane'], 'station-taxi': ['StationTaxi'],
  'station-early': ['StationClock1', 'StationClock2'], 'station-late': ['StationClock3', 'StationTicket'],
  'trips-move': ['TripHospital', 'TripHome'],
  'trips-come': ['TripSchool', 'TripBoard'],
  'trips-drive': ['TripHome', 'TripBoard'],
  'trips-people': ['TripSchool', 'TripHospital'],
  'trips-she': ['TripBoard', 'TripHome'],
  'trips-places': ['TripSchool', 'TripHospital'],
  'trips-rides': ['TripHospital', 'TripBoard'],
};

export function splitMeshes(spec?: string): string[] {
  if (!spec) return [];
  return spec.split('|').map((s) => s.trim()).filter(Boolean);
}

export function wordMeshSpec(stepId: string, index: number): string | undefined {
  const authoredStep = stepId.split('/').at(-1)!;
  const spec = wordStepProps[authoredStep]?.[index];
  return spec && spec.trim().length > 0 ? spec : undefined;
}

export function resolveSceneChoiceMesh(
  sceneKey: string,
  choiceId: string,
  choices: readonly { id: string }[],
  choiceMeshes?: Readonly<Record<string, string>>,
): string | undefined {
  const explicit = choiceMeshes?.[choiceId];
  if (explicit) return explicit;
  if (sceneKey === 'listen') {
    const idx = ['n1', 'n2', 'n3'].indexOf(choiceId);
    if (idx !== -1) return `Lantern_0${idx + 1}`;
  }
  const infer = (choice: string): string | undefined => {
    if (sceneKey === 'notice') {
      if (choice.startsWith('today-')) return 'CalendarLeft';
      if (choice.startsWith('tomorrow-')) return 'CalendarRight';
    }
    if (sceneKey === 'stall') {
      if (/Books?$/.test(choice)) return 'BookStock';
      if (/Pens?$/.test(choice)) return 'PenStock';
    }
    return undefined;
  };
  const mesh = infer(choiceId);
  return mesh && choices.filter((c) => infer(c.id) === mesh).length === 1 ? mesh : undefined;
}

function appendNoticePins(
  pins: PropPin[],
  usedAnchors: Set<string>,
  notice: LessonNotice | undefined,
  messageObject: NoticeObject | undefined,
  idPrefix: string,
): void {
  if (!notice || !messageObject) return;
  if ('cards' in messageObject) {
    const lines = notice.detail.split('\n');
    messageObject.cards.forEach((mesh, idx) => {
      if (idx >= lines.length || usedAnchors.has(mesh)) return;
      usedAnchors.add(mesh);
      pins.push({
        id: `${idPrefix}-card-${idx}`,
        kind: 'notice',
        anchorMesh: mesh,
        meshes: [mesh],
        badge: String(idx + 1),
        label: `Card ${idx + 1}`,
        ariaLabel: `Inspect student card ${idx + 1} in scene`,
        noticeIndex: idx,
      });
    });
    return;
  }
  const meshes = splitMeshes(messageObject.mesh);
  const anchor = meshes.find((m) => !usedAnchors.has(m)) ?? meshes[0];
  if (!anchor || usedAnchors.has(anchor)) return;
  usedAnchors.add(anchor);
  pins.push({
    id: `${idPrefix}-notice`,
    kind: 'notice',
    anchorMesh: anchor,
    meshes,
    badge: '📋',
    label: messageObject.label,
    ariaLabel: `${messageObject.label} in scene`,
  });
}

export function buildQuestionPropPins(args: {
  question: LessonQuestionView;
  activity: ActivitySceneSpec | undefined;
  messageObject: NoticeObject | undefined;
  answer: Answer | null;
  disabled: boolean;
}): PropPin[] {
  const { question, activity, messageObject, answer, disabled } = args;
  const sceneKey = activity?.sceneKey ?? 'practice';
  const pins: PropPin[] = [];
  const usedAnchors = new Set<string>();

  if (question.presentation !== 'write-character') {
    for (const choice of question.choices) {
      const spec = resolveSceneChoiceMesh(sceneKey, choice.id, question.choices, activity?.choiceMeshes);
      const meshes = splitMeshes(spec);
      const anchor = meshes.find((m) => !usedAnchors.has(m)) ?? meshes[0];
      if (!anchor || usedAnchors.has(anchor)) continue;
      usedAnchors.add(anchor);
      const selected = answer?.kind === 'choice' && answer.choiceId === choice.id;
      const display = choice.glyph ?? (choice.quantity ? String(choice.quantity) : choice.label);
      pins.push({
        id: `choice-${choice.id}`,
        kind: 'choice',
        anchorMesh: anchor,
        meshes,
        badge: selected ? '✓' : '◎',
        label: display,
        isZh: Boolean(choice.glyph),
        ariaLabel: `Choose ${choice.label} in scene`,
        selected,
        disabled,
        choiceId: choice.id,
      });
    }
  }

  appendNoticePins(pins, usedAnchors, question.notice, messageObject, 'q');
  return pins;
}

export function buildLessonPropPins(args: {
  step: LessonStepView | null;
  question: LessonQuestionView | null;
  activity: ActivitySceneSpec | undefined;
  messageObject: NoticeObject | undefined;
  schoolDesk: boolean;
  answer: Answer | null;
  questionDisabled: boolean;
}): PropPin[] {
  const { step, question, activity, messageObject, schoolDesk, answer, questionDisabled } = args;
  const pins: PropPin[] = [];
  const usedAnchors = new Set<string>();

  if (step) {
    if (step.vocabulary?.length) {
      step.vocabulary.forEach((word, index) => {
        const meshes = splitMeshes(wordMeshSpec(step.id, index));
        if (!meshes.length) return;
        const anchor = meshes.find((m) => !usedAnchors.has(m)) ?? meshes[0]!;
        const existing = pins.find((p) => p.kind === 'word' && p.anchorMesh === anchor);
        if (existing) {
          existing.label = `${existing.label} · ${word.text}`;
          existing.sublabel = undefined;
          existing.ariaLabel = `Hear ${existing.label} in scene`;
          return;
        }
        usedAnchors.add(anchor);
        pins.push({
          id: `word-${word.id}`,
          kind: 'word',
          anchorMesh: anchor,
          meshes,
          badge: word.audioUrl ? '♪' : '字',
          label: word.text,
          sublabel: word.pinyin,
          isZh: true,
          ariaLabel: word.audioUrl ? `Hear ${word.text} (${word.meaning}) in scene` : `Focus ${word.text} in scene`,
          wordId: word.id,
        });
      });
    }

    if (step.lines?.length && activity?.speakers) {
      step.lines.forEach((line, index) => {
        const meshes = splitMeshes(activity.speakers?.[line.id]);
        const anchor = meshes.find((m) => !usedAnchors.has(m)) ?? meshes[0];
        if (!anchor || usedAnchors.has(anchor)) return;
        usedAnchors.add(anchor);
        pins.push({
          id: `line-${line.id}`,
          kind: 'speaker',
          anchorMesh: anchor,
          meshes,
          badge: '♪',
          label: `Line ${index + 1}`,
          ariaLabel: `Play speaker line ${index + 1} in scene`,
          lineId: line.id,
        });
      });
    }

    if (step.reading && schoolDesk) {
      const meshes = splitMeshes('Student card|Student desk');
      const anchor = meshes.find((m) => !usedAnchors.has(m)) ?? meshes[0];
      if (anchor && !usedAnchors.has(anchor)) {
        usedAnchors.add(anchor);
        pins.push({
          id: 'step-student-card',
          kind: 'notice',
          anchorMesh: anchor,
          meshes,
          badge: '📋',
          label: 'Student card',
          ariaLabel: 'Inspect student card in scene',
        });
      }
    }

    appendNoticePins(pins, usedAnchors, step.notice, messageObject, 'step');
  }

  if (question) {
    const qPins = buildQuestionPropPins({
      question,
      activity,
      messageObject,
      answer,
      disabled: questionDisabled,
    });
    for (const pin of qPins) {
      if (!usedAnchors.has(pin.anchorMesh)) {
        usedAnchors.add(pin.anchorMesh);
        pins.push(pin);
      }
    }
  }

  return pins;
}

export function collectPinMeshes(pins: readonly PropPin[], extra?: readonly (string | undefined)[]): Set<string> {
  const result = new Set<string>();
  for (const pin of pins) {
    for (const mesh of pin.meshes) result.add(mesh);
  }
  if (extra) {
    for (const item of extra) {
      for (const mesh of splitMeshes(item)) result.add(mesh);
    }
  }
  return result;
}

export function matchesMesh(spec: string | undefined, meshName: string | null): boolean {
  if (!spec || !meshName) return false;
  return splitMeshes(spec).includes(meshName);
}
