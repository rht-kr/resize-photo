/**
 * Real on-device 18 Advanced Photo Effects Engine.
 * Works purely on ImageData buffers (browser canvas + Node unit tests).
 */

const clampByte = (v) => (v < 0 ? 0 : v > 255 ? 255 : v)

export const ADVANCED_EFFECTS = [
  { id: '3d-photo', label: '3D Photo Effect', desc: 'Stereo red/cyan depth shift', swatch: 'linear-gradient(135deg,#ef4444,#06b6d4)' },
  { id: 'neon-glow', label: 'Neon Glow', desc: 'Electric glowing edges', swatch: 'linear-gradient(135deg,#09090b,#22d3ee,#ec4899)' },
  { id: 'glass', label: 'Glass Effect', desc: 'Rippled frosted glass refraction', swatch: 'linear-gradient(135deg,#bae6fd,#64748b,#e2e8f0)' },
  { id: 'double-exposure', label: 'Double Exposure', desc: 'Blended ghost silhouette overlay', swatch: 'linear-gradient(135deg,#1e1b4b,#818cf8,#f472b6)' },
  { id: 'motion-blur', label: 'Motion Blur', desc: 'Directional speed smear', swatch: 'linear-gradient(135deg,#334155,#94a3b8,#f8fafc)' },
  { id: 'bokeh', label: 'Bokeh Effect', desc: 'Sharp center & glowing soft blur', swatch: 'linear-gradient(135deg,#0f172a,#f59e0b,#38bdf8)' },
  { id: 'lens-flare', label: 'Lens Flare', desc: 'Sunlit optical starburst & rings', swatch: 'linear-gradient(135deg,#1e293b,#fbbf24,#fffbeb)' },
  { id: 'glitch', label: 'Glitch Effect', desc: 'RGB split & scanline slices', swatch: 'linear-gradient(135deg,#00f5ff,#111827,#ff0055)' },
  { id: 'oil-painting', label: 'Oil Painting', desc: 'Rich painterly brushstroke blocks', swatch: 'linear-gradient(135deg,#78350f,#d97706,#2563eb)' },
  { id: 'watercolor', label: 'Watercolor', desc: 'Soft pigment wash & paper edge', swatch: 'linear-gradient(135deg,#fbcfe8,#bae6fd,#bbf7d0)' },
  { id: 'sketch', label: 'Sketch Effect', desc: 'Bold charcoal sketch lines', swatch: 'linear-gradient(135deg,#f5f0e1,#44403c)' },
  { id: 'pencil', label: 'Pencil Drawing', desc: 'Fine graphite on white paper', swatch: 'linear-gradient(135deg,#ffffff,#71717a,#18181b)' },
  { id: 'cartoon', label: 'Cartoon Effect', desc: 'Cel-shaded colors & ink edges', swatch: 'linear-gradient(135deg,#fb923c,#38bdf8,#111827)' },
  { id: 'anime', label: 'Anime Effect', desc: 'Vivid luminous cel illustration', swatch: 'linear-gradient(135deg,#f472b6,#60a5fa,#fef08a)' },
  { id: 'pop-art', label: 'Pop Art', desc: 'High-contrast retro poster colors', swatch: 'linear-gradient(135deg,#ec4899,#facc15,#06b6d4)' },
  { id: 'pixel-art', label: 'Pixel Art', desc: 'Retro chunky arcade pixels', swatch: 'linear-gradient(135deg,#4f46e5,#22c55e,#eab308)' },
  { id: 'hdr', label: 'HDR Effect', desc: 'Punchy dynamic range clarity', swatch: 'linear-gradient(135deg,#0284c7,#10b981,#f59e0b)' },
  { id: 'tilt-shift', label: 'Tilt Shift', desc: 'Miniature sharp focus band', swatch: 'linear-gradient(135deg,#475569,#f8fafc,#475569)' },
]

