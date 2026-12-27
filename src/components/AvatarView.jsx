import { useEffect, useRef, useState } from 'react'
import { ArrowDownToLine, Sparkles, Upload, Wand2 } from 'lucide-react'

const AVATAR_STYLES = [
  { id: 'linkedin', label: 'Pro Headshot', tag: 'OFFICE', filter: 'contrast(1.1) saturate(1.06) brightness(1.04)', bg: 'linear-gradient(135deg,#0f172a,#1e3a8a,#38bdf8)', frame: '#60a5fa', badge: 'PRO' },
  { id: 'wedding', label: 'Royal Wedding', tag: 'GOLD', filter: 'sepia(0.18) saturate(1.22) contrast(1.08) brightness(1.06)', bg: 'linear-gradient(135deg,#451a03,#92400e,#f59e0b)', frame: '#fbbf24', badge: 'ROYAL' },
  { id: 'cyber', label: 'Cyber Neon', tag: 'AI ART', filter: 'contrast(1.24) saturate(1.48) hue-rotate(-12deg)', bg: 'linear-gradient(135deg,#090d16,#6366f1,#22d3ee)', frame: '#22d3ee', badge: 'NEON' },
  { id: 'magazine', label: 'Editorial B&W', tag: 'VOGUE', filter: 'grayscale(1) contrast(1.32) brightness(1.04)', bg: 'linear-gradient(135deg,#09090b,#27272a,#71717a)', frame: '#e4e4e7', badge: 'MONO' },
  { id: 'aurora', label: 'Studio Aurora', tag: 'SOFT', filter: 'contrast(1.08) saturate(1.18) brightness(1.08)', bg: 'linear-gradient(135deg,#1e1b4b,#7c3aed,#ec4899)', frame: '#c084fc', badge: 'GLOW' },
  { id: 'vintage', label: 'Classic Film', tag: 'RETRO', filter: 'sepia(0.32) contrast(0.98) brightness(1.04) saturate(0.92)', bg: 'linear-gradient(135deg,#292524,#78350f,#d6d3d1)', frame: '#fde68a', badge: 'FILM' },
]

