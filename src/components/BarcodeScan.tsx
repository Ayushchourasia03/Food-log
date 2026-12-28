'use client';

import { useEffect, useRef, useState } from 'react';

type Detector = { detect(src: CanvasImageSource): Promise<{ rawValue: string }[]> };
type DetectorCtor = new (opts: { formats: string[] }) => Detector;

/** Camera scanning uses the browser's built-in BarcodeDetector (Chrome, Edge, Android). Typing the number works everywhere. */
export function BarcodeScan({ onCode, busy }: { onCode: (code: string) => void; busy: boolean }) {
  const [typed, setTyped] = useState('');
  const [scanning, setScanning] = useState(false);
  const [note, setNote] = useState('');
  const [canScan, setCanScan] = useState(false);
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const can = 'BarcodeDetector' in window && !!navigator.mediaDevices?.getUserMedia;
    setCanScan(can);
    setScanning(can); // this opens from the Barcode button, so start the camera straight away
  }, []);

  useEffect(() => {
    if (!scanning) return;
    let stop = false;
    let stream: MediaStream | null = null;
    let timer: ReturnType<typeof setTimeout>;

    (async () => {
      try {
        const Ctor = (window as unknown as { BarcodeDetector: DetectorCtor }).BarcodeDetector;
        const detector = new Ctor({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] });
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        if (stop || !video.current) return;
        video.current.srcObject = stream;
        await video.current.play();
        const tick = async () => {
          if (stop || !video.current) return;
          try {
            const found = await detector.detect(video.current);
            if (found[0]?.rawValue) {
              setScanning(false);
              onCode(found[0].rawValue);
              return;
            }
          } catch { /* keep trying */ }
          timer = setTimeout(tick, 250);
        };
        tick();
      } catch {
        setNote('Could not open the camera. Type the barcode number instead.');
        setScanning(false);
      }
    })();

    return () => {
      stop = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [scanning, onCode]);

  const digits = typed.replace(/\D/g, '');

  return (
    <div className="flex flex-col gap-2.5">
      <form
        className="flex gap-2"
        onSubmit={(e) => { e.preventDefault(); if (digits.length >= 8) onCode(digits); }}
      >
        <label htmlFor="barcode" className="sr-only">Barcode number</label>
        <input
          id="barcode" inputMode="numeric" placeholder="Barcode number" autoComplete="off"
          className="field-input" value={typed} onChange={(e) => setTyped(e.target.value)}
        />
        <button className="btn-ghost shrink-0" disabled={busy || digits.length < 8}>Look up</button>
      </form>
      {!canScan && <p className="text-[13px] text-muted">This browser cannot scan with the camera. Type the number printed under the bars.</p>}
      {canScan && (
        <button type="button" className="btn-outline" onClick={() => { setNote(''); setScanning((s) => !s); }}>
          {scanning ? 'Stop camera' : 'Scan with camera'}
        </button>
      )}
      {scanning && <video ref={video} muted playsInline className="aspect-[4/3] w-full rounded-xl bg-black object-cover" />}
      {note && <p className="text-[13px] text-danger" role="status">{note}</p>}
    </div>
  );
}
