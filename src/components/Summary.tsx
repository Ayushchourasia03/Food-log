import { calorieSplit, g1, kc, totals } from '@/lib/nutrition';
import type { Entry, Goals } from '@/lib/types';

export const MACROS = [
  { key: 'protein', label: 'Protein', color: 'var(--protein)', short: 'P' },
  { key: 'carbs', label: 'Carbs', color: 'var(--carbs)', short: 'C' },
  { key: 'fat', label: 'Fat', color: 'var(--fat)', short: 'F' },
  { key: 'fibre', label: 'Fibre', color: 'var(--fibre)', short: 'Fibre' },
] as const;

function Bar({ pct, color, over, label }: { pct: number; color: string; over?: boolean; label: string }) {
  return (
    <div
      className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface2"
      role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)}
    >
      <i
        className="block h-full rounded-full transition-[width] duration-300"
        style={{ width: `${pct}%`, background: over ? 'var(--danger)' : color }}
      />
    </div>
  );
}

export function Summary({ entries, goals }: { entries: Entry[]; goals: Goals }) {
  const t = totals(entries);
  const diff = goals.kcal - t.kcal;
  const pct = Math.min(100, (t.kcal / goals.kcal) * 100);
  const split = calorieSplit(t);

  return (
    <section className="card" aria-labelledby="sum-h">
      <h2 id="sum-h" className="sr-only">Totals for the day</h2>
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <span className="font-display text-[44px] font-bold leading-none tracking-tight tabular-nums">{kc(t.kcal)}</span>{' '}
          <span className="text-muted">of <span className="tabular-nums">{kc(goals.kcal)}</span> kcal</span>
        </div>
        <div className={`font-medium tabular-nums ${diff < 0 ? 'text-danger' : ''}`}>
          {diff >= 0 ? `${kc(diff)} kcal left` : `${kc(-diff)} kcal over`}
        </div>
      </div>
      <Bar pct={pct} color="var(--accent)" over={diff < 0} label="Calories" />

      <div className="mt-5 grid gap-x-6 gap-y-3 sm:grid-cols-2">
        {MACROS.map((m) => {
          const v = t[m.key], goal = goals[m.key];
          return (
            <div key={m.key}>
              <div className="flex justify-between gap-2 text-sm">
                <b className="inline-flex items-center gap-2 font-semibold">
                  <span className="inline-block size-[9px] rounded-full" style={{ background: m.color }} />
                  {m.label}
                </b>
                <span className="tabular-nums">{g1(v)} / {g1(goal)} g</span>
              </div>
              <Bar pct={Math.min(100, (v / goal) * 100)} color={m.color} label={m.label} />
            </div>
          );
        })}
      </div>

      <div className="mt-5 border-t border-line pt-3.5">
        <div className="text-[13px] text-muted">Where the calories come from</div>
        <div className="my-2 flex h-2.5 overflow-hidden rounded-full bg-surface2">
          {split && (
            <>
              <i style={{ width: `${split.protein * 100}%`, background: 'var(--protein)' }} />
              <i style={{ width: `${split.carbs * 100}%`, background: 'var(--carbs)' }} />
              <i style={{ width: `${split.fat * 100}%`, background: 'var(--fat)' }} />
            </>
          )}
        </div>
        <div className="text-[13px] tabular-nums text-muted">
          {split
            ? `Protein ${Math.round(split.protein * 100)}%  ·  Carbs ${Math.round(split.carbs * 100)}%  ·  Fat ${Math.round(split.fat * 100)}%`
            : 'Nothing logged yet.'}
        </div>
      </div>
    </section>
  );
}
