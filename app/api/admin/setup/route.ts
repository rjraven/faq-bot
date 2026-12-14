import { getSetup, resetSetup, saveSetup } from '@/lib/db';
import { isAdminRequest } from '@/lib/guard';
import { DEFAULT_SETUP, LIMITS, validateSetup } from '@/lib/setup';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const unauthorized = () => Response.json({ error: 'Please log in.' }, { status: 401 });
const perVisitor = () => process.env.PUBLIC_DEMO === 'true';

/** GET /api/admin/setup  ->  the full setup for the editor. */
export async function GET(req: Request) {
  if (!isAdminRequest(req)) return unauthorized();
  return Response.json({ setup: await getSetup(), defaults: DEFAULT_SETUP, limits: LIMITS, perVisitor: perVisitor() });
}

/**
 * POST /api/admin/setup  { setup }  ->  checks it and saves it.
 * Public demo: only checks it. The page keeps it in the visitor's own browser,
 * so one visitor can't change the bot for everyone.
 */
export async function POST(req: Request) {
  if (!isAdminRequest(req)) return unauthorized();
  const body = await req.json().catch(() => null);
  const checked = validateSetup(body?.setup);
  if (!checked.ok) return Response.json({ error: checked.error }, { status: 400 });
  if (!perVisitor()) {
    try {
      await saveSetup(checked.setup);
    } catch {
      return Response.json({ error: "Couldn't save to the database. Check that it's running." }, { status: 500 });
    }
  }
  return Response.json({ ok: true, setup: checked.setup, perVisitor: perVisitor() });
}

/** DELETE /api/admin/setup  ->  back to the built-in example. */
export async function DELETE(req: Request) {
  if (!isAdminRequest(req)) return unauthorized();
  if (!perVisitor()) await resetSetup();
  return Response.json({ ok: true, setup: DEFAULT_SETUP, perVisitor: perVisitor() });
}
