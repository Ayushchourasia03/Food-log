'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Bone } from './Skeleton';
import { FOODS } from '@/lib/foods';
import { kc } from '@/lib/nutrition';
import type { Food } from '@/lib/types';
import { saveCustomFood } from '@/app/actions';
import { BarcodeScan } from './BarcodeScan';
import { QuickAdd } from './QuickAdd';

const CATS: [string, string][] = [
  ['all', 'All'], ['mine', 'My foods'], ['staples', 'Rice and rotis'], ['curries', 'Dal and curries'],
  ['protein', 'Eggs and protein'], ['dairy', 'Dairy and fats'], ['fruit', 'Fruit and nuts'], ['veg', 'Vegetables'],
  ['pulses', 'Pulses and grains'], ['snacks', 'Snacks'], ['sweets', 'Sweets'], ['drinks', 'Drinks'], ['outside', 'Eating out'],
];

function FoodRow({ food, onPick, onDelete }: { food: Food; onPick: (f: Food) => void; onDelete?: () => void }) {
  return (
    <li className="flex items-stretch border-b border-line last:border-b-0">
      <button type="button" onClick={() => onPick(food)} className="flex min-w-0 flex-1 items-center justify-between gap-3 px-3 py-2.5 text-left hover:bg-surface2">
        <span className="min-w-0">
          <span className="block break-words font-medium">{food.name}</span>
          <span className="text-[13px] text-muted">{food.serving}</span>
        </span>
        <span className="whitespace-nowrap text-[13px] tabular-nums text-muted">{kc(food.kcal)} kcal</span>
      </button>
      {onDelete && (
        <button type="button" onClick={onDelete} aria-label={`Remove ${food.name} from my foods`} className="px-3 text-lg text-muted hover:text-danger">×</button>
      )}
    </li>
  );
}

/** For people who do not know the numbers: rough values for a typical portion, which they can change. */
const GUESSES = [
  { label: 'Light snack', kcal: 150, protein: 3, carbs: 20, fat: 6, fibre: 2 },
  { label: 'Small meal', kcal: 300, protein: 10, carbs: 40, fat: 11, fibre: 4 },
  { label: 'Full meal', kcal: 550, protein: 20, carbs: 70, fat: 20, fibre: 7 },
  { label: 'Heavy meal', kcal: 850, protein: 28, carbs: 100, fat: 37, fibre: 9 },
] as const;
const NUMBERS = [['kcal', 'Calories'], ['protein', 'Protein (g)'], ['carbs', 'Carbs (g)'], ['fat', 'Fat (g)'], ['fibre', 'Fibre (g)']] as const;
type Field = (typeof NUMBERS)[number][0];
const EMPTY: Record<Field, string> = { kcal: '', protein: '', carbs: '', fat: '', fibre: '' };

function CustomFoodForm({ initialName, onSaved }: { initialName: string; onSaved: (f: Food) => void }) {
  const [name, setName] = useState(initialName);
  const [serving, setServing] = useState('');
  const [values, setValues] = useState(EMPTY);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const num = (k: Field) => { const v = parseFloat(values[k]); return v >= 0 ? v : 0; };
    if (!name.trim()) { setErr('Give the food a name.'); return; }
    const protein = num('protein'), carbs = num('carbs'), fat = num('fat'), fibre = num('fibre');
    const kcal = parseFloat(values.kcal) >= 0 ? num('kcal') : Math.round(protein * 4 + carbs * 4 + fat * 9);
    if (values.kcal === '' && kcal === 0) { setErr('Enter the calories, or pick a size above.'); return; }
    setBusy(true);
    const res = await saveCustomFood({
      name: name.trim().slice(0, 80), serving: serving.trim() || '1 serving', kcal, protein, carbs, fat, fibre, source: 'manual',
    }).catch(() => ({ ok: false as const, error: 'No connection. Try again.' }));
    setBusy(false);
    if (!res.ok) { setErr(res.error); return; }
    onSaved(res.data);
  }

  const text = (id: string, label: string, value: string, set: (v: string) => void, placeholder?: string) => (
    <div className="flex min-w-0 flex-col gap-1">
      <label htmlFor={`c-${id}`} className="text-[13px] text-muted">{label}</label>
      <input id={`c-${id}`} className="field-input" autoComplete="off" maxLength={80} placeholder={placeholder} value={value} onChange={(e) => set(e.target.value)} />
    </div>
  );

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-3" aria-label="Add your own food">
      <div className="grid gap-2.5 sm:grid-cols-2">
        {text('name', 'Food name', name, setName)}
        {text('serving', 'One serving is (optional)', serving, setServing, 'e.g. 1 bowl')}
      </div>
      <div>
        <p className="text-[13px] text-muted">Not sure of the numbers? Pick the closest size for a rough estimate.</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {GUESSES.map(({ label, ...g }) => (
            <button key={label} type="button" className="btn-outline" onClick={() => { setValues(Object.fromEntries(Object.entries(g).map(([k, v]) => [k, String(v)])) as Record<Field, string>); setErr(''); }}>
              {label}, {g.kcal} kcal
            </button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(110px,1fr))] gap-2.5">
        {NUMBERS.map(([k, label]) => (
          <div key={k} className="flex min-w-0 flex-col gap-1">
            <label htmlFor={`c-${k}`} className="text-[13px] text-muted">{label}</label>
            <input id={`c-${k}`} type="number" inputMode="decimal" min={0} step="any" className="field-input" value={values[k]} onChange={(e) => setValues((v) => ({ ...v, [k]: e.target.value }))} />
          </div>
        ))}
      </div>
      <p role="alert" className="text-[13px] text-danger empty:hidden">{err}</p>
      <button className="btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save and pick it'}</button>
    </form>
  );
}

