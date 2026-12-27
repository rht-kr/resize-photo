/**
 * CapCut/VN-style 100% browser-side Video Editing & Export Engine.
 * Zero server uploads. Uses Canvas + Web Audio API + MediaRecorder.
 */

import { VIDEO_ASPECT_PRESETS, VIDEO_FILTERS_50, drawVideoVfxOverlay } from './videoCatalog.js'

export const VIDEO_PRESETS = VIDEO_ASPECT_PRESETS

export const VIDEO_BITRATES = [
  { id: 'compact', label: 'Compact', bps: 1_200_000, note: '~1.2 Mbps' },
  { id: 'balanced', label: 'Balanced', bps: 2_500_000, note: '~2.5 Mbps' },
  { id: 'high', label: 'High HD', bps: 5_000_000, note: '~5 Mbps' },
  { id: 'ultra', label: 'Ultra', bps: 8_000_000, note: '~8 Mbps' },
]

export const CINEMATIC_LUTS = VIDEO_FILTERS_50

export const VIDEO_STICKERS = [
  { id: 'none', label: 'Off', value: '' },
  { id: 'fire', label: 'Fire', value: '🔥' },
  { id: 'spark', label: 'Glow', value: '✨' },
  { id: 'heart', label: 'Love', value: '❤️' },
  { id: 'clap', label: 'Cinema', value: '🎬' },
  { id: 'hundred', label: '100%', value: '💯' },
  { id: 'star', label: 'Star', value: '⭐' },
  { id: 'new', label: 'NEW', value: 'NEW' },
]

export const AUDIO_EQ_PRESETS = [
  { id: 'normal', label: 'Natural' },
  { id: 'bass', label: 'Bass Boost' },
  { id: 'vocal', label: 'Vocal Crisp' },
  { id: 'podcast', label: 'Podcast' },
]

export const ZOOM_PRESETS = [
  { id: 'none', label: 'Static' },
  { id: 'zoom-in', label: 'Ken Burns In' },
  { id: 'zoom-out', label: 'Ken Burns Out' },
  { id: 'pan-lr', label: 'Pan L → R' },
  { id: 'pan-rl', label: 'Pan R → L' },
  { id: 'punch', label: 'Punch 1.15×' },
]

export const CAPTION_FONTS = [
  { id: 'Space Grotesk', label: 'Space Grotesk' },
  { id: 'Inter', label: 'Inter Clean' },
  { id: 'JetBrains Mono', label: 'Mono Code' },
  { id: 'Georgia', label: 'Classic Serif' },
  { id: 'Impact', label: 'Bold Impact' },
]

export function formatTimecode(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '00:00.0'
  const mins = Math.floor(sec / 60)
  const rem = sec - mins * 60
  return `${String(mins).padStart(2, '0')}:${rem.toFixed(1).padStart(4, '0')}`
}

export function estimateVideoBytes(durationSec, bitrateBps, hasAudio = true) {
  const dur = Math.max(0.2, Number(durationSec) || 0)
  const audioBps = hasAudio ? 128_000 : 0
  return Math.round(((bitrateBps + audioBps) * dur) / 8)
}

