import { AppHeader } from './AppHeader';

/** Grey placeholders in the shape of each page, shown while its data is on the way. */
export const Bone = ({ className = '' }: { className?: string }) => <div className={`animate-pulse rounded-xl bg-surface2 ${className}`} />;

const Card = ({ children }: { children: React.ReactNode }) => <div className="card flex flex-col gap-3">{children}</div>;

const Rows = ({ n }: { n: number }) => (
  <>
    {Array.from({ length: n }, (_, i) => (
      <div key={i} className="flex justify-between gap-6 py-1"><Bone className="h-4 w-2/5" /><Bone className="h-4 w-1/5" /></div>
    ))}
  </>
);

const summary = (
  <Card>
    <div className="flex items-center gap-4">
      <Bone className="size-32 shrink-0 !rounded-full" />
      <div className="flex flex-1 flex-col gap-4"><Bone className="h-4" /><Bone className="h-4" /><Bone className="h-4" /></div>
    </div>
    <Bone className="h-4 w-32 self-center" />
  </Card>
);
const list = (n: number) => <Card><Bone className="h-5 w-32" /><Rows n={n} /></Card>;

const BODIES = {
  home: (
    <>
      {summary}
      <Bone className="h-12" />
      <div className="grid grid-cols-2 gap-3">
        {[0, 1, 2, 3].map((i) => <div key={i} className="card !p-4"><Bone className="h-4 w-16" /><Bone className="mt-3 h-8 w-20" /><Bone className="mt-3 h-2" /></div>)}
      </div>
    </>
  ),
  food: <>{summary}<Card><Bone className="h-5 w-24" /><Bone className="h-11" /><Rows n={5} /></Card></>,
  track: <>{[0, 1, 2].map((i) => <Card key={i}><Bone className="h-5 w-28" /><Bone className="h-10 w-40" /><Bone className="h-11" /></Card>)}</>,
  report: <>{list(8)}<Card><Bone className="h-5 w-24" /><Bone className="h-32" /></Card></>,
  profile: <>{list(3)}{list(6)}{list(5)}</>,
  setup: <Card><Bone className="h-5 w-40" /><Bone className="h-11" /><Bone className="h-11" /><Bone className="h-11" /><Bone className="h-11" /><Bone className="h-12" /></Card>,
};

export type Page = keyof typeof BODIES;

/** Just the placeholders, for pages whose header is already on screen. */
export const SkeletonBody = ({ page }: { page: Page }) => (
  <div className="flex flex-col gap-4" role="status" aria-label="Loading">{BODIES[page]}</div>
);

export const PageSkeleton = ({ page }: { page: Page }) => <><AppHeader active={page} /><SkeletonBody page={page} /></>;
