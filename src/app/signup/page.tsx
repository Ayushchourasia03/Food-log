import { redirect } from 'next/navigation';
import { getUser } from '@/lib/auth';
import { googleOrigin } from '@/lib/google';
import { inviteNeeded } from '@/lib/invite';
import { AuthForm } from '@/components/AuthForm';

export default async function Page({ searchParams }: { searchParams: Promise<{ google?: string }> }) {
  if (await getUser()) redirect('/log');
  const { google } = await searchParams;
  return <AuthForm mode="signup" google={(await googleOrigin()) !== null} googleResult={google} invite={inviteNeeded()} />;
}
