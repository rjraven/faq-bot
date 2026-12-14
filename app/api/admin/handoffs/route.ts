import { listOpenHandoffs, resolveHandoff } from '@/lib/db';
import { isAdminRequest, maskEmail } from '@/lib/guard';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const unauthorized = () => Response.json({ error: 'Please log in.' }, { status: 401 });

/** GET /api/admin/handoffs  ->  open handoffs, oldest first. */
export async function GET(req: Request) {
  if (!isAdminRequest(req)) return unauthorized();
  const items = await listOpenHandoffs();
  const publicDemo = process.env.PUBLIC_DEMO === 'true';
  return Response.json({
    items: items.map((h) => ({ ...h, email: publicDemo ? maskEmail(h.email) : h.email })),
  });
}

/** POST /api/admin/handoffs  { "id": 12 }  ->  mark as resolved. */
export async function POST(req: Request) {
  if (!isAdminRequest(req)) return unauthorized();
  const body = await req.json().catch(() => null);
  const id = Number(body?.id);
  if (!Number.isInteger(id) || id <= 0) return Response.json({ error: 'Bad id.' }, { status: 400 });
  const ok = await resolveHandoff(id);
  return ok ? Response.json({ ok: true }) : Response.json({ error: 'Not found or already resolved.' }, { status: 404 });
}
