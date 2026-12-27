// Shared by the scripts that talk to the online database. Its keys live in .env.turso.local, a file the app
// itself does not read, so the app on this computer keeps using data/food-log.db.
import { existsSync } from 'node:fs';
import { createClient } from '@libsql/client';

export function openOnline() {
  if (existsSync('.env.turso.local')) process.loadEnvFile('.env.turso.local');
  const { TURSO_DATABASE_URL: url, TURSO_AUTH_TOKEN: authToken } = process.env;
  if (!url) {
    console.error('Put TURSO_DATABASE_URL and TURSO_AUTH_TOKEN in a file named .env.turso.local first.');
    process.exit(1);
  }
  return createClient({ url, authToken });
}
