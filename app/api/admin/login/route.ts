import { ADMIN_COOKIE, checkAdminPassword, clientKey, rateLimited, sessionCookieValue } from '@/lib/guard';

export const runtime = 'nodejs';

const cookieFlags = () =>
  `Path=/; HttpOnly; SameSite=Strict; Max-Age=28800${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`;

/** POST /api/admin/login  { "password": "..." }  ->  sets the admin session cookie (8 hours). */
export async function POST(req: Request) {
  if (rateLimited('login:' + clientKey(req), 5)) {
    return Response.json({ error: 'Too many tries. Wait a minute.' }, { status: 429 });
  }
  if (!process.env.ADMIN_PASSWORD) {
    return Response.json({ error: 'The staff page is off. Set ADMIN_PASSWORD in .env, then restart.' }, { status: 503 });
  }
  const body = await req.json().catch(() => null);
  if (!checkAdminPassword(String(body?.password ?? ''))) {
    return Response.json({ error: 'Wrong password.' }, { status: 401 });
  }
  return Response.json({ ok: true }, { headers: { 'Set-Cookie': `${ADMIN_COOKIE}=${sessionCookieValue()}; ${cookieFlags()}` } });
}

/** DELETE /api/admin/login  ->  log out. */
export async function DELETE() {
  return Response.json({ ok: true }, { headers: { 'Set-Cookie': `${ADMIN_COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0` } });
}
