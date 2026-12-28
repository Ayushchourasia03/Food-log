'use client';

import { useEffect, useState } from 'react';

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
declare global { interface Window { installEvent?: InstallEvent | null } }

const HIDE_KEY = 'install-hidden';

/**
 * "Install app" button. Android and desktop Chrome or Edge hand us their own install prompt (caught early by
 * the script in layout.tsx). iPhones and other browsers have no such thing, so they get the steps instead.
 */
export function InstallApp({ dismissable = false }: { dismissable?: boolean }) {
  const [show, setShow] = useState(false);
  const [help, setHelp] = useState('');

  useEffect(() => {
    const installed = matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone;
    let hidden = false;
    try { hidden = dismissable && localStorage.getItem(HIDE_KEY) === '1'; } catch { /* private mode */ }
    setShow(!installed && !hidden);
    const done = () => setShow(false);
    window.addEventListener('appinstalled', done);
    return () => window.removeEventListener('appinstalled', done);
  }, [dismissable]);

  async function install() {
    const event = window.installEvent;
    if (event) {
      await event.prompt();
      window.installEvent = null; // a prompt can only be used once
      if ((await event.userChoice).outcome === 'accepted') setShow(false);
      return;
    }
    const iphone = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    setHelp(iphone
      ? 'On iPhone or iPad: tap the Share button in your browser, then "Add to Home Screen".'
      : 'Open your browser menu (⋮) and choose "Install app" or "Add to Home screen". If you do not see it, open this site in Chrome. It may already be installed.');
  }

  function hide() {
    try { localStorage.setItem(HIDE_KEY, '1'); } catch { /* private mode */ }
    setShow(false);
  }

  if (!show) return null;
  return (
    <section className="card flex flex-col gap-2" aria-label="Install app">
      <button type="button" className="btn-primary" onClick={install}>Install app on this phone</button>
      {help && <p role="status" className="text-sm">{help}</p>}
      {dismissable && <button type="button" className="link-btn self-center" onClick={hide}>Not now</button>}
    </section>
  );
}
