'use client';

import { useEffect, useMemo, useState } from 'react';
import { parseDateStr, shiftDate, toDateStr } from '@/lib/dates';
import { g1, kc } from '@/lib/nutrition';
import type { Goals } from '@/lib/types';
import type { DayTotal } from '@/lib/db';
import { BarChart, type Point } from './BarChart';
import { Bone } from './Skeleton';

const CHARTS = [
  { key: 'kcal', label: 'Calories', unit: 'kcal', color: 'var(--accent)' },
  { key: 'protein', label: 'Protein', unit: 'g', color: 'var(--protein)' },
  { key: 'carbs', label: 'Carbs', unit: 'g', color: 'var(--carbs)' },
  { key: 'fat', label: 'Fat', unit: 'g', color: 'var(--fat)' },
  { key: 'fibre', label: 'Fibre', unit: 'g', color: 'var(--fibre)' },
] as const;

export function TrendsView({ totals, goals }: { totals: DayTotal[]; goals: Goals }) {
  const [days, setDays] = useState<7 | 30>(7);
  const [today, setToday] = useState<string | null>(null);
  useEffect(() => setToday(toDateStr(new Date())), []);

  const byDay = useMemo(() => new Map(totals.map((t) => [t.eaten_on, t])), [totals]);
  const range = useMemo(() => {
    if (!today) return [];
    return Array.from({ length: days }, (_, i) => shiftDate(today, i - (days - 1)));
  }, [today, days]);

  if (!today) return <Bone className="h-48" />;

  const logged = range.filter((d) => byDay.has(d));

  return (
    <>
      <div className="flex gap-2" role="group" aria-label="Range">
        {([7, 30] as const).map((n) => (
          <button
            key={n} type="button" aria-pressed={days === n} onClick={() => setDays(n)}
            className={`rounded-full border px-4 py-1.5 text-sm ${days === n ? 'border-accent bg-accent text-accent-fg' : 'border-line bg-surface'}`}
          >Last {n} days</button>
        ))}
      </div>
      <p className="text-sm text-muted">
        {logged.length === 0
          ? 'No food logged in this range yet. Log a meal and it shows up here.'
          : `${logged.length} of ${days} days logged. Averages count only days you logged.`}
      </p>

      {CHARTS.map((c) => {
        const vals = logged.map((d) => byDay.get(d)![c.key]);
        const avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
        const points: Point[] = range.map((d) => {
          const dt = parseDateStr(d);
          const row = byDay.get(d);
          return {
            label: days === 7
              ? new Intl.DateTimeFormat('en-IN', { weekday: 'short' }).format(dt)
              : String(dt.getDate()),
            value: row ? row[c.key] : null,
            detail: row ? `${c.key === 'kcal' ? kc(row[c.key]) : g1(row[c.key])} ${c.unit}` : 'nothing logged',
          };
        });
        return (
          <section key={c.key} className="card" aria-label={c.label}>
            <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="inline-flex items-center gap-2 font-display text-base font-semibold">
                <span className="inline-block size-[9px] rounded-full" style={{ background: c.color }} />
                {c.label}
              </h2>
              <span className="text-sm tabular-nums text-muted">
                {avg === null ? 'No data' : `Average ${c.key === 'kcal' ? kc(avg) : g1(avg)} ${c.unit}`}
              </span>
            </div>
            <BarChart
              points={points} goal={goals[c.key]} color={c.color} unit={c.label}
              labelEvery={days === 7 ? 1 : 5}
            />
          </section>
        );
      })}
    </>
  );
}
