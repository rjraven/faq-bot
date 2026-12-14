import { afterEach, describe, expect, it, vi } from 'vitest';
import { HANDOFF_MESSAGE, answerQuestion, isHandoff, limitWords } from '@/lib/answer';
import { mockAi } from '@/lib/ai';

describe('mock AI (keyword matching)', () => {
  it.each([
    ['What time are you open?', '8:00 AM'],
    ['How much is a tune-up?', '₱350'],
    ['Do you accept GCash?', 'GCash'],
    ['Can I get a student discount?', '10% off labor'],
    ['Do you fix e-bikes?', "don't repair batteries"],
    ['I dropped off my bike, is there storage fee?', '₱20 per day'],
  ])('%s -> mentions %s', (q, expected) => {
    expect(mockAi(q)).toContain(expected);
  });

  it.each(['Can you fix my motorcycle?', 'What is the weather tomorrow?', 'asdfgh'])('hands off when nothing matches: %s', (q) => {
    expect(mockAi(q)).toBe('HANDOFF');
  });

  it('does not treat "off" inside "offline" as the discount tag', () => {
    expect(mockAi('my bike computer is offline')).toBe('HANDOFF');
  });
});

describe('HANDOFF detection', () => {
  it.each(['HANDOFF', 'HANDOFF.', ' handoff ', 'Sorry, HANDOFF'])('detects %j', (raw) => expect(isHandoff(raw)).toBe(true));
  it.each(['We are open 8 to 6.', 'Hand off your bike at the counter'])('ignores %j', (raw) => expect(isHandoff(raw)).toBe(false));
});

describe('60-word limit', () => {
  it('keeps short answers as they are', () => expect(limitWords('Hello there.')).toBe('Hello there.'));
  it('cuts long answers at the last full sentence', () => {
    const long = 'One two three four five. '.repeat(15).trim(); // 75 words
    const out = limitWords(long);
    expect(out.split(' ').length).toBeLessThanOrEqual(60);
    expect(out.endsWith('.')).toBe(true);
  });
  it('removes wrapping quotes', () => expect(limitWords('"We are open."')).toBe('We are open.'));
});

describe('answerQuestion', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('mock mode answers from the FAQ', async () => {
    const r = await answerQuestion('How much is a tune-up?', { mode: 'mock' });
    expect(r).toMatchObject({ handoff: false, mode: 'mock' });
    expect(r.reply).toContain('₱350');
  });

  it('mock mode hands off with the friendly message', async () => {
    const r = await answerQuestion('Can you fix my motorcycle?', { mode: 'mock' });
    expect(r).toMatchObject({ handoff: true, reply: HANDOFF_MESSAGE, reason: 'not_in_faq' });
  });

  it('AI mode: an AI error becomes a handoff, never a crash', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('boom', { status: 500 })));
    const r = await answerQuestion('How much is a tune-up?', { mode: 'ai', apiKey: 'sk-or-test' });
    expect(r).toMatchObject({ handoff: true, reason: 'ai_error' });
  });

  it('AI mode: "HANDOFF" from the model becomes a handoff', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ choices: [{ message: { content: 'HANDOFF' } }] })));
    const r = await answerQuestion('Do you sell cars?', { mode: 'ai', apiKey: 'sk-or-test' });
    expect(r).toMatchObject({ handoff: true, reason: 'not_in_faq' });
  });

  it('AI mode: long model answers are cut to 60 words', async () => {
    const long = 'We are happy to help you today. '.repeat(20);
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ choices: [{ message: { content: long } }] })));
    const r = await answerQuestion('hi', { mode: 'ai', apiKey: 'sk-or-test' });
    expect(r.reply.split(' ').length).toBeLessThanOrEqual(60);
  });

  it('AI mode sends the system prompt, the key and temperature 0', async () => {
    const fetchMock = vi.fn(async () => Response.json({ choices: [{ message: { content: 'We are open 8 to 6.' } }] }));
    vi.stubGlobal('fetch', fetchMock);
    await answerQuestion('When are you open?', { mode: 'ai', apiKey: 'sk-or-abc' });
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer sk-or-abc');
    const body = JSON.parse(String(init.body));
    expect(body.temperature).toBe(0);
    expect(body.messages[0].content).toContain('Toledo Bike Repair');
    expect(body.messages[0].content).toContain('HANDOFF');
  });
});

describe('keyword matching edge cases (regression tests)', () => {
  it.each([
    ['Do you fix e-bikes?', "don't repair batteries"],
    ['how much for brakes', '₱120'],
    ['do you sell tires', 'tires, inner tubes'],
  ])('plural words still match: %s', (q, expected) => expect(mockAi(q)).toContain(expected));
});
