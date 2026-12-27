import 'server-only';
import { headers } from 'next/headers';
import { createHash, randomBytes } from 'node:crypto';

/**
 * Google sign-in (OpenID Connect, authorization code flow with PKCE). Free, and optional: it stays
 * hidden until GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are set in .env.local.
 */
export const FLOW_COOKIE = 'food_log_google';
export const CALLBACK_PATH = '/api/auth/google/callback';

export type Flow = { state: string; nonce: string; verifier: string; link: boolean; invite: string };

/** The address the visitor is using, or null where Google refuses to work (plain http on anything but localhost). */
export async function googleOrigin(): Promise<string | null> {
  if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) return null;
  // Vercel preview builds get a new address each time, which Google would reject.
  if (process.env.VERCEL && process.env.VERCEL_ENV !== 'production') return null;
  const h = await headers();
  const host = h.get('host') ?? '';
  const https = h.get('x-forwarded-proto') === 'https';
  if (!https && !/^localhost(:\d+)?$/.test(host)) return null;
  return `${https ? 'https' : 'http'}://${host}`;
}

export function newFlow(link: boolean, invite: string): Flow {
  const random = () => randomBytes(32).toString('base64url');
  return { state: random(), nonce: random(), verifier: random(), link, invite };
}

export function consentUrl(origin: string, flow: Flow) {
  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  url.search = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!, redirect_uri: origin + CALLBACK_PATH, response_type: 'code',
    scope: 'openid email', state: flow.state, nonce: flow.nonce, prompt: 'select_account',
    code_challenge: createHash('sha256').update(flow.verifier).digest('base64url'), code_challenge_method: 'S256',
  }).toString();
  return url;
}

/** Trades the one-time code for the person's Google id. Throws if anything does not check out. */
export async function fetchIdentity(origin: string, code: string, flow: Flow): Promise<{ sub: string; email: string }> {
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', cache: 'no-store', signal: AbortSignal.timeout(10000),
    body: new URLSearchParams({
      code, client_id: process.env.GOOGLE_CLIENT_ID!, client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: origin + CALLBACK_PATH, grant_type: 'authorization_code', code_verifier: flow.verifier,
    }),
  });
  const json = (await res.json()) as { id_token?: string; error?: string };
  if (!res.ok || !json.id_token) throw new Error(`Google refused the sign-in: ${json.error ?? res.status}`);

  // The token comes straight from Google over https, so its signature does not need checking. Its contents do.
  const claims = JSON.parse(Buffer.from(json.id_token.split('.')[1], 'base64url').toString()) as Record<string, unknown>;
  const valid =
    ['https://accounts.google.com', 'accounts.google.com'].includes(String(claims.iss)) &&
    claims.aud === process.env.GOOGLE_CLIENT_ID && Number(claims.exp) * 1000 > Date.now() &&
    claims.nonce === flow.nonce && typeof claims.sub === 'string' && claims.sub !== '';
  if (!valid) throw new Error('Google sent an unexpected sign-in token');
  return { sub: String(claims.sub), email: String(claims.email ?? '') };
}
