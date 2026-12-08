import { introductionReviewAtoms, introductions, introductionsV2 } from './introductions.js';
import { ageReviewAtoms, schoolAge } from './school-age.js';
import { countryReviewAtoms, schoolCountry } from './school-country.js';
import { familyReviewAtoms, schoolFamily } from './school-family.js';
import { noticeBoard, noticeBoardV2, noticeReviewAtoms } from './notice-board.js';
import { classLocation, classLocationReviewAtoms } from './class-location.js';
import { pilotChapter, type LessonDefinition, type LessonQuestionDefinition } from './pilot.js';
import { sizeReviewAtoms, stallSizes } from './stall-sizes.js';
import { supplyStall, supplyReviewAtoms } from './supply-stall.js';
import { weatherPavilion, weatherReviewAtoms } from './weather-pavilion.js';
import { rainReviewAtoms, weatherRain } from './weather-rain.js';
import { gateReviewAtoms, villageGate } from './village-gate.js';
import { gatePlaces, gatePlacesReviewAtoms } from './gate-places.js';
import { welcomePavilion, welcomeReviewAtoms } from './welcome-pavilion.js';
import { welcomeRequests, welcomeRequestsReviewAtoms } from './welcome-requests.js';
import { teaHouse, teaReviewAtoms } from './tea-house.js';
import { teaMeals, teaMealsReviewAtoms } from './tea-meals.js';
import { stationReviewAtoms, villageStation } from './village-station.js';
import { stationTrips, stationTripsReviewAtoms } from './station-trips.js';
import { market, marketReviewAtoms } from './market.js';
import { marketShopping, marketShoppingReviewAtoms } from './market-shopping.js';
import { garden, gardenReviewAtoms } from './garden.js';
import { gardenPlans, gardenPlansReviewAtoms } from './garden-plans.js';
import { clinic, clinicReviewAtoms } from './clinic.js';
import { clinicCare, clinicCareReviewAtoms } from './clinic-care.js';
import { classroom, classroomReviewAtoms } from './classroom.js';
import { classStudies, classStudiesReviewAtoms } from './class-studies.js';
import { schoolYard, schoolYardReviewAtoms } from './school-yard.js';
import { yardCampus, yardCampusReviewAtoms } from './yard-campus.js';
import { workshop, workshopReviewAtoms } from './workshop.js';
import { workJobs, workJobsReviewAtoms } from './work-jobs.js';
import { festivalKitchen, kitchenReviewAtoms } from './festival-kitchen.js';
import { kitchenFeast, kitchenFeastReviewAtoms } from './kitchen-feast.js';
import { calendarTime, calendarTimeReviewAtoms } from './calendar-time.js';
import { socialCalls, socialCallsReviewAtoms } from './social-calls.js';
import { homeDirections, homeDirectionsReviewAtoms } from './home-directions.js';
import { shopPets, shopPetsReviewAtoms } from './shop-pets.js';
import { studySenses, studySensesReviewAtoms } from './study-senses.js';
import { hsk1Mock, hsk1MockReviewAtoms } from './hsk1-mock.js';
import { hsk2Transit, hsk2TransitReviewAtoms } from './hsk2-transit.js';
import { hsk2Travel, hsk2TravelReviewAtoms } from './hsk2-travel.js';
import { hsk2Cafe, hsk2CafeReviewAtoms } from './hsk2-cafe.js';
import { hsk2Shop, hsk2ShopReviewAtoms } from './hsk2-shop.js';
import { hsk2Sports, hsk2SportsReviewAtoms } from './hsk2-sports.js';
import { hsk2Hobby, hsk2HobbyReviewAtoms } from './hsk2-hobby.js';
import { hsk2Health, hsk2HealthReviewAtoms } from './hsk2-health.js';
import { hsk2Family, hsk2FamilyReviewAtoms } from './hsk2-family.js';
import { hsk2School, hsk2SchoolReviewAtoms } from './hsk2-school.js';
import { hsk2Online, hsk2OnlineReviewAtoms } from './hsk2-online.js';
import { hsk2Mock, hsk2MockReviewAtoms } from './hsk2-mock.js';
import { hsk3Errands, hsk3ErrandsReviewAtoms } from './hsk3-errands.js';
import { hsk3Profiles, hsk3ProfilesReviewAtoms } from './hsk3-profiles.js';
import { hsk3Office, hsk3OfficeReviewAtoms } from './hsk3-office.js';
import { hsk3Career, hsk3CareerReviewAtoms } from './hsk3-career.js';
import { hsk3Reports, hsk3ReportsReviewAtoms } from './hsk3-reports.js';
import { hsk3Dining, hsk3DiningReviewAtoms } from './hsk3-dining.js';
import { hsk3Wardrobe, hsk3WardrobeReviewAtoms } from './hsk3-wardrobe.js';
import { hsk3Gifts, hsk3GiftsReviewAtoms } from './hsk3-gifts.js';
import { hsk3Rail, hsk3RailReviewAtoms } from './hsk3-rail.js';
import { hsk3Compass, hsk3CompassReviewAtoms } from './hsk3-compass.js';
import { hsk3Clinic, hsk3ClinicReviewAtoms } from './hsk3-clinic.js';
import { hsk3Home, hsk3HomeReviewAtoms } from './hsk3-home.js';
import { hsk3Seasons, hsk3SeasonsReviewAtoms } from './hsk3-seasons.js';
import { hsk3Zoo, hsk3ZooReviewAtoms } from './hsk3-zoo.js';
import { hsk3Arena, hsk3ArenaReviewAtoms } from './hsk3-arena.js';
import { hsk3Arts, hsk3ArtsReviewAtoms } from './hsk3-arts.js';
import { hsk3Campus, hsk3CampusReviewAtoms } from './hsk3-campus.js';
import { hsk3Study, hsk3StudyReviewAtoms } from './hsk3-study.js';
import { hsk3Usage, hsk3UsageReviewAtoms } from './hsk3-usage.js';
import { hsk3Feelings, hsk3FeelingsReviewAtoms } from './hsk3-feelings.js';
import { hsk3Fellowship, hsk3FellowshipReviewAtoms } from './hsk3-fellowship.js';
import { hsk3Time, hsk3TimeReviewAtoms } from './hsk3-time.js';
import { hsk3Sequence, hsk3SequenceReviewAtoms } from './hsk3-sequence.js';
import { hsk3Logic, hsk3LogicReviewAtoms } from './hsk3-logic.js';
import { hsk3Discourse, hsk3DiscourseReviewAtoms } from './hsk3-discourse.js';
import { hsk3Mock, hsk3MockReviewAtoms } from './hsk3-mock.js';

