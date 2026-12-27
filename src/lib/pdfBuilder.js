/**
 * Pure-JS, zero-dependency, client-side Multi-Page PDF 1.4 Builder
 * + Real Document Scanner enhancement filters (Magic Color, Crisp B&W, Grayscale).
 */

const clampByte = (v) => (v < 0 ? 0 : v > 255 ? 255 : v)

/**
 * Apply CamScanner-style document enhancement onto a 2D canvas context.
 */
export function applyDocScanFilter(canvas, mode = 'magic', contrast = 115, brightness = 108, threshold = 152) {
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height)
  const { data } = imgData

  if (mode === 'original') return

  const cFactor = (contrast - 100) * 1.6
  const bShift = (brightness - 100) * 1.8

  // First pass: brightness & contrast stretch
  for (let i = 0; i < data.length; i += 4) {
    let r = data[i]
    let g = data[i + 1]
    let b = data[i + 2]

    if (mode === 'bw') {
      const lum = 0.299 * r + 0.587 * g + 0.114 * b + bShift
      // Smooth local-feel crisp B&W text threshold
      const cut = threshold
      if (lum > cut + 14) {
        r = 255; g = 255; b = 255
      } else if (lum < cut - 22) {
        r = 18; g = 22; b = 30
      } else {
        const t = (lum - (cut - 22)) / 36
        const v = Math.round(18 + t * 237)
        r = v; g = v; b = v
      }
    } else if (mode === 'gray') {
      const lum = 0.299 * r + 0.587 * g + 0.114 * b
      const adj = clampByte((lum - 128) * (1 + cFactor / 160) + 128 + bShift)
      r = adj; g = adj; b = adj
    } else if (mode === 'magic') {
      // Magic Color: whiten dull/yellow paper while keeping dark ink & stamps punchy
      const lum = 0.299 * r + 0.587 * g + 0.114 * b
      const lift = lum > 140 ? (lum - 140) * 0.65 : -8
      const mul = 1 + cFactor / 180
      r = clampByte((r - 128) * mul + 128 + bShift + lift)
      g = clampByte((g - 128) * mul + 128 + bShift + lift)
      b = clampByte((b - 128) * mul + 128 + bShift + lift)
      if (lum > threshold + 28) {
        r = Math.min(255, Math.round(r * 0.3 + 255 * 0.7))
        g = Math.min(255, Math.round(g * 0.3 + 255 * 0.7))
        b = Math.min(255, Math.round(b * 0.3 + 255 * 0.7))
      }
    }

    data[i] = r
    data[i + 1] = g
    data[i + 2] = b
  }

  ctx.putImageData(imgData, 0, 0)
}

/**
 * Render one page image onto a target canvas with rotation & scan filter.
 */
export async function renderDocPageCanvas(srcUrl, { rotation = 0, mode = 'magic', contrast = 115, brightness = 108, threshold = 152, maxSide = 1600 }) {
  const img = new Image()
  img.crossOrigin = 'anonymous'
  img.src = srcUrl
  await new Promise((resolve, reject) => {
    img.onload = resolve
    img.onerror = () => reject(new Error('Could not decode document page.'))
  })

  const rot = ((rotation % 360) + 360) % 360
  const swapped = rot === 90 || rot === 270
  const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight))
  const drawW = Math.max(1, Math.round(img.naturalWidth * scale))
  const drawH = Math.max(1, Math.round(img.naturalHeight * scale))

  const canvas = document.createElement('canvas')
  canvas.width = swapped ? drawH : drawW
  canvas.height = swapped ? drawW : drawH
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.save()
  ctx.translate(canvas.width / 2, canvas.height / 2)
  ctx.rotate((rot * Math.PI) / 180)
  ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH)
  ctx.restore()

  applyDocScanFilter(canvas, mode, contrast, brightness, threshold)
  return canvas
}

/**
 * Pure-JS PDF 1.4 Generator: wraps an array of JPEG Uint8Arrays into a valid multi-page PDF Blob.
 * Each page item: { jpegBytes: Uint8Array, width: number, height: number }
 */
