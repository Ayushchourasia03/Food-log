'use client';

import { useEffect, useState } from 'react';

const PHASES = ['Breathe in', 'Hold', 'Breathe out', 'Hold'] as const;
const SECONDS = 4;

/** Box breathing: in, hold, out, hold, four seconds each. */
export function Breathing() {
  const [tick, setTick] = useState<number | null>(null);
  const on = tick !== null;

  useEffect(() => {
    if (!on) return;
    const timer = setInterval(() => setTick((t) => (t === null ? null : t + 1)), 1000);
    return () => clearInterval(timer);
  }, [on]);

  const phase = on ? Math.floor(tick / SECONDS) % 4 : 0;
  const big = on && (phase === 0 || phase === 1);

  return (
    <section className="card flex flex-col items-center gap-3" aria-label="Breathing">
      <h2 className="section-title self-start">Breathing</h2>
      <div className="grid size-36 place-items-center">
        <div
          className="grid size-32 place-items-center rounded-full bg-sleep/15 text-sleep transition-transform ease-linear"
          style={{ transform: `scale(${big ? 1.1 : 0.7})`, transitionDuration: `${SECONDS}s` }}
        >
          <span className="text-2xl font-bold tabular-nums">{on ? SECONDS - (tick % SECONDS) : ''}</span>
        </div>
      </div>
      <p className="font-semibold" aria-live="polite">{on ? PHASES[phase] : 'Take a minute to calm down'}</p>
      <button type="button" className="btn-ghost w-full" onClick={() => setTick(on ? null : 0)}>{on ? 'Stop' : 'Start'}</button>
    </section>
  );
}
