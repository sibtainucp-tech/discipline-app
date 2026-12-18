import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// inlineDynamicImports + iife: one classic script, no ES module file loading.
// Required so the bundle runs inside an Android WebView from file:// assets,
// where module scripts are blocked by CORS and produce a white screen.
export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    rollupOptions: {
      output: { inlineDynamicImports: true, format: 'iife' },
    },
  },
});
