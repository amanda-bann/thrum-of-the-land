import { defineConfig } from 'vite';

// base './' so the built zip works from any itch.io sub-path.
export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 2000 },
});
