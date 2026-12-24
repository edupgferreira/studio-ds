import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// The portfolio is served at the root of the Pages site. @studio/ui is imported as source.
export default defineConfig({
  base: '/',
  plugins: [react(), tailwindcss()],
});
