/**
 * Real on-device AI Magic pixel engines:
 * - Old Photo Restoration (median scratch/dust repair + auto levels + warm colorize)
 * - Natural Face Beautify (YCbCr skin-mask edge-preserving smooth — keeps eyes & hair sharp!)
 * - Auto Color Correction & Lighting (gray-world white balance + percentile stretch)
 * - HD Face Clarity micro-contrast enhancer
 */

const clampByte = (v) => (v < 0 ? 0 : v > 255 ? 255 : v)

/**
 * Natural Face Beautify:
 * Detects skin-tone pixels via YCbCr chrominance and applies edge-preserving smoothing
 * ONLY to skin areas, preserving sharp eyes, hair, eyelashes, and clothing texture.
 */
export function applyFaceBeautify(imageData, strength = 0) {
  if (!strength || strength <= 0) return imageData
  const blend = Math.min(0.82, (strength / 100) * 0.85)
  const threshold = 22 + (strength / 100) * 28
  const { width: w, height: h, data } = imageData
  const copy = new Uint8ClampedArray(data)

  for (let y = 1; y < h - 1; y += 1) {
    for (let x = 1; x < w - 1; x += 1) {
      const i = (y * w + x) * 4
      const r = copy[i]
      const g = copy[i + 1]
      const b = copy[i + 2]

      // Skin-tone likelihood (YCbCr)
      const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b
      const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b
      const isSkin = cb >= 76 && cb <= 129 && cr >= 131 && cr <= 176 && r > 52 && g > 30
      if (!isSkin) continue

      let sr = r; let sg = g; let sb = b; let count = 1
      const offsets = [-4, 4, -w * 4, w * 4, -w * 4 - 4, -w * 4 + 4, w * 4 - 4, w * 4 + 4]
      for (const off of offsets) {
        const ni = i + off
        const dr = Math.abs(copy[ni] - r)
        const dg = Math.abs(copy[ni + 1] - g)
        const db = Math.abs(copy[ni + 2] - b)
        if ((dr + dg + db) / 3 < threshold) {
          sr += copy[ni]
          sg += copy[ni + 1]
          sb += copy[ni + 2]
          count += 1
        }
      }

      const mr = sr / count
      const mg = sg / count
      const mb = sb / count
      // Slight healthy brightening on smoothed skin
      const lift = (strength / 100) * 6
      data[i] = clampByte(r * (1 - blend) + (mr + lift) * blend)
      data[i + 1] = clampByte(g * (1 - blend) + (mg + lift * 0.85) * blend)
      data[i + 2] = clampByte(b * (1 - blend) + (mb + lift * 0.7) * blend)
    }
  }
  return imageData
}

/**
 * Old Photo Restoration:
 * 1) Dust / Scratch impulse repair (adaptive local outlier suppression)
 * 2) Auto levels dynamic range recovery for faded vintage scans
 */
