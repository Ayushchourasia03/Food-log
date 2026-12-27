export type Cat =
  | 'staples' | 'curries' | 'protein' | 'dairy' | 'fruit' | 'veg' | 'pulses'
  | 'snacks' | 'sweets' | 'drinks' | 'outside';

export type Food = {
  id: string;
  name: string;
  serving: string;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  fibre: number;
  cat: Cat | 'mine';
  /** where a custom food came from */
  source?: 'manual' | 'barcode' | 'online';
};

export const MEALS = ['Breakfast', 'Lunch', 'Snacks', 'Dinner'] as const;
export type Meal = (typeof MEALS)[number];

export type Entry = {
  id: string;
  eaten_on: string;
  meal: Meal;
  name: string;
  serving: string;
  qty: number;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  fibre: number;
};

export type Goals = { kcal: number; protein: number; carbs: number; fat: number; fibre: number };

export const DEFAULT_GOALS: Goals = { kcal: 2000, protein: 90, carbs: 250, fat: 65, fibre: 30 };

export type User = { id: string; username: string };

export type Nutrition = Pick<Food, 'kcal' | 'protein' | 'carbs' | 'fat' | 'fibre'>;
