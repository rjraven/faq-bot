import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  resolve: { alias: { '@': path.resolve(__dirname) } },
  test: {
    include: ['tests/**/*.test.ts'],
    // Tests always use the in-memory database and the free mock AI.
    env: { DATABASE_URL: '', MOCK_AI: 'true', OPENROUTER_API_KEY: '', ADMIN_PASSWORD: 'test-admin-pass', PUBLIC_DEMO: '' },
    testTimeout: 20000,
  },
});
