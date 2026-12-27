import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowDownToLine,
  ArrowUp,
  Copy,
  Grid3X3,
  ImagePlus,
  Layers,
  Lock,
  Plus,
  Redo2,
  Search,
  Sparkles,
  Trash2,
  Type,
  Undo2,
  Unlock,
} from 'lucide-react'
import { buildPdfFromJpegs } from '../../lib/pdfBuilder'
import { convertHeicToJpegFile, isHeicFile } from '../../lib/heicConverter'

const GRAPHIC_TEMPLATES = [
  { id: 'poster', name: 'Poster Maker', w: 800, h: 1120, bg1: '#1e1b4b', bg2: '#0ea5e9', badge: 'FEATURED', title: 'GRAND EVENT 2026', sub: 'Doors open at 6 PM · City Arena', accent: '#facc15', style: '3d' },
  { id: 'banner', name: 'Banner Maker', w: 1280, h: 420, bg1: '#0f172a', bg2: '#4f46e5', badge: 'NEW', title: 'BUILD BETTER TODAY', sub: 'Fast, private creative studio', accent: '#22d3ee', style: 'gradient' },
  { id: 'yt-thumb', name: 'YouTube Thumbnail Maker', w: 1280, h: 720, bg1: '#7f1d1d', bg2: '#f59e0b', badge: 'PRO TIPS', title: '10X YOUR EDITS', sub: 'Free Browser Studio Tutorial', accent: '#ffffff', style: 'outline' },
  { id: 'ig-post', name: 'Instagram Post Maker', w: 1080, h: 1080, bg1: '#831843', bg2: '#6366f1', badge: 'TRENDING', title: 'Create Daily', sub: '@yourbrand · Swipe for more', accent: '#fbcfe8', style: 'neon' },
  { id: 'ig-story', name: 'Instagram Story Maker', w: 720, h: 1280, bg1: '#0f172a', bg2: '#ec4899', badge: 'STORY', title: 'NEW DROP LIVE', sub: 'Tap link to explore now', accent: '#facc15', style: 'shadow' },
  { id: 'fb-cover', name: 'Facebook Cover Maker', w: 1280, h: 486, bg1: '#1e3a8a', bg2: '#06b6d4', badge: 'OFFICIAL', title: 'Welcome to Our Studio', sub: 'Design · Photo · Video · AI', accent: '#fef08a', style: 'shadow' },
  { id: 'flyer', name: 'Business Flyer Maker', w: 800, h: 1120, bg1: '#064e3b', bg2: '#0284c7', badge: 'SPECIAL OFFER', title: 'GROW YOUR BRAND', sub: 'Call us today · Free consultation', accent: '#34d399', style: 'gold' },
  { id: 'invite', name: 'Invitation Card Maker', w: 900, h: 1200, bg1: '#3b0764', bg2: '#1e1b4b', badge: 'INVITATION', title: 'You Are Invited', sub: 'Join us for an unforgettable evening', accent: '#fde68a', style: 'gold' },
  { id: 'wedding', name: 'Wedding Card Maker', w: 900, h: 1200, bg1: '#4c0519', bg2: '#78350f', badge: 'SAVE THE DATE', title: 'Aarav & Meera', sub: '24 December · Royal Palace', accent: '#fcd34d', style: 'gold' },
  { id: 'birthday', name: 'Birthday Card Maker', w: 1000, h: 1000, bg1: '#701a75', bg2: '#f97316', badge: 'CELEBRATE 🎉', title: 'Happy Birthday!', sub: 'Wishing you joy & success', accent: '#fef08a', style: 'neon' },
  { id: 'festival', name: 'Festival Poster Maker', w: 1080, h: 1080, bg1: '#7c2d12', bg2: '#b91c1c', badge: 'FESTIVE WISHES', title: 'Shubh Deepawali', sub: 'Light, Happiness & Prosperity', accent: '#facc15', style: 'gold' },
  { id: 'ad', name: 'Advertisement Maker', w: 1080, h: 1080, bg1: '#18181b', bg2: '#2563eb', badge: 'SALE 50% OFF', title: 'LIMITED TIME', sub: 'Order now · Fast delivery', accent: '#fbbf24', style: 'chrome' },
]

