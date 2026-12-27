import { NextResponse, type NextRequest } from 'next/server';
import { consentUrl, FLOW_COOKIE, googleOrigin, newFlow } from '@/lib/google';

/** Starts Google sign-in. With ?link=1 it connects Google to the account already logged in. */
export async function GET(req: NextRequest) {
  const origin = await googleOrigin();
  if (!origin) return NextResponse.json({ error: 'Google sign-in is not available here.' }, { status: 404 });
  const flow = newFlow(req.nextUrl.searchParams.get('link') === '1');
  const res = NextResponse.redirect(consentUrl(origin, flow));
  res.cookies.set(FLOW_COOKIE, JSON.stringify(flow), {
    httpOnly: true, sameSite: 'lax', secure: origin.startsWith('https'), path: '/api/auth/google', maxAge: 600,
  });
  return res;
}
