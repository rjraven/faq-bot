import { createHandoff } from '@/lib/db';
import { MAX_QUESTION_CHARS, cleanText, clientKey, isValidEmail, rateLimited } from '@/lib/guard';

export const runtime = 'nodejs';

/** POST /api/handoff   { "question": "...", "email": "..." }  ->  saved for a human to answer. */
export async function POST(req: Request) {
  if (rateLimited('handoff:' + clientKey(req), 5)) {
    return Response.json({ error: 'Too many requests. Please wait a minute.' }, { status: 429 });
  }
  const body = await req.json().catch(() => null);
  const question = cleanText(body?.question, MAX_QUESTION_CHARS);
  const email = cleanText(body?.email, 200).toLowerCase();
  if (!question) return Response.json({ error: 'The question is missing.' }, { status: 400 });
  if (!isValidEmail(email)) return Response.json({ error: 'Please enter a valid email, like name@gmail.com.' }, { status: 400 });

  try {
    await createHandoff(question, email);
  } catch {
    return Response.json({ error: "Sorry, we couldn't save that right now. Please try again in a minute." }, { status: 500 });
  }
  return Response.json({ ok: true });
}
