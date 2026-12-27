import type { Entry, Nutrition } from './types';

export const ZERO: Nutrition = { kcal: 0, protein: 0, carbs: 0, fat: 0, fibre: 0 };

export function scale(n: Nutrition, qty: number): Nutrition {
  return {
    kcal: n.kcal * qty,
    protein: n.protein * qty,
    carbs: n.carbs * qty,
    fat: n.fat * qty,
    fibre: n.fibre * qty,
  };
}

export function totals(entries: Pick<Entry, 'qty' | keyof Nutrition>[]): Nutrition {
  return entries.reduce<Nutrition>((t, e) => {
    const s = scale(e, e.qty);
    return {
      kcal: t.kcal + s.kcal,
      protein: t.protein + s.protein,
      carbs: t.carbs + s.carbs,
      fat: t.fat + s.fat,
      fibre: t.fibre + s.fibre,
    };
  }, ZERO);
}

/** Share of calories from protein, carbs and fat (4/4/9 kcal per gram). */
export function calorieSplit(n: Nutrition) {
  const p = n.protein * 4, c = n.carbs * 4, f = n.fat * 9;
  const sum = p + c + f;
  if (sum <= 0) return null;
  return { protein: p / sum, carbs: c / sum, fat: f / sum };
}

export const g1 = (n: number) =>
  (Math.round(n * 10) / 10).toLocaleString('en-IN', { maximumFractionDigits: 1 });
export const kc = (n: number) => Math.round(n).toLocaleString('en-IN');

export function clampNum(v: unknown, max: number): number | null {
  const n = typeof v === 'string' ? parseFloat(v) : (v as number);
  return typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= max ? Math.round(n * 10) / 10 : null;
}

/** Validate a loosely-typed nutrition object (from a form, an API or a model). */
export function parseNutrition(o: Record<string, unknown> | null | undefined): Nutrition | null {
  if (!o) return null;
  const kcal = clampNum(o.kcal, 5000), protein = clampNum(o.protein, 500), carbs = clampNum(o.carbs, 800),
    fat = clampNum(o.fat, 500), fibre = clampNum(o.fibre, 200);
  if (kcal === null || protein === null || carbs === null || fat === null || fibre === null) return null;
  return { kcal, protein, carbs, fat, fibre };
}