export function applyOldPhotoRestore(imageData, strength = 70) {
  if (!strength || strength <= 0) return imageData
  const k = Math.min(1, strength / 100)
  const { width: w, height: h, data } = imageData
  const copy = new Uint8ClampedArray(data)

  // Step 1: Repair bright dust specks & dark hairline scratches
  const outlierThresh = 46 - k * 14
  for (let y = 1; y < h - 1; y += 1) {
    for (let x = 1; x < w - 1; x += 1) {
      const i = (y * w + x) * 4
      const l = 0.299 * copy[i] + 0.587 * copy[i + 1] + 0.114 * copy[i + 2]
      const nOff = [-4, 4, -w * 4, w * 4]
      let sumL = 0
      for (const off of nOff) {
        const ni = i + off
        sumL += 0.299 * copy[ni] + 0.587 * copy[ni + 1] + 0.114 * copy[ni + 2]
      }
      const avgL = sumL / 4
      if (Math.abs(l - avgL) > outlierThresh) {
        // Blend strongly toward local neighborhood to erase scratch/speck
        let sr = 0; let sg = 0; let sb = 0
        for (const off of nOff) {
          const ni = i + off
          sr += copy[ni]
          sg += copy[ni + 1]
          sb += copy[ni + 2]
        }
        data[i] = clampByte(copy[i] * (1 - k * 0.9) + (sr / 4) * (k * 0.9))
        data[i + 1] = clampByte(copy[i + 1] * (1 - k * 0.9) + (sg / 4) * (k * 0.9))
        data[i + 2] = clampByte(copy[i + 2] * (1 - k * 0.9) + (sb / 4) * (k * 0.9))
      }
    }
  }

  // Step 2: Recover faded vintage contrast only when dynamic range is genuinely compressed
  const hist = new Uint32Array(256)
  const total = w * h
  for (let i = 0; i < data.length; i += 4) {
    const l = Math.min(255, Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]))
    hist[l] += 1
  }
  let cum = 0; let pLow = 0; let pHigh = 255
  for (let i = 0; i < 256; i += 1) {
    cum += hist[i]
    if (cum <= total * 0.02) pLow = i
    if (cum <= total * 0.98) pHigh = i
  }
  const span = pHigh - pLow
  if (span >= 36 && span < 220 && (pLow > 10 || pHigh < 244)) {
    for (let i = 0; i < data.length; i += 4) {
      for (let c = 0; c < 3; c += 1) {
        const stretched = ((data[i + c] - pLow) / span) * 255
        data[i + c] = clampByte(data[i + c] * (1 - k * 0.65) + stretched * (k * 0.65))
      }
    }
  }
  return imageData
}

/**
 * Local Warm Tone Colorize for Black & White / Vintage photos.
 * Maps shadows to cool slate-indigo, midtones to warm natural skin/amber, highlights to ivory.
 */
export function applyWarmColorize(imageData, strength = 65) {
  if (!strength || strength <= 0) return imageData
  const k = Math.min(1, strength / 100)
  const { data } = imageData
  for (let i = 0; i < data.length; i += 4) {
    const l = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255
    let tr; let tg; let tb
    if (l < 0.35) {
      // Deep cool charcoal-blue shadows
      const t = l / 0.35
      tr = 28 + t * 88
      tg = 32 + t * 72
      tb = 48 + t * 56
    } else if (l < 0.72) {
      // Warm natural midtones
      const t = (l - 0.35) / 0.37
      tr = 116 + t * 102
      tg = 104 + t * 88
      tb = 104 + t * 58
    } else {
      // Soft sunlit cream highlights
      const t = (l - 0.72) / 0.28
      tr = 218 + t * 34
      tg = 192 + t * 58
      tb = 162 + t * 84
    }
    data[i] = clampByte(data[i] * (1 - k) + tr * k)
    data[i + 1] = clampByte(data[i + 1] * (1 - k) + tg * k)
    data[i + 2] = clampByte(data[i + 2] * (1 - k) + tb * k)
  }
  return imageData
}

/**
 * Gray-World Auto White Balance + Adaptive Lighting Recovery.
 */
export function applyAutoWhiteBalance(imageData, strength = 60) {
  if (!strength || strength <= 0) return imageData
  const k = Math.min(1, strength / 100)
  const { data } = imageData
  let sumR = 0; let sumG = 0; let sumB = 0
  const count = data.length / 4
  for (let i = 0; i < data.length; i += 4) {
    sumR += data[i]
    sumG += data[i + 1]
    sumB += data[i + 2]
  }
  const avgR = Math.max(1, sumR / count)
  const avgG = Math.max(1, sumG / count)
  const avgB = Math.max(1, sumB / count)
  const gray = (avgR + avgG + avgB) / 3
  const gR = Math.min(1.4, Math.max(0.7, gray / avgR))
  const gG = Math.min(1.4, Math.max(0.7, gray / avgG))
  const gB = Math.min(1.4, Math.max(0.7, gray / avgB))

  for (let i = 0; i < data.length; i += 4) {
    data[i] = clampByte(data[i] * (1 - k + k * gR))
    data[i + 1] = clampByte(data[i + 1] * (1 - k + k * gG))
    data[i + 2] = clampByte(data[i + 2] * (1 - k + k * gB))
  }
  return imageData
}

