'use client';

import Link from 'next/link';
import { useState } from 'react';
import { saveGoals } from '@/app/actions';
import type { Goals } from '@/lib/types';

const FIELDS: [keyof Goals, string][] = [
  ['kcal', 'Calories'], ['protein', 'Protein (g)'], ['carbs', 'Carbs (g)'], ['fat', 'Fat (g)'], ['fibre', 'Fibre (g)'],
];

export function GoalsForm({ goals, onSaved }: { goals: Goals; onSaved: (g: Goals) => void }) {
  const [draft, setDraft] = useState<Record<keyof Goals, string>>({
    kcal: String(goals.kcal), protein: String(goals.protein), carbs: String(goals.carbs),
    fat: String(goals.fat), fibre: String(goals.fibre),
  });
  const [msg, setMsg] = useState('');

  async function commit() {
    const next = Object.fromEntries(FIELDS.map(([k]) => [k, parseFloat(draft[k])])) as Goals;
    const res = await saveGoals(next);
    if (res.ok) { onSaved(res.data); setMsg('Saved.'); }
    else setMsg(res.error);
  }

  return (
    <details className="card">
      <summary className="cursor-pointer font-display text-base font-semibold">Daily targets</summary>
      <p className="mt-2 text-[13px] text-muted">Change any number here, or{' '}
        <Link href="/setup" className="underline">work them out from your height and weight</Link>.
      </p>
      <div className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(110px,1fr))] gap-2.5">
        {FIELDS.map(([k, label]) => (
          <div key={k} className="flex min-w-0 flex-col gap-1">
            <label htmlFor={`g-${k}`} className="text-[13px] text-muted">{label}</label>
            <input
              id={`g-${k}`} type="number" inputMode="decimal" min={1} step="any" className="field-input"
              value={draft[k]} onChange={(e) => setDraft({ ...draft, [k]: e.target.value })} onBlur={commit}
            />
          </div>
        ))}
      </div>
      <p role="status" className="mt-2 min-h-5 text-[13px] text-accent">{msg}</p>
    </details>
  );
}
