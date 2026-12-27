import { applyAdvancedEffectData } from './advancedEffects.js'
import { applyAutoClearAI } from './autoClearEngine.js'
import { applySignatureCleaner, applySmartDenoise, applyUnsharpMask } from './aiVision.js'
import {
  applyAutoWhiteBalance,
  applyClarityAndTexture,
  applyFaceBeautify,
  applyFaceBlur,
  applyFaceLighting,
  applyFilmGrain,
  applyOldPhotoRestore,
  applyProAdjustments,
  applyRedEyeRemoval,
  applyShadowRemover,
  applySkinRetouch,
  applyTeethWhitening,
  applyWarmColorize,
} from './aiMagic.js'

/**
 * Progressive high-quality canvas resampler with optional smart crop rect,
 * pixel-level sharpen/denoise, signature ink cleaner, exam name/date stamp,
 * and binary-search target KB optimization.
 */
function drawProgressive(targetCtx, source, sx, sy, sw, sh, dx, dy, dw, dh) {
  let curW = Math.max(1, Math.round(sw))
  let curH = Math.max(1, Math.round(sh))

  // Use multi-step halving when downscaling significantly for crisp edges
  if (curW > dw * 2 || curH > dh * 2) {
    const temp = document.createElement('canvas')
    temp.width = curW
    temp.height = curH
    const tCtx = temp.getContext('2d')
    tCtx.imageSmoothingEnabled = true
    tCtx.imageSmoothingQuality = 'high'
    tCtx.drawImage(source, sx, sy, sw, sh, 0, 0, curW, curH)

    while (curW * 0.5 > dw && curH * 0.5 > dh) {
      const nextW = Math.max(dw, Math.round(curW * 0.5))
      const nextH = Math.max(dh, Math.round(curH * 0.5))
      const step = document.createElement('canvas')
      step.width = nextW
      step.height = nextH
      const sCtx = step.getContext('2d')
      sCtx.imageSmoothingEnabled = true
      sCtx.imageSmoothingQuality = 'high'
      sCtx.drawImage(temp, 0, 0, curW, curH, 0, 0, nextW, nextH)
      temp.width = nextW
      temp.height = nextH
      tCtx.drawImage(step, 0, 0)
      curW = nextW
      curH = nextH
    }
    targetCtx.imageSmoothingEnabled = true
    targetCtx.imageSmoothingQuality = 'high'
    targetCtx.drawImage(temp, 0, 0, curW, curH, dx, dy, dw, dh)
  } else {
    targetCtx.imageSmoothingEnabled = true
    targetCtx.imageSmoothingQuality = 'high'
    targetCtx.drawImage(source, sx, sy, sw, sh, dx, dy, dw, dh)
  }
}

