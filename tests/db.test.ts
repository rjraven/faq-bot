import { beforeEach, describe, expect, it } from 'vitest';
import { connectionString, createHandoff, listOpenHandoffs, resetDbForTests, resolveHandoff } from '@/lib/db';

describe('handoff storage (real Postgres engine via PGlite)', () => {
  beforeEach(() => resetDbForTests());

  it('saves a handoff as open, then resolves it', async () => {
    const h = await createHandoff('Do you fix motorcycles?', 'rosa@example.com');
    expect(h).toMatchObject({ question: 'Do you fix motorcycles?', email: 'rosa@example.com', status: 'open' });
    expect(await listOpenHandoffs()).toHaveLength(1);
    expect(await resolveHandoff(h.id)).toBe(true);
    expect(await listOpenHandoffs()).toHaveLength(0);
  });

  it('resolving twice or a missing id returns false', async () => {
    const h = await createHandoff('q', 'a@example.com');
    expect(await resolveHandoff(h.id)).toBe(true);
    expect(await resolveHandoff(h.id)).toBe(false);
    expect(await resolveHandoff(99999)).toBe(false);
  });

  it('lists oldest first', async () => {
    await createHandoff('first', 'a@example.com');
    await createHandoff('second', 'b@example.com');
    expect((await listOpenHandoffs()).map((h) => h.question)).toEqual(['first', 'second']);
  });

  it('stores tricky text safely (quotes, SQL-looking input)', async () => {
    const q = "Robert'); DROP TABLE handoffs;--";
    await createHandoff(q, 'x@example.com');
    expect((await listOpenHandoffs())[0].question).toBe(q);
  });
});

describe('connection string', () => {
  it('inserts the password URL-encoded so special characters are safe', () => {
    const url = connectionString({
      DATABASE_URL: 'postgresql://postgres.abc:[YOUR-DATABASE-PASSWORD]@host:6543/postgres',
      DB_PASSWORD: 'a$b?c@d.e',
    } as unknown as NodeJS.ProcessEnv);
    expect(url).toBe('postgresql://postgres.abc:a%24b%3Fc%40d.e@host:6543/postgres');
    expect(new URL(url!).password).toBe('a%24b%3Fc%40d.e');
  });
  it('returns null when DATABASE_URL is empty', () => {
    expect(connectionString({ DATABASE_URL: '' } as unknown as NodeJS.ProcessEnv)).toBeNull();
  });
});
