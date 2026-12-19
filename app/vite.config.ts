import { defineConfig } from 'vite';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root: ROOT,
  base: '/n/',
  publicDir: false,
  build: {
    outDir: join(ROOT, '..', 'dist', 'n'),
    emptyOutDir: true,
    target: 'es2022',
    sourcemap: false,
    minify: true,
  },
  server: {
    port: 5178,
    proxy: {
      '/models': 'http://127.0.0.1:4173',
      '/api': 'http://127.0.0.1:4173',
    },
  },
});
