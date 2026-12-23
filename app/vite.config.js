import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
export default defineConfig({
  base: './', worker: { format: 'es' }, server: { fs: { allow: ['..'] } }, resolve: { alias: { '@night': fileURLToPath(new URL('../src/index.js', import.meta.url)) } },
  build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 700 },
});
