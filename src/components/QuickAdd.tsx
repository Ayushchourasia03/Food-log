'use client';

import { useState } from 'react';
import { Bone } from './Skeleton';
import type { Food } from '@/lib/types';

/** Item and amount in, nutrition out. */
export function QuickAdd({ onPick }: { onPick: (f: Food) => void }) {
  const [item, setItem] = useState('');
  const [quantity, setQuantity] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setError('');
    try {
      const res = await fetch('/api/estimate', {
        method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ item, quantity }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      onPick(json.food);
      setItem(''); setQuantity('');
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : 'That did not work. Try again.');
    } finally { setBusy(false); }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-2 rounded-2xl border border-line p-3" aria-label="Add any food">
      <p className="font-semibold">Add any food</p>
      <input aria-label="What did you eat?" placeholder="What did you eat? e.g. paneer paratha" className="field-input" required minLength={2} maxLength={100} value={item} onChange={(e) => setItem(e.target.value)} />
      <input aria-label="How much?" placeholder="How much? e.g. 2 pieces, 1 bowl, 200 g" className="field-input" maxLength={60} value={quantity} onChange={(e) => setQuantity(e.target.value)} />
      <button className="btn-primary" disabled={busy}>{busy ? 'Working it out…' : 'Get nutrition'}</button>
      {busy && <Bone className="h-16" />}
      {error && <p role="alert" className="text-[13px] text-danger">{error}</p>}
      <p className="text-xs text-muted">An AI estimate. Check it before adding. Only the food and amount are sent to Google.</p>
    </form>
  );
}
