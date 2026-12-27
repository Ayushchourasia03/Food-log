import { requireUser } from '@/lib/auth';
import { dailyTotals, getGoals, listDays, listWeights, listWorkouts } from '@/lib/db';
import { shiftDate, toDateStr } from '@/lib/dates';
import { AppHeader } from '@/components/AppHeader';
import { WeekReport } from '@/components/WeekReport';
import { TrendsView } from '@/components/TrendsView';

export const dynamic = 'force-dynamic';

export default async function TrendsPage() {
  const user = await requireUser();
  // A little more than 30 days back, so every time zone has the full range.
  const since = shiftDate(toDateStr(new Date()), -33);
  const [totals, goals, days, weights, workouts] = await Promise.all([
    dailyTotals(user.id, since), getGoals(user.id), listDays(user.id, since), listWeights(user.id, 30), listWorkouts(user.id, since),
  ]);
  return (
    <>
      <AppHeader active="report" />
      <WeekReport totals={totals} goals={goals} days={days} weights={weights} workouts={workouts} />
      <TrendsView totals={totals} goals={goals} />
    </>
  );
}