const TEXT_STYLES = [
  { id: 'shadow', label: 'Shadow' },
  { id: '3d', label: '3D Text' },
  { id: 'neon', label: 'Neon' },
  { id: 'gradient', label: 'Gradient' },
  { id: 'gold', label: 'Gold' },
  { id: 'chrome', label: 'Chrome' },
  { id: 'outline', label: 'Outline' },
  { id: 'curved', label: 'Curved' },
]

const FONT_FAMILIES = [
  { id: 'sans', label: 'Sans', stack: '"Plus Jakarta Sans", "Inter", sans-serif' },
  { id: 'serif', label: 'Serif', stack: 'Georgia, "Times New Roman", serif' },
  { id: 'mono', label: 'Mono', stack: '"JetBrains Mono", monospace' },
  { id: 'impact', label: 'Bold', stack: 'Impact, "Arial Black", sans-serif' },
]

const STICKERS = ['✨', '🔥', '❤️', '👑', '🎉', '🚀', '✅', '📸', '🌸', '⭐', '💯', '🎁']

const AI_PALETTES = [
  ['#0f172a', '#6366f1', '#22d3ee'],
  ['#4c0519', '#be123c', '#fde047'],
  ['#064e3b', '#0d9488', '#fef08a'],
  ['#1e1b4b', '#7e22ce', '#f472b6'],
  ['#78350f', '#d97706', '#fffbeb'],
]

let lid = 1
const mkId = (p) => `${p}-${Date.now()}-${lid++}`

function makeDefaultLayers(tpl) {
  return [
    { id: mkId('txt'), kind: 'text', text: tpl.badge, x: 0.5, y: 0.25, size: Math.round(tpl.h * 0.042), color: '#0f172a', font: FONT_FAMILIES[0].stack, style: 'shadow', bgPill: tpl.accent, opacity: 1, locked: false, align: 'center' },
    { id: mkId('txt'), kind: 'text', text: tpl.title, x: 0.5, y: 0.5, size: Math.round(Math.min(tpl.w * 0.085, tpl.h * 0.13)), color: '#ffffff', font: FONT_FAMILIES[0].stack, style: tpl.style || 'shadow', bgPill: '', opacity: 1, locked: false, align: 'center' },
    { id: mkId('txt'), kind: 'text', text: tpl.sub, x: 0.5, y: 0.68, size: Math.round(Math.min(tpl.w * 0.032, tpl.h * 0.055)), color: 'rgba(255,255,255,0.9)', font: FONT_FAMILIES[0].stack, style: 'shadow', bgPill: '', opacity: 0.92, locked: false, align: 'center' },
  ]
}

