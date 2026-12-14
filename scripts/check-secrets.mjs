// Safety check before uploading to GitHub.
// Looks for the real values from your .env (API key, passwords, database ID)
// inside every file git is about to upload. Prints only file names, never the secret.
//
//   node scripts/check-secrets.mjs      (exit code 1 = something private was found)
import fs from 'fs';
import { execSync } from 'child_process';

const env = {};
try {
  for (const line of fs.readFileSync('.env', 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, '').replace(/\\\$/g, '$'); // \$ in .env means $
  }
} catch {
  /* no .env: only the generic patterns below are checked */
}

const secrets = [];
for (const name of ['OPENROUTER_API_KEY', 'DB_PASSWORD', 'ADMIN_PASSWORD']) {
  if (env[name] && env[name].length >= 6) secrets.push({ name, value: env[name] });
}
const ref = (env.DATABASE_URL || '').match(/postgres\.([a-z0-9]{10,})/);
if (ref) secrets.push({ name: 'Supabase project ID', value: ref[1] });

const patterns = [
  { name: 'an OpenRouter key', re: /sk-or-v1-[A-Za-z0-9]{20,}/ },
  // a real-looking link: password + an internet host name (test files use fake hosts like "host")
  { name: 'a database URL with a password', re: /postgres(ql)?:\/\/[^:\s]+:(?!\[YOUR)[^@\s]{6,}@[a-z0-9-]+(\.[a-z0-9-]+)+/i },
];

const files = execSync('git ls-files --cached', { encoding: 'utf8' }).split('\n').filter(Boolean);
const problems = [];
for (const file of files) {
  let text;
  try { text = fs.readFileSync(file, 'utf8'); } catch { continue; }
  for (const s of secrets) if (text.includes(s.value)) problems.push(`${file}: contains your ${s.name}`);
  for (const p of patterns) if (p.re.test(text)) problems.push(`${file}: looks like ${p.name}`);
}

if (problems.length) {
  console.log('STOP - private values found:');
  for (const p of problems) console.log('  ' + p);
  process.exit(1);
}
console.log(`OK - checked ${files.length} files: no keys, passwords or database IDs.`);
