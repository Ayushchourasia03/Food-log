'use client';

import { useMemo, useState, useCallback } from 'react';
import { Bone } from './Skeleton';
import { FOODS } from '@/lib/foods';
import { kc } from '@/lib/nutrition';
import type { Food } from '@/lib/types';
import { saveCustomFood } from '@/app/actions';
import { BarcodeScan } from './BarcodeScan';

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

function CustomFoodForm({ onSaved }: { onSaved: (f: Food) => void }) {
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const d = new FormData(form);
    const num = (k: string) => { const v = parseFloat(String(d.get(k) ?? '')); return v >= 0 ? v : 0; };
    const name = String(d.get('name') ?? '').trim();
    if (!name) { setErr('Give the food a name.'); return; }
    const protein = num('protein'), carbs = num('carbs'), fat = num('fat'), fibre = num('fibre');
    const kRaw = parseFloat(String(d.get('kcal') ?? ''));
    const kcal = kRaw >= 0 ? kRaw : Math.round(protein * 4 + carbs * 4 + fat * 9);
    setBusy(true);
    const res = await saveCustomFood({
      name, serving: String(d.get('serving') ?? '').trim() || '1 serving', kcal, protein, carbs, fat, fibre, source: 'manual',
    });
    setBusy(false);
    if (!res.ok) { setErr(res.error); return; }
    setErr('');
    form.reset();
    onSaved(res.data);
  }

  const f = (id: string, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div className="flex min-w-0 flex-col gap-1">
      <label htmlFor={`c-${id}`} className="text-[13px] text-muted">{label}</label>
      <input id={`c-${id}`} name={id} className="field-input" {...props} />
    </div>
  );
  const num = { type: 'number', inputMode: 'decimal' as const, min: 0, step: 'any' };

  return (
    <form onSubmit={submit} noValidate className="mt-3 flex flex-col gap-3">
      <div className="grid gap-2.5 sm:grid-cols-2">
        {f('name', 'Food name', { type: 'text', autoComplete: 'off' })}
        {f('serving', 'One serving is', { type: 'text', placeholder: 'e.g. 1 bowl (200 g)', autoComplete: 'off' })}
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(110px,1fr))] gap-2.5">
        {f('kcal', 'Calories', { ...num, placeholder: 'auto' })}
        {f('protein', 'Protein (g)', num)}
        {f('carbs', 'Carbs (g)', num)}
        {f('fat', 'Fat (g)', num)}
        {f('fibre', 'Fibre (g)', num)}
      </div>
      <div className="flex items-center gap-3">
        <button className="btn-primary" disabled={busy}>Save and pick it</button>
        <span role="alert" className="text-[13px] text-danger">{err}</span>
      </div>
    </form>
  );
}

export function FoodPicker({
  custom, onPick, onSaved, onDeleteCustom,
}: {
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
  const [barcodeBusy, setBarcodeBusy] = useState(false);
  const [barcodeMsg, setBarcodeMsg] = useState('');

  const query = q.trim().toLowerCase();
  const list = useMemo(
    () => custom.concat(FOODS).filter(
      (f) => (query || cat === 'all' || f.cat === cat) && (!query || `${f.name} ${f.serving}`.toLowerCase().includes(query)),
    ),
    [custom, cat, query],
  );

  async function searchOnline() {
    setLoading(true); setOnlineMsg(''); setOnline([]);
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q.trim())}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setOnline(json.foods);
      if (!json.foods.length) setOnlineMsg('Nothing found online either. Add it by hand below.');
    } catch (e) {
      setOnlineMsg(e instanceof Error && e.message ? e.message : 'Search failed.');
    } finally { setLoading(false); }
  }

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
      <div>
        <label htmlFor="search" className="sr-only">Search foods</label>
        <input
          id="search" type="search" autoComplete="off" className="field-input"
          placeholder="Search foods, e.g. dal, egg, banana" value={q}
          onChange={(e) => { setQ(e.target.value); setOnline([]); setOnlineMsg(''); }}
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
          <button type="button" className="btn-outline" onClick={searchOnline} disabled={loading}>
            {loading ? 'Searching Open Food Facts…' : `Not listed? Search packaged foods online for “${q.trim().slice(0, 40)}”`}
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

      <details className="rounded-xl border border-dashed border-line px-3 py-2.5">
        <summary className="cursor-pointer font-medium">Scan or type a barcode</summary>
        <div className="mt-3 flex flex-col gap-2">
          <BarcodeScan onCode={onCode} busy={barcodeBusy} />
          {barcodeMsg && <p role="status" className="text-[13px] text-muted">{barcodeMsg}</p>}
        </div>
      </details>

      <details className="rounded-xl border border-dashed border-line px-3 py-2.5">
        <summary className="cursor-pointer font-medium">Add a food that is not listed</summary>
        <CustomFoodForm onSaved={(f) => { setCat('mine'); setQ(''); onSaved(f); }} />
      </details>
    </div>
  );
}
