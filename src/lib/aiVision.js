/**
 * Real on-device Computer Vision & Image Intelligence Engine.
 * Zero cloud uploads. Every analysis & pixel filter runs locally.
 */

const clampByte = (v) => (v < 0 ? 0 : v > 255 ? 255 : v)

/**
 * Load an image from URL or File into an HTMLImageElement.
 */
export function loadHtmlImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Could not decode image'))
    img.src = src
  })
}

/**
 * Analyze photo quality, exposure, sharpness (Laplacian variance),
 * dominant color palette, and compute an attention/saliency focus map.
 */
export async function analyzeImageAI(sourceUrl, origWidth, origHeight) {
  const img = await loadHtmlImage(sourceUrl)
  const maxSide = 160
  const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight))
  const w = Math.max(16, Math.round(img.naturalWidth * scale))
  const h = Math.max(16, Math.round(img.naturalHeight * scale))

  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(img, 0, 0, w, h)
  const { data } = ctx.getImageData(0, 0, w, h)

  const gray = new Float32Array(w * h)
  const rArr = new Float32Array(w * h)
  const gArr = new Float32Array(w * h)
  const bArr = new Float32Array(w * h)
  let sumL = 0
  let sumL2 = 0
  let sumR = 0
  let sumG = 0
  let sumB = 0
  const histogram = new Uint32Array(256)

  // Quantized color buckets for fast dominant palette extraction
  const buckets = new Map()

  for (let i = 0; i < w * h; i += 1) {
    const idx = i * 4
    const r = data[idx]
    const g = data[idx + 1]
    const b = data[idx + 2]
    rArr[i] = r
    gArr[i] = g
    bArr[i] = b
    const l = 0.299 * r + 0.587 * g + 0.114 * b
    gray[i] = l
    sumL += l
    sumL2 += l * l
    sumR += r
    sumG += g
    sumB += b
    histogram[Math.min(255, Math.round(l))] += 1

    const qr = Math.round(r / 32) * 32
    const qg = Math.round(g / 32) * 32
    const qb = Math.round(b / 32) * 32
    const key = `${Math.min(255, qr)},${Math.min(255, qg)},${Math.min(255, qb)}`
    buckets.set(key, (buckets.get(key) || 0) + 1)
  }

  const totalPixels = w * h
  const meanL = sumL / totalPixels
  const stdL = Math.sqrt(Math.max(0, sumL2 / totalPixels - meanL * meanL))

  // Compute percentile low/high for auto-levels suggestion
  let cum = 0
  let pLow = 0
  let pHigh = 255
  for (let i = 0; i < 256; i += 1) {
    cum += histogram[i]
    if (cum <= totalPixels * 0.02) pLow = i
    if (cum <= totalPixels * 0.98) pHigh = i
  }

  // Sharpness via Laplacian variance + Saliency map (Sobel edge + skin + center prior)
  let lapSum = 0
  let lapSum2 = 0
  let lapCount = 0

  const saliency = new Float32Array(w * h)
  let maxSal = 0.001
  const meanR = sumR / totalPixels
  const meanG = sumG / totalPixels
  const meanB = sumB / totalPixels

  for (let y = 1; y < h - 1; y += 1) {
    for (let x = 1; x < w - 1; x += 1) {
      const i = y * w + x
      const lap = -4 * gray[i] + gray[i - 1] + gray[i + 1] + gray[i - w] + gray[i + w]
      lapSum += lap
      lapSum2 += lap * lap
      lapCount += 1

      // Edge magnitude (Sobel approximation)
      const gx = (gray[i - w + 1] + 2 * gray[i + 1] + gray[i + w + 1]) - (gray[i - w - 1] + 2 * gray[i - 1] + gray[i + w - 1])
      const gy = (gray[i + w - 1] + 2 * gray[i + w] + gray[i + w + 1]) - (gray[i - w - 1] + 2 * gray[i - w] + gray[i - w + 1])
      const edge = Math.min(1, Math.sqrt(gx * gx + gy * gy) / 260)

      // Color contrast vs global mean
      const dr = rArr[i] - meanR
      const dg = gArr[i] - meanG
      const db = bArr[i] - meanB
      const colorContrast = Math.min(1, Math.sqrt(dr * dr + dg * dg + db * db) / 140)

      // Skin-tone likelihood (helps protect faces in Smart Crop)
      const r = rArr[i]
      const g = gArr[i]
      const b = bArr[i]
      const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b
      const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b
      const isSkin = cb >= 77 && cb <= 127 && cr >= 133 && cr <= 173 && r > 60 ? 1 : 0

      // Gentle upper-center portrait bias
      const nx = (x / w - 0.5) * 2
      const ny = (y / h - 0.42) * 2
      const centerBias = Math.exp(-(nx * nx * 0.75 + ny * ny * 0.9))

      const score = (edge * 0.44 + colorContrast * 0.24 + isSkin * 0.42) * (0.55 + 0.45 * centerBias)
      saliency[i] = score
      if (score > maxSal) maxSal = score
    }
  }

  // Normalize saliency & find weighted focus centroid
  let weightSum = 0
  let cx = 0
  let cy = 0
  const normSaliency = []
  const gridW = 24
  const gridH = Math.max(12, Math.round((h / w) * gridW))
  const grid = new Float32Array(gridW * gridH)
  const counts = new Uint16Array(gridW * gridH)

  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const i = y * w + x
      const v = saliency[i] / maxSal
      if (v > 0.32) {
        const weight = v * v
        cx += (x / w) * weight
        cy += (y / h) * weight
        weightSum += weight
      }
      const gx = Math.min(gridW - 1, Math.floor((x / w) * gridW))
      const gy = Math.min(gridH - 1, Math.floor((y / h) * gridH))
      grid[gy * gridW + gx] += v
      counts[gy * gridW + gx] += 1
    }
  }

  for (let i = 0; i < grid.length; i += 1) {
    normSaliency.push(counts[i] ? grid[i] / counts[i] : 0)
  }

  const focusX = weightSum > 0 ? Math.min(0.88, Math.max(0.12, cx / weightSum)) : 0.5
  const focusY = weightSum > 0 ? Math.min(0.86, Math.max(0.14, cy / weightSum)) : 0.45

  const lapMean = lapSum / Math.max(1, lapCount)
  const lapVar = Math.max(0, lapSum2 / Math.max(1, lapCount) - lapMean * lapMean)
  const sharpnessScore = Math.min(100, Math.round(Math.log10(1 + lapVar) * 32))
  const exposureScore = Math.max(0, Math.min(100, Math.round(100 - Math.abs(meanL - 128) * 0.95)))
  const contrastScore = Math.min(100, Math.round((stdL / 64) * 100))
  const megapixels = ((origWidth || img.naturalWidth) * (origHeight || img.naturalHeight)) / 1_000_000
  const resolutionScore = Math.min(100, Math.round(Math.min(1, megapixels / 2.2) * 100))
  const qualityScore = Math.round(sharpnessScore * 0.34 + exposureScore * 0.28 + contrastScore * 0.2 + resolutionScore * 0.18)

  // Palette extraction (top 5 distinct colors)
  const sortedBuckets = Array.from(buckets.entries()).sort((a, b) => b[1] - a[1])
  const palette = []
  for (const [key] of sortedBuckets) {
    const [r, g, b] = key.split(',').map(Number)
    const tooClose = palette.some((p) => {
      const dr = p.r - r
      const dg = p.g - g
      const db = p.b - b
      return Math.sqrt(dr * dr + dg * dg + db * db) < 52
    })
    if (!tooClose) {
      const hex = `#${[r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('')}`
      palette.push({ r, g, b, hex })
    }
    if (palette.length >= 5) break
  }

  // Actionable Auto-Enhance recommendations
  const suggestedBrightness = Math.max(82, Math.min(132, Math.round(100 + (126 - meanL) * 0.35)))
  const dynamicSpan = Math.max(60, pHigh - pLow)
  const suggestedContrast = Math.max(95, Math.min(130, Math.round(100 + (225 - dynamicSpan) * 0.16)))
  const suggestedSaturation = stdL < 42 ? 116 : 108
  const suggestedSharpen = sharpnessScore < 65 ? 65 : 35
  const suggestedDenoise = sharpnessScore > 82 ? 18 : 10

  // Smart suggestions for UI
  const suggestions = []
  if (meanL < 96) suggestions.push({ id: 'fix-light', label: 'Boost Exposure', detail: 'Image looks slightly dark', action: 'enhance' })
  if (meanL > 182) suggestions.push({ id: 'fix-bright', label: 'Balance Highlights', detail: 'Slightly overexposed', action: 'enhance' })
  if (sharpnessScore < 58) suggestions.push({ id: 'sharpen', label: 'AI Sharpen', detail: 'Edge detail looks soft', action: 'enhance' })
  if (megapixels > 3) suggestions.push({ id: 'compress', label: 'Shrink for Web', detail: `${megapixels.toFixed(1)} MP → WebP`, action: 'compress' })
  const ratio = (origWidth || img.naturalWidth) / Math.max(1, origHeight || img.naturalHeight)
  if (ratio >= 0.65 && ratio <= 0.92) suggestions.push({ id: 'passport', label: 'Ready for Passport', detail: 'Great portrait ratio', action: 'exam' })

  return {
    qualityScore,
    sharpnessScore,
    exposureScore,
    contrastScore,
    resolutionScore,
    megapixels,
    meanL: Math.round(meanL),
    meanRGB: [Math.round(meanR), Math.round(meanG), Math.round(meanB)],
    focusPoint: { x: focusX, y: focusY },
    saliencyGrid: { w: gridW, h: gridH, data: normSaliency },
    palette: palette.map((p) => p.hex),
    autoEnhance: {
      brightness: suggestedBrightness,
      contrast: suggestedContrast,
      saturation: suggestedSaturation,
      sharpen: suggestedSharpen,
      denoise: suggestedDenoise,
    },
    suggestions: suggestions.slice(0, 3),
  }
}

