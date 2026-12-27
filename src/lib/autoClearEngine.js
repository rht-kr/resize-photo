/**
 * High-Level On-Device Computational Photography Engine: "Auto Edit AI · HD Clear".
 * 7 real stacked image processing stages (zero cloud uploads):
 *  1. Adaptive Percentile Auto-Levels (removes haze / washed-out dullness)
 *  2. Retinex-style Shadow Recovery & Highlight Roll-off S-Curve
 *  3. Clamped Gray-World Auto White Balance (fixes yellow/blue color casts)
 *  4. Edge-Preserving Adaptive Denoise (cleans ISO grain without blurring edges)
 *  5. Multi-Scale Unsharp Mask Pyramid (r=3 Local Clarity/Dehaze + r=1 Fine Crisp Edges)
 *  6. Skin-Safe Vibrance Boost (richer colors without orange faces)
 *  7. Mode-Specific Studio Finishing (balanced / hd / portrait / lowlight)
 */

const clampByte = (v) => (v < 0 ? 0 : v > 255 ? 255 : v)

export const AUTO_CLEAR_MODES = [
  { id: 'hd', label: 'HD Clear', desc: 'Max sharpness, dehaze & crisp detail' },
  { id: 'balanced', label: 'Balanced', desc: 'Natural clean DSLR polish' },
  { id: 'portrait', label: 'Portrait', desc: 'Soft skin, sharp eyes & face light' },
  { id: 'lowlight', label: 'Night Fix', desc: 'Deep shadow lift & noise clean' },
]

function isSkin(r, g, b) {
  const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b
  const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b
  return cb >= 76 && cb <= 130 && cr >= 131 && cr <= 178 && r > 50 && g > 28
}

/**
 * Fast quantitative quality snapshot (0..100) for real Before -> After measurement.
 */
export function measurePhotoMetrics(imageData) {
  const { width: w, height: h, data } = imageData
  const stride = Math.max(1, Math.floor((w * h) / 12000))
  let sumL = 0
  let sumL2 = 0
  let count = 0
  let edgeSum = 0
  let edgeCount = 0

  for (let i = 0; i < w * h; i += stride) {
    const p = i * 4
    const l = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2]
    sumL += l
    sumL2 += l * l
    count += 1
  }
  const step = Math.max(1, Math.floor(Math.min(w, h) / 90))
  for (let y = step; y < h - step; y += step) {
    for (let x = step; x < w - step; x += step) {
      const p = (y * w + x) * 4
      const l = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2]
      const pr = (y * w + (x + step)) * 4
      const pd = ((y + step) * w + x) * 4
      const lr = 0.299 * data[pr] + 0.587 * data[pr + 1] + 0.114 * data[pr + 2]
      const ld = 0.299 * data[pd] + 0.587 * data[pd + 1] + 0.114 * data[pd + 2]
      edgeSum += Math.abs(l - lr) + Math.abs(l - ld)
      edgeCount += 1
    }
  }

  const meanL = sumL / Math.max(1, count)
  const stdL = Math.sqrt(Math.max(0, sumL2 / Math.max(1, count) - meanL * meanL))
  const edgeMean = edgeSum / Math.max(1, edgeCount)

  const sharpness = Math.min(100, Math.round(edgeMean * 3.1))
  const exposure = Math.max(0, Math.min(100, Math.round(100 - Math.abs(meanL - 128) * 0.85)))
  const contrast = Math.min(100, Math.round((stdL / 64) * 100))
  const quality = Math.round(sharpness * 0.42 + exposure * 0.3 + contrast * 0.28)
  return { meanL: Math.round(meanL), stdL: Math.round(stdL), sharpness, exposure, contrast, quality }
}

/**
 * Separable fast horizontal/vertical box blur for multi-scale Unsharp Mask pyramid.
 */
