'use client';

import { useCallback, useRef, useState } from 'react';
import { addEntry, deleteCustomFood, deleteEntry, saveCustomFood } from '@/app/actions';
import type { Entry, Food, Goals, Meal } from '@/lib/types';
import { DayNav } from './DayNav';
import { FoodPicker } from './FoodPicker';
import { GoalsForm } from './GoalsForm';
import { MealLog } from './MealLog';
import { RepeatMeals } from './RepeatMeals';
import type { SavedMeal } from '@/lib/health';
import { ServingForm } from './ServingForm';
import { Summary } from './Summary';

export function Tracker({
  date, initialEntries, initialGoals, initialCustom, savedMeals,
}: {
  date: string; initialEntries: Entry[]; initialGoals: Goals; initialCustom: Food[]; savedMeals: SavedMeal[];
}) {
  const [entries, setEntries] = useState(initialEntries);
  const [goals, setGoals] = useState(initialGoals);
  const [custom, setCustom] = useState(initialCustom);
  const [selected, setSelected] = useState<Food | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ text: string; error: boolean } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const form = useRef<HTMLDivElement>(null);

  const flash = useCallback((text: string, error = false) => {
    setNote({ text, error });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setNote(null), 3500);
  }, []);

  const pick = useCallback((f: Food) => {
    setSelected(f);
    requestAnimationFrame(() => form.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
  }, []);

  async function handleAdd(food: Food, qty: number, meal: Meal, remember: boolean) {
    setBusy(true);
    const res = await addEntry({
      eaten_on: date, meal, name: food.name, serving: food.serving, qty,
      kcal: food.kcal, protein: food.protein, carbs: food.carbs, fat: food.fat, fibre: food.fibre,
    });
    if (!res.ok) { setBusy(false); flash(res.error, true); return; }
    setEntries((e) => [...e, res.data]);
    if (remember && food.id.startsWith('off-')) {
      const saved = await saveCustomFood({ ...food, source: food.source ?? 'manual' });
      if (saved.ok) setCustom((c) => [saved.data, ...c]);
    }
    setBusy(false);
    setSelected(null);
    flash(`Added ${food.name}`);
  }

  async function handleRemove(id: string) {
    const before = entries;
    setEntries((e) => e.filter((x) => x.id !== id));
    const res = await deleteEntry(id);
    if (!res.ok) { setEntries(before); flash(res.error, true); }
  }

  async function handleDeleteCustom(id: string) {
    const res = await deleteCustomFood(id);
    if (res.ok) setCustom((c) => c.filter((f) => f.id !== id));
    else flash(res.error, true);
  }

  return (
    <>
      <DayNav date={date} />
      <Summary entries={entries} goals={goals} />

      <section className="card flex flex-col gap-3.5" aria-labelledby="add-h">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="add-h" className="font-display text-lg font-semibold">Add food</h2>
          <p role="status" aria-live="polite" className={`min-h-[1.2em] text-[13px] ${note?.error ? 'text-danger' : 'text-accent'}`}>
            {note?.text}
          </p>
        </div>
        <div ref={form}>
          {selected && (
            <ServingForm
              key={selected.id} food={selected} busy={busy} onCancel={() => setSelected(null)}
              onAdd={(qty, meal, remember) => handleAdd(selected, qty, meal, remember)}
            />
          )}
        </div>
        <FoodPicker
          custom={custom} onPick={pick}
          onSaved={(f) => { setCustom((c) => [f, ...c]); pick(f); }}
          onDeleteCustom={handleDeleteCustom}
        />
      </section>

      <section aria-labelledby="log-h">
        <h2 id="log-h" className="sr-only">Food eaten</h2>
        <MealLog entries={entries} onRemove={handleRemove} />
      </section>

      <RepeatMeals date={date} entries={entries} saved={savedMeals} onAdded={(added) => setEntries((e) => [...e, ...added])} />

      <GoalsForm goals={goals} onSaved={setGoals} />
      <p className="text-[13px] text-muted">
        Values are typical estimates for one serving. Home cooking varies, so treat totals as a close guide, not a measurement.
      </p>
    </>
  );
}