export function getSupportedVideoFormats() {
  if (typeof MediaRecorder === 'undefined') return []
  const candidates = [
    { mime: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', label: 'MP4 (H.264)', ext: 'mp4' },
    { mime: 'video/mp4', label: 'MP4', ext: 'mp4' },
    { mime: 'video/webm;codecs=vp9,opus', label: 'WEBM (VP9)', ext: 'webm' },
    { mime: 'video/webm;codecs=vp8,opus', label: 'WEBM (VP8)', ext: 'webm' },
    { mime: 'video/webm', label: 'WEBM', ext: 'webm' },
  ]
  const seen = new Set()
  return candidates.filter((c) => {
    if (!MediaRecorder.isTypeSupported?.(c.mime)) return false
    if (seen.has(c.label)) return false
    seen.add(c.label)
    return true
  })
}

/**
 * Build combined timeline metrics from ordered clips.
 * Each clip: { id, start, end, speed, freezeDuration? }
 */
export function buildTimelineMap(clips) {
  let cursor = 0
  const segments = clips.map((clip) => {
    const isFreeze = Boolean(clip.freezeDuration)
    const clipSpeed = clip.speed || 1
    const rawLen = isFreeze ? clip.freezeDuration : Math.max(0.1, (clip.end - clip.start) / clipSpeed)
    const seg = { ...clip, tlStart: cursor, tlEnd: cursor + rawLen, tlDuration: rawLen }
    cursor += rawLen
    return seg
  })
  return { segments, totalDuration: cursor }
}

/**
 * Given a timeline playhead time, find which clip segment & source video time correspond to it.
 */
export function resolveTimelineTime(segments, tlTime) {
  if (!segments.length) return null
  const clamped = Math.max(0, tlTime)
  for (let i = 0; i < segments.length; i += 1) {
    const seg = segments[i]
    if (clamped <= seg.tlEnd || i === segments.length - 1) {
      const local = Math.max(0, Math.min(seg.tlDuration, clamped - seg.tlStart))
      const srcTime = seg.freezeDuration ? seg.start : seg.start + local * (seg.speed || 1)
      return { segment: seg, index: i, localTime: local, srcTime }
    }
  }
  const last = segments[segments.length - 1]
  return { segment: last, index: segments.length - 1, localTime: last.tlDuration, srcTime: last.end }
}

/**
 * Extract filmstrip thumbnail frames asynchronously for the visual timeline.
 */
export async function extractVideoThumbnails(videoUrl, count = 12) {
  const video = document.createElement('video')
  video.src = videoUrl
  video.crossOrigin = 'anonymous'
  video.muted = true
  video.playsInline = true

  await new Promise((resolve, reject) => {
    video.onloadedmetadata = resolve
    video.onerror = () => reject(new Error('Could not read video for thumbnails.'))
  })

  const dur = Math.max(0.2, video.duration || 1)
  const canvas = document.createElement('canvas')
  canvas.width = 96
  canvas.height = 54
  const ctx = canvas.getContext('2d')
  const frames = []

  for (let i = 0; i < count; i += 1) {
    const t = Math.min(dur - 0.05, (i / count) * dur + 0.02)
    video.currentTime = Math.max(0, t)
    await new Promise((resolve) => {
      const onSeek = () => {
        video.removeEventListener('seeked', onSeek)
        resolve()
      }
      video.addEventListener('seeked', onSeek)
    })
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
    frames.push({ time: t, src: canvas.toDataURL('image/jpeg', 0.55) })
  }

  video.src = ''
  return frames
}

/**
 * Extract normalized audio waveform peak bars (0..1) from a video or audio File/Blob.
 * Returns null gracefully if the file has no audio track or browser cannot decode it.
 */
export async function extractAudioWaveform(fileOrBlob, barCount = 120) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext
    if (!AudioCtx || !fileOrBlob) return null
    const arrayBuf = await fileOrBlob.arrayBuffer()
    const ctx = new AudioCtx()
    const audioBuf = await ctx.decodeAudioData(arrayBuf.slice(0))
    const raw = audioBuf.getChannelData(0)
    const step = Math.max(1, Math.floor(raw.length / barCount))
    const peaks = []
    let maxPeak = 0.001
    for (let i = 0; i < barCount; i += 1) {
      let peak = 0
      const start = i * step
      const end = Math.min(raw.length, start + step)
      for (let j = start; j < end; j += 1) {
        const val = Math.abs(raw[j])
        if (val > peak) peak = val
      }
      peaks.push(peak)
      if (peak > maxPeak) maxPeak = peak
    }
    const duration = audioBuf.duration
    await ctx.close?.()
    return {
      duration,
      bars: peaks.map((p) => Math.max(0.08, p / maxPeak)),
    }
  } catch {
    return null
  }
}

/**
 * Compute smooth Ken Burns zoom/pan offsets for normalized progress t in [0..1].
 */
function computeZoomTransform(zoomPreset, progress, userZoom = 1, userPanX = 0, userPanY = 0) {
  let z = Math.max(1, userZoom || 1)
  let px = userPanX || 0
  let py = userPanY || 0
  const p = Math.max(0, Math.min(1, progress))

  if (zoomPreset === 'zoom-in') {
    z *= 1 + p * 0.2
  } else if (zoomPreset === 'zoom-out') {
    z *= 1.2 - p * 0.2
  } else if (zoomPreset === 'pan-lr') {
    z *= 1.18
    px += (p - 0.5) * 0.14
  } else if (zoomPreset === 'pan-rl') {
    z *= 1.18
    px += (0.5 - p) * 0.14
  } else if (zoomPreset === 'punch') {
    z *= 1.15
  }

  return { z, px, py }
}

/**
 * Draw a complete composited frame:
 * video + LUT/color filter + zoom/pan/rotate/flip + logo watermark + timed text layers + fade transitions.
 */
