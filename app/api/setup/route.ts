import { getSetup } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/setup  ->  what the chat page shows: business name, greeting, quick questions.
 * (Not the FAQ answers or the owner's instructions.)
 * perVisitor = public demo: each visitor's "Bot setup" is kept in their own browser.
 */
export async function GET() {
  const s = await getSetup();
  return Response.json({
    business: s.business,
    greeting: s.greeting,
    suggestions: s.suggestions,
    perVisitor: process.env.PUBLIC_DEMO === 'true',
  });
}
