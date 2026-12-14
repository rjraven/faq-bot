import data from '../data/faq.json';
import { cleanText } from './guard';

/**
 * Everything a business can change from the staff page ("Bot setup").
 * The default is the Toledo Bike Repair example in data/faq.json.
 */
export type SetupFaq = { q: string; a: string; tags?: string[] };
export type BotSetup = {
  business: string;
  greeting: string;
  suggestions: string[]; // quick-question buttons under the greeting
  instructions: string; // extra rules from the owner (tone, wording...)
  faqs: SetupFaq[];
};

export const LIMITS = {
  business: 80,
  greeting: 250,
  suggestion: 80,
  suggestions: 4,
  instructions: 600,
  faqs: 40,
  q: 200,
  a: 600,
} as const;

export const DEFAULT_SETUP: BotSetup = {
  business: data.business,
  greeting: data.greeting,
  suggestions: data.suggestions,
  instructions: '',
  faqs: data.faqs.map((f) => ({ q: f.q, a: f.a, tags: f.tags })),
};

type Result = { ok: true; setup: BotSetup } | { ok: false; error: string };

/** Cleans a setup sent by the staff page (or a browser) and checks the limits. */
export function validateSetup(input: unknown): Result {
  if (!input || typeof input !== 'object') return { ok: false, error: 'Setup is missing.' };
  const raw = input as Record<string, unknown>;

  const business = cleanText(raw.business, LIMITS.business);
  if (!business) return { ok: false, error: 'Please enter the business name.' };

  const rawFaqs = Array.isArray(raw.faqs) ? raw.faqs : [];
  const faqs: SetupFaq[] = [];
  for (const item of rawFaqs) {
    const f = (item ?? {}) as Record<string, unknown>;
    const q = cleanText(f.q, 10_000);
    const a = cleanText(f.a, 10_000);
    if (!q && !a) continue; // empty row: ignore
    if (!q || !a) return { ok: false, error: `FAQ ${faqs.length + 1} needs both a question and an answer.` };
    if (q.length > LIMITS.q) return { ok: false, error: `FAQ ${faqs.length + 1}: the question is longer than ${LIMITS.q} characters.` };
    if (a.length > LIMITS.a) return { ok: false, error: `FAQ ${faqs.length + 1}: the answer is longer than ${LIMITS.a} characters.` };
    const tags = Array.isArray(f.tags)
      ? f.tags.map((t) => cleanText(t, 30).toLowerCase()).filter(Boolean).slice(0, 12)
      : [];
    faqs.push(tags.length ? { q, a, tags } : { q, a });
  }
  if (faqs.length === 0) return { ok: false, error: 'Add at least one question and answer.' };
  if (faqs.length > LIMITS.faqs) return { ok: false, error: `Up to ${LIMITS.faqs} FAQs, please.` };

  const instructions = cleanText(raw.instructions, 10_000);
  if (instructions.length > LIMITS.instructions) {
    return { ok: false, error: `Extra instructions: up to ${LIMITS.instructions} characters, please.` };
  }

  const suggestions = (Array.isArray(raw.suggestions) ? raw.suggestions : [])
    .map((s) => cleanText(s, LIMITS.suggestion))
    .filter(Boolean)
    .slice(0, LIMITS.suggestions);

  const greeting = cleanText(raw.greeting, LIMITS.greeting) || `Hi! 👋 I'm the ${business} assistant. How can I help?`;

  return { ok: true, setup: { business, greeting, suggestions, instructions, faqs } };
}

/** The FAQs as plain text, the way they are given to the AI. */
export function faqAsText(faqs: SetupFaq[]): string {
  return faqs.map((f, i) => `${i + 1}. Q: ${f.q}\n   A: ${f.a}`).join('\n');
}
