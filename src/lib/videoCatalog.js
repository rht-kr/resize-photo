/**
 * Complete Pro Video Studio Catalogs:
 * - 50 Video Filters (Cinematic, Beauty, Color, Retro, Creative)
 * - 20 Video Transitions
 * - 16 Text Animation & Title Styles
 * - 20 Video VFX Overlays (+ real Canvas renderer)
 * - 720p / 1080p / 2K / 4K Resolutions & 21:9 Cinema preset
 * - Synthesized Sound Effects (Whoosh, Boom, Click)
 */

export const VIDEO_FILTER_GROUPS = ['All', 'Cinematic', 'Beauty', 'Color', 'Retro', 'Creative']

export const VIDEO_FILTERS_50 = [
  { id: 'none', group: 'Cinematic', label: 'Original', filter: '', swatch: 'linear-gradient(135deg,#64748b,#94a3b8)' },
  // Cinematic (10)
  { id: 'hollywood', group: 'Cinematic', label: 'Hollywood', filter: 'contrast(1.22) saturate(1.18) brightness(0.95) sepia(0.08)', swatch: 'linear-gradient(135deg,#0f3d4c,#e09f3e)' },
  { id: 'teal-orange', group: 'Cinematic', label: 'Teal & Orange', filter: 'contrast(1.2) saturate(1.32) hue-rotate(-10deg) sepia(0.12)', swatch: 'linear-gradient(135deg,#0e7490,#f97316)' },
  { id: 'dark-cinematic', group: 'Cinematic', label: 'Dark Cinematic', filter: 'contrast(1.3) saturate(0.78) brightness(0.84)', swatch: 'linear-gradient(135deg,#09090b,#334155)' },
  { id: 'moody-blue', group: 'Cinematic', label: 'Moody Blue', filter: 'contrast(1.22) saturate(0.82) brightness(0.9) hue-rotate(16deg)', swatch: 'linear-gradient(135deg,#0f172a,#2563eb)' },
  { id: 'film-look', group: 'Cinematic', label: 'Film Look', filter: 'contrast(1.14) saturate(0.96) brightness(0.98) sepia(0.12)', swatch: 'linear-gradient(135deg,#44403c,#d6d3d1)' },
  { id: 'movie-lut', group: 'Cinematic', label: 'Movie LUT', filter: 'contrast(1.18) saturate(1.22) brightness(0.94) sepia(0.14)', swatch: 'linear-gradient(135deg,#1e293b,#d97706)' },
  { id: 'action-movie', group: 'Cinematic', label: 'Action Movie', filter: 'contrast(1.38) saturate(1.28) brightness(0.92) hue-rotate(-8deg)', swatch: 'linear-gradient(135deg,#1e1b4b,#ea580c)' },
  { id: 'epic-trailer', group: 'Cinematic', label: 'Epic Trailer', filter: 'contrast(1.42) saturate(1.16) brightness(0.88)', swatch: 'linear-gradient(135deg,#020617,#6366f1)' },
  { id: 'dramatic-contrast', group: 'Cinematic', label: 'Dramatic Contrast', filter: 'contrast(1.48) saturate(1.06) brightness(0.92)', swatch: 'linear-gradient(135deg,#111827,#9ca3af)' },
  { id: 'cyberpunk', group: 'Cinematic', label: 'Cyberpunk', filter: 'hue-rotate(28deg) saturate(1.74) contrast(1.28)', swatch: 'linear-gradient(135deg,#6366f1,#ec4899)' },

  // Beauty (10)
  { id: 'natural-beauty', group: 'Beauty', label: 'Natural Beauty', filter: 'brightness(1.06) contrast(0.96) saturate(1.08)', swatch: 'linear-gradient(135deg,#fde68a,#f5d0c5)' },
  { id: 'soft-skin', group: 'Beauty', label: 'Soft Skin', filter: 'brightness(1.09) contrast(0.9) saturate(1.04) blur(0.4px)', swatch: 'linear-gradient(135deg,#f3e5dc,#e7c6b6)' },
  { id: 'smooth-face', group: 'Beauty', label: 'Smooth Face', filter: 'brightness(1.1) contrast(0.88) saturate(1.06) blur(0.5px)', swatch: 'linear-gradient(135deg,#fed7aa,#fce7f3)' },
  { id: 'glow-skin', group: 'Beauty', label: 'Glow Skin', filter: 'brightness(1.14) contrast(0.95) saturate(1.14) sepia(0.08)', swatch: 'linear-gradient(135deg,#fef08a,#fbcfe8)' },
  { id: 'bright-eyes', group: 'Beauty', label: 'Bright Eyes', filter: 'brightness(1.1) contrast(1.12) saturate(1.12)', swatch: 'linear-gradient(135deg,#bae6fd,#f8fafc)' },
  { id: 'warm-portrait', group: 'Beauty', label: 'Warm Portrait', filter: 'brightness(1.06) contrast(1.06) saturate(1.16) sepia(0.14)', swatch: 'linear-gradient(135deg,#f59e0b,#f9a8d4)' },
  { id: 'golden-glow', group: 'Beauty', label: 'Golden Glow', filter: 'brightness(1.08) contrast(1.08) saturate(1.24) sepia(0.22)', swatch: 'linear-gradient(135deg,#f59e0b,#fde68a)' },
  { id: 'soft-makeup', group: 'Beauty', label: 'Soft Makeup', filter: 'brightness(1.08) contrast(0.98) saturate(1.2) hue-rotate(8deg)', swatch: 'linear-gradient(135deg,#f472b6,#fda4af)' },
  { id: 'fresh-look', group: 'Beauty', label: 'Fresh Look', filter: 'brightness(1.12) contrast(1.04) saturate(1.16)', swatch: 'linear-gradient(135deg,#a7f3d0,#e0f2fe)' },
  { id: 'portrait-pro', group: 'Beauty', label: 'Portrait Pro', filter: 'brightness(1.05) contrast(1.14) saturate(1.1)', swatch: 'linear-gradient(135deg,#6366f1,#f5d0c5)' },

  // Color (10)
  { id: 'warm-tone', group: 'Color', label: 'Warm Tone', filter: 'sepia(0.18) saturate(1.26) brightness(1.05)', swatch: 'linear-gradient(135deg,#ea580c,#fdba74)' },
  { id: 'cool-tone', group: 'Color', label: 'Cool Tone', filter: 'hue-rotate(16deg) saturate(0.94) brightness(1.04)', swatch: 'linear-gradient(135deg,#1d4ed8,#7dd3fc)' },
  { id: 'golden-hour', group: 'Color', label: 'Golden Hour', filter: 'sepia(0.26) saturate(1.36) brightness(1.08) contrast(1.08)', swatch: 'linear-gradient(135deg,#f59e0b,#ef4444)' },
  { id: 'sunset-glow', group: 'Color', label: 'Sunset Glow', filter: 'hue-rotate(-14deg) saturate(1.48) brightness(1.06) contrast(1.12)', swatch: 'linear-gradient(135deg,#f97316,#fb7185)' },
  { id: 'summer-vibes', group: 'Color', label: 'Summer Vibes', filter: 'brightness(1.09) saturate(1.44) contrast(1.08)', swatch: 'linear-gradient(135deg,#facc15,#38bdf8)' },
  { id: 'winter-blue', group: 'Color', label: 'Winter Blue', filter: 'brightness(1.08) saturate(0.76) hue-rotate(24deg) contrast(1.06)', swatch: 'linear-gradient(135deg,#0284c7,#e0f2fe)' },
  { id: 'pastel', group: 'Color', label: 'Pastel', filter: 'brightness(1.12) contrast(0.86) saturate(0.92) hue-rotate(10deg)', swatch: 'linear-gradient(135deg,#f9a8d4,#bae6fd)' },
  { id: 'matte', group: 'Color', label: 'Matte', filter: 'contrast(0.84) brightness(1.07) saturate(0.86)', swatch: 'linear-gradient(135deg,#64748b,#cbd5e1)' },
  { id: 'faded', group: 'Color', label: 'Faded', filter: 'contrast(0.8) brightness(1.1) saturate(0.74)', swatch: 'linear-gradient(135deg,#94a3b8,#f1f5f9)' },
  { id: 'vibrant', group: 'Color', label: 'Vibrant', filter: 'contrast(1.16) saturate(1.56) brightness(1.04)', swatch: 'linear-gradient(135deg,#ec4899,#22d3ee)' },

  // Retro (10)
  { id: 'vintage', group: 'Retro', label: 'Vintage', filter: 'sepia(0.38) contrast(0.94) brightness(1.02) saturate(0.86)', swatch: 'linear-gradient(135deg,#92400e,#fde68a)' },
  { id: 'retro-90s', group: 'Retro', label: 'Retro 90s', filter: 'sepia(0.28) hue-rotate(-10deg) contrast(1.08) saturate(1.12)', swatch: 'linear-gradient(135deg,#7c2d12,#f59e0b)' },
  { id: 'vhs', group: 'Retro', label: 'VHS', filter: 'contrast(1.18) saturate(1.26) hue-rotate(-6deg) brightness(0.98)', swatch: 'linear-gradient(135deg,#1e1b4b,#ec4899)' },
  { id: 'old-film', group: 'Retro', label: 'Old Film', filter: 'sepia(0.48) contrast(1.08) brightness(0.94) saturate(0.68)', swatch: 'linear-gradient(135deg,#57534e,#d6d3d1)' },
  { id: '8mm-film', group: 'Retro', label: '8mm Film', filter: 'sepia(0.34) contrast(1.16) brightness(0.98) saturate(0.9)', swatch: 'linear-gradient(135deg,#78350f,#fdba74)' },
  { id: 'polaroid', group: 'Retro', label: 'Polaroid', filter: 'sepia(0.22) contrast(0.9) brightness(1.1) saturate(0.82)', swatch: 'linear-gradient(135deg,#78716c,#fef3c7)' },
  { id: 'sepia', group: 'Retro', label: 'Sepia', filter: 'sepia(0.92) contrast(1.05)', swatch: 'linear-gradient(135deg,#78350f,#d6b084)' },
  { id: 'bw', group: 'Retro', label: 'Black & White', filter: 'grayscale(1) contrast(1.24) brightness(1.02)', swatch: 'linear-gradient(135deg,#09090b,#e4e4e7)' },
  { id: 'film-grain', group: 'Retro', label: 'Film Grain', filter: 'contrast(1.14) saturate(0.92) brightness(0.99)', swatch: 'linear-gradient(135deg,#27272a,#a1a1aa)' },
  { id: 'retro-fade', group: 'Retro', label: 'Retro Fade', filter: 'sepia(0.3) contrast(0.82) brightness(1.09) saturate(0.72)', swatch: 'linear-gradient(135deg,#a8a29e,#fef08a)' },

  // Creative (10)
  { id: 'neon-glow', group: 'Creative', label: 'Neon Glow', filter: 'saturate(1.9) contrast(1.3) hue-rotate(36deg) brightness(1.06)', swatch: 'linear-gradient(135deg,#06b6d4,#ec4899)' },
  { id: 'rgb-split', group: 'Creative', label: 'RGB Split', filter: 'contrast(1.28) saturate(1.55) hue-rotate(-22deg)', swatch: 'linear-gradient(135deg,#ef4444,#22c55e,#3b82f6)' },
  { id: 'glitch', group: 'Creative', label: 'Glitch', filter: 'contrast(1.35) saturate(1.6) hue-rotate(48deg)', swatch: 'linear-gradient(135deg,#00f5ff,#111827,#ff0055)' },
  { id: 'pixel-art', group: 'Creative', label: 'Pixel Art', filter: 'contrast(1.38) saturate(1.42)', swatch: 'linear-gradient(135deg,#4f46e5,#22c55e,#eab308)' },
  { id: 'dreamy-blur', group: 'Creative', label: 'Dreamy Blur', filter: 'brightness(1.12) contrast(0.92) saturate(1.18) blur(1px)', swatch: 'linear-gradient(135deg,#c084fc,#38bdf8)' },
  { id: 'soft-focus', group: 'Creative', label: 'Soft Focus', filter: 'brightness(1.08) contrast(0.94) blur(0.8px)', swatch: 'linear-gradient(135deg,#e2e8f0,#94a3b8)' },
  { id: 'glow-light', group: 'Creative', label: 'Glow Light', filter: 'brightness(1.18) contrast(1.06) saturate(1.22)', swatch: 'linear-gradient(135deg,#fffbeb,#fbbf24)' },
  { id: 'infrared', group: 'Creative', label: 'Infrared', filter: 'hue-rotate(140deg) saturate(1.7) contrast(1.22)', swatch: 'linear-gradient(135deg,#be123c,#38bdf8)' },
  { id: 'duotone', group: 'Creative', label: 'Duotone', filter: 'grayscale(1) sepia(1) hue-rotate(210deg) saturate(2.4) contrast(1.2)', swatch: 'linear-gradient(135deg,#4f46e5,#06b6d4)' },
  { id: 'negative', group: 'Creative', label: 'Negative', filter: 'invert(1) contrast(1.1)', swatch: 'linear-gradient(135deg,#0f172a,#f8fafc)' },
]

