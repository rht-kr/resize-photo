// Shared, framework-agnostic Live Generative AI handler (Gemini REST API).
// Keeps GEMINI_API_KEY strictly on the server — never exposed to the browser.

const ALLOWED_VIEWS = new Set(['studio', 'scanner', 'enhance', 'background', 'avatars', 'creator', 'video', 'exam', 'batch'])
const ALLOWED_FORMATS = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
const ALLOWED_BACKDROPS = new Set([
  'transparent', 'white', 'passport-blue', 'royal-blue', 'crimson', 'slate', 'aurora', 'sunset', 'bokeh',
])
const ALLOWED_EXAMS = new Set([
  'passport-35x45', 'passport-2x2', 'ssc-photo', 'upsc-photo', 'rrb-photo',
  'bank-photo', 'neet-jee', 'pan-photo', 'signature', 'sheet-4x6', 'sheet-a4',
])

// Lightweight sliding-window rate limiter (per IP, per process)
const rateBuckets = new Map()
const RATE_LIMIT = 30
const RATE_WINDOW_MS = 60_000

function checkRateLimit(ip = 'local') {
  const now = Date.now()
  const entry = rateBuckets.get(ip) || { count: 0, start: now }
  if (now - entry.start > RATE_WINDOW_MS) {
    entry.count = 0
    entry.start = now
  }
  entry.count += 1
  rateBuckets.set(ip, entry)
  return entry.count <= RATE_LIMIT
}

const SYSTEM_INSTRUCTION = `You are the Neural Copilot inside ResizePhoto, a browser-based AI photo editing studio used by Indian and global users.
You understand English, Hindi, and Hinglish naturally.
Given the user's request (and optionally a small thumbnail of their current photo + its dimensions), return a strict JSON object specifying exact studio operations to execute AND a short, friendly reply (matching the user's language: Hinglish/Hindi if they wrote in Hinglish/Hindi, otherwise concise English).

Available tools & presets:
- examPresetId options: passport-35x45 (413x531, <=100KB), passport-2x2 (600x600, <=240KB), ssc-photo (413x531, 20-50KB), upsc-photo (500x500, 20-300KB), rrb-photo (413x531, 30-70KB), bank-photo (200x230, 20-50KB), neet-jee (413x531, 10-200KB), pan-photo (213x213, <=50KB), signature (300x100, 10-20KB), sheet-4x6 (6 copies), sheet-a4 (30 copies).
- Common social sizes: IG post 1080x1080, IG portrait 1080x1350 (4:5), IG reel/story 1080x1920 (9:16), YouTube thumb 1280x720 (16:9), WhatsApp DP 500x500, LinkedIn post 1200x627, LinkedIn banner 1584x396, X post 1600x900, Pinterest pin 1000x1500.
- targetView options: "studio", "scanner", "enhance", "background", "avatars", "creator", "video", "exam", "batch".
- bgBackdrop options: "transparent", "white", "passport-blue", "royal-blue", "crimson", "slate", "aurora", "sunset", "bokeh".
- format options: "image/jpeg", "image/webp", "image/png", "image/avif".
- Numeric ranges: width/height 1..8000, targetSize 0..5000 (targetUnit "KB" or "MB"), quality 20..100, brightness 50..150, contrast 50..160, saturation 0..180, sharpen 0..100, denoise 0..100, upscaleFactor 1, 2, or 4.
- If a photo thumbnail is provided and the user asks to critique/improve/auto-fix it, inspect lighting, framing, contrast, background cleanliness, and sharpness, and propose tuned adjustments!
- Never invent guarantees about official exam rules; politely note to verify the latest official notification if giving exam advice.
- Keep actions short (1-4 words each).`

const RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    reply: { type: 'STRING' },
    targetView: { type: 'STRING', nullable: true },
    autoRun: { type: 'BOOLEAN' },
    runBgRemoval: { type: 'BOOLEAN' },
    bgBackdrop: { type: 'STRING', nullable: true },
    runAutoEnhance: { type: 'BOOLEAN' },
    upscaleFactor: { type: 'INTEGER', nullable: true },
    actions: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          label: { type: 'STRING' },
          kind: { type: 'STRING' },
        },
        required: ['label', 'kind'],
      },
    },
    patch: {
      type: 'OBJECT',
      properties: {
        width: { type: 'INTEGER', nullable: true },
        height: { type: 'INTEGER', nullable: true },
        locked: { type: 'BOOLEAN', nullable: true },
        cropRatio: { type: 'NUMBER', nullable: true },
        smartCrop: { type: 'BOOLEAN', nullable: true },
        format: { type: 'STRING', nullable: true },
        quality: { type: 'INTEGER', nullable: true },
        targetSize: { type: 'NUMBER', nullable: true },
        targetUnit: { type: 'STRING', nullable: true },
        brightness: { type: 'INTEGER', nullable: true },
        contrast: { type: 'INTEGER', nullable: true },
        saturation: { type: 'INTEGER', nullable: true },
        sharpen: { type: 'INTEGER', nullable: true },
        denoise: { type: 'INTEGER', nullable: true },
        grayscale: { type: 'BOOLEAN', nullable: true },
        sepia: { type: 'BOOLEAN', nullable: true },
        signatureMode: { type: 'BOOLEAN', nullable: true },
        rotateDelta: { type: 'INTEGER', nullable: true },
        toggleFlipH: { type: 'BOOLEAN', nullable: true },
        examPresetId: { type: 'STRING', nullable: true },
        stampEnabled: { type: 'BOOLEAN', nullable: true },
        stampName: { type: 'STRING', nullable: true },
        stampDate: { type: 'STRING', nullable: true },
      },
    },
  },
  required: ['reply', 'actions', 'patch'],
}

const clamp = (v, min, max) => Math.max(min, Math.min(max, v))

export function sanitizeAIResponse(raw) {
  const safe = raw && typeof raw === 'object' ? raw : {}
  const p = safe.patch && typeof safe.patch === 'object' ? safe.patch : {}
  const patch = {}

  if (Number.isFinite(p.width) && p.width > 0) patch.width = Math.round(clamp(p.width, 1, 8000))
  if (Number.isFinite(p.height) && p.height > 0) patch.height = Math.round(clamp(p.height, 1, 8000))
  if (typeof p.locked === 'boolean') patch.locked = p.locked
  if (Number.isFinite(p.cropRatio) && p.cropRatio >= 0 && p.cropRatio <= 10) patch.cropRatio = p.cropRatio
  if (typeof p.smartCrop === 'boolean') patch.smartCrop = p.smartCrop
  if (ALLOWED_FORMATS.has(p.format)) patch.format = p.format
  if (Number.isFinite(p.quality)) patch.quality = Math.round(clamp(p.quality, 20, 100))
  if (Number.isFinite(p.targetSize) && p.targetSize >= 0) patch.targetSize = clamp(p.targetSize, 0, 5000)
  if (p.targetUnit === 'KB' || p.targetUnit === 'MB') patch.targetUnit = p.targetUnit
  if (Number.isFinite(p.brightness)) patch.brightness = Math.round(clamp(p.brightness, 50, 150))
  if (Number.isFinite(p.contrast)) patch.contrast = Math.round(clamp(p.contrast, 50, 160))
  if (Number.isFinite(p.saturation)) patch.saturation = Math.round(clamp(p.saturation, 0, 180))
  if (Number.isFinite(p.sharpen)) patch.sharpen = Math.round(clamp(p.sharpen, 0, 100))
  if (Number.isFinite(p.denoise)) patch.denoise = Math.round(clamp(p.denoise, 0, 100))
  if (typeof p.grayscale === 'boolean') patch.grayscale = p.grayscale
  if (typeof p.sepia === 'boolean') patch.sepia = p.sepia
  if (typeof p.signatureMode === 'boolean') patch.signatureMode = p.signatureMode
  if (Number.isFinite(p.rotateDelta) && p.rotateDelta % 90 === 0) patch.rotateDelta = p.rotateDelta
  if (typeof p.toggleFlipH === 'boolean') patch.toggleFlipH = p.toggleFlipH
  if (ALLOWED_EXAMS.has(p.examPresetId)) patch.examPresetId = p.examPresetId
  if (typeof p.stampEnabled === 'boolean') patch.stampEnabled = p.stampEnabled
  if (typeof p.stampName === 'string' && p.stampName.trim()) patch.stampName = p.stampName.trim().slice(0, 48)
  if (typeof p.stampDate === 'string' && p.stampDate.trim()) patch.stampDate = p.stampDate.trim().slice(0, 24)

  const actions = Array.isArray(safe.actions)
    ? safe.actions
      .filter((a) => a && typeof a.label === 'string' && a.label.trim())
      .slice(0, 6)
      .map((a) => ({
        label: a.label.trim().slice(0, 36),
        kind: typeof a.kind === 'string' ? a.kind : 'ai',
      }))
    : []

  const upscaleFactor = safe.upscaleFactor === 2 || safe.upscaleFactor === 4 ? safe.upscaleFactor : 1

  return {
    ok: true,
    mode: 'gemini',
    summary: typeof safe.reply === 'string' && safe.reply.trim()
      ? safe.reply.trim().slice(0, 420)
      : 'Applied Gemini AI recipe.',
    actions,
    patch,
    targetView: ALLOWED_VIEWS.has(safe.targetView) ? safe.targetView : null,
    autoRun: Boolean(safe.autoRun),
    runBgRemoval: Boolean(safe.runBgRemoval),
    bgBackdrop: ALLOWED_BACKDROPS.has(safe.bgBackdrop) ? safe.bgBackdrop : null,
    runAutoEnhance: Boolean(safe.runAutoEnhance),
    upscaleFactor,
  }
}

