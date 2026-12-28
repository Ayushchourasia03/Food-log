import { NextResponse, type NextRequest } from 'next/server';
import { getUser } from '@/lib/auth';
import { countAttempt } from '@/lib/db';
import { estimateAvailable, EstimateError, estimateFood } from '@/lib/estimate';

const PER_DAY = 50; // per person, so one user cannot use up everyone's free quota
const MAX_PHOTO = 2_000_000; // base64 characters; the app shrinks photos to far less than this
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function POST(req: NextRequest) {
  const user = await getUser();
  if (!user) return fail('You are logged out. Reload the page to log in.', 401);
  if (!estimateAvailable()) return fail('Automatic nutrition is not set up.', 404);
  const body = (await req.json().catch(() => null)) as { item?: unknown; quantity?: unknown; photo?: unknown } | null;
  const item = typeof body?.item === 'string' ? body.item.trim().slice(0, 200) : '';
  const quantity = typeof body?.quantity === 'string' ? body.quantity.trim().slice(0, 100) : '';
  const photo = typeof body?.photo === 'string' ? body.photo : undefined;
  // "/9j/" is how every JPEG starts once encoded.
  if (photo !== undefined && !(photo.length <= MAX_PHOTO && photo.startsWith('/9j/') && /^[A-Za-z0-9+/]+={0,2}$/.test(photo))) {
    return fail('That photo could not be read. Take it again.', 400);
  }
  if (!photo && item.length < 2) return fail('Type what you ate.', 400);
  const day = new Date().toISOString().slice(0, 10);
  if ((await countAttempt(`ai:${user.id}:${day}`, PER_DAY, 86_400_000)) > PER_DAY) return fail('You have used today’s automatic lookups. Try again tomorrow.', 429);
  try {
    return NextResponse.json({ food: await estimateFood(item, quantity, photo) });
  } catch (e) {
    if (e instanceof EstimateError) return fail(e.message, 502);
    console.error('Estimate failed:', e instanceof Error ? e.message : e);
    return fail('Could not work that out right now. Try again.', 502);
  }
}
