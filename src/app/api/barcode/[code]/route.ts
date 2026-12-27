import { NextResponse } from 'next/server';
import { getUser } from '@/lib/auth';
import { fetchBarcode } from '@/lib/off';

export async function GET(_req: Request, ctx: { params: Promise<{ code: string }> }) {
  if (!(await getUser())) return NextResponse.json({ error: 'You are logged out. Reload the page to log in.' }, { status: 401 });
  const { code } = await ctx.params;
  if (!/^\d{8,14}$/.test(code)) return NextResponse.json({ error: 'Barcodes are 8 to 14 digits.' }, { status: 400 });
  try {
    const food = await fetchBarcode(code);
    return food
      ? NextResponse.json({ food })
      : NextResponse.json({ error: 'Not found in Open Food Facts. Add it by hand instead.' }, { status: 404 });
  } catch {
    return NextResponse.json({ error: 'Could not reach Open Food Facts. Check your internet connection.' }, { status: 502 });
  }
}
