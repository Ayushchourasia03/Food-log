'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { toDateStr } from '@/lib/dates';
import { Icon } from './Icon';

const TABS = [
  ['home', '/home', 'Home'], ['food', '/log', 'Food'], ['track', '/track', 'Track'], ['report', '/trends', 'Report'],
] as const;

export function TabBar({ active }: { active: string }) {
  // Linking straight to today's page saves a second trip, and lets it be loaded before the tap.
  const [today, setToday] = useState('');
  useEffect(() => setToday(toDateStr(new Date())), []);

  return (
    <nav aria-label="Pages" className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
      <div className="mx-auto flex max-w-2xl">
        {TABS.map(([id, href, label]) => (
          <Link
            key={id} href={today && id !== 'report' ? `${href}?date=${today}` : href} prefetch={Boolean(today)}
            aria-current={active === id ? 'page' : undefined}
            className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-semibold active:opacity-60 ${active === id ? 'text-accent' : 'text-muted'}`}
          >
            <span className={`rounded-full px-4 py-1 ${active === id ? 'bg-accent/12' : ''}`}><Icon name={id} className="size-[22px]" /></span>
            {label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
