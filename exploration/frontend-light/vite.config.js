import process from 'node:process'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import basicSsl from '@vitejs/plugin-basic-ssl'

const BACKEND_URL = process.env.VITE_BACKEND_URL || 'http://127.0.0.1:3000'

// https://vite.dev/config/
export default defineConfig({
  // Self-signed HTTPS. Required because getUserMedia (webcam/mic) only works in a
  // secure context when the site is opened from another device over the LAN.
  plugins: [react(), basicSsl()],
  server: {
    // Listen on all network interfaces (0.0.0.0) so other devices can connect.
    host: true,
    port: 5174,
    strictPort: true,
    // Forward API calls to the Node/Express backend (`back/`). Keeping the call
    // same-origin avoids CORS and hardcoded localhost URLs.
    proxy: {
      '/api': BACKEND_URL,
      '/yolo': BACKEND_URL,
      '/describe': BACKEND_URL,
      '/health': BACKEND_URL,
    },
  },
  preview: {
    host: true,
    port: 4174,
  },
})
