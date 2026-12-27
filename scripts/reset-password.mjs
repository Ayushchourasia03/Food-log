// Run with: npm run reset-password -- USERNAME. Sets a new password and logs that user out everywhere.
import { existsSync } from 'node:fs';
import { randomBytes, scryptSync } from 'node:crypto';
import { createInterface } from 'node:readline/promises';
import { DatabaseSync } from 'node:sqlite';

if (existsSync('.env.local')) process.loadEnvFile('.env.local');
const fail = (msg) => { console.error(msg); process.exit(1); };

const username = process.argv[2]?.trim().toLowerCase();
if (!username) fail('Usage: npm run reset-password -- USERNAME');
const file = process.env.FOOD_LOG_DB || 'data/food-log.db';
if (!existsSync(file)) fail(`No database at ${file}. Run this from the project folder.`);
const db = new DatabaseSync(file);
db.exec('pragma busy_timeout = 5000');
const user = db.prepare('select id from users where username = ?').get(username);
if (!user) fail(`No user called "${username}".`);

const rl = createInterface({ input: process.stdin, output: process.stdout });
const password = await rl.question('New password (at least 8 characters, shown as you type): ');
rl.close();
if (password.length < 8 || password.length > 200) fail('Use a password of 8 to 200 characters. Nothing was changed.');

// Same "salt:hash" format as src/lib/auth.ts. Change both together.
const salt = randomBytes(16).toString('hex');
const key = scryptSync(password.normalize('NFKC'), salt, 64, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
db.prepare('update users set password_hash = ? where id = ?').run(`${salt}:${key.toString('hex')}`, user.id);
db.prepare('delete from sessions where user_id = ?').run(user.id);
console.log(`Password changed for ${username}.`);
