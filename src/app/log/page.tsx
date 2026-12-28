import { redirect } from 'next/navigation';
import { requireUser } from '@/lib/auth';
import { isDateStr } from '@/lib/dates';
import { getGoals, hasGoals, listCustomFoods, listEntries, listMeals } from '@/lib/db';
import { estimateAvailable } from '@/lib/estimate';
import { AppHeader } from '@/components/AppHeader';
import { TodayRedirect } from '@/components/TodayRedirect';
import { Tracker } from '@/components/Tracker';

export const dynamic = 'force-dynamic';

export default async function LogPage({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  const user = await requireUser();
  const { date } = await searchParams;
  if (!(await hasGoals(user.id))) redirect('/setup'); // first visit: ask before showing the log

  if (!isDateStr(date)) {
    return (
      <>
        <AppHeader active="food" />
        <TodayRedirect />
      </>
    );
  }

  const [entries, goals, custom, meals] = await Promise.all([
    listEntries(user.id, date), getGoals(user.id), listCustomFoods(user.id), listMeals(user.id),
  ]);
  return (
    <>
      <AppHeader active="food" />
      <Tracker
        key={date} date={date} initialEntries={entries} initialGoals={goals}
        initialCustom={custom} savedMeals={meals} smart={estimateAvailable()}
      />
    </>
  );
}
