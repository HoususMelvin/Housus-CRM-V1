import path from 'node:path';
import { defineConfig, loadEnv } from 'vite';

// Load .env.local (and friends) into process.env so tests can read
// NEXT_PUBLIC_* vars via process.env, matching how Next.js exposes them at runtime.
export default defineConfig(({ mode }) => {
  Object.assign(process.env, loadEnv(mode, process.cwd(), ''));
  return {
    test: {
      testTimeout: 30_000,
    },
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
        '@assets': path.resolve(import.meta.dirname, './Placeholder-assets'),
      },
    },
  };
});
