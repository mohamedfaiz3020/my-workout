import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
// PREVIEW=1 builds the private preview, which has no service worker, no push and only the male body.
export default defineConfig({
  base: './',
  plugins: [react()],
  define: { __PREVIEW__: JSON.stringify(process.env.PREVIEW === '1') },
  build: { chunkSizeWarningLimit: 2500, outDir: process.env.PREVIEW === '1' ? 'dist-preview' : 'docs' },
})
