import { beforeEach, describe, expect, it } from 'vitest';
import { POST as chat } from '@/app/api/chat/route';
import { POST as handoff } from '@/app/api/handoff/route';
import { DELETE as logout, POST as login } from '@/app/api/admin/login/route';
import { GET as listHandoffs, POST as resolve } from '@/app/api/admin/handoffs/route';
import { resetDbForTests } from '@/lib/db';

let ip = 0;
const post = (body: unknown, headers: Record<string, string> = {}) =>
  new Request('http://test/api', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-forwarded-for': `10.0.0.${++ip}`, ...headers },
    body: JSON.stringify(body),
  });

async function adminCookie() {
  const res = await login(post({ password: 'test-admin-pass' }));
  return res.headers.get('set-cookie')!.split(';')[0];
}

describe('POST /api/chat', () => {
  it('answers from the FAQ in mock mode', async () => {
    const res = await chat(post({ question: 'What are your hours?' }));
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data).toMatchObject({ handoff: false, mode: 'mock' });
    expect(data.reply).toContain('Monday to Saturday');
  });
  it('hands off when the FAQ has no answer', async () => {
    const data = await (await chat(post({ question: 'Can you fix my motorcycle?' }))).json();
    expect(data.handoff).toBe(true);
  });
  it('rejects an empty question', async () => {
    expect((await chat(post({ question: '   ' }))).status).toBe(400);
  });
  it('rejects a "bring your own key" that is not an OpenRouter key', async () => {
    expect((await chat(post({ question: 'hi' }, { 'x-openrouter-key': 'hello' }))).status).toBe(400);
  });
  it('rate-limits after 20 messages a minute from the same visitor', async () => {
    const same = { 'x-forwarded-for': '10.9.9.9' };
    const statuses = [];
    for (let i = 0; i < 21; i++) statuses.push((await chat(post({ question: 'hours?' }, same))).status);
    expect(statuses.slice(0, 20).every((s) => s === 200)).toBe(true);
    expect(statuses[20]).toBe(429);
  });
});

describe('POST /api/handoff', () => {
  beforeEach(() => resetDbForTests());
  it('saves a valid handoff', async () => {
    expect((await handoff(post({ question: 'Motorcycle?', email: 'Rosa@Example.com ' }))).status).toBe(200);
  });
  it.each(['', 'not-an-email', 'a@b', 'a b@c.com'])('rejects bad email %j', async (email) => {
    expect((await handoff(post({ question: 'q', email }))).status).toBe(400);
  });
});

describe('admin', () => {
  beforeEach(() => resetDbForTests());
  it('blocks the list without login', async () => {
    expect((await listHandoffs(new Request('http://test/api'))).status).toBe(401);
  });
  it('rejects a wrong password', async () => {
    expect((await login(post({ password: 'nope' }))).status).toBe(401);
  });
  it('says the staff page is off when no ADMIN_PASSWORD is set (not "wrong password")', async () => {
    const saved = process.env.ADMIN_PASSWORD;
    process.env.ADMIN_PASSWORD = '';
    try {
      const res = await login(post({ password: '' }));
      expect(res.status).toBe(503);
      expect((await res.json()).error).toMatch(/ADMIN_PASSWORD/);
    } finally {
      process.env.ADMIN_PASSWORD = saved;
    }
  });
  it('sets an HttpOnly, SameSite=Strict cookie on login', async () => {
    const cookie = (await login(post({ password: 'test-admin-pass' }))).headers.get('set-cookie')!;
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/SameSite=Strict/);
  });
  it('full flow: customer hands off -> admin sees it -> resolves it -> list is empty', async () => {
    await handoff(post({ question: 'Do you fix motorcycles?', email: 'rosa@example.com' }));
    const cookie = await adminCookie();
    const list = await (await listHandoffs(new Request('http://test/api', { headers: { cookie } }))).json();
    expect(list.items).toHaveLength(1);
    expect(list.items[0]).toMatchObject({ question: 'Do you fix motorcycles?', email: 'rosa@example.com' });
    expect((await resolve(post({ id: list.items[0].id }, { cookie }))).status).toBe(200);
    const after = await (await listHandoffs(new Request('http://test/api', { headers: { cookie } }))).json();
    expect(after.items).toHaveLength(0);
  });
  it('a forged cookie does not work', async () => {
    const res = await listHandoffs(new Request('http://test/api', { headers: { cookie: 'admin_session=deadbeef' } }));
    expect(res.status).toBe(401);
  });
  it('masks emails in the public demo', async () => {
    process.env.PUBLIC_DEMO = 'true';
    try {
      await handoff(post({ question: 'q', email: 'rosa@example.com' }));
      const cookie = await adminCookie();
      const list = await (await listHandoffs(new Request('http://test/api', { headers: { cookie } }))).json();
      expect(list.items[0].email).toBe('r***@example.com');
    } finally {
      process.env.PUBLIC_DEMO = '';
    }
  });
  it('logout clears the cookie', async () => {
    expect((await logout()).headers.get('set-cookie')).toMatch(/Max-Age=0/);
  });
});
