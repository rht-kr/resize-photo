import { useEffect, useRef, useState } from 'react'
import { ArrowDownToLine, Eraser, LayoutGrid, MessageSquareQuote, RotateCcw, Sparkles, Upload } from 'lucide-react'
import { convertHeicToJpegFile, isHeicFile } from '../../lib/heicConverter'

const TOOL_TABS = [
  { id: 'collage', label: 'Collage Maker', icon: LayoutGrid },
  { id: 'meme', label: 'Meme Maker', icon: MessageSquareQuote },
  { id: 'inpaint', label: 'Spot Remover', icon: Eraser },
]

const COLLAGE_LAYOUTS = [
  { id: '2-h', label: '2 Side', slots: 2 },
  { id: '2-v', label: '2 Stack', slots: 2 },
  { id: '3-hero', label: '3 Feature', slots: 3 },
  { id: '4-grid', label: '2×2 Grid', slots: 4 },
]

function loadImg(url) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = url
  })
}

function drawCoverRounded(ctx, img, x, y, w, h, radius) {
  ctx.save()
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, Math.min(radius, w / 2, h / 2))
  ctx.clip()
  const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight)
  const dw = img.naturalWidth * scale
  const dh = img.naturalHeight * scale
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 3, dw, dh)
  ctx.restore()
}

/**
 * Multi-pass harmonic diffusion inpainting for removing small text stamps,
 * date marks, blemishes, and logos inside a painted mask.
 */
function runDiffusionInpaint(imageData, mask, width, height, passes = 24) {
  const { data } = imageData
  const out = new Uint8ClampedArray(data)

  // Seed masked pixels with rough row/col average of border pixels
  for (let p = 0; p < passes; p += 1) {
    const src = new Uint8ClampedArray(out)
    for (let y = 1; y < height - 1; y += 1) {
      for (let x = 1; x < width - 1; x += 1) {
        const idx = y * width + x
        if (!mask[idx]) continue
        let sr = 0; let sg = 0; let sb = 0; let count = 0
        const nIdx = [idx - 1, idx + 1, idx - width, idx + width, idx - width - 1, idx - width + 1, idx + width - 1, idx + width + 1]
        for (const ni of nIdx) {
          // Prefer intact border pixels on early passes so real texture floods inward
          const weight = mask[ni] ? (p < 4 ? 0.25 : 1) : 2.2
          sr += src[ni * 4] * weight
          sg += src[ni * 4 + 1] * weight
          sb += src[ni * 4 + 2] * weight
          count += weight
        }
        if (count > 0) {
          out[idx * 4] = Math.round(sr / count)
          out[idx * 4 + 1] = Math.round(sg / count)
          out[idx * 4 + 2] = Math.round(sb / count)
        }
      }
    }
  }
  data.set(out)
  return imageData
}

