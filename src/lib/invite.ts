import 'server-only';
import { createHash, timingSafeEqual } from 'node:crypto';

/**
 * Set INVITE_CODE to let only people with the code create accounts. Without it, sign-up is open on your own
 * computer but closed on Vercel, so a forgotten setting never opens a public site to strangers.
 */
export const inviteNeeded = () => Boolean(process.env.INVITE_CODE || process.env.VERCEL);

const digest = (s: string) => createHash('sha256').update(s.trim()).digest();

export function inviteOk(code: string) {
  if (!inviteNeeded()) return true;
  const expected = process.env.INVITE_CODE;
  return Boolean(expected) && timingSafeEqual(digest(code), digest(expected!));
}