export function GraphicDesignStudio({ onSaveProject }) {
  const canvasRef = useRef(null)
  const photoInputRef = useRef(null)
  const dragRef = useRef(null)

  const [panelTab, setPanelTab] = useState('templates') // templates | text | elements | bg | layers
  const [tplQuery, setTplQuery] = useState('')
  const [canvasW, setCanvasW] = useState(GRAPHIC_TEMPLATES[0].w)
  const [canvasH, setCanvasH] = useState(GRAPHIC_TEMPLATES[0].h)
  const [bgMode, setBgMode] = useState('gradient') // gradient | solid | pattern | transparent
  const [bgPattern, setBgPattern] = useState('dots') // dots | grid | stripes
  const [bgC1, setBgC1] = useState(GRAPHIC_TEMPLATES[0].bg1)
  const [bgC2, setBgC2] = useState(GRAPHIC_TEMPLATES[0].bg2)
  const [frameBorder, setFrameBorder] = useState(false)
  const [showGrid, setShowGrid] = useState(false)
  const [snapGrid, setSnapGrid] = useState(true)
  const [highRes, setHighRes] = useState(false)
  const [layers, setLayers] = useState(() => makeDefaultLayers(GRAPHIC_TEMPLATES[0]))
  const [selectedId, setSelectedId] = useState('')
  const [undoStack, setUndoStack] = useState([])
  const [redoStack, setRedoStack] = useState([])
  const [status, setStatus] = useState('')

  const activeLayer = layers.find((l) => l.id === selectedId) || layers[layers.length - 1] || null
  const filteredTemplates = useMemo(() => {
    const q = tplQuery.trim().toLowerCase()
    return q ? GRAPHIC_TEMPLATES.filter((t) => t.name.toLowerCase().includes(q)) : GRAPHIC_TEMPLATES
  }, [tplQuery])

  const commitLayers = useCallback((updater) => {
    setLayers((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater
      setUndoStack((u) => [...u.slice(-19), prev])
      setRedoStack([])
      return next
    })
  }, [])

  const undo = () => {
    setUndoStack((u) => {
      if (!u.length) return u
      const last = u[u.length - 1]
      setRedoStack((r) => [...r.slice(-19), layers])
      setLayers(last)
      return u.slice(0, -1)
    })
  }
  const redo = () => {
    setRedoStack((r) => {
      if (!r.length) return r
      const next = r[r.length - 1]
      setUndoStack((u) => [...u.slice(-19), layers])
      setLayers(next)
      return r.slice(0, -1)
    })
  }

  const drawScene = useCallback((canvas, scale = 1, includeGuides = false) => {
    if (!canvas) return
    const w = Math.max(100, Math.round(canvasW * scale))
    const h = Math.max(100, Math.round(canvasH * scale))
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    ctx.clearRect(0, 0, w, h)

    // Background
    if (bgMode === 'solid') {
      ctx.fillStyle = bgC1
      ctx.fillRect(0, 0, w, h)
    } else if (bgMode === 'gradient' || bgMode === 'pattern') {
      const g = ctx.createLinearGradient(0, 0, w, h)
      g.addColorStop(0, bgC1)
      g.addColorStop(1, bgC2)
      ctx.fillStyle = g
      ctx.fillRect(0, 0, w, h)
      if (bgMode === 'pattern') {
        ctx.save()
        ctx.fillStyle = 'rgba(255,255,255,0.12)'
        ctx.strokeStyle = 'rgba(255,255,255,0.1)'
        ctx.lineWidth = Math.max(1, scale)
        const step = Math.round(36 * scale)
        if (bgPattern === 'dots') {
          for (let y = step / 2; y < h; y += step) {
            for (let x = step / 2; x < w; x += step) {
              ctx.beginPath(); ctx.arc(x, y, 2.5 * scale, 0, Math.PI * 2); ctx.fill()
            }
          }
        } else if (bgPattern === 'grid') {
          for (let x = 0; x < w; x += step) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke() }
          for (let y = 0; y < h; y += step) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke() }
        } else {
          for (let i = -h; i < w + h; i += step) {
            ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i - h, h); ctx.stroke()
          }
        }
        ctx.restore()
      }
    }

    if (frameBorder) {
      ctx.save()
      ctx.strokeStyle = 'rgba(255,255,255,0.72)'
      ctx.lineWidth = 10 * scale
      ctx.strokeRect(24 * scale, 24 * scale, w - 48 * scale, h - 48 * scale)
      ctx.restore()
    }

    // Layers
    for (const l of layers) {
      ctx.save()
      ctx.globalAlpha = Math.max(0.05, Math.min(1, l.opacity ?? 1))
      const lx = l.x * w
      const ly = l.y * h

      if (l.kind === 'shape') {
        const sw = (l.w || 180) * scale
        const sh = (l.h || 180) * scale
        ctx.fillStyle = l.color || '#6366f1'
        if (l.shape === 'circle') {
          ctx.beginPath(); ctx.arc(lx, ly, sw / 2, 0, Math.PI * 2); ctx.fill()
        } else if (l.shape === 'pill') {
          ctx.beginPath(); ctx.roundRect(lx - sw / 2, ly - sh / 2, sw, sh, sh / 2); ctx.fill()
        } else if (l.shape === 'line') {
          ctx.fillRect(lx - sw / 2, ly - 4 * scale, sw, 8 * scale)
        } else {
          ctx.beginPath(); ctx.roundRect(lx - sw / 2, ly - sh / 2, sw, sh, 16 * scale); ctx.fill()
        }
      } else if (l.kind === 'sticker') {
        ctx.font = `${Math.round((l.size || 96) * scale)}px "Apple Color Emoji", "Segoe UI Emoji", sans-serif`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(l.text, lx, ly)
      } else if (l.kind === 'image' && l.img) {
        const dw = (l.w || 260) * scale
        const dh = dw * (l.img.naturalHeight / Math.max(1, l.img.naturalWidth))
        ctx.drawImage(l.img, lx - dw / 2, ly - dh / 2, dw, dh)
      } else if (l.kind === 'text') {
        const fSize = Math.max(12, Math.round((l.size || 48) * scale))
        ctx.font = `800 ${fSize}px ${l.font || FONT_FAMILIES[0].stack}`
        ctx.textAlign = l.align || 'center'
        ctx.textBaseline = 'middle'

        if (l.bgPill) {
          const bw = ctx.measureText(l.text).width + fSize * 1.4
          const bh = fSize * 1.65
          ctx.fillStyle = l.bgPill
          ctx.beginPath()
          ctx.roundRect(lx - bw / 2, ly - bh / 2, bw, bh, bh / 2)
          ctx.fill()
        }

        if (l.style === 'curved') {
          const chars = String(l.text || '').split('')
          const radius = fSize * 4.5
          const totalAngle = Math.min(Math.PI * 1.2, chars.length * 0.14)
          chars.forEach((ch, idx) => {
            const ang = -totalAngle / 2 + (idx / Math.max(1, chars.length - 1)) * totalAngle
            ctx.save()
            ctx.translate(lx + Math.sin(ang) * radius, ly + radius - Math.cos(ang) * radius)
            ctx.rotate(ang)
            ctx.fillStyle = l.color || '#ffffff'
            ctx.fillText(ch, 0, 0)
            ctx.restore()
          })
        } else {
          if (l.style === '3d') {
            for (let d = Math.round(7 * scale); d >= 1; d -= 1) {
              ctx.fillStyle = 'rgba(15,23,42,0.72)'
              ctx.fillText(l.text, lx + d, ly + d, w * 0.92)
            }
          } else if (l.style === 'neon') {
            ctx.shadowColor = '#22d3ee'
            ctx.shadowBlur = 22 * scale
          } else if (l.style === 'shadow') {
            ctx.shadowColor = 'rgba(0,0,0,0.45)'
            ctx.shadowBlur = 14 * scale
            ctx.shadowOffsetY = 4 * scale
          }

          if (l.style === 'gold') {
            const gr = ctx.createLinearGradient(0, ly - fSize / 2, 0, ly + fSize / 2)
            gr.addColorStop(0, '#fef08a'); gr.addColorStop(0.5, '#d97706'); gr.addColorStop(1, '#fde68a')
            ctx.fillStyle = gr
          } else if (l.style === 'chrome') {
            const gr = ctx.createLinearGradient(0, ly - fSize / 2, 0, ly + fSize / 2)
            gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.45, '#94a3b8'); gr.addColorStop(0.55, '#1e293b'); gr.addColorStop(1, '#e2e8f0')
            ctx.fillStyle = gr
          } else if (l.style === 'gradient') {
            const gr = ctx.createLinearGradient(lx - w * 0.25, ly, lx + w * 0.25, ly)
            gr.addColorStop(0, '#38bdf8'); gr.addColorStop(0.5, '#a855f7'); gr.addColorStop(1, '#f472b6')
            ctx.fillStyle = gr
          } else {
            ctx.fillStyle = l.color || '#ffffff'
          }

          if (l.style === 'outline') {
            ctx.lineWidth = Math.max(2, fSize * 0.09)
            ctx.strokeStyle = '#0f172a'
            ctx.strokeText(l.text, lx, ly, w * 0.92)
          }
          ctx.fillText(l.text, lx, ly, w * 0.92)
        }
      }

      if (includeGuides && l.id === selectedId) {
        ctx.shadowBlur = 0
        ctx.strokeStyle = '#c8ff4c'
        ctx.lineWidth = 3 * scale
        ctx.setLineDash([8 * scale, 6 * scale])
        ctx.strokeRect(lx - 90 * scale, ly - 32 * scale, 180 * scale, 64 * scale)
      }
      ctx.restore()
    }

    // Editor grid overlay (excluded from export)
    if (includeGuides && showGrid) {
      ctx.save()
      ctx.strokeStyle = 'rgba(200,255,76,0.28)'
      ctx.lineWidth = 1.5
      ctx.setLineDash([6, 6])
      ctx.beginPath()
      ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h)
      ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2)
      ctx.stroke()
      ctx.restore()
    }
  }, [canvasW, canvasH, bgMode, bgPattern, bgC1, bgC2, frameBorder, layers, selectedId, showGrid])

  useEffect(() => {
    drawScene(canvasRef.current, 1, true)
  }, [drawScene])

  // Direct canvas dragging for layers
  const handlePointerDown = (e) => {
    const rect = canvasRef.current?.getBoundingClientRect()
    if (!rect) return
    const px = (e.clientX - rect.left) / rect.width
    const py = (e.clientY - rect.top) / rect.height
    let hit = null
    for (let i = layers.length - 1; i >= 0; i -= 1) {
      const l = layers[i]
      if (Math.hypot(px - l.x, py - l.y) < 0.16) { hit = l; break }
    }
    if (!hit) { setSelectedId(''); return }
    setSelectedId(hit.id)
    if (hit.locked) return
    dragRef.current = { id: hit.id, ox: hit.x - px, oy: hit.y - py }
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }

  const handlePointerMove = (e) => {
    if (!dragRef.current || !canvasRef.current) return
    const rect = canvasRef.current.getBoundingClientRect()
    let nx = Math.max(0.04, Math.min(0.96, (e.clientX - rect.left) / rect.width + dragRef.current.ox))
    let ny = Math.max(0.04, Math.min(0.96, (e.clientY - rect.top) / rect.height + dragRef.current.oy))
    if (snapGrid) {
      if (Math.abs(nx - 0.5) < 0.025) nx = 0.5
      if (Math.abs(ny - 0.5) < 0.025) ny = 0.5
    }
    const targetId = dragRef.current.id
    setLayers((prev) => prev.map((l) => (l.id === targetId ? { ...l, x: nx, y: ny } : l)))
  }

  const handlePointerUp = () => { dragRef.current = null }

  const applyTemplate = (tpl) => {
    setCanvasW(tpl.w); setCanvasH(tpl.h)
    setBgMode('gradient'); setBgC1(tpl.bg1); setBgC2(tpl.bg2)
    commitLayers(makeDefaultLayers(tpl))
    setStatus(`Loaded template: ${tpl.name} (${tpl.w}×${tpl.h})`)
  }

  const updateActive = (patch) => {
    if (!activeLayer) return
    setLayers((prev) => prev.map((l) => (l.id === activeLayer.id ? { ...l, ...patch } : l)))
  }

  const moveLayer = (dir) => {
    if (!activeLayer) return
    commitLayers((prev) => {
      const idx = prev.findIndex((l) => l.id === activeLayer.id)
      const nextIdx = idx + dir
      if (idx < 0 || nextIdx < 0 || nextIdx >= prev.length) return prev
      const arr = [...prev]
      const [item] = arr.splice(idx, 1)
      arr.splice(nextIdx, 0, item)
      return arr
    })
  }

  const exportAs = async (fmt) => {
    const out = document.createElement('canvas')
    drawScene(out, highRes ? 2 : 1, false)
    if (fmt === 'pdf') {
      const blob = await new Promise((res) => out.toBlob(res, 'image/jpeg', 0.92))
      const bytes = new Uint8Array(await blob.arrayBuffer())
      const pdfBytes = buildPdfFromJpegs([{ bytes, width: out.width, height: out.height }])
      const url = URL.createObjectURL(new Blob([pdfBytes], { type: 'application/pdf' }))
      const a = document.createElement('a'); a.href = url; a.download = 'design.pdf'; a.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      return
    }
    const mime = fmt === 'jpg' ? 'image/jpeg' : fmt === 'webp' ? 'image/webp' : 'image/png'
    const blob = await new Promise((res) => out.toBlob(res, mime, 0.94))
    if (!blob) return
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a'); a.href = url; a.download = `graphic-design.${fmt}`; a.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    setStatus(`Exported ${out.width}×${out.height} ${fmt.toUpperCase()}!`)
  }

  return (
    <div className="split-view">
      <div className="split-main">
        <div className="canvas-shell pro-toolkit-main">
          <div className="canvas-topbar">
            <div className="canvas-file-meta">
              <span className="meta-dot" />
              <strong>Graphic Design Studio</strong>
              <span className="meta-sep">/</span>
              <span className="mono">{canvasW}×{canvasH}px</span>
            </div>
            <div className="toolkit-tabs">
              <button type="button" className="tool-pill" onClick={undo} disabled={!undoStack.length} title="Undo"><Undo2 size={12} /></button>
              <button type="button" className="tool-pill" onClick={redo} disabled={!redoStack.length} title="Redo"><Redo2 size={12} /></button>
              <button type="button" className={`tool-pill ${showGrid ? 'active' : ''}`} onClick={() => setShowGrid((v) => !v)} title="Guides"><Grid3X3 size={12} /></button>
              <button type="button" className="tool-pill active" onClick={() => { const p = AI_PALETTES[Math.floor(Math.random() * AI_PALETTES.length)]; setBgC1(p[0]); setBgC2(p[1]); setStatus('AI palette applied!') }} title="AI Design Suggest">
                <Sparkles size={12} /> <span>AI Suggest</span>
              </button>
            </div>
          </div>

          <div className={`pro-toolkit-stage ${bgMode === 'transparent' ? 'checker-bg' : ''}`}>
            <canvas
              ref={canvasRef}
              className="toolkit-preview-img gd-interactive-canvas"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
            />
          </div>
          {status && <div className="canvas-hud"><span className="hud-pill ai">{status}</span><small className="ins-muted">Tip: drag any text, shape, sticker or photo directly on the canvas!</small></div>}
        </div>
      </div>

      <aside className="inspector">
        <input
          ref={photoInputRef}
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
            im.onload = () => {
              const id = mkId('img')
              commitLayers((prev) => [...prev, { id, kind: 'image', text: f.name, img: im, x: 0.5, y: 0.5, w: Math.round(canvasW * 0.42), opacity: 1, locked: false }])
              setSelectedId(id)
              URL.revokeObjectURL(u)
            }
            im.src = u
          }}
        />

        <div className="vinsp-tabs" style={{ gridTemplateColumns: 'repeat(5, 1fr)' }}>
          {[
            { id: 'templates', label: 'Templates' },
            { id: 'text', label: 'Text' },
            { id: 'elements', label: 'Elements' },
            { id: 'bg', label: 'BG' },
            { id: 'layers', label: 'Layers' },
          ].map((t) => (
            <button key={t.id} type="button" className={panelTab === t.id ? 'active' : ''} onClick={() => setPanelTab(t.id)}>
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        {panelTab === 'templates' && (
          <section className="ins-card">
            <div className="ins-head"><span className="ins-kicker">DESIGN TEMPLATES ({filteredTemplates.length})</span></div>
            <div className="preset-search-box">
              <Search size={13} />
              <input value={tplQuery} onChange={(e) => setTplQuery(e.target.value)} placeholder="Search Poster, Wedding, YT…" />
            </div>
            <div className="motion-preset-grid" style={{ maxHeight: 240 }}>
              {filteredTemplates.map((tpl) => (
                <button key={tpl.id} type="button" className="motion-preset-btn" onClick={() => applyTemplate(tpl)}>
                  <strong>{tpl.name}</strong>
                  <small className="mono">{tpl.w}×{tpl.h}</small>
                </button>
              ))}
            </div>
            <div className="sub-row"><span className="sub-label">CUSTOM CANVAS SIZE</span></div>
            <div className="dim-grid two">
              <label className="ins-field"><span>W</span><div className="ins-input"><input type="number" min="200" max="4000" value={canvasW} onChange={(e) => setCanvasW(Number(e.target.value) || 800)} /></div></label>
              <label className="ins-field"><span>H</span><div className="ins-input"><input type="number" min="200" max="4000" value={canvasH} onChange={(e) => setCanvasH(Number(e.target.value) || 800)} /></div></label>
            </div>
          </section>
        )}

        {panelTab === 'text' && (
          <section className="ins-card">
            <div className="ins-head">
              <span className="ins-kicker"><Type size={11} /> TEXT &amp; TYPOGRAPHY</span>
              <button type="button" className="tool-pill active" onClick={() => {
                const id = mkId('txt')
                commitLayers((prev) => [...prev, { id, kind: 'text', text: 'NEW HEADLINE', x: 0.5, y: 0.5, size: 64, color: '#ffffff', font: FONT_FAMILIES[0].stack, style: '3d', bgPill: '', opacity: 1, locked: false, align: 'center' }])
                setSelectedId(id)
              }}><Plus size={12} /> Add</button>
            </div>
            {activeLayer?.kind === 'text' ? (
              <div className="slider-stack">
                <label className="ins-field"><span>Text</span><div className="ins-input"><input value={activeLayer.text} onChange={(e) => updateActive({ text: e.target.value })} /></div></label>
                <div className="seg-mini" style={{ width: '100%' }}>
                  {FONT_FAMILIES.map((f) => <button key={f.id} type="button" className={activeLayer.font === f.stack ? 'active' : ''} onClick={() => updateActive({ font: f.stack })}>{f.label}</button>)}
                </div>
                <div className="vfx-chip-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
                  {TEXT_STYLES.map((st) => <button key={st.id} type="button" className={activeLayer.style === st.id ? 'active' : ''} onClick={() => updateActive({ style: st.id })}>{st.label}</button>)}
                </div>
                <label className="slider-field"><span>Size <b className="mono">{activeLayer.size}px</b></span><input type="range" min="16" max="160" value={activeLayer.size} onChange={(e) => updateActive({ size: Number(e.target.value) })} /></label>
                <div className="border-color-row">
                  <small>Color / Pill BG</small>
                  <div className="border-swatches">
                    <input type="color" value={activeLayer.color?.startsWith('#') ? activeLayer.color : '#ffffff'} onChange={(e) => updateActive({ color: e.target.value })} className="caption-color-pick" />
                    <button type="button" className={`tool-pill ${activeLayer.bgPill ? 'active' : ''}`} onClick={() => updateActive({ bgPill: activeLayer.bgPill ? '' : '#facc15' })}>Pill</button>
                  </div>
                </div>
                <div className="seg-mini" style={{ width: '100%' }}>
                  <button type="button" className={activeLayer.align === 'left' ? 'active' : ''} onClick={() => updateActive({ align: 'left' })}><AlignLeft size={12} /></button>
                  <button type="button" className={activeLayer.align === 'center' ? 'active' : ''} onClick={() => updateActive({ align: 'center' })}><AlignCenter size={12} /></button>
                  <button type="button" className={activeLayer.align === 'right' ? 'active' : ''} onClick={() => updateActive({ align: 'right' })}><AlignRight size={12} /></button>
                </div>
              </div>
            ) : (
              <p className="ins-muted">Click a text layer on canvas or hit <strong>+ Add</strong>.</p>
            )}
          </section>
        )}

        {panelTab === 'elements' && (
          <section className="ins-card">
            <div className="ins-head"><span className="ins-kicker">SHAPES, STICKERS &amp; PHOTO</span></div>
            <div className="fx-toggle-grid" style={{ marginTop: 0, gridTemplateColumns: 'repeat(4, 1fr)' }}>
              {['rect', 'circle', 'pill', 'line'].map((sh) => (
                <button key={sh} type="button" onClick={() => {
                  const id = mkId('shp')
                  commitLayers((prev) => [...prev, { id, kind: 'shape', text: `${sh} shape`, shape: sh, x: 0.5, y: 0.5, w: 180, h: sh === 'pill' ? 70 : 180, color: '#6366f1', opacity: 0.9, locked: false }])
                  setSelectedId(id)
                }}>{sh.toUpperCase()}</button>
              ))}
            </div>
            <div className="sub-row"><span className="sub-label">STICKERS &amp; EMOJI</span></div>
            <div className="photo-sticker-grid">
              {STICKERS.map((em) => (
                <button key={em} type="button" className="photo-sticker-tile" onClick={() => {
                  const id = mkId('stk')
                  commitLayers((prev) => [...prev, { id, kind: 'sticker', text: em, x: 0.5, y: 0.35, size: 96, opacity: 1, locked: false }])
                  setSelectedId(id)
                }}>{em}</button>
              ))}
            </div>
            <button type="button" className="logo-upload-btn" style={{ marginTop: 10 }} onClick={() => photoInputRef.current?.click()}>
              <ImagePlus size={14} /> Add Photo / Overlay Layer
            </button>
          </section>
        )}

        {panelTab === 'bg' && (
          <section className="ins-card">
            <div className="ins-head"><span className="ins-kicker">BACKGROUND STUDIO</span></div>
            <div className="seg-mini" style={{ width: '100%', display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', marginBottom: 10 }}>
              {['gradient', 'solid', 'pattern', 'transparent'].map((m) => (
                <button key={m} type="button" className={bgMode === m ? 'active' : ''} onClick={() => setBgMode(m)}>{m.slice(0, 5).toUpperCase()}</button>
              ))}
            </div>
            {bgMode === 'pattern' && (
              <div className="seg-mini" style={{ width: '100%', marginBottom: 10 }}>
                {['dots', 'grid', 'stripes'].map((p) => <button key={p} type="button" className={bgPattern === p ? 'active' : ''} onClick={() => setBgPattern(p)}>{p.toUpperCase()}</button>)}
              </div>
            )}
            {bgMode !== 'transparent' && (
              <div className="border-color-row">
                <small>Colors</small>
                <div className="border-swatches">
                  <input type="color" value={bgC1} onChange={(e) => setBgC1(e.target.value)} className="caption-color-pick" />
                  {bgMode !== 'solid' && <input type="color" value={bgC2} onChange={(e) => setBgC2(e.target.value)} className="caption-color-pick" />}
                </div>
              </div>
            )}
            <label className="tile-wm-toggle"><input type="checkbox" checked={frameBorder} onChange={(e) => setFrameBorder(e.target.checked)} /><span>Add decorative inner frame border</span></label>
            <label className="tile-wm-toggle"><input type="checkbox" checked={snapGrid} onChange={(e) => setSnapGrid(e.target.checked)} /><span>Snap layers to center guides</span></label>
          </section>
        )}

        {panelTab === 'layers' && (
          <section className="ins-card">
            <div className="ins-head"><span className="ins-kicker"><Layers size={11} /> LAYERS ({layers.length})</span></div>
            <div className="quick-jump-grid" style={{ maxHeight: 190, overflowY: 'auto' }}>
              {[...layers].reverse().map((l) => (
                <button key={l.id} type="button" className={`quick-jump-btn ${selectedId === l.id ? 'active' : ''}`} style={selectedId === l.id ? { borderColor: 'var(--accent)' } : undefined} onClick={() => setSelectedId(l.id)}>
                  <span><strong>{l.kind.toUpperCase()}: {String(l.text || 'Layer').slice(0, 18)}</strong><small className="mono">{Math.round((l.opacity ?? 1) * 100)}%{l.locked ? ' · LOCKED' : ''}</small></span>
                  {l.locked && <Lock size={12} />}
                </button>
              ))}
            </div>
            {activeLayer && (
              <div style={{ marginTop: 10 }}>
                <label className="slider-field"><span>Opacity <b className="mono">{Math.round((activeLayer.opacity ?? 1) * 100)}%</b></span><input type="range" min="10" max="100" value={Math.round((activeLayer.opacity ?? 1) * 100)} onChange={(e) => updateActive({ opacity: Number(e.target.value) / 100 })} /></label>
                <div className="fx-toggle-grid" style={{ gridTemplateColumns: 'repeat(5, 1fr)' }}>
                  <button type="button" onClick={() => moveLayer(1)} title="Move up"><ArrowUp size={12} /></button>
                  <button type="button" onClick={() => moveLayer(-1)} title="Move down"><ArrowDown size={12} /></button>
                  <button type="button" onClick={() => updateActive({ locked: !activeLayer.locked })} title="Lock/Unlock">{activeLayer.locked ? <Lock size={12} /> : <Unlock size={12} />}</button>
                  <button type="button" onClick={() => {
                    const dup = { ...activeLayer, id: mkId(activeLayer.kind), x: Math.min(0.92, activeLayer.x + 0.04), y: Math.min(0.92, activeLayer.y + 0.04) }
                    commitLayers((prev) => [...prev, dup]); setSelectedId(dup.id)
                  }} title="Duplicate"><Copy size={12} /></button>
                  <button type="button" onClick={() => { commitLayers((prev) => prev.filter((x) => x.id !== activeLayer.id)); setSelectedId('') }} title="Delete"><Trash2 size={12} /></button>
                </div>
              </div>
            )}
          </section>
        )}

        <section className="ins-card export-pin">
          <div className="ins-head">
            <span className="ins-kicker">EXPORT DESIGN</span>
            <label className="tile-wm-toggle" style={{ marginTop: 0 }}><input type="checkbox" checked={highRes} onChange={(e) => setHighRes(e.target.checked)} /><span>2× HD</span></label>
          </div>
          <div className="kb-pills" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
            {['png', 'jpg', 'webp', 'pdf'].map((fmt) => (
              <button key={fmt} type="button" onClick={() => exportAs(fmt)}>
                <ArrowDownToLine size={11} /> {fmt.toUpperCase()}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="btn-ghost full"
            style={{ marginTop: 8 }}
            onClick={() => onSaveProject?.('Graphic Design', `${canvasW}×${canvasH} Design`, `${layers.length} layers`)}
          >
            <Sparkles size={13} /> Save to My Projects
          </button>
        </section>
      </aside>
    </div>
  )
}