/**
 * Compute optimal Smart Crop rectangle centered around the AI focus point.
 * Returns normalized coordinates { x, y, w, h } in [0..1].
 */
export function computeSmartCropRect(imgWidth, imgHeight, targetRatio, focusPoint = { x: 0.5, y: 0.45 }) {
  if (!targetRatio || !imgWidth || !imgHeight) {
    return { x: 0, y: 0, w: 1, h: 1 }
  }
  const srcRatio = imgWidth / imgHeight
  if (Math.abs(srcRatio - targetRatio) < 0.01) {
    return { x: 0, y: 0, w: 1, h: 1 }
  }

  let cropW = 1
  let cropH = 1
  if (srcRatio > targetRatio) {
    cropW = targetRatio / srcRatio
  } else {
    cropH = srcRatio / targetRatio
  }

  let x = focusPoint.x - cropW / 2
  let y = focusPoint.y - cropH / 2
  x = Math.max(0, Math.min(1 - cropW, x))
  y = Math.max(0, Math.min(1 - cropH, y))

  return { x, y, w: cropW, h: cropH }
}

/**
 * Fast real-time Unsharp Mask sharpening on an ImageData buffer.
 */
export function applyUnsharpMask(imageData, amount = 0) {
  if (!amount || amount <= 0) return imageData
  const strength = amount / 100 // 0..1
  const { width: w, height: h, data } = imageData
  const copy = new Uint8ClampedArray(data)

  for (let y = 1; y < h - 1; y += 1) {
    for (let x = 1; x < w - 1; x += 1) {
      const i = (y * w + x) * 4
      for (let c = 0; c < 3; c += 1) {
        const center = copy[i + c]
        const blur = (
          copy[i - 4 + c] +
          copy[i + 4 + c] +
          copy[i - w * 4 + c] +
          copy[i + w * 4 + c] +
          center * 2
        ) / 6
        const sharp = center + (center - blur) * (strength * 1.9)
        data[i + c] = clampByte(sharp)
      }
    }
  }
  return imageData
}

