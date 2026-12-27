import { useEffect, useRef, useState } from 'react'
import {
  ArrowDownToLine,
  Box,
  Briefcase,
  FolderKanban,
  Headphones,
  LayoutTemplate,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react'
import { convertHeicToJpegFile, isHeicFile } from '../../lib/heicConverter'
import { GraphicDesignStudio } from './GraphicDesignStudio'
import { formatBytes } from '../../lib/presets'

const SUITE_TABS = [
  { id: 'design', label: 'Graphic Design', icon: LayoutTemplate },
  { id: 'brand', label: 'Logo & Brand', icon: Briefcase },
  { id: 'audio', label: 'Audio Studio', icon: Headphones },
  { id: 'studio3d', label: '3D Design', icon: Box },
  { id: 'projects', label: 'My Projects', icon: FolderKanban },
]

const DESIGN_FORMATS = [
  { id: 'thumb', label: 'YT Thumbnail', w: 1280, h: 720 },
  { id: 'poster', label: 'Poster', w: 800, h: 1120 },
  { id: 'banner', label: 'Banner', w: 1280, h: 420 },
  { id: 'post', label: 'Social Post', w: 1080, h: 1080 },
]

const BRAND_ICONS = ['✦', '⚡', '👑', '◈', '▲', '●', '✿', '🚀']
const PROJECTS_KEY = 'rp-saved-projects-v1'

function encodeStereoWav(audioBuffer) {
  const numCh = Math.min(2, audioBuffer.numberOfChannels)
  const sr = audioBuffer.sampleRate
  const len = audioBuffer.length
  const bytes = new ArrayBuffer(44 + len * numCh * 2)
  const view = new DataView(bytes)
  const ws = (off, s) => { for (let i = 0; i < s.length; i += 1) view.setUint8(off + i, s.charCodeAt(i)) }
  ws(0, 'RIFF')
  view.setUint32(4, 36 + len * numCh * 2, true)
  ws(8, 'WAVE')
  ws(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, numCh, true)
  view.setUint32(24, sr, true)
  view.setUint32(28, sr * numCh * 2, true)
  view.setUint16(32, numCh * 2, true)
  view.setUint16(34, 16, true)
  ws(36, 'data')
  view.setUint32(40, len * numCh * 2, true)

  const chans = Array.from({ length: numCh }, (_, c) => audioBuffer.getChannelData(c))
  let off = 44
  for (let i = 0; i < len; i += 1) {
    for (let c = 0; c < numCh; c += 1) {
      const s = Math.max(-1, Math.min(1, chans[c][i]))
      view.setInt16(off, s < 0 ? s * 0x8000 : s * 0x7fff, true)
      off += 2
    }
  }
  return new Uint8Array(bytes)
}

export function CreativeSuiteView({ initialTab = 'design' }) {
  const [tab, setTab] = useState(initialTab)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  // 1. Graphic Design Studio
  const designCanvasRef = useRef(null)
  const [designFmtId, setDesignFmtId] = useState('thumb')
  const [designTitle, setDesignTitle] = useState('AI PHOTO STUDIO')
  const [designSub, setDesignSub] = useState('Resize, Enhance & Edit in Seconds')
  const [designBadge, setDesignBadge] = useState('FREE TOOL')
  const [designC1, setDesignC1] = useState('#312e81')
  const [designC2, setDesignC2] = useState('#0891b2')
  const [designAccent, setDesignAccent] = useState('#facc15')

  // 2. Logo & Branding Studio
  const brandCanvasRef = useRef(null)
  const [brandMode, setBrandMode] = useState('logo') // logo | logo3d | card
  const [brandName, setBrandName] = useState('ResizePhoto')
  const [brandTag, setBrandTag] = useState('Neural Creative Studio')
  const [brandContact, setBrandContact] = useState('hello@example.com · +91 98765 43210')
  const [brandIcon, setBrandIcon] = useState('✦')
  const [brandPrimary, setBrandPrimary] = useState('#6366f1')
  const [brandBg, setBrandBg] = useState('#0f172a')

  // 3. Audio Studio
  const audioInputRef = useRef(null)
  const [audioFile, setAudioFile] = useState(null)
  const [audioDuration, setAudioDuration] = useState(0)
  const [trimStart, setTrimStart] = useState(0)
  const [trimEnd, setTrimEnd] = useState(10)
  const [voiceEnhance, setVoiceEnhance] = useState(false)
  const [noiseGate, setNoiseGate] = useState(false)
  const [audioOutUrl, setAudioOutUrl] = useState('')
  const [audioOutBytes, setAudioOutBytes] = useState(0)
  const [audioBusy, setAudioBusy] = useState(false)

  // 4. 3D Design Studio
  const c3dRef = useRef(null)
  const photo3dRef = useRef(null)
  const [t3dMode, setT3dMode] = useState('text') // text | mockup
  const [t3dText, setT3dText] = useState('PRO 3D')
  const [t3dColor, setT3dColor] = useState('#38bdf8')
  const [t3dDepth, setT3dDepth] = useState(14)
  const [t3dTilt, setT3dTilt] = useState(18)
  const [t3dImg, setT3dImg] = useState(null)

  // 5. My Projects Dashboard (auto-saved in localStorage)
  const [projects, setProjects] = useState(() => {
    try { return JSON.parse(window.localStorage.getItem(PROJECTS_KEY) || '[]') } catch { return [] }
  })

  useEffect(() => {
    try { window.localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects)) } catch { /* ignore */ }
  }, [projects])

  const saveProject = (kind, title, details) => {
    const item = {
      id: `prj-${Date.now()}`,
      kind,
      title,
      details,
      updatedAt: new Date().toLocaleString(),
    }
    setProjects((prev) => [item, ...prev].slice(0, 30))
    setNotice(`Saved "${title}" to My Projects (local auto-save).`)
  }

  // Render Graphic Design Canvas
  useEffect(() => {
    if (tab !== 'design' || !designCanvasRef.current) return
    const fmt = DESIGN_FORMATS.find((f) => f.id === designFmtId) || DESIGN_FORMATS[0]
    const canvas = designCanvasRef.current
    canvas.width = fmt.w
    canvas.height = fmt.h
    const ctx = canvas.getContext('2d')
    const grad = ctx.createLinearGradient(0, 0, fmt.w, fmt.h)
    grad.addColorStop(0, designC1)
    grad.addColorStop(1, designC2)
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, fmt.w, fmt.h)

    // Subtle geometric glow orbs
    const orb = ctx.createRadialGradient(fmt.w * 0.82, fmt.h * 0.22, 10, fmt.w * 0.82, fmt.h * 0.22, fmt.w * 0.42)
    orb.addColorStop(0, 'rgba(255,255,255,0.22)')
    orb.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = orb
    ctx.fillRect(0, 0, fmt.w, fmt.h)

    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'

    if (designBadge.trim()) {
      const bf = Math.max(18, Math.round(fmt.h * 0.042))
      ctx.font = `800 ${bf}px "Plus Jakarta Sans", sans-serif`
      const bw = ctx.measureText(designBadge.toUpperCase()).width + bf * 1.4
      const bh = bf * 1.75
      const by = fmt.h * 0.27
      ctx.fillStyle = designAccent
      ctx.beginPath()
      ctx.roundRect(fmt.w / 2 - bw / 2, by - bh / 2, bw, bh, bh / 2)
      ctx.fill()
      ctx.fillStyle = '#0f172a'
      ctx.fillText(designBadge.toUpperCase(), fmt.w / 2, by + 1)
    }

    const tf = Math.max(42, Math.round(Math.min(fmt.w * 0.088, fmt.h * 0.14)))
    ctx.fillStyle = '#ffffff'
    ctx.shadowColor = 'rgba(0,0,0,0.35)'
    ctx.shadowBlur = 18
    ctx.font = `800 ${tf}px "Plus Jakarta Sans", sans-serif`
    ctx.fillText(designTitle || 'TITLE', fmt.w / 2, fmt.h * 0.5, fmt.w * 0.88)

    ctx.shadowBlur = 0
    const sf = Math.max(20, Math.round(tf * 0.34))
    ctx.fillStyle = 'rgba(255,255,255,0.88)'
    ctx.font = `500 ${sf}px "Inter", sans-serif`
    ctx.fillText(designSub, fmt.w / 2, fmt.h * 0.66, fmt.w * 0.84)
  }, [tab, designFmtId, designTitle, designSub, designBadge, designC1, designC2, designAccent])

  // Render Logo / 3D Logo / Business Card Canvas
  useEffect(() => {
    if (tab !== 'brand' || !brandCanvasRef.current) return
    const c = brandCanvasRef.current
    const isCard = brandMode === 'card'
    c.width = isCard ? 1050 : 720
    c.height = isCard ? 600 : 720
    const ctx = c.getContext('2d')
    ctx.fillStyle = brandBg
    ctx.fillRect(0, 0, c.width, c.height)

    // Subtle accent bar on business card
    if (isCard) {
      ctx.fillStyle = brandPrimary
      ctx.fillRect(0, 0, 24, c.height)
      ctx.fillStyle = 'rgba(255,255,255,0.06)'
      ctx.beginPath()
      ctx.arc(c.width * 0.92, c.height * 0.2, 210, 0, Math.PI * 2)
      ctx.fill()

      ctx.textAlign = 'left'
      ctx.fillStyle = brandPrimary
      ctx.font = '800 54px sans-serif'
      ctx.fillText(brandIcon, 78, 175)
      ctx.fillStyle = '#ffffff'
      ctx.font = '800 62px "Plus Jakarta Sans", sans-serif'
      ctx.fillText(brandName || 'Brand', 78, 290, c.width - 140)
      ctx.fillStyle = 'rgba(255,255,255,0.75)'
      ctx.font = '500 28px "Inter", sans-serif'
      ctx.fillText(brandTag, 78, 348, c.width - 140)
      ctx.fillStyle = brandPrimary
      ctx.fillRect(78, 396, 180, 4)
      ctx.fillStyle = 'rgba(255,255,255,0.88)'
      ctx.font = '500 24px "JetBrains Mono", monospace'
      ctx.fillText(brandContact, 78, 462, c.width - 140)
    } else {
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      // Rounded icon cube
      const size = 210
      ctx.fillStyle = brandPrimary
      ctx.beginPath()
      ctx.roundRect(c.width / 2 - size / 2, 165, size, size, 48)
      ctx.fill()
      ctx.fillStyle = '#ffffff'
      ctx.font = '800 108px sans-serif'
      ctx.fillText(brandIcon, c.width / 2, 270)

      if (brandMode === 'logo3d') {
        ctx.font = '900 76px "Plus Jakarta Sans", sans-serif'
        for (let d = 12; d >= 1; d -= 1) {
          ctx.fillStyle = `rgba(15, 23, 42, ${0.28 + (12 - d) * 0.04})`
          ctx.fillText(brandName || 'Brand', c.width / 2 + d, 475 + d, 620)
        }
      }
      ctx.fillStyle = '#ffffff'
      ctx.font = '900 76px "Plus Jakarta Sans", sans-serif'
      ctx.fillText(brandName || 'Brand', c.width / 2, 475, 620)
      ctx.fillStyle = 'rgba(255,255,255,0.72)'
      ctx.font = '600 28px "Inter", sans-serif'
      ctx.fillText(brandTag.toUpperCase(), c.width / 2, 548, 600)
    }
  }, [tab, brandMode, brandName, brandTag, brandContact, brandIcon, brandPrimary, brandBg])

  // Render 3D Design Studio Canvas
  useEffect(() => {
    if (tab !== 'studio3d' || !c3dRef.current) return
    const c = c3dRef.current
    c.width = 900
    c.height = 600
    const ctx = c.getContext('2d')
    const grad = ctx.createRadialGradient(450, 260, 20, 450, 300, 560)
    grad.addColorStop(0, '#1e293b')
    grad.addColorStop(1, '#020617')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, c.width, c.height)

    // Subtle perspective grid floor
    ctx.strokeStyle = 'rgba(148,163,184,0.16)'
    ctx.lineWidth = 1.5
    for (let x = -4; x <= 4; x += 1) {
      ctx.beginPath()
      ctx.moveTo(450 + x * 60, 390)
      ctx.lineTo(450 + x * 190, 600)
      ctx.stroke()
    }

    if (t3dMode === 'text') {
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.font = '900 132px "Plus Jakarta Sans", sans-serif'
      for (let d = t3dDepth; d >= 1; d -= 1) {
        const shade = Math.max(20, 140 - d * 5)
        ctx.fillStyle = `rgb(${Math.round(shade * 0.4)}, ${Math.round(shade * 0.55)}, ${shade})`
        ctx.fillText(t3dText || '3D', 450 + d * 1.15, 290 + d * 1.15, 780)
      }
      ctx.fillStyle = t3dColor
      ctx.shadowColor = t3dColor
      ctx.shadowBlur = 24
      ctx.fillText(t3dText || '3D', 450, 290, 780)
      ctx.shadowBlur = 0
    } else if (t3dImg) {
      const tiltRad = (t3dTilt * Math.PI) / 180
      const ratio = Math.min(480 / t3dImg.naturalWidth, 340 / t3dImg.naturalHeight)
      const dw = t3dImg.naturalWidth * ratio
      const dh = t3dImg.naturalHeight * ratio
      ctx.save()
      ctx.translate(450, 290)
      ctx.transform(Math.cos(tiltRad * 0.6), Math.sin(tiltRad) * 0.14, -Math.sin(tiltRad) * 0.08, 1, 0, 0)
      // Extruded thickness edges
      for (let d = t3dDepth; d >= 1; d -= 1) {
        ctx.fillStyle = '#1e293b'
        ctx.fillRect(-dw / 2 + d, -dh / 2 + d * 0.5, dw, dh)
      }
      ctx.shadowColor = 'rgba(0,0,0,0.5)'
      ctx.shadowBlur = 32
      ctx.drawImage(t3dImg, -dw / 2, -dh / 2, dw, dh)
      ctx.restore()
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.65)'
      ctx.textAlign = 'center'
      ctx.font = '600 26px "Inter", sans-serif'
      ctx.fillText('Upload a photo on the right for a 3D Perspective Mockup', 450, 290)
    }
  }, [tab, t3dMode, t3dText, t3dColor, t3dDepth, t3dTilt, t3dImg])

  const downloadCanvas = (ref, filename) => {
    const url = ref.current?.toDataURL('image/png')
    if (!url) return
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
  }

  // Audio Studio: decode & trim / enhance / noise gate / convert to WAV
  const handleAudioUpload = async (f) => {
    if (!f) return
    setError('')
    setAudioOutUrl('')
    try {
      const AC = window.AudioContext || window.webkitAudioContext
      const ctx = new AC()
      const decoded = await ctx.decodeAudioData(await f.arrayBuffer())
      ctx.close?.().catch?.(() => {})
      setAudioFile(f)
      setAudioDuration(decoded.duration)
      setTrimStart(0)
      setTrimEnd(Number(Math.min(30, decoded.duration).toFixed(1)))
    } catch {
      setError('Could not decode this audio file. Try MP3, WAV, or M4A.')
    }
  }

  const processAudio = async () => {
    if (!audioFile) return
    setAudioBusy(true)
    setError('')
    try {
      const AC = window.AudioContext || window.webkitAudioContext
      const ctx = new AC()
      const decoded = await ctx.decodeAudioData(await audioFile.arrayBuffer())
      ctx.close?.().catch?.(() => {})

      const sr = decoded.sampleRate
      const s0 = Math.max(0, Math.floor(trimStart * sr))
      const s1 = Math.min(decoded.length, Math.max(s0 + sr * 0.2, Math.floor(trimEnd * sr)))
      const outLen = Math.max(1, s1 - s0)

      const offline = new OfflineAudioContext(decoded.numberOfChannels, outLen, sr)
      const sliced = offline.createBuffer(decoded.numberOfChannels, outLen, sr)
      for (let c = 0; c < decoded.numberOfChannels; c += 1) {
        const src = decoded.getChannelData(c)
        const dst = sliced.getChannelData(c)
        for (let i = 0; i < outLen; i += 1) {
          let v = src[s0 + i] || 0
          if (noiseGate && Math.abs(v) < 0.018) v *= 0.2
          dst[i] = v
        }
      }

      const source = offline.createBufferSource()
      source.buffer = sliced
      if (voiceEnhance) {
        const hp = offline.createBiquadFilter()
        hp.type = 'highpass'
        hp.frequency.value = 110
        const eq = offline.createBiquadFilter()
        eq.type = 'peaking'
        eq.frequency.value = 2600
        eq.gain.value = 5.5
        source.connect(hp)
        hp.connect(eq)
        eq.connect(offline.destination)
      } else {
        source.connect(offline.destination)
      }
      source.start(0)
      const rendered = await offline.startRendering()
      const wav = encodeStereoWav(rendered)
      const blob = new Blob([wav], { type: 'audio/wav' })
      if (audioOutUrl) URL.revokeObjectURL(audioOutUrl)
      setAudioOutUrl(URL.createObjectURL(blob))
      setAudioOutBytes(blob.size)
      setNotice('Audio processed cleanly as 16-bit WAV!')
    } catch (err) {
      setError(err?.message || 'Audio processing failed.')
    } finally {
      setAudioBusy(false)
    }
  }

  if (tab === 'design') {
    return (
      <div className="gd-suite-wrap">
        <div className="gd-suite-bar">
          {SUITE_TABS.map((item) => {
            const Icon = item.icon
            return (
              <button
                key={item.id}
                type="button"
                className={`tool-pill ${tab === item.id ? 'active' : ''}`}
                onClick={() => { setTab(item.id); setError(''); setNotice('') }}
              >
                <Icon size={13} /> <span>{item.label}</span>
              </button>
            )
          })}
        </div>
        <GraphicDesignStudio onSaveProject={saveProject} />
      </div>
    )
  }

  return (
    <div className="split-view">
      <div className="split-main">
        <div className="canvas-shell pro-toolkit-main">
          <div className="canvas-topbar">
            <div className="canvas-file-meta">
              <span className="meta-dot" />
              <strong>Creative Suite</strong>
              <span className="meta-sep">/</span>
              <span className="mono">DESIGN · BRAND · AUDIO · 3D</span>
            </div>
            <div className="toolkit-tabs" role="tablist">
              {SUITE_TABS.map((item) => {
                const Icon = item.icon
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={tab === item.id}
                    className={`tool-pill ${tab === item.id ? 'active' : ''}`}
                    onClick={() => { setTab(item.id); setError(''); setNotice('') }}
                  >
                    <Icon size={13} /> <span>{item.label}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="pro-toolkit-stage">
            {tab === 'design' && <canvas ref={designCanvasRef} className="toolkit-preview-img" />}
            {tab === 'brand' && <canvas ref={brandCanvasRef} className="toolkit-preview-img" />}
            {tab === 'studio3d' && <canvas ref={c3dRef} className="toolkit-preview-img" />}
            {tab === 'audio' && (
              <div className="canvas-empty-card">
                <button type="button" className="drop-icon-btn" onClick={() => audioInputRef.current?.click()}><Headphones size={26} /></button>
                <h2>{audioFile ? audioFile.name : 'Audio Studio (Local WAV Engine)'}</h2>
                <p>Trim, apply voice clarity EQ + gentle noise gate, and convert MP3/M4A/OGG/WAV cleanly in your browser.</p>
                {audioOutUrl ? (
                  <div className="toolkit-center-col">
                    <audio controls src={audioOutUrl} style={{ width: '100%', maxWidth: 360 }} />
                    <small className="mono">{formatBytes(audioOutBytes)} · 16-bit WAV</small>
                  </div>
                ) : (
                  <button type="button" className="btn-lime" onClick={() => audioInputRef.current?.click()}>
                    <Upload size={15} /> {audioFile ? 'Change Audio File' : 'Upload Audio File'}
                  </button>
                )}
              </div>
            )}
            {tab === 'projects' && (
              <div className="exif-table-card" style={{ width: 'min(620px, 100%)' }}>
                <h3 style={{ marginBottom: 12 }}>My Local Projects ({projects.length})</h3>
                {projects.length === 0 ? (
                  <p className="ins-muted">Save designs, logos, or 3D mockups using &quot;Save to Projects&quot; — auto-saved privately in your browser (localStorage).</p>
                ) : (
                  <div className="quick-jump-grid">
                    {projects.map((p) => (
                      <div key={p.id} className="quick-jump-btn" style={{ cursor: 'default' }}>
                        <FolderKanban size={14} />
                        <span><strong>{p.title}</strong><small>{p.kind} · {p.details} · {p.updatedAt}</small></span>
                        <button type="button" className="cmd-toast-close" onClick={() => setProjects((prev) => prev.filter((x) => x.id !== p.id))} aria-label="Delete project">
                          <Trash2 size={13} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <aside className="inspector">
        <input ref={audioInputRef} type="file" hidden accept="audio/*" onChange={(e) => { handleAudioUpload(e.target.files?.[0]); e.currentTarget.value = '' }} />
        <input
          ref={photo3dRef}
          type="file"
          hidden
          accept="image/*"
          onChange={async (e) => {
            const raw = e.target.files?.[0]
            e.currentTarget.value = ''
            if (!raw) return
            const f = isHeicFile(raw) ? await convertHeicToJpegFile(raw) : raw
            const u = URL.createObjectURL(f)
            const im = new Image()
            im.onload = () => { setT3dImg(im); setT3dMode('mockup'); URL.revokeObjectURL(u) }
            im.src = u
          }}
        />

        {tab === 'design' && (
          <section className="ins-card glow-card">
            <div className="ins-head"><span className="ins-kicker"><LayoutTemplate size={11} /> GRAPHIC DESIGN STUDIO</span></div>
            <div className="ratio-grid">
              {DESIGN_FORMATS.map((f) => (
                <button key={f.id} type="button" className={designFmtId === f.id ? 'active' : ''} onClick={() => setDesignFmtId(f.id)}>{f.label}</button>
              ))}
            </div>
            <div className="slider-stack" style={{ marginTop: 10 }}>
              <label className="ins-field"><span>Headline</span><div className="ins-input"><input value={designTitle} onChange={(e) => setDesignTitle(e.target.value)} /></div></label>
              <label className="ins-field"><span>Subtitle</span><div className="ins-input"><input value={designSub} onChange={(e) => setDesignSub(e.target.value)} /></div></label>
              <label className="ins-field"><span>Badge Pill</span><div className="ins-input"><input value={designBadge} onChange={(e) => setDesignBadge(e.target.value)} /></div></label>
              <div className="border-color-row"><small>Gradient Colors</small><div className="border-swatches"><input type="color" value={designC1} onChange={(e) => setDesignC1(e.target.value)} className="caption-color-pick" /><input type="color" value={designC2} onChange={(e) => setDesignC2(e.target.value)} className="caption-color-pick" /><input type="color" value={designAccent} onChange={(e) => setDesignAccent(e.target.value)} className="caption-color-pick" /></div></div>
            </div>
            <div className="ins-cta" style={{ marginTop: 12 }}>
              <button type="button" className="btn-lime full" onClick={() => downloadCanvas(designCanvasRef, `${designFmtId}-design.png`)}><ArrowDownToLine size={14} /> Download Design PNG</button>
              <button type="button" className="btn-ghost full" onClick={() => saveProject('Graphic Design', designTitle || 'Untitled Design', designFmtId)}><Sparkles size={13} /> Save to Projects</button>
            </div>
          </section>
        )}

        {tab === 'brand' && (
          <section className="ins-card glow-card">
            <div className="ins-head"><span className="ins-kicker"><Briefcase size={11} /> LOGO &amp; BRANDING</span></div>
            <div className="seg-mini" style={{ width: '100%', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', marginBottom: 10 }}>
              <button type="button" className={brandMode === 'logo' ? 'active' : ''} onClick={() => setBrandMode('logo')}>Logo</button>
              <button type="button" className={brandMode === 'logo3d' ? 'active' : ''} onClick={() => setBrandMode('logo3d')}>3D Logo</button>
              <button type="button" className={brandMode === 'card' ? 'active' : ''} onClick={() => setBrandMode('card')}>Card</button>
            </div>
            <div className="photo-sticker-grid" style={{ gridTemplateColumns: 'repeat(8, 1fr)', marginBottom: 10 }}>
              {BRAND_ICONS.map((ic) => (
                <button key={ic} type="button" className={`photo-sticker-tile ${brandIcon === ic ? 'active' : ''}`} style={{ height: 30, fontSize: 14 }} onClick={() => setBrandIcon(ic)}>{ic}</button>
              ))}
            </div>
            <div className="slider-stack">
              <label className="ins-field"><span>Brand Name</span><div className="ins-input"><input value={brandName} onChange={(e) => setBrandName(e.target.value)} /></div></label>
              <label className="ins-field"><span>Tagline</span><div className="ins-input"><input value={brandTag} onChange={(e) => setBrandTag(e.target.value)} /></div></label>
              {brandMode === 'card' && (
                <label className="ins-field"><span>Contact Line</span><div className="ins-input"><input value={brandContact} onChange={(e) => setBrandContact(e.target.value)} /></div></label>
              )}
              <div className="border-color-row"><small>Brand / BG Colors</small><div className="border-swatches"><input type="color" value={brandPrimary} onChange={(e) => setBrandPrimary(e.target.value)} className="caption-color-pick" /><input type="color" value={brandBg} onChange={(e) => setBrandBg(e.target.value)} className="caption-color-pick" /></div></div>
            </div>
            <div className="ins-cta" style={{ marginTop: 12 }}>
              <button type="button" className="btn-lime full" onClick={() => downloadCanvas(brandCanvasRef, `${brandMode}-${brandName.toLowerCase().replace(/\s+/g, '-') || 'brand'}.png`)}><ArrowDownToLine size={14} /> Download {brandMode === 'card' ? 'Business Card' : 'Logo'} PNG</button>
              <button type="button" className="btn-ghost full" onClick={() => saveProject('Logo & Brand', brandName || 'Brand', brandMode)}><Sparkles size={13} /> Save to Projects</button>
            </div>
          </section>
        )}

        {tab === 'audio' && (
          <section className="ins-card glow-card">
            <div className="ins-head"><span className="ins-kicker"><Headphones size={11} /> AUDIO CUTTER &amp; ENHANCER</span></div>
            <div className="slider-stack">
              <label className="slider-field"><span>Trim Start <b className="mono">{trimStart.toFixed(1)}s</b></span><input type="range" min="0" max={Math.max(1, audioDuration - 0.5)} step="0.1" value={trimStart} onChange={(e) => setTrimStart(Number(e.target.value))} disabled={!audioFile} /></label>
              <label className="slider-field"><span>Trim End <b className="mono">{trimEnd.toFixed(1)}s</b></span><input type="range" min="0.5" max={Math.max(1, audioDuration || 10)} step="0.1" value={trimEnd} onChange={(e) => setTrimEnd(Number(e.target.value))} disabled={!audioFile} /></label>
            </div>
            <label className="tile-wm-toggle"><input type="checkbox" checked={voiceEnhance} onChange={(e) => setVoiceEnhance(e.target.checked)} /><span>Voice Enhancer EQ (High-pass + Clarity)</span></label>
            <label className="tile-wm-toggle"><input type="checkbox" checked={noiseGate} onChange={(e) => setNoiseGate(e.target.checked)} /><span>Light Noise Gate (soft hum reduction)</span></label>
            <div className="ins-cta" style={{ marginTop: 12 }}>
              <button type="button" className="btn-lime full" disabled={!audioFile || audioBusy} onClick={processAudio}>{audioBusy ? 'Processing…' : 'Trim & Convert to WAV →'}</button>
              {audioOutUrl && (
                <a className="btn-cyan full" href={audioOutUrl} download="edited-audio.wav" style={{ textDecoration: 'none', justifyContent: 'center' }}><ArrowDownToLine size={14} /> Download WAV</a>
              )}
            </div>
          </section>
        )}

        {tab === 'studio3d' && (
          <section className="ins-card glow-card">
            <div className="ins-head"><span className="ins-kicker"><Box size={11} /> 3D DESIGN STUDIO</span></div>
            <div className="toggle-pair" style={{ marginTop: 0, marginBottom: 10 }}>
              <button type="button" className={t3dMode === 'text' ? 'active' : ''} onClick={() => setT3dMode('text')}>3D Text</button>
              <button type="button" className={t3dMode === 'mockup' ? 'active' : ''} onClick={() => setT3dMode('mockup')}>3D Mockup</button>
            </div>
            {t3dMode === 'text' ? (
              <div className="slider-stack">
                <label className="ins-field"><span>3D Text</span><div className="ins-input"><input value={t3dText} onChange={(e) => setT3dText(e.target.value)} maxLength={16} /></div></label>
                <div className="border-color-row"><small>Glow Color</small><input type="color" value={t3dColor} onChange={(e) => setT3dColor(e.target.value)} className="caption-color-pick" /></div>
              </div>
            ) : (
              <button type="button" className="logo-upload-btn" onClick={() => photo3dRef.current?.click()} style={{ marginBottom: 10 }}>
                <Upload size={14} /> {t3dImg ? 'Change Mockup Photo' : 'Upload Photo for 3D Mockup'}
              </button>
            )}
            <div className="slider-stack" style={{ marginTop: 10 }}>
              <label className="slider-field"><span>3D Depth <b className="mono">{t3dDepth}px</b></span><input type="range" min="4" max="28" value={t3dDepth} onChange={(e) => setT3dDepth(Number(e.target.value))} /></label>
              {t3dMode === 'mockup' && (
                <label className="slider-field"><span>Tilt Angle <b className="mono">{t3dTilt}°</b></span><input type="range" min="-35" max="35" value={t3dTilt} onChange={(e) => setT3dTilt(Number(e.target.value))} /></label>
              )}
            </div>
            <div className="ins-cta" style={{ marginTop: 12 }}>
              <button type="button" className="btn-lime full" onClick={() => downloadCanvas(c3dRef, `3d-${t3dMode}.png`)}><ArrowDownToLine size={14} /> Download 3D PNG</button>
              <button type="button" className="btn-ghost full" onClick={() => saveProject('3D Design', t3dMode === 'text' ? t3dText : '3D Mockup', `Depth ${t3dDepth}px`)}><Sparkles size={13} /> Save to Projects</button>
            </div>
          </section>
        )}

        {tab === 'projects' && (
          <section className="ins-card glow-card">
            <div className="ins-head"><span className="ins-kicker"><FolderKanban size={11} /> AUTO-SAVE STATUS</span></div>
            <p className="ins-muted">All projects save privately to browser storage. Cloud Login, Sync Storage &amp; Team Share require connecting a backend (e.g. Firebase).</p>
          </section>
        )}

        {notice && <p className="ins-hint" style={{ color: 'var(--accent)', marginTop: 8 }}>{notice}</p>}
        {error && <p className="ins-error" role="alert">{error}</p>}
      </aside>
    </div>
  )
}
