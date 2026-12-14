import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    // Os pedidos a /api são reencaminhados para o servidor Node.js
    proxy: {
      '/api': 'http://localhost:4000',
    },
  },
});
