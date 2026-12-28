import Link from 'next/link';
import { Icon } from './Icon';

const TABS = [
  ['home', '/home', 'Home'], ['food', '/log', 'Food'], ['track', '/track', 'Track'], ['report', '/trends', 'Report'],
] as const;
const TITLES = { home: 'Today', food: 'Food', track: 'Track', report: 'Report', profile: 'Profile', setup: 'Your goal' };

export function AppHeader({ active }: { active: keyof typeof TITLES }) {
  return (
    <header>
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-[28px] font-bold tracking-tight">{TITLES[active]}</h1>
        <Link
          href="/account" aria-label="Profile" aria-current={active === 'profile' ? 'page' : undefined}
          className={`grid size-11 place-items-center rounded-full ${active === 'profile' ? 'bg-accent text-accent-fg' : 'bg-surface'}`}
          style={{ boxShadow: 'var(--shadow)' }}
        >
          <Icon name="user" />
        </Link>
      </div>
      <nav aria-label="Pages" className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
        <div className="mx-auto flex max-w-2xl">
          {TABS.map(([id, href, label]) => (
            <Link
              key={id} href={href} aria-current={active === id ? 'page' : undefined}
              className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-semibold ${active === id ? 'text-accent' : 'text-muted'}`}
            >
              <span className={`rounded-full px-4 py-1 ${active === id ? 'bg-accent/12' : ''}`}><Icon name={id} className="size-[22px]" /></span>
              {label}
            </Link>
          ))}
        </div>
      </nav>
    </header>
  );
}