export const courseLessons: readonly LessonDefinition[] = [...pilotChapter.lessons, introductionsV2, noticeBoardV2, supplyStall, weatherPavilion, villageGate, welcomePavilion, teaHouse, villageStation, market, clinic, garden, classroom, schoolYard, workshop, festivalKitchen, hsk1Mock, hsk2Transit, hsk2Travel, hsk2Cafe, hsk2Shop, hsk2Sports, hsk2Hobby, hsk2Health, hsk2Family, hsk2School, hsk2Online, hsk2Mock, hsk3Errands, hsk3Profiles, hsk3Office, hsk3Career, hsk3Reports, hsk3Dining, hsk3Wardrobe, hsk3Gifts, hsk3Rail, hsk3Compass, hsk3Clinic, hsk3Home, hsk3Seasons, hsk3Zoo, hsk3Arena, hsk3Arts, hsk3Campus, hsk3Study, hsk3Usage, hsk3Feelings, hsk3Fellowship, hsk3Time, hsk3Sequence, hsk3Logic, hsk3Discourse, hsk3Mock, schoolAge, schoolCountry, schoolFamily, classLocation, calendarTime, stallSizes, weatherRain, gatePlaces, homeDirections, welcomeRequests, socialCalls, teaMeals, stationTrips, marketShopping, shopPets, clinicCare, gardenPlans, classStudies, studySenses, yardCampus, workJobs, kitchenFeast];
const allVersions = [introductions, noticeBoard, ...courseLessons];
export const courseReviewAtoms = new Map([...introductionReviewAtoms, ...ageReviewAtoms, ...countryReviewAtoms, ...familyReviewAtoms, ...noticeReviewAtoms, ...classLocationReviewAtoms, ...calendarTimeReviewAtoms, ...supplyReviewAtoms, ...sizeReviewAtoms, ...weatherReviewAtoms, ...rainReviewAtoms, ...gateReviewAtoms, ...gatePlacesReviewAtoms, ...homeDirectionsReviewAtoms, ...welcomeReviewAtoms, ...welcomeRequestsReviewAtoms, ...socialCallsReviewAtoms, ...teaReviewAtoms, ...teaMealsReviewAtoms, ...stationReviewAtoms, ...stationTripsReviewAtoms, ...marketReviewAtoms, ...marketShoppingReviewAtoms, ...shopPetsReviewAtoms, ...clinicReviewAtoms, ...clinicCareReviewAtoms, ...gardenReviewAtoms, ...gardenPlansReviewAtoms, ...classroomReviewAtoms, ...classStudiesReviewAtoms, ...studySensesReviewAtoms, ...schoolYardReviewAtoms, ...yardCampusReviewAtoms, ...workshopReviewAtoms, ...workJobsReviewAtoms, ...kitchenReviewAtoms, ...kitchenFeastReviewAtoms, ...hsk1MockReviewAtoms, ...hsk2TransitReviewAtoms, ...hsk2TravelReviewAtoms, ...hsk2CafeReviewAtoms, ...hsk2ShopReviewAtoms, ...hsk2SportsReviewAtoms, ...hsk2HobbyReviewAtoms, ...hsk2HealthReviewAtoms, ...hsk2FamilyReviewAtoms, ...hsk2SchoolReviewAtoms, ...hsk2OnlineReviewAtoms, ...hsk2MockReviewAtoms, ...hsk3ErrandsReviewAtoms, ...hsk3ProfilesReviewAtoms, ...hsk3OfficeReviewAtoms, ...hsk3CareerReviewAtoms, ...hsk3ReportsReviewAtoms, ...hsk3DiningReviewAtoms, ...hsk3WardrobeReviewAtoms, ...hsk3GiftsReviewAtoms, ...hsk3RailReviewAtoms, ...hsk3CompassReviewAtoms, ...hsk3ClinicReviewAtoms, ...hsk3HomeReviewAtoms, ...hsk3SeasonsReviewAtoms, ...hsk3ZooReviewAtoms, ...hsk3ArenaReviewAtoms, ...hsk3ArtsReviewAtoms, ...hsk3CampusReviewAtoms, ...hsk3StudyReviewAtoms, ...hsk3UsageReviewAtoms, ...hsk3FeelingsReviewAtoms, ...hsk3FellowshipReviewAtoms, ...hsk3TimeReviewAtoms, ...hsk3SequenceReviewAtoms, ...hsk3LogicReviewAtoms, ...hsk3DiscourseReviewAtoms, ...hsk3MockReviewAtoms].map((atom) => [atom.id as string, atom]));

export function getLessonDefinition(lessonId: string, version: number): LessonDefinition | null {
  return allVersions.find((lesson) => lesson.id === lessonId && lesson.version === version) ?? null;
}

const scoredQuestions = new Map(allVersions.flatMap((lesson) =>
  [...lesson.quiz, ...lesson.reviews, ...lesson.corrections.map(({ question }) => question)]
    .map((question) => [question.id, question] as const)));

const questionLessonIds = new Map(allVersions.flatMap((lesson) =>
  [...lesson.quiz, ...lesson.reviews, ...lesson.corrections.map(({ question }) => question)]
    .map((question) => [question.id, lesson.id] as const)));

export function getLessonQuestion(id: string): LessonQuestionDefinition | undefined {
  return scoredQuestions.get(id);
}

export function getLessonIdForQuestion(id: string): string | undefined {
  return questionLessonIds.get(id);
}