export const VIDEO_TRANSITIONS = [
  'Zoom Transition', 'Spin Transition', 'Swipe Left / Right', 'Slide Up / Down',
  'Glitch Transition', 'Flash Transition', 'Blur Transition', 'Fade In / Out',
  'Cross Dissolve', 'Whip Transition', 'Light Leak Transition', 'RGB Split Transition',
  'Push Transition', 'Pull Transition', '3D Cube Transition', 'Film Burn Transition',
  'Shake Transition', 'Mask Reveal', 'Circle Reveal', 'Stretch Transition',
]

export const TEXT_ANIMATIONS = [
  'Typewriter Text', 'Neon Text', '3D Text', 'Glowing Title',
  'Cinematic Intro', 'Fade Text', 'Slide Text', 'Bounce Text',
  'Pop-up Text', 'Word-by-Word Captions', 'Auto Subtitles', 'Karaoke Lyrics',
  'Lower Thirds', 'Name Tag', 'Animated Logo', 'End Screen',
]

export const VIDEO_VFX = [
  { id: 'none', label: 'None' },
  { id: 'gold-sparkles', label: 'Gold Sparkles' },
  { id: 'snowfall', label: 'Snowfall' },
  { id: 'neon-dust', label: 'Neon Dust' },
  { id: 'fire-sparks', label: 'Fire Sparks' },
  { id: 'smoke', label: 'Smoke' },
  { id: 'rain', label: 'Rain' },
  { id: 'lightning', label: 'Lightning' },
  { id: 'lens-flare', label: 'Lens Flare' },
  { id: 'light-leak', label: 'Light Leak' },
  { id: 'bokeh', label: 'Bokeh' },
  { id: 'star-glow', label: 'Star Glow' },
  { id: 'magic-particles', label: 'Magic Particles' },
  { id: 'dust-storm', label: 'Dust Storm' },
  { id: 'confetti', label: 'Confetti' },
  { id: 'heart-particles', label: 'Heart Particles' },
  { id: 'motion-blur', label: 'Motion Blur' },
  { id: 'rgb-glitch', label: 'RGB Glitch' },
  { id: 'vhs-noise', label: 'VHS Noise' },
  { id: 'film-scratches', label: 'Film Scratches' },
  { id: 'cinematic-fog', label: 'Cinematic Fog' },
]

