'use client';

import Link from 'next/link';
import { useState } from 'react';
import { addEntry } from '@/app/actions';
import { saveDay } from '@/app/health-actions';
import { FOODS } from '@/lib/foods';
import { SLEEP_GOAL, STEP_GOAL, streak, suggestFoods, waterGoal, type Day, type Workout } from '@/lib/health';
import { g1, kc, totals } from '@/lib/nutrition';
import type { Entry, Food, Goals } from '@/lib/types';
import { mealNow } from './ServingForm';
import { Summary } from './Summary';
import { InstallApp } from './InstallApp';

export function HomeView({ date, initialEntries, goals, custom, day, weight, workouts, loggedDays }: {
  date: string; initialEntries: Entry[]; goals: Goals; custom: Food[]; day?: Day; weight?: number;
  workouts: Workout[]; loggedDays: string[];
}) {
  const [entries, setEntries] = useState(initialEntries);
  const [water, setWater] = useState(day?.water ?? 0);
  const [veg, setVeg] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');

  const t = totals(entries);
  const logged = new Set(loggedDays);
  if (entries.length) logged.add(date);
  const run = streak(logged, date);
  const picks = suggestFoods(custom.concat(FOODS), goals.kcal - t.kcal, goals.protein - t.protein, veg);
  const minutes = workouts.reduce((n, w) => n + w.minutes, 0);

  async function drink() {
    setBusy(true);
    const res = await saveDay(date, 'water', water + 1);
    if (res.ok) setWater(res.data); else setNote(res.error);
    setBusy(false);
  }

  async function add(f: Food) {
    setBusy(true);
    const res = await addEntry({
      eaten_on: date, meal: mealNow(), name: f.name, serving: f.serving, qty: 1,
      kcal: f.kcal, protein: f.protein, carbs: f.carbs, fat: f.fat, fibre: f.fibre,
    });
    if (res.ok) { setEntries((e) => [...e, res.data]); setNote(`Added ${f.name}`); }
    else setNote(res.error);
    setBusy(false);
  }

  const tile = (label: string, value: string, sub: string) => (
    <Link href={`/track?date=${date}`} className="card block">
      <div className="text-[13px] text-muted">{label}</div>
      <div className="font-display text-2xl font-bold tabular-nums">{value}</div>
      <div className="text-[13px] text-muted">{sub}</div>
    </Link>
  );

  return (
    <>
      <p className="font-medium">{run > 0 ? `${run} day streak. Keep it going.` : 'Log a meal to start your streak.'}</p>
      <InstallApp dismissable />
      <Summary entries={entries} goals={goals} />
      <Link href={`/log?date=${date}`} className="btn-primary">Add food</Link>

      <div className="grid grid-cols-2 gap-3">
        <div className="card">
          <div className="text-[13px] text-muted">Water</div>
          <div className="font-display text-2xl font-bold tabular-nums">{water} / {waterGoal(weight)}</div>
          <button type="button" className="btn-outline mt-1" disabled={busy} onClick={drink}>+ 1 glass</button>
        </div>
        {tile('Workouts', `${minutes} min`, `${kc(workouts.reduce((n, w) => n + w.kcal, 0))} kcal burned`)}
        {tile('Steps', (day?.steps ?? 0).toLocaleString('en-IN'), `goal ${STEP_GOAL.toLocaleString('en-IN')}`)}
        {tile('Sleep', `${day?.sleep ?? 0} h`, `goal ${SLEEP_GOAL} h`)}
      </div>

      <section className="card flex flex-col gap-2" aria-labelledby="pick-h">
        <div className="flex items-baseline justify-between gap-2">
          <h2 id="pick-h" className="font-display text-lg font-semibold">Ideas for what is left</h2>
          <label className="flex items-center gap-1.5 text-[13px]">
            <input type="checkbox" checked={veg} onChange={(e) => setVeg(e.target.checked)} /> Veg only
          </label>
        </div>
        <p role="status" className="min-h-[1.2em] text-[13px] text-accent">{note}</p>
        {picks.length === 0 && <p className="text-muted">You have used your calories for today.</p>}
        <ul className="divide-y divide-line">
          {picks.map((f) => (
            <li key={f.id} className="flex items-center justify-between gap-3 py-2">
              <span className="min-w-0">
                <span className="block break-words font-medium">{f.name}</span>
                <span className="text-[13px] text-muted">{f.serving} · {kc(f.kcal)} kcal · {g1(f.protein)} g protein</span>
              </span>
              <button type="button" className="btn-outline shrink-0" disabled={busy} onClick={() => add(f)} aria-label={`Add ${f.name}`}>Add</button>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
