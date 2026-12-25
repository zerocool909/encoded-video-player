import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: './',
  plugins: [react()],
  server: { port: 3000, host: '0.0.0.0', allowedHosts: true },
  preview: { port: 3000, host: '0.0.0.0', allowedHosts: ['caddy', 'localhost', '127.0.0.1', '.'] },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test-setup.ts',
  },
});
