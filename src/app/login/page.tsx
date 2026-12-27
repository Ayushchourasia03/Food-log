import { redirect } from 'next/navigation';
import { getUser } from '@/lib/auth';
import { googleOrigin } from '@/lib/google';
import { AuthForm } from '@/components/AuthForm';
import { GoogleLogin } from '@/components/GoogleLogin';

export default async function Page({ searchParams }: { searchParams: Promise<{ google?: string }> }) {
  if (await getUser()) redirect('/home');
  if (await googleOrigin()) return <GoogleLogin result={(await searchParams).google} />;
  return <AuthForm mode="login" />;
}
