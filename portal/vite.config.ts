import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

const dirname = path.dirname(new URL(import.meta.url).pathname);

const portalNodeModules = path.resolve(dirname, 'node_modules');

export default defineConfig({
  plugins: [react()],
  base: '/lotusnexus/',
  resolve: {
    alias: [
      { find: 'styled-components', replacement: path.resolve(portalNodeModules, 'styled-components') },
      { find: 'react', replacement: path.resolve(portalNodeModules, 'react') },
      { find: 'react-dom', replacement: path.resolve(portalNodeModules, 'react-dom') },
      { find: 'react-is', replacement: path.resolve(portalNodeModules, 'react-is') },
      { find: 'lotus-ui', replacement: path.resolve(dirname, '../../lotus-ui/src') },
    ],
  },
  server: {
    port: 3002,
    proxy: {
      '/lotusnexus/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/lotusnexus/, ''),
      },
    },
  },
});
