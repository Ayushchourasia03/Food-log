import Link from 'next/link';
import { logOut } from '@/app/auth-actions';

export function AppHeader({ active, username }: { active: 'log' | 'trends' | 'profile' | 'setup'; username: string }) {
  const tab = (href: string, label: string, on: boolean) => (
    <Link
      href={href}
      aria-current={on ? 'page' : undefined}
      className={`rounded-full px-4 py-1.5 text-sm font-medium ${on ? 'bg-accent text-accent-fg' : 'border border-line bg-surface'}`}
    >
      {label}
    </Link>
  );
  return (
    <header className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h1 className="font-display text-2xl font-bold tracking-tight">Daily food log</h1>
        <form action={logOut} className="flex min-w-0 items-baseline gap-3">
          <Link href="/account" className="link-btn truncate" title="Your profile">{username}</Link>
          <button type="submit" className="link-btn">Log out</button>
        </form>
      </div>
      <nav className="flex gap-2" aria-label="Pages">
        {tab('/log', 'Log', active === 'log')}
        {tab('/trends', 'Trends', active === 'trends')}
        {tab('/account', 'Profile', active === 'profile')}
      </nav>
    </header>
  );
}
