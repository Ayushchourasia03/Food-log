'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';

// The browser's own speech recognition. TypeScript has no types for it.
type Recognition = {
  lang: string; interimResults: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void; stop(): void; abort(): void;
};
const find = () => {
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};
const never = () => () => {};

export function useSpeech(onText: (text: string) => void, onError: (message: string) => void) {
  const supported = useSyncExternalStore(never, () => Boolean(find()), () => false);
  const [listening, setListening] = useState(false);
  const current = useRef<Recognition | null>(null);
  useEffect(() => () => current.current?.abort(), []);

  function toggle() {
    if (current.current) { current.current.stop(); return; }
    const Speech = find();
    if (!Speech) return;
    const r = new Speech();
    r.lang = 'en-IN';
    r.interimResults = false;
    let heard = '', failed = '';
    r.onresult = (e) => { heard = Array.from(e.results, (x) => x[0].transcript).join(' ').trim(); };
    r.onerror = (e) => { failed = e.error; };
    r.onend = () => {
      current.current = null;
      setListening(false);
      if (heard) onText(heard);
      else if (failed === 'not-allowed' || failed === 'service-not-allowed') onError('The microphone is blocked. Allow it for this site, then try again.');
      else if (failed === 'network') onError('Voice needs an internet connection.');
      else if (failed !== 'aborted') onError('I did not hear anything. Tap Speak and try again.');
    };
    current.current = r;
    setListening(true);
    onError('');
    try { r.start(); } catch { current.current = null; setListening(false); onError('Voice did not start. Try again.'); }
  }

  return { supported, listening, toggle };
}
