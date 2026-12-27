import 'server-only';
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import { DEFAULT_GOALS, type Entry, type Food, type Goals, type Meal, type Nutrition, type User } from './types';

/**
 * Local SQLite database (Node's built-in driver, so nothing to install or pay for).
 * The file lives in ./data/food-log.db unless FOOD_LOG_DB says otherwise.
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
  create table if not exists user_goals (
    user_id text primary key references users (id) on delete cascade,
    kcal real not null, protein real not null, carbs real not null, fat real not null, fibre real not null
  );
`;

/**
 * Files made before accounts existed have no user_id, and keep targets in the one-row goals table.
 * Rows left with a null user_id are given to the first account created (see insertUser).
 */
function addOwners(db: DatabaseSync) {
  for (const table of ['entries', 'custom_foods']) {
    const cols = db.prepare(`pragma table_info(${table})`).all();
    if (!cols.some((c) => c.name === 'user_id')) {
      db.exec(`alter table ${table} add column user_id text references users (id) on delete cascade`);
    }
  }
  if (!db.prepare('pragma table_info(users)').all().some((c) => c.name === 'google_sub')) {
    db.exec('alter table users add column google_sub text');
  }
  db.exec(`
    create unique index if not exists users_google_idx on users (google_sub);
    drop index if exists entries_day_idx;
    create index if not exists entries_user_day_idx on entries (user_id, eaten_on);
    create index if not exists custom_foods_user_idx on custom_foods (user_id);
  `);
}

const g = globalThis as unknown as { __foodDbV3?: DatabaseSync };

function open(): DatabaseSync {
  if (!g.__foodDbV3) {
    const file = process.env.FOOD_LOG_DB
      ? resolve(/* turbopackIgnore: true */ process.env.FOOD_LOG_DB)
      : join(/* turbopackIgnore: true */ process.cwd(), 'data', 'food-log.db');
    mkdirSync(dirname(file), { recursive: true });
    const db = new DatabaseSync(file);
    db.exec('pragma journal_mode = wal; pragma foreign_keys = on; pragma busy_timeout = 5000;');
    db.exec(SCHEMA);
    addOwners(db);
    g.__foodDbV3 = db;
  }
  return g.__foodDbV3;
}

type Row = Record<string, unknown>;
const all = (sql: string, ...args: (string | number)[]) => open().prepare(sql).all(...args) as Row[];
const one = (sql: string, ...args: (string | number)[]) => open().prepare(sql).get(...args) as Row | undefined;
const run = (sql: string, ...args: (string | number)[]) => open().prepare(sql).run(...args);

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

/** Returns null if the username is taken. The first account takes over anything logged before accounts existed. */
export function insertUser(username: string, passwordHash: string): User | null {
  const db = open();
  const id = randomUUID();
  db.exec('begin immediate');
  try {
    const isFirst = !one('select 1 from users limit 1');
    const added = run(
      'insert into users (id, username, password_hash) values (?,?,?) on conflict (username) do nothing',
      id, username, passwordHash,
    ).changes;
    if (isFirst) {
      run('update entries set user_id = ? where user_id is null', id);
      run('update custom_foods set user_id = ? where user_id is null', id);
      run(
        `insert into user_goals (user_id, kcal, protein, carbs, fat, fibre)
         select ?, kcal, protein, carbs, fat, fibre from goals where id = 1`,
        id,
      );
    }
    db.exec('commit');
    return added ? { id, username } : null;
  } catch (e) {
    db.exec('rollback');
    throw e;
  }
}

export function findUser(username: string): (User & { password_hash: string }) | null {
  const r = one('select id, username, password_hash from users where username = ?', username);
  return r ? { id: String(r.id), username: String(r.username), password_hash: String(r.password_hash) } : null;
}

export function findGoogleUser(sub: string): User | null {
  const r = one('select id, username from users where google_sub = ?', sub);
  return r ? { id: String(r.id), username: String(r.username) } : null;
}

/** Makes an account named after the start of the email address, adding a number if that name is taken. */
export function insertGoogleUser(sub: string, email: string): User {
  const start = email.split('@')[0].toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 24);
  const base = start.length >= 3 ? start : 'user';
  for (let i = 1; ; i++) {
    const user = insertUser(i === 1 ? base : `${base}${i}`, '');
    if (user) {
      run('update users set google_sub = ? where id = ?', sub, user.id);
      return user;
    }
  }
}

