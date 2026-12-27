import type { Food } from './types';

/**
 * Open Food Facts is a free, open database of packaged foods. No account or key needed.
 * https://openfoodfacts.github.io/openfoodfacts-server/api/
 */
const UA = 'FoodLogLocalApp/1.0 (personal use)';
const FIELDS = 'code,product_name,brands,serving_size,serving_quantity,nutriments';

type Nutr = Record<string, unknown>;
type Product = {
  code?: string; product_name?: string; brands?: string; serving_size?: string;
  serving_quantity?: number | string; nutriments?: Nutr;
};

const n = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : typeof v === 'string' && v.trim() !== '' && Number.isFinite(+v) ? +v : null);
const r1 = (x: number) => Math.round(x * 10) / 10;

export function productToFood(p: Product): Food | null {
  const nu = p.nutriments ?? {};
  const name = (p.product_name ?? '').trim();
  if (!name) return null;
  let kcal100 = n(nu['energy-kcal_100g']);
  if (kcal100 === null) {
    const kj = n(nu['energy_100g']);
    kcal100 = kj === null ? null : kj / 4.184;
  }
  const prot = n(nu['proteins_100g']), carb = n(nu['carbohydrates_100g']), fat = n(nu['fat_100g']);
  if (kcal100 === null || prot === null || carb === null || fat === null) return null;
  const fibre = n(nu['fiber_100g']) ?? 0;

  const grams = n(p.serving_quantity);
  const useServing = grams !== null && grams > 0 && grams <= 2000;
  const k = useServing ? grams! / 100 : 1;
  const brand = (p.brands ?? '').split(',')[0]?.trim();
  return {
    id: `off-${p.code ?? name}`,
    name: (brand ? `${name} (${brand})` : name).slice(0, 80),
    serving: useServing ? (p.serving_size?.trim() || `${grams} g`).slice(0, 80) : '100 g',
    kcal: r1(kcal100 * k), protein: r1(prot * k), carbs: r1(carb * k), fat: r1(fat * k), fibre: r1(fibre * k),
    cat: 'mine', source: 'barcode',
  };
}

export async function fetchBarcode(code: string): Promise<Food | null> {
  const res = await fetch(
    `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=${FIELDS}`,
    { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(10000), cache: 'no-store' },
  );
  if (!res.ok) return null;
  const json = (await res.json()) as { status?: number; product?: Product };
  return json.status === 1 && json.product ? productToFood(json.product) : null;
}

export async function searchOnline(q: string): Promise<Food[]> {
  const url = new URL('https://world.openfoodfacts.org/cgi/search.pl');
  url.search = new URLSearchParams({
    search_terms: q, search_simple: '1', action: 'process', json: '1', page_size: '12', fields: FIELDS,
  }).toString();
  const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(12000), cache: 'no-store' });
  if (!res.ok) throw new Error('search failed');
  const json = (await res.json()) as { products?: Product[] };
  return (json.products ?? []).map(productToFood).filter((f): f is Food => f !== null).map((f) => ({ ...f, source: 'online' as const }));
}
