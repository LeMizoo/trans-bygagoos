import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  resolve: {
    // Les espaces flotte et coop viennent des dossiers voisins : une seule copie de chaque bibliothèque.
    dedupe: ['react', 'react-dom', 'react-router-dom', '@tanstack/react-query', 'axios', 'lucide-react'],
  },
  server: { port: 5173, fs: { allow: ['..'] }, proxy: { '/api': { target: 'http://localhost:3000', changeOrigin: true } } },
});