/**
 * Face Privacy Blur:
 * Detects the dominant face/portrait region using focusPoint (or upper center)
 * and applies a clean pixelation + soft privacy blur ONLY over that oval zone.
 */
export function applyFaceBlur(imageData, strength = 0, focusPoint = { x: 0.5, y: 0.36 }) {
  if (!strength || strength <= 0) return imageData
  const { width: w, height: h, data } = imageData
  const copy = new Uint8ClampedArray(data)
  const blockSize = Math.max(4, Math.round((Math.min(w, h) / 48) * (0.4 + strength / 100)))
  const cx = (focusPoint?.x ?? 0.5) * w
  const cy = (focusPoint?.y ?? 0.36) * h
  const rx = Math.max(20, w * 0.22)
  const ry = Math.max(24, h * 0.28)

  for (let by = 0; by < h; by += blockSize) {
    for (let bx = 0; bx < w; bx += blockSize) {
      const mx = bx + blockSize / 2
      const my = by + blockSize / 2
      const nx = (mx - cx) / rx
      const ny = (my - cy) / ry
      if (nx * nx + ny * ny > 1) continue

      let sr = 0; let sg = 0; let sb = 0; let count = 0
      const yEnd = Math.min(h, by + blockSize)
      const xEnd = Math.min(w, bx + blockSize)
      for (let y = by; y < yEnd; y += 1) {
        for (let x = bx; x < xEnd; x += 1) {
          const idx = (y * w + x) * 4
          sr += copy[idx]; sg += copy[idx + 1]; sb += copy[idx + 2]
          count += 1
        }
      }
      const mr = Math.round(sr / count)
      const mg = Math.round(sg / count)
      const mb = Math.round(sb / count)
      for (let y = by; y < yEnd; y += 1) {
        for (let x = bx; x < xEnd; x += 1) {
          const idx = (y * w + x) * 4
          data[idx] = mr; data[idx + 1] = mg; data[idx + 2] = mb
        }
      }
    }
  }
  return imageData
}

/**
 * Automatic Red-Eye Remover:
 * Suppresses unnaturally high red-flash pupil spikes (R >> G & B) in the photo,
 * restoring natural dark neutral iris tones while leaving warm skin & lips intact.
 */
export function applyRedEyeRemoval(imageData, strength = 0) {
  if (!strength || strength <= 0) return imageData
  const k = Math.min(1, strength / 100)
  const { data } = imageData
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i]
    const g = data[i + 1]
    const b = data[i + 2]
    const redIntensity = r / Math.max(1, (g + b) / 2)
    if (r > 88 && redIntensity > 1.72 && r > g * 1.65 && r > b * 1.65 && g < 115 && b < 115) {
      const neutral = Math.round((g + b) / 2)
      data[i] = clampByte(r * (1 - k) + neutral * k)
      data[i + 1] = clampByte(g * (1 - k * 0.2) + neutral * (k * 0.2))
      data[i + 2] = clampByte(b * (1 - k * 0.2) + neutral * (k * 0.2))
    }
  }
  return imageData
}

/**
 * Skin Retouch:
 * Subtle tone-evening and healthy brightness balance on skin-tone pixels.
 */
export function applySkinRetouch(imageData, strength = 0) {
  if (!strength || strength <= 0) return imageData
  const k = Math.min(1, strength / 100)
  const { data } = imageData
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i]; const g = data[i + 1]; const b = data[i + 2]
    const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b
    const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b
    if (cb >= 76 && cb <= 129 && cr >= 131 && cr <= 176 && r > 55) {
      // Gently reduce harsh redness & lift dull skin shadows
      data[i] = clampByte(r + k * 7)
      data[i + 1] = clampByte(g + k * 9)
      data[i + 2] = clampByte(b + k * 11)
    }
  }
  return imageData
}