export const VIDEO_RESOLUTIONS = [
  { id: '720p', label: '720p HD', scale: 1 },
  { id: '1080p', label: '1080p FHD', scale: 1.5 },
  { id: '2k', label: '2K QHD', scale: 2 },
  { id: '4k', label: '4K UHD', scale: 3 },
]

export const VIDEO_ASPECT_PRESETS = [
  { id: 'orig', label: 'Original', width: 0, height: 0, tag: 'SRC' },
  { id: 'reel', label: '9:16 Reels', width: 720, height: 1280, tag: '9:16' },
  { id: 'yt-hd', label: '16:9 YouTube', width: 1280, height: 720, tag: '16:9' },
  { id: 'square', label: '1:1 Instagram', width: 720, height: 720, tag: '1:1' },
  { id: 'ig-45', label: '4:5 Portrait', width: 720, height: 900, tag: '4:5' },
  { id: 'cinema-219', label: '21:9 Cinema', width: 1280, height: 548, tag: '21:9' },
]

/**
 * Draw animated VFX overlay onto any canvas frame deterministically by time t (seconds).
 */
export function drawVideoVfxOverlay(ctx, w, h, vfxId, t = 0) {
  if (!vfxId || vfxId === 'none') return
  ctx.save()

  if (['gold-sparkles', 'snowfall', 'neon-dust', 'fire-sparks', 'magic-particles', 'dust-storm', 'confetti', 'heart-particles', 'star-glow', 'bokeh'].includes(vfxId)) {
    const count = vfxId === 'bokeh' ? 12 : vfxId === 'dust-storm' ? 42 : 28
    for (let i = 0; i < count; i += 1) {
      const seed = (i + 1) * 37.3
      const sp = 0.14 + (i % 5) * 0.07
      const px = ((Math.sin(seed) * 0.5 + 0.5 + t * (vfxId === 'dust-storm' ? 0.35 : 0.03) * (i % 2 === 0 ? 1 : -1)) % 1 + 1) % 1 * w
      const dir = vfxId === 'fire-sparks' || vfxId === 'heart-particles' ? -1 : 1
      const py = (((i * 0.173) + t * sp * dir) % 1 + 1) % 1 * h
      const r = vfxId === 'bokeh' ? 14 + (i % 5) * 8 : vfxId === 'confetti' ? 4 + (i % 3) * 2 : 1.8 + (i % 4) * 1.4

      if (vfxId === 'heart-particles') {
        ctx.font = `${Math.round(r * 4)}px sans-serif`
        ctx.globalAlpha = 0.65
        ctx.fillText('❤️', px, py)
      } else if (vfxId === 'confetti') {
        ctx.fillStyle = ['#f43f5e', '#facc15', '#22d3ee', '#a855f7', '#4ade80'][i % 5]
        ctx.globalAlpha = 0.85
        ctx.fillRect(px, py, r * 1.8, r)
      } else {
        ctx.beginPath()
        ctx.arc(px, py, r, 0, Math.PI * 2)
        if (vfxId === 'gold-sparkles' || vfxId === 'star-glow') ctx.fillStyle = 'rgba(251,191,36,0.78)'
        else if (vfxId === 'snowfall') ctx.fillStyle = 'rgba(255,255,255,0.82)'
        else if (vfxId === 'neon-dust') ctx.fillStyle = i % 2 === 0 ? 'rgba(34,211,238,0.8)' : 'rgba(236,72,153,0.78)'
        else if (vfxId === 'fire-sparks') ctx.fillStyle = 'rgba(249,115,22,0.86)'
        else if (vfxId === 'magic-particles') ctx.fillStyle = 'rgba(192,132,252,0.85)'
        else if (vfxId === 'dust-storm') ctx.fillStyle = 'rgba(214,180,120,0.34)'
        else ctx.fillStyle = i % 2 === 0 ? 'rgba(251,191,36,0.22)' : 'rgba(56,189,248,0.2)'
        ctx.fill()
      }
    }
  } else if (vfxId === 'rain') {
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.45)'
    ctx.lineWidth = 1.4
    for (let i = 0; i < 48; i += 1) {
      const rx = ((i * 61.3 + t * 80) % w + w) % w
      const ry = ((i * 97.1 + t * 520) % h + h) % h
      ctx.beginPath()
      ctx.moveTo(rx, ry)
      ctx.lineTo(rx - 6, ry + 22)
      ctx.stroke()
    }
  } else if (vfxId === 'lightning' && Math.sin(t * 9.5) > 0.86) {
    ctx.fillStyle = 'rgba(224, 242, 254, 0.55)'
    ctx.fillRect(0, 0, w, h)
  } else if (vfxId === 'lens-flare') {
    const g = ctx.createRadialGradient(w * 0.22, h * 0.2, 6, w * 0.22, h * 0.2, Math.max(w, h) * 0.45)
    g.addColorStop(0, 'rgba(255,251,235,0.65)')
    g.addColorStop(0.25, 'rgba(251,191,36,0.28)')
    g.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
  } else if (vfxId === 'light-leak') {
    const g = ctx.createLinearGradient(0, 0, w, h)
    g.addColorStop(0, `rgba(249,115,22,${0.2 + Math.sin(t * 2) * 0.08})`)
    g.addColorStop(0.5, 'rgba(0,0,0,0)')
    g.addColorStop(1, `rgba(236,72,153,${0.18 + Math.cos(t * 2) * 0.08})`)
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
  } else if (vfxId === 'smoke' || vfxId === 'cinematic-fog') {
    const g = ctx.createLinearGradient(0, h, 0, h * 0.3)
    g.addColorStop(0, vfxId === 'smoke' ? 'rgba(203,213,225,0.34)' : 'rgba(148,163,184,0.28)')
    g.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
  } else if (vfxId === 'film-scratches') {
    ctx.strokeStyle = 'rgba(255,255,255,0.28)'
    ctx.lineWidth = 1
    for (let i = 0; i < 4; i += 1) {
      const sx = ((Math.sin(t * 17 + i * 9) * 0.5 + 0.5) * w)
      ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx, h); ctx.stroke()
    }
  } else if (vfxId === 'vhs-noise' || vfxId === 'rgb-glitch') {
    ctx.fillStyle = 'rgba(0,0,0,0.16)'
    for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 1)
    if (vfxId === 'rgb-glitch') {
      ctx.fillStyle = 'rgba(0,245,255,0.14)'
      ctx.fillRect(0, ((t * 120) % h), w, 10)
      ctx.fillStyle = 'rgba(255,0,85,0.14)'
      ctx.fillRect(0, ((t * 190 + 80) % h), w, 8)
    }
  }

  ctx.restore()
}

