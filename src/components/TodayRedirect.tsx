'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { toDateStr } from '@/lib/dates';

/** The server does not know the visitor's time zone, so the browser picks "today". */
export function TodayRedirect({ to = '/log' }: { to?: string }) {
  const router = useRouter();
  useEffect(() => {
    router.replace(`${to}?date=${toDateStr(new Date())}`);
  }, [router, to]);
  return <p className="text-muted">Opening today…</p>;
}