/**
 * Natural Teeth Whitening:
 * Targets bright slightly-yellowish pixels (high luminance, low blue relative to red/green)
 * and gently lifts blue channel + brightness without clipping skin or clothing.
 */
export function applyTeethWhitening(imageData, strength = 0) {
  if (!strength || strength <= 0) return imageData
  const k = Math.min(1, strength / 100)
  const { data } = imageData
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i]; const g = data[i + 1]; const b = data[i + 2]
    const lum = 0.299 * r + 0.587 * g + 0.114 * b
    const yellowness = ((r + g) / 2) - b
    if (lum > 145 && lum < 245 && yellowness > 8 && yellowness < 65 && Math.abs(r - g) < 34) {
      const lift = k * 18
      data[i] = clampByte(r + lift * 0.45)
      data[i + 1] = clampByte(g + lift * 0.55)
      data[i + 2] = clampByte(b + lift * 1.15)
    }
  }
  return imageData
}

/**
 * AI Face Lighting (Studio Key Light):
 * Casts a soft radial studio key-light centered on focusPoint to naturally brighten
 * the portrait subject while gently shaping outer background depth.
 */
export function applyFaceLighting(imageData, strength = 0, focusPoint = { x: 0.5, y: 0.36 }) {
  if (!strength || strength <= 0) return imageData
  const k = Math.min(1, strength / 100)
  const { width: w, height: h, data } = imageData
  const cx = (focusPoint?.x ?? 0.5) * w
  const cy = (focusPoint?.y ?? 0.36) * h
  const rx = Math.max(24, w * 0.38)
  const ry = Math.max(28, h * 0.42)

  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const dx = (x - cx) / rx
      const dy = (y - cy) / ry
      const d2 = dx * dx + dy * dy
      const falloff = Math.exp(-d2 * 1.4)
      const boost = 1 + k * (falloff * 0.36 - (1 - falloff) * 0.08)
      const i = (y * w + x) * 4
      data[i] = clampByte(data[i] * boost + k * falloff * 12)
      data[i + 1] = clampByte(data[i + 1] * boost + k * falloff * 10)
      data[i + 2] = clampByte(data[i + 2] * boost + k * falloff * 6)
    }
  }
  return imageData
}

/**
 * AI Shadow Remover:
 * Selectively lifts dark/underexposed shadow regions using a smooth gamma-like curve
 * while protecting already-bright highlights and midtone contrast.
 */
export function applyShadowRemover(imageData, strength = 0) {
  if (!strength || strength <= 0) return imageData
  const k = Math.min(1, strength / 100)
  const { data } = imageData
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i]
    const g = data[i + 1]
    const b = data[i + 2]
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255
    if (lum < 0.58) {
      const shadowMask = Math.pow(1 - lum / 0.58, 1.55)
      const lift = shadowMask * k * 76
      data[i] = clampByte(r + lift)
      data[i + 1] = clampByte(g + lift)
      data[i + 2] = clampByte(b + lift)
    }
  }
  return imageData
}

/**
 * Real Film Grain Texture Overlay:
 * Adds deterministic, fine organic analog grain across pixels (strongest in midtones).
 */
export function applyFilmGrain(imageData, strength = 0) {
  if (!strength || strength <= 0) return imageData
  const amp = (strength / 100) * 34
  const { width: w, height: h, data } = imageData
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const i = (y * w + x) * 4
      // Fast deterministic hash noise so previews stay flicker-free
      let n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453
      n = (n - Math.floor(n)) * 2 - 1
      const lum = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255
      const midWeight = 0.55 + 0.45 * (1 - Math.abs(lum - 0.5) * 2)
      const delta = n * amp * midWeight
      data[i] = clampByte(data[i] + delta)
      data[i + 1] = clampByte(data[i + 1] + delta)
      data[i + 2] = clampByte(data[i + 2] + delta)
    }
  }
  return imageData
}

