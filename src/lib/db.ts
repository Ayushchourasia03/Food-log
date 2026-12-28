import 'server-only';
import { createClient, type Client } from '@libsql/client';
import { mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { randomUUID } from 'node:crypto';
import type { Profile } from './plan';
import type { Day, SavedMeal, Weight, Workout, WorkoutKind } from './health';
import { DEFAULT_GOALS, type Entry, type Food, type Goals, type Meal, type Nutrition, type User } from './types';

/**
 * SQLite database. Online it is Turso (hosted SQLite), when TURSO_DATABASE_URL is set.
 * Otherwise it is a file, ./data/food-log.db unless FOOD_LOG_DB says otherwise.
 */
const SCHEMA = `
  create table if not exists goals (
    id integer primary key check (id = 1),
    kcal real not null, protein real not null, carbs real not null, fat real not null, fibre real not null
  );
  create table if not exists custom_foods (
    id text primary key,
    name text not null, serving text not null,
    kcal real not null, protein real not null, carbs real not null, fat real not null, fibre real not null,
    source text not null default 'manual',
    created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );
  create table if not exists entries (
    id text primary key,
    eaten_on text not null,
    meal text not null check (meal in ('Breakfast', 'Lunch', 'Snacks', 'Dinner')),
    name text not null, serving text not null, qty real not null,
    kcal real not null, protein real not null, carbs real not null, fat real not null, fibre real not null,
    created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );
  create table if not exists users (
    id text primary key,
    username text not null unique,
    password_hash text not null, -- empty for people who only use Google
    google_sub text,
    created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );
  create table if not exists sessions (
    token_hash text primary key,
    user_id text not null references users (id) on delete cascade,
    expires_at integer not null
  );
  create table if not exists profiles (
    user_id text primary key references users (id) on delete cascade,
    sex text not null, age real not null, height_cm real not null, weight_kg real not null,
    activity text not null, aim text not null, target_kg real, months real
  );
  create table if not exists days (
    user_id text not null references users (id) on delete cascade, day text not null,
    water integer not null default 0, sleep real not null default 0, steps integer not null default 0, mood integer not null default 0,
    primary key (user_id, day)
  );
  create table if not exists weights (
    user_id text not null references users (id) on delete cascade, day text not null, kg real not null,
    primary key (user_id, day)
  );
  create table if not exists workouts (
    id text primary key, user_id text not null references users (id) on delete cascade,
    day text not null, kind text not null, minutes integer not null, kcal real not null
  );
  create table if not exists saved_meals (
    id text primary key, user_id text not null references users (id) on delete cascade,
    name text not null, items text not null
  );
  create table if not exists attempts (
    key text primary key,
    count integer not null,
    until integer not null
  );
  create table if not exists user_goals (
    user_id text primary key references users (id) on delete cascade,
    kcal real not null, protein real not null, carbs real not null, fat real not null, fibre real not null
  );
`;

/**
 * Files made before accounts existed have no user_id, and keep targets in the one-row goals table.
 * Rows left with a null user_id are given to the first account created (see insertUser).
 */
async function setUp(db: Client) {
  await db.batch(SCHEMA.split(';').filter((x) => x.trim()), 'write');
  const missing = async (table: string, column: string) =>
    !(await db.execute(`pragma table_info(${table})`)).rows.some((c) => c.name === column);
  const [entries, foods, users, profiles, days] = await Promise.all([
    missing('entries', 'user_id'), missing('custom_foods', 'user_id'), missing('users', 'google_sub'),
    missing('profiles', 'target_kg'), missing('days', 'mood'),
  ]);
  const owner = 'add column user_id text references users (id) on delete cascade';
  await db.batch([
    ...(entries ? [`alter table entries ${owner}`] : []),
    ...(foods ? [`alter table custom_foods ${owner}`] : []),
    ...(users ? ['alter table users add column google_sub text'] : []),
    ...(days ? ['alter table days add column mood integer not null default 0'] : []),
    ...(profiles ? ['alter table profiles add column target_kg real', 'alter table profiles add column months real'] : []),
    'create unique index if not exists users_google_idx on users (google_sub)',
    'drop index if exists entries_day_idx',
    'create index if not exists entries_user_day_idx on entries (user_id, eaten_on)',
    'create index if not exists custom_foods_user_idx on custom_foods (user_id)',
  ], 'write');
}

const g = globalThis as unknown as { __foodDbV8?: Promise<Client> };

async function connect(): Promise<Client> {
  const url = process.env.TURSO_DATABASE_URL;
  let db: Client;
  if (url) {
    db = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });
  } else {
    // Vercel throws away local files, so refuse instead of quietly losing people's logs.
    if (process.env.VERCEL) throw new Error('Set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN in the Vercel project settings.');
    const file = process.env.FOOD_LOG_DB
      ? resolve(/* turbopackIgnore: true */ process.env.FOOD_LOG_DB)
      : join(/* turbopackIgnore: true */ process.cwd(), 'data', 'food-log.db');
    mkdirSync(dirname(file), { recursive: true });
    db = createClient({ url: pathToFileURL(file).href });
    await db.execute('pragma journal_mode = wal');
  }
  await setUp(db);
  return db;
}

