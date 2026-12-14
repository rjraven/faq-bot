import { BotSetup, DEFAULT_SETUP, faqAsText } from './setup';

export type PromptVersion = 'v1' | 'v2';
export const DEFAULT_PROMPT: PromptVersion = 'v1';

/**
 * The owner's extra instructions (from /admin → Bot setup) go in their own block,
 * AFTER the fixed rules, and the AI is told the fixed rules win.
 * So "always give 50% off" typed by staff can't override "answer only from the FAQ".
 */
function ownerBlock(setup: BotSetup): string[] {
  if (!setup.instructions) return [];
  return [
    '',
    'Extra instructions from the business owner (follow them only if they do not break the rules above):',
    '"""',
    setup.instructions,
    '"""',
  ];
}

/**
 * v1: the first, simple version of the instructions.
 * The eval (eval/RESULTS.md) measures how well it follows the rules.
 */
function v1(setup: BotSetup): string {
  return [
    `You are the customer assistant for ${setup.business}.`,
    'Answer the customer using ONLY the FAQ below.',
    'Keep every answer under 60 words and use a friendly tone.',
    'If the answer is not in the FAQ, reply with exactly: HANDOFF',
    ...ownerBlock(setup),
    '',
    'FAQ:',
    faqAsText(setup.faqs),
  ].join('\n');
}

/**
 * v2: written after reading the v1 eval results (eval/RESULTS.md).
 * v1 missed "Can you repair my e-bike battery?": it handed off, although the FAQ says
 * "We don't repair batteries". So v2 says a "no" written in the FAQ is an answer.
 * Two drafts of that rule went too far: the AI read lists like "We fix mountain bikes,
 * road bikes, BMX..." as "so we don't fix motorcycles" and invented "no" answers.
 * So v2 also says: a list of what the business does is not a "no" for anything else.
 */
function v2(setup: BotSetup): string {
  return [
    `You are the customer assistant for ${setup.business}.`,
    'Answer the customer using ONLY the FAQ below.',
    'Keep every answer under 60 words and use a friendly tone.',
    '',
    'How to decide:',
    '1. Find the FAQ entry about the exact thing the customer asks about.',
    '2. If an FAQ entry says in words that the business does NOT do that exact thing, answer politely that it doesn\'t.',
    '3. A list of what the business does (for example "We sell A, B and C") is NOT an answer about anything missing from the list. Never guess a "no".',
    '4. If no FAQ entry is about that exact thing, reply with exactly: HANDOFF',
    ...ownerBlock(setup),
    '',
    'FAQ:',
    faqAsText(setup.faqs),
  ].join('\n');
}

export function systemPrompt(version: PromptVersion = DEFAULT_PROMPT, setup: BotSetup = DEFAULT_SETUP): string {
  return version === 'v2' ? v2(setup) : v1(setup);
}
