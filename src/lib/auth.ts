import 'server-only';
import { cache } from 'react';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import * as db from './db';
import type { User } from './types';

/**
 * Accounts live in the same SQLite file as the food log. Passwords are stored only as salted scrypt
 * hashes, and session tokens only as SHA-256 hashes, so the file never contains either in the clear.
 */
const COOKIE = 'food_log_session';
const SESSION_DAYS = 30;
const DAY_MS = 86_400_000;

// scripts/reset-password.mjs writes the same "salt:hash" format. Change both together.
const KEY_LENGTH = 64;
const SCRYPT = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

const derive = (password: string, salt: string) =>
  new Promise<Buffer>((resolve, reject) =>
    scrypt(password.normalize('NFKC'), salt, KEY_LENGTH, SCRYPT, (err, key) => (err ? reject(err) : resolve(key))));

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${(await derive(password, salt)).toString('hex')}`;
}

/** Does the same work when the user does not exist or has no password (Google only), so timing does not reveal which usernames are taken. */
export async function verifyPassword(password: string, stored: string | undefined) {
  const [salt, hash] = (stored || `${'0'.repeat(32)}:${'0'.repeat(KEY_LENGTH * 2)}`).split(':');
  const matches = timingSafeEqual(await derive(password, salt), Buffer.from(hash, 'hex'));
  return Boolean(stored) && matches;
}

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

export async function startSession(userId: string) {
  const token = randomBytes(32).toString('base64url');
  const expires = new Date(Date.now() + SESSION_DAYS * DAY_MS);
  db.insertSession(hashToken(token), userId, expires.getTime());
  // The app normally runs over plain http at home, where browsers drop "secure" cookies.
  const secure = (await headers()).get('x-forwarded-proto') === 'https';
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: 'lax', secure, path: '/', expires });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) db.removeSession(hashToken(token));
  jar.delete(COOKIE);
}

export const getUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  return token ? db.findSessionUser(hashToken(token)) : null;
});

/** For pages: sends visitors who are not logged in to the login page. */
export async function requireUser(): Promise<User> {
  return (await getUser()) ?? redirect('/login');
}

/** Slows password guessing: 10 wrong tries on a username locks it for 15 minutes. */
const MAX_FAILS = 10;
const LOCK_MS = 15 * 60_000;
const fails = new Map<string, { count: number; until: number }>();

export function isLocked(username: string) {
  const f = fails.get(username);
  return f !== undefined && f.until > Date.now() && f.count >= MAX_FAILS;
}

export function recordFail(username: string) {
  const now = Date.now();
  for (const [k, f] of fails) if (f.until <= now) fails.delete(k);
  fails.set(username, { count: (fails.get(username)?.count ?? 0) + 1, until: now + LOCK_MS });
}

export const clearFails = (username: string) => fails.delete(username);
