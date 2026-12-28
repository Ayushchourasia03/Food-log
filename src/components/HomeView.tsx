'use client';

import Link from 'next/link';
import { useState } from 'react';
import { addEntry } from '@/app/actions';
import { saveDay } from '@/app/health-actions';
import { FOODS } from '@/lib/foods';
import { MOODS, SLEEP_GOAL, STEP_GOAL, streak, suggestFoods, waterGoal, type Day, type Workout } from '@/lib/health';
import { g1, kc, totals } from '@/lib/nutrition';
import { parseDateStr } from '@/lib/dates';
import type { Entry, Food, Goals } from '@/lib/types';
import { Icon, type IconName } from './Icon';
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
  const [mood, setMood] = useState(day?.mood ?? 0);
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

  async function feel(n: number) {
    setBusy(true);
    const res = await saveDay(date, 'mood', n);
    if (res.ok) setMood(res.data); else setNote(res.error);
    setBusy(false);
  }

  const glasses = waterGoal(weight);
  const goalsDone: [string, boolean][] = [
    ['Calories on target', Math.abs(t.kcal - goals.kcal) <= goals.kcal * 0.1],
    ['Protein', t.protein >= goals.protein],
    ['Water', water >= glasses],
    ['Steps', (day?.steps ?? 0) >= STEP_GOAL],
    ['Sleep', (day?.sleep ?? 0) >= SLEEP_GOAL],
  ];
  const done = goalsDone.filter(([, ok]) => ok).length;

  const head = (icon: IconName, label: string, color: string) => (
    <div className="flex items-center gap-2 text-[13px] font-semibold text-muted">
      <span style={{ color }}><Icon name={icon} /></span>{label}
    </div>
  );
  const meter = (value: number, goal: number, color: string) => (
    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface2" aria-hidden>
      <i className="block h-full rounded-full" style={{ width: `${Math.min(100, (value / goal) * 100)}%`, background: color }} />
    </div>
  );
  const tile = (icon: IconName, label: string, color: string, value: string, sub: string, amount: number, goal: number) => (
    <Link href={`/track?date=${date}`} className="card block !p-4">
      {head(icon, label, color)}
      <div className="mt-2 text-2xl font-bold tabular-nums">{value}</div>
      <div className="text-xs text-muted">{sub}</div>
      {meter(amount, goal, color)}
    </Link>
  );

  return (
    <>
      <div className="-mt-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted">{new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long' }).format(parseDateStr(date))}</p>
        <p className="flex items-center gap-1.5 text-sm font-semibold">
          <span className="text-steps"><Icon name="flame" className="size-4" /></span>
          {run > 0 ? `${run} day streak` : 'Log a meal to start your streak'}
        </p>
      </div>
      <Summary entries={entries} goals={goals} detail={false} />
      <Link href={`/log?date=${date}`} className="btn-primary gap-2"><Icon name="plus" />Add food</Link>

      <div className="grid grid-cols-2 gap-3">
        <div className="card !p-4">
          {head('water', 'Water', 'var(--water)')}
          <div className="mt-2 flex items-end justify-between gap-2">
            <div>
              <div className="text-2xl font-bold tabular-nums">{water} / {glasses}</div>
              <div className="text-xs text-muted">glasses</div>
            </div>
            <button type="button" className="grid size-10 place-items-center rounded-full bg-water text-white disabled:opacity-50" disabled={busy} onClick={drink} aria-label="+ 1 glass"><Icon name="plus" /></button>
          </div>
          {meter(water, glasses, 'var(--water)')}
        </div>
        {tile('steps', 'Steps', 'var(--steps)', (day?.steps ?? 0).toLocaleString('en-IN'), `of ${STEP_GOAL.toLocaleString('en-IN')}`, day?.steps ?? 0, STEP_GOAL)}
        {tile('sleep', 'Sleep', 'var(--sleep)', `${day?.sleep ?? 0} h`, `of ${SLEEP_GOAL} h`, day?.sleep ?? 0, SLEEP_GOAL)}
        {tile('workout', 'Workouts', 'var(--workout)', `${minutes} min`, `${kc(workouts.reduce((n, w) => n + w.kcal, 0))} kcal burned`, minutes, 30)}
      </div>

      <InstallApp dismissable />

      <section className="card" aria-labelledby="goals-h">
        <div className="flex items-baseline justify-between gap-2">
          <h2 id="goals-h" className="section-title">Daily goals</h2>
          <span className="text-sm font-semibold text-muted">{done} of {goalsDone.length}</span>
        </div>
        <ul className="mt-3 flex flex-wrap gap-2">
          {goalsDone.map(([label, ok]) => (
            <li key={label} className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold ${ok ? 'bg-accent text-accent-fg' : 'bg-surface2 text-muted'}`}>
              {ok && <Icon name="check" className="size-3.5" />}{label}<span className="sr-only">{ok ? ' done' : ' not done'}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="card" aria-labelledby="mood-h">
        <h2 id="mood-h" className="section-title">How do you feel?</h2>
        <div className="mt-3 flex gap-1.5" role="group" aria-label="Mood">
          {MOODS.map((label, i) => (
            <button key={label} type="button" disabled={busy} aria-pressed={mood === i + 1} onClick={() => feel(i + 1)}
              className={`flex-1 rounded-xl py-2.5 text-[13px] font-semibold ${mood === i + 1 ? 'bg-accent text-accent-fg' : 'bg-surface2'}`}>{label}</button>
          ))}
        </div>
      </section>

      <section className="card flex flex-col gap-1" aria-labelledby="pick-h">
        <div className="flex items-baseline justify-between gap-2">
          <h2 id="pick-h" className="section-title">Suggested foods</h2>
          <label className="flex items-center gap-1.5 text-[13px]">
            <input type="checkbox" className="accent-accent" checked={veg} onChange={(e) => setVeg(e.target.checked)} /> Veg only
          </label>
        </div>
        <p role="status" className="text-[13px] text-accent empty:hidden">{note}</p>
        {picks.length === 0 && <p className="text-muted">You have used your calories for today.</p>}
        <ul className="divide-y divide-line">
          {picks.map((f) => (
            <li key={f.id} className="flex items-center justify-between gap-3 py-2.5">
              <span className="min-w-0">
                <span className="block break-words font-semibold">{f.name}</span>
                <span className="text-[13px] text-muted">{f.serving} · {kc(f.kcal)} kcal · {g1(f.protein)} g protein</span>
              </span>
              <button type="button" className="grid size-9 shrink-0 place-items-center rounded-full bg-surface2 text-accent disabled:opacity-50" disabled={busy} onClick={() => add(f)} aria-label={`Add ${f.name}`}><Icon name="plus" className="size-4" /></button>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
