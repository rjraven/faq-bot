import { answerQuestion } from '@/lib/answer';
import { MAX_QUESTION_CHARS, cleanText, clientKey, isOpenRouterKey, rateLimited } from '@/lib/guard';
import { getSetup } from '@/lib/db';
import type { PromptVersion } from '@/lib/prompts';
import { BotSetup, validateSetup } from '@/lib/setup';

export const runtime = 'nodejs';

/**
 * POST /api/chat   { "question": "..." }
 * Optional header x-openrouter-key: the visitor's own key ("bring your own key").
 * It's used for this one request only: never stored, never logged.
 * Public demo only: the body may also carry the visitor's own "Bot setup" (kept in their browser).
 */
export async function POST(req: Request) {
  if (rateLimited('chat:' + clientKey(req), 20)) {
    return Response.json({ error: 'Too many messages. Please wait a minute.' }, { status: 429 });
  }
  const body = await req.json().catch(() => null);
  const question = cleanText(body?.question, MAX_QUESTION_CHARS);
  if (!question) {
    return Response.json({ error: 'Please type a question.' }, { status: 400 });
  }

  const visitorKey = req.headers.get('x-openrouter-key')?.trim();
  let mode: 'mock' | 'ai' = 'mock';
  let apiKey: string | undefined;
  if (visitorKey) {
    if (!isOpenRouterKey(visitorKey)) {
      return Response.json({ error: "That doesn't look like an OpenRouter key (it should start with sk-or-)." }, { status: 400 });
    }
    mode = 'ai';
    apiKey = visitorKey;
  } else if (process.env.MOCK_AI !== 'true' && process.env.OPENROUTER_API_KEY) {
    mode = 'ai';
    apiKey = process.env.OPENROUTER_API_KEY;
  }

  let setup: BotSetup;
  if (process.env.PUBLIC_DEMO === 'true' && body?.setup) {
    const checked = validateSetup(body.setup);
    if (!checked.ok) return Response.json({ error: checked.error }, { status: 400 });
    setup = checked.setup;
  } else {
    setup = await getSetup();
  }

  const result = await answerQuestion(question, {
    setup,
    mode,
    apiKey,
    model: process.env.OPENROUTER_MODEL || undefined,
    promptVersion: (process.env.PROMPT_VERSION as PromptVersion) || undefined,
  });
  return Response.json({ reply: result.reply, handoff: result.handoff, mode: result.mode });
}