export function AvatarView({ file, sourceUrl, onLoadFile, onLoadDemo, error }) {
  const canvasRef = useRef(null)
  const localInputRef = useRef(null)
  const [localError, setLocalError] = useState('')
  const [styleId, setStyleId] = useState('linkedin')
  const [shape, setShape] = useState('square') // square | circle | portrait
  const [caption, setCaption] = useState('')
  const [intensity, setIntensity] = useState(100)

  const activeStyle = AVATAR_STYLES.find((s) => s.id === styleId) || AVATAR_STYLES[0]

  // Render crisp styled avatar/headshot directly to canvas
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !sourceUrl) return
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      const w = 1024
      const h = shape === 'portrait' ? 1280 : 1024
      canvas.width = w
      canvas.height = h
      const ctx = canvas.getContext('2d')

      // Background gradient
      const grad = ctx.createLinearGradient(0, 0, w, h)
      if (styleId === 'linkedin') { grad.addColorStop(0, '#0f172a'); grad.addColorStop(0.55, '#1e3a8a'); grad.addColorStop(1, '#0ea5e9') }
      else if (styleId === 'wedding') { grad.addColorStop(0, '#451a03'); grad.addColorStop(0.5, '#92400e'); grad.addColorStop(1, '#fbbf24') }
      else if (styleId === 'cyber') { grad.addColorStop(0, '#090d16'); grad.addColorStop(0.5, '#6366f1'); grad.addColorStop(1, '#22d3ee') }
      else if (styleId === 'magazine') { grad.addColorStop(0, '#09090b'); grad.addColorStop(1, '#3f3f46') }
      else if (styleId === 'aurora') { grad.addColorStop(0, '#1e1b4b'); grad.addColorStop(0.5, '#7c3aed'); grad.addColorStop(1, '#ec4899') }
      else { grad.addColorStop(0, '#292524'); grad.addColorStop(1, '#78350f') }
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, w, h)

      // Ambient radial spotlight behind subject
      const glow = ctx.createRadialGradient(w * 0.5, h * 0.38, 60, w * 0.5, h * 0.45, w * 0.65)
      glow.addColorStop(0, 'rgba(255,255,255,0.22)')
      glow.addColorStop(1, 'transparent')
      ctx.fillStyle = glow
      ctx.fillRect(0, 0, w, h)

      // Inner clipped portrait frame
      const pad = 74
      const fw = w - pad * 2
      const fh = h - pad * 2 - (caption.trim() ? 66 : 0)

      ctx.save()
      ctx.beginPath()
      if (shape === 'circle') {
        const rad = Math.min(fw, fh) / 2
        ctx.arc(w / 2, pad + fh / 2, rad, 0, Math.PI * 2)
      } else {
        ctx.roundRect(pad, pad, fw, fh, 54)
      }
      ctx.clip()

      // Cover-draw portrait centered slightly higher for head framing
      const scale = Math.max(fw / img.naturalWidth, fh / img.naturalHeight)
      const dw = img.naturalWidth * scale
      const dh = img.naturalHeight * scale
      ctx.filter = intensity > 0 ? activeStyle.filter : 'none'
      ctx.drawImage(img, (w - dw) / 2, pad + (fh - dh) * 0.25, dw, dh)

      // Subtle vignette for studio depth
      ctx.filter = 'none'
      const vig = ctx.createRadialGradient(w / 2, pad + fh * 0.45, fw * 0.25, w / 2, pad + fh / 2, Math.max(fw, fh) * 0.68)
      vig.addColorStop(0, 'transparent')
      vig.addColorStop(1, 'rgba(5, 7, 12, 0.42)')
      ctx.fillStyle = vig
      ctx.fillRect(0, 0, w, h)
      ctx.restore()

      // Glowing border ring
      ctx.save()
      ctx.strokeStyle = activeStyle.frame
      ctx.lineWidth = 8
      ctx.globalAlpha = 0.72
      ctx.beginPath()
      if (shape === 'circle') {
        ctx.arc(w / 2, pad + fh / 2, Math.min(fw, fh) / 2, 0, Math.PI * 2)
      } else {
        ctx.roundRect(pad, pad, fw, fh, 54)
      }
      ctx.stroke()
      ctx.restore()

      // Optional bottom studio name/title line
      if (caption.trim()) {
        ctx.fillStyle = '#ffffff'
        ctx.textAlign = 'center'
        ctx.font = '700 40px "Plus Jakarta Sans", "Inter", sans-serif'
        ctx.fillText(caption.trim().toUpperCase(), w / 2, h - 58, w - 120)
      }
    }
    img.src = sourceUrl
  }, [sourceUrl, styleId, shape, caption, intensity, activeStyle])

  const downloadAvatar = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (!blob) return
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `resizephoto-avatar-${styleId}.png`
      a.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    }, 'image/png')
  }

  const pickFile = () => {
    setLocalError('')
    localInputRef.current?.click()
  }

  const handleFileChange = (event) => {
    const next = event.target.files?.[0]
    event.currentTarget.value = ''
    if (!next) return
    setLocalError('')
    onLoadFile(next)
  }

  const shownError = localError || error

  return (
    <div className="split-view">
      <input
        ref={localInputRef}
        type="file"
        hidden
        accept="image/*"
        onChange={handleFileChange}
      />
      <div className="split-main">
        <div
          className="canvas-shell"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault()
            const dropped = e.dataTransfer.files?.[0]
            if (dropped) {
              setLocalError('')
              onLoadFile(dropped)
            }
          }}
        >
          {!file ? (
            <div className="canvas-empty">
              <div className="canvas-empty-rings" aria-hidden="true" />
              <div className="canvas-empty-card">
                <button type="button" className="drop-icon-btn" onClick={pickFile}>
                  <Wand2 size={26} />
                </button>
                <h2>AI Avatars &amp; Headshots</h2>
                <p>Turn a selfie into polished LinkedIn headshots, wedding portraits, neon cyber avatars &amp; editorial magazine looks — free, no watermarks.</p>
                {shownError && <p className="ins-error" role="alert" style={{ marginBottom: 14, width: '100%' }}>{shownError}</p>}
                <div className="empty-actions">
                  <button type="button" className="btn-lime" onClick={pickFile}>
                    <Upload size={15} /> Upload Selfie
                  </button>
                </div>
                <div className="sample-strip">
                  <span>OR TRY DEMO PORTRAIT:</span>
                  <div className="sample-buttons">
                    <button type="button" onClick={() => onLoadDemo('portrait')}>
                      <Sparkles size={12} /> Studio Portrait
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <>
              <div className="canvas-topbar">
                <div className="canvas-file-meta">
                  <span className="meta-dot" />
                  <strong>{activeStyle.label}</strong>
                  <span className="meta-sep">/</span>
                  <span className="mono">{shape === 'portrait' ? '1024×1280' : '1024×1024'}</span>
                </div>
                <div className="canvas-tools">
                  <button type="button" className="tool-pill" onClick={pickFile}>
                    <Upload size={13} /> <span>New Selfie</span>
                  </button>
                </div>
              </div>
              <div className="canvas-stage">
                <div className="avatar-stage-wrap">
                  <canvas ref={canvasRef} className="avatar-preview-canvas" />
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      <aside className="inspector">
        <section className="ins-card glow-card">
          <div className="ins-head">
            <span className="ins-kicker"><Sparkles size={11} /> AVATAR &amp; HEADSHOT STYLES</span>
            <span className="chip-cyan mono">LOCAL</span>
          </div>
          <div className="lut-grid avatar-grid">
            {AVATAR_STYLES.map((st) => (
              <button
                key={st.id}
                type="button"
                className={`lut-tile ${styleId === st.id ? 'active' : ''}`}
                onClick={() => setStyleId(st.id)}
              >
                <span className="lut-swatch" style={{ background: st.bg }} />
                <small>{st.label}</small>
              </button>
            ))}
          </div>
          <p className="ins-hint">Runs 100% locally with zero watermarks. (For full generative outfit/pose swaps from scratch, connect an image-generation backend API.)</p>
        </section>

        <section className="ins-card">
          <div className="ins-head">
            <span className="ins-kicker">FRAME SHAPE</span>
          </div>
          <div className="scale-pills">
            {[
              { id: 'square', label: 'Square' },
              { id: 'circle', label: 'DP Circle' },
              { id: 'portrait', label: '4:5 Card' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                className={shape === item.id ? 'active' : ''}
                onClick={() => setShape(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>

          <label className="ins-field" style={{ marginTop: 12 }}>
            <span>Optional Name / Title</span>
            <div className="ins-input">
              <input
                type="text"
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="e.g. ROHIT · DESIGNER"
                maxLength={28}
              />
            </div>
          </label>

          <label className="slider-field" style={{ marginTop: 10 }}>
            <span>Style Intensity <b className="mono">{intensity}%</b></span>
            <input type="range" min="0" max="100" value={intensity} onChange={(e) => setIntensity(Number(e.target.value))} />
          </label>
        </section>

        {shownError && file && <p className="ins-error" role="alert">{shownError}</p>}
        <div className="ins-cta">
          <button type="button" className="btn-lime full" disabled={!file} onClick={downloadAvatar}>
            <ArrowDownToLine size={15} /> Download HD Avatar (PNG)
          </button>
        </div>
      </aside>
    </div>
  )
}
