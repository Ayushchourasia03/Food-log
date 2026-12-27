import { requireUser } from '@/lib/auth';
import { dailyTotals, getGoals } from '@/lib/db';
import { shiftDate, toDateStr } from '@/lib/dates';
import { AppHeader } from '@/components/AppHeader';
import { TrendsView } from '@/components/TrendsView';

export const dynamic = 'force-dynamic';

export default async function TrendsPage() {
  const user = await requireUser();
  // A little more than 30 days back, so every time zone has the full range.
  const since = shiftDate(toDateStr(new Date()), -33);
  const [totals, goals] = await Promise.all([dailyTotals(user.id, since), getGoals(user.id)]);
  return (
    <>
      <AppHeader active="trends" username={user.username} />
      <TrendsView totals={totals} goals={goals} />
    </>
  );
}
