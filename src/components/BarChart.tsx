export type Point = { label: string; value: number | null; detail: string };

/** Dependency-free SVG bar chart. Missing days show as a small tick, a dashed line marks the target. */
export function BarChart({
  points, goal, color, unit, labelEvery,
}: {
  points: Point[]; goal: number; color: string; unit: string; labelEvery: number;
}) {
  const W = 600, H = 180, L = 46, R = 8, T = 12, B = 28;
  const innerW = W - L - R, innerH = H - T - B;
  const max = Math.max(goal, ...points.map((p) => p.value ?? 0)) * 1.1 || 1;
  const y = (v: number) => T + innerH - (v / max) * innerH;
  const slot = innerW / points.length;
  const bw = Math.min(28, slot * 0.68);
  const ticks = [0, Math.round(max / 2), Math.round(max)];

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img"
      aria-label={`Daily ${unit}. ${points.map((p) => `${p.label}: ${p.detail}`).join('. ')}`}>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="var(--line)" strokeWidth={1} />
          <text x={L - 6} y={y(t) + 4} textAnchor="end" fontSize={14} fill="var(--muted)">{t}</text>
        </g>
      ))}
      {points.map((p, i) => {
        const cx = L + slot * i + slot / 2;
        return (
          <g key={i}>
            <title>{`${p.label}: ${p.detail}`}</title>
            {p.value === null ? (
              <rect x={cx - bw / 2} y={y(0) - 2} width={bw} height={2} rx={1} fill="var(--line)" />
            ) : (
              <rect x={cx - bw / 2} y={y(p.value)} width={bw} height={Math.max(2, y(0) - y(p.value))} rx={3} fill={color} />
            )}
            {i % labelEvery === 0 && (
              <text x={cx} y={H - 8} textAnchor="middle" fontSize={14} fill="var(--muted)">{p.label}</text>
            )}
          </g>
        );
      })}
      <line x1={L} x2={W - R} y1={y(goal)} y2={y(goal)} stroke="var(--fg)" strokeWidth={1} strokeDasharray="4 4" opacity={0.6} />
      <text x={W - R} y={y(goal) - 4} textAnchor="end" fontSize={14} fill="var(--fg)">target {goal}</text>
    </svg>
  );
}
