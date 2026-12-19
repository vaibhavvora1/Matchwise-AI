import process from 'node:process'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { SITE_URL } from './src/constants/site.js'

const injectSiteUrlPlugin = () => ({
  name: 'inject-site-url',
  transformIndexHtml(html) {
    return html.replace(/__SITE_URL__/g, SITE_URL)
  },
})

export default defineConfig(async () => {
  const plugins = [react(), tailwindcss(), injectSiteUrlPlugin()]

  if (process.env.ANALYZE === 'true') {
    try {
      const { visualizer } = await import('rollup-plugin-visualizer')
      plugins.push(
        visualizer({
          filename: 'dist/stats.html',
          open: false,
          gzipSize: true,
          brotliSize: true,
        }),
      )
    } catch {
      console.warn('[vite] rollup-plugin-visualizer is not installed; skipping bundle stats.')
    }
  }

  return {
    plugins,

    server: {
      host: '0.0.0.0',
      port: 5173,
      strictPort: true,
      proxy: {
        '/api': {
          target: process.env.API_PROXY_TARGET || 'http://localhost:3000',
          changeOrigin: true,
          secure: true,
        },
      },
    },

    build: {
      target: 'esnext',
      cssCodeSplit: true,
      chunkSizeWarningLimit: 600,
      modulePreload: {
        resolveDependencies: (_filename, deps) =>
          deps.filter(
            (dep) =>
              !dep.includes('vendor-pdf') &&
              !dep.includes('vendor-fflate') &&
              !dep.includes('vendor-fast-png') &&
              !dep.includes('vendor-canvg'),
          ),
      },
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules')) {
              if (id.includes('framer-motion')) return 'vendor-framer'
              if (id.includes('gsap')) return 'vendor-gsap'
              if (id.includes('jspdf') || id.includes('html2canvas'))
                return 'vendor-pdf'
              if (
                id.includes('react-dom') ||
                id.includes('/react/') ||
                id.includes('react-router')
              ) {
                return 'vendor-react'
              }

              const match = id.match(
                /node_modules\/(\.pnpm\/)?(@[^/]+\/[^/]+|[^/]+)/,
              )
              const pkgName = match ? match[2].replace('@', '') : 'misc'
              return `vendor-${pkgName}`
            }
          },
        },
      },
    },
  }
})
