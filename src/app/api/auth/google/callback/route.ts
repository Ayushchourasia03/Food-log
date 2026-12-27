import { NextResponse, type NextRequest } from 'next/server';
import { getUser, startSession } from '@/lib/auth';
import { inviteOk } from '@/lib/invite';
import * as db from '@/lib/db';
import { fetchIdentity, FLOW_COOKIE, googleOrigin, type Flow } from '@/lib/google';

/** Google sends people back here after they pick an account. */
export async function GET(req: NextRequest) {
  const origin = await googleOrigin();
  if (!origin) return NextResponse.json({ error: 'Google sign-in is not available here.' }, { status: 404 });
  const go = (path: string) => {
    const res = NextResponse.redirect(origin + path);
    res.cookies.set(FLOW_COOKIE, '', { path: '/api/auth/google', maxAge: 0 });
    return res;
  };

  let flow: Flow | null = null;
  try { flow = JSON.parse(req.cookies.get(FLOW_COOKIE)?.value ?? 'null'); } catch { /* treated as missing */ }
  const back = flow?.link ? '/account' : '/login';
  const params = req.nextUrl.searchParams;
  const code = params.get('code');
  if (!flow?.state || params.get('state') !== flow.state) return go(`${back}?google=failed`);
  if (!code) return go(`${back}?google=${params.get('error') === 'access_denied' ? 'cancelled' : 'failed'}`);

  try {
    const { sub, email } = await fetchIdentity(origin, code, flow);
    if (flow.link) {
      const user = await getUser();
      if (!user) return go('/login?google=failed');
      return go(`/account?google=${(await db.linkGoogle(user.id, sub)) ? 'connected' : 'taken'}`);
    }
    // Matched only by Google id. Matching on username or email would let someone into another person's log.
    let user = await db.findGoogleUser(sub);
    if (!user) {
      if (!inviteOk(flow.invite ?? '')) return go('/signup?google=invite');
      user = await db.insertGoogleUser(sub, email);
    }
    await startSession(user.id);
    return go('/log');
  } catch (e) {
    console.error('Google sign-in failed:', e instanceof Error ? e.message : e);
    return go(`${back}?google=failed`);
  }
}