/**
 * Edge-preserving lightweight smoothing/denoise pass.
 */
export function applySmartDenoise(imageData, amount = 0) {
  if (!amount || amount <= 0) return imageData
  const blend = Math.min(0.65, amount / 120)
  const threshold = 24 + amount * 0.35
  const { width: w, height: h, data } = imageData
  const copy = new Uint8ClampedArray(data)

  for (let y = 1; y < h - 1; y += 1) {
    for (let x = 1; x < w - 1; x += 1) {
      const i = (y * w + x) * 4
      for (let c = 0; c < 3; c += 1) {
        const center = copy[i + c]
        let sum = center
        let count = 1
        const neighbors = [i - 4 + c, i + 4 + c, i - w * 4 + c, i + w * 4 + c]
        for (const ni of neighbors) {
          const val = copy[ni]
          if (Math.abs(val - center) < threshold) {
            sum += val
            count += 1
          }
        }
        const smoothed = sum / count
        data[i + c] = clampByte(center * (1 - blend) + smoothed * blend)
      }
    }
  }
  return imageData
}

/**
 * Signature Ink Enhancer: removes paper shadows and keeps dark ink razor-sharp on pure white.
 */
export function applySignatureCleaner(imageData) {
  const { data } = imageData
  let sum = 0
  const count = data.length / 4
  for (let i = 0; i < data.length; i += 4) {
    sum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]
  }
  const avg = sum / Math.max(1, count)
  const whitePoint = Math.max(115, avg * 0.88)
  const blackPoint = Math.max(20, whitePoint - 85)

  for (let i = 0; i < data.length; i += 4) {
    const l = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]
    if (l >= whitePoint) {
      data[i] = 255
      data[i + 1] = 255
      data[i + 2] = 255
    } else if (l <= blackPoint) {
      data[i] = 16
      data[i + 1] = 24
      data[i + 2] = 64
    } else {
      const t = (l - blackPoint) / (whitePoint - blackPoint)
      const val = Math.round(16 + t * 239)
      data[i] = val
      data[i + 1] = Math.min(255, val + 6)
      data[i + 2] = Math.min(255, val + 20)
    }
  }
  return imageData
}

