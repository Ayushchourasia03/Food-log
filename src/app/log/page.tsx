import { requireUser } from '@/lib/auth';
import { isDateStr } from '@/lib/dates';
import { getGoals, listCustomFoods, listEntries } from '@/lib/db';
import { AppHeader } from '@/components/AppHeader';
import { TodayRedirect } from '@/components/TodayRedirect';
import { Tracker } from '@/components/Tracker';

export const dynamic = 'force-dynamic';

export default async function LogPage({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  const user = await requireUser();
  const { date } = await searchParams;

  if (!isDateStr(date)) {
    return (
      <>
        <AppHeader active="log" username={user.username} />
        <TodayRedirect />
      </>
    );
  }

  return (
    <>
      <AppHeader active="log" username={user.username} />
      <Tracker
        key={date} date={date} initialEntries={listEntries(user.id, date)} initialGoals={getGoals(user.id)}
        initialCustom={listCustomFoods(user.id)}
      />
    </>
  );
}
