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

export const AIMS = { lose: 'Lose weight', maintain: 'Stay the same weight', gain: 'Gain weight or muscle' } as const;

export type Profile = {
  sex: 'female' | 'male';
  age: number;
  heightCm: number;
  weightKg: number;
  activity: keyof typeof ACTIVITY;
  aim: keyof typeof AIMS;
};

export type Plan = { ok: true; goals: Goals; maintenance: number; bmi: number; notes: string[] } | { ok: false; error: string };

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
  if (p.aim === 'lose' && bmi < 18.5) {
    return fail('Your weight is already low for your height, so we will not suggest losing more. Choose another aim, or talk to a doctor.');
  }

  const resting = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + (p.sex === 'male' ? 5 : -161);
  const maintenance = resting * ACTIVITY[p.activity].factor;
  const notes: string[] = [];
  let kcal = maintenance;
  if (p.aim === 'gain') kcal += 300;
  if (p.aim === 'lose') {
    kcal -= Math.min(500, maintenance * 0.2);
    // Never suggest less than this without medical supervision (or less than maintenance, if that is lower still).
    const floor = Math.min(p.sex === 'male' ? 1500 : 1200, maintenance);
    if (kcal < floor) {
      kcal = floor;
      notes.push('We kept your calories from going too low, so weight loss will be slow.');
    }
  }
  kcal = to10(kcal);

  // For heavier people, protein is based on the top of the healthy weight range, not on total weight.
  const basis = Math.min(p.weightKg, 25 * m2);
  const protein = Math.round(Math.min(basis * (p.aim === 'maintain' ? 1.2 : 1.6), (kcal * 0.35) / 4));
  const fat = Math.round((kcal * 0.25) / 9);
  const carbs = Math.round((kcal - protein * 4 - fat * 9) / 4);
  const fibre = Math.round((kcal / 1000) * 14);

  return {
    ok: true, maintenance: to10(maintenance), bmi: Math.round(bmi * 10) / 10, notes,
    goals: { kcal, protein, carbs, fat, fibre },
  };
}