/**
 * Composite an AI-extracted mask onto a chosen backdrop (transparent, solid, gradient, or blurred portrait bokeh).
 */
export async function compositeCutout({
  originalUrl,
  maskData,
  maskWidth,
  maskHeight,
  outWidth,
  outHeight,
  backdrop = 'transparent',
  customColor = '#ffffff',
  customBgUrl = '',
  edgeThreshold = 0.35,
  edgeFeather = 0.18,
  bokehBlur = 14,
}) {
  const img = await loadHtmlImage(originalUrl)
  const canvas = document.createElement('canvas')
  canvas.width = outWidth
  canvas.height = outHeight
  const ctx = canvas.getContext('2d')

  // 1. Draw backdrop layer
  if (backdrop === 'image' && customBgUrl) {
    try {
      const bgImg = await loadHtmlImage(customBgUrl)
      // Cover fit custom background image
      const srcRatio = bgImg.naturalWidth / Math.max(1, bgImg.naturalHeight)
      const dstRatio = outWidth / Math.max(1, outHeight)
      let sw = bgImg.naturalWidth
      let sh = bgImg.naturalHeight
      let sx = 0
      let sy = 0
      if (srcRatio > dstRatio) {
        sw = Math.round(bgImg.naturalHeight * dstRatio)
        sx = Math.round((bgImg.naturalWidth - sw) / 2)
      } else {
        sh = Math.round(bgImg.naturalWidth / dstRatio)
        sy = Math.round((bgImg.naturalHeight - sh) / 2)
      }
      ctx.drawImage(bgImg, sx, sy, sw, sh, 0, 0, outWidth, outHeight)
    } catch {
      ctx.fillStyle = customColor || '#ffffff'
      ctx.fillRect(0, 0, outWidth, outHeight)
    }
  } else if (backdrop === 'bokeh') {
    ctx.save()
    ctx.filter = `blur(${bokehBlur}px) saturate(1.12)`
    const pad = bokehBlur * 2
    ctx.drawImage(img, -pad, -pad, outWidth + pad * 2, outHeight + pad * 2)
    ctx.restore()
  } else if (backdrop === 'aurora') {
    const grad = ctx.createLinearGradient(0, 0, outWidth, outHeight)
    grad.addColorStop(0, '#0f172a')
    grad.addColorStop(0.48, '#1e3a8a')
    grad.addColorStop(1, '#06b6d4')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, outWidth, outHeight)
  } else if (backdrop === 'sunset') {
    const grad = ctx.createLinearGradient(0, 0, outWidth, outHeight)
    grad.addColorStop(0, '#fde68a')
    grad.addColorStop(0.55, '#fca5a5')
    grad.addColorStop(1, '#f472b6')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, outWidth, outHeight)
  } else if (backdrop !== 'transparent') {
    ctx.fillStyle = customColor || backdrop
    ctx.fillRect(0, 0, outWidth, outHeight)
  }

  // 2. Build feathered foreground cutout canvas
  const fgCanvas = document.createElement('canvas')
  fgCanvas.width = outWidth
  fgCanvas.height = outHeight
  const fgCtx = fgCanvas.getContext('2d')
  fgCtx.drawImage(img, 0, 0, outWidth, outHeight)
  const fgPixels = fgCtx.getImageData(0, 0, outWidth, outHeight)

  // Scale mask to output size via offscreen temp canvas for smooth interpolation
  const maskCanvas = document.createElement('canvas')
  maskCanvas.width = maskWidth
  maskCanvas.height = maskHeight
  const mCtx = maskCanvas.getContext('2d')
  const mImg = mCtx.createImageData(maskWidth, maskHeight)
  for (let i = 0; i < maskData.length; i += 1) {
    const v = maskData[i]
    mImg.data[i * 4] = v
    mImg.data[i * 4 + 1] = v
    mImg.data[i * 4 + 2] = v
    mImg.data[i * 4 + 3] = 255
  }
  mCtx.putImageData(mImg, 0, 0)

  const scaledMaskCanvas = document.createElement('canvas')
  scaledMaskCanvas.width = outWidth
  scaledMaskCanvas.height = outHeight
  const smCtx = scaledMaskCanvas.getContext('2d')
  smCtx.imageSmoothingEnabled = true
  smCtx.imageSmoothingQuality = 'high'
  smCtx.drawImage(maskCanvas, 0, 0, outWidth, outHeight)
  const smData = smCtx.getImageData(0, 0, outWidth, outHeight).data

  const low = Math.max(0, edgeThreshold - edgeFeather) * 255
  const high = Math.min(1, edgeThreshold + edgeFeather) * 255
  const span = Math.max(1, high - low)

  for (let i = 0; i < outWidth * outHeight; i += 1) {
    const mVal = smData[i * 4]
    let alpha
    if (mVal <= low) alpha = 0
    else if (mVal >= high) alpha = 255
    else alpha = Math.round(((mVal - low) / span) * 255)
    fgPixels.data[i * 4 + 3] = alpha
  }

  fgCtx.putImageData(fgPixels, 0, 0)
  ctx.drawImage(fgCanvas, 0, 0)

  const mime = backdrop === 'transparent' ? 'image/png' : 'image/jpeg'
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, mime, 0.94))
  return { blob, mime, width: outWidth, height: outHeight }
}

