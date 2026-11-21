import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The browser talks straight to the Nest server (VITE_API_URL, default http://localhost:3000; the server allows our origin through CORS_ORIGIN).
export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
    // Windows bind mounts into Docker don't deliver file-change events, so poll instead.
    watch: process.env.VITE_USE_POLLING === 'true' ? { usePolling: true, interval: 300 } : undefined,
  },
});
