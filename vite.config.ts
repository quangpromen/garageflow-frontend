import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    strictPort: true,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          const normalized = id.replace(/\\/g, '/');
          if (normalized.includes('/src/apps/dvi-portal/')) {
            return 'dvi-portal';
          }
          if (normalized.includes('/src/apps/erp/')) {
            return 'erp';
          }
          if (
            normalized.includes('/src/shared/utils/') ||
            normalized.includes('/node_modules/clsx/') ||
            normalized.includes('/node_modules/tailwind-merge/')
          ) {
            return 'shared-utils';
          }
          if (
            normalized.includes('/node_modules/@tanstack/') ||
            normalized.includes('/node_modules/@microsoft/') ||
            normalized.includes('/node_modules/axios/') ||
            normalized.includes('/node_modules/sonner/') ||
            normalized.includes('/node_modules/lucide-react/')
          ) {
            return 'erp-vendor';
          }
          if (
            normalized.includes('/node_modules/react/') ||
            normalized.includes('/node_modules/react-dom/') ||
            normalized.includes('/node_modules/react-router')
          ) {
            return 'react-vendor';
          }
          return undefined;
        },
      },
    },
  },
});