/**
 * Render crisp built-in sample Signature image as a File (for instant testing).
 */
export function createSampleSignatureFile() {
  return new Promise((resolve) => {
    const canvas = document.createElement('canvas')
    canvas.width = 760
    canvas.height = 280
    const ctx = canvas.getContext('2d')

    // Realistic slightly uneven paper background
    const grad = ctx.createLinearGradient(0, 0, 760, 280)
    grad.addColorStop(0, '#e8e4da')
    grad.addColorStop(0.5, '#f2efe7')
    grad.addColorStop(1, '#d8d3c8')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 760, 280)

    // Subtle paper grain
    ctx.fillStyle = 'rgba(110,100,85,0.06)'
    for (let i = 0; i < 650; i += 1) {
      ctx.fillRect(Math.random() * 760, Math.random() * 280, 2, 2)
    }

    // Natural pen signature strokes
    ctx.strokeStyle = '#1d2b53'
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.lineWidth = 5.5
    ctx.beginPath()
    ctx.moveTo(95, 195)
    ctx.bezierCurveTo(135, 65, 220, 45, 200, 145)
    ctx.bezierCurveTo(185, 205, 115, 185, 165, 140)
    ctx.bezierCurveTo(210, 100, 250, 195, 275, 155)
    ctx.bezierCurveTo(295, 120, 315, 175, 345, 150)
    ctx.bezierCurveTo(385, 120, 410, 75, 400, 160)
    ctx.bezierCurveTo(395, 200, 440, 125, 470, 155)
    ctx.bezierCurveTo(500, 185, 535, 110, 565, 155)
    ctx.bezierCurveTo(590, 185, 625, 130, 665, 138)
    ctx.stroke()

    // Signature underline flourish
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.moveTo(110, 212)
    ctx.quadraticCurveTo(380, 192, 655, 202)
    ctx.stroke()

    canvas.toBlob((blob) => {
      resolve(new File([blob], 'sample-signature.jpg', { type: 'image/jpeg' }))
    }, 'image/jpeg', 0.92)
  })
}