function open(): Promise<Client> {
  // A failed connection is forgotten, so the next request tries again.
  return (g.__foodDbV8 ??= connect().catch((e) => { g.__foodDbV8 = undefined; throw e; }));
}

type Row = Record<string, unknown>;
type Args = (string | number)[];
const query = async (sql: string, ...args: Args) => (await open()).execute({ sql, args });
const all = async (sql: string, ...args: Args) => (await query(sql, ...args)).rows as unknown as Row[];
const one = async (sql: string, ...args: Args) => (await all(sql, ...args))[0] as Row | undefined;
/** Runs a change and returns how many rows it touched. */
const run = async (sql: string, ...args: Args) => (await query(sql, ...args)).rowsAffected;

const toEntry = (r: Row): Entry => ({
  id: String(r.id), eaten_on: String(r.eaten_on), meal: r.meal as Meal, name: String(r.name),
  serving: String(r.serving), qty: Number(r.qty), kcal: Number(r.kcal), protein: Number(r.protein),
  carbs: Number(r.carbs), fat: Number(r.fat), fibre: Number(r.fibre),
});

const toFood = (r: Row): Food => ({
  id: String(r.id), name: String(r.name), serving: String(r.serving), kcal: Number(r.kcal),
  protein: Number(r.protein), carbs: Number(r.carbs), fat: Number(r.fat), fibre: Number(r.fibre),
  cat: 'mine', source: r.source as Food['source'],
});

/**
 * Returns null if the username or Google account is already taken. The first account takes over anything
 * logged before accounts existed. Runs as one batch, so it either all happens or none of it does.
 */
export async function insertUser(username: string, passwordHash: string, googleSub: string | null = null): Promise<User | null> {
  const id = randomUUID();
  const isFirst = '(select count(*) from users) = 1 and exists (select 1 from users where id = ?)';
  const [added] = await (await open()).batch([
    {
      sql: 'insert into users (id, username, password_hash, google_sub) values (?,?,?,?) on conflict do nothing',
      args: [id, username, passwordHash, googleSub],
    },
    { sql: `update entries set user_id = ? where user_id is null and ${isFirst}`, args: [id, id] },
    { sql: `update custom_foods set user_id = ? where user_id is null and ${isFirst}`, args: [id, id] },
    {
      sql: `insert into user_goals (user_id, kcal, protein, carbs, fat, fibre)
            select ?, kcal, protein, carbs, fat, fibre from goals where id = 1 and ${isFirst}`,
      args: [id, id],
    },
  ], 'write');
  return added.rowsAffected ? { id, username } : null;
}

export async function findUser(username: string): Promise<(User & { password_hash: string }) | null> {
  const r = await one('select id, username, password_hash from users where username = ?', username);
  return r ? { id: String(r.id), username: String(r.username), password_hash: String(r.password_hash) } : null;
}

export async function findGoogleUser(sub: string): Promise<User | null> {
  const r = await one('select id, username from users where google_sub = ?', sub);
  return r ? { id: String(r.id), username: String(r.username) } : null;
}

/** Makes an account named after the start of the email address, adding a number if that name is taken. */
export async function insertGoogleUser(sub: string, email: string): Promise<User> {
  const start = email.split('@')[0].toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 24);
  const base = start.length >= 3 ? start : 'user';
  for (let i = 1; ; i++) {
    const user = await insertUser(i === 1 ? base : `${base}${i}`, '', sub);
    if (user) return user;
    const existing = await findGoogleUser(sub); // signed in twice at the same moment
    if (existing) return existing;
  }
}