function edgeMagnitude(gray, w, h, x, y) {
  const xm = Math.max(0, x - 1)
  const xp = Math.min(w - 1, x + 1)
  const ym = Math.max(0, y - 1)
  const yp = Math.min(h - 1, y + 1)
  const gx =
    gray[ym * w + xp] + 2 * gray[y * w + xp] + gray[yp * w + xp] -
    (gray[ym * w + xm] + 2 * gray[y * w + xm] + gray[yp * w + xm])
  const gy =
    gray[yp * w + xm] + 2 * gray[yp * w + x] + gray[yp * w + xp] -
    (gray[ym * w + xm] + 2 * gray[ym * w + x] + gray[ym * w + xp])
  return Math.min(255, Math.sqrt(gx * gx + gy * gy))
}

function buildGray(src, w, h) {
  const gray = new Float32Array(w * h)
  for (let i = 0; i < w * h; i += 1) {
    const p = i * 4
    gray[i] = 0.299 * src[p] + 0.587 * src[p + 1] + 0.114 * src[p + 2]
  }
  return gray
}

function sampleRGB(src, w, h, x, y, out) {
  const cx = Math.max(0, Math.min(w - 1, Math.round(x)))
  const cy = Math.max(0, Math.min(h - 1, Math.round(y)))
  const i = (cy * w + cx) * 4
  out[0] = src[i]
  out[1] = src[i + 1]
  out[2] = src[i + 2]
}

function boxBlurRegion(src, dst, w, h, radius) {
  const r = Math.max(1, Math.min(8, Math.round(radius)))
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      let sr = 0; let sg = 0; let sb = 0; let count = 0
      const y0 = Math.max(0, y - r)
      const y1 = Math.min(h - 1, y + r)
      const x0 = Math.max(0, x - r)
      const x1 = Math.min(w - 1, x + r)
      for (let yy = y0; yy <= y1; yy += 2) {
        for (let xx = x0; xx <= x1; xx += 2) {
          const i = (yy * w + xx) * 4
          sr += src[i]; sg += src[i + 1]; sb += src[i + 2]
          count += 1
        }
      }
      const p = (y * w + x) * 4
      dst[p] = sr / count
      dst[p + 1] = sg / count
      dst[p + 2] = sb / count
    }
  }
}

/**
 * Apply any of the 18 Advanced Effects directly onto an ImageData buffer.
 */
