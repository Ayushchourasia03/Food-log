'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { addWorkout, deleteWeight, deleteWorkout, saveDay, saveWeight } from '@/app/health-actions';
import { SLEEP_GOAL, STEP_GOAL, waterGoal, WORKOUTS, type Day, type Weight, type Workout } from '@/lib/health';
import type { Profile } from '@/lib/plan';
import { WeightChart } from './WeightChart';
import { StepCounter } from './StepCounter';
import { Breathing } from './Breathing';
import { toDateStr } from '@/lib/dates';

export function TrackView({ date, day, initialWeights, initialWorkouts, profile }: {
  date: string; day?: Day; initialWeights: Weight[]; initialWorkouts: Workout[]; profile: Profile | null;
}) {
  const [water, setWater] = useState(day?.water ?? 0);
  const [sleep, setSleep] = useState(day?.sleep ? String(day.sleep) : '');
  const [steps, setSteps] = useState(day?.steps ? String(day.steps) : '');
  const [weights, setWeights] = useState(initialWeights);
  const [kg, setKg] = useState(String(initialWeights.find((w) => w.day === date)?.kg ?? ''));
  const [workouts, setWorkouts] = useState(initialWorkouts);
  const [kind, setKind] = useState('walk');
  const [minutes, setMinutes] = useState('30');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({ at: '', text: '' });

  const [isToday, setIsToday] = useState(false);
  useEffect(() => setIsToday(date === toDateStr(new Date())), [date]);

  const latest = weights[0];
  const goal = waterGoal(latest?.kg ?? profile?.weightKg);

  async function save<T>(at: string, work: () => Promise<{ ok: true; data: T } | { ok: false; error: string }>, done: (d: T) => void) {
    setBusy(true);
    const res = await work();
    if (res.ok) { done(res.data); setMsg({ at, text: 'Saved.' }); } else setMsg({ at, text: res.error });
    setBusy(false);
  }
  const status = (at: string) => <p role="status" className="min-h-[1.2em] text-[13px] text-accent">{msg.at === at ? msg.text : ''}</p>;
  const setGlasses = (n: number) => save('water', () => saveDay(date, 'water', n), setWater);
  const title = (text: string) => <h2 className="section-title">{text}</h2>;

  return (
    <>
      <section className="card flex flex-col gap-2" aria-label="Water">
        {title('Water')}
        <p><span className="font-display text-3xl font-bold tabular-nums">{water}</span> of {goal} glasses (250 ml each)</p>
        <div className="flex gap-2">
          <button type="button" className="btn-ghost" disabled={busy || water === 0} onClick={() => setGlasses(water - 1)} aria-label="Remove a glass">−</button>
          <button type="button" className="btn-primary flex-1" disabled={busy} onClick={() => setGlasses(water + 1)}>+ 1 glass</button>
        </div>
        {status('water')}
      </section>

      <section className="card flex flex-col gap-2" aria-label="Sleep and steps">
        {title('Sleep and steps')}
        {isToday && <StepCounter date={date} onSaved={(total) => setSteps(String(total))} />}
        {([['sleep', `Hours slept (goal ${SLEEP_GOAL})`, sleep, setSleep], ['steps', `Steps (goal ${STEP_GOAL.toLocaleString('en-IN')})`, steps, setSteps]] as const).map(([field, label, value, set]) => (
          <form key={field} className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); save(field, () => saveDay(date, field, Number(value)), (v) => set(String(v))); }}>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <label htmlFor={field} className="text-[13px] text-muted">{label}</label>
              <input id={field} type="number" inputMode="decimal" min={0} step="any" required className="field-input" value={value} onChange={(e) => set(e.target.value)} />
            </div>
            <button className="btn-ghost" disabled={busy} aria-label={`Save ${field}`}>Save</button>
          </form>
        ))}
        {status('sleep')}{status('steps')}
      </section>

      <section className="card flex flex-col gap-2" aria-label="Weight">
        {title('Weight')}
        <form
          className="flex items-end gap-2"
          onSubmit={(e) => { e.preventDefault(); save('weight', () => saveWeight(date, Number(kg)), (v) => setWeights((w) => [{ day: date, kg: v }, ...w.filter((x) => x.day !== date)].sort((a, b) => b.day.localeCompare(a.day)))); }}
        >
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <label htmlFor="kg" className="text-[13px] text-muted">Weight on this day (kg)</label>
            <input id="kg" type="number" inputMode="decimal" min={30} max={300} step="any" required className="field-input" value={kg} onChange={(e) => setKg(e.target.value)} />
          </div>
          <button className="btn-ghost" disabled={busy} aria-label="Save weight">Save</button>
        </form>
        {status('weight')}
        {latest && profile?.targetKg && (
          <p className="font-medium">
            {Math.abs(latest.kg - profile.targetKg) < 0.5 ? 'You are at your target weight.' : `${Math.abs(latest.kg - profile.targetKg).toFixed(1)} kg to your target of ${profile.targetKg} kg.`}
          </p>
        )}
        {latest && profile && Math.abs(latest.kg - profile.weightKg) >= 2 && (
          <p className="text-[13px] text-muted">Your weight has changed. <Link href="/setup" className="underline">Update your targets</Link>.</p>
        )}
        <WeightChart weights={weights} target={profile?.targetKg} />
        {weights.slice(0, 5).map((w) => (
          <div key={w.day} className="flex justify-between gap-2 text-sm">
            <span className="text-muted">{w.day}</span>
            <span className="tabular-nums">
              {w.kg} kg{' '}
              <button type="button" className="px-1 text-muted" aria-label={`Remove weight for ${w.day}`} onClick={() => save('weight', () => deleteWeight(w.day), () => setWeights((all) => all.filter((x) => x.day !== w.day)))}>×</button>
            </span>
          </div>
        ))}
      </section>

      <section className="card flex flex-col gap-2" aria-label="Workouts">
        {title('Workouts')}
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(e) => { e.preventDefault(); save('workout', () => addWorkout(date, kind, Number(minutes)), (w) => setWorkouts((all) => [...all, w])); }}
        >
          <div className="flex min-w-0 basis-full flex-col gap-1">
            <label htmlFor="kind" className="text-[13px] text-muted">Exercise</label>
            <select id="kind" className="field-input" value={kind} onChange={(e) => setKind(e.target.value)}>
              {Object.entries(WORKOUTS).map(([v, w]) => <option key={v} value={v}>{w.label}</option>)}
            </select>
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <label htmlFor="minutes" className="text-[13px] text-muted">Minutes</label>
            <input id="minutes" type="number" inputMode="numeric" min={1} max={600} required className="field-input" value={minutes} onChange={(e) => setMinutes(e.target.value)} />
          </div>
          <button className="btn-ghost" disabled={busy}>Add workout</button>
        </form>
        {status('workout')}
        {workouts.map((w) => (
          <div key={w.id} className="flex justify-between gap-2">
            <span>{WORKOUTS[w.kind].label}, {w.minutes} min</span>
            <span className="tabular-nums">
              {w.kcal} kcal{' '}
              <button type="button" className="px-1 text-muted" aria-label={`Remove ${WORKOUTS[w.kind].label}`} onClick={() => save('workout', () => deleteWorkout(date, w.id), () => setWorkouts((all) => all.filter((x) => x.id !== w.id)))}>×</button>
            </span>
          </div>
        ))}
        <p className="text-[13px] text-muted">Calories burned are a rough estimate. Your food target already allows for your usual activity.</p>
      </section>

      <Breathing />
    </>
  );
}