export function FoodPicker({
  custom, onPick, onSaved, onDeleteCustom, smart = false,
}: {
  smart?: boolean;
  custom: Food[];
  onPick: (f: Food) => void;
  onSaved: (f: Food) => void;
  onDeleteCustom: (id: string) => void;
}) {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('all');
  const [online, setOnline] = useState<Food[]>([]);
  const [onlineMsg, setOnlineMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [adding, setAdding] = useState(false);
  const [barcodeBusy, setBarcodeBusy] = useState(false);
  const [barcodeMsg, setBarcodeMsg] = useState('');

  const query = q.trim().toLowerCase();
  const list = useMemo(
    () => custom.concat(FOODS).filter(
      (f) => (query || cat === 'all' || f.cat === cat) && (!query || `${f.name} ${f.serving}`.toLowerCase().includes(query)),
    ),
    [custom, cat, query],
  );

  const latest = useRef('');
  const searchOnline = useCallback(async (term: string) => {
    latest.current = term;
    setLoading(true); setOnlineMsg(''); setOnline([]);
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(term)}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      if (latest.current !== term) return;
      setOnline(json.foods);
      if (!json.foods.length) setOnlineMsg('Nothing found online. Add it below.');
    } catch (e) {
      if (latest.current === term) setOnlineMsg(`${e instanceof Error && e.message ? e.message : 'Search failed.'} You can still add it below.`);
    } finally { if (latest.current === term) setLoading(false); }
  }, []);

  const nothingHere = query.length >= 3 && list.length === 0;
  useEffect(() => {
    if (!nothingHere) return;
    const timer = setTimeout(() => searchOnline(q.trim()), 800); // wait for them to stop typing
    return () => clearTimeout(timer);
  }, [nothingHere, q, searchOnline]);

  const onCode = useCallback(async (code: string) => {
    setBarcodeBusy(true); setBarcodeMsg('Looking up…');
    try {
      const res = await fetch(`/api/barcode/${code}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setBarcodeMsg('');
      onPick(json.food);
    } catch (e) {
      setBarcodeMsg(e instanceof Error && e.message ? e.message : 'Lookup failed.');
    } finally { setBarcodeBusy(false); }
  }, [onPick]);

  return (
    <div className="flex flex-col gap-3.5">
      {smart && <QuickAdd onPick={onPick} />}

      <div>
        <label htmlFor="search" className="sr-only">Search foods</label>
        <input
          id="search" type="search" autoComplete="off" className="field-input"
          placeholder="Search foods, e.g. dal, egg, banana" value={q}
          onChange={(e) => { setQ(e.target.value); setOnline([]); setOnlineMsg(''); setLoading(false); latest.current = ''; setAdding(false); }}
        />
      </div>
      <div className="-mx-0.5 flex gap-1.5 overflow-x-auto px-0.5 pb-1" role="group" aria-label="Food categories">
        {CATS.map(([id, label]) => (
          <button
            key={id} type="button" aria-pressed={cat === id} onClick={() => setCat(id)}
            className={`shrink-0 whitespace-nowrap rounded-full border px-3 py-1 text-[13px] ${
              cat === id ? 'border-accent bg-accent text-accent-fg' : 'border-line bg-surface'
            }`}
          >{label}</button>
        ))}
      </div>

      <ul className="max-h-[330px] overflow-y-auto rounded-xl border border-line">
        {list.length ? (
          list.map((f) => (
            <FoodRow key={f.id} food={f} onPick={onPick} onDelete={f.cat === 'mine' ? () => onDeleteCustom(f.id) : undefined} />
          ))
        ) : (
          <li className="p-4 text-sm text-muted">
            {cat === 'mine' && !query ? 'Foods you save will show up here.' : 'No match in the built-in list.'}
          </li>
        )}
      </ul>

      {query.length >= 2 && (
        <div className="flex flex-col gap-2">
          <button type="button" className="btn-outline" onClick={() => searchOnline(q.trim())} disabled={loading}>
            {loading ? 'Searching Open Food Facts…' : `Search online for “${q.trim().slice(0, 40)}”`}
          </button>
          {loading && (
            <div className="flex flex-col gap-2" aria-hidden>
              <Bone className="h-12" /><Bone className="h-12" /><Bone className="h-12" />
            </div>
          )}
          {onlineMsg && <p role="status" className="text-[13px] text-muted">{onlineMsg}</p>}
          {online.length > 0 && (
            <ul className="max-h-[300px] overflow-y-auto rounded-xl border border-line">
              {online.map((f) => <FoodRow key={f.id} food={f} onPick={onPick} />)}
            </ul>
          )}
        </div>
      )}

      {adding ? (
        <div className="rounded-xl border border-line p-3">
          <div className="mb-2 flex justify-end"><button type="button" className="link-btn" onClick={() => setAdding(false)}>Close</button></div>
          <CustomFoodForm initialName={q.trim()} onSaved={(f) => { setAdding(false); setCat('mine'); setQ(''); setOnline([]); setOnlineMsg(''); onSaved(f); }} />
        </div>
      ) : (
        <button type="button" className="btn-ghost" onClick={() => setAdding(true)}>
          {smart ? 'Enter the numbers myself' : query ? `+ Add “${q.trim().slice(0, 30)}” yourself` : '+ Add your own food'}
        </button>
      )}

      <details className="rounded-xl border border-dashed border-line px-3 py-2.5">
        <summary className="cursor-pointer font-medium">Scan or type a barcode</summary>
        <div className="mt-3 flex flex-col gap-2">
          <BarcodeScan onCode={onCode} busy={barcodeBusy} />
          {barcodeMsg && <p role="status" className="text-[13px] text-muted">{barcodeMsg}</p>}
        </div>
      </details>

    </div>
  );
}
