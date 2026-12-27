import type { Weight } from '@/lib/health';

/** Small line chart, oldest on the left, with a dashed line for the target. */
export function WeightChart({ weights, target }: { weights: Weight[]; target?: number }) {
  if (weights.length < 2) return <p className="text-[13px] text-muted">Save your weight on two days to see a chart.</p>;
  const points = [...weights].reverse();
  const values = points.map((p) => p.kg).concat(target ? [target] : []);
  const lo = Math.min(...values) - 1, hi = Math.max(...values) + 1;
  const x = (i: number) => 40 + (i * 550) / (points.length - 1);
  const y = (v: number) => 10 + ((hi - v) / (hi - lo)) * 130;
  return (
    <svg viewBox="0 0 600 160" className="h-auto w-full" role="img" aria-label={`Weight from ${points[0].kg} kg to ${points.at(-1)!.kg} kg`}>
      {[lo + 1, hi - 1].map((v, i) => <text key={i} x={34} y={y(v) + 4} textAnchor="end" fontSize={14} fill="var(--muted)">{Math.round(v)}</text>)}
      {target && <line x1={40} x2={590} y1={y(target)} y2={y(target)} stroke="var(--muted)" strokeDasharray="5 5" />}
      <polyline points={points.map((p, i) => `${x(i)},${y(p.kg)}`).join(' ')} fill="none" stroke="var(--accent)" strokeWidth={3} />
      {points.map((p, i) => <circle key={p.day} cx={x(i)} cy={y(p.kg)} r={4} fill="var(--accent)"><title>{`${p.day}: ${p.kg} kg`}</title></circle>)}
    </svg>
  );
}
