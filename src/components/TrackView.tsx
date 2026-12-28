'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { addWater, addWorkout, deleteWeight, deleteWorkout, saveDay, saveWeight } from '@/app/health-actions';
import { burned, SLEEP_GOAL, STEP_GOAL, waterGoal, WORKOUTS, type Day, type Weight, type Workout, type WorkoutKind } from '@/lib/health';
import type { Profile } from '@/lib/plan';
import { WeightChart } from './WeightChart';
import { useSaving } from './useSaved';
import { StepCounter } from './StepCounter';
import { Breathing } from './Breathing';
import { toDateStr } from '@/lib/dates';

export function TrackView({ date, day, initialWeights, initialWorkouts, profile }: {
  date: string; day?: Day; initialWeights: Weight[]; initialWorkouts: Workout[]; profile: Profile | null;
}) {
  const [msg, setMsg] = useState({ at: '', text: '' });
  const [at, setAt] = useState('');
  const { save, useSaved } = useSaving((text) => setMsg({ at, text }));
  const [water, setWater] = useSaved(day?.water ?? 0);
  const [sleep, setSleep] = useSaved(day?.sleep ? String(day.sleep) : '');
  const [steps, setSteps] = useSaved(day?.steps ? String(day.steps) : '');
  const [weights, setWeights] = useSaved(initialWeights);
  const [kg, setKg] = useState(String(initialWeights.find((w) => w.day === date)?.kg ?? ''));
  const [workouts, setWorkouts] = useSaved(initialWorkouts);
  const [kind, setKind] = useState('walk');
  const [minutes, setMinutes] = useState('30');

  const [isToday, setIsToday] = useState(false);
  useEffect(() => setIsToday(date === toDateStr(new Date())), [date]);

  const latest = weights[0];
  const goal = waterGoal(latest?.kg ?? profile?.weightKg);

  /** Says where a message belongs, so it shows under the right card. */
  function show(where: string, text = 'Saved.') { setAt(where); setMsg({ at: where, text }); }
  const status = (where: string) => <p role="status" className="min-h-[1.2em] text-[13px] text-accent">{msg.at === where ? msg.text : ''}</p>;

  function glass(n: 1 | -1) {
    setWater((w) => w + n);
    show('water');
    save(() => addWater(date, n), () => setWater((w) => w - n));
  }

  function setDayValue(field: 'sleep' | 'steps', text: string) {
    const n = Number(text), max = field === 'sleep' ? 24 : 100000;
    if (!(n >= 0 && n <= max)) { show(field, `Enter a number from 0 to ${max}.`); return; }
    const before = field === 'sleep' ? sleep : steps;
    show(field);
    save(() => saveDay(date, field, n), () => (field === 'sleep' ? setSleep : setSteps)(before));
  }

  function logWeight() {
    const v = Math.round(Number(kg) * 10) / 10;
    if (!(v >= 30 && v <= 300)) { show('weight', 'Enter your weight, 30 to 300 kg.'); return; }
    const before = weights;
    setWeights((w) => [{ day: date, kg: v }, ...w.filter((x) => x.day !== date)].sort((a, b) => b.day.localeCompare(a.day)));
    show('weight');
    save(() => saveWeight(date, v), () => setWeights(before));
  }

  function removeWeight(when: string) {
    const before = weights;
    setWeights((all) => all.filter((x) => x.day !== when));
    save(() => deleteWeight(when), () => setWeights(before));
  }

  function logWorkout() {
    const m = Math.round(Number(minutes));
    if (!(m >= 1 && m <= 600)) { show('workout', 'Enter 1 to 600 minutes.'); return; }
    const k = kind as WorkoutKind;
    const temp: Workout = { id: `tmp-${Math.random()}`, day: date, kind: k, minutes: m, kcal: burned(k, m, latest?.kg ?? profile?.weightKg ?? 70) };
    setWorkouts((all) => [...all, temp]);
    show('workout');
    save(() => addWorkout(date, k, m), () => setWorkouts((all) => all.filter((x) => x.id !== temp.id)),
      (saved) => setWorkouts((all) => all.map((x) => (x.id === temp.id ? saved : x))));
  }

  function removeWorkout(w: Workout) {
    if (w.id.startsWith('tmp-')) return; // still saving
    setWorkouts((all) => all.filter((x) => x.id !== w.id));
    save(() => deleteWorkout(date, w.id), () => setWorkouts((all) => [...all, w]));
  }

  const title = (text: string) => <h2 className="section-title">{text}</h2>;

  return (
    <>
      <section className="card flex flex-col gap-2" aria-label="Water">
        {title('Water')}
        <p><span className="font-display text-3xl font-bold tabular-nums">{water}</span> of {goal} glasses (250 ml each)</p>
        <div className="flex gap-2">
          <button type="button" className="btn-ghost" disabled={water === 0} onClick={() => glass(-1)} aria-label="Remove a glass">−</button>
          <button type="button" className="btn-primary flex-1" onClick={() => glass(1)}>+ 1 glass</button>
        </div>
        {status('water')}
      </section>

      <section className="card flex flex-col gap-2" aria-label="Sleep and steps">
        {title('Sleep and steps')}
        {isToday && <StepCounter date={date} onSaved={(total) => setSteps(String(total))} />}
        {([['sleep', `Hours slept (goal ${SLEEP_GOAL})`, sleep, setSleep], ['steps', `Steps (goal ${STEP_GOAL.toLocaleString('en-IN')})`, steps, setSteps]] as const).map(([field, label, value, set]) => (
          <form key={field} className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); setDayValue(field, value); }}>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <label htmlFor={field} className="text-[13px] text-muted">{label}</label>
              <input id={field} type="number" inputMode="decimal" min={0} step="any" required className="field-input" value={value} onChange={(e) => set(e.target.value)} />
            </div>
            <button className="btn-ghost" aria-label={`Save ${field}`}>Save</button>
          </form>
        ))}
        {status('sleep')}{status('steps')}
      </section>

      <section className="card flex flex-col gap-2" aria-label="Weight">
        {title('Weight')}
        <form
          className="flex items-end gap-2"
          onSubmit={(e) => { e.preventDefault(); logWeight(); }}
        >
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <label htmlFor="kg" className="text-[13px] text-muted">Weight on this day (kg)</label>
            <input id="kg" type="number" inputMode="decimal" min={30} max={300} step="any" required className="field-input" value={kg} onChange={(e) => setKg(e.target.value)} />
          </div>
          <button className="btn-ghost" aria-label="Save weight">Save</button>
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
              <button type="button" className="px-1 text-muted" aria-label={`Remove weight for ${w.day}`} onClick={() => removeWeight(w.day)}>×</button>
            </span>
          </div>
        ))}
      </section>

      <section className="card flex flex-col gap-2" aria-label="Workouts">
        {title('Workouts')}
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(e) => { e.preventDefault(); logWorkout(); }}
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
          <button className="btn-ghost">Add workout</button>
        </form>
        {status('workout')}
        {workouts.map((w) => (
          <div key={w.id} className="flex justify-between gap-2">
            <span>{WORKOUTS[w.kind].label}, {w.minutes} min</span>
            <span className="tabular-nums">
              {w.kcal} kcal{' '}
              <button type="button" className="px-1 text-muted" aria-label={`Remove ${WORKOUTS[w.kind].label}`} onClick={() => removeWorkout(w)}>×</button>
            </span>
          </div>
        ))}
        <p className="text-[13px] text-muted">Calories burned are a rough estimate. Your food target already allows for your usual activity.</p>
      </section>

      <Breathing />
    </>
  );
}
