'use client';

import { useState } from 'react';
import { g1, kc } from '@/lib/nutrition';
import { MEALS, type Food, type Meal } from '@/lib/types';
import { MACROS } from './Summary';

export const mealNow = (): Meal => {
  const h = new Date().getHours();
  return h < 11 ? 'Breakfast' : h < 16 ? 'Lunch' : h < 19 ? 'Snacks' : 'Dinner';
};

export function ServingForm({
  food, busy, onAdd, onCancel,
}: {
  food: Food;
  busy: boolean;
  onAdd: (qty: number, meal: Meal, remember: boolean) => void;
  onCancel: () => void;
}) {
  const [qtyText, setQtyText] = useState('1');
  const [meal, setMeal] = useState<Meal>(mealNow);
  const unsaved = food.id.startsWith('off-') || food.id.startsWith('ai-');
  const [remember, setRemember] = useState(true);
  const qty = parseFloat(qtyText) > 0 ? parseFloat(qtyText) : 0;
  const step = (d: number) => setQtyText(String(Math.max(0.25, (qty || 1) + d)));

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-accent bg-surface p-3.5">
      <div className="flex items-start justify-between gap-2.5">
        <div>
          <div className="font-display text-[17px] font-semibold">{food.name}</div>
          <div className="text-[13px] text-muted">One serving: {food.serving}</div>
        </div>
        <button type="button" className="link-btn" onClick={onCancel}>Cancel</button>
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <label htmlFor="qty" className="text-[13px] text-muted">Servings</label>
          <div className="flex gap-1.5">
            <button type="button" className="btn-ghost !w-10 !px-0 text-lg" aria-label="Fewer servings" onClick={() => step(-0.5)}>−</button>
            <input
              id="qty" type="number" inputMode="decimal" min="0.25" step="0.25" value={qtyText}
              onChange={(e) => setQtyText(e.target.value)} className="field-input text-center" autoFocus
            />
            <button type="button" className="btn-ghost !w-10 !px-0 text-lg" aria-label="More servings" onClick={() => step(0.5)}>+</button>
          </div>
        </div>
        <div className="flex min-w-0 flex-col gap-1">
          <label htmlFor="meal" className="text-[13px] text-muted">Meal</label>
          <select id="meal" className="field-input" value={meal} onChange={(e) => setMeal(e.target.value as Meal)}>
            {MEALS.map((m) => <option key={m}>{m}</option>)}
          </select>
        </div>
      </div>
      <p className="flex flex-wrap gap-x-3.5 gap-y-1 text-sm tabular-nums">
        <span className="font-semibold">{kc(food.kcal * qty)} kcal</span>
        {MACROS.map((m) => (
          <span key={m.key}>
            <span className="mr-1 inline-block size-[9px] rounded-full" style={{ background: m.color }} />
            {m.label} {g1(food[m.key] * qty)} g
          </span>
        ))}
      </p>
      {unsaved && (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
          Remember this food under My foods
        </label>
      )}
      <button type="button" className="btn-primary" disabled={busy || !qty} onClick={() => onAdd(qty, meal, remember)}>
        Add to log
      </button>
    </div>
  );
}
