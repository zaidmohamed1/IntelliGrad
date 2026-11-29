import { defineConfig, type Connect, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'

/**
 * Doctor & TA Portal (src/portal) is a second page served under /portal.
 * Its client-side routes (/portal/signin, /portal/dashboard, ...) must load
 * portal/index.html instead of the main app's index.html.
 */
function portalFallback(): Plugin {
  const rewrite: Connect.NextHandleFunction = (req, _res, next) => {
    const url = req.url ?? ''
    const pathname = url.split('?')[0]
    const isPortalRoute = pathname === '/portal' || (pathname.startsWith('/portal/') && !path.extname(pathname))
    if (isPortalRoute && req.headers.accept?.includes('text/html')) req.url = '/portal/index.html'
    next()
  }
  return {
    name: 'portal-spa-fallback',
    configureServer: server => { server.middlewares.use(rewrite) },
    configurePreviewServer: server => { server.middlewares.use(rewrite) },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), portalFallback()],
  build: {
    rollupOptions: {
      input: {
        main: path.resolve(__dirname, 'index.html'),
        portal: path.resolve(__dirname, 'portal/index.html'),
      },
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    open: true,
  },
})
