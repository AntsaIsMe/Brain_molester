import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // Charge aussi les variables sans prefixe VITE_ (ici : lecture de .env pour le proxy).
  const env = loadEnv(mode, '.', '');
  const backendUrl = env.VITE_BACKEND_URL || 'http://127.0.0.1:3000';

  return {
    plugins: [react()],
    server: {
      port: 5173,
      open: true,
      // Dev navigateur : les appels /api et /health vont au backend Node/Express.
      // Meme origine, donc pas de CORS. (L'APK n'utilise pas ce proxy : voir
      // VITE_API_BASE_URL dans .env.example.)
      proxy: {
        '/api': backendUrl,
        '/health': backendUrl,
      },
    },
    build: {
      outDir: 'dist',
      sourcemap: false,
    },
  };
});
