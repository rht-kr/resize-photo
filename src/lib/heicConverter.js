/**
 * Resilient multi-layer HEIC / HEIF converter for ALL browsers.
 * Handles mislabeled JPEG/PNG/WEBP files, modern iOS 17/18/19 HEIC (via `heic-to`),
 * and falls back to `heic2any` for legacy HEIC variants.
 */

export function isHeicFile(file) {
  if (!file) return false
  return /\.hei[cf]$/i.test(file.name || '') || /image\/hei[cf]/i.test(file.type || '')
}

async function sniffRealImageMime(file) {
  try {
    const slice = await file.slice(0, 16).arrayBuffer()
    const bytes = new Uint8Array(slice)
    // JPEG: FF D8 FF
    if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg'
    // PNG: 89 50 4E 47
    if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'image/png'
    // WEBP: "RIFF"...."WEBP"
    if (
      bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
      bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
    ) return 'image/webp'
    // GIF: "GIF8"
    if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38) return 'image/gif'
    return null
  } catch {
    return null
  }
}

export async function convertHeicToJpegFile(file) {
  const baseName = (file.name || 'photo').replace(/\.hei[cf]$/i, '')

  // Layer 1: Magic-byte check (handles WhatsApp / AirDrop mislabeled JPG/PNG with .HEIC extension!)
  const realMime = await sniffRealImageMime(file)
  if (realMime) {
    const ext = realMime === 'image/png' ? 'png' : realMime === 'image/webp' ? 'webp' : 'jpg'
    return new File([file], `${baseName}.${ext}`, { type: realMime })
  }

  let lastErr = null

  // Layer 2: Modern `heic-to` (supports iOS 17/18/19, tiled 48MP HEIC, heix/mif1!)
  try {
    const { heicTo } = await import('heic-to')
    const blob = await heicTo({
      blob: file,
      type: 'image/jpeg',
      quality: 0.92,
    })
    if (blob && blob.size > 0) {
      return new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' })
    }
  } catch (err) {
    lastErr = err
  }

  // Layer 3: Fallback `heic2any`
  try {
    const mod = await import('heic2any')
    const heic2any = mod.default || mod
    const converted = await heic2any({
      blob: file,
      toType: 'image/jpeg',
      quality: 0.92,
    })
    const outBlob = Array.isArray(converted) ? converted[0] : converted
    if (outBlob && outBlob.size > 0) {
      return new File([outBlob], `${baseName}.jpg`, { type: 'image/jpeg' })
    }
  } catch (err) {
    lastErr = lastErr || err
  }

  // Layer 4: Try PNG fallback via heic-to (some rare grayscale/alpha HEIC streams fail JPEG encode)
  try {
    const { heicTo } = await import('heic-to')
    const blob = await heicTo({
      blob: file,
      type: 'image/png',
    })
    if (blob && blob.size > 0) {
      return new File([blob], `${baseName}.png`, { type: 'image/png' })
    }
  } catch {
    // Final error below
  }

  const reason = lastErr?.message || 'unsupported HEIC variant'
  throw new Error(
    `Could not decode "${file.name}" (${reason}). On Mac: right-click → Quick Actions → Convert Image → JPEG. On iPhone: open in Safari or take a quick screenshot.`
  )
}
