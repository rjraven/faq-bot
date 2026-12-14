import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { escapeDollarSigns, loadEnv } from '../scripts/load-env';

describe('.env with a "$" in a password (regression: app got a shorter password than the setup script)', () => {
  it('escapes $ only in secret lines, once', () => {
    const r = escapeDollarSigns('DB_PASSWORD=rg$Ab12!x\nDATABASE_URL=postgres://x\nADMIN_PASSWORD=a\\$b\n');
    expect(r.text).toBe('DB_PASSWORD=rg\\$Ab12!x\nDATABASE_URL=postgres://x\nADMIN_PASSWORD=a\\$b\n');
    expect(r.changed).toEqual(['DB_PASSWORD']);
    expect(escapeDollarSigns(r.text).changed).toEqual([]); // running it again changes nothing
  });
  it('after the fix, the Next.js loader reads the exact password', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'envtest-'));
    fs.writeFileSync(path.join(dir, '.env'), 'DB_PASSWORD=rg$Ab12cd!x\r\n');
    const saved = process.env.DB_PASSWORD;
    delete process.env.DB_PASSWORD;
    try {
      loadEnv(dir);
      expect(process.env.DB_PASSWORD).toBe('rg$Ab12cd!x');
      expect(fs.readFileSync(path.join(dir, '.env'), 'utf8')).toContain('DB_PASSWORD=rg\\$Ab12cd!x');
    } finally {
      process.env.DB_PASSWORD = saved;
    }
  });
});
