import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Relative asset paths, so the build works at a domain root (Vercel, Netlify)
  // and in a sub-folder (GitHub Pages) without changes. The app uses #/ routes.
  base: './',
});
