import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const manifest = JSON.stringify({
  name: 'Eduardo Ferreira, Product Designer',
  short_name: 'Edu Ferreira',
  icons: [
    { src: './icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: './icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: './icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
});

function webManifest(): Plugin {
  return {
    name: 'web-manifest',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'site.webmanifest', source: manifest });
    },
    configureServer(server) {
      server.middlewares.use('/site.webmanifest', (_request, response) => {
        response.setHeader('Content-Type', 'application/manifest+json');
        response.end(manifest);
      });
    },
  };
}

// The portfolio is served at the root of the Pages site. @studio/ui is imported as source.
export default defineConfig({
  base: '/',
  // The Footer's copyright year.
  define: { __BUILD_YEAR__: JSON.stringify(new Date().getFullYear()) },
  // The favicon and app icons come straight from the design system (pnpm icons): no second copy.
  publicDir: '../../packages/ui/src/brand',
  plugins: [react(), tailwindcss(), webManifest()],
});
