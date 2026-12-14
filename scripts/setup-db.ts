/**
 * Creates the "handoffs" and "bot_settings" tables in your database (safe to run more than once).
 * Reads DATABASE_URL and DB_PASSWORD from .env.   Run: npm run db:setup
 */
import path from 'path';
import { loadEnv } from './load-env';
loadEnv(path.resolve(__dirname, '..'));

(async () => {
  const { connectionString, ensureSchema, listOpenHandoffs } = await import('../lib/db');
  const url = connectionString();
  if (!url) {
    console.error('\nDATABASE_URL is empty in .env, so there is no database to set up.\n');
    process.exit(1);
  }
  const host = new URL(url).host;
  console.log(`Connecting to ${host} ...`);
  try {
    await ensureSchema();
    const open = await listOpenHandoffs();
    console.log(`OK - the "handoffs" table is ready (${open.length} open handoffs).`);
    process.exit(0);
  } catch (err) {
    const msg = (err as Error).message;
    console.error('\nCould not set up the database: ' + msg);
    if (/password authentication/i.test(msg)) console.error('-> Check DB_PASSWORD in .env.');
    if (/ENOTFOUND|EAI_AGAIN/i.test(msg)) console.error('-> Check DATABASE_URL in .env and your internet connection.');
    process.exit(1);
  }
})();