/**
 * Play synthesized Sound Effects instantly via Web Audio API (no downloads needed).
 */
export function playSynthSfx(kind = 'whoosh') {
  try {
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return
    const ctx = new AC()
    const now = ctx.currentTime
    const gain = ctx.createGain()
    gain.connect(ctx.destination)

    if (kind === 'boom') {
      const osc = ctx.createOscillator()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(140, now)
      osc.frequency.exponentialRampToValueAtTime(36, now + 0.45)
      gain.gain.setValueAtTime(0.45, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55)
      osc.connect(gain)
      osc.start(now); osc.stop(now + 0.56)
    } else if (kind === 'click') {
      const osc = ctx.createOscillator()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(1100, now)
      osc.frequency.exponentialRampToValueAtTime(320, now + 0.04)
      gain.gain.setValueAtTime(0.28, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06)
      osc.connect(gain)
      osc.start(now); osc.stop(now + 0.07)
    } else {
      // whoosh (filtered white noise sweep)
      const buf = ctx.createBuffer(1, ctx.sampleRate * 0.4, ctx.sampleRate)
      const data = buf.getChannelData(0)
      for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1
      const src = ctx.createBufferSource()
      src.buffer = buf
      const filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.setValueAtTime(240, now)
      filter.frequency.exponentialRampToValueAtTime(1800, now + 0.2)
      filter.frequency.exponentialRampToValueAtTime(380, now + 0.38)
      gain.gain.setValueAtTime(0.02, now)
      gain.gain.linearRampToValueAtTime(0.32, now + 0.16)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.39)
      src.connect(filter); filter.connect(gain)
      src.start(now); src.stop(now + 0.4)
    }
  } catch {
    // Ignore autoplay/audio context errors
  }
}
