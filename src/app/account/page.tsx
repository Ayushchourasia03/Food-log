import Link from 'next/link';
import { deleteAccount, logOut } from '@/app/auth-actions';
import { requireUser } from '@/lib/auth';
import { getGoals, getProfile, hasGoogle, joinedOn } from '@/lib/db';
import { googleOrigin } from '@/lib/google';
import { ACTIVITY, AIMS, planTargets } from '@/lib/plan';
import { InstallApp } from '@/components/InstallApp';
import { AppHeader } from '@/components/AppHeader';
import { GOOGLE_MESSAGES, GoogleButton } from '@/components/GoogleButton';

export const dynamic = 'force-dynamic';

function Details({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <section className="card">
      <h2 className="section-title">{title}</h2>
      <dl className="mt-2 divide-y divide-line">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 py-2">
            <dt className="text-muted">{k}</dt>
            <dd className="text-right font-medium break-words">{v}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

const feet = (cm: number) => {
  const inches = Math.round(cm / 2.54);
  return `${Math.floor(inches / 12)} ft ${inches % 12} in`;
};

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ google?: string; delete?: string }> }) {
  const user = await requireUser();
  const { google, delete: asked } = await searchParams;
  const [profile, goals, connected, joined] = await Promise.all([
    getProfile(user.id), getGoals(user.id), hasGoogle(user.id), joinedOn(user.id),
  ]);
  const available = (await googleOrigin()) !== null;
  const error = GOOGLE_MESSAGES[google ?? ''];
  const plan = profile ? planTargets(profile) : null;
  const differs = plan?.ok && (Object.keys(goals) as (keyof typeof goals)[]).some((k) => plan.goals[k] !== goals[k]);

  return (
    <>
      <AppHeader active="profile" />

      <Details title="Account" rows={[
        ['Username', user.username],
        ['Member since', joined],
        ['Google', connected ? 'Connected' : 'Not connected'],
      ]} />
      {!connected && available && <GoogleButton link />}
      {error && <p role="alert" className="text-[13px] text-danger">{error}</p>}

      {profile ? (
        <>
          <Details title="Your details" rows={[
            ['Sex', profile.sex === 'male' ? 'Male' : 'Female'],
            ['Age', `${profile.age} years`],
            ['Height', `${profile.heightCm} cm (${feet(profile.heightCm)})`],
            ['Weight', `${profile.weightKg} kg`],
            ...(plan?.ok ? [['BMI', String(plan.bmi)] as [string, string]] : []),
            ['Activity', ACTIVITY[profile.activity].label],
          ]} />
          <Details title="Your goal" rows={[
            ['Aim', AIMS[profile.aim].label],
            ...(profile.targetKg ? [['Target weight', `${profile.targetKg} kg`] as [string, string]] : []),
            ...(profile.months ? [['Time you chose', `${profile.months} ${profile.months > 1 ? 'months' : 'month'}`] as [string, string]] : []),
            ...(plan?.ok && plan.pace ? [['Expected pace', plan.pace] as [string, string]] : []),
          ]} />
        </>
      ) : (
        <p className="card text-muted">You have not added your height, weight or goal yet.</p>
      )}

      <Details title="Daily targets" rows={[
        ['Calories', `${goals.kcal.toLocaleString('en-IN')} kcal`],
        ['Protein', `${goals.protein} g`],
        ['Carbs', `${goals.carbs} g`],
        ['Fat', `${goals.fat} g`],
        ['Fibre', `${goals.fibre} g`],
      ]} />
      {differs && plan?.ok && (
        <p className="text-[13px] text-muted">
          We now suggest {plan.goals.kcal.toLocaleString('en-IN')} kcal and {plan.goals.protein} g protein for your details.
          To use that, open the button below and tap Use these targets.
        </p>
      )}

      <Link href="/setup" className="btn-primary">{profile ? 'Edit details and goal' : 'Add your details'}</Link>
      <InstallApp />

      <section className="card flex flex-col gap-3">
        <h2 className="section-title">Your data</h2>
        {/* A plain link: it downloads a file rather than opening a page. */}
        <a href="/api/export" download className="btn-ghost">Download my data</a>
        <details open={asked === 'confirm'}>
          <summary className="cursor-pointer text-sm font-semibold text-danger">Delete account</summary>
          <form action={deleteAccount} className="mt-3 flex flex-col gap-2">
            <label htmlFor="confirm" className="text-[13px] text-muted">This removes your account and everything in it for good. Type DELETE to confirm.</label>
            <input id="confirm" name="confirm" className="field-input" autoComplete="off" required />
            {asked === 'confirm' && <p role="alert" className="text-[13px] text-danger">Type DELETE in capital letters.</p>}
            <button type="submit" className="btn-ghost text-danger">Delete my account</button>
          </form>
        </details>
      </section>

      <p className="px-1 text-[13px] text-muted">
        Calories, nutrients and calories burned are estimates, not medical advice. Your data is stored in this app&apos;s
        database, which its owner can access.
      </p>
      <form action={logOut} className="flex">
        <button type="submit" className="btn-ghost w-full text-danger">Log out</button>
      </form>
    </>
  );
}
