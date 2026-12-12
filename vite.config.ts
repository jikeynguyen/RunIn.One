import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'charts-vendor': ['recharts'],
          'd3-vendor': ['d3'],
          'icons-vendor': ['lucide-react'],
        },
      },
    },
  },
})
