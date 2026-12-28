'use server';

import { redirect } from 'next/navigation';
import * as auth from '@/lib/auth';
import * as db from '@/lib/db';
import { googleOrigin } from '@/lib/google';

export type AuthState = { error: string; username: string } | null;

const read = (form: FormData, key: string) => {
  const v = form.get(key);
  return typeof v === 'string' ? v : '';
};

export async function logIn(_prev: AuthState, form: FormData): Promise<AuthState> {
  const username = read(form, 'username').trim().toLowerCase().slice(0, 30);
  const password = read(form, 'password').slice(0, 200);
  if (!username || !password) return { error: 'Enter your username and password.', username };
  if (await auth.tooManyLogins(username)) return { error: 'Too many wrong tries. Wait 15 minutes, then try again.', username };

  const user = await db.findUser(username);
  if (!(await auth.verifyPassword(password, user?.password_hash)) || !user) {
    return { error: 'Wrong username or password.', username };
  }
  await auth.clearLogins(username);
  await auth.startSession(user.id);
  redirect('/home');
}

export async function signUp(_prev: AuthState, form: FormData): Promise<AuthState> {
  const username = read(form, 'username').trim().toLowerCase();
  const password = read(form, 'password');
  // Passwords are only the fallback for a private copy without Google. Online, everyone uses Google.
  if (process.env.VERCEL || (await googleOrigin())) return { error: 'Use Continue with Google instead.', username: '' };
  if (!/^[a-z0-9._-]{3,30}$/.test(username)) {
    return { error: 'Usernames are 3 to 30 letters, numbers, dots, dashes or underscores.', username: username.slice(0, 30) };
  }
  if (password.length < 8 || password.length > 200) return { error: 'Use a password of 8 to 200 characters.', username };
  if (password !== read(form, 'confirm')) return { error: 'The two passwords do not match.', username };

  const user = await db.insertUser(username, await auth.hashPassword(password));
  if (!user) return { error: 'That username is taken.', username };
  await auth.startSession(user.id);
  redirect('/home');
}

/** Permanent. The person has to type DELETE, so one stray tap cannot do it. */
export async function deleteAccount(form: FormData) {
  const user = await auth.requireUser();
  if (read(form, 'confirm').trim() !== 'DELETE') redirect('/account?delete=confirm');
  await db.deleteUser(user.id);
  await auth.endSession();
  redirect('/login');
}

export async function logOut() {
  await auth.endSession();
  redirect('/login');
}
