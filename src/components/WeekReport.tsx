'use client';

import { useEffect, useState } from 'react';
import { shiftDate, toDateStr } from '@/lib/dates';
import type { DayTotal } from '@/lib/db';
import type { Day, Weight, Workout } from '@/lib/health';
import { g1, kc } from '@/lib/nutrition';
import type { Goals } from '@/lib/types';
import { Bone } from './Skeleton';

const avg = (v: number[]) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : null);

export function WeekReport({ totals, goals, days, weights, workouts }: {
  totals: DayTotal[]; goals: Goals; days: Day[]; weights: Weight[]; workouts: Workout[];
}) {
  const [today, setToday] = useState<string | null>(null);
  useEffect(() => setToday(toDateStr(new Date())), []);
  if (!today) return <Bone className="h-96" />;

  const from = shiftDate(today, -6);
  const inWeek = (d: string) => d >= from && d <= today;
  const food = totals.filter((t) => inWeek(t.eaten_on));
  const track = days.filter((d) => inWeek(d.day));
  const moves = workouts.filter((w) => inWeek(w.day));
  const weighed = weights.filter((w) => inWeek(w.day)).sort((a, b) => a.day.localeCompare(b.day));
  const show = (n: number | null, f: (n: number) => string) => (n === null ? 'No data' : f(n));
  const change = weighed.length > 1 ? weighed.at(-1)!.kg - weighed[0].kg : null;

  const rows: [string, string][] = [
    ['Days with food logged', `${food.length} of 7`],
    ['Average calories', show(avg(food.map((f) => f.kcal)), (n) => `${kc(n)} of ${kc(goals.kcal)}`)],
    ['Average protein', show(avg(food.map((f) => f.protein)), (n) => `${g1(n)} of ${g1(goals.protein)} g`)],
    ['Days within 10% of calories', String(food.filter((f) => Math.abs(f.kcal - goals.kcal) <= goals.kcal * 0.1).length)],
    ['Days protein target reached', String(food.filter((f) => f.protein >= goals.protein).length)],
    ['Workouts', `${moves.length} (${moves.reduce((n, w) => n + w.minutes, 0)} min)`],
    ['Average water', show(avg(track.filter((d) => d.water).map((d) => d.water)), (n) => `${g1(n)} ${n === 1 ? 'glass' : 'glasses'}`)],
    ['Average sleep', show(avg(track.filter((d) => d.sleep).map((d) => d.sleep)), (n) => `${g1(n)} h`)],
    ['Average steps', show(avg(track.filter((d) => d.steps).map((d) => d.steps)), (n) => kc(n))],
    ['Weight change', show(change, (n) => `${n > 0 ? '+' : ''}${n.toFixed(1)} kg`)],
  ];
  return (
    <section className="card" aria-labelledby="week-h">
      <h2 id="week-h" className="font-display text-lg font-semibold">Last 7 days</h2>
      <dl className="mt-2 divide-y divide-line">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 py-2">
            <dt className="text-muted">{k}</dt>
            <dd className="text-right font-medium tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
