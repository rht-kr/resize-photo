import { parseAICommand } from './aiCommandParser.js'

/**
 * Check if the live Gemini AI backend is configured on the server.
 */
export async function fetchLiveAIStatus() {
  try {
    const res = await fetch('/api/ai-command', { method: 'GET' })
    if (!res.ok) return { live: false, provider: 'local' }
    const data = await res.json()
    return { live: Boolean(data?.live), provider: data?.live ? 'gemini' : 'local', model: data?.model || '' }
  } catch {
    return { live: false, provider: 'local' }
  }
}

/**
 * Create a tiny JPEG thumbnail (<= 384px) for optional Gemini Vision critique.
 * Sent ONLY when the user turns on the Vision chip and submits a command.
 */
export async function createVisionThumbnail(sourceUrl, maxSide = 384) {
  if (!sourceUrl) return null
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight))
      const w = Math.max(16, Math.round(img.naturalWidth * scale))
      const h = Math.max(16, Math.round(img.naturalHeight * scale))
      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      const ctx = canvas.getContext('2d')
      ctx.drawImage(img, 0, 0, w, h)
      const dataUrl = canvas.toDataURL('image/jpeg', 0.72)
      const base64 = dataUrl.split(',')[1]
      resolve(base64 ? { imageBase64: base64, imageMime: 'image/jpeg' } : null)
    }
    img.onerror = () => resolve(null)
    img.src = sourceUrl
  })
}

/**
 * Hybrid AI command runner:
 * 1) Uses live Gemini backend when available.
 * 2) Gracefully falls back to the instant on-device Hinglish/English parser.
 */
export async function executeAICommand({ prompt, dimensions, activeView, sourceUrl, useVision, liveEnabled }) {
  if (liveEnabled) {
    try {
      const visionPayload = useVision && sourceUrl ? await createVisionThumbnail(sourceUrl) : null
      const res = await fetch('/api/ai-command', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          dimensions,
          activeView,
          ...(visionPayload || {}),
        }),
      })
      if (res.ok) {
        const data = await res.json()
        if (data?.ok) return data
      }
      // If server returned 503 (no key) or transient error, fall back to local engine
    } catch {
      // Network error -> fall back cleanly
    }
  }

  const local = parseAICommand(prompt, dimensions)
  return local ? { ...local, mode: 'local' } : null
}