export function applyAdvancedEffectData(imageData, effectId, intensity = 75) {
  if (!effectId || effectId === 'none' || intensity <= 0) return imageData
  const k = Math.max(0.05, Math.min(1, intensity / 100))
  const { width: w, height: h, data } = imageData
  const src = new Uint8ClampedArray(data)
  const out = new Uint8ClampedArray(src)
  const tmp = [0, 0, 0]

  switch (effectId) {
    case '3d-photo': {
      const shift = Math.max(2, Math.round(Math.min(w, h) * 0.014 * k))
      for (let y = 0; y < h; y += 1) {
        for (let x = 0; x < w; x += 1) {
          const p = (y * w + x) * 4
          const rx = Math.max(0, x - shift)
          const bx = Math.min(w - 1, x + shift)
          out[p] = src[(y * w + rx) * 4]
          out[p + 1] = src[p + 1]
          out[p + 2] = src[(y * w + bx) * 4 + 2]
        }
      }
      break
    }

    case 'neon-glow': {
      const gray = buildGray(src, w, h)
      for (let y = 0; y < h; y += 1) {
        for (let x = 0; x < w; x += 1) {
          const p = (y * w + x) * 4
          const e = edgeMagnitude(gray, w, h, x, y) / 255
          const glow = Math.pow(e, 0.65)
          const u = x / Math.max(1, w)
          // Smooth cyan -> violet -> neon pink sweep
          const nr = 30 + u * 225
          const ng = 240 - u * 190
          const nb = 255
          out[p] = clampByte(src[p] * 0.22 + nr * glow * 1.45)
          out[p + 1] = clampByte(src[p + 1] * 0.2 + ng * glow * 1.35)
          out[p + 2] = clampByte(src[p + 2] * 0.26 + nb * glow * 1.45)
        }
      }
      break
    }

    case 'glass': {
      const amp = Math.max(2, Math.round(Math.min(w, h) * 0.018 * k))
      for (let y = 0; y < h; y += 1) {
        for (let x = 0; x < w; x += 1) {
          const p = (y * w + x) * 4
          const dx = Math.sin(y * 0.14) * amp + Math.cos(x * 0.09) * amp * 0.5
          const dy = Math.cos(x * 0.14) * amp + Math.sin(y * 0.09) * amp * 0.5
          sampleRGB(src, w, h, x + dx, y + dy, tmp)
          // Subtle frosted glass sheen
          out[p] = clampByte(tmp[0] * 0.92 + 24)
          out[p + 1] = clampByte(tmp[1] * 0.94 + 26)
          out[p + 2] = clampByte(tmp[2] * 0.97 + 30)
        }
      }
      break
    }

    case 'double-exposure': {
      const shiftX = Math.round(w * 0.09)
      const shiftY = Math.round(h * 0.04)
      for (let y = 0; y < h; y += 1) {
        for (let x = 0; x < w; x += 1) {
          const p = (y * w + x) * 4
          const gx = Math.min(w - 1, Math.max(0, x - shiftX))
          const gy = Math.min(h - 1, Math.max(0, y - shiftY))
          const gp = (gy * w + (w - 1 - gx)) * 4
          // Screen blend primary with mirrored offset silhouette
          const sr = 255 - ((255 - src[p]) * (255 - src[gp] * 0.85)) / 255
          const sg = 255 - ((255 - src[p + 1]) * (255 - src[gp + 1] * 0.72)) / 255
          const sb = 255 - ((255 - src[p + 2]) * (255 - src[gp + 2] * 0.95)) / 255
          out[p] = clampByte(sr * 0.86 + 10)
          out[p + 1] = clampByte(sg * 0.82 + 8)
          out[p + 2] = clampByte(sb * 0.92 + 22)
        }
      }
      break
    }

    case 'motion-blur': {
      const rad = Math.max(3, Math.round(Math.min(w, h) * 0.032 * k))
      for (let y = 0; y < h; y += 1) {
        for (let x = 0; x < w; x += 1) {
          let sr = 0; let sg = 0; let sb = 0; let count = 0
          for (let dx = -rad; dx <= rad; dx += 2) {
            const xx = Math.max(0, Math.min(w - 1, x + dx))
            const i = (y * w + xx) * 4
            sr += src[i]; sg += src[i + 1]; sb += src[i + 2]
            count += 1
          }
          const p = (y * w + x) * 4
          out[p] = sr / count
          out[p + 1] = sg / count
          out[p + 2] = sb / count
        }
      }
      break
    }

    case 'bokeh': {
      const blurred = new Uint8ClampedArray(src)
      boxBlurRegion(src, blurred, w, h, Math.max(3, Math.round(Math.min(w, h) * 0.015)))
      const cx = w * 0.5; const cy = h * 0.44
      const rx = w * 0.34; const ry = h * 0.38
      // Precompute soft glowing bokeh orbs in background
      const orbs = [
        { x: w * 0.16, y: h * 0.22, r: Math.min(w, h) * 0.09, c: [255, 224, 150] },
        { x: w * 0.84, y: h * 0.18, r: Math.min(w, h) * 0.08, c: [120, 220, 255] },
        { x: w * 0.12, y: h * 0.78, r: Math.min(w, h) * 0.075, c: [255, 165, 210] },
        { x: w * 0.86, y: h * 0.74, r: Math.min(w, h) * 0.095, c: [255, 200, 120] },
      ]
      for (let y = 0; y < h; y += 1) {
        for (let x = 0; x < w; x += 1) {
          const d = Math.hypot((x - cx) / rx, (y - cy) / ry)
          const mask = Math.max(0, Math.min(1, (d - 0.55) / 0.8))
          const p = (y * w + x) * 4
          let r = src[p] * (1 - mask) + blurred[p] * mask
          let g = src[p + 1] * (1 - mask) + blurred[p + 1] * mask
          let b = src[p + 2] * (1 - mask) + blurred[p + 2] * mask
          if (mask > 0.2) {
            for (const orb of orbs) {
              const od = Math.hypot(x - orb.x, y - orb.y) / orb.r
              if (od < 1) {
                const a = (1 - od * od) * 0.28 * mask
                r += orb.c[0] * a
                g += orb.c[1] * a
                b += orb.c[2] * a
              }
            }
          }
          out[p] = clampByte(r)
          out[p + 1] = clampByte(g)
          out[p + 2] = clampByte(b)
        }
      }
      break
    }

    case 'lens-flare': {
      const fx = w * 0.24
      const fy = h * 0.2
      const maxR = Math.hypot(w, h) * 0.65
      const ring1x = w * 0.56; const ring1y = h * 0.52
      const ring2x = w * 0.74; const ring2y = h * 0.72
      for (let y = 0; y < h; y += 1) {
        for (let x = 0; x < w; x += 1) {
          const p = (y * w + x) * 4
          const dist = Math.hypot(x - fx, y - fy)
          const core = Math.exp(-(dist * dist) / (maxR * maxR * 0.032))
          const glow = Math.exp(-dist / (maxR * 0.28)) * 0.45
          // Horizontal anamorphic streak
          const streak = Math.exp(-Math.abs(y - fy) / Math.max(3, h * 0.02)) * Math.exp(-Math.abs(x - fx) / (w * 0.55)) * 0.42
          const d1 = Math.hypot(x - ring1x, y - ring1y)
          const r1 = d1 < Math.min(w, h) * 0.1 ? (1 - d1 / (Math.min(w, h) * 0.1)) * 0.26 : 0
          const d2 = Math.hypot(x - ring2x, y - ring2y)
          const r2 = d2 < Math.min(w, h) * 0.065 ? (1 - d2 / (Math.min(w, h) * 0.065)) * 0.24 : 0
          out[p] = clampByte(src[p] + (core * 255 + glow * 255 + streak * 210 + r1 * 140 + r2 * 255))
          out[p + 1] = clampByte(src[p + 1] + (core * 244 + glow * 210 + streak * 235 + r1 * 230 + r2 * 185))
          out[p + 2] = clampByte(src[p + 2] + (core * 205 + glow * 135 + streak * 255 + r1 * 255 + r2 * 120))
        }
      }
      break
    }

    case 'glitch': {
      const split = Math.max(3, Math.round(w * 0.018 * k))
      const sliceH = Math.max(4, Math.round(h / 16))
      for (let y = 0; y < h; y += 1) {
        const band = Math.floor(y / sliceH)
        const jitter = Math.sin(band * 17.3) > 0.45 ? Math.round(Math.cos(band * 9.1) * split * 2.2) : 0
        const scan = y % 3 === 0 ? 0.86 : 1
        for (let x = 0; x < w; x += 1) {
          const p = (y * w + x) * 4
          const xx = Math.max(0, Math.min(w - 1, x + jitter))
          const rx = Math.max(0, Math.min(w - 1, xx - split))
          const bx = Math.max(0, Math.min(w - 1, xx + split))
          out[p] = clampByte(src[(y * w + rx) * 4] * scan)
          out[p + 1] = clampByte(src[(y * w + xx) * 4 + 1] * scan)
          out[p + 2] = clampByte(src[(y * w + bx) * 4 + 2] * scan)
        }
      }
      break
    }

    case 'oil-painting': {
      const levels = 7
      const radius = Math.max(2, Math.round(Math.min(w, h) / 140))
      const qStep = 255 / levels
      for (let y = 0; y < h; y += 1) {
        for (let x = 0; x < w; x += 1) {
          const buckets = new Uint16Array(levels + 1)
          const sumR = new Float32Array(levels + 1)
          const sumG = new Float32Array(levels + 1)
          const sumB = new Float32Array(levels + 1)
          const y0 = Math.max(0, y - radius); const y1 = Math.min(h - 1, y + radius)
          const x0 = Math.max(0, x - radius); const x1 = Math.min(w - 1, x + radius)
          for (let yy = y0; yy <= y1; yy += 1) {
            for (let xx = x0; xx <= x1; xx += 1) {
              const i = (yy * w + xx) * 4
              const l = Math.min(levels, Math.floor(((src[i] + src[i + 1] + src[i + 2]) / 3) / qStep))
              buckets[l] += 1
              sumR[l] += src[i]; sumG[l] += src[i + 1]; sumB[l] += src[i + 2]
            }
          }
          let best = 0; let bestC = -1
          for (let b = 0; b <= levels; b += 1) {
            if (buckets[b] > bestC) { bestC = buckets[b]; best = b }
          }
          const p = (y * w + x) * 4
          out[p] = clampByte((sumR[best] / Math.max(1, bestC)) * 1.06)
          out[p + 1] = clampByte((sumG[best] / Math.max(1, bestC)) * 1.04)
          out[p + 2] = clampByte((sumB[best] / Math.max(1, bestC)) * 1.02)
        }
      }
      break
    }

    case 'watercolor': {
      const smoothed = new Uint8ClampedArray(src)
      boxBlurRegion(src, smoothed, w, h, 3)
      const gray = buildGray(smoothed, w, h)
      for (let y = 0; y < h; y += 1) {
        for (let x = 0; x < w; x += 1) {
          const p = (y * w + x) * 4
          const e = edgeMagnitude(gray, w, h, x, y) / 255
          const pigment = 1 - Math.min(0.45, e * 0.65)
          const avg = (smoothed[p] + smoothed[p + 1] + smoothed[p + 2]) / 3
          // Soft pastel-boosted paper wash
          out[p] = clampByte((avg + (smoothed[p] - avg) * 1.25) * pigment + 22)
          out[p + 1] = clampByte((avg + (smoothed[p + 1] - avg) * 1.25) * pigment + 20)
          out[p + 2] = clampByte((avg + (smoothed[p + 2] - avg) * 1.25) * pigment + 24)
        }
      }
      break
    }

    case 'sketch': {
      const gray = buildGray(src, w, h)
      for (let y = 0; y < h; y += 1) {
        for (let x = 0; x < w; x += 1) {
          const p = (y * w + x) * 4
          const e = edgeMagnitude(gray, w, h, x, y)
          const tone = Math.max(0, 248 - e * 1.45 - (255 - gray[y * w + x]) * 0.14)
          // Warm cream sketch paper
          out[p] = clampByte(tone)
          out[p + 1] = clampByte(tone * 0.97)
          out[p + 2] = clampByte(tone * 0.9)
        }
      }
      break
    }

    case 'pencil': {
      const gray = buildGray(src, w, h)
      for (let y = 0; y < h; y += 1) {
        for (let x = 0; x < w; x += 1) {
          const p = (y * w + x) * 4
          const e = edgeMagnitude(gray, w, h, x, y)
          const hatch = (x + y) % 5 === 0 && gray[y * w + x] < 130 ? 28 : 0
          const gVal = clampByte(255 - e * 1.25 - hatch - (255 - gray[y * w + x]) * 0.22)
          out[p] = gVal; out[p + 1] = gVal; out[p + 2] = gVal
        }
      }
      break
    }

    case 'cartoon': {
      const gray = buildGray(src, w, h)
      const q = 52
      for (let y = 0; y < h; y += 1) {
        for (let x = 0; x < w; x += 1) {
          const p = (y * w + x) * 4
          const e = edgeMagnitude(gray, w, h, x, y)
          if (e > 88) {
            out[p] = 18; out[p + 1] = 20; out[p + 2] = 28
          } else {
            out[p] = clampByte(Math.round(src[p] / q) * q)
            out[p + 1] = clampByte(Math.round(src[p + 1] / q) * q)
            out[p + 2] = clampByte(Math.round(src[p + 2] / q) * q)
          }
        }
      }
      break
    }

    case 'anime': {
      const gray = buildGray(src, w, h)
      const q = 38
      for (let y = 0; y < h; y += 1) {
        for (let x = 0; x < w; x += 1) {
          const p = (y * w + x) * 4
          const e = edgeMagnitude(gray, w, h, x, y)
          if (e > 110) {
            out[p] = 36; out[p + 1] = 24; out[p + 2] = 52
          } else {
            const qr = Math.round(src[p] / q) * q
            const qg = Math.round(src[p + 1] / q) * q
            const qb = Math.round(src[p + 2] / q) * q
            const avg = (qr + qg + qb) / 3
            out[p] = clampByte(avg + (qr - avg) * 1.45 + 16)
            out[p + 1] = clampByte(avg + (qg - avg) * 1.45 + 14)
            out[p + 2] = clampByte(avg + (qb - avg) * 1.45 + 22)
          }
        }
      }
      break
    }

    case 'pop-art': {
      const palette = [
        [24, 16, 68],
        [236, 72, 153],
        [6, 182, 212],
        [250, 204, 21],
      ]
      for (let i = 0; i < w * h * 4; i += 4) {
        const l = (0.299 * src[i] + 0.587 * src[i + 1] + 0.114 * src[i + 2]) / 255
        const idx = l < 0.28 ? 0 : l < 0.52 ? 1 : l < 0.76 ? 2 : 3
        out[i] = palette[idx][0]
        out[i + 1] = palette[idx][1]
        out[i + 2] = palette[idx][2]
      }
      break
    }

    case 'pixel-art': {
      const bs = Math.max(4, Math.round(Math.min(w, h) / 42 * (0.65 + k * 0.6)))
      const q = 36
      for (let by = 0; by < h; by += bs) {
        for (let bx = 0; bx < w; bx += bs) {
          let sr = 0; let sg = 0; let sb = 0; let count = 0
          const y1 = Math.min(h, by + bs); const x1 = Math.min(w, bx + bs)
          for (let y = by; y < y1; y += 1) {
            for (let x = bx; x < x1; x += 1) {
              const i = (y * w + x) * 4
              sr += src[i]; sg += src[i + 1]; sb += src[i + 2]; count += 1
            }
          }
          const mr = clampByte(Math.round((sr / count) / q) * q)
          const mg = clampByte(Math.round((sg / count) / q) * q)
          const mb = clampByte(Math.round((sb / count) / q) * q)
          for (let y = by; y < y1; y += 1) {
            for (let x = bx; x < x1; x += 1) {
              const i = (y * w + x) * 4
              out[i] = mr; out[i + 1] = mg; out[i + 2] = mb
            }
          }
        }
      }
      break
    }

    case 'hdr': {
      const blurred = new Uint8ClampedArray(src)
      boxBlurRegion(src, blurred, w, h, 3)
      for (let i = 0; i < w * h * 4; i += 4) {
        const lum = (0.299 * src[i] + 0.587 * src[i + 1] + 0.114 * src[i + 2]) / 255
        const lift = lum < 0.4 ? (0.4 - lum) * 65 : lum > 0.72 ? -(lum - 0.72) * 52 : 0
        for (let c = 0; c < 3; c += 1) {
          const detail = src[i + c] - blurred[i + c]
          out[i + c] = clampByte(src[i + c] + detail * 1.45 + lift)
        }
        const avg = (out[i] + out[i + 1] + out[i + 2]) / 3
        out[i] = clampByte(avg + (out[i] - avg) * 1.32)
        out[i + 1] = clampByte(avg + (out[i + 1] - avg) * 1.32)
        out[i + 2] = clampByte(avg + (out[i + 2] - avg) * 1.32)
      }
      break
    }

    case 'tilt-shift': {
      const blurred = new Uint8ClampedArray(src)
      boxBlurRegion(src, blurred, w, h, Math.max(3, Math.round(Math.min(w, h) * 0.014)))
      for (let y = 0; y < h; y += 1) {
        const bandDist = Math.abs(y / Math.max(1, h) - 0.52)
        const blurMask = Math.max(0, Math.min(1, (bandDist - 0.14) / 0.24))
        for (let x = 0; x < w; x += 1) {
          const p = (y * w + x) * 4
          const r = src[p] * (1 - blurMask) + blurred[p] * blurMask
          const g = src[p + 1] * (1 - blurMask) + blurred[p + 1] * blurMask
          const b = src[p + 2] * (1 - blurMask) + blurred[p + 2] * blurMask
          // Miniature toy-like vibrant saturation lift
          const avg = (r + g + b) / 3
          out[p] = clampByte(avg + (r - avg) * 1.24)
          out[p + 1] = clampByte(avg + (g - avg) * 1.24)
          out[p + 2] = clampByte(avg + (b - avg) * 1.24)
        }
      }
      break
    }

    default:
      return imageData
  }

  // Smoothly blend original & effect using intensity (k)
  for (let i = 0; i < data.length; i += 4) {
    data[i] = clampByte(src[i] * (1 - k) + out[i] * k)
    data[i + 1] = clampByte(src[i + 1] * (1 - k) + out[i + 1] * k)
    data[i + 2] = clampByte(src[i + 2] * (1 - k) + out[i + 2] * k)
  }
  return imageData
}
