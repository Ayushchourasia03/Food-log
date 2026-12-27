import Link from 'next/link';

const ICONS = {
  home: 'M3 11l9-8 9 8v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z',
  food: 'M7 3v8m-3-8v5a3 3 0 006 0V3M7 11v10m10-18c-2 1-3 4-3 7s1 4 3 4v7',
  track: 'M3 12h4l3-8 4 16 3-8h4',
  report: 'M5 21V10m7 11V3m7 18v-7',
};

const TABS = [
  ['home', '/home', 'Home'], ['food', '/log', 'Food'], ['track', '/track', 'Track'], ['report', '/trends', 'Report'],
] as const;

export function AppHeader({ active }: { active: keyof typeof ICONS | 'profile' | 'setup' }) {
  return (
    <header>
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold tracking-tight">Daily health log</h1>
        <Link
          href="/account" aria-current={active === 'profile' ? 'page' : undefined}
          className={`rounded-full px-4 py-1.5 text-sm font-medium ${active === 'profile' ? 'bg-accent text-accent-fg' : 'border border-line bg-surface'}`}
        >
          Profile
        </Link>
      </div>
      <nav aria-label="Pages" className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto flex max-w-2xl">
          {TABS.map(([id, href, label]) => (
            <Link
              key={id} href={href} aria-current={active === id ? 'page' : undefined}
              className={`flex flex-1 flex-col items-center gap-1 py-2 text-xs font-medium ${active === id ? 'text-accent' : 'text-muted'}`}
            >
              <svg viewBox="0 0 24 24" className="size-6 fill-none stroke-current" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d={ICONS[id]} />
              </svg>
              {label}
            </Link>
          ))}
        </div>
      </nav>
    </header>
  );
}
