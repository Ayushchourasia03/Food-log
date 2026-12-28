'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireUser } from '@/lib/auth';
import * as db from '@/lib/db';
import { planTargets, type Profile } from '@/lib/plan';

/** Works the targets out again here, so only numbers that follow from the measurements are saved. */
export async function saveProfile(profile: Profile): Promise<{ error: string }> {
  const user = await requireUser();
  const plan = planTargets(profile);
  if (!plan.ok) return { error: plan.error };
  await db.putProfile(user.id, profile, plan.goals);
  revalidatePath('/', 'layout');
  revalidatePath('/trends');
  redirect('/home');
}

/** Keeps the starter targets, so the question is not asked again. Never replaces targets already saved. */
export async function skipSetup() {
  const user = await requireUser();
  if (!(await db.hasGoals(user.id))) await db.putGoals(user.id, await db.getGoals(user.id));
  revalidatePath('/', 'layout'); // forget pages loaded ahead, which still say to answer the questions
  redirect('/home');
}
