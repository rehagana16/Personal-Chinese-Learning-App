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

export const courseLessons: readonly LessonDefinition[] = [...pilotChapter.lessons, introductionsV2, noticeBoardV2, supplyStall, weatherPavilion, villageGate, welcomePavilion, teaHouse, villageStation, market, clinic, garden, classroom, schoolYard, workshop, festivalKitchen, schoolAge, schoolCountry, schoolFamily, classLocation, stallSizes, weatherRain, gatePlaces, welcomeRequests, teaMeals, stationTrips, marketShopping, clinicCare, gardenPlans, classStudies, yardCampus, workJobs, kitchenFeast];
const allVersions = [introductions, noticeBoard, ...courseLessons];
export const courseReviewAtoms = new Map([...introductionReviewAtoms, ...ageReviewAtoms, ...countryReviewAtoms, ...familyReviewAtoms, ...noticeReviewAtoms, ...classLocationReviewAtoms, ...supplyReviewAtoms, ...sizeReviewAtoms, ...weatherReviewAtoms, ...rainReviewAtoms, ...gateReviewAtoms, ...gatePlacesReviewAtoms, ...welcomeReviewAtoms, ...welcomeRequestsReviewAtoms, ...teaReviewAtoms, ...teaMealsReviewAtoms, ...stationReviewAtoms, ...stationTripsReviewAtoms, ...marketReviewAtoms, ...marketShoppingReviewAtoms, ...clinicReviewAtoms, ...clinicCareReviewAtoms, ...gardenReviewAtoms, ...gardenPlansReviewAtoms, ...classroomReviewAtoms, ...classStudiesReviewAtoms, ...schoolYardReviewAtoms, ...yardCampusReviewAtoms, ...workshopReviewAtoms, ...workJobsReviewAtoms, ...kitchenReviewAtoms, ...kitchenFeastReviewAtoms].map((atom) => [atom.id as string, atom]));

export function getLessonDefinition(lessonId: string, version: number): LessonDefinition | null {
  return allVersions.find((lesson) => lesson.id === lessonId && lesson.version === version) ?? null;
}

const scoredQuestions = new Map(allVersions.flatMap((lesson) =>
  [...lesson.quiz, ...lesson.reviews, ...lesson.corrections.map(({ question }) => question)]
    .map((question) => [question.id, question] as const)));

export function getLessonQuestion(id: string): LessonQuestionDefinition | undefined {
  return scoredQuestions.get(id);
}
