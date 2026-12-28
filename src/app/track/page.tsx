import { requireUser } from '@/lib/auth';
import { isDateStr } from '@/lib/dates';
import { getProfile, listDays, listWeights, listWorkouts } from '@/lib/db';
import { AppHeader } from '@/components/AppHeader';
import { DayNav } from '@/components/DayNav';
import { TodayRedirect } from '@/components/TodayRedirect';
import { TrackView } from '@/components/TrackView';

export const dynamic = 'force-dynamic';

export default async function TrackPage({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  const user = await requireUser();
  const { date } = await searchParams;
  if (!isDateStr(date)) return <><AppHeader active="track" /><TodayRedirect to="/track" page="track" /></>;

  const [days, weights, workouts, profile] = await Promise.all([
    listDays(user.id, date), listWeights(user.id, 30), listWorkouts(user.id, date), getProfile(user.id),
  ]);
  return (
    <>
      <AppHeader active="track" />
      <DayNav date={date} base="/track" />
      <TrackView
        key={date} date={date} day={days.find((d) => d.day === date)} initialWeights={weights}
        initialWorkouts={workouts.filter((w) => w.day === date)} profile={profile}
      />
    </>
  );
}