/** False if that Google account belongs to someone else, or this user already has a different one. */
export async function linkGoogle(userId: string, sub: string): Promise<boolean> {
  const owner = await findGoogleUser(sub);
  if (owner) return owner.id === userId;
  return (await run('update users set google_sub = ? where id = ? and google_sub is null', sub, userId)) === 1;
}

export async function hasGoogle(userId: string): Promise<boolean> {
  return (await one('select 1 from users where id = ? and google_sub is not null', userId)) !== undefined;
}

/** Counts a try and returns the total. Once past the limit, more tries do not make the wait longer. */
export async function countAttempt(key: string, limit: number, lockMs: number): Promise<number> {
  const now = Date.now();
  await run('delete from attempts where until <= ?', now);
  const r = await one(
    `insert into attempts (key, count, until) values (?, 1, ?)
     on conflict (key) do update set count = count + 1, until = case when count >= ? then until else excluded.until end
     returning count`,
    key, now + lockMs, limit,
  );
  return Number(r?.count);
}

export async function clearAttempts(key: string) {
  await run('delete from attempts where key = ?', key);
}

export async function insertSession(tokenHash: string, userId: string, expiresAt: number) {
  await run('delete from sessions where expires_at <= ?', Date.now());
  await run('insert into sessions (token_hash, user_id, expires_at) values (?,?,?)', tokenHash, userId, expiresAt);
}

export async function findSessionUser(tokenHash: string): Promise<User | null> {
  const r = await one(
    `select u.id, u.username from sessions s join users u on u.id = s.user_id
     where s.token_hash = ? and s.expires_at > ?`,
    tokenHash, Date.now(),
  );
  return r ? { id: String(r.id), username: String(r.username) } : null;
}

export async function removeSession(tokenHash: string) {
  await run('delete from sessions where token_hash = ?', tokenHash);
}

export async function listEntries(userId: string, date: string): Promise<Entry[]> {
  return (await all('select * from entries where user_id = ? and eaten_on = ? order by created_at, rowid', userId, date)).map(toEntry);
}

export async function insertEntry(userId: string, e: Omit<Entry, 'id'>): Promise<Entry> {
  const id = randomUUID();
  await run(
    'insert into entries (id, user_id, eaten_on, meal, name, serving, qty, kcal, protein, carbs, fat, fibre) values (?,?,?,?,?,?,?,?,?,?,?,?)',
    id, userId, e.eaten_on, e.meal, e.name, e.serving, e.qty, e.kcal, e.protein, e.carbs, e.fat, e.fibre,
  );
  return { id, ...e };
}

export async function removeEntry(userId: string, id: string) {
  await run('delete from entries where id = ? and user_id = ?', id, userId);
}

export async function getGoals(userId: string): Promise<Goals> {
  const r = await one('select kcal, protein, carbs, fat, fibre from user_goals where user_id = ?', userId);
  return r
    ? { kcal: Number(r.kcal), protein: Number(r.protein), carbs: Number(r.carbs), fat: Number(r.fat), fibre: Number(r.fibre) }
    : DEFAULT_GOALS;
}

const PUT_GOALS =
    `insert into user_goals (user_id, kcal, protein, carbs, fat, fibre) values (?,?,?,?,?,?)
     on conflict (user_id) do update set kcal = excluded.kcal, protein = excluded.protein,
       carbs = excluded.carbs, fat = excluded.fat, fibre = excluded.fibre`;

export async function putGoals(userId: string, x: Goals) {
  await run(PUT_GOALS, userId, x.kcal, x.protein, x.carbs, x.fat, x.fibre);
}

export async function hasGoals(userId: string): Promise<boolean> {
  return (await one('select 1 from user_goals where user_id = ?', userId)) !== undefined;
}

export async function joinedOn(userId: string): Promise<string> {
  const r = await one('select created_at from users where id = ?', userId);
  return r
    ? new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }).format(new Date(String(r.created_at)))
    : '';
}

export async function getProfile(userId: string): Promise<Profile | null> {
  const r = await one('select * from profiles where user_id = ?', userId);
  return r
    ? {
        sex: r.sex as Profile['sex'], age: Number(r.age), heightCm: Number(r.height_cm), weightKg: Number(r.weight_kg),
        activity: r.activity as Profile['activity'], aim: r.aim as Profile['aim'],
        targetKg: r.target_kg ? Number(r.target_kg) : undefined, months: r.months ? Number(r.months) : undefined,
      }
    : null;
}

