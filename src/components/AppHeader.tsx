import Link from 'next/link';
import { Icon } from './Icon';
import { TabBar } from './TabBar';

const TITLES = { home: 'Today', food: 'Add food', track: 'Track', report: 'Report', profile: 'Profile', setup: 'Your goal' };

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
      <TabBar active={active} />
    </header>
  );
}
