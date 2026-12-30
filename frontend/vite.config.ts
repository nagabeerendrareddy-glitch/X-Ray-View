import path from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const frontendDir = import.meta.dirname;

export default defineConfig({
  root: frontendDir,
  plugins: [react()],
  resolve: {
    alias: {
      '@engine': path.resolve(frontendDir, '../backend/src/engine'),
    },
  },
  server: {
    port: 5173,
    host: '127.0.0.1',
    fs: {
      allow: [path.resolve(frontendDir, '..')],
    },
  },
  build: {
    outDir: path.resolve(frontendDir, 'dist'),
    emptyOutDir: true,
  },
});
