import { DEFAULT_SETUP, SetupFaq } from './setup';

export const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
export const DEFAULT_MODEL = 'openai/gpt-4o-mini';

const STOPWORDS = new Set(
  'a an the is are am do does did you your yours i me my we our us it its to of in on for at by with and or but can could would will how what when where which who why much many there this that be have has if any please po ba'.split(' '),
);

function words(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\-' ]+/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOPWORDS.has(w));
}

/**
 * Whole-word match, so the tag "off" doesn't match "offline".
 * A plural ending (s / es) is allowed, so "e-bike" still matches "e-bikes".
 */
function hasPhrase(text: string, phrase: string): boolean {
  const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[^a-z0-9])${escaped}(e?s)?([^a-z0-9]|$)`).test(text);
}

/**
 * MOCK AI: picks the best-matching FAQ answer by simple keyword overlap.
 * Free, instant and predictable, so tests and the public demo cost nothing.
 * Returns the FAQ answer, or "HANDOFF" when nothing matches well enough.
 * FAQs added on the staff page have no tags, so they match on question words only.
 */
export function mockAi(question: string, faqs: SetupFaq[] = DEFAULT_SETUP.faqs): string {
  const text = ` ${question.toLowerCase()} `;
  const qWords = new Set(words(question));
  let best = { score: 0, answer: '' };
  for (const faq of faqs) {
    let score = 0;
    for (const tag of faq.tags ?? []) if (hasPhrase(text, tag)) score += 2;
    for (const w of words(faq.q)) if (qWords.has(w)) score += 1;
    if (score > best.score) best = { score, answer: faq.a };
  }
  return best.score >= 2 ? best.answer : 'HANDOFF';
}

export class AiError extends Error {}

/** Calls OpenRouter's chat API and returns the reply text. Throws AiError on any failure. */
export async function openRouterAi(opts: {
  system: string;
  question: string;
  apiKey: string;
  model?: string;
  timeoutMs?: number;
}): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), opts.timeoutMs ?? 20000);
  try {
    const res = await fetch(OPENROUTER_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${opts.apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: opts.model ?? DEFAULT_MODEL,
        temperature: 0,
        max_tokens: 200,
        messages: [
          { role: 'system', content: opts.system },
          { role: 'user', content: opts.question },
        ],
      }),
      signal: controller.signal,
    });
    if (!res.ok) throw new AiError(`OpenRouter answered HTTP ${res.status}`);
    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content;
    if (typeof content !== 'string' || !content.trim()) throw new AiError('Empty AI reply');
    return content;
  } catch (err) {
    if (err instanceof AiError) throw err;
    throw new AiError(err instanceof Error ? err.message : 'AI request failed');
  } finally {
    clearTimeout(timer);
  }
}