function closestColorName(hex) {
  if (!hex || hex.length < 7) return 'neutral'
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  if (max - min < 28) {
    if (max < 55) return 'deep charcoal'
    if (max > 210) return 'crisp white'
    return 'soft gray'
  }
  if (r > g + 35 && r > b + 35) return g > 130 ? 'warm amber' : 'rich red'
  if (g > r + 24 && g > b + 24) return 'fresh green'
  if (b > r + 28 && b > g + 16) return r > 120 ? 'violet' : 'cool blue'
  if (r > 180 && g > 160 && b < 110) return 'golden yellow'
  if (r > 180 && b > 140) return 'rose pink'
  return 'balanced tone'
}

/**
 * Local AI Image Description & Alt-Text Generator:
 * Builds a structured natural-language caption, mood summary, SEO alt-text,
 * and recommended presets from real on-device pixel analysis.
 */
export function generateImageDescription(analysis, dimensions, fileName = 'photo') {
  if (!analysis || !dimensions?.width) return null
  const ratio = dimensions.width / Math.max(1, dimensions.height)
  const orientation = ratio > 1.15 ? 'wide landscape' : ratio < 0.85 ? 'vertical portrait' : 'balanced square'
  const light = analysis.meanL < 85 ? 'moody low-key lighting' : analysis.meanL > 175 ? 'bright airy lighting' : 'balanced natural lighting'
  const clarity = analysis.sharpnessScore >= 72 ? 'sharp, detailed focus' : analysis.sharpnessScore >= 48 ? 'soft natural focus' : 'slightly blurred edges'
  const toneNames = Array.from(new Set((analysis.palette || []).slice(0, 3).map(closestColorName))).join(', ')
  const mp = analysis.megapixels ? analysis.megapixels.toFixed(1) : ((dimensions.width * dimensions.height) / 1e6).toFixed(1)

  const useCase = ratio >= 0.68 && ratio <= 0.88
    ? 'Passport / Exam photo or Instagram 4:5 post'
    : ratio < 0.68
      ? 'Instagram Reel / Story (9:16) or mobile wallpaper'
      : ratio > 1.5
        ? 'YouTube thumbnail, desktop wallpaper or banner'
        : 'Profile picture (DP), square feed post or e-commerce card'

  const summary = `A ${orientation} photo (${dimensions.width}×${dimensions.height}, ${mp} MP) featuring ${light} and ${clarity}. Dominant color tones include ${toneNames || 'neutral shades'}.`
  const altText = `${orientation} image with ${toneNames || 'balanced'} tones, ${light}, and ${clarity}`
  const tip = analysis.sharpnessScore < 55
    ? 'Try Blur Fixer (Sharpness) or 2× Upscaler for crisper details.'
    : analysis.meanL < 95
      ? 'Try Shadow Remover or Face Lighting to brighten dark areas.'
      : 'Great quality! Ready for social export or Smart Crop.'

  return {
    fileName,
    summary,
    altText,
    orientation,
    light,
    clarity,
    tones: toneNames || 'neutral',
    useCase,
    tip,
    score: analysis.qualityScore,
  }
}

/**
 * Single-pass Professional Lightroom-style Tone & Color Engine:
 * Handles Exposure, Highlights, Shadows, Whites, Blacks,
 * Temperature, Tint, Vibrance, and Fade with zero redundant loops.
 */
