/**
 * Real on-device Photo Utilities:
 * - Binary JPEG EXIF APP1 metadata parser (Make, Model, DateTime, Orientation, Software, GPS presence)
 * - 64-bit Perceptual Hash (dHash) & Hamming similarity for Duplicate Photo Finder
 * - Smart Image Expand / Uncrop canvas helper (ambient-blur / mirror-blur / solid)
 */

function readAscii(view, start, length) {
  let out = ''
  for (let i = 0; i < length; i += 1) {
    if (start + i >= view.byteLength) break
    const code = view.getUint8(start + i)
    if (code === 0) break
    out += String.fromCharCode(code)
  }
  return out.trim()
}

/**
 * Parse basic EXIF fields from a JPEG ArrayBuffer (safe, zero dependencies).
 */
export function parseJpegExif(buffer) {
  const result = {
    hasExif: false,
    hasGps: false,
    make: '',
    model: '',
    software: '',
    dateTime: '',
    orientation: 1,
    tagCount: 0,
  }
  if (!buffer || buffer.byteLength < 12) return result
  const view = new DataView(buffer)
  if (view.getUint16(0, false) !== 0xffd8) return result // Not JPEG

  let offset = 2
  while (offset + 4 < view.byteLength) {
    const marker = view.getUint16(offset, false)
    offset += 2
    if (marker === 0xffda || marker === 0xffd9) break // Start of scan / end
    const segLen = view.getUint16(offset, false)
    if (marker === 0xffe1 && offset + 8 < view.byteLength) {
      const header = readAscii(view, offset + 2, 4)
      if (header === 'Exif') {
        result.hasExif = true
        const tiffStart = offset + 8
        if (tiffStart + 8 >= view.byteLength) break
        const endian = view.getUint16(tiffStart, false)
        const little = endian === 0x4949
        if (view.getUint16(tiffStart + 2, little) !== 0x002a) break
        const ifdOffset = view.getUint32(tiffStart + 4, little)
        const ifdStart = tiffStart + ifdOffset
        if (ifdStart + 2 >= view.byteLength) break
        const entries = view.getUint16(ifdStart, little)
        result.tagCount = entries

        for (let i = 0; i < entries; i += 1) {
          const entryOff = ifdStart + 2 + i * 12
          if (entryOff + 12 > view.byteLength) break
          const tag = view.getUint16(entryOff, little)
          const type = view.getUint16(entryOff + 2, little)
          const count = view.getUint32(entryOff + 4, little)
          const valOff = entryOff + 8

          const readStr = () => {
            if (type !== 2 || count === 0) return ''
            const ptr = count <= 4 ? valOff : tiffStart + view.getUint32(valOff, little)
            return readAscii(view, ptr, Math.min(count, 64))
          }

          if (tag === 0x010f) result.make = readStr()
          else if (tag === 0x0110) result.model = readStr()
          else if (tag === 0x0112 && count === 1) result.orientation = view.getUint16(valOff, little)
          else if (tag === 0x0131) result.software = readStr()
          else if (tag === 0x0132) result.dateTime = readStr()
          else if (tag === 0x8825) result.hasGps = true
        }
        break
      }
    }
    offset += segLen
  }
  return result
}

/**
 * Compute a 64-bit difference hash (dHash) from an RGBA ImageData buffer resized to 9x8.
 * Returns a 64-char binary string ('0'/'1').
 */
export function computeDifferenceHash(gray9x8) {
  let bits = ''
  for (let y = 0; y < 8; y += 1) {
    for (let x = 0; x < 8; x += 1) {
      bits += gray9x8[y * 9 + x] > gray9x8[y * 9 + x + 1] ? '1' : '0'
    }
  }
  return bits
}

export function hashSimilarityPercent(hashA, hashB) {
  if (!hashA || !hashB || hashA.length !== hashB.length) return 0
  let same = 0
  for (let i = 0; i < hashA.length; i += 1) {
    if (hashA[i] === hashB[i]) same += 1
  }
  return Math.round((same / hashA.length) * 100)
}

