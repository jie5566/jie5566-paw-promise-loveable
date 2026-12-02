import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// https://vite.dev/config/
// The old local AI dev server (scripts/echo-ai-server) is not part of the Lovable version:
// AI runs in a Lovable Cloud edge function instead.
export default defineConfig({
  server: { host: '::', port: 8080 },
  plugins: [react(), tailwindcss()],
});
