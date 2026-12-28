'use server';

import { revalidatePath } from 'next/cache';
import { getUser } from '@/lib/auth';
import { isDateStr, shiftDate } from '@/lib/dates';
import * as db from '@/lib/db';
import { burned, WORKOUTS, type Workout, type WorkoutKind } from '@/lib/health';
import { MEALS, type Entry, type Meal } from '@/lib/types';

type Result<T> = { ok: true; data: T } | { ok: false; error: string };

/** Every action goes through this: logged in, valid date, and a plain message if saving fails. */
async function act<T>(day: string, work: (userId: string) => Promise<Result<T>>): Promise<Result<T>> {
  const user = await getUser();
  if (!user) return { ok: false, error: 'You are logged out. Reload the page to log in.' };
  if (!isDateStr(day)) return { ok: false, error: 'That date is not valid.' };
  try {
    const res = await work(user.id);
    if (res.ok) revalidatePath('/', 'layout');
    return res;
  } catch {
    return { ok: false, error: 'Could not save. Try again.' };
  }
}

const LIMITS = { water: 30, sleep: 24, steps: 100000, mood: 5 } as const;

export async function saveDay(day: string, field: keyof typeof LIMITS, value: number) {
  return act<number>(day, async (userId) => {
    if (!Object.hasOwn(LIMITS, field) || !(value >= 0 && value <= LIMITS[field])) return { ok: false, error: `Enter a number from 0 to ${LIMITS[field as keyof typeof LIMITS] ?? 0}.` };
    const v = field === 'sleep' ? Math.round(value * 10) / 10 : Math.round(value);
    await db.setDay(userId, day, field, v);
    return { ok: true, data: v };
  });
}

export async function addWater(day: string, n: 1 | -1) {
  return act<number>(day, async (userId) => {
    if (n !== 1 && n !== -1) return { ok: false, error: 'That is not a valid change.' };
    return { ok: true, data: await db.addDayWater(userId, day, n) };
  });
}

export async function addSteps(day: string, n: number) {
  return act<number>(day, async (userId) => {
    if (!Number.isInteger(n) || n < 1 || n > 20000) return { ok: false, error: 'That step count is not valid.' };
    return { ok: true, data: await db.addDaySteps(userId, day, n) };
  });
}

export async function saveWeight(day: string, kg: number) {
  return act<number>(day, async (userId) => {
    if (!(kg >= 30 && kg <= 300)) return { ok: false, error: 'Enter your weight, 30 to 300 kg.' };
    const v = Math.round(kg * 10) / 10;
    await db.putWeight(userId, day, v);
    return { ok: true, data: v };
  });
}

export async function deleteWeight(day: string) {
  return act<null>(day, async (userId) => { await db.removeWeight(userId, day); return { ok: true, data: null }; });
}

export async function addWorkout(day: string, kind: string, minutes: number) {
  return act<Workout>(day, async (userId) => {
    if (!Object.hasOwn(WORKOUTS, kind) || !(minutes >= 1 && minutes <= 600)) return { ok: false, error: 'Choose an exercise and 1 to 600 minutes.' };
    const [latest, profile] = await Promise.all([db.listWeights(userId, 1), db.getProfile(userId)]);
    const kg = latest[0]?.kg ?? profile?.weightKg ?? 70;
    const m = Math.round(minutes);
    return { ok: true, data: await db.insertWorkout(userId, { day, kind: kind as WorkoutKind, minutes: m, kcal: burned(kind as WorkoutKind, m, kg) }) };
  });
}

export async function deleteWorkout(day: string, id: string) {
  return act<null>(day, async (userId) => { await db.removeWorkout(userId, String(id)); return { ok: true, data: null }; });
}

/** Saves what is logged for one meal under a name, to add again with one tap. */
export async function saveMeal(day: string, meal: string, name: string) {
  return act<null>(day, async (userId) => {
    const clean = String(name).trim().slice(0, 40);
    const items = (await db.listEntries(userId, day)).filter((e) => e.meal === meal);
    if (!clean || !items.length) return { ok: false, error: 'Give the meal a name. It needs at least one food.' };
    await db.insertMeal(userId, clean, items);
    return { ok: true, data: null };
  });
}

export async function addSavedMeal(day: string, id: string, meal: string) {
  return act<Entry[]>(day, async (userId) => {
    if (!MEALS.includes(meal as Meal)) return { ok: false, error: 'Choose a meal.' };
    const items = await db.mealItems(userId, String(id));
    if (!items) return { ok: false, error: 'That saved meal is gone.' };
    return { ok: true, data: await db.insertEntries(userId, items.map((i) => ({ ...i, eaten_on: day, meal: meal as Meal }))) };
  });
}

export async function deleteSavedMeal(day: string, id: string) {
  return act<null>(day, async (userId) => { await db.removeMeal(userId, String(id)); return { ok: true, data: null }; });
}

export async function copyPreviousDay(day: string) {
  return act<Entry[]>(day, async (userId) => {
    const before = await db.listEntries(userId, shiftDate(day, -1));
    if (!before.length) return { ok: false, error: 'Nothing was logged the day before.' };
    return { ok: true, data: await db.insertEntries(userId, before.map((e) => ({ ...e, eaten_on: day }))) };
  });
}
