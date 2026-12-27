import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { getAIStatus, handleAICommand } from './server/aiHandler.js'

function localAIProxyPlugin() {
  return {
    name: 'resizephoto-local-ai-proxy',
    configureServer(server) {
      server.middlewares.use('/api/ai-command', async (req, res) => {
        res.setHeader('Content-Type', 'application/json')
        res.setHeader('Cache-Control', 'no-store')

        if (req.method === 'GET') {
          res.statusCode = 200
          res.end(JSON.stringify(getAIStatus()))
          return
        }

        if (req.method !== 'POST') {
          res.statusCode = 405
          res.end(JSON.stringify({ ok: false, error: 'Method not allowed' }))
          return
        }

        let raw = ''
        req.on('data', (chunk) => {
          raw += chunk
          if (raw.length > 1_000_000) req.destroy()
        })
        req.on('end', async () => {
          try {
            const body = raw ? JSON.parse(raw) : {}
            const result = await handleAICommand({ body, ip: req.socket?.remoteAddress || 'local' })
            res.statusCode = result.status
            res.end(JSON.stringify(result.json))
          } catch {
            res.statusCode = 400
            res.end(JSON.stringify({ ok: false, error: 'Invalid JSON request body' }))
          }
        })
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  // Load non-VITE server secrets (like GEMINI_API_KEY) into process.env during dev only.
  const env = loadEnv(mode, process.cwd(), '')
  if (env.GEMINI_API_KEY && !process.env.GEMINI_API_KEY) process.env.GEMINI_API_KEY = env.GEMINI_API_KEY
  if (env.GEMINI_MODEL && !process.env.GEMINI_MODEL) process.env.GEMINI_MODEL = env.GEMINI_MODEL

  return {
    devtools: {
      apply: 'serve',
    },
    plugins: [react(), localAIProxyPlugin()],
  }
})
