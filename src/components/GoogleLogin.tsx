import { InstallApp } from './InstallApp';
import { GOOGLE_MESSAGES, GoogleButton } from './GoogleButton';

/** The whole login page when Google is set up. New people get their own food log the first time. */
export function GoogleLogin({ result }: { result?: string }) {
  const error = GOOGLE_MESSAGES[result ?? ''];
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-5 pt-6">
      <h1 className="font-display text-2xl font-bold tracking-tight">Daily health log</h1>
      <section className="card flex flex-col gap-3.5">
        <h2 className="font-display text-lg font-semibold">Log in</h2>
        <GoogleButton />
        {error && <p role="alert" className="text-[13px] text-danger">{error}</p>}
      </section>
      <InstallApp />
    </div>
  );
}
