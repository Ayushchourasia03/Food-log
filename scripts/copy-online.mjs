// Run with: npm run copy-online. Copies this computer's accounts and food logs to the online database.
// Refuses if the online database already has accounts. The local file is only read, never changed.
import { DatabaseSync } from 'node:sqlite';
import { openOnline } from './online-db.mjs';

const local = new DatabaseSync(process.env.FOOD_LOG_DB || 'data/food-log.db', { readOnly: true });
const online = openOnline();

const existing = new Set((await online.execute('select name from sqlite_master')).rows.map((r) => r.name));
if (existing.has('users') && (await online.execute('select 1 from users limit 1')).rows.length) {
  console.error('The online database already has accounts, so nothing was copied.');
  process.exit(1);
}

// Logins (sessions) are left out on purpose: everyone logs in again on the new site.
const TABLES = ['users', 'goals', 'user_goals', 'profiles', 'custom_foods', 'entries', 'days', 'weights', 'workouts', 'saved_meals'];
const schema = local.prepare("select name, sql from sqlite_master where sql is not null and name not like 'sqlite_%' order by type desc").all()
  .filter((s) => !existing.has(s.name)).map((s) => s.sql);
const inserts = [];
for (const table of TABLES) {
  if (!local.prepare('select 1 from sqlite_master where name = ?').get(table)) continue; // older local file
  const rows = local.prepare(`select * from ${table} order by rowid`).all();
  for (const row of rows) {
    const cols = Object.keys(row);
    inserts.push({ sql: `insert into ${table} (${cols.join(', ')}) values (${cols.map(() => '?').join(', ')})`, args: Object.values(row) });
  }
  console.log(`${table}: ${rows.length}`);
}
await online.batch([...schema, ...inserts], 'write'); // all or nothing
console.log('Copied to the online database.');
