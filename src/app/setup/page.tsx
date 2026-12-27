import { requireUser } from '@/lib/auth';
import { getProfile, hasGoals } from '@/lib/db';
import { AppHeader } from '@/components/AppHeader';
import { SetupForm } from '@/components/SetupForm';

export const dynamic = 'force-dynamic';

export default async function SetupPage() {
  const user = await requireUser();
  const [profile, has] = await Promise.all([getProfile(user.id), hasGoals(user.id)]);
  return (
    <>
      <AppHeader active="setup" username={user.username} />
      <SetupForm saved={profile} firstTime={!has} />
    </>
  );
}
