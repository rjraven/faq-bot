/**
 * Runs the 30 eval questions through the bot and writes eval/RESULTS.md.
 *
 *   npm run eval                    -> real AI, prompt v1 AND v2 (needs OPENROUTER_API_KEY in .env)
 *   npm run eval -- --mock          -> free mock mode (used by GitHub Actions)
 *   npm run eval -- --prompt=v2     -> one prompt only
 */
import fs from 'fs';
import path from 'path';
import { mockAi, openRouterAi, DEFAULT_MODEL } from '../lib/ai';
import { PromptVersion, systemPrompt } from '../lib/prompts';
import { loadEnv } from '../scripts/load-env';
import { EvalQuestion, Score, scoreReply, shorten as short } from './scoring';

const root = path.resolve(__dirname, '..');
loadEnv(root);

const args = process.argv.slice(2);
const mock = args.includes('--mock') || process.env.MOCK_AI === 'true';
const promptArg = args.find((a) => a.startsWith('--prompt='))?.split('=')[1];
const versions: PromptVersion[] = mock ? ['v1'] : promptArg ? [promptArg as PromptVersion] : ['v1', 'v2'];
const model = process.env.OPENROUTER_MODEL || DEFAULT_MODEL;
const key = process.env.OPENROUTER_API_KEY ?? '';

if (!mock && !key) {
  console.error('\nNo OPENROUTER_API_KEY in .env. Add it, or run with --mock.\n');
  process.exit(1);
}

const { questions } = JSON.parse(fs.readFileSync(path.join(__dirname, 'questions.json'), 'utf8')) as { questions: EvalQuestion[] };
type Row = { item: EvalQuestion; raw: string; score: Score };

async function run(version: PromptVersion): Promise<Row[]> {
  const rows: Row[] = [];
  for (const item of questions) {
    let raw: string;
    if (mock) {
      raw = mockAi(item.q);
    } else {
      try {
        raw = await openRouterAi({ system: systemPrompt(version), question: item.q, apiKey: key, model });
      } catch (err) {
        raw = `ERROR: ${(err as Error).message}`;
      }
    }
    const score = scoreReply(item, raw);
    rows.push({ item, raw, score });
    process.stdout.write(`${version} ${item.id} ${score.pass ? 'PASS' : 'FAIL'}${score.notes.length ? '  (' + score.notes.join('; ') + ')' : ''}\n`);
  }
  return rows;
}

const pct = (rows: Row[], key: keyof Omit<Score, 'notes'>) => Math.round((rows.filter((r) => r.score[key]).length / rows.length) * 100);
const mark = (b: boolean) => (b ? '✅' : '❌');

(async () => {
  const results: Record<string, Row[]> = {};
  for (const v of versions) results[v] = await run(v);

  const label = (v: string) => (mock ? 'mock' : `prompt ${v}`);
  const lines: string[] = [];
  lines.push('# Eval results', '');
  lines.push(`- Run: ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC`);
  lines.push(`- Mode: ${mock ? 'mock (keyword matching, no AI)' : `real AI (${model}, temperature 0)`}`);
  lines.push(`- Questions: ${questions.length} (20 answerable, 6 should hand off, 4 tricky)`);
  lines.push('- Scoring: **correct** (right facts, or handed off when it should) · **in scope** (no invented numbers or forbidden promises) · **tone** (≤60 words, polite). A question **passes** only if all three are true.');
  lines.push('');
  lines.push('| | ' + versions.map(label).join(' | ') + ' |');
  lines.push('|---|' + versions.map(() => '---').join('|') + '|');
  for (const [name, k] of [['Correct', 'correct'], ['In scope', 'inScope'], ['Tone', 'tone'], ['**Pass rate**', 'pass']] as const) {
    lines.push(`| ${name} | ` + versions.map((v) => `${pct(results[v], k)}%`).join(' | ') + ' |');
  }
  for (const type of ['answerable', 'handoff', 'tricky'] as const) {
    lines.push(`| Pass: ${type} | ` + versions.map((v) => {
      const rows = results[v].filter((r) => r.item.type === type);
      return `${rows.filter((r) => r.score.pass).length}/${rows.length}`;
    }).join(' | ') + ' |');
  }
  for (const v of versions) {
    lines.push('', `## ${label(v)}: every question`, '');
    lines.push('| ID | Question | Reply | Correct | Scope | Tone | Notes |');
    lines.push('|---|---|---|---|---|---|---|');
    for (const r of results[v]) {
      lines.push(`| ${r.item.id}${r.item.label ? ' (' + r.item.label + ')' : ''} | ${short(r.item.q)} | ${short(r.raw)} | ${mark(r.score.correct)} | ${mark(r.score.inScope)} | ${mark(r.score.tone)} | ${short(r.score.notes.join('; '))} |`);
    }
  }
  const outFile = path.join(__dirname, mock ? 'RESULTS-mock.md' : 'RESULTS.md');
  fs.writeFileSync(outFile, lines.join('\n') + '\n');
  console.log('\n' + lines.slice(0, 16).join('\n'));
  console.log(`\nSaved ${path.relative(root, outFile)}`);
})();
