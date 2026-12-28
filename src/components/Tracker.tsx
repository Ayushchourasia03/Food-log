'use client';

import { useCallback, useRef, useState } from 'react';
import { addEntry, deleteCustomFood, deleteEntry, saveCustomFood } from '@/app/actions';
import type { Entry, Food, Goals, Meal } from '@/lib/types';
import { DayNav } from './DayNav';
import { FoodPicker } from './FoodPicker';
import { GoalsForm } from './GoalsForm';
import { useSaving } from './useSaved';
import { MealLog } from './MealLog';
import { RepeatMeals } from './RepeatMeals';
import type { SavedMeal } from '@/lib/health';
import { ServingForm } from './ServingForm';
import { Summary } from './Summary';

export function Tracker({
  date, initialEntries, initialGoals, initialCustom, savedMeals, smart,
}: {
  date: string; initialEntries: Entry[]; initialGoals: Goals; initialCustom: Food[]; savedMeals: SavedMeal[]; smart: boolean;
}) {
  const [selected, setSelected] = useState<Food | null>(null);
  const [note, setNote] = useState<{ text: string; error: boolean } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const form = useRef<HTMLDivElement>(null);

  const flash = useCallback((text: string, error = false) => {
    setNote({ text, error });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setNote(null), 3500);
  }, []);

  const { save, useSaved } = useSaving((message) => flash(message, true));
  const [entries, setEntries] = useSaved(initialEntries);
  const [goals, setGoals] = useSaved(initialGoals);
  const [custom, setCustom] = useSaved(initialCustom);

  const pick = useCallback((f: Food) => {
    setSelected(f);
    requestAnimationFrame(() => form.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
  }, []);

  function handleAdd(food: Food, qty: number, meal: Meal, remember: boolean) {
    const temp: Entry = {
      id: `tmp-${Math.random()}`, eaten_on: date, meal, name: food.name, serving: food.serving, qty,
      kcal: food.kcal, protein: food.protein, carbs: food.carbs, fat: food.fat, fibre: food.fibre,
    };
    setEntries((e) => [...e, temp]);
    setSelected(null);
    flash(`Added ${food.name}`);
    save(() => addEntry(temp), () => setEntries((e) => e.filter((x) => x.id !== temp.id)),
      (saved) => setEntries((e) => e.map((x) => (x.id === temp.id ? saved : x))));
    if (remember && (food.id.startsWith('off-') || food.id.startsWith('ai-'))) {
      save(() => saveCustomFood({ ...food, source: food.source ?? 'manual' }), () => {}, (saved) => setCustom((c) => [saved, ...c]));
    }
  }

  function handleRemove(id: string) {
    const gone = entries.find((x) => x.id === id);
    if (!gone || id.startsWith('tmp-')) { flash('Still saving. Try again in a moment.'); return; }
    setEntries((e) => e.filter((x) => x.id !== id));
    save(() => deleteEntry(id), () => setEntries((e) => [...e, gone]));
  }

  function handleDeleteCustom(id: string) {
    const before = custom;
    setCustom((c) => c.filter((f) => f.id !== id));
    save(() => deleteCustomFood(id), () => setCustom(before));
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
              key={selected.id} food={selected} busy={false} onCancel={() => setSelected(null)}
              onAdd={(qty, meal, remember) => handleAdd(selected, qty, meal, remember)}
            />
          )}
        </div>
        <FoodPicker
          custom={custom} onPick={pick} smart={smart}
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
    </>
  );
}
