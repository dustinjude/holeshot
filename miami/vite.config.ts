import { defineConfig } from 'vite';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = dirname(fileURLToPath(import.meta.url));
// Everything is addressed relative to the page, so the built folder runs from any address, a private test page included.
export default defineConfig({
  root: ROOT,
  base: './',
  cacheDir: process.env.VITE_CACHE || join(ROOT, '..', 'node_modules', '.vite-miami'),
  build: { outDir: join(ROOT, 'dist'), emptyOutDir: true, target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 2000 },
  server: { hmr: false, watch: null },
});
