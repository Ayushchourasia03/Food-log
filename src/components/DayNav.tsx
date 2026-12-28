'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { SkeletonBody } from './Skeleton';
import { parseDateStr, shiftDate, toDateStr } from '@/lib/dates';

const Chevron = ({ dir }: { dir: 'left' | 'right' }) => (
  <svg viewBox="0 0 24 24" className="size-[18px] fill-none stroke-current" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d={dir === 'left' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} />
  </svg>
);

export function DayNav({ date, base = '/log' }: { date: string; base?: string }) {
  const [today, setToday] = useState<string | null>(null);
  useEffect(() => setToday(toDateStr(new Date())), []);
  // Changing only the date does not show loading.tsx, so cover the old day with placeholders until the new one is in.
  const [going, setGoing] = useState('');
  useEffect(() => setGoing(''), [date]);
  const link = (d: string) => ({ href: `${base}?date=${d}`, onNavigate: () => setGoing(d) });

  const isToday = today === date;
  const label = new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'short' }).format(parseDateStr(date));
  const canNext = today !== null && date < today;
  const box = 'grid size-[38px] shrink-0 place-items-center rounded-[10px] border border-line bg-surface';

  return (
    <div className="relative flex items-center gap-2">
      {going && going !== date && (
        <div className="absolute inset-x-0 top-full z-[5] min-h-screen bg-bg pt-4">
          <SkeletonBody page={base === '/track' ? 'track' : 'food'} />
        </div>
      )}
      <Link {...link(shiftDate(date, -1))} className={box} aria-label="Previous day"><Chevron dir="left" /></Link>
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2.5 font-medium">
        <span>{isToday ? `Today, ${label.replace(/^[A-Za-z]+,?\s*/, '')}` : label}</span>
        {today && !isToday && (
          <Link {...link(today)} className="rounded-full border border-line bg-surface2 px-3 py-0.5 text-[13px] font-normal">
            Back to today
          </Link>
        )}
      </div>
      {canNext ? (
        <Link {...link(shiftDate(date, 1))} className={box} aria-label="Next day"><Chevron dir="right" /></Link>
      ) : (
        <span className={`${box} opacity-40`} aria-hidden><Chevron dir="right" /></span>
      )}
    </div>
  );
}
