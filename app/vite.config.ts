import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Each page is one self-contained HTML file: scripts, styles and fonts are all inlined, so it runs offline.
// `vite build` makes Sudhaar on its own. `vite build --mode portal` makes the whole portal with Sudhaar inside it.
export default defineConfig(({ mode }) => ({
  plugins: [react(), viteSingleFile()],
  build: { assetsInlineLimit: 100_000_000, chunkSizeWarningLimit: 5000, ...(mode === 'portal' && { outDir: 'dist-portal', rollupOptions: { input: 'portal.html' } }) },
}))
