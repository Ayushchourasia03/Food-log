import type { Goals } from './types';

/**
 * Suggests daily targets from body measurements. Calories use the Mifflin-St Jeor equation, a common
 * estimate for adults. No imports other than types, so both the browser and the server can run it.
 */
export const ACTIVITY = {
  sedentary: { label: 'Mostly sitting, little exercise', factor: 1.2 },
  light: { label: 'Light exercise 1 to 3 days a week', factor: 1.375 },
  moderate: { label: 'Exercise 3 to 5 days a week', factor: 1.55 },
  active: { label: 'Hard exercise 6 to 7 days a week', factor: 1.725 },
} as const;

/**
 * protein: grams per kg of body weight, before EXTRA_PROTEIN_G. fat: share of calories (carbs get the rest).
 * maxKgWeek: fastest change we will plan for, so that a short timeframe cannot produce a crash diet.
 * maxCut: the largest share of the calories you use that we will take away.
 */
export const AIMS = {
  lose: { label: 'Lose weight', about: 'Eat less than you use, to bring your weight down.', protein: 1.8, fat: 0.25, maxKgWeek: 0.75, maxCut: 0.25 },
  recomp: { label: 'Lose fat and build muscle', about: 'A smaller calorie cut with high protein and strength training. Your target can be your weight now.', protein: 2, fat: 0.22, maxKgWeek: 0.5, maxCut: 0.2 },
  muscle: { label: 'Build muscle', about: 'Eat a little more than you use, to add muscle with little fat.', protein: 2, fat: 0.2, maxKgWeek: 0.25, maxCut: 0 },
  gain: { label: 'Gain weight', about: 'Eat more than you use, to bring your weight up.', protein: 1.4, fat: 0.3, maxKgWeek: 0.5, maxCut: 0 },
  maintain: { label: 'Stay the same and get fitter', about: 'Eat about as much as you use.', protein: 1.2, fat: 0.27, maxKgWeek: 0, maxCut: 0 },
} as const;

/** The aim that usually fits a height and weight, and the healthy weight range. Null until both make sense. */
export function suggestAim(heightCm: number, weightKg: number) {
  if (!(heightCm >= 120 && heightCm <= 230 && weightKg >= 30 && weightKg <= 300)) return null;
  const m2 = (heightCm / 100) ** 2;
  const bmi = weightKg / m2;
  const aim: keyof typeof AIMS = bmi < 18.5 ? 'gain' : bmi >= 25 ? 'recomp' : 'muscle';
  return { aim, low: Math.ceil(18.5 * m2), high: Math.floor(24.9 * m2) };
}

const KCAL_PER_KG = 7700; // rough energy in a kilogram of body weight
const WEEKS_PER_MONTH = 4.345;
const EXTRA_PROTEIN_G = 30; // added on top for every aim

export type Profile = {
  sex: 'female' | 'male';
  age: number;
  heightCm: number;
  weightKg: number;
  activity: keyof typeof ACTIVITY;
  aim: keyof typeof AIMS;
  /** The weight they want to reach, and by when. Not used for 'maintain'. */
  targetKg?: number;
  months?: number;
};

export type Plan = { ok: true; goals: Goals; maintenance: number; bmi: number; notes: string[]; pace: string | null } | { ok: false; error: string };

const between = (n: unknown, lo: number, hi: number): n is number => typeof n === 'number' && n >= lo && n <= hi;
const to10 = (n: number) => Math.round(n / 10) * 10;

