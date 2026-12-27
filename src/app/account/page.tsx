import { requireUser } from '@/lib/auth';
import { hasGoogle } from '@/lib/db';
import { googleOrigin } from '@/lib/google';
import { AppHeader } from '@/components/AppHeader';
import { GOOGLE_MESSAGES, GoogleButton } from '@/components/GoogleButton';

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ google?: string }> }) {
  const user = await requireUser();
  const { google } = await searchParams;
  const connected = await hasGoogle(user.id);
  const available = (await googleOrigin()) !== null;
  const error = GOOGLE_MESSAGES[google ?? ''];

  return (
    <>
      <AppHeader active="account" username={user.username} />
      <section className="card flex flex-col items-start gap-3">
        <h2 className="font-display text-lg font-semibold">Your account</h2>
        <p>Username: <strong>{user.username}</strong></p>
        <p className="text-sm text-muted">
          {connected
            ? 'Google is connected. You can log in with Continue with Google.'
            : available
              ? 'Connect Google to log in to this same food log without your password.'
              : 'Google sign-in is not available at this address.'}
        </p>
        {!connected && available && <GoogleButton link />}
        {error && <p role="alert" className="text-[13px] text-danger">{error}</p>}
      </section>
    </>
  );
}
