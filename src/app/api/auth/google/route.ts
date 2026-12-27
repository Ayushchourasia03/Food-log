import { NextResponse, type NextRequest } from 'next/server';
import { inviteProblem } from '@/lib/auth';
import { consentUrl, FLOW_COOKIE, googleOrigin, newFlow } from '@/lib/google';

const unavailable = () => NextResponse.json({ error: 'Google sign-in is not available here.' }, { status: 404 });

function start(origin: string, link: boolean, invite: string) {
  const flow = newFlow(link, invite);
  const res = NextResponse.redirect(consentUrl(origin, flow), 303);
  res.cookies.set(FLOW_COOKIE, JSON.stringify(flow), {
    httpOnly: true, sameSite: 'lax', secure: origin.startsWith('https'), path: '/api/auth/google', maxAge: 600,
  });
  return res;
}

/** Starts Google sign-in. With ?link=1 it connects Google to the account already logged in. */
export async function GET(req: NextRequest) {
  const origin = await googleOrigin();
  return origin ? start(origin, req.nextUrl.searchParams.get('link') === '1', '') : unavailable();
}

/** The sign-up page posts here, with the invite code a new account needs. */
export async function POST(req: NextRequest) {
  const origin = await googleOrigin();
  if (!origin) return unavailable();
  const invite = String((await req.formData()).get('invite') ?? '').slice(0, 200);
  if (await inviteProblem(invite)) return NextResponse.redirect(`${origin}/signup?google=badinvite`, 303);
  return start(origin, false, invite);
}
