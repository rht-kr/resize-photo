/**
 * 16 Exact Cinematic Camera Motion Presets for Photo→GIF, Slideshows & Video Canvas.
 * Deterministic solver mapping normalized time t ∈ [0..1] to { scale, tx, ty, rot, blurHint }.
 */

export const CAMERA_MOTIONS = [
  { id: 'cinematic-zoom-in', label: 'Cinematic Zoom In', desc: 'धीरे-धीरे zoom' },
  { id: 'epic-zoom-out', label: 'Epic Zoom Out', desc: 'कैमरा पीछे जाए' },
  { id: 'slow-pan-left', label: 'Slow Pan Left', desc: 'बाईं तरफ movement' },
  { id: 'slow-pan-right', label: 'Slow Pan Right', desc: 'दाईं तरफ movement' },
  { id: 'tilt-up', label: 'Tilt Up', desc: 'नीचे से ऊपर' },
  { id: 'tilt-down', label: 'Tilt Down', desc: 'ऊपर से नीचे' },
  { id: 'dolly-zoom', label: 'Dolly Zoom', desc: 'Dramatic zoom effect' },
  { id: '3d-parallax', label: '3D Parallax', desc: '3D depth movement' },
  { id: 'floating-drift', label: 'Floating Drift', desc: 'Floating movement' },
  { id: 'camera-shake', label: 'Camera Shake', desc: 'Camera shake' },
  { id: 'handheld', label: 'Handheld Motion', desc: 'Real camera movement' },
  { id: 'orbit', label: 'Orbit Motion', desc: 'Subject के चारों तरफ घूमना' },
  { id: 'push-in', label: 'Push In', desc: 'Subject के करीब जाना' },
  { id: 'pull-out', label: 'Pull Out', desc: 'Subject से दूर जाना' },
  { id: 'whip-pan', label: 'Whip Pan', desc: 'तेज camera movement' },
  { id: 'ken-burns', label: 'Ken Burns', desc: 'Photo पर cinematic zoom/pan' },
]

function easeInOut(t) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2
}

/**
 * Compute transform for normalized progress t ∈ [0..1] and canvas size w × h.
 */
export function computeCameraTransform(motionId, tRaw, w = 320, h = 320) {
  const t = Math.max(0, Math.min(1, tRaw))
  const e = easeInOut(t)
  const wave = Math.sin(t * Math.PI * 2)
  const cosW = Math.cos(t * Math.PI * 2)

  switch (motionId) {
    case 'cinematic-zoom-in':
      return { scale: 1.0 + e * 0.18, tx: 0, ty: 0, rot: 0 }
    case 'epic-zoom-out':
      return { scale: 1.24 - e * 0.22, tx: 0, ty: 0, rot: 0 }
    case 'slow-pan-left':
      return { scale: 1.14, tx: (0.5 - e) * w * 0.1, ty: 0, rot: 0 }
    case 'slow-pan-right':
      return { scale: 1.14, tx: (e - 0.5) * w * 0.1, ty: 0, rot: 0 }
    case 'tilt-up':
      return { scale: 1.14, tx: 0, ty: (e - 0.5) * h * 0.1, rot: 0 }
    case 'tilt-down':
      return { scale: 1.14, tx: 0, ty: (0.5 - e) * h * 0.1, rot: 0 }
    case 'dolly-zoom':
      // Dramatic fast-slow push with subtle counter tilt
      return { scale: 1.0 + Math.pow(t, 0.72) * 0.28, tx: 0, ty: (t - 0.5) * h * 0.03, rot: wave * 0.018 }
    case '3d-parallax':
      return { scale: 1.1 + Math.abs(wave) * 0.07, tx: wave * w * 0.055, ty: cosW * h * 0.025, rot: wave * 0.03 }
    case 'floating-drift':
      return { scale: 1.06, tx: Math.sin(t * Math.PI * 2) * w * 0.035, ty: Math.cos(t * Math.PI * 2) * h * 0.045, rot: wave * 0.02 }
    case 'camera-shake':
      return {
        scale: 1.1,
        tx: Math.sin(t * Math.PI * 14) * w * 0.024,
        ty: Math.cos(t * Math.PI * 18) * h * 0.02,
        rot: Math.sin(t * Math.PI * 10) * 0.026,
      }
    case 'handheld':
      return {
        scale: 1.08,
        tx: (Math.sin(t * Math.PI * 6) * 0.6 + Math.sin(t * Math.PI * 10) * 0.4) * w * 0.02,
        ty: (Math.cos(t * Math.PI * 4) * 0.7 + Math.sin(t * Math.PI * 8) * 0.3) * h * 0.018,
        rot: Math.sin(t * Math.PI * 4) * 0.015,
      }
    case 'orbit':
      return { scale: 1.12, tx: cosW * w * 0.05, ty: wave * h * 0.04, rot: wave * 0.04 }
    case 'push-in':
      return { scale: 1.0 + t * t * 0.26, tx: 0, ty: -t * h * 0.025, rot: 0 }
    case 'pull-out':
      return { scale: 1.26 - t * t * 0.24, tx: 0, ty: (1 - t) * h * 0.02, rot: 0 }
    case 'whip-pan': {
      // Fast energetic snap pan across center frame
      const snap = Math.sin(t * Math.PI * 4) * Math.pow(Math.abs(Math.cos(t * Math.PI * 2)), 0.4)
      return { scale: 1.18, tx: snap * w * 0.14, ty: 0, rot: snap * 0.025 }
    }
    case 'ken-burns':
    default:
      return { scale: 1.04 + e * 0.16, tx: (e - 0.5) * w * 0.06, ty: (0.5 - e) * h * 0.04, rot: 0 }
  }
}
