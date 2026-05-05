import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

/** Destino del proxy `/api` durante `vite dev`. En Docker Compose suele ser http://api:3000 */
const proxyTarget = process.env.API_PROXY_TARGET ?? 'http://localhost:3000'

function logBackendMissing(proxy: { on: (ev: 'error', fn: (err: NodeJS.ErrnoException) => void) => void }) {
  proxy.on('error', (err) => {
    if (err?.code === 'ECONNREFUSED') {
      console.warn(
        `[vite] Proxy → ${proxyTarget} rechazó la conexión. Arranca el API NestJS (puerto 3000). Desde la raíz del repo: ` +
          '`npm run dev` · o en otra terminal: `cd backend-nest && npm run start:dev`.',
      )
    }
  })
}

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      // Primero la ruta más específica: Better Auth vive en `/api/auth` en Nest sin prefijo alternativo.
      '/api/auth': {
        target: proxyTarget,
        changeOrigin: true,
        configure: (proxy) => logBackendMissing(proxy),
      },
      '/api': {
        target: proxyTarget,
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/api/, ''),
        configure: (proxy) => logBackendMissing(proxy),
      },
    },
  },
})
