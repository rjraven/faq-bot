import type { Pool } from 'pg';
import { BotSetup, DEFAULT_SETUP, validateSetup } from './setup';

export type Handoff = {
  id: number;
  question: string;
  email: string;
  created_at: string;
  status: 'open' | 'resolved';
};

export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS handoffs (
  id          BIGSERIAL PRIMARY KEY,
  question    TEXT        NOT NULL,
  email       TEXT        NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  status      TEXT        NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved')),
  resolved_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS handoffs_status_idx ON handoffs (status, created_at);
CREATE TABLE IF NOT EXISTS bot_settings (
  id          INT         PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  data        JSONB       NOT NULL,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
`;

/** Minimal query interface shared by Postgres (pg) and in-memory PGlite. */
type Query = (sql: string, params?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }>;

/**
 * Builds the connection string from .env.
 * DATABASE_URL may contain [YOUR-DATABASE-PASSWORD] (copied from Supabase);
 * DB_PASSWORD is inserted there URL-encoded, so special characters are safe.
 */
export function connectionString(env = process.env): string | null {
  const url = env.DATABASE_URL?.trim();
  if (!url) return null;
  const password = env.DB_PASSWORD ?? '';
  return url.replace(/\[YOUR-(DATABASE-)?PASSWORD\]/, encodeURIComponent(password));
}

let queryPromise: Promise<Query> | null = null;

async function createQuery(): Promise<Query> {
  const url = connectionString();
  if (url) {
    const { Pool: PgPool } = await import('pg');
    const pool: Pool = new PgPool({
      connectionString: url,
      max: 3,
      ssl: /localhost|127\.0\.0\.1/.test(url) ? false : { rejectUnauthorized: false },
    });
    return (sql, params) => pool.query(sql, params as unknown[]);
  }
  // No DATABASE_URL: use an in-memory Postgres (PGlite). Used by tests, and as a
  // fallback so the app still runs locally before Supabase is set up. Data resets on restart.
  const { PGlite } = await import('@electric-sql/pglite');
  const db = new PGlite();
  await db.exec(SCHEMA_SQL);
  return (sql, params) => db.query(sql, params as unknown[]) as Promise<{ rows: Record<string, unknown>[] }>;
}

function query(): Promise<Query> {
  if (!queryPromise) queryPromise = createQuery();
  return queryPromise;
}

/** For tests: start over with a fresh in-memory database. */
export function resetDbForTests(): void {
  queryPromise = null;
}

export async function ensureSchema(): Promise<void> {
  const q = await query();
  for (const statement of SCHEMA_SQL.split(';').map((s) => s.trim()).filter(Boolean)) {
    await q(statement);
  }
}

export async function createHandoff(question: string, email: string): Promise<Handoff> {
  const q = await query();
  const { rows } = await q(
    'INSERT INTO handoffs (question, email) VALUES ($1, $2) RETURNING id, question, email, created_at, status',
    [question, email],
  );
  return toHandoff(rows[0]);
}

export async function listOpenHandoffs(): Promise<Handoff[]> {
  const q = await query();
  if (process.env.PUBLIC_DEMO === 'true') {
    // Public demo: don't keep visitors' data longer than a week.
    await q("DELETE FROM handoffs WHERE created_at < now() - interval '7 days'");
  }
  const { rows } = await q(
    "SELECT id, question, email, created_at, status FROM handoffs WHERE status = 'open' ORDER BY created_at ASC LIMIT 200",
  );
  return rows.map(toHandoff);
}

/** Returns true if an open handoff was resolved. */
export async function resolveHandoff(id: number): Promise<boolean> {
  const q = await query();
  const { rows } = await q(
    "UPDATE handoffs SET status = 'resolved', resolved_at = now() WHERE id = $1 AND status = 'open' RETURNING id",
    [id],
  );
  return rows.length === 1;
}

// ---------- bot setup (one row) ----------

/**
 * The saved setup, or the built-in example if nothing is saved.
 * Never throws: if the database is down, the bot still answers with the example FAQ.
 */
export async function getSetup(): Promise<BotSetup> {
  try {
    const q = await query();
    const { rows } = await q('SELECT data FROM bot_settings WHERE id = 1');
    if (!rows[0]) return DEFAULT_SETUP;
    const data = typeof rows[0].data === 'string' ? JSON.parse(rows[0].data) : rows[0].data;
    const checked = validateSetup(data);
    return checked.ok ? checked.setup : DEFAULT_SETUP;
  } catch {
    return DEFAULT_SETUP;
  }
}

export async function saveSetup(setup: BotSetup): Promise<void> {
  await ensureSchema(); // creates bot_settings on first save
  const q = await query();
  await q(
    'INSERT INTO bot_settings (id, data) VALUES (1, $1::jsonb) ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()',
    [JSON.stringify(setup)],
  );
}

/** Back to the built-in example. */
export async function resetSetup(): Promise<void> {
  const q = await query();
  await q('DELETE FROM bot_settings WHERE id = 1').catch(() => undefined);
}

function toHandoff(row: Record<string, unknown>): Handoff {
  return {
    id: Number(row.id),
    question: String(row.question),
    email: String(row.email),
    created_at: new Date(row.created_at as string).toISOString(),
    status: row.status as Handoff['status'],
  };
}
