import 'server-only';
import { cache } from 'react';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import * as db from './db';
import { inviteNeeded, inviteOk } from './invite';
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
  await db.insertSession(hashToken(token), userId, expires.getTime());
  // The app normally runs over plain http at home, where browsers drop "secure" cookies.
  const secure = (await headers()).get('x-forwarded-proto') === 'https';
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: 'lax', secure, path: '/', expires });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await db.removeSession(hashToken(token));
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

/**
 * Slows guessing: 10 wrong tries lock that username (or, for invite codes, that visitor) for 15 minutes.
 * Call before checking, so many guesses sent at once cannot slip past. Clear it when the guess is right.
 */
const MAX_TRIES = 10;
const LOCK_MS = 15 * 60_000;
const inviteKey = async () => `invite:${(await headers()).get('x-forwarded-for')?.split(',')[0].trim() ?? 'local'}`;

export const tooManyLogins = async (username: string) =>
  (await db.countAttempt(`login:${username}`, MAX_TRIES, LOCK_MS)) > MAX_TRIES;
export const clearLogins = (username: string) => db.clearAttempts(`login:${username}`);

/** Checks an invite code. Returns what to tell the person if it is not accepted, or null if it is fine. */
export async function inviteProblem(code: string): Promise<string | null> {
  if (!inviteNeeded()) return null;
  const key = await inviteKey();
  if ((await db.countAttempt(key, MAX_TRIES, LOCK_MS)) > MAX_TRIES) return 'Too many wrong tries. Wait 15 minutes, then try again.';
  if (!inviteOk(code)) return 'That invite code is not right.';
  await db.clearAttempts(key);
  return null;
}
