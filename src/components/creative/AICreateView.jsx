import { useEffect, useRef, useState } from 'react'
import {
  ArrowDownToLine,
  BookOpen,
  Check,
  Clapperboard,
  Copy,
  Image as ImageIcon,
  Pause,
  Play,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Upload,
  Volume2,
  Wand2,
} from 'lucide-react'
import { getSupportedVideoFormats } from '../../lib/videoProcessor'
import { convertHeicToJpegFile, isHeicFile } from '../../lib/heicConverter'
import { formatBytes } from '../../lib/presets'

const CREATE_TABS = [
  { id: 'photo-video', label: 'Photo → AI Video', icon: Clapperboard },
  { id: 'wallpaper', label: 'Wallpaper Maker', icon: ImageIcon },
  { id: 'story', label: 'Story & Drama', icon: BookOpen },
  { id: 'voice', label: 'AI Voiceover', icon: Volume2 },
]

const MOTION_STYLES = [
  { id: 'zoom-in', label: 'Cinematic Zoom In' },
  { id: 'zoom-out', label: 'Epic Zoom Out' },
  { id: 'pan-lr', label: 'Slow Pan L → R' },
  { id: 'tilt-up', label: 'Hero Tilt Up' },
  { id: 'pulse', label: 'Beat Pulse' },
  { id: 'dream', label: 'Floating Drift' },
]

const PARTICLE_STYLES = [
  { id: 'sparkles', label: 'Gold Sparkles' },
  { id: 'snow', label: 'Soft Snow' },
  { id: 'neon', label: 'Neon Dust' },
  { id: 'none', label: 'Clean (None)' },
]

const WALLPAPER_THEMES = [
  { id: 'aurora', label: 'Aurora Mesh', c1: '#090d16', c2: '#6366f1', c3: '#22d3ee', c4: '#a855f7' },
  { id: 'sunset', label: 'Sunset Dunes', c1: '#1a0a1f', c2: '#f97316', c3: '#ec4899', c4: '#fbbf24' },
  { id: 'cyber', label: 'Cyber Grid', c1: '#05070e', c2: '#06b6d4', c3: '#8b5cf6', c4: '#f43f5e' },
  { id: 'emerald', label: 'Cosmic Forest', c1: '#041210', c2: '#10b981', c3: '#06b6d4', c4: '#3b82f6' },
  { id: 'royal', label: 'Royal Gold', c1: '#140c04', c2: '#d97706', c3: '#fbbf24', c4: '#78350f' },
  { id: 'pearl', label: 'Liquid Glass', c1: '#eef2ff', c2: '#818cf8', c3: '#38bdf8', c4: '#f472b6' },
]

const STORY_GENRES = [
  { id: 'drama', label: 'Short Drama' },
  { id: 'reel', label: 'Viral Reel Hook' },
  { id: 'motivation', label: 'Motivation' },
  { id: 'suspense', label: 'Horror / Suspense' },
  { id: 'comedy', label: 'Comedy Skit' },
  { id: 'ad', label: 'Product Promo' },
]

