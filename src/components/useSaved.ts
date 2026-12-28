'use client';

import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';

type Result<T> = { ok: true; data: T } | { ok: false; error: string };

/**
 * Screens change the moment someone taps, and the save happens behind. `save` sends it and calls `undo` if it
 * did not work. `useSaved` is state that follows fresh data from the server, except while saves are under way.
 */
export function useSaving(fail: (message: string) => void) {
  const pending = useRef(0);

  async function save<T>(send: () => Promise<Result<T>>, undo: () => void, done?: (data: T) => void) {
    pending.current++;
    const res = await send().catch((): Result<T> => ({ ok: false, error: 'No connection. That was not saved.' }));
    pending.current--;
    if (res.ok) done?.(res.data);
    else { undo(); fail(res.error); }
  }

  function useSaved<T>(server: T): [T, Dispatch<SetStateAction<T>>] {
    const [value, setValue] = useState(server);
    useEffect(() => { if (!pending.current) setValue(server); }, [server]);
    return [value, setValue];
  }

  return { save, useSaved };
}
