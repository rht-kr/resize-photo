/**
 * Heuristic automatic file size calculator for client-side image exports.
 * Gives users an instant realistic KB/MB estimate before clicking Export.
 */
export function estimateExportBytes({
  width = 0,
  height = 0,
  format = 'image/jpeg',
  quality = 88,
  targetSize = 0,
  targetUnit = 'KB',
  borderWidth = 0,
  dropShadow = 0,
}) {
  const w = Math.max(0, Number(width) || 0)
  const h = Math.max(0, Number(height) || 0)
  if (!w || !h) return 0

  const pad = Math.round(Math.max(0, borderWidth) + Math.max(0, dropShadow) * 1.4)
  const pixels = (w + pad * 2) * (h + pad * 2)
  const q = Math.max(0.2, Math.min(1, Number(quality) / 100))

  // Bits-per-pixel heuristic factors calibrated against typical real photos
  let bpp
  if (format === 'image/png') {
    bpp = 6.2
  } else if (format === 'image/avif') {
    bpp = 0.28 + Math.pow(q, 2.2) * 1.15
  } else if (format === 'image/webp') {
    bpp = 0.42 + Math.pow(q, 2.1) * 1.85
  } else {
    // image/jpeg
    bpp = 0.65 + Math.pow(q, 2.0) * 2.95
  }

  let estimated = Math.round((pixels * bpp) / 8)
  const targetBytes = targetSize > 0
    ? targetSize * (targetUnit === 'MB' ? 1024 * 1024 : 1024)
    : 0

  if (targetBytes > 0 && format !== 'image/png') {
    estimated = Math.min(estimated, Math.round(targetBytes * 0.96))
  }

  return Math.max(1024, estimated)
}