/** False if that Google account belongs to someone else, or this user already has a different one. */
export function linkGoogle(userId: string, sub: string): boolean {
  const owner = findGoogleUser(sub);
  if (owner) return owner.id === userId;
  return Number(run('update users set google_sub = ? where id = ? and google_sub is null', sub, userId).changes) === 1;
}

export function hasGoogle(userId: string): boolean {
  return one('select 1 from users where id = ? and google_sub is not null', userId) !== undefined;
}

export function insertSession(tokenHash: string, userId: string, expiresAt: number) {
  run('delete from sessions where expires_at <= ?', Date.now());
  run('insert into sessions (token_hash, user_id, expires_at) values (?,?,?)', tokenHash, userId, expiresAt);
}

export function findSessionUser(tokenHash: string): User | null {
  const r = one(
    `select u.id, u.username from sessions s join users u on u.id = s.user_id
     where s.token_hash = ? and s.expires_at > ?`,
    tokenHash, Date.now(),
  );
  return r ? { id: String(r.id), username: String(r.username) } : null;
}

export function removeSession(tokenHash: string) {
  run('delete from sessions where token_hash = ?', tokenHash);
}

export function listEntries(userId: string, date: string): Entry[] {
  return all('select * from entries where user_id = ? and eaten_on = ? order by created_at, rowid', userId, date).map(toEntry);
}

export function insertEntry(userId: string, e: Omit<Entry, 'id'>): Entry {
  const id = randomUUID();
  run(
    'insert into entries (id, user_id, eaten_on, meal, name, serving, qty, kcal, protein, carbs, fat, fibre) values (?,?,?,?,?,?,?,?,?,?,?,?)',
    id, userId, e.eaten_on, e.meal, e.name, e.serving, e.qty, e.kcal, e.protein, e.carbs, e.fat, e.fibre,
  );
  return { id, ...e };
}

export function removeEntry(userId: string, id: string) {
  run('delete from entries where id = ? and user_id = ?', id, userId);
}

export function getGoals(userId: string): Goals {
  const r = one('select kcal, protein, carbs, fat, fibre from user_goals where user_id = ?', userId);
  return r
    ? { kcal: Number(r.kcal), protein: Number(r.protein), carbs: Number(r.carbs), fat: Number(r.fat), fibre: Number(r.fibre) }
    : DEFAULT_GOALS;
}

export function putGoals(userId: string, x: Goals) {
  run(
    `insert into user_goals (user_id, kcal, protein, carbs, fat, fibre) values (?,?,?,?,?,?)
     on conflict (user_id) do update set kcal = excluded.kcal, protein = excluded.protein,
       carbs = excluded.carbs, fat = excluded.fat, fibre = excluded.fibre`,
    userId, x.kcal, x.protein, x.carbs, x.fat, x.fibre,
  );
}

export function listCustomFoods(userId: string): Food[] {
  return all('select * from custom_foods where user_id = ? order by created_at desc, rowid desc', userId).map(toFood);
}

export function insertCustomFood(userId: string, f: Nutrition & { name: string; serving: string; source: string }): Food {
  const id = randomUUID();
  run(
    'insert into custom_foods (id, user_id, name, serving, kcal, protein, carbs, fat, fibre, source) values (?,?,?,?,?,?,?,?,?,?)',
    id, userId, f.name, f.serving, f.kcal, f.protein, f.carbs, f.fat, f.fibre, f.source,
  );
  return toFood({ id, ...f });
}

export function removeCustomFood(userId: string, id: string) {
  run('delete from custom_foods where id = ? and user_id = ?', id, userId);
}

export type DayTotal = Nutrition & { eaten_on: string };

export function dailyTotals(userId: string, since: string): DayTotal[] {
  return all(
    `select eaten_on,
            sum(kcal * qty) as kcal, sum(protein * qty) as protein, sum(carbs * qty) as carbs,
            sum(fat * qty) as fat, sum(fibre * qty) as fibre
     from entries where user_id = ? and eaten_on >= ? group by eaten_on order by eaten_on`,
    userId, since,
  ).map((r) => ({
    eaten_on: String(r.eaten_on), kcal: Number(r.kcal), protein: Number(r.protein),
    carbs: Number(r.carbs), fat: Number(r.fat), fibre: Number(r.fibre),
  }));
}
