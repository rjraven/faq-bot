import { describe, expect, it } from 'vitest';
import { shorten } from '../eval/scoring';
import { systemPrompt } from '@/lib/prompts';

const LONE_SURROGATE = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/;

describe('eval results table', () => {
  it('does not split an emoji when shortening a reply (regression: "�" in RESULTS.md)', () => {
    const reply = 'a'.repeat(109) + '😊 we fix it for free.';
    const out = shorten(reply);
    expect(out).not.toMatch(LONE_SURROGATE);
    expect(out.endsWith('😊…')).toBe(true);
  });
  it('keeps short text as is and escapes table pipes', () => {
    expect(shorten('Yes | no')).toBe('Yes / no');
  });
});

describe('prompt v2', () => {
  it('treats a "no" in the FAQ as an answer, not a handoff', () => {
    const p = systemPrompt('v2');
    expect(p).toMatch(/says in words that the business does NOT do that exact thing, answer politely/);
  });
  it('does not let the AI invent a "no" for topics the FAQ never mentions (regression: v2 draft 1)', () => {
    const p = systemPrompt('v2');
    expect(p).toMatch(/A list of what the business does .* is NOT an answer about anything missing from the list/);
    expect(p).toMatch(/If no FAQ entry is about that exact thing, reply with exactly: HANDOFF/);
  });
  it('keeps everything else from v1 (same FAQ, same 60-word rule)', () => {
    expect(systemPrompt('v2')).toContain(systemPrompt('v1').split('FAQ:\n')[1]);
    expect(systemPrompt('v2')).toMatch(/under 60 words/);
  });
});
