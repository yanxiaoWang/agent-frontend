import { defineConfig } from 'electron-vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  main: {
    resolve: {
      alias: {
        '@agent/shared': path.resolve(__dirname, '../../packages/shared/src'),
      },
    },
  },
  preload: {
    resolve: {
      alias: {
        '@agent/shared': path.resolve(__dirname, '../../packages/shared/src'),
      },
    },
  },
  renderer: {
    resolve: {
      alias: {
        '@agent/shared': path.resolve(__dirname, '../../packages/shared/src'),
      },
    },
    plugins: [react()],
  },
});
