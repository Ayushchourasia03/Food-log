import { NextResponse, type NextRequest } from 'next/server';
import { getUser } from '@/lib/auth';
import { searchOnline } from '@/lib/off';

export async function GET(req: NextRequest) {
  if (!(await getUser())) return NextResponse.json({ error: 'You are logged out. Reload the page to log in.' }, { status: 401 });
  const q = (req.nextUrl.searchParams.get('q') ?? '').trim().slice(0, 80);
  if (q.length < 2) return NextResponse.json({ foods: [] });
  try {
    return NextResponse.json({ foods: await searchOnline(q) });
  } catch {
    return NextResponse.json({ error: 'Could not reach Open Food Facts. Check your internet connection.' }, { status: 502 });
  }
}
