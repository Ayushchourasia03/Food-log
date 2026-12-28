import { redirect } from 'next/navigation';
import { requireUser } from '@/lib/auth';
import { isDateStr, shiftDate } from '@/lib/dates';
import { dailyTotals, getGoals, getProfile, hasGoals, listCustomFoods, listDays, listEntries, listWeights, listWorkouts } from '@/lib/db';
import { AppHeader } from '@/components/AppHeader';
import { HomeView } from '@/components/HomeView';
import { TodayRedirect } from '@/components/TodayRedirect';

export const dynamic = 'force-dynamic';

export default async function HomePage({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  const user = await requireUser();
  if (!(await hasGoals(user.id))) redirect('/setup');
  const { date } = await searchParams;
  if (!isDateStr(date)) return <><AppHeader active="home" /><TodayRedirect to="/home" page="home" /></>;

  const [entries, goals, custom, days, weights, workouts, totals, profile] = await Promise.all([
    listEntries(user.id, date), getGoals(user.id), listCustomFoods(user.id), listDays(user.id, date),
    listWeights(user.id, 1), listWorkouts(user.id, date), dailyTotals(user.id, shiftDate(date, -365)), getProfile(user.id),
  ]);
  return (
    <>
      <AppHeader active="home" />
      <HomeView
        key={date} date={date} initialEntries={entries} goals={goals} custom={custom}
        day={days.find((d) => d.day === date)} weight={weights[0]?.kg ?? profile?.weightKg}
        workouts={workouts.filter((w) => w.day === date)} loggedDays={totals.map((t) => t.eaten_on)}
      />
    </>
  );
}
