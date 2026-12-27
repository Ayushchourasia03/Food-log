'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { logIn, signUp } from '@/app/auth-actions';

/** Username and password. Only used where Google sign-in is not available, such as a copy without Google keys. */
export function AuthForm({ mode }: { mode: 'login' | 'signup' }) {
  const isNew = mode === 'signup';
  const [state, action, pending] = useActionState(isNew ? signUp : logIn, null);

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-5 pt-6">
      <h1 className="font-display text-2xl font-bold tracking-tight">Daily health log</h1>
      <form action={action} className="card flex flex-col gap-3.5">
        <h2 className="font-display text-lg font-semibold">{isNew ? 'Create account' : 'Log in'}</h2>
        <div className="flex flex-col gap-1">
          <label htmlFor="username" className="text-[13px] text-muted">Username</label>
          <input
            key={state?.username} id="username" name="username" className="field-input" required maxLength={30}
            autoComplete="username" autoCapitalize="none" spellCheck={false} defaultValue={state?.username}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="password" className="text-[13px] text-muted">
            {isNew ? 'Password (at least 8 characters)' : 'Password'}
          </label>
          <input
            id="password" name="password" type="password" className="field-input" required
            minLength={isNew ? 8 : undefined} maxLength={200} autoComplete={isNew ? 'new-password' : 'current-password'}
          />
        </div>
        {isNew && (
          <div className="flex flex-col gap-1">
            <label htmlFor="confirm" className="text-[13px] text-muted">Repeat password</label>
            <input
              id="confirm" name="confirm" type="password" className="field-input" required maxLength={200}
              autoComplete="new-password"
            />
          </div>
        )}
        <p role="alert" className="min-h-5 text-[13px] text-danger">{state?.error}</p>
        <button type="submit" className="btn-primary" disabled={pending}>
          {pending ? 'Please wait…' : isNew ? 'Create account' : 'Log in'}
        </button>
      </form>
      <p className="text-sm text-muted">
        {isNew ? 'Already have an account? ' : 'New here? '}
        <Link href={isNew ? '/login' : '/signup'} className="font-medium text-accent underline">
          {isNew ? 'Log in' : 'Create an account'}
        </Link>
      </p>
    </div>
  );
}