export function planTargets(p: Profile): Plan {
  const fail = (error: string): Plan => ({ ok: false, error });
  if (p.sex !== 'female' && p.sex !== 'male') return fail('Choose female or male.');
  if (between(p.age, 1, 17.99)) return fail('These estimates are for adults. If you are under 18, ask a doctor or dietitian what to eat.');
  if (!between(p.age, 18, 100)) return fail('Enter your age in years.');
  if (!between(p.heightCm, 120, 230)) return fail('Enter your height (120 to 230 cm).');
  if (!between(p.weightKg, 30, 300)) return fail('Enter your weight (30 to 300 kg).');
  if (!Object.hasOwn(ACTIVITY, p.activity)) return fail('Choose how active you are.');
  if (!Object.hasOwn(AIMS, p.aim)) return fail('Choose what you want to do.');

  const m2 = (p.heightCm / 100) ** 2;
  const bmi = p.weightKg / m2;
  const aim = AIMS[p.aim];
  const cuts = aim.maxCut > 0; // aims that may eat less than is used
  if (cuts && bmi < 18.5) {
    return fail('Your weight is already low for your height, so we will not suggest losing more. Choose another aim, or talk to a doctor.');
  }
  let change = 0; // kg to gain (positive) or lose (negative)
  if (p.aim !== 'maintain') {
    if (!between(p.targetKg, 30, 300)) return fail('Enter your target weight (30 to 300 kg).');
    if (!between(p.months, 1, 36)) return fail('Enter how many months you want to take (1 to 36).');
    change = p.targetKg - p.weightKg;
    if (p.aim === 'lose' && change >= 0) return fail('To lose weight, the target must be below your weight now.');
    if (p.aim === 'gain' && change <= 0) return fail('To gain weight, the target must be above your weight now.');
    if (p.aim === 'recomp' && change > 0) return fail('To lose fat, the target cannot be above your weight now. To add weight, choose Build muscle.');
    if (p.aim === 'muscle' && change < 0) return fail('To build muscle, the target cannot be below your weight now. To slim down too, choose Lose fat and build muscle.');
    if (change < 0 && p.targetKg / m2 < 18.5) {
      return fail(`That target is too low for your height. Choose ${Math.ceil(18.5 * m2)} kg or more.`);
    }
  }

  const resting = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + (p.sex === 'male' ? 5 : -161);
  const maintenance = resting * ACTIVITY[p.activity].factor;
  const notes: string[] = [];

  // Calories needed to move that much in that time, limited to a safe weekly pace.
  const wanted = change === 0 ? 0 : Math.abs(change) / (p.months! * WEEKS_PER_MONTH);
  const safest = change < 0 ? Math.min(aim.maxKgWeek, p.weightKg * 0.0075) : aim.maxKgWeek;
  let daily = (Math.min(wanted, safest) * KCAL_PER_KG) / 7;
  if (change < 0) daily = Math.min(daily, maintenance * aim.maxCut);
  let kcal = maintenance + Math.sign(change) * daily;
  if (change < 0) {
    // Never suggest less than this without medical supervision (or less than maintenance, if that is lower still).
    kcal = Math.max(kcal, Math.min(p.sex === 'male' ? 1500 : 1200, maintenance));
  }
  // Work out the pace before rounding, so rounding never stretches the timeframe.
  const planned = Math.abs(kcal - maintenance);
  kcal = to10(kcal);

  let pace: string | null = null;
  if (change !== 0) {
    const perWeek = (planned * 7) / KCAL_PER_KG;
    const months = Math.ceil(Math.abs(change) / perWeek / WEEKS_PER_MONTH - 0.05);
    if (perWeek === 0 || (perWeek < 0.05 && wanted >= 0.05)) { // the calorie floor blocked the plan
      notes.push('Your calories are already close to the safe minimum, so we cannot plan weight loss from food alone. Ask a doctor.');
    } else {
      const rate = perWeek < 0.05 ? 'Under 0.05' : `About ${perWeek.toFixed(2)}`;
      pace = `${rate} kg a week: ${p.targetKg} kg in about ${Math.max(1, months)} ${months > 1 ? 'months' : 'month'}.`;
      if (months > p.months!) notes.push(`${p.months} ${p.months! > 1 ? 'months is' : 'month is'} too fast to be safe, so we planned a steadier pace.`);
    }
  }
  if (p.aim === 'muscle' || p.aim === 'recomp') notes.push('Muscle needs strength training 3 or more days a week. Food alone will not build it.');
  if (p.aim === 'recomp') notes.push('The scale may move slowly while muscle replaces fat, so check your waist as well.');
  if ((p.aim === 'muscle' || p.aim === 'gain') && bmi >= 27) notes.push('You are above the healthy weight range for your height. Lose fat and build muscle may suit you better.');

  // For heavier people, protein is based on the top of the healthy weight range, not on total weight.
  const basis = Math.min(p.weightKg, 25 * m2);
  // The extra is capped only for very small calorie budgets, so that carbs are not squeezed out.
  const protein = Math.round(Math.min(Math.min(basis * aim.protein, (kcal * 0.35) / 4) + EXTRA_PROTEIN_G, (kcal * 0.45) / 4));
  const fat = Math.round((kcal * aim.fat) / 9);
  const carbs = Math.round((kcal - protein * 4 - fat * 9) / 4);
  const fibre = Math.round((kcal / 1000) * 14);

  return {
    ok: true, maintenance: to10(maintenance), bmi: Math.round(bmi * 10) / 10, notes, pace,
    goals: { kcal, protein, carbs, fat, fibre },
  };
}
