'use client';

import { useCallback, useRef, useState } from 'react';
import { BarcodeScan } from './BarcodeScan';
import { Icon, type IconName } from './Icon';
import { Bone } from './Skeleton';
import { useSpeech } from './useSpeech';
import { shrinkPhoto } from '@/lib/photo';
import type { Food } from '@/lib/types';

type Mode = '' | 'speak' | 'photo' | 'barcode' | 'describe';

function Tile({ icon, label, on, disabled, onClick }: { icon: IconName; label: string; on: boolean; disabled: boolean; onClick: () => void }) {
  return (
    <button
      type="button" aria-pressed={on} disabled={disabled} onClick={onClick}
      className={`flex min-w-0 flex-col items-center gap-1.5 rounded-2xl px-1 py-3 text-[13px] font-semibold transition active:scale-95 disabled:opacity-50 ${on ? 'bg-accent text-accent-fg' : 'bg-surface2'}`}
    >
      <span className={`grid size-11 place-items-center rounded-full ${on ? 'bg-accent-fg/20' : 'bg-surface text-accent'}`}><Icon name={icon} className="size-6" /></span>
      {label}
    </button>
  );
}

/**
 * The quick ways to add food: say it, photograph it, scan its barcode or describe it. All but the barcode
 * need the AI key (`smart`).
 */
export function QuickAdd({ onPick, smart }: { onPick: (f: Food) => void; smart: boolean }) {
  const [mode, setMode] = useState<Mode>('');
  const [item, setItem] = useState('');
  const [quantity, setQuantity] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [seen, setSeen] = useState(false);
  const running = useRef(false);
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);

  /** One lookup at a time, with a message while it runs and if it fails. */
  const run = useCallback(async (message: string, work: () => Promise<void>) => {
    if (running.current) return;
    running.current = true;
    setBusy(message); setError(''); setSeen(false);
    try {
      await work();
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : 'That did not work. Try again.');
    } finally { running.current = false; setBusy(''); }
  }, []);

  async function read(res: Response) {
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.food) throw new Error(json.error);
    return json.food as Food;
  }
  const estimate = async (body: { item?: string; quantity?: string; photo?: string }) => read(await fetch('/api/estimate', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
  }));

  const send = (what: string, amount: string) => run('Working it out…', async () => {
    onPick(await estimate({ item: what, quantity: amount }));
    setItem(''); setQuantity('');
  });

  const onCode = useCallback((code: string) => {
    run('Looking up the barcode…', async () => onPick(await read(await fetch(`/api/barcode/${code}`))));
  }, [run, onPick]);

  function photo(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ''; // so the same photo can be chosen again
    if (!file) return;
    setMode('photo');
    run('Looking at your photo…', async () => {
      const food = await estimate({ photo: await shrinkPhoto(file) });
      onPick(food);
      // Put in the boxes so a wrong guess can be corrected without starting again.
      setItem(food.name); setQuantity(food.serving); setSeen(true); setMode('describe');
    });
  }

  // What was said holds both the food and the amount, so it goes straight to the lookup.
  const speech = useSpeech((said) => { setItem(said); setQuantity(''); setMode('describe'); send(said, ''); }, setError);

  const open = (next: Mode) => { setMode(next); setError(''); setSeen(false); };
  const waiting = Boolean(busy);

  return (
    <div role="group" aria-label="Add any food" className="flex flex-col gap-2.5">
      <div className="grid auto-cols-fr grid-flow-col gap-2">
        {smart && speech.supported && (
          <Tile icon="mic" label={speech.listening ? 'Stop' : 'Speak'} on={speech.listening} disabled={waiting} onClick={() => { open('speak'); speech.toggle(); }} />
        )}
        {smart && <Tile icon="camera" label="Photo" on={mode === 'photo'} disabled={waiting} onClick={() => { open('photo'); camera.current?.click(); }} />}
        <Tile icon="barcode" label="Barcode" on={mode === 'barcode'} disabled={waiting} onClick={() => open(mode === 'barcode' ? '' : 'barcode')} />
        {smart && <Tile icon="pen" label="Describe" on={mode === 'describe'} disabled={waiting} onClick={() => open(mode === 'describe' ? '' : 'describe')} />}
      </div>

      {smart && (
        <>
          <input ref={camera} type="file" accept="image/*" capture="environment" className="hidden" onChange={photo} aria-label="Take a photo of your food" />
          <input ref={gallery} type="file" accept="image/*" className="hidden" onChange={photo} aria-label="Choose a photo of your food" />
        </>
      )}

      {speech.listening && <p role="status" className="text-center font-medium">Listening… say what you ate and how much.</p>}
      {mode === 'photo' && !waiting && (
        <div className="flex gap-2">
          <button type="button" className="btn-outline flex-1" onClick={() => camera.current?.click()}>Open camera</button>
          <button type="button" className="btn-outline flex-1" onClick={() => gallery.current?.click()}>From gallery</button>
        </div>
      )}
      {mode === 'barcode' && <BarcodeScan onCode={onCode} busy={waiting} />}
      {mode === 'describe' && (
        <form onSubmit={(e) => { e.preventDefault(); send(item, quantity); }} className="flex flex-col gap-2">
          <input aria-label="What did you eat?" placeholder="What did you eat? e.g. paneer paratha" className="field-input" required minLength={2} maxLength={200} value={item} onChange={(e) => setItem(e.target.value)} />
          <input aria-label="How much?" placeholder="How much? e.g. 2 pieces, 1 bowl, 200 g" className="field-input" maxLength={100} value={quantity} onChange={(e) => setQuantity(e.target.value)} />
          <button className="btn-primary" disabled={waiting}>Get nutrition</button>
        </form>
      )}

      {busy && (
        <div className="flex flex-col gap-2">
          <p role="status" className="text-center font-medium">{busy}</p>
          <Bone className="h-16" />
        </div>
      )}
      {seen && <p role="status" className="text-[13px] font-medium">Check the food and amount. If either is wrong, correct it above and tap Get nutrition.</p>}
      {error && <p role="alert" className="text-[13px] text-danger">{error}</p>}
      {smart && (mode === 'photo' || mode === 'describe') && (
        <p className="text-xs text-muted">
          An AI estimate, so check it before adding. A photo cannot show weight or hidden oil. Photos and food names are
          sent to Google.
        </p>
      )}
      {mode === 'speak' && <p className="text-xs text-muted">Your phone or browser maker turns speech into text.</p>}
    </div>
  );
}