export async function processStudioImage({
  file,
  sourceUrl,
  width,
  height,
  mime = 'image/jpeg',
  quality = 0.88,
  targetBytes = 0,
  rotation = 0,
  fineAngle = 0,
  flipH = false,
  flipV = false,
  cropRect = null, // { x, y, w, h } normalized 0..1
  cropRatio = 0,
  filter = 'none',
  artEffect = 'none',
  artIntensity = 75,
  autoClearMode = '', // '' | 'hd' | 'balanced' | 'portrait' | 'lowlight'
  exposure = 0,
  highlights = 0,
  shadows = 0,
  whites = 0,
  blacks = 0,
  temperature = 0,
  tint = 0,
  vibrance = 0,
  clarity = 0,
  texture = 0,
  fade = 0,
  opacity = 100,
  vignette = 0,
  grain = 0,
  sharpen = 0,
  denoise = 0,
  beautify = 0,
  skinRetouch = 0,
  teethWhiten = 0,
  redEye = 0,
  faceBlur = 0,
  faceLighting = 0,
  shadowRemove = 0,
  focusPoint = { x: 0.5, y: 0.36 },
  restore = 0,
  colorize = 0,
  autoWB = 0,
  signatureMode = false,
  photoText = '',
  photoTextPos = 'bottom',
  photoTextColor = '#ffffff',
  photoTextSize = 36,
  photoTextFont = '"Plus Jakarta Sans", "Inter", sans-serif',
  photoTextBg = true,
  watermarkTiled = false,
  watermarkOpacity = 0.3,
  sticker = null, // { glyph, isBadge, bg }
  stickerPos = 'tr',
  stickerSize = 64,
  stickerOpacity = 1,
  logoImg = null,
  logoOpacity = 0.85,
  logoScale = 0.18,
  logoCorner = 'br',
  borderWidth = 0,
  borderColor = '#ffffff',
  dropShadow = 0,
  stampEnabled = false,
  stampName = '',
  stampDate = '',
  layout = 'single',
}) {
  const ownedUrl = !sourceUrl && file ? URL.createObjectURL(file) : null
  const url = sourceUrl || ownedUrl
  const img = new Image()
  img.crossOrigin = 'anonymous'
  img.src = url

  try {
    await new Promise((resolve, reject) => {
      img.onload = resolve
      img.onerror = () => reject(new Error('Could not read this image file.'))
    })
  } finally {
    if (ownedUrl) URL.revokeObjectURL(ownedUrl)
  }

  // Handle Print Sheets (4x6 or A4)
  if (layout === '4x6' || layout === 'a4') {
    const canvas = document.createElement('canvas')
    canvas.width = layout === 'a4' ? 2480 : 1200
    canvas.height = layout === 'a4' ? 3508 : 1800
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    const photoW = 413
    const photoH = 531
    const gapX = layout === 'a4' ? 34 : 36
    const gapY = 30
    const cols = layout === 'a4' ? 5 : 2
    const rows = layout === 'a4' ? 6 : 3
    const left = Math.round((canvas.width - cols * photoW - (cols - 1) * gapX) / 2)
    const top = Math.round((canvas.height - rows * photoH - (rows - 1) * gapY) / 2)

    // Render one stamp-ready passport tile first
    const tile = await processStudioImage({
      file,
      sourceUrl: url,
      width: photoW,
      height: photoH,
      mime: 'image/png',
      quality: 1,
      targetBytes: 0,
      rotation,
      flipH,
      flipV,
      cropRect,
      cropRatio: photoW / photoH,
      filter,
      sharpen,
      denoise,
      signatureMode: false,
      stampEnabled,
      stampName,
      stampDate,
      layout: 'single',
    })
    const tileBitmap = await createImageBitmap(tile.blob)

    ctx.strokeStyle = '#cbd5e1'
    ctx.lineWidth = 2
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const x = left + c * (photoW + gapX)
        const y = top + r * (photoH + gapY)
        ctx.drawImage(tileBitmap, x, y, photoW, photoH)
        ctx.strokeRect(x, y, photoW, photoH)
      }
    }
    tileBitmap.close()

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, mime, Math.max(0.5, quality)))
    if (!blob) throw new Error('Could not generate print sheet.')
    return { blob, width: canvas.width, height: canvas.height }
  }

  let outputWidth = Math.max(1, Math.round(width || img.naturalWidth))
  let outputHeight = Math.max(1, Math.round(height || img.naturalHeight))

  const normalizedRot = ((rotation % 360) + 360) % 360
  const swapped = normalizedRot === 90 || normalizedRot === 270

  // Determine crop rectangle in source pixel coordinates
  let sx = 0
  let sy = 0
  let sw = img.naturalWidth
  let sh = img.naturalHeight

  if (cropRect && cropRect.w > 0 && cropRect.h > 0) {
    sx = Math.round(cropRect.x * img.naturalWidth)
    sy = Math.round(cropRect.y * img.naturalHeight)
    sw = Math.max(1, Math.round(cropRect.w * img.naturalWidth))
    sh = Math.max(1, Math.round(cropRect.h * img.naturalHeight))
  } else if (cropRatio) {
    const srcRatio = img.naturalWidth / img.naturalHeight
    if (srcRatio > cropRatio) {
      sw = Math.round(img.naturalHeight * cropRatio)
      sx = Math.round((img.naturalWidth - sw) / 2)
    } else {
      sh = Math.round(img.naturalWidth / cropRatio)
      sy = Math.round((img.naturalHeight - sh) / 2)
    }
  }

  for (let attempt = 0; attempt < 16; attempt += 1) {
    const canvas = document.createElement('canvas')
    canvas.width = outputWidth
    canvas.height = outputHeight
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) throw new Error('Canvas unavailable.')

    if (mime === 'image/jpeg') {
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, outputWidth, outputHeight)
    }

    const stampHeight = stampEnabled && (stampName.trim() || stampDate.trim())
      ? Math.max(26, Math.round(outputHeight * 0.14))
      : 0
    const drawH = Math.max(1, outputHeight - stampHeight)
    const vW = swapped ? drawH : outputWidth
    const vH = swapped ? outputWidth : drawH

    ctx.save()
    ctx.globalAlpha = Math.max(0.05, Math.min(1, Number(opacity ?? 100) / 100))
    ctx.filter = filter || 'none'
    ctx.translate(outputWidth / 2, drawH / 2)
    const totalRad = ((normalizedRot + fineAngle) * Math.PI) / 180
    ctx.rotate(totalRad)
    const straightenZoom = fineAngle ? 1 + Math.abs(fineAngle) * 0.012 : 1
    ctx.scale((flipH ? -1 : 1) * straightenZoom, (flipV ? -1 : 1) * straightenZoom)
    drawProgressive(ctx, img, sx, sy, sw, sh, -vW / 2, -vH / 2, vW, vH)
    ctx.restore()

    // Pixel-level AI & Pro Lightroom Tone/Color enhancements (only if needed)
    const hasPro = exposure || highlights || shadows || whites || blacks || temperature || tint || vibrance || fade || clarity || texture
    let autoClearReport = null
    const hasArt = artEffect && artEffect !== 'none' && artIntensity > 0
    if (signatureMode || autoClearMode || hasPro || hasArt || denoise > 0 || sharpen > 0 || beautify > 0 || skinRetouch > 0 || teethWhiten > 0 || redEye > 0 || faceBlur > 0 || faceLighting > 0 || shadowRemove > 0 || grain > 0 || restore > 0 || colorize > 0 || autoWB > 0) {
      const imageData = ctx.getImageData(0, 0, outputWidth, drawH)
      if (signatureMode) {
        applySignatureCleaner(imageData)
      } else {
        if (autoClearMode) {
          autoClearReport = applyAutoClearAI(imageData, autoClearMode, focusPoint)
        }
        if (restore > 0) applyOldPhotoRestore(imageData, restore)
        if (hasPro) {
          applyProAdjustments(imageData, { exposure, highlights, shadows, whites, blacks, temperature, tint, vibrance, fade })
        }
        if (shadowRemove > 0) applyShadowRemover(imageData, shadowRemove)
        if (autoWB > 0) applyAutoWhiteBalance(imageData, autoWB)
        if (colorize > 0) applyWarmColorize(imageData, colorize)
        if (faceLighting > 0) applyFaceLighting(imageData, faceLighting, focusPoint)
        if (redEye > 0) applyRedEyeRemoval(imageData, redEye)
        if (teethWhiten > 0) applyTeethWhitening(imageData, teethWhiten)
        if (skinRetouch > 0) applySkinRetouch(imageData, skinRetouch)
        if (beautify > 0) applyFaceBeautify(imageData, beautify)
        if (denoise > 0) applySmartDenoise(imageData, denoise)
        if (clarity !== 0 || texture !== 0) applyClarityAndTexture(imageData, clarity, texture)
        if (sharpen > 0) applyUnsharpMask(imageData, sharpen)
        if (hasArt) applyAdvancedEffectData(imageData, artEffect, artIntensity)
        if (grain > 0) applyFilmGrain(imageData, grain)
        if (faceBlur > 0) applyFaceBlur(imageData, faceBlur, focusPoint)
      }
      ctx.putImageData(imageData, 0, 0)
    }

    // Soft edge vignette effect
    if (vignette > 0) {
      const vg = ctx.createRadialGradient(
        outputWidth / 2, drawH / 2, Math.min(outputWidth, drawH) * 0.28,
        outputWidth / 2, drawH / 2, Math.max(outputWidth, drawH) * 0.74
      )
      vg.addColorStop(0, 'rgba(0,0,0,0)')
      vg.addColorStop(1, `rgba(0,0,0,${Math.min(0.82, vignette / 100)})`)
      ctx.fillStyle = vg
      ctx.fillRect(0, 0, outputWidth, drawH)
    }

    // Optional Tiled Diagonal Watermark OR Single Photo Text Caption
    if ((photoText || '').trim() && !stampHeight) {
      const txt = photoText.trim()
      if (watermarkTiled) {
        const fSize = Math.max(14, Math.round((Math.min(outputWidth, drawH) / 720) * (photoTextSize || 32)))
        ctx.save()
        ctx.font = `700 ${fSize}px ${photoTextFont}`
        ctx.fillStyle = photoTextColor || '#ffffff'
        ctx.globalAlpha = Math.max(0.08, Math.min(0.85, watermarkOpacity))
        ctx.translate(outputWidth / 2, drawH / 2)
        ctx.rotate((-24 * Math.PI) / 180)
        const stepX = Math.max(120, ctx.measureText(txt).width + fSize * 2.5)
        const stepY = fSize * 3.8
        const diag = Math.hypot(outputWidth, drawH)
        for (let y = -diag; y < diag; y += stepY) {
          for (let x = -diag; x < diag; x += stepX) {
            ctx.fillText(txt, x, y)
          }
        }
        ctx.restore()
      } else {
        const fSize = Math.max(12, Math.round((Math.min(outputWidth, drawH) / 720) * (photoTextSize || 36)))
        ctx.save()
        ctx.font = `700 ${fSize}px ${photoTextFont}`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        const m = ctx.measureText(txt)
        const boxW = Math.min(outputWidth - 20, m.width + fSize * 1.1)
        const boxH = fSize * 1.7
        const cx = outputWidth / 2
        let cy = drawH - boxH * 0.85 - 10
        if (photoTextPos === 'top') cy = boxH * 0.85 + 10
        else if (photoTextPos === 'center') cy = drawH / 2
        if (photoTextBg) {
          ctx.fillStyle = 'rgba(8, 10, 16, 0.72)'
          ctx.beginPath()
          ctx.roundRect(cx - boxW / 2, cy - boxH / 2, boxW, boxH, Math.min(12, boxH / 3))
          ctx.fill()
        } else {
          ctx.shadowColor = 'rgba(0,0,0,0.75)'
          ctx.shadowBlur = Math.max(4, fSize * 0.25)
        }
        ctx.fillStyle = photoTextColor || '#ffffff'
        ctx.fillText(txt, cx, cy, outputWidth - 28)
        ctx.restore()
      }
    }

    // Optional Sticker / Badge Overlay
    if (sticker && sticker.glyph && !stampHeight) {
      const sPx = Math.max(24, Math.round((Math.min(outputWidth, drawH) / 720) * (stickerSize || 64)))
      const pad = Math.max(14, Math.min(outputWidth, drawH) * 0.04)
      let sx = pad + sPx * 0.5
      let sy = pad + sPx * 0.5
      if (stickerPos === 'tr') { sx = outputWidth - pad - sPx * 0.5; sy = pad + sPx * 0.5 }
      else if (stickerPos === 'bl') { sx = pad + sPx * 0.5; sy = drawH - pad - sPx * 0.5 }
      else if (stickerPos === 'br') { sx = outputWidth - pad - sPx * 0.5; sy = drawH - pad - sPx * 0.5 }
      else if (stickerPos === 'center') { sx = outputWidth / 2; sy = drawH / 2 }
      ctx.save()
      ctx.globalAlpha = Math.max(0.15, Math.min(1, stickerOpacity))
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      if (sticker.isBadge) {
        const bw = sPx * 1.45
        const bh = sPx * 0.72
        const drawX = Math.max(bw / 2 + 8, Math.min(outputWidth - bw / 2 - 8, sx))
        ctx.fillStyle = sticker.bg || '#ef4444'
        ctx.beginPath()
        ctx.roundRect(drawX - bw / 2, sy - bh / 2, bw, bh, bh * 0.28)
        ctx.fill()
        ctx.fillStyle = '#ffffff'
        ctx.font = `800 ${Math.round(bh * 0.58)}px "Plus Jakarta Sans", "Inter", sans-serif`
        ctx.fillText(sticker.glyph, drawX, sy + 1)
      } else {
        ctx.font = `${sPx}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`
        ctx.fillText(sticker.glyph, sx, sy)
      }
      ctx.restore()
    }

    // Optional Add Logo Image Overlay
    if (logoImg && logoImg.complete && logoImg.naturalWidth && !stampHeight) {
      const lw = Math.max(24, outputWidth * logoScale)
      const lh = lw * (logoImg.naturalHeight / logoImg.naturalWidth)
      const pad = Math.max(12, Math.min(outputWidth, drawH) * 0.035)
      let lx = pad
      let ly = pad
      if (logoCorner === 'tr') { lx = outputWidth - lw - pad; ly = pad }
      else if (logoCorner === 'bl') { lx = pad; ly = drawH - lh - pad }
      else if (logoCorner === 'br') { lx = outputWidth - lw - pad; ly = drawH - lh - pad }
      else if (logoCorner === 'center') { lx = (outputWidth - lw) / 2; ly = (drawH - lh) / 2 }
      ctx.save()
      ctx.globalAlpha = Math.max(0.1, Math.min(1, logoOpacity))
      ctx.drawImage(logoImg, lx, ly, lw, lh)
      ctx.restore()
    }

    // Optional Outer Border / Drop Shadow Frame
    let exportCanvas = canvas
    if ((borderWidth > 0 || dropShadow > 0) && !stampHeight) {
      const bw = Math.max(0, Math.round(borderWidth))
      const sh = Math.max(0, Math.round(dropShadow))
      const pad = Math.round(bw + sh * 1.4)
      const framed = document.createElement('canvas')
      framed.width = Math.round(outputWidth + pad * 2)
      framed.height = Math.round(outputHeight + pad * 2)
      const fCtx = framed.getContext('2d')
      if (bw > 0 || mime === 'image/jpeg') {
        fCtx.fillStyle = borderColor || '#ffffff'
        fCtx.fillRect(0, 0, framed.width, framed.height)
      }
      fCtx.save()
      if (sh > 0) {
        fCtx.shadowColor = 'rgba(0, 0, 0, 0.36)'
        fCtx.shadowBlur = sh * 1.15
        fCtx.shadowOffsetY = Math.round(sh * 0.32)
      }
      fCtx.drawImage(canvas, pad, pad, outputWidth, outputHeight)
      fCtx.restore()
      exportCanvas = framed
    }

    // Optional Exam Name + Date of Photo strip (e.g. SSC / UPSC / NEET)
    if (stampHeight > 0) {
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, drawH, outputWidth, stampHeight)
      ctx.strokeStyle = '#d1d5db'
      ctx.lineWidth = Math.max(1, Math.round(outputHeight / 350))
      ctx.beginPath()
      ctx.moveTo(0, drawH)
      ctx.lineTo(outputWidth, drawH)
      ctx.stroke()

      ctx.fillStyle = '#0f172a'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      const line1 = stampName.trim().toUpperCase()
      const line2 = stampDate.trim() ? `DOP: ${stampDate.trim()}` : ''
      if (line1 && line2) {
        const f1 = Math.max(9, Math.round(stampHeight * 0.34))
        const f2 = Math.max(8, Math.round(stampHeight * 0.28))
        ctx.font = `700 ${f1}px "Inter", "Arial", sans-serif`
        ctx.fillText(line1, outputWidth / 2, drawH + stampHeight * 0.35, outputWidth - 12)
        ctx.font = `600 ${f2}px "Inter", "Arial", sans-serif`
        ctx.fillText(line2, outputWidth / 2, drawH + stampHeight * 0.72, outputWidth - 12)
      } else {
        const f = Math.max(10, Math.round(stampHeight * 0.4))
        ctx.font = `700 ${f}px "Inter", "Arial", sans-serif`
        ctx.fillText(line1 || line2, outputWidth / 2, drawH + stampHeight * 0.52, outputWidth - 12)
      }
    }

    const toBlob = (q) => new Promise((resolve) => exportCanvas.toBlob(resolve, mime, q))
    let blob

    if (targetBytes && mime !== 'image/png') {
      let low = 0.04
      let high = 0.98
      let best = null
      for (let i = 0; i < 12; i += 1) {
        const mid = (low + high) / 2
        const candidate = await toBlob(mid)
        if (!candidate || candidate.type !== mime) {
          throw new Error(`This browser cannot export ${mime.replace('image/', '').toUpperCase()}.`)
        }
        if (candidate.size <= targetBytes) {
          best = candidate
          low = mid
        } else {
          high = mid
        }
      }
      blob = best
    } else {
      blob = await toBlob(targetBytes ? 0.88 : quality)
      if (!blob || blob.type !== mime) {
        throw new Error(`This browser cannot export ${mime.replace('image/', '').toUpperCase()}.`)
      }
    }

    if (!targetBytes || (blob && blob.size <= targetBytes)) {
      return { blob, width: exportCanvas.width, height: exportCanvas.height, autoClearReport }
    }

    outputWidth = Math.max(1, Math.floor(outputWidth * 0.84))
    outputHeight = Math.max(1, Math.floor(outputHeight * 0.84))
  }

  throw new Error('Could not hit that target file size. Try a slightly higher KB limit or switch to WEBP/JPG.')
}
