import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import electron from 'vite-plugin-electron';
import renderer from 'vite-plugin-electron-renderer';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rootDir = resolve(__dirname, '../..');

export default defineConfig({
  root: resolve(rootDir, 'src'),
  publicDir: resolve(rootDir, 'public'),
  plugins: [
    react(),
    electron([
      {
        entry: resolve(rootDir, 'electron/main/main.ts'),
        vite: {
          build: {
            outDir: resolve(rootDir, 'dist-electron'),
          },
        },
      },
      {
        entry: resolve(rootDir, 'electron/main/preload.ts'),
        onstart(options) {
          options.reload();
        },
        vite: {
          build: {
            outDir: resolve(rootDir, 'dist-electron'),
            rollupOptions: {
              output: {
                format: 'cjs',
              },
            },
          },
        },
      },
    ]),
    renderer(),
  ],
  resolve: {
    alias: {
      '@': resolve(rootDir, 'src'),
      '@electron': resolve(rootDir, 'electron'),
    },
  },
  server: {
    port: 5173,
    host: '0.0.0.0',
    strictPort: true,
    hmr: {
      clientPort: 5173,
    },
  },
  build: {
    outDir: resolve(rootDir, 'dist'),
    emptyOutDir: true,
    sourcemap: true,
  },
});
