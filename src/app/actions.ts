'use server';

import { revalidatePath } from 'next/cache';
import { isDateStr } from '@/lib/dates';
import { parseNutrition } from '@/lib/nutrition';
import { getUser } from '@/lib/auth';
import * as db from '@/lib/db';
import { MEALS, type Entry, type Food, type Goals, type Meal } from '@/lib/types';

type Result<T> = { ok: true; data: T } | { ok: false; error: string };

const LOGGED_OUT = { ok: false, error: 'You are logged out. Reload the page to log in.' } as const;

const text = (v: unknown, max: number) => {
  const s = typeof v === 'string' ? v.trim() : '';
  return s.length >= 1 && s.length <= max ? s : null;
};

export async function addEntry(input: {
  eaten_on: string; meal: string; name: string; serving: string; qty: number;
  kcal: number; protein: number; carbs: number; fat: number; fibre: number;
}): Promise<Result<Entry>> {
  const user = await getUser();
  if (!user) return LOGGED_OUT;
  const name = text(input.name, 80), serving = text(input.serving, 80);
  const n = parseNutrition(input as unknown as Record<string, unknown>);
  const qty = Number(input.qty);
  if (!isDateStr(input.eaten_on) || !MEALS.includes(input.meal as Meal) || !name || !serving || !n ||
      !(qty > 0 && qty <= 100)) {
    return { ok: false, error: 'That entry has a missing or invalid value.' };
  }
  try {
    const entry = await db.insertEntry(user.id, { eaten_on: input.eaten_on, meal: input.meal as Meal, name, serving, qty, ...n });
    revalidatePath('/trends');
    return { ok: true, data: entry };
  } catch {
    return { ok: false, error: 'Could not save. Try again.' };
  }
}

export async function deleteEntry(id: string): Promise<Result<null>> {
  const user = await getUser();
  if (!user) return LOGGED_OUT;
  try {
    await db.removeEntry(user.id, String(id));
    revalidatePath('/trends');
    return { ok: true, data: null };
  } catch {
    return { ok: false, error: 'Could not remove that entry.' };
  }
}

export async function saveGoals(goals: Goals): Promise<Result<Goals>> {
  const user = await getUser();
  if (!user) return LOGGED_OUT;
  const clean = {
    kcal: Number(goals.kcal), protein: Number(goals.protein), carbs: Number(goals.carbs),
    fat: Number(goals.fat), fibre: Number(goals.fibre),
  };
  if (Object.values(clean).some((v) => !(v > 0 && v < 10000))) {
    return { ok: false, error: 'Targets must be numbers above zero.' };
  }
  try {
    await db.putGoals(user.id, clean);
    revalidatePath('/trends');
    return { ok: true, data: clean };
  } catch {
    return { ok: false, error: 'Could not save targets.' };
  }
}

export async function saveCustomFood(input: {
  name: string; serving: string; kcal: number; protein: number; carbs: number; fat: number; fibre: number;
  source: string;
}): Promise<Result<Food>> {
  const user = await getUser();
  if (!user) return LOGGED_OUT;
  const name = text(input.name, 80), serving = text(input.serving, 80) ?? '1 serving';
  const n = parseNutrition(input as unknown as Record<string, unknown>);
  const source = ['manual', 'barcode', 'online'].includes(input.source) ? input.source : 'manual';
  if (!name || !n) return { ok: false, error: 'Give the food a name and valid numbers.' };
  try {
    return { ok: true, data: await db.insertCustomFood(user.id, { name, serving, source, ...n }) };
  } catch {
    return { ok: false, error: 'Could not save that food.' };
  }
}

export async function deleteCustomFood(id: string): Promise<Result<null>> {
  const user = await getUser();
  if (!user) return LOGGED_OUT;
  try {
    await db.removeCustomFood(user.id, String(id));
    return { ok: true, data: null };
  } catch {
    return { ok: false, error: 'Could not remove that food.' };
  }
}
