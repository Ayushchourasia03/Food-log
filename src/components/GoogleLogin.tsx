import { InstallApp } from './InstallApp';
import { GOOGLE_MESSAGES, GoogleButton } from './GoogleButton';

/** The whole login page when Google is set up. New people get their own food log the first time. */
export function GoogleLogin({ result }: { result?: string }) {
  const error = GOOGLE_MESSAGES[result ?? ''];
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-5 pt-6">
      <div className="flex flex-col items-center gap-3 pt-8 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icon-192.png" alt="" width={72} height={72} className="rounded-[20px]" />
        <h1 className="text-[28px] font-bold tracking-tight">Daily health log</h1>
        <p className="text-muted">Food, water, sleep, steps and weight in one place.</p>
      </div>
      <section className="card flex flex-col gap-3" aria-label="Log in">
        <GoogleButton />
        {error && <p role="alert" className="text-[13px] text-danger">{error}</p>}
      </section>
      <InstallApp />
    </div>
  );
}
