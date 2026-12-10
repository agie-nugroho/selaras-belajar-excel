import { defineConfig } from 'vite';
import { rmSync } from 'node:fs';
import { resolve } from 'node:path';

// Berkas di public/ yang hanya untuk kerja lokal dan tidak boleh ikut terbit.
const PRIVATE_PUBLIC = ['qris.jpeg'];

export default defineConfig({
  // Jalur relatif supaya hasil build jalan di root domain (Vercel/Netlify/Cloudflare)
  // maupun di subfolder GitHub Pages (/selaras-belajar-excel/).
  base: './',
  build: {
    outDir: 'dist',
    target: 'es2020',
    sourcemap: false,
    assetsInlineLimit: 0,
  },
  plugins: [{
    name: 'buang-berkas-pribadi',
    apply: 'build',
    closeBundle() {
      PRIVATE_PUBLIC.forEach((f) => rmSync(resolve('dist', f), { force: true }));
    },
  }],
  server: { port: 5173 },
});
