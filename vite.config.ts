import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // 1. Match requests starting with '/api' (since your app calls /api/auth)
      '/api': {
        // 2. The base URL of your Cloud Functions (STOP at 'us-central1')
        target: 'http://127.0.0.1:5001/token-vote-6489b/us-central1',

        changeOrigin: true,
        secure: false, // often needed for local dev

        // 3. Remove '/api' from the path.
        // So '/api/auth' becomes '/auth', which gets appended to the target.
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
});