export function CreatorToolsView({ initialTab = 'collage' }) {
  const [tool, setTool] = useState(initialTab)

  useEffect(() => {
    setTool(initialTab)
  }, [initialTab])

  // ---------------- COLLAGE STATE ----------------
  const collageCanvasRef = useRef(null)
  const collageInputRef = useRef(null)
  const [collageLayout, setCollageLayout] = useState('4-grid')
  const [collagePhotos, setCollagePhotos] = useState([])
  const [collageGap, setCollageGap] = useState(14)
  const [collageRadius, setCollageRadius] = useState(18)
  const [collageBg, setCollageBg] = useState('#0f121c')
  const [collageRatio, setCollageRatio] = useState('square') // square | portrait | wide

  const handleCollageFiles = async (fileList) => {
    const arr = Array.from(fileList || []).filter((f) => f.type.startsWith('image/') || isHeicFile(f)).slice(0, 4)
    if (!arr.length) return
    const urls = []
    for (const f of arr) {
      try {
        const usable = isHeicFile(f) ? await convertHeicToJpegFile(f) : f
        urls.push(URL.createObjectURL(usable))
      } catch {
        // skip unreadable file
      }
    }
    if (urls.length) setCollagePhotos(urls)
  }

  const loadCollageDemo = () => {
    setCollagePhotos(['/demo-portrait.jpg', '/demo-landscape.jpg', '/demo-landscape.jpg', '/demo-portrait.jpg'])
  }

  useEffect(() => {
    if (tool !== 'collage' || !collagePhotos.length || !collageCanvasRef.current) return
    let cancelled = false
    const w = collageRatio === 'wide' ? 1280 : 1080
    const h = collageRatio === 'portrait' ? 1350 : collageRatio === 'wide' ? 720 : 1080
    const canvas = collageCanvasRef.current
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = collageBg
    ctx.fillRect(0, 0, w, h)

    Promise.all(collagePhotos.map((u) => loadImg(u).catch(() => null))).then((imgs) => {
      if (cancelled) return
      const valid = imgs.filter(Boolean)
      if (!valid.length) return
      const g = collageGap
      let rects
      if (collageLayout === '2-h') {
        const cw = (w - g * 3) / 2
        rects = [
          { x: g, y: g, w: cw, h: h - g * 2 },
          { x: g * 2 + cw, y: g, w: cw, h: h - g * 2 },
        ]
      } else if (collageLayout === '2-v') {
        const ch = (h - g * 3) / 2
        rects = [
          { x: g, y: g, w: w - g * 2, h: ch },
          { x: g, y: g * 2 + ch, w: w - g * 2, h: ch },
        ]
      } else if (collageLayout === '3-hero') {
        const lw = (w - g * 3) * 0.56
        const rw = w - g * 3 - lw
        const rh = (h - g * 3) / 2
        rects = [
          { x: g, y: g, w: lw, h: h - g * 2 },
          { x: g * 2 + lw, y: g, w: rw, h: rh },
          { x: g * 2 + lw, y: g * 2 + rh, w: rw, h: rh },
        ]
      } else {
        const cw = (w - g * 3) / 2
        const ch = (h - g * 3) / 2
        rects = [
          { x: g, y: g, w: cw, h: ch },
          { x: g * 2 + cw, y: g, w: cw, h: ch },
          { x: g, y: g * 2 + ch, w: cw, h: ch },
          { x: g * 2 + cw, y: g * 2 + ch, w: cw, h: ch },
        ]
      }
      rects.forEach((r, idx) => {
        const img = valid[idx % valid.length]
        drawCoverRounded(ctx, img, r.x, r.y, r.w, r.h, collageRadius)
      })
    })
    return () => { cancelled = true }
  }, [tool, collagePhotos, collageLayout, collageGap, collageRadius, collageBg, collageRatio])

  // ---------------- MEME STATE ----------------
  const memeCanvasRef = useRef(null)
  const memeInputRef = useRef(null)
  const [memeUrl, setMemeUrl] = useState('')
  const [topText, setTopText] = useState('WHEN AI RESIZES')
  const [bottomText, setBottomText] = useState('IN 0.2 SECONDS')
  const [memeFont, setMemeFont] = useState('Impact')
  const [memeSize, setMemeSize] = useState(56)
  const [memeColor, setMemeColor] = useState('#ffffff')
  const [memeModernBar, setMemeModernBar] = useState(false)

  useEffect(() => {
    if (tool !== 'meme' || !memeUrl || !memeCanvasRef.current) return
    let cancelled = false
    loadImg(memeUrl).then((img) => {
      if (cancelled) return
      const canvas = memeCanvasRef.current
      const scale = Math.min(1, 1080 / Math.max(img.naturalWidth, img.naturalHeight))
      const iw = Math.round(img.naturalWidth * scale)
      const ih = Math.round(img.naturalHeight * scale)
      const barH = memeModernBar && topText.trim() ? Math.max(90, Math.round(ih * 0.16)) : 0
      canvas.width = iw
      canvas.height = ih + barH
      const ctx = canvas.getContext('2d')

      if (memeModernBar && barH > 0) {
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, iw, barH)
        ctx.fillStyle = '#0f172a'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        const fs = Math.max(24, Math.round(memeSize * 0.72))
        ctx.font = `800 ${fs}px "Plus Jakarta Sans", "Inter", sans-serif`
        ctx.fillText(topText.trim(), iw / 2, barH / 2, iw - 40)
      }

      ctx.drawImage(img, 0, barH, iw, ih)

      const drawMemeLine = (txt, y) => {
        const clean = (txt || '').trim().toUpperCase()
        if (!clean) return
        const fs = Math.max(20, Math.round((iw / 720) * memeSize))
        ctx.save()
        ctx.font = `900 ${fs}px "${memeFont}", "Arial Black", sans-serif`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.lineWidth = Math.max(4, Math.round(fs * 0.14))
        ctx.strokeStyle = '#000000'
        ctx.lineJoin = 'round'
        ctx.strokeText(clean, iw / 2, y, iw - 36)
        ctx.fillStyle = memeColor
        ctx.fillText(clean, iw / 2, y, iw - 36)
        ctx.restore()
      }

      if (!memeModernBar) drawMemeLine(topText, barH + Math.max(46, ih * 0.1))
      drawMemeLine(bottomText, barH + ih - Math.max(46, ih * 0.1))
    }).catch(() => {})
    return () => { cancelled = true }
  }, [tool, memeUrl, topText, bottomText, memeFont, memeSize, memeColor, memeModernBar])

  // ---------------- SPOT / WATERMARK REMOVER STATE ----------------
  const inpaintCanvasRef = useRef(null)
  const maskCanvasRef = useRef(null)
  const inpaintInputRef = useRef(null)
  const paintingRef = useRef(false)
  const [inpaintUrl, setInpaintUrl] = useState('')
  const [brushSize, setBrushSize] = useState(28)
  const [hasMask, setHasMask] = useState(false)
  const [inpaintBusy, setInpaintBusy] = useState(false)
  const [inpaintDims, setInpaintDims] = useState({ w: 0, h: 0 })

  const loadInpaintImage = async (url) => {
    try {
      const img = await loadImg(url)
      const scale = Math.min(1, 1080 / Math.max(img.naturalWidth, img.naturalHeight))
      const w = Math.max(1, Math.round(img.naturalWidth * scale))
      const h = Math.max(1, Math.round(img.naturalHeight * scale))
      setInpaintUrl(url)
      setInpaintDims({ w, h })
      setHasMask(false)
      window.setTimeout(() => {
        const c = inpaintCanvasRef.current
        const m = maskCanvasRef.current
        if (!c || !m) return
        c.width = w; c.height = h
        m.width = w; m.height = h
        c.getContext('2d').drawImage(img, 0, 0, w, h)
        m.getContext('2d').clearRect(0, 0, w, h)
      }, 30)
    } catch {
      // ignore
    }
  }

  const paintStroke = (event) => {
    const m = maskCanvasRef.current
    if (!m || !inpaintDims.w) return
    const rect = m.getBoundingClientRect()
    const x = ((event.clientX - rect.left) / rect.width) * m.width
    const y = ((event.clientY - rect.top) / rect.height) * m.height
    const ctx = m.getContext('2d')
    ctx.fillStyle = 'rgba(244, 63, 94, 0.72)'
    ctx.beginPath()
    ctx.arc(x, y, brushSize, 0, Math.PI * 2)
    ctx.fill()
    setHasMask(true)
  }

  const applySpotRemoval = () => {
    const c = inpaintCanvasRef.current
    const m = maskCanvasRef.current
    if (!c || !m || !hasMask) return
    setInpaintBusy(true)
    window.setTimeout(() => {
      const ctx = c.getContext('2d')
      const mCtx = m.getContext('2d')
      const imgData = ctx.getImageData(0, 0, c.width, c.height)
      const maskPixels = mCtx.getImageData(0, 0, m.width, m.height).data
      const mask = new Uint8Array(c.width * c.height)
      for (let i = 0; i < mask.length; i += 1) {
        if (maskPixels[i * 4 + 3] > 20) mask[i] = 1
      }
      runDiffusionInpaint(imgData, mask, c.width, c.height, 28)
      ctx.putImageData(imgData, 0, 0)
      mCtx.clearRect(0, 0, m.width, m.height)
      setHasMask(false)
      setInpaintBusy(false)
    }, 30)
  }

  const downloadCanvas = (ref, filename) => {
    const canvas = ref.current
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (!blob) return
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = filename
      a.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    }, 'image/png')
  }

  return (
    <div className="split-view">
      <div className="split-main">
        {/* Sub-tool Switcher Bar */}
        <div className="creator-switcher" role="tablist" aria-label="Creator tools">
          {TOOL_TABS.map((t) => {
            const Icon = t.icon
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tool === t.id}
                className={tool === t.id ? 'active' : ''}
                onClick={() => setTool(t.id)}
              >
                <Icon size={14} /> <span>{t.label}</span>
              </button>
            )
          })}
        </div>

        {/* COLLAGE CANVAS */}
        {tool === 'collage' && (
          <div className="canvas-shell">
            {!collagePhotos.length ? (
              <div className="canvas-empty">
                <div className="canvas-empty-card">
                  <button type="button" className="drop-icon-btn" onClick={() => collageInputRef.current?.click()}>
                    <LayoutGrid size={26} />
                  </button>
                  <h2>Collage Maker</h2>
                  <p>Combine 2 to 4 photos into crisp Instagram grids, side-by-side splits, or feature layouts — zero watermarks.</p>
                  <div className="empty-actions">
                    <button type="button" className="btn-lime" onClick={() => collageInputRef.current?.click()}>
                      <Upload size={15} /> Select 2–4 Photos
                    </button>
                  </div>
                  <div className="sample-strip">
                    <span>OR TEST INSTANTLY:</span>
                    <div className="sample-buttons">
                      <button type="button" onClick={loadCollageDemo}>
                        <Sparkles size={12} /> Demo 4-Photo Grid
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
                    <strong>Collage ({collagePhotos.length} photos)</strong>
                  </div>
                  <button type="button" className="tool-pill" onClick={() => collageInputRef.current?.click()}>
                    <Upload size={13} /> <span>Replace Photos</span>
                  </button>
                </div>
                <div className="canvas-stage">
                  <canvas ref={collageCanvasRef} className="creator-canvas" />
                </div>
              </>
            )}
            <input ref={collageInputRef} type="file" multiple hidden accept="image/*" onChange={(e) => { handleCollageFiles(e.target.files); e.currentTarget.value = '' }} />
          </div>
        )}

        {/* MEME CANVAS */}
        {tool === 'meme' && (
          <div className="canvas-shell">
            {!memeUrl ? (
              <div className="canvas-empty">
                <div className="canvas-empty-card">
                  <button type="button" className="drop-icon-btn" onClick={() => memeInputRef.current?.click()}>
                    <MessageSquareQuote size={26} />
                  </button>
                  <h2>Meme Maker</h2>
                  <p>Create viral Impact-style or modern white-header memes in seconds — crisp export with zero watermarks.</p>
                  <div className="empty-actions">
                    <button type="button" className="btn-lime" onClick={() => memeInputRef.current?.click()}>
                      <Upload size={15} /> Upload Photo
                    </button>
                  </div>
                  <div className="sample-strip">
                    <span>OR TRY DEMO:</span>
                    <div className="sample-buttons">
                      <button type="button" onClick={() => setMemeUrl('/demo-landscape.jpg')}>
                        <Sparkles size={12} /> Landscape Meme
                      </button>
                      <button type="button" onClick={() => setMemeUrl('/demo-portrait.jpg')}>
                        <Sparkles size={12} /> Portrait Meme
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
                    <strong>Meme Preview</strong>
                  </div>
                  <button type="button" className="tool-pill" onClick={() => memeInputRef.current?.click()}>
                    <Upload size={13} /> <span>Change Photo</span>
                  </button>
                </div>
                <div className="canvas-stage">
                  <canvas ref={memeCanvasRef} className="creator-canvas" />
                </div>
              </>
            )}
            <input ref={memeInputRef} type="file" hidden accept="image/*" onChange={async (e) => {
              const f = e.target.files?.[0]
              e.currentTarget.value = ''
              if (!f) return
              try {
                const usable = isHeicFile(f) ? await convertHeicToJpegFile(f) : f
                setMemeUrl(URL.createObjectURL(usable))
              } catch {
                // ignore unreadable
              }
            }} />
          </div>
        )}

        {/* SPOT / WATERMARK REMOVER CANVAS */}
        {tool === 'inpaint' && (
          <div className="canvas-shell">
            {!inpaintUrl ? (
              <div className="canvas-empty">
                <div className="canvas-empty-card">
                  <button type="button" className="drop-icon-btn" onClick={() => inpaintInputRef.current?.click()}>
                    <Eraser size={26} />
                  </button>
                  <h2>Spot &amp; Watermark Remover</h2>
                  <p>Brush over small logos, date stamps, text, or blemishes — smooths &amp; blends them cleanly using local diffusion inpainting.</p>
                  <div className="empty-actions">
                    <button type="button" className="btn-lime" onClick={() => inpaintInputRef.current?.click()}>
                      <Upload size={15} /> Upload Photo
                    </button>
                  </div>
                  <div className="sample-strip">
                    <span>OR TRY DEMO:</span>
                    <div className="sample-buttons">
                      <button type="button" onClick={() => loadInpaintImage('/demo-landscape.jpg')}>
                        <Sparkles size={12} /> Demo Landscape
                      </button>
                      <button type="button" onClick={() => loadInpaintImage('/demo-portrait.jpg')}>
                        <Sparkles size={12} /> Demo Portrait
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
                    <strong>Paint over spot / watermark to erase</strong>
                  </div>
                  <div className="canvas-tools">
                    <button type="button" className="tool-pill" onClick={() => loadInpaintImage(inpaintUrl)} title="Reset image">
                      <RotateCcw size={13} /> <span>Reset</span>
                    </button>
                    <button type="button" className="tool-pill" onClick={() => inpaintInputRef.current?.click()}>
                      <Upload size={13} />
                    </button>
                  </div>
                </div>
                <div className="canvas-stage">
                  <div className="inpaint-stack">
                    <canvas ref={inpaintCanvasRef} className="creator-canvas" />
                    <canvas
                      ref={maskCanvasRef}
                      className="inpaint-mask-canvas"
                      onPointerDown={(e) => { paintingRef.current = true; paintStroke(e) }}
                      onPointerMove={(e) => { if (paintingRef.current) paintStroke(e) }}
                      onPointerUp={() => { paintingRef.current = false }}
                      onPointerLeave={() => { paintingRef.current = false }}
                    />
                  </div>
                </div>
              </>
            )}
            <input ref={inpaintInputRef} type="file" hidden accept="image/*" onChange={async (e) => {
              const f = e.target.files?.[0]
              e.currentTarget.value = ''
              if (!f) return
              try {
                const usable = isHeicFile(f) ? await convertHeicToJpegFile(f) : f
                loadInpaintImage(URL.createObjectURL(usable))
              } catch {
                // ignore unreadable
              }
            }} />
          </div>
        )}
      </div>

      {/* Right Inspector */}
      <aside className="inspector">
        {tool === 'collage' && (
          <>
            <section className="ins-card">
              <div className="ins-head"><span className="ins-kicker">LAYOUT</span></div>
              <div className="preset-chips-scroll">
                {COLLAGE_LAYOUTS.map((l) => (
                  <button key={l.id} type="button" className={`mini-preset ${collageLayout === l.id ? 'active' : ''}`} onClick={() => setCollageLayout(l.id)}>
                    <strong>{l.label}</strong>
                    <small className="mono">{l.slots}</small>
                  </button>
                ))}
              </div>
              <div className="scale-pills" style={{ marginTop: 10 }}>
                {[
                  { id: 'square', label: '1:1' },
                  { id: 'portrait', label: '4:5' },
                  { id: 'wide', label: '16:9' },
                ].map((r) => (
                  <button key={r.id} type="button" className={collageRatio === r.id ? 'active' : ''} onClick={() => setCollageRatio(r.id)}>
                    {r.label}
                  </button>
                ))}
              </div>
            </section>
            <section className="ins-card">
              <div className="slider-stack">
                <label className="slider-field">
                  <span>Border Gap <b className="mono">{collageGap}px</b></span>
                  <input type="range" min="0" max="42" value={collageGap} onChange={(e) => setCollageGap(Number(e.target.value))} />
                </label>
                <label className="slider-field">
                  <span>Corner Roundness <b className="mono">{collageRadius}px</b></span>
                  <input type="range" min="0" max="48" value={collageRadius} onChange={(e) => setCollageRadius(Number(e.target.value))} />
                </label>
                <label className="ins-field">
                  <span>Canvas Background</span>
                  <div className="ins-input">
                    <input type="color" value={collageBg} onChange={(e) => setCollageBg(e.target.value)} className="caption-color-pick full-color" />
                  </div>
                </label>
              </div>
            </section>
            <div className="ins-cta">
              <button type="button" className="btn-lime full" disabled={!collagePhotos.length} onClick={() => downloadCanvas(collageCanvasRef, 'resizephoto-collage.png')}>
                <ArrowDownToLine size={15} /> Download Collage (PNG)
              </button>
            </div>
          </>
        )}

        {tool === 'meme' && (
          <>
            <section className="ins-card">
              <div className="ins-head"><span className="ins-kicker">MEME TEXT</span></div>
              <div className="stamp-fields">
                <label className="ins-field">
                  <span>Top Text</span>
                  <div className="ins-input"><input type="text" value={topText} onChange={(e) => setTopText(e.target.value)} /></div>
                </label>
                <label className="ins-field">
                  <span>Bottom Text</span>
                  <div className="ins-input"><input type="text" value={bottomText} onChange={(e) => setBottomText(e.target.value)} /></div>
                </label>
              </div>
              <div className="dim-grid two" style={{ marginTop: 10 }}>
                <label className="ins-field">
                  <span>Font</span>
                  <div className="ins-input">
                    <select className="full-select" value={memeFont} onChange={(e) => setMemeFont(e.target.value)}>
                      <option value="Impact">Impact Classic</option>
                      <option value="Plus Jakarta Sans">Modern Bold</option>
                      <option value="Space Grotesk">Geometric</option>
                    </select>
                  </div>
                </label>
                <label className="ins-field">
                  <span>Color</span>
                  <div className="ins-input">
                    <input type="color" value={memeColor} onChange={(e) => setMemeColor(e.target.value)} className="caption-color-pick full-color" />
                  </div>
                </label>
              </div>
              <label className="slider-field" style={{ marginTop: 10 }}>
                <span>Text Size <b className="mono">{memeSize}px</b></span>
                <input type="range" min="28" max="92" value={memeSize} onChange={(e) => setMemeSize(Number(e.target.value))} />
              </label>
              <label className="check-row">
                <input type="checkbox" checked={memeModernBar} onChange={(e) => setMemeModernBar(e.target.checked)} />
                <span>Modern white top caption bar</span>
              </label>
            </section>
            <div className="ins-cta">
              <button type="button" className="btn-lime full" disabled={!memeUrl} onClick={() => downloadCanvas(memeCanvasRef, 'resizephoto-meme.png')}>
                <ArrowDownToLine size={15} /> Download Meme (PNG)
              </button>
            </div>
          </>
        )}

        {tool === 'inpaint' && (
          <>
            <section className="ins-card glow-card">
              <div className="ins-head"><span className="ins-kicker"><Eraser size={11} /> BRUSH INPAINT</span></div>
              <p className="ins-muted">Paint over small watermarks, date stamps, dust spots, or blemishes, then click Erase.</p>
              <label className="slider-field" style={{ marginTop: 12 }}>
                <span>Brush Size <b className="mono">{brushSize}px</b></span>
                <input type="range" min="8" max="72" value={brushSize} onChange={(e) => setBrushSize(Number(e.target.value))} />
              </label>
              <p className="ins-hint">Best for small logos, text stamps &amp; clean backgrounds. Complex large objects require generative server inpainting.</p>
            </section>
            <div className="ins-cta">
              <button type="button" className="btn-lime full" disabled={!hasMask || inpaintBusy} onClick={applySpotRemoval}>
                {inpaintBusy ? 'Erasing & Blending…' : 'Erase Painted Area ✦'}
              </button>
              <button
                type="button"
                className="btn-ghost full"
                disabled={!hasMask}
                onClick={() => {
                  const m = maskCanvasRef.current
                  if (m) m.getContext('2d').clearRect(0, 0, m.width, m.height)
                  setHasMask(false)
                }}
              >
                Clear Brush Mask
              </button>
              <button type="button" className="btn-cyan full" disabled={!inpaintUrl} onClick={() => downloadCanvas(inpaintCanvasRef, 'resizephoto-cleaned.png')}>
                <ArrowDownToLine size={15} /> Download Cleaned PNG
              </button>
            </div>
          </>
        )}
      </aside>
    </div>
  )
}
