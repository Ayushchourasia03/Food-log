const PATHS = {
  home: 'M3 11l9-8 9 8v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z',
  food: 'M7 3v8m-3-8v5a3 3 0 006 0V3M7 11v10m10-18c-2 1-3 4-3 7s1 4 3 4v7',
  track: 'M3 12h4l3-8 4 16 3-8h4',
  report: 'M5 21V10m7 11V3m7 18v-7',
  user: 'M12 12a4 4 0 100-8 4 4 0 000 8zm-8 9c0-4 4-6 8-6s8 2 8 6',
  water: 'M12 3s7 7 7 11a7 7 0 01-14 0c0-4 7-11 7-11z',
  sleep: 'M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.500z',
  steps: 'M8 4c2 0 2.5 3 2.5 5S9.5 13 8 13s-2.500-2-2.500-4S6 4 8 4zm-2 12h4v2a2 2 0 01-4 0zm10-9c2 0 2.500 3 2.500 5s-1 4-2.500 4-2.500-2-2.500-4S14 7 16 7zm-2 12h4v1a2 2 0 01-4 0z',
  workout: 'M4 9v6M7 6v12M17 6v12M20 9v6M7 12h10',
  flame: 'M12 3c1 4 6 6 6 11a6 6 0 01-12 0c0-2 1-4 2-5 0 2 1 3 2 3 0-3 1-6 2-9z',
  check: 'M5 13l4 4L19 7',
  plus: 'M12 5v14M5 12h14',
  mic: 'M12 15a3 3 0 003-3V6a3 3 0 00-6 0v6a3 3 0 003 3zm-7-3a7 7 0 0014 0m-7 7v3',
  barcode: 'M3 5v14M7 5v14M10 5v14M14 5v14M17 5v14M21 5v14',
  pen: 'M4 20l1-4L16 5l3 3L8 19zm10-13l3 3',
  camera: 'M4 8h3l2-3h6l2 3h3v11H4zm8 9a3.5 3.5 0 100-7 3.5 3.5 0 000 7z',
};
export type IconName = keyof typeof PATHS;

export function Icon({ name, className = 'size-5' }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} shrink-0 fill-none stroke-current`} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={PATHS[name]} />
    </svg>
  );
}
