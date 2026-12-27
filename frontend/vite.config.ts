import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    headers: {
      // Required so Telegram OIDC (oauth.telegram.org) and Google OAuth popups can communicate back cleanly
      'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
    },
  },
});
