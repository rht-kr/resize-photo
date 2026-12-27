/**
 * Real on-device Beauty Studio Engine:
 * - 6 named Beauty Filters
 * - 18 Advanced Beauty Tools working purely on ImageData buffers (browser + Node tests)
 * Lightweight CV/pixel algorithms — runs 100% locally with zero uploads.
 */

const clampByte = (v) => (v < 0 ? 0 : v > 255 ? 255 : v)

export const DEFAULT_BEAUTY_STATE = {
  skinSmooth: 0,
  faceBrightness: 0,
  blemishRemoval: 0,
  acneSpotRemoval: 0,
  darkCircleReduction: 0,
  teethWhitening: 0,
  eyeBrightening: 0,
  lipColor: 0,
  blushEffect: 0,
  eyebrowEnhancement: 0,
  faceLighting: 0,
  skinTone: 0, // -100 cool <-> +100 warm golden
  hairShine: 0,
  bgBlur: 0,
  faceRetouch: 0,
  naturalMakeup: 0,
  beautyGlow: 0,
  portraitEnhance: 0,
}

export const BEAUTY_FILTERS = [
  {
    id: 'natural-beauty',
    label: 'Natural Beauty',
    desc: 'Natural skin smoothing',
    swatch: 'linear-gradient(135deg,#fde68a,#f5d0c5)',
    preset: { ...DEFAULT_BEAUTY_STATE, skinSmooth: 42, blemishRemoval: 28, faceRetouch: 35, faceBrightness: 16, portraitEnhance: 25 },
  },
  {
    id: 'glow-skin',
    label: 'Glow Skin',
    desc: 'Soft glowing skin',
    swatch: 'linear-gradient(135deg,#fed7aa,#fbcfe8,#fef9c3)',
    preset: { ...DEFAULT_BEAUTY_STATE, skinSmooth: 48, beautyGlow: 58, faceLighting: 36, faceBrightness: 22, hairShine: 28 },
  },
  {
    id: 'soft-makeup',
    label: 'Soft Makeup',
    desc: 'Light makeup look',
    swatch: 'linear-gradient(135deg,#f472b6,#fda4af,#fde68a)',
    preset: { ...DEFAULT_BEAUTY_STATE, skinSmooth: 38, naturalMakeup: 55, lipColor: 42, blushEffect: 36, eyebrowEnhancement: 28, eyeBrightening: 32 },
  },
  {
    id: 'bright-beauty',
    label: 'Bright Beauty',
    desc: 'Bright and fresh look',
    swatch: 'linear-gradient(135deg,#fff7ed,#bae6fd,#fce7f3)',
    preset: { ...DEFAULT_BEAUTY_STATE, faceBrightness: 38, darkCircleReduction: 42, eyeBrightening: 46, teethWhitening: 35, faceLighting: 32, portraitEnhance: 30 },
  },
  {
    id: 'smooth-skin',
    label: 'Smooth Skin',
    desc: 'Reduce visible skin texture',
    swatch: 'linear-gradient(135deg,#e7c6b6,#f3e5dc)',
    preset: { ...DEFAULT_BEAUTY_STATE, skinSmooth: 74, blemishRemoval: 58, acneSpotRemoval: 52, faceRetouch: 45, darkCircleReduction: 28 },
  },
  {
    id: 'golden-glow',
    label: 'Golden Glow',
    desc: 'Warm golden effect',
    swatch: 'linear-gradient(135deg,#f59e0b,#fbbf24,#f9a8d4)',
    preset: { ...DEFAULT_BEAUTY_STATE, skinTone: 46, beautyGlow: 52, faceLighting: 40, hairShine: 38, blushEffect: 22, portraitEnhance: 28 },
  },
]

export const BEAUTY_TOOL_GROUPS = [
  {
    id: 'skin',
    title: 'SKIN & FACE',
    tools: [
      { key: 'skinSmooth', label: 'Skin Smooth', min: 0, max: 100 },
      { key: 'faceBrightness', label: 'Face Brightness', min: 0, max: 100 },
      { key: 'blemishRemoval', label: 'Blemish Removal', min: 0, max: 100 },
      { key: 'acneSpotRemoval', label: 'Acne Spot Removal', min: 0, max: 100 },
      { key: 'darkCircleReduction', label: 'Dark Circle Reduction', min: 0, max: 100 },
      { key: 'skinTone', label: 'Skin Tone Adjustment', min: -100, max: 100 },
      { key: 'faceRetouch', label: 'Face Retouch', min: 0, max: 100 },
    ],
  },
  {
    id: 'features',
    title: 'EYES, LIPS & HAIR',
    tools: [
      { key: 'teethWhitening', label: 'Teeth Whitening', min: 0, max: 100 },
      { key: 'eyeBrightening', label: 'Eye Brightening', min: 0, max: 100 },
      { key: 'lipColor', label: 'Lip Color', min: 0, max: 100 },
      { key: 'blushEffect', label: 'Blush Effect', min: 0, max: 100 },
      { key: 'eyebrowEnhancement', label: 'Eyebrow Enhancement', min: 0, max: 100 },
      { key: 'hairShine', label: 'Hair Shine', min: 0, max: 100 },
    ],
  },
  {
    id: 'portrait',
    title: 'LIGHT, GLOW & PORTRAIT',
    tools: [
      { key: 'faceLighting', label: 'Face Lighting', min: 0, max: 100 },
      { key: 'bgBlur', label: 'Background Blur', min: 0, max: 100 },
      { key: 'naturalMakeup', label: 'Natural Makeup', min: 0, max: 100 },
      { key: 'beautyGlow', label: 'Beauty Glow', min: 0, max: 100 },
      { key: 'portraitEnhance', label: 'Portrait Enhancement', min: 0, max: 100 },
    ],
  },
]

