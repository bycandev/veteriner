import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Geliştirme sırasında /api ile başlayan istekler backend sunucusuna (5000) yönlendirilir.
export default defineConfig({
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 1200,
  },
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:5000',
    },
  },
});
