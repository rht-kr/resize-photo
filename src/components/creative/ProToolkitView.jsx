import { useEffect, useRef, useState } from 'react'
import QRCode from 'qrcode'
import {
  AlertTriangle,
  ArrowDownToLine,
  CopyCheck,
  Expand,
  Film,
  Info,
  QrCode,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react'
import { convertHeicToJpegFile, isHeicFile } from '../../lib/heicConverter'
import { encodeAnimatedGif } from '../../lib/gifEncoder'
import { CAMERA_MOTIONS, computeCameraTransform } from '../../lib/cameraMotions'
import { expandImageToCanvas, hashImageFile, hashSimilarityPercent, parseJpegExif } from '../../lib/mediaUtils'
import { formatBytes } from '../../lib/presets'

const TOOL_TABS = [
  { id: 'expand', label: 'Image Expand', icon: Expand },
  { id: 'gif', label: 'GIF & Motion', icon: Film },
  { id: 'qr', label: 'QR Generator', icon: QrCode },
  { id: 'exif', label: 'EXIF & Strip', icon: Info },
  { id: 'dupes', label: 'Duplicates', icon: CopyCheck },
]

const EXPAND_RATIOS = [
  { label: 'Margin %', value: 0 },
  { label: '16:9', value: 16 / 9 },
  { label: '9:16', value: 9 / 16 },
  { label: '1:1', value: 1 },
  { label: '4:5', value: 0.8 },
]

export function ProToolkitView({ initialTab = 'expand' }) {
  const [tab, setTab] = useState(initialTab)
  const [error, setError] = useState('')

  // 1. AI Image Expand state
  const expandInputRef = useRef(null)
  const [expandFile, setExpandFile] = useState(null)
  const [expandSrcUrl, setExpandSrcUrl] = useState('')
  const [expandOutUrl, setExpandOutUrl] = useState('')
  const [expandRatio, setExpandRatio] = useState(16 / 9)
  const [expandPct, setExpandPct] = useState(30)
  const [expandMode, setExpandMode] = useState('ambient')
  const [expandColor, setExpandColor] = useState('#0f172a')
  const [expandBusy, setExpandBusy] = useState(false)

  // 2. GIF & Motion / Slideshow state
  const gifInputRef = useRef(null)
  const [gifFiles, setGifFiles] = useState([])
  const [gifMotion, setGifMotion] = useState('ken-burns')
  const [gifParticles, setGifParticles] = useState('gold') // none | gold | snow | neon
  const [gifAnimatedBg, setGifAnimatedBg] = useState(true)
  const [gifReflection, setGifReflection] = useState(false)
  const [gifSize, setGifSize] = useState(320)
  const [gifOutUrl, setGifOutUrl] = useState('')
  const [gifOutBytes, setGifOutBytes] = useState(0)
  const [gifBusy, setGifBusy] = useState(false)

  // 3. QR Code state
  const [qrText, setQrText] = useState('https://resizephoto.app')
  const [qrFg, setQrFg] = useState('#0f172a')
  const [qrBg, setQrBg] = useState('#ffffff')
  const [qrWidth, setQrWidth] = useState(512)
  const [qrDataUrl, setQrDataUrl] = useState('')

  // 4. EXIF & Stripper state
  const exifInputRef = useRef(null)
  const [exifFile, setExifFile] = useState(null)
  const [exifMeta, setExifMeta] = useState(null)
  const [strippedUrl, setStrippedUrl] = useState('')
  const [strippedBytes, setStrippedBytes] = useState(0)

  // 5. Duplicate Finder state
  const dupeInputRef = useRef(null)
  const [dupeItems, setDupeItems] = useState([])
  const [dupePairs, setDupePairs] = useState([])
  const [dupeThresh, setDupeThresh] = useState(86)
  const [dupeBusy, setDupeBusy] = useState(false)

  // Revoke generated URLs on unmount
  const urlsRef = useRef([])
  useEffect(() => () => {
    urlsRef.current.forEach((u) => { if (u) URL.revokeObjectURL(u) })
  }, [])
  const trackUrl = (u) => { urlsRef.current.push(u); return u }

  // Live QR code generation
  useEffect(() => {
    if (tab !== 'qr' || !qrText.trim()) return undefined
    let cancelled = false
    QRCode.toDataURL(qrText.trim(), {
      width: qrWidth,
      margin: 2,
      color: { dark: qrFg, light: qrBg },
      errorCorrectionLevel: 'M',
    })
      .then((url) => { if (!cancelled) setQrDataUrl(url) })
      .catch(() => { if (!cancelled) setQrDataUrl('') })
    return () => { cancelled = true }
  }, [tab, qrText, qrFg, qrBg, qrWidth])

  // Helpers
  const safeImageFile = async (f) => (isHeicFile(f) ? convertHeicToJpegFile(f) : f)

  // --- Image Expand ---
  const handleExpandUpload = async (raw) => {
    if (!raw) return
    setError('')
    try {
      const f = await safeImageFile(raw)
      setExpandFile(f)
      setExpandSrcUrl(trackUrl(URL.createObjectURL(f)))
      setExpandOutUrl('')
    } catch (err) {
      setError(err?.message || 'Could not load image.')
    }
  }

  const runExpand = async () => {
    if (!expandSrcUrl) return
    setExpandBusy(true)
    setError('')
    try {
      const img = new Image()
      await new Promise((resolve, reject) => {
        img.onload = resolve
        img.onerror = () => reject(new Error('Could not decode photo.'))
        img.src = expandSrcUrl
      })
      const canvas = expandImageToCanvas(img, {
        ratio: expandRatio,
        expandPct,
        mode: expandMode,
        bgColor: expandColor,
      })
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.93))
      if (!blob) throw new Error('Expand export failed.')
      setExpandOutUrl(trackUrl(URL.createObjectURL(blob)))
    } catch (err) {
      setError(err?.message || 'Expand failed.')
    } finally {
      setExpandBusy(false)
    }
  }

  // --- GIF & Motion / Slideshow ---
  const handleGifUpload = async (fileList) => {
    const arr = Array.from(fileList || []).slice(0, 6)
    if (!arr.length) return
    setError('')
    try {
      const ready = []
      for (const f of arr) ready.push(await safeImageFile(f))
      setGifFiles(ready)
      setGifOutUrl('')
    } catch (err) {
      setError(err?.message || 'Could not read image files.')
    }
  }

  const renderAnimatedGif = async () => {
    if (!gifFiles.length) return
    setGifBusy(true)
    setError('')
    try {
      const imgs = []
      for (const f of gifFiles) {
        const u = URL.createObjectURL(f)
        const img = new Image()
        await new Promise((resolve, reject) => {
          img.onload = () => { URL.revokeObjectURL(u); resolve() }
          img.onerror = () => { URL.revokeObjectURL(u); reject(new Error(`Could not decode ${f.name}`)) }
          img.src = u
        })
        imgs.push(img)
      }

      const w = gifSize
      const h = gifSize
      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      const totalFrames = imgs.length > 1 ? imgs.length * 8 : 18
      const frames = []

      // Seeded particle positions
      const particles = Array.from({ length: 24 }, (_, idx) => ({
        x: ((idx * 53) % 100) / 100,
        y: ((idx * 37) % 100) / 100,
        s: 1.8 + (idx % 4) * 1.1,
        sp: 0.4 + (idx % 5) * 0.22,
      }))

      for (let f = 0; f < totalFrames; f += 1) {
        const t = f / Math.max(1, totalFrames - 1)
        const wave = Math.sin(t * Math.PI * 2)

        // Background
        if (gifAnimatedBg) {
          const shift = Math.round(wave * 35)
          const g = ctx.createLinearGradient(0, 0, w, h)
          g.addColorStop(0, `hsl(${230 + shift}, 62%, 14%)`)
          g.addColorStop(1, `hsl(${280 - shift}, 58%, 20%)`)
          ctx.fillStyle = g
        } else {
          ctx.fillStyle = '#0f172a'
        }
        ctx.fillRect(0, 0, w, h)

        // Pick active slide (or single photo)
        const seg = imgs.length > 1 ? Math.floor(f / 8) : 0
        const nextSeg = imgs.length > 1 ? (seg + 1) % imgs.length : 0
        const localT = imgs.length > 1 ? (f % 8) / 7 : t

        const drawSubject = (im, alpha, scaleBoost, ox, oy, rotRad) => {
          const ratio = Math.min((w * (gifReflection ? 0.72 : 0.92)) / im.naturalWidth, (h * (gifReflection ? 0.62 : 0.92)) / im.naturalHeight)
          const dw = im.naturalWidth * ratio * scaleBoost
          const dh = im.naturalHeight * ratio * scaleBoost
          const cx = w / 2 + ox
          const cy = (gifReflection ? h * 0.42 : h / 2) + oy

          ctx.save()
          ctx.globalAlpha = alpha
          ctx.translate(cx, cy)
          ctx.rotate(rotRad)
          ctx.shadowColor = 'rgba(0,0,0,0.4)'
          ctx.shadowBlur = 14
          ctx.drawImage(im, -dw / 2, -dh / 2, dw, dh)
          ctx.restore()

          if (gifReflection) {
            ctx.save()
            ctx.globalAlpha = alpha * 0.24
            ctx.translate(cx, cy + dh + 6)
            ctx.scale(1, -0.45)
            ctx.drawImage(im, -dw / 2, -dh / 2, dw, dh)
            ctx.restore()
          }
        }

        const cam = computeCameraTransform(gifMotion, localT, w, h)

        if (imgs.length > 1 && localT > 0.72) {
          const blend = (localT - 0.72) / 0.28
          drawSubject(imgs[seg], 1 - blend, cam.scale, cam.tx, cam.ty, cam.rot)
          drawSubject(imgs[nextSeg], blend, cam.scale, cam.tx, cam.ty, cam.rot)
        } else {
          drawSubject(imgs[seg], 1, cam.scale, cam.tx, cam.ty, cam.rot)
        }

        // Animated Particles (Gold / Snow / Neon Dust)
        if (gifParticles !== 'none') {
          for (const pt of particles) {
            const px = ((pt.x + t * pt.sp * 0.25) % 1) * w
            const py = ((pt.y + (gifParticles === 'snow' ? t * pt.sp : -t * pt.sp)) % 1 + 1) % 1 * h
            ctx.beginPath()
            ctx.arc(px, py, pt.s, 0, Math.PI * 2)
            ctx.fillStyle = gifParticles === 'gold'
              ? 'rgba(251, 191, 36, 0.78)'
              : gifParticles === 'snow'
                ? 'rgba(255, 255, 255, 0.85)'
                : 'rgba(34, 211, 238, 0.82)'
            ctx.fill()
          }
        }

        frames.push(ctx.getImageData(0, 0, w, h).data)
      }

      const bytes = encodeAnimatedGif(w, h, frames, imgs.length > 1 ? 120 : 95)
      const blob = new Blob([bytes], { type: 'image/gif' })
      setGifOutUrl(trackUrl(URL.createObjectURL(blob)))
      setGifOutBytes(blob.size)
    } catch (err) {
      setError(err?.message || 'Could not encode animated GIF.')
    } finally {
      setGifBusy(false)
    }
  }

  // --- EXIF & Metadata Stripper ---
  const handleExifUpload = async (raw) => {
    if (!raw) return
    setError('')
    setStrippedUrl('')
    setStrippedBytes(0)
    try {
      const f = raw
      const buf = await f.arrayBuffer()
      const parsed = parseJpegExif(buf)
      const u = URL.createObjectURL(f)
      let dims = { w: 0, h: 0 }
      try {
        const img = new Image()
        await new Promise((resolve, reject) => {
          img.onload = resolve
          img.onerror = reject
          img.src = u
        })
        dims = { w: img.naturalWidth, h: img.naturalHeight }
      } finally {
        URL.revokeObjectURL(u)
      }
      setExifFile(f)
      setExifMeta({ ...parsed, name: f.name, type: f.type || 'unknown', size: f.size, width: dims.w, height: dims.h })
    } catch (err) {
      setError(err?.message || 'Could not inspect metadata.')
    }
  }

  const stripExifMetadata = async () => {
    if (!exifFile) return
    setError('')
    try {
      const ready = await safeImageFile(exifFile)
      const u = URL.createObjectURL(ready)
      const img = new Image()
      await new Promise((resolve, reject) => {
        img.onload = resolve
        img.onerror = () => reject(new Error('Could not decode image.'))
        img.src = u
      })
      const c = document.createElement('canvas')
      c.width = img.naturalWidth
      c.height = img.naturalHeight
      c.getContext('2d').drawImage(img, 0, 0)
      URL.revokeObjectURL(u)
      const mime = ready.type === 'image/png' ? 'image/png' : 'image/jpeg'
      const blob = await new Promise((resolve) => c.toBlob(resolve, mime, 0.92))
      if (!blob) throw new Error('Could not strip metadata.')
      setStrippedUrl(trackUrl(URL.createObjectURL(blob)))
      setStrippedBytes(blob.size)
    } catch (err) {
      setError(err?.message || 'EXIF stripping failed.')
    }
  }

  // --- Duplicate Photo Finder ---
  const handleDupeUpload = async (fileList) => {
    const arr = Array.from(fileList || []).slice(0, 30)
    if (!arr.length) return
    setDupeBusy(true)
    setError('')
    try {
      const hashed = []
      for (const raw of arr) {
        const ready = await safeImageFile(raw)
        const info = await hashImageFile(ready)
        trackUrl(info.thumbUrl)
        hashed.push({
          id: `${raw.name}-${raw.size}-${Math.random().toString(36).slice(2, 6)}`,
          name: raw.name,
          size: raw.size,
          ...info,
        })
      }
      setDupeItems(hashed)
    } catch (err) {
      setError(err?.message || 'Duplicate scan failed.')
    } finally {
      setDupeBusy(false)
    }
  }

  useEffect(() => {
    if (dupeItems.length < 2) { setDupePairs([]); return }
    const pairs = []
    for (let i = 0; i < dupeItems.length; i += 1) {
      for (let j = i + 1; j < dupeItems.length; j += 1) {
        const sim = hashSimilarityPercent(dupeItems[i].hash, dupeItems[j].hash)
        if (sim >= dupeThresh) {
          pairs.push({ a: dupeItems[i], b: dupeItems[j], similarity: sim })
        }
      }
    }
    pairs.sort((x, y) => y.similarity - x.similarity)
    setDupePairs(pairs)
  }, [dupeItems, dupeThresh])

  return (
    <div className="split-view">
      <div className="split-main">
        <div className="canvas-shell pro-toolkit-main">
          <div className="canvas-topbar">
            <div className="canvas-file-meta">
              <span className="meta-dot" />
              <strong>Pro Toolkit</strong>
              <span className="meta-sep">/</span>
              <span className="mono">100% LOCAL · ZERO UPLOADS</span>
            </div>
            <div className="toolkit-tabs" role="tablist">
              {TOOL_TABS.map((item) => {
                const Icon = item.icon
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={tab === item.id}
                    className={`tool-pill ${tab === item.id ? 'active' : ''}`}
                    onClick={() => { setTab(item.id); setError('') }}
                  >
                    <Icon size={13} /> <span>{item.label}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="pro-toolkit-stage">
            {/* TAB 1: IMAGE EXPAND */}
            {tab === 'expand' && (
              !expandSrcUrl ? (
                <div className="canvas-empty-card">
                  <button type="button" className="drop-icon-btn" onClick={() => expandInputRef.current?.click()}><Expand size={26} /></button>
                  <h2>AI Image Expand (Uncrop)</h2>
                  <p>Expand any photo to 16:9, 9:16, 1:1, or extra margins with smart ambient blur or mirrored edge outpaint.</p>
                  <button type="button" className="btn-lime" onClick={() => expandInputRef.current?.click()}>
                    <Upload size={15} /> Upload Photo to Expand
                  </button>
                </div>
              ) : (
                <img src={expandOutUrl || expandSrcUrl} alt="Expanded preview" className="toolkit-preview-img" />
              )
            )}

            {/* TAB 2: GIF & MOTION */}
            {tab === 'gif' && (
              !gifFiles.length ? (
                <div className="canvas-empty-card">
                  <button type="button" className="drop-icon-btn" onClick={() => gifInputRef.current?.click()}><Film size={26} /></button>
                  <h2>Photo to GIF &amp; Slideshow Maker</h2>
                  <p>Upload 1 photo for camera motion + particles, or multiple photos (up to 6) for an animated GIF slideshow.</p>
                  <button type="button" className="btn-lime" onClick={() => gifInputRef.current?.click()}>
                    <Upload size={15} /> Select 1–6 Photos
                  </button>
                </div>
              ) : gifOutUrl ? (
                <div className="toolkit-center-col">
                  <img src={gifOutUrl} alt="Animated GIF preview" className="toolkit-preview-img" />
                  <small className="mono">{formatBytes(gifOutBytes)} · Animated GIF89a</small>
                </div>
              ) : (
                <div className="toolkit-center-col">
                  <p className="ins-muted">{gifFiles.length} photo{gifFiles.length > 1 ? 's' : ''} ready — click <strong>Generate Animated GIF</strong> on the right!</p>
                  <div className="toolkit-mini-thumbs">
                    {gifFiles.map((f, i) => <span key={i} className="mono">{f.name}</span>)}
                  </div>
                </div>
              )
            )}

            {/* TAB 3: QR GENERATOR */}
            {tab === 'qr' && (
              <div className="toolkit-center-col">
                {qrDataUrl ? (
                  <img src={qrDataUrl} alt="Generated QR code" className="qr-preview-img" />
                ) : (
                  <p className="ins-muted">Enter any URL, text, or UPI ID to generate a scannable QR code.</p>
                )}
              </div>
            )}

            {/* TAB 4: EXIF & PRIVACY */}
            {tab === 'exif' && (
              !exifMeta ? (
                <div className="canvas-empty-card">
                  <button type="button" className="drop-icon-btn" onClick={() => exifInputRef.current?.click()}><ShieldCheck size={26} /></button>
                  <h2>Metadata Viewer &amp; EXIF Remover</h2>
                  <p>Inspect hidden camera, software, timestamp &amp; GPS tags — then strip all metadata privately in 1 click.</p>
                  <button type="button" className="btn-lime" onClick={() => exifInputRef.current?.click()}>
                    <Upload size={15} /> Inspect Photo Metadata
                  </button>
                </div>
              ) : (
                <div className="exif-table-card">
                  <h3>{exifMeta.name}</h3>
                  {exifMeta.hasGps && (
                    <div className="exif-warn"><AlertTriangle size={14} /> GPS location metadata detected — recommended to strip before sharing!</div>
                  )}
                  <div className="auto-spec-summary">
                    <div><span>Dimensions</span><strong className="mono">{exifMeta.width} × {exifMeta.height} px</strong></div>
                    <div><span>File Size</span><strong className="mono">{formatBytes(exifMeta.size)}</strong></div>
                    <div><span>Format</span><strong className="mono">{exifMeta.type}</strong></div>
                    <div><span>EXIF Present</span><strong>{exifMeta.hasExif ? `Yes (${exifMeta.tagCount} tags)` : 'None detected'}</strong></div>
                    <div><span>GPS Tag</span><strong>{exifMeta.hasGps ? 'Yes ⚠️' : 'Not present'}</strong></div>
                    {exifMeta.make && <div><span>Camera Make</span><strong>{exifMeta.make}</strong></div>}
                    {exifMeta.model && <div><span>Camera Model</span><strong>{exifMeta.model}</strong></div>}
                    {exifMeta.dateTime && <div><span>Date Taken</span><strong className="mono">{exifMeta.dateTime}</strong></div>}
                    {exifMeta.software && <div><span>Software</span><strong>{exifMeta.software}</strong></div>}
                    <div><span>Orientation</span><strong className="mono">{exifMeta.orientation}</strong></div>
                  </div>
                  {strippedUrl && (
                    <div className="exif-ok"><ShieldCheck size={14} /> Clean file ready ({formatBytes(strippedBytes)}) — all EXIF/GPS metadata stripped!</div>
                  )}
                </div>
              )
            )}

            {/* TAB 5: DUPLICATE FINDER */}
            {tab === 'dupes' && (
              !dupeItems.length ? (
                <div className="canvas-empty-card">
                  <button type="button" className="drop-icon-btn" onClick={() => dupeInputRef.current?.click()}><CopyCheck size={26} /></button>
                  <h2>Duplicate Photo Finder</h2>
                  <p>Select multiple photos to detect exact &amp; visually similar duplicates locally using 64-bit perceptual hashing.</p>
                  <button type="button" className="btn-lime" onClick={() => dupeInputRef.current?.click()} disabled={dupeBusy}>
                    <Upload size={15} /> {dupeBusy ? 'Scanning…' : 'Select Photos to Scan'}
                  </button>
                </div>
              ) : (
                <div className="dupe-results-wrap">
                  <div className="dupe-summary">
                    <strong>{dupeItems.length} scanned</strong> · <span>{dupePairs.length} duplicate pair{dupePairs.length === 1 ? '' : 's'} ≥ {dupeThresh}% similar</span>
                  </div>
                  {dupePairs.length === 0 ? (
                    <p className="ins-muted">No duplicates found at {dupeThresh}% threshold — try lowering the sensitivity slider.</p>
                  ) : (
                    <div className="dupe-pair-list">
                      {dupePairs.map((pair, idx) => (
                        <div key={idx} className="dupe-pair-card">
                          <div className="dupe-thumb-col">
                            <img src={pair.a.thumbUrl} alt={pair.a.name} />
                            <small>{pair.a.name}</small>
                            <span className="mono">{formatBytes(pair.a.size)}</span>
                          </div>
                          <div className="dupe-sim-badge mono">{pair.similarity}%</div>
                          <div className="dupe-thumb-col">
                            <img src={pair.b.thumbUrl} alt={pair.b.name} />
                            <small>{pair.b.name}</small>
                            <span className="mono">{formatBytes(pair.b.size)}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )
            )}
          </div>
        </div>
      </div>

      {/* Right Inspector */}
      <aside className="inspector">
        <input ref={expandInputRef} type="file" hidden accept="image/*" onChange={(e) => { handleExpandUpload(e.target.files?.[0]); e.currentTarget.value = '' }} />
        <input ref={gifInputRef} type="file" hidden multiple accept="image/*" onChange={(e) => { handleGifUpload(e.target.files); e.currentTarget.value = '' }} />
        <input ref={exifInputRef} type="file" hidden accept="image/*" onChange={(e) => { handleExifUpload(e.target.files?.[0]); e.currentTarget.value = '' }} />
        <input ref={dupeInputRef} type="file" hidden multiple accept="image/*" onChange={(e) => { handleDupeUpload(e.target.files); e.currentTarget.value = '' }} />

        {tab === 'expand' && (
          <section className="ins-card glow-card">
            <div className="ins-head"><span className="ins-kicker"><Expand size={11} /> IMAGE EXPAND</span></div>
            <p className="ins-muted">Uses local ambient-blur / mirror edge expansion (not cloud generative diffusion).</p>
            <div className="ratio-grid">
              {EXPAND_RATIOS.map((r) => (
                <button key={r.label} type="button" className={expandRatio === r.value ? 'active' : ''} onClick={() => setExpandRatio(r.value)}>
                  {r.label}
                </button>
              ))}
            </div>
            {expandRatio === 0 && (
              <label className="slider-field" style={{ marginTop: 10 }}>
                <span>Extra Margin <b className="mono">+{expandPct}%</b></span>
                <input type="range" min="10" max="75" value={expandPct} onChange={(e) => setExpandPct(Number(e.target.value))} />
              </label>
            )}
            <div className="seg-mini" style={{ width: '100%', marginTop: 12 }}>
              {['ambient', 'mirror', 'solid'].map((m) => (
                <button key={m} type="button" className={expandMode === m ? 'active' : ''} onClick={() => setExpandMode(m)}>
                  {m.toUpperCase()}
                </button>
              ))}
            </div>
            {expandMode === 'solid' && (
              <div className="border-color-row" style={{ marginTop: 10 }}>
                <small>Fill Color</small>
                <input type="color" value={expandColor} onChange={(e) => setExpandColor(e.target.value)} className="caption-color-pick" />
              </div>
            )}
            <div className="ins-cta" style={{ marginTop: 12 }}>
              <button type="button" className="btn-lime full" disabled={!expandFile || expandBusy} onClick={runExpand}>
                {expandBusy ? 'Expanding…' : 'Expand Image →'}
              </button>
              {expandOutUrl && (
                <a className="btn-cyan full" href={expandOutUrl} download="expanded-photo.jpg" style={{ textDecoration: 'none', justifyContent: 'center' }}>
                  <ArrowDownToLine size={15} /> Download Expanded
                </a>
              )}
              <button type="button" className="btn-ghost full" onClick={() => expandInputRef.current?.click()}>
                <Upload size={13} /> Change Photo
              </button>
            </div>
          </section>
        )}

        {tab === 'gif' && (
          <section className="ins-card glow-card">
            <div className="ins-head"><span className="ins-kicker"><Film size={11} /> GIF &amp; MOTION</span></div>
            <div className="ins-head">
              <span className="ins-kicker">CAMERA MOTION</span>
              <small className="mono">{CAMERA_MOTIONS.length}</small>
            </div>
            <div className="motion-preset-grid">
              {CAMERA_MOTIONS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  title={m.desc}
                  className={`motion-preset-btn ${gifMotion === m.id ? 'active' : ''}`}
                  onClick={() => setGifMotion(m.id)}
                >
                  <strong>{m.label}</strong>
                  <small>{m.desc}</small>
                </button>
              ))}
            </div>
            <label className="ins-field"><span>Animated Particles</span></label>
            <div className="seg-mini" style={{ width: '100%', marginBottom: 10 }}>
              {['none', 'gold', 'snow', 'neon'].map((p) => (
                <button key={p} type="button" className={gifParticles === p ? 'active' : ''} onClick={() => setGifParticles(p)}>
                  {p.toUpperCase()}
                </button>
              ))}
            </div>
            <label className="tile-wm-toggle"><input type="checkbox" checked={gifAnimatedBg} onChange={(e) => setGifAnimatedBg(e.target.checked)} /><span>Animated gradient background</span></label>
            <label className="tile-wm-toggle"><input type="checkbox" checked={gifReflection} onChange={(e) => setGifReflection(e.target.checked)} /><span>Shadow &amp; mirror reflection</span></label>
            <label className="slider-field" style={{ marginTop: 12 }}>
              <span>Output Size <b className="mono">{gifSize}px</b></span>
              <input type="range" min="200" max="480" step="40" value={gifSize} onChange={(e) => setGifSize(Number(e.target.value))} />
            </label>
            <div className="ins-cta" style={{ marginTop: 12 }}>
              <button type="button" className="btn-lime full" disabled={!gifFiles.length || gifBusy} onClick={renderAnimatedGif}>
                {gifBusy ? 'Encoding GIF89a…' : 'Generate Animated GIF →'}
              </button>
              {gifOutUrl && (
                <a className="btn-cyan full" href={gifOutUrl} download="animated-photo.gif" style={{ textDecoration: 'none', justifyContent: 'center' }}>
                  <ArrowDownToLine size={15} /> Download GIF ({formatBytes(gifOutBytes)})
                </a>
              )}
              <button type="button" className="btn-ghost full" onClick={() => gifInputRef.current?.click()}>
                <Upload size={13} /> Pick 1–6 Photos
              </button>
            </div>
          </section>
        )}

        {tab === 'qr' && (
          <section className="ins-card glow-card">
            <div className="ins-head"><span className="ins-kicker"><QrCode size={11} /> QR CODE GENERATOR</span></div>
            <label className="ins-field">
              <span>URL / Text / UPI ID</span>
              <div className="ins-input">
                <input type="text" value={qrText} onChange={(e) => setQrText(e.target.value)} placeholder="https://..." />
              </div>
            </label>
            <div className="border-color-row" style={{ marginTop: 12 }}>
              <small>Code Color</small>
              <input type="color" value={qrFg} onChange={(e) => setQrFg(e.target.value)} className="caption-color-pick" />
            </div>
            <div className="border-color-row" style={{ marginTop: 8 }}>
              <small>Background</small>
              <input type="color" value={qrBg} onChange={(e) => setQrBg(e.target.value)} className="caption-color-pick" />
            </div>
            <label className="slider-field" style={{ marginTop: 12 }}>
              <span>Resolution <b className="mono">{qrWidth}px</b></span>
              <input type="range" min="256" max="1024" step="64" value={qrWidth} onChange={(e) => setQrWidth(Number(e.target.value))} />
            </label>
            <div className="ins-cta" style={{ marginTop: 12 }}>
              {qrDataUrl && (
                <a className="btn-lime full" href={qrDataUrl} download="qrcode.png" style={{ textDecoration: 'none', justifyContent: 'center' }}>
                  <ArrowDownToLine size={15} /> Download PNG QR
                </a>
              )}
            </div>
          </section>
        )}

        {tab === 'exif' && (
          <section className="ins-card glow-card">
            <div className="ins-head"><span className="ins-kicker"><ShieldCheck size={11} /> PRIVACY &amp; EXIF</span></div>
            <p className="ins-muted">Stripping re-encodes pixels cleanly on canvas, removing camera, software, timestamp &amp; GPS metadata.</p>
            <div className="ins-cta">
              <button type="button" className="btn-lime full" disabled={!exifFile} onClick={stripExifMetadata}>
                <Sparkles size={14} /> Strip All EXIF &amp; GPS →
              </button>
              {strippedUrl && (
                <a className="btn-cyan full" href={strippedUrl} download={`clean-${exifFile?.name || 'photo.jpg'}`} style={{ textDecoration: 'none', justifyContent: 'center' }}>
                  <ArrowDownToLine size={15} /> Download Clean Photo
                </a>
              )}
              <button type="button" className="btn-ghost full" onClick={() => exifInputRef.current?.click()}>
                <Upload size={13} /> Inspect Another Photo
              </button>
            </div>
          </section>
        )}

        {tab === 'dupes' && (
          <section className="ins-card glow-card">
            <div className="ins-head">
              <span className="ins-kicker"><CopyCheck size={11} /> DUPLICATE SCANNER</span>
              {dupeItems.length > 0 && (
                <button type="button" className="link-reset" onClick={() => { setDupeItems([]); setDupePairs([]) }}>
                  <Trash2 size={11} /> Clear
                </button>
              )}
            </div>
            <label className="slider-field">
              <span>Similarity Threshold <b className="mono">{dupeThresh}%</b></span>
              <input type="range" min="65" max="100" value={dupeThresh} onChange={(e) => setDupeThresh(Number(e.target.value))} />
            </label>
            <p className="ins-hint" style={{ marginTop: 8 }}>90–100% catches near-identical copies; 75–88% finds resized or re-compressed duplicates.</p>
            <div className="ins-cta" style={{ marginTop: 12 }}>
              <button type="button" className="btn-lime full" onClick={() => dupeInputRef.current?.click()} disabled={dupeBusy}>
                <Upload size={14} /> {dupeBusy ? 'Scanning…' : 'Scan Multiple Photos'}
              </button>
            </div>
          </section>
        )}

        {error && <p className="ins-error" role="alert">{error}</p>}
      </aside>
    </div>
  )
}
