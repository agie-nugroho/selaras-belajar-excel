import { defineConfig } from 'vite';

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
  server: { port: 5173 },
});
