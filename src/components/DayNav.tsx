'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { parseDateStr, shiftDate, toDateStr } from '@/lib/dates';

const Chevron = ({ dir }: { dir: 'left' | 'right' }) => (
  <svg viewBox="0 0 24 24" className="size-[18px] fill-none stroke-current" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d={dir === 'left' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} />
  </svg>
);

export function DayNav({ date, base = '/log' }: { date: string; base?: string }) {
  const [today, setToday] = useState<string | null>(null);
  useEffect(() => setToday(toDateStr(new Date())), []);

  const isToday = today === date;
  const label = new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'short' }).format(parseDateStr(date));
  const canNext = today !== null && date < today;
  const box = 'grid size-[38px] shrink-0 place-items-center rounded-[10px] border border-line bg-surface';

  return (
    <div className="flex items-center gap-2">
      <Link href={`${base}?date=${shiftDate(date, -1)}`} className={box} aria-label="Previous day"><Chevron dir="left" /></Link>
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2.5 font-medium">
        <span>{isToday ? `Today, ${label.replace(/^[A-Za-z]+,?\s*/, '')}` : label}</span>
        {today && !isToday && (
          <Link href={`${base}?date=${today}`} className="rounded-full border border-line bg-surface2 px-3 py-0.5 text-[13px] font-normal">
            Back to today
          </Link>
        )}
      </div>
      {canNext ? (
        <Link href={`${base}?date=${shiftDate(date, 1)}`} className={box} aria-label="Next day"><Chevron dir="right" /></Link>
      ) : (
        <span className={`${box} opacity-40`} aria-hidden><Chevron dir="right" /></span>
      )}
    </div>
  );
}
