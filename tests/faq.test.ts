import { describe, expect, it } from 'vitest';
import { FAQS } from '@/lib/faq';

describe('FAQ data', () => {
  it('has 25 questions with unique ids', () => {
    expect(FAQS).toHaveLength(25);
    expect(new Set(FAQS.map((f) => f.id)).size).toBe(25);
  });
  it('every answer is already within the 60-word limit', () => {
    for (const f of FAQS) expect(f.a.split(/\s+/).length, f.id).toBeLessThanOrEqual(60);
  });
  it('every priced service shows its price in pesos', () => {
    const priced = ['tuneup', 'overhaul', 'flat', 'brakes', 'gears', 'truing', 'chain', 'pickup', 'storage'];
    for (const id of priced) expect(FAQS.find((f) => f.id === id)!.a, id).toMatch(/₱\d/);
  });
});
