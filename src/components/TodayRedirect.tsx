'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { toDateStr } from '@/lib/dates';
import { SkeletonBody, type Page } from './Skeleton';

/** The server does not know the visitor's time zone, so the browser picks "today". */
export function TodayRedirect({ to = '/log', page = 'food' }: { to?: string; page?: Page }) {
  const router = useRouter();
  useEffect(() => {
    router.replace(`${to}?date=${toDateStr(new Date())}`);
  }, [router, to]);
  return <SkeletonBody page={page} />;
}
