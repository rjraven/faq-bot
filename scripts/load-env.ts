import fs from 'fs';
import path from 'path';
import { loadEnvConfig } from '@next/env';

/** Settings whose values are secrets the user pastes in (and may contain a $ sign). */
const SECRET_KEYS = ['DB_PASSWORD', 'ADMIN_PASSWORD', 'OPENROUTER_API_KEY'];

/**
 * Next.js reads "$abc" inside .env as "insert the setting called abc", so a password like
 * "pa$sWord" silently becomes "pa". This escapes every "$" in the secret lines as "\$"
 * (which Next.js reads back as a plain "$"). Returns the names of the lines it changed.
 */
export function escapeDollarSigns(text: string): { text: string; changed: string[] } {
  const changed: string[] = [];
  const out = text.replace(/^([A-Z0-9_]+)=(.*)$/gm, (line, key: string, value: string) => {
    if (!SECRET_KEYS.includes(key)) return line;
    const fixed = value.replace(/(?<!\\)\$/g, '\\$');
    if (fixed !== value) changed.push(key);
    return `${key}=${fixed}`;
  });
  return { text: out, changed };
}

/**
 * Loads .env exactly the way the Next.js app does, so scripts (database setup, eval)
 * and the app always see the same values. Fixes unescaped "$" signs first.
 */
export function loadEnv(root = path.resolve(__dirname, '..')): void {
  const file = path.join(root, '.env');
  if (fs.existsSync(file)) {
    const { text, changed } = escapeDollarSigns(fs.readFileSync(file, 'utf8'));
    if (changed.length) {
      fs.writeFileSync(file, text);
      console.log(`Note: ${changed.join(', ')} had a "$" sign. Next.js would read it wrong, so .env now has "\\$" there (same password).`);
    }
  }
  loadEnvConfig(root, true, { info: () => {}, error: console.error });
}
