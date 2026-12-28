import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom'],
          'vendor-three': ['three'],
          'vendor-r3f': ['@react-three/fiber', '@react-three/drei', '@react-three/postprocessing', 'postprocessing']
        }
      }
    }
  },
  server: {
    proxy: {
      '/api': 'http://127.0.0.1:5050',
      '/health': 'http://127.0.0.1:5050',
      '/capabilities': 'http://127.0.0.1:5050',
      '/execute': 'http://127.0.0.1:5050'
    }
  }
});