export function buildPdfFromJpegs(pages, { pageSize = 'a4', orientation = 'portrait', margin = 24 } = {}) {
  const encoder = new TextEncoder()
  const chunks = []
  const offsets = [0]
  let byteLen = 0

  const pushStr = (s) => {
    const b = encoder.encode(s)
    chunks.push(b)
    byteLen += b.length
  }
  const pushBytes = (b) => {
    chunks.push(b)
    byteLen += b.length
  }

  // Standard PDF points (72 pt = 1 inch)
  const dimsFor = (imgW, imgH) => {
    if (pageSize === 'auto') {
      const w = Math.round(imgW * 0.75)
      const h = Math.round(imgH * 0.75)
      return { pw: w, ph: h, m: 0 }
    }
    const base = pageSize === 'letter' ? [612, 792] : [595.28, 841.89]
    const landscape = orientation === 'landscape'
    return {
      pw: landscape ? base[1] : base[0],
      ph: landscape ? base[0] : base[1],
      m: margin,
    }
  }

  // PDF Object layout:
  // 1: Catalog
  // 2: Pages
  // For each page i (0..N-1):
  //   pageObjId    = 3 + i * 3
  //   contentObjId = 4 + i * 3
  //   imageObjId   = 5 + i * 3
  const pageIds = pages.map((_, i) => 3 + i * 3)

  pushStr('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n')

  // 1: Catalog
  offsets.push(byteLen)
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n')

  // 2: Pages
  offsets.push(byteLen)
  pushStr(`2 0 obj\n<< /Type /Pages /Count ${pages.length} /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] >>\nendobj\n`)

  pages.forEach((p, i) => {
    const pageObjId = 3 + i * 3
    const contentObjId = 4 + i * 3
    const imageObjId = 5 + i * 3
    const { pw, ph, m } = dimsFor(p.width, p.height)

    const availW = Math.max(10, pw - m * 2)
    const availH = Math.max(10, ph - m * 2)
    const scale = Math.min(availW / p.width, availH / p.height)
    const dw = p.width * scale
    const dh = p.height * scale
    const dx = (pw - dw) / 2
    const dy = (ph - dh) / 2

    const imgName = `/Im${i}`
    const contentStream = `q\n${dw.toFixed(2)} 0 0 ${dh.toFixed(2)} ${dx.toFixed(2)} ${dy.toFixed(2)} cm\n${imgName} Do\nQ\n`

    // Page object
    offsets.push(byteLen)
    pushStr(
      `${pageObjId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw.toFixed(2)} ${ph.toFixed(2)}] ` +
      `/Resources << /XObject << ${imgName} ${imageObjId} 0 R >> >> /Contents ${contentObjId} 0 R >>\nendobj\n`
    )

    // Content stream object
    offsets.push(byteLen)
    pushStr(`${contentObjId} 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream\nendobj\n`)

    // Image XObject (DCTDecode = JPEG)
    offsets.push(byteLen)
    pushStr(
      `${imageObjId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${p.width} /Height ${p.height} ` +
      `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpegBytes.length} >>\nstream\n`
    )
    pushBytes(p.jpegBytes)
    pushStr('\nendstream\nendobj\n')
  })

  // XRef table
  const xrefPos = byteLen
  const totalObjs = offsets.length
  pushStr(`xref\n0 ${totalObjs}\n`)
  pushStr('0000000000 65535 f \n')
  for (let i = 1; i < totalObjs; i += 1) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`)
  }
  pushStr(`trailer\n<< /Size ${totalObjs} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`)

  return new Blob(chunks, { type: 'application/pdf' })
}

/**
 * Create a realistic slightly shadowed sample document image for instant testing.
 */
export function createDemoDocumentFile() {
  return new Promise((resolve) => {
    const c = document.createElement('canvas')
    c.width = 900
    c.height = 1240
    const ctx = c.getContext('2d')

    // Slightly uneven warm shadowed paper background (shows off Magic Color & B&W!)
    const bg = ctx.createLinearGradient(0, 0, 900, 1240)
    bg.addColorStop(0, '#ebe5d8')
    bg.addColorStop(0.55, '#ded7c8')
    bg.addColorStop(1, '#c9c1b0')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, 900, 1240)

    // Header
    ctx.fillStyle = '#1e293b'
    ctx.fillRect(72, 86, 756, 4)
    ctx.font = '800 38px "Plus Jakarta Sans", Arial, sans-serif'
    ctx.fillText('RESIZEPHOTO INVOICE / NOTE', 72, 150)
    ctx.font = '500 20px "Inter", Arial, sans-serif'
    ctx.fillStyle = '#334155'
    ctx.fillText('Document Scan Demo  ·  Date: 26 Dec 2026', 72, 188)

    // Blue official stamp
    ctx.strokeStyle = '#1d4ed8'
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.arc(715, 250, 74, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fillStyle = '#1d4ed8'
    ctx.textAlign = 'center'
    ctx.font = '800 18px Arial, sans-serif'
    ctx.fillText('VERIFIED', 715, 244)
    ctx.font = '600 14px Arial, sans-serif'
    ctx.fillText('LOCAL SCAN', 715, 268)
    ctx.textAlign = 'left'

    // Body text lines
    const lines = [
      '1. Subject: Converting phone photos into crisp PDF documents.',
      '2. Notice how "Magic Color" whitens shadowed yellow paper',
      '   while preserving the blue stamp ink cleanly.',
      '3. Switch to "Crisp B&W" for ultra-sharp photocopy text.',
      '4. Add multiple pages, reorder, rotate, and export one PDF.',
      '',
      'Item Description                         Qty      Amount',
      '--------------------------------------------------------',
      'Photo Resize & Smart Crop (Local AI)       1        FREE',
      'AI Background Removal & Bokeh              1        FREE',
      'Multi-Track Video Lab Export               1        FREE',
      'Multi-Page Document Scanner PDF            1        FREE',
      '--------------------------------------------------------',
      'TOTAL                                               ₹0',
    ]
    ctx.fillStyle = '#1e293b'
    ctx.font = '500 22px "JetBrains Mono", monospace'
    lines.forEach((line, idx) => {
      ctx.fillText(line, 72, 390 + idx * 46)
    })

    // Signature line
    ctx.strokeStyle = '#1e293b'
    ctx.lineWidth = 2
    ctx.beginPath(); ctx.moveTo(540, 1090); ctx.lineTo(810, 1090); ctx.stroke()
    ctx.font = '600 18px Arial, sans-serif'
    ctx.fillText('Authorized Signature', 585, 1122)

    c.toBlob((blob) => {
      resolve(new File([blob], 'demo-scanned-note.jpg', { type: 'image/jpeg' }))
    }, 'image/jpeg', 0.9)
  })
}