export function getAIStatus() {
  const configured = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim())
  return {
    live: configured,
    provider: configured ? 'gemini' : 'local',
    model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
  }
}

export async function handleAICommand({ body, ip }) {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim()
  if (!apiKey) {
    return {
      status: 503,
      json: { ok: false, live: false, error: 'GEMINI_API_KEY is not configured on the server.' },
    }
  }

  if (!checkRateLimit(ip)) {
    return {
      status: 429,
      json: { ok: false, error: 'Too many AI requests. Please wait a moment.' },
    }
  }

  const prompt = typeof body?.prompt === 'string' ? body.prompt.trim().slice(0, 500) : ''
  if (!prompt) {
    return { status: 400, json: { ok: false, error: 'Prompt is required.' } }
  }

  const dimensions = body?.dimensions || {}
  const activeView = ALLOWED_VIEWS.has(body?.activeView) ? body.activeView : 'studio'
  const imageBase64 = typeof body?.imageBase64 === 'string' ? body.imageBase64 : ''
  const imageMime = body?.imageMime === 'image/png' || body?.imageMime === 'image/webp' ? body.imageMime : 'image/jpeg'

  const parts = [
    {
      text: `Current workspace view: ${activeView}\nCurrent image dimensions: ${dimensions.width || 0}x${dimensions.height || 0} px\nUser command: ${prompt}`,
    },
  ]

  // Optional compact multimodal thumbnail (capped at ~400 KB base64)
  if (imageBase64 && imageBase64.length <= 550_000) {
    parts.push({
      inline_data: {
        mime_type: imageMime,
        data: imageBase64,
      },
    })
  }

  const model = (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim()
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
        contents: [{ role: 'user', parts }],
        generationConfig: {
          temperature: 0.25,
          maxOutputTokens: 700,
          responseMimeType: 'application/json',
          responseSchema: RESPONSE_SCHEMA,
        },
      }),
    })

    if (!response.ok) {
      const errText = await response.text()
      return {
        status: 502,
        json: { ok: false, error: `Gemini API error (${response.status}).`, detail: errText.slice(0, 180) },
      }
    }

    const data = await response.json()
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || ''
    const parsed = JSON.parse(rawText)
    return { status: 200, json: sanitizeAIResponse(parsed) }
  } catch (err) {
    return {
      status: 502,
      json: { ok: false, error: err?.message || 'Failed to parse Gemini AI response.' },
    }
  }
}
