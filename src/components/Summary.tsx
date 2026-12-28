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

function Ring({ pct, over, children }: { pct: number; over: boolean; children: React.ReactNode }) {
  const r = 52, c = 2 * Math.PI * r;
  return (
    <div
      className="relative grid size-32 shrink-0 sm:size-40 place-items-center"
      role="progressbar" aria-label="Calories" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)}
    >
      <svg viewBox="0 0 120 120" className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx="60" cy="60" r={r} fill="none" stroke="var(--surface-2)" strokeWidth="11" />
        {pct > 0 && (
          <circle cx="60" cy="60" r={r} fill="none" stroke={over ? 'var(--danger)' : 'var(--accent)'} strokeWidth="11" strokeLinecap="round" strokeDasharray={`${(pct / 100) * c} ${c}`} />
        )}
      </svg>
      <div className="text-center">{children}</div>
    </div>
  );
}

/** `detail` adds fibre and the calorie split, for the food page. */
export function Summary({ entries, goals, detail = true }: { entries: Entry[]; goals: Goals; detail?: boolean }) {
  const t = totals(entries);
  const diff = goals.kcal - t.kcal;
  const pct = Math.min(100, (t.kcal / goals.kcal) * 100);
  const split = calorieSplit(t);

  return (
    <section className="card" aria-labelledby="sum-h">
      <h2 id="sum-h" className="sr-only">Totals for the day</h2>
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-4 sm:gap-x-6">
        <Ring pct={pct} over={diff < 0}>
          <span className="block text-[30px] font-bold leading-none tracking-tight tabular-nums">{kc(t.kcal)}</span>
          <span className="text-xs text-muted">of {kc(goals.kcal)} kcal</span>
        </Ring>
        <div className="flex min-w-[9rem] flex-1 flex-col gap-3">
          {MACROS.filter((m) => detail || m.key !== 'fibre').map((m) => (
            <div key={m.key}>
              <div className="flex justify-between gap-2 text-[13px]">
                <b className="font-semibold">{m.label}</b>
                <span className="whitespace-nowrap tabular-nums text-muted">{g1(t[m.key])} / {g1(goals[m.key])} g</span>
              </div>
              <Bar pct={Math.min(100, (t[m.key] / goals[m.key]) * 100)} color={m.color} label={m.label} />
            </div>
          ))}
        </div>
      </div>
      <p className={`mt-4 text-center text-sm font-semibold tabular-nums ${diff < 0 ? 'text-danger' : ''}`}>
        {diff >= 0 ? `${kc(diff)} kcal left` : `${kc(-diff)} kcal over`}
      </p>
      {detail && (
        <p className="mt-1 text-center text-[13px] tabular-nums text-muted">
          {split
            ? `Calories from protein ${Math.round(split.protein * 100)}%, carbs ${Math.round(split.carbs * 100)}%, fat ${Math.round(split.fat * 100)}%`
            : 'Nothing logged yet.'}
        </p>
      )}
    </section>
  );
}
