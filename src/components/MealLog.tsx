import { g1, kc, totals } from '@/lib/nutrition';
import { MEALS, type Entry } from '@/lib/types';
import { MACROS } from './Summary';

export function MealLog({ entries, onRemove }: { entries: Entry[]; onRemove: (id: string) => void }) {
  if (!entries.length) {
    return (
      <p className="rounded-2xl border border-dashed border-line p-4 text-muted">
        Nothing logged for this day. Pick a food above to start.
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-3.5">
      {MEALS.map((meal) => {
        const list = entries.filter((e) => e.meal === meal);
        if (!list.length) return null;
        return (
          <section key={meal} className="overflow-hidden rounded-2xl border border-line bg-surface">
            <div className="flex items-baseline justify-between bg-surface2 px-3.5 py-2.5">
              <h3 className="font-display text-[15px] font-semibold">{meal}</h3>
              <span className="text-[13px] tabular-nums text-muted">{kc(totals(list).kcal)} kcal</span>
            </div>
            <ul>
              {list.map((e) => (
                <li key={e.id} className="flex items-start gap-2.5 border-t border-line px-3.5 py-2.5 first:border-t-0">
                  <div className="min-w-0 flex-1">
                    <div className="break-words font-medium">{e.name}</div>
                    <div className="text-[13px] text-muted">{e.qty === 1 ? '' : `${g1(e.qty)} × `}{e.serving}</div>
                    <div className="mt-0.5 flex flex-wrap gap-x-3 text-[12.5px] tabular-nums text-muted">
                      {MACROS.map((m) => (
                        <span key={m.key} className="inline-flex items-center gap-1.5">
                          <span className="inline-block size-[7px] rounded-full" style={{ background: m.color }} />
                          {m.short} {g1(e[m.key] * e.qty)}g
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="font-semibold tabular-nums">{kc(e.kcal * e.qty)}</div>
                  <button
                    type="button" onClick={() => onRemove(e.id)} aria-label={`Remove ${e.name}`}
                    className="pl-1.5 text-xl leading-none text-muted hover:text-danger"
                  >×</button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
