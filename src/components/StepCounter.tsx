'use client';

import { useEffect, useRef, useState } from 'react';
import { addSteps } from '@/app/health-actions';
import { createStepDetector } from '@/lib/steps';

type Permission = { requestPermission?: () => Promise<string> };

/** Live counter for today. It only works while this screen is open: browsers stop the sensor otherwise. */
export function StepCounter({ date, onSaved }: { date: string; onSaved: (total: number) => void }) {
  const [on, setOn] = useState(false);
  const [count, setCount] = useState(0);
  const [msg, setMsg] = useState('');
  const unsaved = useRef(0);
  const saved = useRef(onSaved);
  saved.current = onSaved;

  useEffect(() => {
    if (!on) return;
    const detect = createStepDetector();
    let heard = false, saving = false;
    let lock: { release: () => Promise<void> } | null = null;

    async function flush() {
      if (saving || !unsaved.current) return;
      saving = true;
      const n = unsaved.current;
      unsaved.current = 0;
      const res = await addSteps(date, n).catch(() => null);
      if (res?.ok) saved.current(res.data);
      else { unsaved.current += n; setMsg(res?.error ?? 'No connection. Your steps will be saved when it returns.'); }
      saving = false;
    }
    function motion(e: DeviceMotionEvent) {
      const a = e.accelerationIncludingGravity;
      if (a?.x == null || a.y == null || a.z == null) return;
      heard = true;
      const n = detect(a.x, a.y, a.z, performance.now());
      if (n) { unsaved.current += n; setCount((c) => c + n); }
    }
    // Keeps the screen awake while counting, where the browser allows it.
    const awake = async () => {
      if (document.visibilityState !== 'visible') { flush(); return; }
      try { lock = await (navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<typeof lock> } }).wakeLock?.request('screen') ?? null; } catch { /* not allowed: still counts */ }
    };

    window.addEventListener('devicemotion', motion);
    document.addEventListener('visibilitychange', awake);
    awake();
    const timer = setInterval(flush, 10000);
    const check = setTimeout(() => { if (!heard) { setMsg('No motion sensor found. Open this on your phone, or type your steps below.'); setOn(false); } }, 3000);
    return () => {
      window.removeEventListener('devicemotion', motion);
      document.removeEventListener('visibilitychange', awake);
      clearInterval(timer);
      clearTimeout(check);
      lock?.release().catch(() => {});
      flush();
    };
  }, [on, date]);

  async function toggle() {
    if (on) { setOn(false); return; }
    setMsg(''); setCount(0);
    // iPhones ask for permission, and only straight after a tap.
    const ask = (window.DeviceMotionEvent as unknown as Permission | undefined)?.requestPermission;
    if (!('DeviceMotionEvent' in window) || (ask && (await ask().catch(() => 'denied')) !== 'granted')) {
      setMsg('Motion access is not available. Allow it in your browser, or type your steps below.');
      return;
    }
    setOn(true);
  }

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-line p-3">
      <button type="button" className={on ? 'btn-ghost' : 'btn-primary'} onClick={toggle}>{on ? 'Stop counting' : 'Start counting steps'}</button>
      {(on || count > 0) && <p><span className="font-display text-3xl font-bold tabular-nums">{count}</span> steps this walk</p>}
      <p className="text-[13px] text-muted">Keep this screen open while you walk. Counting pauses if the screen is off or you switch apps.</p>
      {msg && <p role="alert" className="text-[13px] text-danger">{msg}</p>}
    </div>
  );
}
