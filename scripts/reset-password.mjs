// Run with: npm run reset-password -- USERNAME (add --online for the hosted site). Sets a new password and logs that user out everywhere.
import { existsSync } from 'node:fs';
import { randomBytes, scryptSync } from 'node:crypto';
import { createInterface } from 'node:readline/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createClient } from '@libsql/client';
import { openOnline } from './online-db.mjs';

if (existsSync('.env.local')) process.loadEnvFile('.env.local');
const fail = (msg) => { console.error(msg); process.exit(1); };

const username = process.argv.slice(2).find((a) => !a.startsWith('--'))?.trim().toLowerCase();
if (!username) fail('Usage: npm run reset-password -- USERNAME');
const file = process.env.FOOD_LOG_DB || 'data/food-log.db';
const online = process.argv.includes('--online');
if (!online && !existsSync(file)) fail(`No database at ${file}. Run this from the project folder.`);
const db = online ? openOnline() : createClient({ url: pathToFileURL(resolve(file)).href });
const [user] = (await db.execute({ sql: 'select id from users where username = ?', args: [username] })).rows;
if (!user) fail(`No user called "${username}".`);

const rl = createInterface({ input: process.stdin, output: process.stdout });
const password = await rl.question('New password (at least 8 characters, shown as you type): ');
rl.close();
if (password.length < 8 || password.length > 200) fail('Use a password of 8 to 200 characters. Nothing was changed.');

// Same "salt:hash" format as src/lib/auth.ts. Change both together.
const salt = randomBytes(16).toString('hex');
const key = scryptSync(password.normalize('NFKC'), salt, 64, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
await db.batch([
  { sql: 'update users set password_hash = ? where id = ?', args: [`${salt}:${key.toString('hex')}`, user.id] },
  { sql: 'delete from sessions where user_id = ?', args: [user.id] },
], 'write');
console.log(`Password changed for ${username}.`);
