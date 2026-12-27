import Link from 'next/link';

export function AppHeader({ active }: { active: 'log' | 'trends' | 'profile' | 'setup' }) {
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
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold tracking-tight">Daily food log</h1>
        {tab('/account', 'Profile', active === 'profile')}
      </div>
      <nav className="flex gap-2" aria-label="Pages">
        {tab('/log', 'Log', active === 'log')}
        {tab('/trends', 'Trends', active === 'trends')}
      </nav>
    </header>
  );
}
