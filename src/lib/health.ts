import type { Food } from './types';
import { shiftDate } from './dates';

/** MET is how hard an activity is compared with resting. Calories burned = MET x body weight x hours. */
export const WORKOUTS = {
  walk: { label: 'Walking', met: 3.5 },
  run: { label: 'Running', met: 9 },
  cycle: { label: 'Cycling', met: 7 },
  strength: { label: 'Strength training', met: 5 },
  yoga: { label: 'Yoga', met: 2.5 },
  sport: { label: 'Sports', met: 7 },
  swim: { label: 'Swimming', met: 7 },
  other: { label: 'Other exercise', met: 4 },
} as const;
export type WorkoutKind = keyof typeof WORKOUTS;

export type Day = { day: string; water: number; sleep: number; steps: number; mood: number };
export const MOODS = ['Bad', 'Low', 'Okay', 'Good', 'Great'] as const;
export type Weight = { day: string; kg: number };
export type Workout = { id: string; day: string; kind: WorkoutKind; minutes: number; kcal: number };
export type SavedMeal = { id: string; name: string; count: number; kcal: number; protein: number };

export const STEP_GOAL = 8000;
export const SLEEP_GOAL = 8;
/** Glasses of 250 ml: about 35 ml per kg of body weight, kept between 6 and 14. */
export const waterGoal = (kg?: number) => (kg ? Math.min(14, Math.max(6, Math.round((kg * 35) / 250))) : 8);
export const burned = (kind: WorkoutKind, minutes: number, kg: number) => Math.round((WORKOUTS[kind].met * kg * minutes) / 60);

/** Days in a row with food logged, ending today, or yesterday if nothing is logged yet today. */
export function streak(days: Set<string>, today: string) {
  let d = days.has(today) ? today : shiftDate(today, -1);
  let n = 0;
  while (days.has(d)) { n++; d = shiftDate(d, -1); }
  return n;
}

const NOT_VEG = /chicken|fish|egg|omelet|mutton|prawn|meat|keema|tuna|salmon|pork|beef|crab/i;

/** Foods that fit the calories left, the most protein per calorie first. Simple rules, no AI. */
export function suggestFoods(foods: Food[], kcalLeft: number, proteinLeft: number, vegOnly: boolean) {
  const score = (f: Food) => (proteinLeft > 0 ? f.protein : f.fibre) / f.kcal;
  const perCat = new Map<string, number>();
  return foods
    .filter((f) => f.kcal >= 20 && f.kcal <= kcalLeft && !['sweets', 'outside'].includes(f.cat) && !(vegOnly && NOT_VEG.test(f.name)) && score(f) > 0)
    .sort((a, b) => score(b) - score(a))
    .filter((f) => {
      const n = perCat.get(f.cat) ?? 0;
      perCat.set(f.cat, n + 1);
      return n < 2; // some variety, not five of the same kind
    })
    .slice(0, 5);
}
