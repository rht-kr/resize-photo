import { getAIStatus, handleAICommand } from '../server/aiHandler.js'

// Vercel Serverless Function endpoint: GET = status check, POST = run Gemini AI command.
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')

  if (req.method === 'GET') {
    res.status(200).json(getAIStatus())
    return
  }

  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, error: 'Method not allowed' })
    return
  }

  const forwarded = req.headers['x-forwarded-for']
  const ip = typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : req.socket?.remoteAddress || 'unknown'
  const result = await handleAICommand({ body: req.body, ip })
  res.status(result.status).json(result.json)
}
