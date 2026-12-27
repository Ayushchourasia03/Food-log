'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { addSavedMeal, copyPreviousDay, deleteSavedMeal, saveMeal } from '@/app/health-actions';
import type { SavedMeal } from '@/lib/health';
import { kc } from '@/lib/nutrition';
import { MEALS, type Entry, type Meal } from '@/lib/types';
import { mealNow } from './ServingForm';

export function RepeatMeals({ date, entries, saved, onAdded }: {
  date: string; entries: Entry[]; saved: SavedMeal[]; onAdded: (e: Entry[]) => void;
}) {
  const router = useRouter();
  const [meal, setMeal] = useState<Meal>(mealNow);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  async function run<T>(work: () => Promise<{ ok: true; data: T } | { ok: false; error: string }>, done: (d: T) => string) {
    setBusy(true);
    const res = await work();
    setMsg(res.ok ? done(res.data) : res.error);
    setBusy(false);
  }
  const added = (e: Entry[]) => { onAdded(e); return `Added ${e.length} ${e.length > 1 ? 'foods' : 'food'}.`; };

  return (
    <details className="card">
      <summary className="cursor-pointer font-display text-base font-semibold">Repeat meals</summary>
      <div className="mt-3 flex flex-col gap-3">
        <button type="button" className="btn-outline" disabled={busy} onClick={() => run(() => copyPreviousDay(date), added)}>
          Copy everything from the day before
        </button>
        <div className="flex flex-col gap-1">
          <label htmlFor="rm-meal" className="text-[13px] text-muted">Meal</label>
          <select id="rm-meal" className="field-input" value={meal} onChange={(e) => setMeal(e.target.value as Meal)}>
            {MEALS.map((m) => <option key={m}>{m}</option>)}
          </select>
        </div>
        <form
          className="flex gap-2"
          onSubmit={(e) => { e.preventDefault(); run(() => saveMeal(date, meal, name), () => { setName(''); router.refresh(); return 'Meal saved.'; }); }}
        >
          <input aria-label="Name for this meal" placeholder="Name, e.g. My breakfast" maxLength={40} required className="field-input" value={name} onChange={(e) => setName(e.target.value)} />
          <button className="btn-ghost shrink-0" disabled={busy || !entries.some((e) => e.meal === meal)}>Save meal</button>
        </form>
        <p role="status" className="min-h-[1.2em] text-[13px] text-accent">{msg}</p>
        {saved.map((m) => (
          <div key={m.id} className="flex items-center justify-between gap-2 border-t border-line pt-2">
            <span className="min-w-0">
              <span className="block break-words font-medium">{m.name}</span>
              <span className="text-[13px] text-muted">{m.count} {m.count > 1 ? 'foods' : 'food'} · {kc(m.kcal)} kcal · {kc(m.protein)} g protein</span>
            </span>
            <span className="flex shrink-0 items-center gap-2">
              <button type="button" className="btn-outline" disabled={busy} onClick={() => run(() => addSavedMeal(date, m.id, meal), added)}>Add to {meal}</button>
              <button type="button" className="px-1 text-lg text-muted" aria-label={`Delete saved meal ${m.name}`} onClick={() => run(() => deleteSavedMeal(date, m.id), () => { router.refresh(); return 'Deleted.'; })}>×</button>
            </span>
          </div>
        ))}
      </div>
    </details>
  );
}
