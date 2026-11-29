import type { LessonStepView } from '@app/contracts';
import { useState } from 'react';
import { ClockFace } from './lesson-choice.js';
import { SoundButton } from '../sound-button.js';

type Words = NonNullable<LessonStepView['vocabulary']>;

export function WordCards({ words, stepId, inScene = false }: { words: Words; stepId: string; inScene?: boolean }) {
  const authoredStep = stepId.split('/').at(-1)!;
  const [hour, setHour] = useState(1);
  const props: Record<string, string[]> = {
    calendar: ['CalendarLeft', 'CalendarRight'], clock: ['CalendarLeft', 'SchoolClock'],
    two: ['SchoolClock'], bell: ['SchoolBell', 'SchoolClock'], 'name-card': ['Student card'],
    greet: ['Village school roof', 'Student desk'], ask: ['Village school roof', 'Student desk'],
    'ten-age': ['', 'Student card|Student desk'],
    'country-card': ['', 'Student card|Student desk'],
    'afternoon-class': ['SchoolClock', 'SchoolBell'], fields: ['SchoolClock', 'Notice board paper'],
    items: ['BookStock', 'PenStock'], counters: ['BookStock', 'PenStock'], request: ['SupplyCounter', 'BookStock'],
    'size-stock': ['SizeLargeBag|SizeSmallBag', 'SizeLargeCup|SizeSmallCup'],
    'size-pair': ['SizeLargeBag|SizeLargeCup', 'SizeSmallBag|SizeSmallCup'],
    'weather-board': ['ForecastBoard', 'ForecastSlip'], temperature: ['ColdGauge', 'HotGauge'],
    'rain-question': ['RainWeatherSlip', 'RainTodayRain|RainTodaySnow'],
    'rain-fall': ['RainWeatherSlip', 'RainTodayRain|RainTomorrowRain'],
    'rain-snow': ['RainTodayRain|RainTomorrowRain', 'RainTodaySnow|RainTomorrowSnow'],
    'rain-days': ['RainTodayRain|RainTodaySnow', 'RainTomorrowRain|RainTomorrowSnow'],
    'rain-not': ['RainWeatherSlip'],
    'gate-places': ['GateBook', 'GateBasket'], 'gate-markers': ['GateHere', 'GateThere'],
    'gate-question': ['GateHere', 'GateLintel'],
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
    'tea-foods': ['AppleTea|AppleWater', 'BreadTea|BreadWater'],
    'tea-drinks': ['TeaApple|TeaBread', 'WaterApple|WaterBread'],
    'tea-actions': ['AppleTea|AppleWater|BreadTea|BreadWater', 'TeaApple|TeaBread|WaterApple|WaterBread'],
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
    'kitchen-baskets': ['KitchenBuns', 'KitchenDumplings'], 'kitchen-bowl': ['KitchenNoodles'],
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
  return <div className={inScene ? 'scene-words' : undefined}>
    {inScene && stepId === 'two' && <label className="word-clock"><ClockFace hour={hour} />
      <select aria-label="Set the school clock" value={hour} onChange={(event) => setHour(Number(event.target.value))}>
        {[1, 2, 3].map((n) => <option key={n} value={n}>{n} o’clock</option>)}
      </select><span role="status">{hour === 2 ? '两点 · two o’clock' : 'Set it to two'}</span>
    </label>}
    <ul className="word-cards" aria-label="Words">
    {words.map((word, index) => <li key={word.id} data-world-object={inScene ? props[authoredStep]?.[index] : undefined}>
      <strong lang="zh">{word.text}</strong><span lang="zh-Latn">{word.pinyin}</span>
      <span>{word.meaning}</span>
      {word.audioUrl && <SoundButton src={word.audioUrl} label={'Hear ' + word.text} visibleLabel="Listen" slow />}
    </li>)}
  </ul></div>;
}
