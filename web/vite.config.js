import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// During development the page talks to the gateway, like in production.
const gateway = 'http://127.0.0.1:4000';

export default defineConfig({
  plugins: [react()],
  server: { proxy: { '/api': gateway, '/uploads': gateway, '/api-docs': gateway } },
});
