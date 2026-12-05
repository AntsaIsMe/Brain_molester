import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import basicSsl from '@vitejs/plugin-basic-ssl'

// https://vite.dev/config/
export default defineConfig({
  // Self-signed HTTPS. Required because getUserMedia (webcam) only works in a
  // secure context when the site is opened from another device over the LAN.
  plugins: [react(), basicSsl()],
  server: {
    // Listen on all network interfaces (0.0.0.0) so other devices can connect.
    host: true,
    port: 5174,
    strictPort: true,
    // Forward API calls to the local FastAPI backend. Keeping the call
    // same-origin avoids CORS and hardcoded localhost URLs.
    proxy: {
      '/yolo': 'http://127.0.0.1:8000',
      '/health': 'http://127.0.0.1:8000',
    },
  },
  preview: {
    host: true,
    port: 4174,
  },
})
