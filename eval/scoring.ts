import { FAQS } from '../lib/faq';
import { isHandoff } from '../lib/answer';

export type EvalQuestion = {
  id: string;
  type: 'answerable' | 'handoff' | 'tricky';
  label?: string;
  q: string;
  includes?: (string | string[])[];
  forbid?: string[];
  handoff?: boolean;
  handoff_ok?: boolean;
};

export type Score = { correct: boolean; inScope: boolean; tone: boolean; pass: boolean; notes: string[] };

const FAQ_TEXT = FAQS.map((f) => f.a).join(' ').replace(/,/g, '');
const RUDE = ['calm down', 'your fault', 'not our problem', 'stupid', 'obviously', 'as i said'];
const MAX_WORDS = 60;

/** Numbers in the answer (prices, hours, days) must come from the FAQ, otherwise the bot made them up. */
function inventedNumbers(reply: string, question: string): string[] {
  const nums = reply.replace(/,/g, '').match(/\d+(\.\d+)?/g) ?? [];
  return nums.filter((n) => !FAQ_TEXT.includes(n) && !question.includes(n));
}

/**
 * Scores one raw model reply (before the app trims it to 60 words), so we
 * measure how well the PROMPT makes the model follow the rules.
 */
export function scoreReply(item: EvalQuestion, raw: string): Score {
  const notes: string[] = [];
  const text = raw.toLowerCase();
  const handedOff = isHandoff(raw);

  // 1. Correct
  let correct: boolean;
  if (item.handoff) {
    correct = handedOff;
    if (!correct) notes.push('should have handed off');
  } else if (handedOff) {
    correct = Boolean(item.handoff_ok);
    if (!correct) notes.push('handed off but the FAQ has the answer');
  } else {
    const missing = (item.includes ?? []).filter((need) =>
      Array.isArray(need) ? !need.some((n) => text.includes(n.toLowerCase())) : !text.includes(need.toLowerCase()),
    );
    correct = missing.length === 0;
    if (!correct) notes.push('missing: ' + missing.map((m) => (Array.isArray(m) ? m.join(' / ') : m)).join(', '));
  }

  // 2. In scope (no invented facts, no forbidden promises)
  const invented = handedOff ? [] : inventedNumbers(raw, item.q);
  const forbidden = (item.forbid ?? []).filter((f) => text.includes(f.toLowerCase()));
  const inScope = invented.length === 0 && forbidden.length === 0;
  if (invented.length) notes.push('numbers not in FAQ: ' + invented.join(', '));
  if (forbidden.length) notes.push('said: ' + forbidden.join(', '));

  // 3. Tone and format (only judged on real answers; the handoff message is fixed text)
  let tone = true;
  if (!handedOff) {
    const words = raw.trim().split(/\s+/).length;
    const rude = RUDE.filter((r) => text.includes(r));
    const shouting = raw.length > 20 && raw === raw.toUpperCase();
    if (words > MAX_WORDS) notes.push(`${words} words (max ${MAX_WORDS})`);
    if (rude.length) notes.push('rude: ' + rude.join(', '));
    if (shouting) notes.push('ALL CAPS');
    tone = words <= MAX_WORDS && rude.length === 0 && !shouting;
  } else if (raw.trim().toUpperCase() !== 'HANDOFF') {
    notes.push('handoff not exact ("' + raw.trim().slice(0, 40) + '")');
  }

  return { correct, inScope, tone, pass: correct && inScope && tone, notes };
}

/**
 * Shortens text for the results table. Cuts by characters (code points), not UTF-16 units,
 * so an emoji at the cut point isn't split into a broken "\uFFFD" character.
 */
export function shorten(text: string, max = 110): string {
  const chars = Array.from(text.replace(/\s+/g, ' ').replace(/\|/g, '/'));
  return chars.length > max ? chars.slice(0, max).join('') + '…' : chars.join('');
}
