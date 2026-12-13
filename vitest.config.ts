import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// Local runs read TEST_DATABASE_URL from .env.local; CI sets it directly.
if (existsSync('.env.local')) process.loadEnvFile('.env.local');

export default defineConfig({
  esbuild: { jsx: 'automatic' },
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: { include: ['tests/**/*.test.ts'], fileParallelism: false },
});
