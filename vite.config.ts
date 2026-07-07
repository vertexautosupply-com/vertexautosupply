import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

// Dev-only: lets the page POST canvas captures to disk for visual verification.
function shotSink(): Plugin {
  return {
    name: 'shot-sink',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__shot', (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405
          return res.end()
        }
        let body = ''
        req.on('data', (c) => (body += c))
        req.on('end', () => {
          const m = /^data:image\/(png|jpeg);base64,(.+)$/.exec(body)
          if (!m) {
            res.statusCode = 400
            return res.end('bad payload')
          }
          const name = new URL(req.url ?? '/', 'http://x').searchParams.get('name') ?? 'shot'
          const file = join(process.cwd(), '.shots', `${name.replace(/[^\w-]/g, '')}.${m[1] === 'png' ? 'png' : 'jpg'}`)
          writeFileSync(file, Buffer.from(m[2], 'base64'))
          res.end('ok')
        })
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), shotSink()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    proxy: {
      '/api': 'http://localhost:8787',
    },
  },
})