function fastBoxBlurRGB(src, w, h, radius) {
  const r = Math.max(1, Math.min(6, Math.round(radius)))
  const tmp = new Float32Array(w * h * 3)
  const dst = new Float32Array(w * h * 3)

  // Horizontal pass
  for (let y = 0; y < h; y += 1) {
    let sr = 0; let sg = 0; let sb = 0
    const row = y * w
    for (let x = -r; x <= r; x += 1) {
      const cx = Math.max(0, Math.min(w - 1, x))
      const p = (row + cx) * 4
      sr += src[p]; sg += src[p + 1]; sb += src[p + 2]
    }
    const win = r * 2 + 1
    for (let x = 0; x < w; x += 1) {
      const ti = (row + x) * 3
      tmp[ti] = sr / win
      tmp[ti + 1] = sg / win
      tmp[ti + 2] = sb / win
      const xOut = Math.max(0, Math.min(w - 1, x - r))
      const xIn = Math.max(0, Math.min(w - 1, x + r + 1))
      const pOut = (row + xOut) * 4
      const pIn = (row + xIn) * 4
      sr += src[pIn] - src[pOut]
      sg += src[pIn + 1] - src[pOut + 1]
      sb += src[pIn + 2] - src[pOut + 2]
    }
  }

  // Vertical pass
  const win = r * 2 + 1
  for (let x = 0; x < w; x += 1) {
    let sr = 0; let sg = 0; let sb = 0
    for (let y = -r; y <= r; y += 1) {
      const cy = Math.max(0, Math.min(h - 1, y))
      const ti = (cy * w + x) * 3
      sr += tmp[ti]; sg += tmp[ti + 1]; sb += tmp[ti + 2]
    }
    for (let y = 0; y < h; y += 1) {
      const di = (y * w + x) * 3
      dst[di] = sr / win
      dst[di + 1] = sg / win
      dst[di + 2] = sb / win
      const yOut = Math.max(0, Math.min(h - 1, y - r))
      const yIn = Math.max(0, Math.min(h - 1, y + r + 1))
      const tOut = (yOut * w + x) * 3
      const tIn = (yIn * w + x) * 3
      sr += tmp[tIn] - tmp[tOut]
      sg += tmp[tIn + 1] - tmp[tOut + 1]
      sb += tmp[tIn + 2] - tmp[tOut + 2]
    }
  }
  return dst
}

/**
 * Run the full 7-stage Auto Edit AI · HD Clear pipeline directly onto imageData.
 * Returns { before, after, mode } metrics for displaying real quality improvement!
 */
