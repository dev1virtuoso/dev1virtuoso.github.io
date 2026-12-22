import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    target: 'es2022',
    // This machine's Node runtime refuses ad-hoc signed native addons, so use
    // the WASM Rolldown binding and skip the native Lightning CSS minifier.
    cssMinify: false,
  },
});
