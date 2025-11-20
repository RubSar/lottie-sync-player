import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: [
      // Array format ensures proper matching order (most specific first)
      {
        find: '@/core',
        replacement: path.resolve(__dirname, './src/app/core'),
      },
      {
        find: '@/features',
        replacement: path.resolve(__dirname, './src/app/features'),
      },
      {
        find: '@/infrastructure',
        replacement: path.resolve(__dirname, './src/app/infrastructure'),
      },
      {
        find: '@/ui',
        replacement: path.resolve(__dirname, './src/app/ui'),
      },
      {
        find: '@/app',
        replacement: path.resolve(__dirname, './src/app'),
      },
      {
        find: /^@\/(.*)$/,
        replacement: path.resolve(__dirname, './src/$1'),
      },
    ],
  },
});
