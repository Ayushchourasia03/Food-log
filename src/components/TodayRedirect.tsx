'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { toDateStr } from '@/lib/dates';

/** The server does not know the visitor's time zone, so the browser picks "today". */
export function TodayRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace(`/log?date=${toDateStr(new Date())}`);
  }, [router]);
  return <p className="text-muted">Opening today…</p>;
}
