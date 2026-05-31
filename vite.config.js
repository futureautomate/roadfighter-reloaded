import { defineConfig } from 'vite';

// Minimal Vite config. Vite auto-detects index.html at the project root and
// bundles /src/main.js. `base: './'` makes the built game work from any
// folder (handy for itch.io / static hosting later).
export default defineConfig({
  base: './',
  server: {
    open: true, // auto-open the browser on `npm run dev`
  },
});
