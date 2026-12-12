import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import type { Plugin } from 'vite';
import analyzeHandler from './api/analyze';

function localAnalyzeMiddleware(): Plugin {
  return {
    name: 'briefready-local-api',
    configureServer(server) {
      server.middlewares.use('/api/analyze', async (req, res, next) => {
        if (!req.url || req.url === '/' || req.url.startsWith('/?')) {
          await analyzeHandler(req, res);
          return;
        }
        next();
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), localAnalyzeMiddleware()],
});
