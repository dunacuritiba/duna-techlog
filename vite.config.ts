import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  base: mode === 'production' ? '/duna-techlog/' : '/',
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    proxy: {
      '/api/acbr-auth': {
        target: 'https://acbrapi-sandbox.api.veraciti.com.br',
        changeOrigin: true,
        secure: false,
        rewrite: (path) => path.replace(/^\/api\/acbr-auth/, '/realms/ACBrAPI/protocol/openid-connect/token'),
      },
      '/api/acbr': {
        target: 'https://acbrapi-sandbox.api.veraciti.com.br',
        changeOrigin: true,
        secure: false,
        rewrite: (path) => path.replace(/^\/api\/acbr/, ''),
      },
    },
  },
}))