export function drawVideoFrame({
  ctx,
  video,
  outW,
  outH,
  rotation = 0,
  flipH = false,
  flipV = false,
  fitMode = 'cover', // 'cover' | 'blur-fit'
  filter = 'none',
  vignette = 0,
  grain = 0,
  letterbox = false,
  lightLeak = false,
  progressBar = false,
  sticker = '',
  vfxId = 'none',
  zoomPreset = 'none',
  clipProgress = 0,
  zoomScale = 1,
  panX = 0,
  panY = 0,
  textLayers = [],
  timelineTime = 0,
  selectedTextId = null,
  watermarkImg = null,
  watermarkOpacity = 0.75,
  watermarkScale = 0.16,
  watermarkCorner = 'br',
  fadeIn = 0,
  fadeOut = 0,
  totalDuration = 1,
  fadeColor = '#000000',
}) {
  const vw = video.videoWidth || outW
  const vh = video.videoHeight || outH
  const normRot = ((rotation % 360) + 360) % 360
  const swapped = normRot === 90 || normRot === 270

  const { z, px, py } = computeZoomTransform(zoomPreset, clipProgress, zoomScale, panX, panY)
  const targetW = swapped ? outH : outW
  const targetH = swapped ? outW : outH
  const coverScale = Math.max(targetW / vw, targetH / vh)
  const containScale = Math.min(targetW / vw, targetH / vh)
  const scale = (fitMode === 'blur-fit' ? containScale : coverScale) * z
  const drawW = vw * scale
  const drawH = vh * scale

  ctx.save()
  ctx.fillStyle = '#000000'
  ctx.fillRect(0, 0, outW, outH)

  if (fitMode === 'blur-fit') {
    const bgW = vw * coverScale * 1.12
    const bgH = vh * coverScale * 1.12
    ctx.save()
    ctx.filter = `${filter && filter.trim() ? filter : ''} blur(22px) brightness(0.68)`.trim()
    ctx.translate(outW / 2, outH / 2)
    ctx.rotate((normRot * Math.PI) / 180)
    ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1)
    ctx.drawImage(video, -bgW / 2, -bgH / 2, bgW, bgH)
    ctx.restore()
  }

  ctx.filter = filter && filter.trim() ? filter : 'none'
  ctx.translate(outW / 2 + px * outW, outH / 2 + py * outH)
  ctx.rotate((normRot * Math.PI) / 180)
  ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1)
  ctx.drawImage(video, -drawW / 2, -drawH / 2, drawW, drawH)
  ctx.restore()

  if (lightLeak) {
    ctx.save()
    const lx = outW * (0.18 + Math.sin(timelineTime * 0.9) * 0.08)
    const ly = outH * 0.14
    const flare = ctx.createRadialGradient(lx, ly, 10, lx, ly, Math.max(outW, outH) * 0.72)
    flare.addColorStop(0, 'rgba(255, 165, 65, 0.34)')
    flare.addColorStop(0.4, 'rgba(255, 92, 122, 0.16)')
    flare.addColorStop(1, 'transparent')
    ctx.globalCompositeOperation = 'screen'
    ctx.fillStyle = flare
    ctx.fillRect(0, 0, outW, outH)
    ctx.restore()
  }

  if (vignette > 0) {
    ctx.save()
    const vg = ctx.createRadialGradient(
      outW / 2, outH / 2, Math.min(outW, outH) * 0.28,
      outW / 2, outH / 2, Math.max(outW, outH) * 0.74
    )
    vg.addColorStop(0, 'rgba(0,0,0,0)')
    vg.addColorStop(1, `rgba(0,0,0,${Math.min(0.86, vignette / 100)})`)
    ctx.fillStyle = vg
    ctx.fillRect(0, 0, outW, outH)
    ctx.restore()
  }

  if (grain > 0) {
    ctx.save()
    const dots = Math.min(950, Math.round((grain / 100) * 900))
    const seed = Math.floor(timelineTime * 24)
    ctx.fillStyle = `rgba(255,255,255,${(grain / 100) * 0.14})`
    for (let i = 0; i < dots; i += 1) {
      const gx = (((i * 733 + seed * 97) % 1000) / 1000) * outW
      const gy = (((i * 1291 + seed * 151) % 1000) / 1000) * outH
      ctx.fillRect(gx, gy, 2, 2)
    }
    ctx.restore()
  }

  // Animated VFX Overlay (20 effects: Sparkles, Snowfall, Rain, Lightning, VHS, Glitch, etc.)
  if (vfxId && vfxId !== 'none') {
    drawVideoVfxOverlay(ctx, outW, outH, vfxId, timelineTime)
  }

  if (letterbox) {
    const barH = Math.round(outH * 0.1)
    ctx.fillStyle = '#000000'
    ctx.fillRect(0, 0, outW, barH)
    ctx.fillRect(0, outH - barH, outW, barH)
  }

  if (progressBar && totalDuration > 0) {
    const pRatio = Math.max(0, Math.min(1, timelineTime / totalDuration))
    const barH = Math.max(4, Math.round(outH * 0.008))
    const by = outH - barH
    ctx.fillStyle = 'rgba(255,255,255,0.2)'
    ctx.fillRect(0, by, outW, barH)
    const pGrad = ctx.createLinearGradient(0, 0, outW, 0)
    pGrad.addColorStop(0, '#6366f1')
    pGrad.addColorStop(0.55, '#a855f7')
    pGrad.addColorStop(1, '#22d3ee')
    ctx.fillStyle = pGrad
    ctx.fillRect(0, by, outW * pRatio, barH)
  }

  if (sticker) {
    ctx.save()
    const isTextBadge = sticker.length > 2
    const pad = Math.max(16, Math.min(outW, outH) * 0.04)
    if (isTextBadge) {
      const fSize = Math.max(16, Math.round(Math.min(outW, outH) * 0.045))
      ctx.font = `800 ${fSize}px "Plus Jakarta Sans", sans-serif`
      const tw = ctx.measureText(sticker).width
      const bw = tw + fSize * 0.9
      const bh = fSize * 1.45
      ctx.fillStyle = '#ef4444'
      ctx.beginPath()
      ctx.roundRect(outW - bw - pad, pad, bw, bh, bh / 3)
      ctx.fill()
      ctx.fillStyle = '#ffffff'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(sticker, outW - bw / 2 - pad, pad + bh / 2)
    } else {
      const eSize = Math.max(32, Math.round(Math.min(outW, outH) * 0.11))
      ctx.font = `${eSize}px "Apple Color Emoji", "Segoe UI Emoji", sans-serif`
      ctx.textAlign = 'right'
      ctx.textBaseline = 'top'
      ctx.fillText(sticker, outW - pad, pad)
    }
    ctx.restore()
  }

  // Optional Logo / Watermark Overlay
  if (watermarkImg && watermarkImg.complete && watermarkImg.naturalWidth) {
    const wmW = Math.max(24, outW * watermarkScale)
    const wmH = wmW * (watermarkImg.naturalHeight / watermarkImg.naturalWidth)
    const pad = Math.max(12, Math.min(outW, outH) * 0.03)
    let wx = pad
    let wy = pad
    if (watermarkCorner === 'tr') { wx = outW - wmW - pad; wy = pad }
    else if (watermarkCorner === 'bl') { wx = pad; wy = outH - wmH - pad }
    else if (watermarkCorner === 'br') { wx = outW - wmW - pad; wy = outH - wmH - pad }
    else if (watermarkCorner === 'center') { wx = (outW - wmW) / 2; wy = (outH - wmH) / 2 }

    ctx.save()
    ctx.globalAlpha = Math.max(0, Math.min(1, watermarkOpacity))
    ctx.drawImage(watermarkImg, wx, wy, wmW, wmH)
    ctx.restore()
  }

  // Multiple Timed Text Layers
  const drawnBoxes = []
  for (const layer of textLayers) {
    const txt = (layer.text || '').trim()
    if (!txt) continue
    if (timelineTime < (layer.start ?? 0) || timelineTime > (layer.end ?? totalDuration + 1)) continue

    ctx.save()
    const baseSize = Math.max(14, Math.round((Math.min(outW, outH) / 720) * (layer.size || 40)))
    const fontFamily = layer.font || 'Space Grotesk'
    ctx.font = `700 ${baseSize}px "${fontFamily}", "Inter", sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'

    const lines = txt.split('\n')
    const lineH = baseSize * 1.24
    const maxLineW = Math.max(...lines.map((l) => ctx.measureText(l).width))
    const padX = baseSize * 0.55
    const padY = baseSize * 0.32
    const boxW = Math.min(outW - 20, maxLineW + padX * 2)
    const boxH = lines.length * lineH + padY * 1.6
    const cx = (layer.x ?? 0.5) * outW
    const cy = (layer.y ?? 0.85) * outH
    const rx = cx - boxW / 2
    const ry = cy - boxH / 2

    if (layer.bg) {
      ctx.fillStyle = layer.bgColor || 'rgba(8, 10, 14, 0.72)'
      const r = Math.min(12, boxH / 3.5)
      ctx.beginPath()
      ctx.roundRect(rx, ry, boxW, boxH, r)
      ctx.fill()
    }

    if (layer.shadow) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.82)'
      ctx.shadowBlur = Math.max(4, baseSize * 0.28)
      ctx.shadowOffsetY = 2
    }

    lines.forEach((line, idx) => {
      const ly = cy - ((lines.length - 1) * lineH) / 2 + idx * lineH
      if (layer.stroke) {
        ctx.lineWidth = Math.max(2, baseSize * 0.1)
        ctx.strokeStyle = '#000000'
        ctx.lineJoin = 'round'
        ctx.strokeText(line, cx, ly, outW - 28)
      }
      ctx.fillStyle = layer.color || '#ffffff'
      ctx.fillText(line, cx, ly, outW - 28)
    })

    // Subtle drag-selection indicator during live preview only
    if (selectedTextId && layer.id === selectedTextId) {
      ctx.shadowColor = 'transparent'
      ctx.strokeStyle = 'rgba(200, 255, 76, 0.9)'
      ctx.lineWidth = 2
      ctx.setLineDash([6, 4])
      ctx.strokeRect(rx - 4, ry - 4, boxW + 8, boxH + 8)
    }
    ctx.restore()

    drawnBoxes.push({ id: layer.id, x: rx / outW, y: ry / outH, w: boxW / outW, h: boxH / outH })
  }

  // Video Fade-In / Fade-Out Transitions (Black / White)
  let fadeAlpha = 0
  if (fadeIn > 0 && timelineTime < fadeIn) {
    fadeAlpha = Math.max(fadeAlpha, 1 - timelineTime / fadeIn)
  }
  if (fadeOut > 0 && totalDuration > 0 && timelineTime > totalDuration - fadeOut) {
    fadeAlpha = Math.max(fadeAlpha, 1 - (totalDuration - timelineTime) / fadeOut)
  }
  if (fadeAlpha > 0.01) {
    ctx.save()
    ctx.globalAlpha = Math.min(1, fadeAlpha)
    ctx.fillStyle = fadeColor || '#000000'
    ctx.fillRect(0, 0, outW, outH)
    ctx.restore()
  }

  return drawnBoxes
}

/**
 * Save current video frame as PNG or JPG File (for Download OR Photo Studio).
 */
export async function captureVideoFrameFile({
  video,
  outW,
  outH,
  mime = 'image/png',
  filenameBase = 'video-frame',
  drawOptions = {},
}) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(2, outW)
  canvas.height = Math.max(2, outH)
  const ctx = canvas.getContext('2d')
  drawVideoFrame({ ctx, video, outW: canvas.width, outH: canvas.height, ...drawOptions, selectedTextId: null })
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, mime, 0.94))
  if (!blob) throw new Error('Could not capture frame.')
  const ext = mime === 'image/jpeg' ? 'jpg' : 'png'
  return new File([blob], `${filenameBase}.${ext}`, { type: mime })
}

/**
 * Generate a sleek 6-second animated demo video (.webm) with synthesized gentle ambient audio tone.
 */
export async function createDemoVideoFile() {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('MediaRecorder is not supported in this browser.')
  }
  const canvas = document.createElement('canvas')
  canvas.width = 960
  canvas.height = 540
  const ctx = canvas.getContext('2d')
  const stream = canvas.captureStream(30)

  // Add subtle synthesized ambient chord so waveform & audio mixer work right away
  let audioCtx
  try {
    const AC = window.AudioContext || window.webkitAudioContext
    audioCtx = new AC()
    const dest = audioCtx.createMediaStreamDestination()
    const master = audioCtx.createGain()
    master.gain.value = 0.08
    master.connect(dest)
    ;[220, 329.6, 440].forEach((freq, idx) => {
      const osc = audioCtx.createOscillator()
      const lfo = audioCtx.createOscillator()
      const lfoGain = audioCtx.createGain()
      osc.type = idx === 0 ? 'sine' : 'triangle'
      osc.frequency.value = freq
      lfo.frequency.value = 0.6 + idx * 0.35
      lfoGain.gain.value = 0.35
      lfo.connect(lfoGain)
      const g = audioCtx.createGain()
      g.gain.value = 0.45
      lfoGain.connect(g.gain)
      osc.connect(g)
      g.connect(master)
      osc.start()
      lfo.start()
    })
    dest.stream.getAudioTracks().forEach((tr) => stream.addTrack(tr))
  } catch {
    // Proceed video-only if audio synth unavailable
  }

  const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
    ? 'video/webm;codecs=vp9,opus'
    : 'video/webm'

  const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 2_200_000 })
  const chunks = []
  recorder.ondataavailable = (e) => { if (e.data?.size > 0) chunks.push(e.data) }

  const durationMs = 6000
  const start = performance.now()
  let rafId = 0

  const render = (now) => {
    const t = (now - start) / 1000
    const prog = Math.min(1, (now - start) / durationMs)

    const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height)
    grad.addColorStop(0, '#070a12')
    grad.addColorStop(0.5, `hsl(${210 + Math.sin(t * 0.85) * 32}, 58%, 17%)`)
    grad.addColorStop(1, '#091f24')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    ctx.strokeStyle = 'rgba(77, 227, 240, 0.14)'
    ctx.lineWidth = 1
    for (let x = 0; x <= canvas.width; x += 48) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke()
    }
    const yOff = (t * 42) % 48
    for (let y = yOff; y <= canvas.height; y += 48) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke()
    }

    const orb1X = canvas.width * 0.5 + Math.cos(t * 1.35) * 190
    const orb1Y = canvas.height * 0.48 + Math.sin(t * 1.8) * 90
    const g1 = ctx.createRadialGradient(orb1X, orb1Y, 8, orb1X, orb1Y, 130)
    g1.addColorStop(0, 'rgba(200, 255, 76, 0.95)')
    g1.addColorStop(0.45, 'rgba(200, 255, 76, 0.28)')
    g1.addColorStop(1, 'transparent')
    ctx.fillStyle = g1; ctx.beginPath(); ctx.arc(orb1X, orb1Y, 130, 0, Math.PI * 2); ctx.fill()

    const orb2X = canvas.width * 0.5 - Math.cos(t * 1.05) * 200
    const orb2Y = canvas.height * 0.52 + Math.sin(t * 1.25) * 85
    const g2 = ctx.createRadialGradient(orb2X, orb2Y, 8, orb2X, orb2Y, 140)
    g2.addColorStop(0, 'rgba(77, 227, 240, 0.92)')
    g2.addColorStop(0.5, 'rgba(77, 227, 240, 0.24)')
    g2.addColorStop(1, 'transparent')
    ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(orb2X, orb2Y, 140, 0, Math.PI * 2); ctx.fill()

    ctx.fillStyle = '#f2f6fc'
    ctx.textAlign = 'center'
    ctx.font = '700 42px "Space Grotesk", "Inter", sans-serif'
    ctx.fillText('NEURAL VIDEO STUDIO', canvas.width / 2, canvas.height * 0.45)
    ctx.fillStyle = '#c8ff4c'
    ctx.font = '600 17px "JetBrains Mono", monospace'
    ctx.fillText(`MULTI-TRACK DEMO  ·  ${t.toFixed(1)}s  ·  16:9 HD`, canvas.width / 2, canvas.height * 0.56)

    ctx.fillStyle = 'rgba(255,255,255,0.16)'
    ctx.fillRect(140, canvas.height - 58, canvas.width - 280, 6)
    ctx.fillStyle = '#c8ff4c'
    ctx.fillRect(140, canvas.height - 58, (canvas.width - 280) * prog, 6)

    if (now - start < durationMs) {
      rafId = requestAnimationFrame(render)
    } else if (recorder.state === 'recording') {
      recorder.stop()
    }
  }

  return new Promise((resolve, reject) => {
    recorder.onerror = () => {
      cancelAnimationFrame(rafId)
      audioCtx?.close?.()
      reject(new Error('Could not generate demo video.'))
    }
    recorder.onstop = () => {
      cancelAnimationFrame(rafId)
      stream.getTracks().forEach((tr) => tr.stop())
      audioCtx?.close?.()
      const blob = new Blob(chunks, { type: 'video/webm' })
      resolve(new File([blob], 'demo-neural-clip.webm', { type: 'video/webm' }))
    }
    recorder.start(100)
    rafId = requestAnimationFrame(render)
  })
}

/**
 * Full multi-clip export with Web Audio mixing (video 0–200% + fades + BGM music track),
 * timed captions, watermark logo, LUTs, Ken Burns zoom/pan, freeze frames, and ETA progress.
 */
export async function exportEditedVideo({
  videoUrl,
  clips,
  outW,
  outH,
  fps = 30,
  bitrate = 2_500_000,
  mimeType,
  rotation = 0,
  flipH = false,
  flipV = false,
  fitMode = 'cover',
  filter = 'none',
  vignette = 0,
  grain = 0,
  letterbox = false,
  lightLeak = false,
  progressBar = false,
  sticker = '',
  vfxId = 'none',
  audioEq = 'normal',
  zoomPreset = 'none',
  zoomScale = 1,
  panX = 0,
  panY = 0,
  textLayers = [],
  watermarkImg = null,
  watermarkOpacity = 0.75,
  watermarkScale = 0.16,
  watermarkCorner = 'br',
  fadeIn = 0,
  fadeOut = 0,
  fadeColor = '#000000',
  videoVolume = 1,
  audioFadeIn = false,
  audioFadeOut = false,
  muted = false,
  musicUrl = '',
  musicVolume = 0.6,
  musicStart = 0,
  onProgress,
  signal,
}) {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('Video export is not supported in this browser.')
  }

  const { segments, totalDuration } = buildTimelineMap(clips)
  if (!segments.length || totalDuration <= 0.05) {
    throw new Error('Timeline has no clips to export.')
  }

  const video = document.createElement('video')
  video.src = videoUrl
  video.crossOrigin = 'anonymous'
  video.playsInline = true
  video.muted = muted
  video.volume = 1

  await new Promise((resolve, reject) => {
    video.onloadedmetadata = resolve
    video.onerror = () => reject(new Error('Could not load video for export.'))
  })

  const canvas = document.createElement('canvas')
  canvas.width = Math.max(2, Math.round(outW / 2) * 2)
  canvas.height = Math.max(2, Math.round(outH / 2) * 2)
  const ctx = canvas.getContext('2d')

  const canvasStream = canvas.captureStream(fps)
  const tracks = [...canvasStream.getVideoTracks()]

  // Web Audio mixer for 0-200% gain, fades, and background music overlay
  let audioCtx = null
  let musicEl = null
  const wantsAudio = !muted || Boolean(musicUrl)

  if (wantsAudio) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext
      audioCtx = new AC()
      const dest = audioCtx.createMediaStreamDestination()

      if (!muted && videoVolume > 0) {
        const vSrc = audioCtx.createMediaElementSource(video)
        const vGain = audioCtx.createGain()
        vGain.gain.setValueAtTime(audioFadeIn ? 0.001 : videoVolume, audioCtx.currentTime)
        if (audioFadeIn) {
          vGain.gain.linearRampToValueAtTime(videoVolume, audioCtx.currentTime + Math.min(1.2, totalDuration * 0.4))
        }
        if (audioFadeOut && totalDuration > 1.2) {
          const fadeDur = Math.min(1.2, totalDuration * 0.4)
          vGain.gain.setValueAtTime(videoVolume, audioCtx.currentTime + totalDuration - fadeDur)
          vGain.gain.linearRampToValueAtTime(0.001, audioCtx.currentTime + totalDuration)
        }
        if (audioEq && audioEq !== 'normal') {
          const eq = audioCtx.createBiquadFilter()
          if (audioEq === 'bass') { eq.type = 'lowshelf'; eq.frequency.value = 180; eq.gain.value = 8 }
          else if (audioEq === 'vocal') { eq.type = 'peaking'; eq.frequency.value = 2200; eq.Q.value = 1.2; eq.gain.value = 7 }
          else if (audioEq === 'podcast') { eq.type = 'highpass'; eq.frequency.value = 110 }
          vSrc.connect(eq)
          eq.connect(vGain)
        } else {
          vSrc.connect(vGain)
        }
        vGain.connect(dest)
      }

      if (musicUrl && musicVolume > 0) {
        musicEl = new Audio(musicUrl)
        musicEl.crossOrigin = 'anonymous'
        musicEl.currentTime = Math.max(0, musicStart || 0)
        const mSrc = audioCtx.createMediaElementSource(musicEl)
        const mGain = audioCtx.createGain()
        mGain.gain.setValueAtTime(audioFadeIn ? 0.001 : musicVolume, audioCtx.currentTime)
        if (audioFadeIn) {
          mGain.gain.linearRampToValueAtTime(musicVolume, audioCtx.currentTime + Math.min(1.5, totalDuration * 0.4))
        }
        if (audioFadeOut && totalDuration > 1.2) {
          const fadeDur = Math.min(1.5, totalDuration * 0.4)
          mGain.gain.setValueAtTime(musicVolume, audioCtx.currentTime + totalDuration - fadeDur)
          mGain.gain.linearRampToValueAtTime(0.001, audioCtx.currentTime + totalDuration)
        }
        mSrc.connect(mGain)
        mGain.connect(dest)
        await musicEl.play().catch(() => {})
      }

      dest.stream.getAudioTracks().forEach((tr) => tracks.push(tr))
    } catch {
      // Fallback: proceed video-only if Web Audio routing is restricted
    }
  }

  const combined = new MediaStream(tracks)
  const supportedMime = mimeType && MediaRecorder.isTypeSupported(mimeType)
    ? mimeType
    : getSupportedVideoFormats()[0]?.mime || 'video/webm'

  const recorder = new MediaRecorder(combined, {
    mimeType: supportedMime,
    videoBitsPerSecond: bitrate,
  })
  const chunks = []
  recorder.ondataavailable = (e) => { if (e.data?.size > 0) chunks.push(e.data) }

  let cancelled = false
  let rafId = 0
  let segIndex = 0
  let segStartWall = performance.now()
  const exportWallStart = performance.now()

  const cleanup = () => {
    cancelAnimationFrame(rafId)
    video.pause()
    musicEl?.pause()
    combined.getTracks().forEach((tr) => tr.stop())
    audioCtx?.close?.()
    video.src = ''
  }

  if (signal) {
    signal.addEventListener('abort', () => {
      cancelled = true
      if (recorder.state === 'recording') recorder.stop()
    }, { once: true })
  }

  const seekVideoTo = async (t) => {
    video.currentTime = Math.max(0, Math.min(video.duration - 0.02, t))
    await new Promise((resolve) => {
      const done = () => {
        video.removeEventListener('seeked', done)
        resolve()
      }
      video.addEventListener('seeked', done)
    })
  }

  // Start first segment
  const first = segments[0]
  await seekVideoTo(first.start)
  video.playbackRate = first.speed || 1

  return new Promise((resolve, reject) => {
    recorder.onerror = () => {
      cleanup()
      reject(new Error('Video encoding failed in this browser.'))
    }

    recorder.onstop = () => {
      cleanup()
      if (cancelled) {
        reject(new Error('Export cancelled.'))
        return
      }
      const ext = supportedMime.includes('mp4') ? 'mp4' : 'webm'
      const blob = new Blob(chunks, { type: supportedMime.split(';')[0] })
      resolve({ blob, mime: supportedMime, ext, width: canvas.width, height: canvas.height })
    }

    const advanceToNext = async () => {
      segIndex += 1
      if (segIndex >= segments.length) {
        onProgress?.({ pct: 100, etaSec: 0 })
        if (recorder.state === 'recording') recorder.stop()
        return false
      }
      const next = segments[segIndex]
      segStartWall = performance.now()
      await seekVideoTo(next.start)
      if (next.freezeDuration) {
        video.pause()
      } else {
        video.playbackRate = next.speed || 1
        await video.play().catch(() => {})
      }
      return true
    }

    let advancing = false
    const loop = () => {
      if (cancelled) return
      const seg = segments[segIndex]
      if (!seg) return

      const localElapsed = seg.freezeDuration
        ? (performance.now() - segStartWall) / 1000
        : Math.max(0, (video.currentTime - seg.start) / (seg.speed || 1))
      const tlTime = Math.min(totalDuration, seg.tlStart + localElapsed)
      const clipProg = seg.tlDuration > 0 ? Math.min(1, localElapsed / seg.tlDuration) : 0

      drawVideoFrame({
        ctx,
        video,
        outW: canvas.width,
        outH: canvas.height,
        rotation,
        flipH,
        flipV,
        fitMode,
        filter,
        vignette,
        grain,
        letterbox,
        lightLeak,
        progressBar,
        sticker,
        vfxId,
        zoomPreset,
        clipProgress: clipProg,
        zoomScale,
        panX,
        panY,
        textLayers,
        timelineTime: tlTime,
        selectedTextId: null,
        watermarkImg,
        watermarkOpacity,
        watermarkScale,
        watermarkCorner,
        fadeIn,
        fadeOut,
        totalDuration,
        fadeColor,
      })

      const pct = Math.min(99, Math.max(1, Math.round((tlTime / totalDuration) * 100)))
      const elapsedSec = (performance.now() - exportWallStart) / 1000
      const etaSec = pct > 3 ? Math.max(0, Math.round((elapsedSec / pct) * (100 - pct))) : Math.round(totalDuration)
      onProgress?.({ pct, etaSec })

      const segFinished = seg.freezeDuration
        ? localElapsed >= seg.freezeDuration
        : video.currentTime >= seg.end - 0.03 || video.ended

      if (segFinished && !advancing) {
        advancing = true
        advanceToNext().then((cont) => {
          advancing = false
          if (cont && !cancelled) rafId = requestAnimationFrame(loop)
        })
        return
      }
      rafId = requestAnimationFrame(loop)
    }

    recorder.start(150)
    if (first.freezeDuration) {
      segStartWall = performance.now()
      rafId = requestAnimationFrame(loop)
    } else {
      video.play()
        .then(() => {
          segStartWall = performance.now()
          rafId = requestAnimationFrame(loop)
        })
        .catch(() => {
          cleanup()
          reject(new Error('Browser blocked video playback during export. Try clicking Export again.'))
        })
    }
  })
}