export function applyAutoClearAI(imageData, mode = 'hd', focusPoint = { x: 0.5, y: 0.36 }) {
  const { width: w, height: h, data } = imageData
  const before = measurePhotoMetrics(imageData)

  // Mode tuning profiles
  const cfg = {
    balanced: { levelBlend: 0.55, shadowLift: 0.38, wbBlend: 0.45, denoise: 0.25, medSharp: 0.45, fineSharp: 0.85, vib: 0.28, skinSmooth: 0.0, faceLight: 0.0, sCurve: 0.14 },
    hd:       { levelBlend: 0.78, shadowLift: 0.48, wbBlend: 0.55, denoise: 0.30, medSharp: 0.82, fineSharp: 1.45, vib: 0.36, skinSmooth: 0.0, faceLight: 0.16, sCurve: 0.22 },
    portrait: { levelBlend: 0.62, shadowLift: 0.42, wbBlend: 0.50, denoise: 0.36, medSharp: 0.42, fineSharp: 0.92, vib: 0.22, skinSmooth: 0.55, faceLight: 0.42, sCurve: 0.12 },
    lowlight: { levelBlend: 0.82, shadowLift: 0.92, wbBlend: 0.60, denoise: 0.58, medSharp: 0.58, fineSharp: 1.05, vib: 0.30, skinSmooth: 0.0, faceLight: 0.22, sCurve: 0.15 },
  }[mode] || {
    levelBlend: 0.78, shadowLift: 0.48, wbBlend: 0.55, denoise: 0.30, medSharp: 0.82, fineSharp: 1.45, vib: 0.36, skinSmooth: 0.0, faceLight: 0.16, sCurve: 0.22,
  }

  const total = w * h

  // Stage 1: Histogram & Gray-World stats
  const hist = new Uint32Array(256)
  let sumR = 0; let sumG = 0; let sumB = 0
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i]; const g = data[i + 1]; const b = data[i + 2]
    sumR += r; sumG += g; sumB += b
    const l = Math.min(255, Math.round(0.299 * r + 0.587 * g + 0.114 * b))
    hist[l] += 1
  }

  let cum = 0; let pLow = 0; let pHigh = 255
  for (let i = 0; i < 256; i += 1) {
    cum += hist[i]
    if (cum <= total * 0.015) pLow = i
    if (cum <= total * 0.985) pHigh = i
  }
  const span = Math.max(40, pHigh - pLow)
  const shouldStretch = span < 238 || pLow > 8 || pHigh < 246

  // Clamped white balance gains
  const avgR = Math.max(1, sumR / total)
  const avgG = Math.max(1, sumG / total)
  const avgB = Math.max(1, sumB / total)
  const gray = (avgR + avgG + avgB) / 3
  const gR = Math.min(1.24, Math.max(0.82, gray / avgR))
  const gG = Math.min(1.24, Math.max(0.82, gray / avgG))
  const gB = Math.min(1.24, Math.max(0.82, gray / avgB))

  // Extra global brightness lift when image is genuinely dark
  const darkLift = before.meanL < 118 ? Math.min(1.38, 1 + ((118 - before.meanL) / 118) * 0.42) : 1

  const fx = (focusPoint?.x ?? 0.5) * w
  const fy = (focusPoint?.y ?? 0.36) * h
  const faceRx = Math.max(24, w * 0.34)
  const faceRy = Math.max(28, h * 0.38)

  // Stages 1 + 2 + 3 + 6 + 7 (Single blazing-fast tone/color/light pass)
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const i = (y * w + x) * 4
      let r = data[i]; let g = data[i + 1]; let b = data[i + 2]
      const skin = isSkin(r, g, b)

      // Auto White Balance (slightly gentler on skin to preserve natural warmth)
      const wbK = skin ? cfg.wbBlend * 0.55 : cfg.wbBlend
      r *= 1 - wbK + wbK * gR
      g *= 1 - wbK + wbK * gG
      b *= 1 - wbK + wbK * gB

      // Adaptive Auto-Levels (removes fog & washed-out haze!)
      if (shouldStretch) {
        const sr = ((r - pLow) / span) * 255
        const sg = ((g - pLow) / span) * 255
        const sb = ((b - pLow) / span) * 255
        r = r * (1 - cfg.levelBlend) + sr * cfg.levelBlend
        g = g * (1 - cfg.levelBlend) + sg * cfg.levelBlend
        b = b * (1 - cfg.levelBlend) + sb * cfg.levelBlend
      }

      // Dark lift for underexposed images
      if (darkLift > 1.01) {
        r *= darkLift; g *= darkLift; b *= darkLift
      }

      // Retinex-style Shadow Recovery + Highlight Roll-off
      const lum = Math.max(0, Math.min(1, (0.299 * r + 0.587 * g + 0.114 * b) / 255))
      if (lum < 0.56) {
        const lift = Math.pow(1 - lum / 0.56, 1.45) * cfg.shadowLift * 54
        r += lift; g += lift; b += lift
      } else if (lum > 0.8) {
        // Protect bright skies / blown highlights
        const pull = Math.pow((lum - 0.8) / 0.2, 1.3) * 14
        r -= pull; g -= pull; b -= pull
      }

      // Gentle filmic S-curve for rich DSLR micro-depth
      if (cfg.sCurve > 0) {
        const c = 1 + cfg.sCurve
        r = 128 + (r - 128) * c
        g = 128 + (g - 128) * c
        b = 128 + (b - 128) * c
      }

      // Subtle studio face key-light
      if (cfg.faceLight > 0) {
        const d2 = Math.pow((x - fx) / faceRx, 2) + Math.pow((y - fy) / faceRy, 2)
        const fall = Math.exp(-d2 * 1.3)
        const boost = 1 + cfg.faceLight * (fall * 0.22 - (1 - fall) * 0.04)
        r *= boost; g *= boost; b *= boost
      }

      // Skin-safe Vibrance boost (rich skies & colors, natural faces)
      const avg = (r + g + b) / 3
      const sat = (Math.max(r, g, b) - Math.min(r, g, b)) / 255
      const vibAmt = (skin ? cfg.vib * 0.4 : cfg.vib) * (1 - sat * 0.78)
      r += (r - avg) * vibAmt
      g += (g - avg) * vibAmt
      b += (b - avg) * vibAmt

      data[i] = clampByte(r)
      data[i + 1] = clampByte(g)
      data[i + 2] = clampByte(b)
    }
  }

  // Stage 4: Fast Edge-Preserving Denoise (cleans flat noise + optional Portrait skin smooth)
  const snap1 = new Uint8ClampedArray(data)
  if (cfg.denoise > 0 || cfg.skinSmooth > 0) {
    const offsets = [-4, 4, -w * 4, w * 4]
    const thresh = 22
    for (let y = 1; y < h - 1; y += 1) {
      for (let x = 1; x < w - 1; x += 1) {
        const i = (y * w + x) * 4
        const r = snap1[i]; const g = snap1[i + 1]; const b = snap1[i + 2]
        const skin = isSkin(r, g, b)
        const blend = skin && cfg.skinSmooth > 0 ? Math.max(cfg.denoise, cfg.skinSmooth) : cfg.denoise
        if (blend <= 0) continue

        let sr = r; let sg = g; let sb = b; let cnt = 1
        for (const off of offsets) {
          const ni = i + off
          if ((Math.abs(snap1[ni] - r) + Math.abs(snap1[ni + 1] - g) + Math.abs(snap1[ni + 2] - b)) / 3 < thresh) {
            sr += snap1[ni]; sg += snap1[ni + 1]; sb += snap1[ni + 2]; cnt += 1
          }
        }
        data[i] = clampByte(r * (1 - blend) + (sr / cnt) * blend)
        data[i + 1] = clampByte(g * (1 - blend) + (sg / cnt) * blend)
        data[i + 2] = clampByte(b * (1 - blend) + (sb / cnt) * blend)
      }
    }
  }

  // Stage 5: Multi-Scale Sharpness & Dehaze Pyramid (r=3 Local Clarity + r=1 Fine Detail)
  const baseForSharp = new Uint8ClampedArray(data)
  const blurFine = fastBoxBlurRGB(baseForSharp, w, h, 1)
  const blurMed = fastBoxBlurRGB(baseForSharp, w, h, 3)

  for (let i = 0; i < total; i += 1) {
    const p = i * 4
    const t = i * 3
    const skin = isSkin(baseForSharp[p], baseForSharp[p + 1], baseForSharp[p + 2])
    // Keep portrait skin smooth while eyes/hair/edges stay razor sharp!
    const fineFactor = skin && cfg.skinSmooth > 0 ? cfg.fineSharp * 0.45 : cfg.fineSharp
    const medFactor = skin && cfg.skinSmooth > 0 ? cfg.medSharp * 0.35 : cfg.medSharp

    for (let c = 0; c < 3; c += 1) {
      const orig = baseForSharp[p + c]
      const dFine = orig - blurFine[t + c]
      const dMed = orig - blurMed[t + c]
      // Noise coring threshold avoids boosting tiny flat-area grain
      const fineCoring = Math.abs(dFine) < 2.2 ? 0 : dFine
      data[p + c] = clampByte(orig + fineCoring * fineFactor + dMed * medFactor)
    }
  }

  const after = measurePhotoMetrics(imageData)
  return { mode, before, after }
}