function isSkinPixel(r, g, b) {
  const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b
  const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b
  return cb >= 76 && cb <= 130 && cr >= 131 && cr <= 178 && r > 50 && g > 28
}

export function hasActiveBeauty(beauty = {}) {
  return Object.values(beauty).some((v) => Number(v) !== 0)
}

/**
 * Apply all 18 Advanced Beauty Tools cleanly onto an ImageData buffer.
 */
export function applyBeautyAdjustments(imageData, beauty = {}, focusPoint = { x: 0.5, y: 0.36 }) {
  if (!hasActiveBeauty(beauty)) return imageData
  const {
    skinSmooth = 0,
    faceBrightness = 0,
    blemishRemoval = 0,
    acneSpotRemoval = 0,
    darkCircleReduction = 0,
    teethWhitening = 0,
    eyeBrightening = 0,
    lipColor = 0,
    blushEffect = 0,
    eyebrowEnhancement = 0,
    faceLighting = 0,
    skinTone = 0,
    hairShine = 0,
    bgBlur = 0,
    faceRetouch = 0,
    naturalMakeup = 0,
    beautyGlow = 0,
    portraitEnhance = 0,
  } = beauty

  const { width: w, height: h, data } = imageData
  const src = new Uint8ClampedArray(data)

  const fx = (focusPoint?.x ?? 0.5) * w
  const fy = (focusPoint?.y ?? 0.36) * h
  const faceRx = Math.max(20, w * 0.25)
  const faceRy = Math.max(24, h * 0.3)

  // Normalized cheek, eye, lip, brow anchor estimates relative to focusPoint
  const eyeY = fy - faceRy * 0.14
  const underEyeY = fy + faceRy * 0.02
  const leftEyeX = fx - faceRx * 0.34
  const rightEyeX = fx + faceRx * 0.34
  const browY = fy - faceRy * 0.32
  const cheekY = fy + faceRy * 0.12
  const leftCheekX = fx - faceRx * 0.44
  const rightCheekX = fx + faceRx * 0.44
  const lipY = fy + faceRy * 0.46

  const smoothK = Math.min(0.88, ((skinSmooth + faceRetouch * 0.45 + naturalMakeup * 0.25) / 100) * 0.85)
  const blemishK = Math.min(1, blemishRemoval / 100)
  const acneK = Math.min(1, acneSpotRemoval / 100)
  const darkCircleK = Math.min(1, darkCircleReduction / 100)
  const teethK = Math.min(1, teethWhitening / 100)
  const eyeK = Math.min(1, eyeBrightening / 100)
  const lipK = Math.min(1, (lipColor + naturalMakeup * 0.35) / 100)
  const blushK = Math.min(1, (blushEffect + naturalMakeup * 0.35) / 100)
  const browK = Math.min(1, eyebrowEnhancement / 100)
  const faceBrightK = Math.min(1, (faceBrightness + faceRetouch * 0.2) / 100)
  const lightK = Math.min(1, faceLighting / 100)
  const toneK = Math.max(-1, Math.min(1, skinTone / 100))
  const hairK = Math.min(1, hairShine / 100)
  const glowK = Math.min(1, beautyGlow / 100)
  const portK = Math.min(1, (portraitEnhance + faceRetouch * 0.3) / 100)

  // Step 1: Skin Smooth + Blemish Removal + Acne Spot Removal (uses neighborhood)
  if (smoothK > 0 || blemishK > 0 || acneK > 0) {
    const offsets = [-4, 4, -w * 4, w * 4, -w * 4 - 4, -w * 4 + 4, w * 4 - 4, w * 4 + 4]
    const thresh = 24 + smoothK * 28
    for (let y = 1; y < h - 1; y += 1) {
      for (let x = 1; x < w - 1; x += 1) {
        const i = (y * w + x) * 4
        const r = src[i]; const g = src[i + 1]; const b = src[i + 2]
        if (!isSkinPixel(r, g, b)) continue

        let sr = r; let sg = g; let sb = b; let count = 1
        let ar = 0; let ag = 0; let ab = 0
        for (const off of offsets) {
          const ni = i + off
          ar += src[ni]; ag += src[ni + 1]; ab += src[ni + 2]
          if ((Math.abs(src[ni] - r) + Math.abs(src[ni + 1] - g) + Math.abs(src[ni + 2] - b)) / 3 < thresh) {
            sr += src[ni]; sg += src[ni + 1]; sb += src[ni + 2]; count += 1
          }
        }
        const mr = sr / count; const mg = sg / count; const mb = sb / count
        const avgR = ar / 8; const avgG = ag / 8; const avgB = ab / 8
        let outR = r; let outG = g; let outB = b

        if (smoothK > 0) {
          outR = outR * (1 - smoothK) + mr * smoothK
          outG = outG * (1 - smoothK) + mg * smoothK
          outB = outB * (1 - smoothK) + mb * smoothK
        }
        if (blemishK > 0) {
          const diff = (Math.abs(avgR - r) + Math.abs(avgG - g) + Math.abs(avgB - b)) / 3
          if (diff > 10 && diff < 52) {
            const k = blemishK * 0.72
            outR = outR * (1 - k) + avgR * k
            outG = outG * (1 - k) + avgG * k
            outB = outB * (1 - k) + avgB * k
          }
        }
        if (acneK > 0) {
          // Local red/dark spot relative to surrounding skin
          const redness = (r - g) - (avgR - avgG)
          const darker = (avgR + avgG + avgB) / 3 - (r + g + b) / 3
          if (redness > 8 || darker > 12) {
            const k = acneK * 0.85
            outR = outR * (1 - k) + avgR * k
            outG = outG * (1 - k) + avgG * k
            outB = outB * (1 - k) + avgB * k
          }
        }
        data[i] = clampByte(outR)
        data[i + 1] = clampByte(outG)
        data[i + 2] = clampByte(outB)
      }
    }
  }

  // Step 2: Regional Portrait & Color Beauty Controls
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const i = (y * w + x) * 4
      let r = data[i]; let g = data[i + 1]; let b = data[i + 2]
      const skin = isSkinPixel(r, g, b)
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255
      const fd = Math.hypot((x - fx) / faceRx, (y - fy) / faceRy)
      const faceMask = Math.exp(-fd * fd * 1.15)

      // Skin Tone Adjustment (cool <-> warm golden)
      if (toneK !== 0 && skin) {
        r += toneK * 22
        g += toneK * 8
        b -= toneK * 20
      }

      // Face Brightness + Studio Face Lighting
      if (faceBrightK > 0) {
        const lift = faceBrightK * faceMask * (skin ? 28 : 14)
        r += lift; g += lift; b += lift
      }
      if (lightK > 0) {
        const boost = 1 + lightK * (faceMask * 0.34 - (1 - faceMask) * 0.08)
        r *= boost; g *= boost; b *= boost
      }

      // Dark Circle Reduction (under-eye zone)
      if (darkCircleK > 0 && skin && lum < 0.62) {
        const dl = Math.hypot((x - leftEyeX) / (faceRx * 0.24), (y - underEyeY) / (faceRy * 0.14))
        const dr = Math.hypot((x - rightEyeX) / (faceRx * 0.24), (y - underEyeY) / (faceRy * 0.14))
        const m = Math.max(Math.exp(-dl * dl * 2), Math.exp(-dr * dr * 2))
        if (m > 0.1) {
          const lift = m * darkCircleK * 36
          r += lift * 0.92; g += lift * 0.98; b += lift * 1.05
        }
      }

      // Eye Brightening (left/right eye zone bright crispness)
      if (eyeK > 0) {
        const dl = Math.hypot((x - leftEyeX) / (faceRx * 0.2), (y - eyeY) / (faceRy * 0.13))
        const dr = Math.hypot((x - rightEyeX) / (faceRx * 0.2), (y - eyeY) / (faceRy * 0.13))
        const m = Math.max(Math.exp(-dl * dl * 2.5), Math.exp(-dr * dr * 2.5))
        if (m > 0.15) {
          const c = 1 + m * eyeK * 0.36
          r = 128 + (r - 128) * c + m * eyeK * 14
          g = 128 + (g - 128) * c + m * eyeK * 14
          b = 128 + (b - 128) * c + m * eyeK * 18
        }
      }

      // Eyebrow Enhancement (darken dark pixels in brow band)
      if (browK > 0 && lum < 0.42) {
        const bl = Math.hypot((x - leftEyeX) / (faceRx * 0.24), (y - browY) / (faceRy * 0.1))
        const br = Math.hypot((x - rightEyeX) / (faceRx * 0.24), (y - browY) / (faceRy * 0.1))
        const m = Math.max(Math.exp(-bl * bl * 2.2), Math.exp(-br * br * 2.2))
        if (m > 0.12) {
          const mult = 1 - m * browK * 0.34
          r *= mult; g *= mult; b *= mult
        }
      }

      // Blush Effect (soft rose tint on cheeks)
      if (blushK > 0 && skin) {
        const cl = Math.hypot((x - leftCheekX) / (faceRx * 0.3), (y - cheekY) / (faceRy * 0.24))
        const cr = Math.hypot((x - rightCheekX) / (faceRx * 0.3), (y - cheekY) / (faceRy * 0.24))
        const m = Math.max(Math.exp(-cl * cl * 1.8), Math.exp(-cr * cr * 1.8))
        if (m > 0.08) {
          const a = m * blushK * 0.28
          r = r * (1 - a) + 238 * a
          g = g * (1 - a) + 122 * a
          b = b * (1 - a) + 142 * a
        }
      }

      // Lip Color (rosy warm boost on lower-center face zone)
      if (lipK > 0) {
        const lm = Math.exp(-Math.pow((x - fx) / (faceRx * 0.28), 2) - Math.pow((y - lipY) / (faceRy * 0.14), 2))
        const isWarmLip = r > g + 14 && r > b + 10
        if (lm > 0.12 && isWarmLip) {
          const a = lm * lipK * 0.44
          r = r * (1 - a) + 218 * a
          g = g * (1 - a) + 74 * a
          b = b * (1 - a) + 104 * a
        }
      }

      // Teeth Whitening
      if (teethK > 0) {
        const lum255 = lum * 255
        const yellowness = ((r + g) / 2) - b
        if (lum255 > 142 && lum255 < 245 && yellowness > 8 && yellowness < 65 && Math.abs(r - g) < 34) {
          const lift = teethK * 20
          r += lift * 0.45; g += lift * 0.55; b += lift * 1.2
        }
      }

      // Hair Shine (glossy lift on dark upper portrait region)
      if (hairK > 0 && y < fy + faceRy * 0.4 && lum < 0.38) {
        const shine = hairK * (1 - lum / 0.38) * 18
        r += shine; g += shine * 0.96; b += shine * 0.9
      }

      // Beauty Glow (luminous highlight bloom)
      if (glowK > 0 && lum > 0.45) {
        const bloom = Math.pow((lum - 0.45) / 0.55, 1.3) * glowK * 36
        r += bloom * 1.05; g += bloom * 0.98; b += bloom * 0.92
      }

      // Portrait Enhancement (balanced contrast & fresh vibrance)
      if (portK > 0) {
        const c = 1 + portK * 0.18
        r = 128 + (r - 128) * c
        g = 128 + (g - 128) * c
        b = 128 + (b - 128) * c
        const avg = (r + g + b) / 3
        r = avg + (r - avg) * (1 + portK * 0.16)
        g = avg + (g - avg) * (1 + portK * 0.16)
        b = avg + (b - avg) * (1 + portK * 0.16)
      }

      data[i] = clampByte(r)
      data[i + 1] = clampByte(g)
      data[i + 2] = clampByte(b)
    }
  }

  // Step 3: Background Blur (portrait radial bokeh outside focusPoint oval)
  if (bgBlur > 0) {
    const snap = new Uint8ClampedArray(data)
    const rad = Math.max(2, Math.min(7, Math.round(2 + (bgBlur / 100) * 5)))
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const d = Math.hypot((x - fx) / (faceRx * 1.25), (y - fy) / (faceRy * 1.35))
        const mask = Math.max(0, Math.min(1, (d - 0.72) / 0.7))
        if (mask <= 0.02) continue
        let sr = 0; let sg = 0; let sb = 0; let count = 0
        const y0 = Math.max(0, y - rad); const y1 = Math.min(h - 1, y + rad)
        const x0 = Math.max(0, x - rad); const x1 = Math.min(w - 1, x + rad)
        for (let yy = y0; yy <= y1; yy += 2) {
          for (let xx = x0; xx <= x1; xx += 2) {
            const ni = (yy * w + xx) * 4
            sr += snap[ni]; sg += snap[ni + 1]; sb += snap[ni + 2]; count += 1
          }
        }
        const i = (y * w + x) * 4
        data[i] = clampByte(snap[i] * (1 - mask) + (sr / count) * mask)
        data[i + 1] = clampByte(snap[i + 1] * (1 - mask) + (sg / count) * mask)
        data[i + 2] = clampByte(snap[i + 2] * (1 - mask) + (sb / count) * mask)
      }
    }
  }

  return imageData
}