/**
 * Compute perceptual hash for a browser Image/File using a 9x8 grayscale sample.
 */
export async function hashImageFile(file) {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    await new Promise((resolve, reject) => {
      img.onload = resolve
      img.onerror = () => reject(new Error(`Could not decode ${file.name}`))
      img.src = url
    })
    const c = document.createElement('canvas')
    c.width = 9
    c.height = 8
    const ctx = c.getContext('2d', { willReadFrequently: true })
    ctx.drawImage(img, 0, 0, 9, 8)
    const { data } = ctx.getImageData(0, 0, 9, 8)
    const gray = new Float32Array(72)
    for (let i = 0; i < 72; i += 1) {
      gray[i] = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2]
    }
    return {
      hash: computeDifferenceHash(gray),
      width: img.naturalWidth,
      height: img.naturalHeight,
      thumbUrl: url, // caller must revoke
    }
  } catch (err) {
    URL.revokeObjectURL(url)
    throw err
  }
}

/**
 * Smart Outpaint / Image Expand onto target aspect ratio or expanded percentage margin.
 * Note: Uses ambient blurred mirror/fill locally (not generative cloud diffusion).
 */
export function expandImageToCanvas(img, {
  ratio = 0,          // 0 = keep aspect & add expandPct margin
  expandPct = 25,     // extra margin % when ratio === 0
  mode = 'ambient',   // 'ambient' | 'mirror' | 'solid'
  bgColor = '#0f172a',
  blurPx = 28,
}) {
  const srcW = img.naturalWidth || img.width
  const srcH = img.naturalHeight || img.height
  let outW
  let outH

  if (ratio > 0) {
    const srcRatio = srcW / Math.max(1, srcH)
    if (ratio > srcRatio) {
      outH = srcH
      outW = Math.round(srcH * ratio)
    } else {
      outW = srcW
      outH = Math.round(srcW / ratio)
    }
  } else {
    const mult = 1 + Math.max(0.05, Math.min(1, expandPct / 100))
    outW = Math.round(srcW * mult)
    outH = Math.round(srcH * mult)
  }

  // Cap large expanded output at 2400px max edge for smooth browser performance
  const maxSide = 2400
  const capScale = Math.min(1, maxSide / Math.max(outW, outH))
  outW = Math.max(1, Math.round(outW * capScale))
  outH = Math.max(1, Math.round(outH * capScale))

  const drawW = Math.round(srcW * capScale)
  const drawH = Math.round(srcH * capScale)
  const dx = Math.round((outW - drawW) / 2)
  const dy = Math.round((outH - drawH) / 2)

  const canvas = document.createElement('canvas')
  canvas.width = outW
  canvas.height = outH
  const ctx = canvas.getContext('2d')

  if (mode === 'solid') {
    ctx.fillStyle = bgColor || '#0f172a'
    ctx.fillRect(0, 0, outW, outH)
  } else {
    // Cover-fit ambient blurred background
    ctx.save()
    ctx.filter = `blur(${Math.max(4, blurPx)}px) saturate(1.15)`
    const pad = blurPx * 2
    if (mode === 'mirror') {
      ctx.translate(outW, 0)
      ctx.scale(-1, 1)
    }
    const bgScale = Math.max((outW + pad * 2) / srcW, (outH + pad * 2) / srcH)
    const bw = srcW * bgScale
    const bh = srcH * bgScale
    ctx.drawImage(img, (outW - bw) / 2, (outH - bh) / 2, bw, bh)
    ctx.restore()
  }

  // Draw crisp original photo with soft shadow so edges blend gracefully
  ctx.save()
  if (mode !== 'solid') {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.28)'
    ctx.shadowBlur = Math.max(8, Math.round(Math.min(outW, outH) * 0.025))
  }
  ctx.drawImage(img, dx, dy, drawW, drawH)
  ctx.restore()

  return canvas
}
