import { AiError, mockAi, openRouterAi } from './ai';
import { PromptVersion, systemPrompt } from './prompts';
import { BotSetup, DEFAULT_SETUP } from './setup';

export const MAX_WORDS = 60;
export const HANDOFF_MESSAGE =
  "I don't have the answer to that, so I'll pass it to our team. What's your email? We'll reply within 1 business day.";

export type AnswerMode = 'mock' | 'ai';
export type AnswerResult = {
  handoff: boolean;
  reply: string; // what the customer sees
  raw: string; // what the AI (or mock) actually returned
  mode: AnswerMode;
  reason?: 'not_in_faq' | 'ai_error';
};

/** The model is told to reply exactly "HANDOFF". Accept small variations ("HANDOFF.", " handoff ") too. */
export function isHandoff(raw: string): boolean {
  return /\bHANDOFF\b/i.test(raw);
}

/** Enforce the 60-word limit: cut at the last full sentence that fits, or at 60 words. */
export function limitWords(text: string, max = MAX_WORDS): string {
  const clean = text.trim().replace(/^["']|["']$/g, '').replace(/\s+/g, ' ');
  const all = clean.split(' ');
  if (all.length <= max) return clean;
  const cut = all.slice(0, max).join(' ');
  const lastStop = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '));
  return lastStop > 0 ? cut.slice(0, lastStop + 1) : cut + '…';
}

export async function answerQuestion(
  question: string,
  opts: { mode: AnswerMode; apiKey?: string; promptVersion?: PromptVersion; model?: string; setup?: BotSetup },
): Promise<AnswerResult> {
  const setup = opts.setup ?? DEFAULT_SETUP;
  let raw: string;
  if (opts.mode === 'mock') {
    raw = mockAi(question, setup.faqs);
  } else {
    try {
      raw = await openRouterAi({
        system: systemPrompt(opts.promptVersion, setup),
        question,
        apiKey: opts.apiKey ?? '',
        model: opts.model,
      });
    } catch (err) {
      // Never leave the customer stuck: if the AI fails, hand off to a human.
      if (err instanceof AiError) {
        return { handoff: true, reply: HANDOFF_MESSAGE, raw: `ERROR: ${err.message}`, mode: opts.mode, reason: 'ai_error' };
      }
      throw err;
    }
  }
  if (isHandoff(raw)) {
    return { handoff: true, reply: HANDOFF_MESSAGE, raw, mode: opts.mode, reason: 'not_in_faq' };
  }
  return { handoff: false, reply: limitWords(raw), raw, mode: opts.mode };
}
