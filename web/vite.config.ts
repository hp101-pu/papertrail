import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  // The browser calls /api on the same address; Vite passes it to the Nest server.
  server: { port: 5173, proxy: { '/api': 'http://localhost:3000' } },
});