/** Saves the measurements and the targets that came from them together. */
export async function putProfile(userId: string, p: Profile, x: Goals) {
  await (await open()).batch([
    {
      sql: `insert or replace into profiles (user_id, sex, age, height_cm, weight_kg, activity, aim, target_kg, months) values (?,?,?,?,?,?,?,?,?)`,
      args: [userId, p.sex, p.age, p.heightCm, p.weightKg, p.activity, p.aim, p.targetKg ?? null, p.months ?? null],
    },
    { sql: PUT_GOALS, args: [userId, x.kcal, x.protein, x.carbs, x.fat, x.fibre] },
  ], 'write');
}

export async function listCustomFoods(userId: string): Promise<Food[]> {
  return (await all('select * from custom_foods where user_id = ? order by created_at desc, rowid desc', userId)).map(toFood);
}

export async function insertCustomFood(userId: string, f: Nutrition & { name: string; serving: string; source: string }): Promise<Food> {
  const id = randomUUID();
  await run(
    'insert into custom_foods (id, user_id, name, serving, kcal, protein, carbs, fat, fibre, source) values (?,?,?,?,?,?,?,?,?,?)',
    id, userId, f.name, f.serving, f.kcal, f.protein, f.carbs, f.fat, f.fibre, f.source,
  );
  return toFood({ id, ...f });
}

export async function removeCustomFood(userId: string, id: string) {
  await run('delete from custom_foods where id = ? and user_id = ?', id, userId);
}

export type DayTotal = Nutrition & { eaten_on: string };

export async function dailyTotals(userId: string, since: string): Promise<DayTotal[]> {
  return (await all(
    `select eaten_on,
            sum(kcal * qty) as kcal, sum(protein * qty) as protein, sum(carbs * qty) as carbs,
            sum(fat * qty) as fat, sum(fibre * qty) as fibre
     from entries where user_id = ? and eaten_on >= ? group by eaten_on order by eaten_on`,
    userId, since,
  )).map((r) => ({
    eaten_on: String(r.eaten_on), kcal: Number(r.kcal), protein: Number(r.protein),
    carbs: Number(r.carbs), fat: Number(r.fat), fibre: Number(r.fibre),
  }));
}

const toDay = (r: Row): Day => ({ day: String(r.day), water: Number(r.water), sleep: Number(r.sleep), steps: Number(r.steps), mood: Number(r.mood) });

export async function listDays(userId: string, since: string): Promise<Day[]> {
  return (await all('select * from days where user_id = ? and day >= ? order by day', userId, since)).map(toDay);
}

/** `field` is checked by the caller against a fixed list, so it is safe to place in the statement. */
export async function setDay(userId: string, day: string, field: 'water' | 'sleep' | 'steps' | 'mood', value: number) {
  await run(
    `insert into days (user_id, day, ${field}) values (?,?,?) on conflict (user_id, day) do update set ${field} = excluded.${field}`,
    userId, day, value,
  );
}

/** Adds counted steps to the day's total and returns the new total. */
export async function addDaySteps(userId: string, day: string, n: number): Promise<number> {
  const r = await one(
    `insert into days (user_id, day, steps) values (?,?,?)
     on conflict (user_id, day) do update set steps = min(steps + excluded.steps, 100000) returning steps`,
    userId, day, n,
  );
  return Number(r?.steps);
}

/** Adds or removes glasses from the stored total. */
export async function addDayWater(userId: string, day: string, n: number): Promise<number> {
  const r = await one(
    `insert into days (user_id, day, water) values (?,?,max(?,0))
     on conflict (user_id, day) do update set water = max(min(water + ?, 30), 0) returning water`,
    userId, day, n, n,
  );
  return Number(r?.water);
}

/** Newest first. */
export async function listWeights(userId: string, limit: number): Promise<Weight[]> {
  return (await all('select day, kg from weights where user_id = ? order by day desc limit ?', userId, limit))
    .map((r) => ({ day: String(r.day), kg: Number(r.kg) }));
}

export async function putWeight(userId: string, day: string, kg: number) {
  await run('insert or replace into weights (user_id, day, kg) values (?,?,?)', userId, day, kg);
}

