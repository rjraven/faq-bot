import { createHmac, timingSafeEqual } from 'crypto';

// ---------- input checks ----------
export const MAX_QUESTION_CHARS = 500;
const EMAIL = /^[^\s@,]+@[^\s@,]+\.[A-Za-z]{2,}$/;

export function cleanText(value: unknown, maxChars: number): string {
  return String(value ?? '')
    .replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxChars);
}

export function isValidEmail(value: string): boolean {
  return value.length <= 200 && EMAIL.test(value);
}

/** "Bring your own key": only accept something that looks like an OpenRouter key. */
export function isOpenRouterKey(value: string): boolean {
  return /^sk-or-[A-Za-z0-9_-]{20,200}$/.test(value);
}

export function maskEmail(email: string): string {
  const [user, domain] = email.split('@');
  if (!domain) return '***';
  return `${user.slice(0, 1)}***@${domain}`;
}

// ---------- simple rate limit (per server instance) ----------
const hits = new Map<string, { count: number; resetAt: number }>();

export function rateLimited(key: string, limit = 20, windowMs = 60_000): boolean {
  const now = Date.now();
  const entry = hits.get(key);
  if (!entry || now > entry.resetAt) {
    hits.set(key, { count: 1, resetAt: now + windowMs });
    return false;
  }
  entry.count += 1;
  return entry.count > limit;
}

export function clientKey(req: Request): string {
  return req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'local';
}

// ---------- admin session ----------
export const ADMIN_COOKIE = 'admin_session';

function adminToken(password: string): string {
  return createHmac('sha256', password).update('toledo-admin-session-v1').digest('hex');
}

export function checkAdminPassword(given: string): boolean {
  const real = process.env.ADMIN_PASSWORD ?? '';
  if (!real) return false; // admin is disabled until a password is set
  const a = Buffer.from(adminToken(given));
  const b = Buffer.from(adminToken(real));
  return a.length === b.length && timingSafeEqual(a, b);
}

export function sessionCookieValue(): string {
  return adminToken(process.env.ADMIN_PASSWORD ?? '');
}

export function isAdminRequest(req: Request): boolean {
  if (!process.env.ADMIN_PASSWORD) return false;
  const cookie = req.headers.get('cookie') ?? '';
  const match = cookie.match(new RegExp(`(?:^|;\\s*)${ADMIN_COOKIE}=([a-f0-9]+)`));
  if (!match) return false;
  const a = Buffer.from(match[1]);
  const b = Buffer.from(sessionCookieValue());
  return a.length === b.length && timingSafeEqual(a, b);
}
