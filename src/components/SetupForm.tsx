'use client';

import Link from 'next/link';
import { useState, useTransition } from 'react';
import { saveProfile, skipSetup } from '@/app/setup-actions';
import { ACTIVITY, AIMS, planTargets, suggestAim, type Profile } from '@/lib/plan';

export function SetupForm({ saved, firstTime }: { saved: Profile | null; firstTime: boolean }) {
  const [sex, setSex] = useState<string>(saved?.sex ?? '');
  const [age, setAge] = useState(saved ? String(saved.age) : '');
  const [weight, setWeight] = useState(saved ? String(saved.weightKg) : '');
  const [unit, setUnit] = useState<'cm' | 'ft'>('cm');
  const [cm, setCm] = useState(saved ? String(saved.heightCm) : '');
  const [ft, setFt] = useState('');
  const [inch, setInch] = useState('');
  const [activity, setActivity] = useState<string>(saved?.activity ?? '');
  const [aim, setAim] = useState<string>(saved?.aim ?? '');
  const [target, setTarget] = useState(saved?.targetKg ? String(saved.targetKg) : '');
  const [months, setMonths] = useState(saved?.months ? String(saved.months) : '');
  const [error, setError] = useState('');
  const [pending, start] = useTransition();

  const heightCm = unit === 'cm' ? Number(cm) : ft ? Math.round((Number(ft) * 12 + Number(inch)) * 2.54) : 0;
  const profile = { sex, age: Number(age), heightCm, weightKg: Number(weight), activity, aim,
    ...(aim && aim !== 'maintain' ? { targetKg: Number(target), months: Number(months) } : {}),
  } as Profile;
  const hasTarget = aim !== 'maintain';
  const tip = Number(age) >= 18 ? suggestAim(heightCm, Number(weight)) : null;
  const complete = sex && age && weight && (unit === 'cm' ? cm : ft) && activity && aim && (!hasTarget || (target && months));
  // Under-18s are told straight away, without filling in the rest.
  const plan = complete || (sex && Number(age) > 0 && Number(age) < 18) ? planTargets(profile) : null;

  const label = 'text-[13px] text-muted';
  const field = (id: string, text: string, value: string, set: (v: string) => void) => (
    <div className="flex min-w-0 flex-1 flex-col gap-1">
      <label htmlFor={id} className={label}>{text}</label>
      <input id={id} type="number" inputMode="decimal" step="any" min={0} className="field-input" value={value} onChange={(e) => set(e.target.value)} />
    </div>
  );
  const select = (id: string, text: string, value: string, set: (v: string) => void, options: [string, string][]) => (
    <div className="flex min-w-0 flex-col gap-1">
      <label htmlFor={id} className={label}>{text}</label>
      <select id={id} className="field-input" value={value} onChange={(e) => set(e.target.value)}>
        <option value="" disabled>Choose…</option>
        {options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
      </select>
    </div>
  );

  return (
    <section className="card flex flex-col gap-3.5" aria-labelledby="setup-h">
      <div>
        <h2 id="setup-h" className="font-display text-lg font-semibold">Set your daily targets</h2>
        <p className={`mt-1 ${label}`}>Answer a few questions and we will suggest calories and nutrients for you.</p>
      </div>

      {select('sex', 'Sex (used to estimate calories)', sex, setSex, [['female', 'Female'], ['male', 'Male']])}
      <div className="flex gap-2.5">
        {field('age', 'Age (years)', age, setAge)}
        {field('weight', 'Weight (kg)', weight, setWeight)}
      </div>
      <div className="flex items-end gap-2.5">
        {unit === 'cm'
          ? field('cm', 'Height (cm)', cm, setCm)
          : <>{field('ft', 'Height (feet)', ft, setFt)}{field('inch', 'Inches', inch, setInch)}</>}
        <button type="button" className="btn-ghost shrink-0" onClick={() => setUnit(unit === 'cm' ? 'ft' : 'cm')}>
          {unit === 'cm' ? 'Use feet' : 'Use cm'}
        </button>
      </div>
      {select('activity', 'How active are you?', activity, setActivity, Object.entries(ACTIVITY).map(([v, a]) => [v, a.label]))}
      {select('aim', 'What do you want to do?', aim, setAim, Object.entries(AIMS).map(([v, a]) => [v, a.label]))}
      {aim && <p className={`-mt-2 ${label}`}>{AIMS[aim as keyof typeof AIMS].about}</p>}
      {tip && tip.aim !== aim && (
        <p className={label}>
          For your height and weight we would suggest{' '}
          <button type="button" className="link-btn" onClick={() => setAim(tip.aim)}>{AIMS[tip.aim].label}</button>.
        </p>
      )}
      {aim && hasTarget && (
        <div className="flex gap-2.5">
          {field('target', 'Target weight (kg)', target, setTarget)}
          {field('months', 'In how many months?', months, setMonths)}
        </div>
      )}
      {aim && hasTarget && tip && <p className={`-mt-2 ${label}`}>A healthy weight for your height is about {tip.low} to {tip.high} kg.</p>}

      {plan && !plan.ok && <p role="alert" className="text-[13px] text-danger">{plan.error}</p>}
      {plan?.ok && (
        <div className="rounded-xl border border-line bg-surface2 p-3" aria-live="polite">
          <p className="font-display text-2xl font-bold">{plan.goals.kcal.toLocaleString('en-IN')} kcal a day</p>
          <p className="mt-1">
            Protein {plan.goals.protein} g · Carbs {plan.goals.carbs} g · Fat {plan.goals.fat} g · Fibre {plan.goals.fibre} g
          </p>
          {plan.pace && <p className="mt-1 font-medium">{plan.pace}</p>}
          <p className={`mt-1 ${label}`}>
            You use about {plan.maintenance.toLocaleString('en-IN')} kcal a day. Your BMI is {plan.bmi}.
          </p>
          {plan.notes.map((n) => <p key={n} className={`mt-1 ${label}`}>{n}</p>)}
        </div>
      )}
      <p className={label}>
        This is an estimate, not medical advice. If you are pregnant, breastfeeding or have a health condition, ask a
        doctor before following it, especially with kidney disease, as the protein is on the high side. You can change the numbers any time under Daily targets.
      </p>
      {error && <p role="alert" className="text-[13px] text-danger">{error}</p>}

      <button
        type="button" className="btn-primary" disabled={!plan?.ok || pending}
        onClick={() => start(async () => { const res = await saveProfile(profile); if (res?.error) setError(res.error); })}
      >
        {pending ? 'Please wait…' : 'Use these targets'}
      </button>
      {firstTime
        ? <button type="button" className="link-btn self-center" disabled={pending} onClick={() => start(() => skipSetup())}>Skip for now</button>
        : <Link href="/account" className="link-btn self-center">Cancel</Link>}
    </section>
  );
}