export function applyProAdjustments(imageData, adj = {}) {
  const {
    exposure = 0,     // -100..100 (EV-style multiplicative gain)
    highlights = 0,   // -100..100
    shadows = 0,      // -100..100
    whites = 0,       // -100..100
    blacks = 0,       // -100..100
    temperature = 0,  // -100..100 (cool blue <-> warm amber)
    tint = 0,         // -100..100 (green <-> magenta)
    vibrance = 0,     // -100..100 (smart saturation preserving skin/high-sat)
    fade = 0,         // 0..100 (matte lifted black point)
  } = adj

  const anyActive = exposure || highlights || shadows || whites || blacks || temperature || tint || vibrance || fade
  if (!anyActive) return imageData

  const { data } = imageData
  const expGain = Math.pow(2, (exposure / 100) * 1.45)
  const tempK = (temperature / 100) * 34
  const tintK = (tint / 100) * 28
  const vibK = vibrance / 100
  const fadeFloor = (fade / 100) * 58
  const fadeScale = 1 - (fade / 100) * 0.22

  for (let i = 0; i < data.length; i += 4) {
    let r = data[i]
    let g = data[i + 1]
    let b = data[i + 2]

    // 1. Exposure (EV multiplier)
    if (exposure !== 0) {
      r *= expGain
      g *= expGain
      b *= expGain
    }

    // 2. Temperature (warm <-> cool) & Tint (green <-> magenta)
    if (temperature !== 0) {
      r += tempK
      b -= tempK
    }
    if (tint !== 0) {
      g -= tintK
      r += tintK * 0.35
      b += tintK * 0.35
    }

    // 3. Tone regions (Highlights, Shadows, Whites, Blacks)
    if (highlights || shadows || whites || blacks) {
      const lum = Math.max(0, Math.min(1, (0.299 * r + 0.587 * g + 0.114 * b) / 255))
      let delta = 0
      if (highlights !== 0 && lum > 0.45) {
        const w = (lum - 0.45) / 0.55
        delta += (highlights / 100) * w * w * 68
      }
      if (shadows !== 0 && lum < 0.55) {
        const w = (0.55 - lum) / 0.55
        delta += (shadows / 100) * w * w * 68
      }
      if (whites !== 0 && lum > 0.7) {
        const w = (lum - 0.7) / 0.3
        delta += (whites / 100) * w * 54
      }
      if (blacks !== 0 && lum < 0.3) {
        const w = (0.3 - lum) / 0.3
        delta += (blacks / 100) * w * 54
      }
      r += delta
      g += delta
      b += delta
    }

    // 4. Vibrance (smart saturation: boosts muted colors more, spares already saturated & warm skin)
    if (vibrance !== 0) {
      const avg = (r + g + b) / 3
      const maxC = Math.max(r, g, b)
      const minC = Math.min(r, g, b)
      const sat = (maxC - minC) / 255
      const boost = vibK * (1 - sat * 0.85) * 0.9
      r += (r - avg) * boost
      g += (g - avg) * boost
      b += (b - avg) * boost
    }

    // 5. Fade (lifts black point for matte film finish)
    if (fade > 0) {
      r = fadeFloor + r * fadeScale
      g = fadeFloor + g * fadeScale
      b = fadeFloor + b * fadeScale
    }

    data[i] = clampByte(r)
    data[i + 1] = clampByte(g)
    data[i + 2] = clampByte(b)
  }
  return imageData
}

/**
 * Clarity (midtone local micro-contrast) & Texture (fine crisp detail).
 */
export function applyClarityAndTexture(imageData, clarity = 0, texture = 0) {
  if (!clarity && !texture) return imageData
  const { width: w, height: h, data } = imageData
  const copy = new Uint8ClampedArray(data)
  const cAmt = (clarity / 100) * 0.95
  const tAmt = (texture / 100) * 0.85

  for (let y = 1; y < h - 1; y += 1) {
    for (let x = 1; x < w - 1; x += 1) {
      const i = (y * w + x) * 4
      const lum = (0.299 * copy[i] + 0.587 * copy[i + 1] + 0.114 * copy[i + 2]) / 255
      // Midtone bell weight peaks at 0.5 for natural Clarity
      const midWeight = 1 - Math.abs(lum - 0.5) * 1.8
      const weight = Math.max(0, midWeight)
      for (let c = 0; c < 3; c += 1) {
        const center = copy[i + c]
        const blurCross = (
          copy[i - 4 + c] +
          copy[i + 4 + c] +
          copy[i - w * 4 + c] +
          copy[i + w * 4 + c]
        ) * 0.25
        const detail = center - blurCross
        const delta = detail * (tAmt + cAmt * weight)
        data[i + c] = clampByte(center + delta)
      }
    }
  }
  return imageData
}