function seededRandom(seed) {
  let s = seed % 2147483647
  if (s <= 0) s += 2147483646
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

function buildLocalScript(topic, genre, lang) {
  const subject = (topic || 'a dreamer chasing success').trim()
  const isHi = lang === 'hinglish'
  const templates = {
    drama: [
      { scene: 'Scene 1 · Hook (0–3s)', visual: `Close-up moody shot of ${subject}, dramatic rim lighting, slow zoom in.`, line: isHi ? `"Sabne kaha tha ye mushkil hai… par kisi ne mera junoon nahi dekha."` : `"Everyone said it was impossible… until they saw what happened next."` },
      { scene: 'Scene 2 · Twist (3–9s)', visual: `Fast montage transition, rain drops & neon reflection, warm amber grade.`, line: isHi ? `"Ek chhota sa faisla — aur poori kahani palat gayi."` : `"One quiet decision changed the entire story overnight."` },
      { scene: 'Scene 3 · Climax (9–15s)', visual: `Wide golden-hour shot looking upward, soft lens flare, epic swell.`, line: isHi ? `"Aaj unhi logon ne taali bajayi. Apni kahani khud likho."` : `"Never ask permission to shine. Part 2 dropping soon."` },
    ],
    reel: [
      { scene: 'Hook (0–2s)', visual: `High-energy zoom punch on ${subject}, bold kinetic caption.`, line: isHi ? `"Stop scrolling! Ye 3 cheezein ${subject} ke baare me koi nahi batata:"` : `"Stop scrolling! Nobody tells you this about ${subject}:"` },
      { scene: 'Value (2–10s)', visual: `Clean 3-beat split cuts with subtle glow & progress bar.`, line: isHi ? `"Pehla: consistency. Doosra: smart tools. Teesra: zero excuses."` : `"One: start simple. Two: automate the boring work. Three: ship daily."` },
      { scene: 'CTA (10–14s)', visual: `Bright smile / logo card, pulsing arrow icon.`, line: isHi ? `"Save kar lo ye reel aur uss dost ko bhejo jisko zaroorat hai!"` : `"Save this reel & send it to someone who needs it today!"` },
    ],
    motivation: [
      { scene: 'Scene 1 (0–4s)', visual: `Silhouette at sunrise, misty mountain backdrop, slow drift.`, line: isHi ? `"Thakna mana nahi hai… bas rukna mana hai."` : `"Rest if you must, just don't quit when it gets quiet."` },
      { scene: 'Scene 2 (4–10s)', visual: `Hands working late under warm desk lamp, cinematic grain.`, line: isHi ? `"${subject} — aaj ka chhota kadam kal ki sabse badi jeet banega."` : `"Every small step toward ${subject} compounds into something unstoppable."` },
      { scene: 'Scene 3 (10–15s)', visual: `Golden sunrise burst, inspiring clean typography overlay.`, line: isHi ? `"Utho, banao, aur duniya ko dikha do."` : `"Show up today. Your future self is watching."` },
    ],
    suspense: [
      { scene: 'Scene 1 (0–3s)', visual: `Dim flickering hallway, cool teal shadows, eerie stillness.`, line: isHi ? `"Raat ke 2:14 baje… ${subject} ko ek ajeeb aawaz aayi."` : `"At 2:14 AM, ${subject} noticed the door was already open."` },
      { scene: 'Scene 2 (3–9s)', visual: `Slow camera pan toward closed window, subtle film grain.`, line: isHi ? `"Phone pe message aaya: 'Peeche mat dekhna.'"` : `"A text lit up the screen: 'Whatever you do, don't look back.'"` },
      { scene: 'Scene 3 (9–14s)', visual: `Sudden cut to black with whisper fade-out.`, line: isHi ? `"Part 2 chahiye to comment me likho 'NEXT'…"` : `"Follow for Part 2 — if you dare."` },
    ],
    comedy: [
      { scene: 'Setup (0–3s)', visual: `Exaggerated close-up reaction shot on ${subject}, bright punchy grade.`, line: isHi ? `"Dost: Bhai bas 2 minute ka kaam hai."` : `"Friend: Bro it'll literally take 2 minutes."` },
      { scene: 'Punchline (3–9s)', visual: `Time-lapse chaos montage, rapid zoom cuts.`, line: isHi ? `"3 ghante baad bhi ${subject} Google se pooch raha hai 'ye kya ho gaya'."` : `"3 hours later: ${subject} questioning every life choice."` },
      { scene: 'Outro (9–12s)', visual: `Freeze frame with classic B&W filter + laugh badge.`, line: isHi ? `"Tag karo apne uss ek dost ko!"` : `"Tag that one friend immediately!"` },
    ],
    ad: [
      { scene: 'Hook (0–3s)', visual: `Sleek macro reveal of ${subject}, glowing studio sweep.`, line: isHi ? `"Ab ${subject} ka level up — bina mehnat, bina watermark!"` : `"Meet the smarter way to upgrade ${subject}."` },
      { scene: 'Proof (3–9s)', visual: `Before/After wipe slider showing instant crisp upgrade.`, line: isHi ? `"Fast, clean, aur bilkul free — laptop ya mobile dono par."` : `"Fast, effortless, and built to look cinematic anywhere."` },
      { scene: 'CTA (9–13s)', visual: `Clean dark glass end card with bright button graphic.`, line: isHi ? `"Abhi try karo aur khud farq dekho!"` : `"Try it free today — no sign-up required."` },
    ],
  }
  return templates[genre] || templates.drama
}

export function AICreateView({ initialTab = 'photo-video' }) {
  const [tab, setTab] = useState(initialTab)
  useEffect(() => { setTab(initialTab) }, [initialTab])

  // ---------------- 1. PHOTO -> ANIMATED VIDEO / REEL ----------------
  const pvInputRef = useRef(null)
  const pvCanvasRef = useRef(null)
  const pvImgRef = useRef(null)
  const [pvUrl, setPvUrl] = useState('')
  const [pvMotion, setPvMotion] = useState('zoom-in')
  const [pvParticle, setPvParticle] = useState('sparkles')
  const [pvRatio, setPvRatio] = useState('9:16')
  const [pvDuration, setPvDuration] = useState(5)
  const [pvTitle, setPvTitle] = useState('AI MAGIC REEL')
  const [pvSub, setPvSub] = useState('Created locally · Zero watermark')
  const [pvExporting, setPvExporting] = useState(false)
  const [pvProgress, setPvProgress] = useState(0)
  const [pvOutUrl, setPvOutUrl] = useState('')
  const [pvOutMeta, setPvOutMeta] = useState(null)
  const [pvError, setPvError] = useState('')

  useEffect(() => {
    if (!pvUrl) return
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => { pvImgRef.current = img }
    img.src = pvUrl
  }, [pvUrl])

  const drawMotionFrame = (ctx, img, w, h, p, elapsedSec) => {
    ctx.fillStyle = '#07080d'
    ctx.fillRect(0, 0, w, h)
    if (!img) return

    let z = 1
    let dx = 0
    let dy = 0
    if (pvMotion === 'zoom-in') z = 1 + p * 0.24
    else if (pvMotion === 'zoom-out') z = 1.26 - p * 0.26
    else if (pvMotion === 'pan-lr') { z = 1.22; dx = (p - 0.5) * 0.16 * w }
    else if (pvMotion === 'tilt-up') { z = 1.22; dy = (0.5 - p) * 0.14 * h }
    else if (pvMotion === 'pulse') z = 1.08 + Math.abs(Math.sin(elapsedSec * 4.2)) * 0.08
    else if (pvMotion === 'dream') { z = 1.15; dx = Math.sin(elapsedSec * 1.1) * 0.04 * w; dy = Math.cos(elapsedSec * 0.9) * 0.03 * h }

    const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight) * z
    const dw = img.naturalWidth * scale
    const dh = img.naturalHeight * scale
    ctx.save()
    ctx.filter = 'contrast(1.08) saturate(1.14)'
    ctx.drawImage(img, (w - dw) / 2 + dx, (h - dh) / 2 + dy, dw, dh)
    ctx.restore()

    // Subtle cinematic vignette & gradient for text readability
    const vig = ctx.createLinearGradient(0, h * 0.5, 0, h)
    vig.addColorStop(0, 'transparent')
    vig.addColorStop(1, 'rgba(6,8,14,0.72)')
    ctx.fillStyle = vig
    ctx.fillRect(0, 0, w, h)

    // Animated Particles
    if (pvParticle !== 'none') {
      const count = 42
      for (let i = 0; i < count; i += 1) {
        const seedX = ((i * 97.3) % 100) / 100
        const seedY = ((i * 53.7) % 100) / 100
        const speed = 0.08 + (i % 5) * 0.035
        const px = ((seedX + Math.sin(elapsedSec * 0.7 + i) * 0.03) + 1) % 1 * w
        const py = pvParticle === 'snow'
          ? ((seedY + elapsedSec * speed) % 1) * h
          : ((seedY - elapsedSec * speed + 10) % 1) * h
        const rad = 1.8 + (i % 4) * 1.2
        ctx.fillStyle = pvParticle === 'sparkles'
          ? `rgba(253, 224, 71, ${0.35 + Math.abs(Math.sin(elapsedSec * 3 + i)) * 0.55})`
          : pvParticle === 'neon'
            ? (i % 2 === 0 ? 'rgba(34,211,238,0.68)' : 'rgba(168,85,247,0.68)')
            : 'rgba(255,255,255,0.62)'
        ctx.beginPath()
        ctx.arc(px, py, rad, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    // Animated Title & Subtitle
    const titleFade = Math.min(1, elapsedSec * 2)
    if (pvTitle.trim()) {
      ctx.save()
      ctx.globalAlpha = titleFade
      const fs = Math.max(24, Math.round(Math.min(w, h) * 0.068))
      ctx.font = `800 ${fs}px "Plus Jakarta Sans", sans-serif`
      ctx.textAlign = 'center'
      ctx.fillStyle = '#ffffff'
      ctx.shadowColor = 'rgba(0,0,0,0.65)'
      ctx.shadowBlur = 16
      ctx.fillText(pvTitle.trim(), w / 2, h - (pvSub.trim() ? fs * 2.1 : fs * 1.4), w - 48)
      ctx.restore()
    }
    if (pvSub.trim()) {
      ctx.save()
      ctx.globalAlpha = Math.min(1, Math.max(0, (elapsedSec - 0.35) * 1.8))
      const fs = Math.max(14, Math.round(Math.min(w, h) * 0.032))
      ctx.font = `600 ${fs}px "Inter", sans-serif`
      ctx.textAlign = 'center'
      ctx.fillStyle = '#c7d2fe'
      ctx.fillText(pvSub.trim(), w / 2, h - fs * 1.9, w - 48)
      ctx.restore()
    }

    // Sleek Bottom Progress Bar
    const bh = Math.max(4, Math.round(h * 0.008))
    ctx.fillStyle = 'rgba(255,255,255,0.22)'
    ctx.fillRect(0, h - bh, w, bh)
    const pg = ctx.createLinearGradient(0, 0, w, 0)
    pg.addColorStop(0, '#6366f1'); pg.addColorStop(0.5, '#a855f7'); pg.addColorStop(1, '#22d3ee')
    ctx.fillStyle = pg
    ctx.fillRect(0, h - bh, w * Math.max(0, Math.min(1, p)), bh)
  }

  // Live animation preview loop
  useEffect(() => {
    if (tab !== 'photo-video' || !pvUrl || pvExporting) return undefined
    let raf = 0
    const start = performance.now()
    const loop = (now) => {
      const c = pvCanvasRef.current
      if (c && pvImgRef.current) {
        const w = pvRatio === '16:9' ? 960 : 540
        const h = pvRatio === '16:9' ? 540 : pvRatio === '1:1' ? 540 : 960
        if (c.width !== w || c.height !== h) { c.width = w; c.height = h }
        const elapsed = ((now - start) / 1000) % pvDuration
        drawMotionFrame(c.getContext('2d'), pvImgRef.current, w, h, elapsed / pvDuration, elapsed)
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, pvUrl, pvMotion, pvParticle, pvRatio, pvDuration, pvTitle, pvSub, pvExporting])

  const exportPhotoVideo = async () => {
    if (!pvImgRef.current || pvExporting) return
    if (typeof MediaRecorder === 'undefined') {
      setPvError('MediaRecorder not supported in this browser.')
      return
    }
    setPvExporting(true)
    setPvError('')
    setPvProgress(0)
    try {
      const outW = pvRatio === '16:9' ? 1280 : 720
      const outH = pvRatio === '16:9' ? 720 : pvRatio === '1:1' ? 720 : 1280
      const c = document.createElement('canvas')
      c.width = outW; c.height = outH
      const ctx = c.getContext('2d')
      const stream = c.captureStream(30)
      const mime = getSupportedVideoFormats()[0]?.mime || 'video/webm'
      const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 3_000_000 })
      const chunks = []
      recorder.ondataavailable = (e) => { if (e.data?.size > 0) chunks.push(e.data) }

      const start = performance.now()
      const totalMs = pvDuration * 1000

      await new Promise((resolve, reject) => {
        recorder.onerror = () => reject(new Error('Video encoding failed.'))
        recorder.onstop = resolve
        recorder.start(150)
        const tick = (now) => {
          const elapsedMs = now - start
          const p = Math.min(1, elapsedMs / totalMs)
          drawMotionFrame(ctx, pvImgRef.current, outW, outH, p, elapsedMs / 1000)
          setPvProgress(Math.round(p * 100))
          if (elapsedMs < totalMs) requestAnimationFrame(tick)
          else recorder.stop()
        }
        requestAnimationFrame(tick)
      })

      stream.getTracks().forEach((t) => t.stop())
      const ext = mime.includes('mp4') ? 'mp4' : 'webm'
      const blob = new Blob(chunks, { type: mime.split(';')[0] })
      if (pvOutUrl) URL.revokeObjectURL(pvOutUrl)
      setPvOutUrl(URL.createObjectURL(blob))
      setPvOutMeta({ size: blob.size, ext })
    } catch (err) {
      setPvError(err.message || 'Could not export video.')
    } finally {
      setPvExporting(false)
    }
  }

  // ---------------- 2. WALLPAPER GENERATOR ----------------
  const wpCanvasRef = useRef(null)
  const [wpThemeId, setWpThemeId] = useState('aurora')
  const [wpSeed, setWpSeed] = useState(42)
  const [wpSize, setWpSize] = useState('phone') // phone | desktop | square
  const [wpText, setWpText] = useState('')

  useEffect(() => {
    if (tab !== 'wallpaper' || !wpCanvasRef.current) return
    const theme = WALLPAPER_THEMES.find((t) => t.id === wpThemeId) || WALLPAPER_THEMES[0]
    const w = wpSize === 'desktop' ? 1920 : 1080
    const h = wpSize === 'desktop' ? 1080 : wpSize === 'square' ? 1080 : 1920
    const c = wpCanvasRef.current
    c.width = w; c.height = h
    const ctx = c.getContext('2d')
    const rand = seededRandom(wpSeed)

    ctx.fillStyle = theme.c1
    ctx.fillRect(0, 0, w, h)

    // Layered smooth luminous mesh blobs
    const colors = [theme.c2, theme.c3, theme.c4]
    for (let i = 0; i < 6; i += 1) {
      const bx = rand() * w
      const by = rand() * h
      const br = Math.min(w, h) * (0.42 + rand() * 0.48)
      const g = ctx.createRadialGradient(bx, by, 10, bx, by, br)
      g.addColorStop(0, colors[i % colors.length])
      g.addColorStop(1, 'transparent')
      ctx.globalAlpha = wpThemeId === 'pearl' ? 0.52 : 0.48
      ctx.fillStyle = g
      ctx.fillRect(0, 0, w, h)
    }
    ctx.globalAlpha = 1

    // Subtle geometric accent for cyber
    if (wpThemeId === 'cyber') {
      ctx.strokeStyle = 'rgba(34,211,238,0.16)'
      ctx.lineWidth = 2
      for (let x = 0; x <= w; x += 90) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke() }
      for (let y = 0; y <= h; y += 90) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke() }
    }

    // Crisp starlight sparkles
    for (let i = 0; i < 140; i += 1) {
      const sx = rand() * w
      const sy = rand() * h
      const sr = 0.8 + rand() * 2.2
      ctx.fillStyle = wpThemeId === 'pearl' ? 'rgba(99,102,241,0.32)' : `rgba(255,255,255,${0.2 + rand() * 0.55})`
      ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill()
    }

    // Optional Quote / Clock Heading
    if (wpText.trim()) {
      ctx.save()
      const fs = Math.round(Math.min(w, h) * 0.085)
      ctx.font = `800 ${fs}px "Plus Jakarta Sans", sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = wpThemeId === 'pearl' ? '#0f172a' : '#ffffff'
      ctx.shadowColor = 'rgba(0,0,0,0.35)'
      ctx.shadowBlur = 24
      ctx.fillText(wpText.trim(), w / 2, h / 2, w - 120)
      ctx.restore()
    }
  }, [tab, wpThemeId, wpSeed, wpSize, wpText])

  const downloadWallpaper = () => {
    const c = wpCanvasRef.current
    if (!c) return
    c.toBlob((blob) => {
      if (!blob) return
      const a = document.createElement('a')
      const url = URL.createObjectURL(blob)
      a.href = url
      a.download = `resizephoto-wallpaper-${wpThemeId}-${wpSize}.png`
      a.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    }, 'image/png')
  }

  // ---------------- 3. STORY / SHORT DRAMA & 4. VOICE ----------------
  const [storyTopic, setStoryTopic] = useState('A young creator building their dream app')
  const [storyGenre, setStoryGenre] = useState('drama')
  const [storyLang, setStoryLang] = useState('hinglish')
  const [scenes, setScenes] = useState(() => buildLocalScript('A young creator building their dream app', 'drama', 'hinglish'))
  const [copiedScript, setCopiedScript] = useState(false)
  const [voiceText, setVoiceText] = useState('Namaste! Welcome to ResizePhoto Neural Studio. Apna photo ya video upload kijiye aur instant HD result paaiye.')
  const [voiceLang, setVoiceLang] = useState('hi-IN')
  const [voiceRate, setVoiceRate] = useState(1)
  const [speaking, setSpeaking] = useState(false)

  const speakText = (txt) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
    window.speechSynthesis.cancel()
    const utter = new SpeechSynthesisUtterance(txt)
    utter.lang = voiceLang
    utter.rate = voiceRate
    utter.onend = () => setSpeaking(false)
    utter.onerror = () => setSpeaking(false)
    setSpeaking(true)
    window.speechSynthesis.speak(utter)
  }

  const stopSpeech = () => {
    window.speechSynthesis?.cancel()
    setSpeaking(false)
  }

  const copyScript = async () => {
    const text = scenes.map((s) => `${s.scene}\nVisual: ${s.visual}\nVoice: ${s.line}`).join('\n\n')
    await navigator.clipboard.writeText(text).catch(() => {})
    setCopiedScript(true)
    window.setTimeout(() => setCopiedScript(false), 1800)
  }

  return (
    <div className="split-view">
      <div className="split-main">
        {/* Sub-tool Switcher */}
        <div className="creator-switcher ai-create-tabs" role="tablist">
          {CREATE_TABS.map((t) => {
            const Icon = t.icon
            return (
              <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className={tab === t.id ? 'active' : ''} onClick={() => setTab(t.id)}>
                <Icon size={14} /> <span>{t.label}</span>
              </button>
            )
          })}
        </div>

        {/* Honest Capability Notice */}
        <div className="ai-honest-bar">
          <ShieldCheck size={14} />
          <span>
            <strong>Free On-Device Mode:</strong> Motion Photo→Video reels, 4K Wallpapers, Script Generator &amp; Browser Voiceover run free with zero watermarks.
            <em> (Full generative neural video like Veo/Sora requires a cloud GPU API key.)</em>
          </span>
        </div>

        {/* TAB 1: PHOTO -> ANIMATED VIDEO */}
        {tab === 'photo-video' && (
          <div className="canvas-shell">
            {!pvUrl ? (
              <div className="canvas-empty">
                <div className="canvas-empty-card">
                  <button type="button" className="drop-icon-btn" onClick={() => pvInputRef.current?.click()}>
                    <Clapperboard size={26} />
                  </button>
                  <h2>Photo → Animated Video / Reel</h2>
                  <p>Upload any photo and turn it into a smooth animated Reel/Short with cinematic camera motion, sparkles/snow particles, title text &amp; progress bar!</p>
                  <div className="empty-actions">
                    <button type="button" className="btn-lime" onClick={() => pvInputRef.current?.click()}>
                      <Upload size={15} /> Upload Your Photo
                    </button>
                  </div>
                  <div className="sample-strip">
                    <span>OR TEST INSTANTLY:</span>
                    <div className="sample-buttons">
                      <button type="button" onClick={() => setPvUrl('/demo-portrait.jpg')}><Sparkles size={12} /> Demo Portrait Reel</button>
                      <button type="button" onClick={() => setPvUrl('/demo-landscape.jpg')}><Sparkles size={12} /> Demo Landscape</button>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <>
                <div className="canvas-topbar">
                  <div className="canvas-file-meta">
                    <span className="meta-dot" />
                    <strong>Live Animated Reel ({pvRatio} · {pvDuration}s)</strong>
                  </div>
                  <button type="button" className="tool-pill" onClick={() => pvInputRef.current?.click()}>
                    <Upload size={13} /> <span>Change Photo</span>
                  </button>
                </div>
                <div className="canvas-stage">
                  <div className="avatar-stage-wrap">
                    <canvas ref={pvCanvasRef} className="creator-canvas" />
                    {pvExporting && (
                      <div className="ai-progress-overlay">
                        <div className="neural-ring" />
                        <strong>Rendering animated reel…</strong>
                        <div className="overlay-bar"><span style={{ width: `${pvProgress}%` }} /></div>
                        <small className="mono">{pvProgress}%</small>
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}
            <input ref={pvInputRef} type="file" hidden accept="image/*" onChange={async (e) => {
              const f = e.target.files?.[0]
              e.currentTarget.value = ''
              if (!f) return
              setPvError('')
              try {
                const usable = isHeicFile(f) ? await convertHeicToJpegFile(f) : f
                setPvUrl(URL.createObjectURL(usable))
                setPvOutUrl('')
              } catch (err) {
                setPvError(err?.message || 'Could not load photo.')
              }
            }} />
          </div>
        )}

        {/* TAB 2: WALLPAPER GENERATOR */}
        {tab === 'wallpaper' && (
          <div className="canvas-shell">
            <div className="canvas-topbar">
              <div className="canvas-file-meta">
                <span className="meta-dot" />
                <strong>Procedural HD Wallpaper ({wpSize === 'desktop' ? '1920×1080' : wpSize === 'square' ? '1080×1080' : '1080×1920'})</strong>
              </div>
              <button type="button" className="tool-pill active" onClick={() => setWpSeed((s) => s + 17)}>
                <RefreshCw size={13} /> <span>Remix Pattern</span>
              </button>
            </div>
            <div className="canvas-stage">
              <canvas ref={wpCanvasRef} className="creator-canvas" />
            </div>
          </div>
        )}

        {/* TAB 3: STORY & SHORT DRAMA SCRIPT STUDIO */}
        {tab === 'story' && (
          <div className="canvas-shell story-board">
            <div className="canvas-topbar">
              <div className="canvas-file-meta">
                <span className="meta-dot" />
                <strong>Scene-by-Scene Story &amp; Short Drama Builder</strong>
              </div>
              <button type="button" className="tool-pill" onClick={copyScript}>
                {copiedScript ? <Check size={13} /> : <Copy size={13} />} <span>{copiedScript ? 'Copied' : 'Copy Script'}</span>
              </button>
            </div>
            <div className="story-scenes">
              {scenes.map((sc) => (
                <article key={sc.scene} className="story-scene-card">
                  <span className="story-badge mono">{sc.scene}</span>
                  <p className="story-visual"><strong>Visual / Camera:</strong> {sc.visual}</p>
                  <p className="story-line">{sc.line}</p>
                  <button
                    type="button"
                    className="tool-pill"
                    onClick={() => speakText(sc.line.replaceAll('"', ''))}
                  >
                    <Volume2 size={12} /> <span>Preview Voice</span>
                  </button>
                </article>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: BROWSER AI VOICEOVER */}
        {tab === 'voice' && (
          <div className="canvas-shell story-board">
            <div className="canvas-topbar">
              <div className="canvas-file-meta">
                <span className="meta-dot" />
                <strong>Instant Browser Voiceover (Hindi / Hinglish / English)</strong>
              </div>
            </div>
            <div className="voice-workspace">
              <textarea
                rows={7}
                className="voice-textarea"
                value={voiceText}
                onChange={(e) => setVoiceText(e.target.value)}
                placeholder="Type your Reel script, dialogue, or story narration here…"
              />
              <div className="voice-actions">
                <button type="button" className="btn-lime" onClick={() => (speaking ? stopSpeech() : speakText(voiceText))}>
                  {speaking ? <Pause size={15} /> : <Play size={15} />}
                  {speaking ? 'Stop Voice' : 'Play Voiceover'}
                </button>
                <button type="button" className="btn-ghost" onClick={() => setVoiceText(scenes.map((s) => s.line).join(' '))}>
                  <Wand2 size={15} /> Load Story Script
                </button>
              </div>
              <p className="ins-hint">Uses your device&apos;s built-in SpeechSynthesis voices — 100% free &amp; private. For studio neural MP3 downloads, connect a TTS backend (e.g. ElevenLabs / Google Cloud TTS).</p>
            </div>
          </div>
        )}
      </div>

      {/* Right Inspector */}
      <aside className="inspector">
        {tab === 'photo-video' && (
          <>
            <section className="ins-card glow-card">
              <div className="ins-head"><span className="ins-kicker">CAMERA MOTION</span></div>
              <div className="preset-chips-scroll">
                {MOTION_STYLES.map((m) => (
                  <button key={m.id} type="button" className={`mini-preset ${pvMotion === m.id ? 'active' : ''}`} onClick={() => setPvMotion(m.id)}>
                    <strong>{m.label}</strong>
                  </button>
                ))}
              </div>
              <div className="sub-row"><span className="sub-label">ANIMATED PARTICLES</span></div>
              <div className="preset-chips-scroll">
                {PARTICLE_STYLES.map((p) => (
                  <button key={p.id} type="button" className={`mini-preset ${pvParticle === p.id ? 'active' : ''}`} onClick={() => setPvParticle(p.id)}>
                    <strong>{p.label}</strong>
                  </button>
                ))}
              </div>
            </section>
            <section className="ins-card">
              <div className="scale-pills">
                {['9:16', '16:9', '1:1'].map((r) => (
                  <button key={r} type="button" className={pvRatio === r ? 'active' : ''} onClick={() => setPvRatio(r)}>{r}</button>
                ))}
              </div>
              <label className="slider-field" style={{ marginTop: 12 }}>
                <span>Duration <b className="mono">{pvDuration}s</b></span>
                <input type="range" min="3" max="10" value={pvDuration} onChange={(e) => setPvDuration(Number(e.target.value))} />
              </label>
              <label className="ins-field" style={{ marginTop: 10 }}>
                <span>Reel Title</span>
                <div className="ins-input"><input value={pvTitle} onChange={(e) => setPvTitle(e.target.value)} maxLength={28} /></div>
              </label>
              <label className="ins-field" style={{ marginTop: 8 }}>
                <span>Subtitle</span>
                <div className="ins-input"><input value={pvSub} onChange={(e) => setPvSub(e.target.value)} maxLength={42} /></div>
              </label>
            </section>
            {pvError && <p className="ins-error">{pvError}</p>}
            <div className="ins-cta">
              <button type="button" className="btn-lime full" disabled={!pvUrl || pvExporting} onClick={exportPhotoVideo}>
                {pvExporting ? `Rendering ${pvProgress}%…` : 'Generate Animated Video →'}
              </button>
              {pvOutUrl && pvOutMeta && (
                <a className="btn-cyan full" href={pvOutUrl} download={`ai-reel-${pvRatio.replace(':', 'x')}.${pvOutMeta.ext}`}>
                  <ArrowDownToLine size={15} /> Download .{pvOutMeta.ext.toUpperCase()} ({formatBytes(pvOutMeta.size)})
                </a>
              )}
            </div>
          </>
        )}

        {tab === 'wallpaper' && (
          <>
            <section className="ins-card">
              <div className="ins-head"><span className="ins-kicker">STYLE THEME</span></div>
              <div className="lut-grid avatar-grid">
                {WALLPAPER_THEMES.map((t) => (
                  <button key={t.id} type="button" className={`lut-tile ${wpThemeId === t.id ? 'active' : ''}`} onClick={() => setWpThemeId(t.id)}>
                    <span className="lut-swatch" style={{ background: `linear-gradient(135deg,${t.c2},${t.c3},${t.c4})` }} />
                    <small>{t.label}</small>
                  </button>
                ))}
              </div>
              <div className="scale-pills" style={{ marginTop: 12 }}>
                {[
                  { id: 'phone', label: 'Phone 9:16' },
                  { id: 'desktop', label: 'PC 16:9' },
                  { id: 'square', label: '1:1' },
                ].map((s) => (
                  <button key={s.id} type="button" className={wpSize === s.id ? 'active' : ''} onClick={() => setWpSize(s.id)}>{s.label}</button>
                ))}
              </div>
              <label className="ins-field" style={{ marginTop: 12 }}>
                <span>Optional Quote / Name</span>
                <div className="ins-input"><input value={wpText} onChange={(e) => setWpText(e.target.value)} placeholder="e.g. DREAM BIG" maxLength={24} /></div>
              </label>
            </section>
            <div className="ins-cta">
              <button type="button" className="btn-ghost full" onClick={() => setWpSeed((s) => s + 31)}>
                <RefreshCw size={14} /> Generate New Variation
              </button>
              <button type="button" className="btn-lime full" onClick={downloadWallpaper}>
                <ArrowDownToLine size={15} /> Download HD Wallpaper (PNG)
              </button>
            </div>
          </>
        )}

        {tab === 'story' && (
          <section className="ins-card">
            <div className="ins-head"><span className="ins-kicker">SCRIPT GENERATOR</span></div>
            <label className="ins-field">
              <span>Story / Reel Topic</span>
              <div className="ins-input"><input value={storyTopic} onChange={(e) => setStoryTopic(e.target.value)} placeholder="e.g. A small-town coder" /></div>
            </label>
            <div className="sub-row"><span className="sub-label">GENRE</span></div>
            <div className="preset-chips-scroll">
              {STORY_GENRES.map((g) => (
                <button key={g.id} type="button" className={`mini-preset ${storyGenre === g.id ? 'active' : ''}`} onClick={() => setStoryGenre(g.id)}>
                  <strong>{g.label}</strong>
                </button>
              ))}
            </div>
            <div className="toggle-pair" style={{ marginTop: 12 }}>
              <button type="button" className={storyLang === 'hinglish' ? 'active' : ''} onClick={() => setStoryLang('hinglish')}>Hinglish</button>
              <button type="button" className={storyLang === 'english' ? 'active' : ''} onClick={() => setStoryLang('english')}>English</button>
            </div>
            <button type="button" className="btn-lime full" style={{ marginTop: 14 }} onClick={() => setScenes(buildLocalScript(storyTopic, storyGenre, storyLang))}>
              <Sparkles size={15} /> Generate Script
            </button>
          </section>
        )}

        {tab === 'voice' && (
          <section className="ins-card">
            <div className="ins-head"><span className="ins-kicker">VOICE SETTINGS</span></div>
            <div className="toggle-pair" style={{ marginTop: 0 }}>
              <button type="button" className={voiceLang === 'hi-IN' ? 'active' : ''} onClick={() => setVoiceLang('hi-IN')}>Hindi / Hinglish</button>
              <button type="button" className={voiceLang === 'en-IN' ? 'active' : ''} onClick={() => setVoiceLang('en-IN')}>English (IN)</button>
            </div>
            <label className="slider-field" style={{ marginTop: 12 }}>
              <span>Speaking Speed <b className="mono">{voiceRate.toFixed(1)}×</b></span>
              <input type="range" min="0.7" max="1.4" step="0.1" value={voiceRate} onChange={(e) => setVoiceRate(Number(e.target.value))} />
            </label>
          </section>
        )}
      </aside>
    </div>
  )
}
