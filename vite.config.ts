import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    host: true,
    port: 5175,
    proxy: {
      '/api/poster': 'http://127.0.0.1:8200',
      '/health': 'http://127.0.0.1:8200',
    },
  },
  preview: {
    host: true,
    port: 5175,
    proxy: {
      '/api/poster': 'http://127.0.0.1:8200',
      '/health': 'http://127.0.0.1:8200',
    },
  },
  build: {
    outDir: 'dist',
    chunkSizeWarningLimit: 700,
  },
})