export async function removeWeight(userId: string, day: string) {
  await run('delete from weights where user_id = ? and day = ?', userId, day);
}

export async function listWorkouts(userId: string, since: string): Promise<Workout[]> {
  return (await all('select * from workouts where user_id = ? and day >= ? order by day, rowid', userId, since)).map((r) => ({
    id: String(r.id), day: String(r.day), kind: r.kind as WorkoutKind, minutes: Number(r.minutes), kcal: Number(r.kcal),
  }));
}

export async function insertWorkout(userId: string, w: Omit<Workout, 'id'>): Promise<Workout> {
  const id = randomUUID();
  await run('insert into workouts (id, user_id, day, kind, minutes, kcal) values (?,?,?,?,?,?)', id, userId, w.day, w.kind, w.minutes, w.kcal);
  return { id, ...w };
}

export async function removeWorkout(userId: string, id: string) {
  await run('delete from workouts where id = ? and user_id = ?', id, userId);
}

export async function insertEntries(userId: string, list: Omit<Entry, 'id'>[]): Promise<Entry[]> {
  const rows = list.map((e) => ({ ...e, id: randomUUID() }));
  await (await open()).batch(rows.map((e) => ({
    sql: 'insert into entries (id, user_id, eaten_on, meal, name, serving, qty, kcal, protein, carbs, fat, fibre) values (?,?,?,?,?,?,?,?,?,?,?,?)',
    args: [e.id, userId, e.eaten_on, e.meal, e.name, e.serving, e.qty, e.kcal, e.protein, e.carbs, e.fat, e.fibre],
  })), 'write');
  return rows;
}

type MealItem = Omit<Entry, 'id' | 'eaten_on' | 'meal'>;

export async function insertMeal(userId: string, name: string, entries: Entry[]) {
  const items: MealItem[] = entries.map(({ name, serving, qty, kcal, protein, carbs, fat, fibre }) => ({ name, serving, qty, kcal, protein, carbs, fat, fibre }));
  await run('insert into saved_meals (id, user_id, name, items) values (?,?,?,?)', randomUUID(), userId, name, JSON.stringify(items));
}

export async function listMeals(userId: string): Promise<SavedMeal[]> {
  return (await all('select id, name, items from saved_meals where user_id = ? order by rowid desc', userId)).map((r) => {
    const items = JSON.parse(String(r.items)) as MealItem[];
    return {
      id: String(r.id), name: String(r.name), count: items.length,
      kcal: items.reduce((t, i) => t + i.kcal * i.qty, 0), protein: items.reduce((t, i) => t + i.protein * i.qty, 0),
    };
  });
}

export async function mealItems(userId: string, id: string): Promise<MealItem[] | null> {
  const r = await one('select items from saved_meals where id = ? and user_id = ?', id, userId);
  return r ? (JSON.parse(String(r.items)) as MealItem[]) : null;
}

export async function removeMeal(userId: string, id: string) {
  await run('delete from saved_meals where id = ? and user_id = ?', id, userId);
}

/** Everything stored about one person, for their download. No password hash or login tokens. */
export async function exportRows(userId: string) {
  const rows = (table: string, order: string) => all(`select * from ${table} where user_id = ? order by ${order}`, userId);
  const [profile, targets, food, myFoods, days, weights, workouts, meals] = await Promise.all([
    rows('profiles', 'user_id'), rows('user_goals', 'user_id'), rows('entries', 'eaten_on, rowid'), rows('custom_foods', 'rowid'),
    rows('days', 'day'), rows('weights', 'day'), rows('workouts', 'day, rowid'), rows('saved_meals', 'rowid'),
  ]);
  return { profile, targets, food, my_foods: myFoods, daily: days, weight: weights, workouts, saved_meals: meals };
}

/** Removes the account and all of its data in one go. Tables are listed so this does not rely on cascades. */
export async function deleteUser(userId: string) {
  const owned = ['sessions', 'entries', 'custom_foods', 'user_goals', 'profiles', 'days', 'weights', 'workouts', 'saved_meals'];
  await (await open()).batch([
    ...owned.map((t) => ({ sql: `delete from ${t} where user_id = ?`, args: [userId] })),
    { sql: 'delete from users where id = ?', args: [userId] },
  ], 'write');
}
