import { redirect } from 'next/navigation';
import { getUser } from '@/lib/auth';
import { googleOrigin } from '@/lib/google';
import { AuthForm } from '@/components/AuthForm';

export default async function Page() {
  if (await getUser()) redirect('/home');
  if (await googleOrigin()) redirect('/login'); // Google makes the account the first time someone logs in.
  return <AuthForm mode="signup" />;
}
