import { useEffect, useRef, useState } from 'react'
import {
  ArrowDownToLine,
  ArrowLeft,
  ArrowRight,
  Camera,
  FileText,
  Plus,
  RotateCw,
  ScanLine,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import {
  buildPdfFromJpegs,
  createDemoDocumentFile,
  renderDocPageCanvas,
} from '../../lib/pdfBuilder'
import { convertHeicToJpegFile, isHeicFile } from '../../lib/heicConverter'
import { formatBytes } from '../../lib/presets'

const SCAN_MODES = [
  { id: 'magic', label: 'Magic Color', desc: 'Clean white + ink' },
  { id: 'bw', label: 'Crisp B&W', desc: 'Sharp photocopy' },
  { id: 'gray', label: 'Grayscale', desc: 'Soft document' },
  { id: 'original', label: 'Original', desc: 'No filter' },
]

let pageSeq = 1

export function DocScannerView() {
  const fileInputRef = useRef(null)
  const previewCanvasRef = useRef(null)
  const videoRef = useRef(null)
  const streamRef = useRef(null)

  const [pages, setPages] = useState([]) // [{ id, name, url, rotation }]
  const [activeIdx, setActiveIdx] = useState(0)
  const [scanMode, setScanMode] = useState('magic')
  const [contrast, setContrast] = useState(118)
  const [brightness, setBrightness] = useState(110)
  const [threshold, setThreshold] = useState(154)
  const [pageSize, setPageSize] = useState('a4') // a4 | letter | auto
  const [orientation, setOrientation] = useState('portrait')
  const [marginOn, setMarginOn] = useState(true)
  const [pdfName, setPdfName] = useState('scanned-document')
  const [cameraOpen, setCameraOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [lastPdfSize, setLastPdfSize] = useState(0)
  const [error, setError] = useState('')

  const activePage = pages[activeIdx] || null

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop())
      streamRef.current = null
    }
    setCameraOpen(false)
  }

  useEffect(() => () => {
    stopCamera()
  }, [])

  // Render live enhanced document preview
  useEffect(() => {
    if (!activePage || !previewCanvasRef.current || cameraOpen) return
    let cancelled = false
    renderDocPageCanvas(activePage.url, {
      rotation: activePage.rotation,
      mode: scanMode,
      contrast,
      brightness,
      threshold,
      maxSide: 1200,
    }).then((rendered) => {
      if (cancelled || !previewCanvasRef.current) return
      const target = previewCanvasRef.current
      target.width = rendered.width
      target.height = rendered.height
      target.getContext('2d').drawImage(rendered, 0, 0)
    }).catch((err) => {
      if (!cancelled) setError(err.message)
    })
    return () => { cancelled = true }
  }, [activePage, scanMode, contrast, brightness, threshold, cameraOpen])

  const addFiles = async (fileList) => {
    const arr = Array.from(fileList || [])
    if (!arr.length) return
    setError('')
    const added = []

    for (const f of arr) {
      let usable = f
      if (isHeicFile(f)) {
        try {
          usable = await convertHeicToJpegFile(f)
        } catch (err) {
          setError(err.message)
          continue
        }
      }
      if (!usable.type.startsWith('image/') && !/\.(jpe?g|png|webp|avif|gif|bmp)$/i.test(usable.name || '')) {
        continue
      }
      added.push({
        id: `pg-${Date.now()}-${pageSeq++}`,
        name: usable.name || `Page ${pages.length + added.length + 1}`,
        url: URL.createObjectURL(usable),
        rotation: 0,
      })
    }

    if (added.length) {
      setPages((prev) => {
        const next = [...prev, ...added]
        setActiveIdx(prev.length)
        return next
      })
    }
  }

  const startCamera = async () => {
    setError('')
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Camera access is unavailable in this browser. Upload photos instead.')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: false,
      })
      streamRef.current = stream
      setCameraOpen(true)
      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          videoRef.current.play().catch(() => {})
        }
      }, 60)
    } catch {
      setError('Camera permission denied or no camera detected. Use Upload Photos instead.')
    }
  }

  const snapFromCamera = () => {
    const v = videoRef.current
    if (!v || !v.videoWidth) return
    const c = document.createElement('canvas')
    c.width = v.videoWidth
    c.height = v.videoHeight
    c.getContext('2d').drawImage(v, 0, 0)
    c.toBlob((blob) => {
      if (!blob) return
      const url = URL.createObjectURL(blob)
      setPages((prev) => {
        const next = [...prev, { id: `cam-${Date.now()}-${pageSeq++}`, name: `Scan ${prev.length + 1}`, url, rotation: 0 }]
        setActiveIdx(next.length - 1)
        return next
      })
      stopCamera()
    }, 'image/jpeg', 0.92)
  }

  const loadDemoDoc = async () => {
    const demo = await createDemoDocumentFile()
    await addFiles([demo])
  }

  const rotateActive = () => {
    if (!activePage) return
    setPages((prev) => prev.map((p, i) => (i === activeIdx ? { ...p, rotation: (p.rotation + 90) % 360 } : p)))
  }

  const movePage = (idx, dir) => {
    const target = idx + dir
    if (target < 0 || target >= pages.length) return
    setPages((prev) => {
      const next = [...prev]
      const [item] = next.splice(idx, 1)
      next.splice(target, 0, item)
      return next
    })
    setActiveIdx(target)
  }

  const removePage = (idx) => {
    const target = pages[idx]
    if (target?.url?.startsWith('blob:')) URL.revokeObjectURL(target.url)
    setPages((prev) => {
      const next = prev.filter((_, i) => i !== idx)
      setActiveIdx((cur) => Math.max(0, Math.min(cur, next.length - 1)))
      return next
    })
  }

  const downloadSingleImage = async (mime = 'image/jpeg') => {
    if (!activePage) return
    setBusy(true)
    setError('')
    try {
      const c = await renderDocPageCanvas(activePage.url, {
        rotation: activePage.rotation,
        mode: scanMode,
        contrast,
        brightness,
        threshold,
        maxSide: 2000,
      })
      const blob = await new Promise((resolve) => c.toBlob(resolve, mime, 0.9))
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${pdfName.trim() || 'scan'}-page-${activeIdx + 1}.${mime === 'image/png' ? 'png' : 'jpg'}`
      a.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const exportPdf = async () => {
    if (!pages.length) return
    setBusy(true)
    setError('')
    try {
      const jpegPages = []
      for (const pg of pages) {
        const c = await renderDocPageCanvas(pg.url, {
          rotation: pg.rotation,
          mode: scanMode,
          contrast,
          brightness,
          threshold,
          maxSide: 1800,
        })
        const blob = await new Promise((resolve) => c.toBlob(resolve, 'image/jpeg', 0.86))
        const ab = await blob.arrayBuffer()
        jpegPages.push({ jpegBytes: new Uint8Array(ab), width: c.width, height: c.height })
      }
      const pdfBlob = buildPdfFromJpegs(jpegPages, {
        pageSize,
        orientation,
        margin: marginOn ? 24 : 0,
      })
      setLastPdfSize(pdfBlob.size)
      const url = URL.createObjectURL(pdfBlob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${(pdfName.trim() || 'scanned-document').replace(/\.pdf$/i, '')}.pdf`
      a.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1500)
    } catch (err) {
      setError(err.message || 'Could not generate PDF.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="split-view">
      <div className="split-main">
        <div
          className="canvas-shell"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault()
            addFiles(e.dataTransfer.files)
          }}
        >
          {cameraOpen ? (
            <>
              <div className="canvas-topbar">
                <div className="canvas-file-meta">
                  <span className="meta-dot" />
                  <strong>Live Camera Scanner</strong>
                </div>
                <button type="button" className="tool-pill" onClick={stopCamera}>
                  <X size={13} /> <span>Close Camera</span>
                </button>
              </div>
              <div className="canvas-stage doc-cam-stage">
                <div className="cam-frame-wrap">
                  <video ref={videoRef} playsInline muted autoPlay className="doc-cam-video" />
                  <div className="doc-cam-guide" aria-hidden="true">
                    <span>Align document inside frame</span>
                  </div>
                </div>
                <button type="button" className="cam-shutter-btn" onClick={snapFromCamera}>
                  <Camera size={18} /> Capture Page
                </button>
              </div>
            </>
          ) : !pages.length ? (
            <div className="canvas-empty">
              <div className="canvas-empty-rings" aria-hidden="true" />
              <div className="canvas-empty-card">
                <button type="button" className="drop-icon-btn" onClick={startCamera} aria-label="Scan with camera">
                  <ScanLine size={26} />
                </button>
                <h2>Document Scanner &amp; PDF Maker</h2>
                <p>Scan with your camera or convert photos into crisp, clean multi-page PDF documents — Magic Color, B&amp;W photocopy, zero watermarks.</p>
                <div className="doc-empty-btns">
                  <button type="button" className="btn-lime" onClick={startCamera}>
                    <Camera size={15} /> Scan with Camera
                  </button>
                  <button type="button" className="btn-ghost" onClick={() => fileInputRef.current?.click()}>
                    <Upload size={15} /> Upload Photos
                  </button>
                </div>
                <div className="sample-strip">
                  <span>OR TEST MAGIC SCAN:</span>
                  <div className="sample-buttons">
                    <button type="button" onClick={loadDemoDoc}>
                      <Sparkles size={12} /> Demo Invoice Note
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
                  <strong>Page {activeIdx + 1} of {pages.length}</strong>
                  <span className="meta-sep">/</span>
                  <span className="mono">{scanMode.toUpperCase()}</span>
                </div>
                <div className="canvas-tools">
                  <button type="button" className="tool-pill" onClick={rotateActive} title="Rotate page 90°">
                    <RotateCw size={13} /> <span>Rotate</span>
                  </button>
                  <button type="button" className="tool-pill" onClick={startCamera} title="Scan another page">
                    <Camera size={13} /> <span>Scan</span>
                  </button>
                  <button type="button" className="tool-pill" onClick={() => fileInputRef.current?.click()} title="Add more photos">
                    <Plus size={13} /> <span>Add Page</span>
                  </button>
                </div>
              </div>

              <div className="canvas-stage doc-stage">
                <canvas ref={previewCanvasRef} className="doc-preview-canvas" />
              </div>

              {/* Multi-Page Strip */}
              <div className="doc-pages-strip">
                {pages.map((pg, idx) => (
                  <div
                    key={pg.id}
                    className={`doc-page-thumb ${idx === activeIdx ? 'active' : ''}`}
                    onClick={() => setActiveIdx(idx)}
                  >
                    <img src={pg.url} alt={`Page ${idx + 1}`} style={{ transform: `rotate(${pg.rotation}deg)` }} />
                    <span className="doc-page-num mono">P{idx + 1}</span>
                    <div className="doc-page-actions">
                      <button type="button" disabled={idx === 0} onClick={(e) => { e.stopPropagation(); movePage(idx, -1) }} aria-label="Move left">
                        <ArrowLeft size={10} />
                      </button>
                      <button type="button" disabled={idx === pages.length - 1} onClick={(e) => { e.stopPropagation(); movePage(idx, 1) }} aria-label="Move right">
                        <ArrowRight size={10} />
                      </button>
                      <button type="button" onClick={(e) => { e.stopPropagation(); removePage(idx) }} aria-label="Delete page">
                        <Trash2 size={10} />
                      </button>
                    </div>
                  </div>
                ))}
                <button type="button" className="doc-add-tile" onClick={() => fileInputRef.current?.click()}>
                  <Plus size={18} />
                  <span>Add</span>
                </button>
              </div>
            </>
          )}

          <input
            ref={fileInputRef}
            type="file"
            multiple
            hidden
            accept="image/*"
            onChange={(e) => {
              addFiles(e.target.files)
              e.currentTarget.value = ''
            }}
          />
        </div>
      </div>

      <aside className="inspector">
        <section className="ins-card glow-card">
          <div className="ins-head">
            <span className="ins-kicker"><ScanLine size={11} /> SCAN ENHANCE MODE</span>
          </div>
          <div className="preset-chips-scroll">
            {SCAN_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                className={`mini-preset doc-mode-btn ${scanMode === m.id ? 'active' : ''}`}
                onClick={() => setScanMode(m.id)}
              >
                <strong>{m.label}</strong>
                <small>{m.desc}</small>
              </button>
            ))}
          </div>

          {scanMode !== 'original' && (
            <div className="slider-stack" style={{ marginTop: 12 }}>
              <label className="slider-field">
                <span>Paper White <b className="mono">{brightness}%</b></span>
                <input type="range" min="80" max="140" value={brightness} onChange={(e) => setBrightness(Number(e.target.value))} />
              </label>
              <label className="slider-field">
                <span>Ink Contrast <b className="mono">{contrast}%</b></span>
                <input type="range" min="80" max="170" value={contrast} onChange={(e) => setContrast(Number(e.target.value))} />
              </label>
              {(scanMode === 'bw' || scanMode === 'magic') && (
                <label className="slider-field">
                  <span>Shadow Clean <b className="mono">{threshold}</b></span>
                  <input type="range" min="95" max="210" value={threshold} onChange={(e) => setThreshold(Number(e.target.value))} />
                </label>
              )}
            </div>
          )}
        </section>

        <section className="ins-card">
          <div className="ins-head">
            <span className="ins-kicker"><FileText size={11} /> PDF DOCUMENT SETTINGS</span>
            {lastPdfSize > 0 && <span className="score-pill mono">{formatBytes(lastPdfSize)}</span>}
          </div>

          <label className="ins-field">
            <span>Document Filename</span>
            <div className="ins-input">
              <input
                type="text"
                value={pdfName}
                onChange={(e) => setPdfName(e.target.value)}
                placeholder="scanned-document"
              />
              <small>.pdf</small>
            </div>
          </label>

          <div className="sub-row"><span className="sub-label">PAGE SIZE</span></div>
          <div className="scale-pills">
            {[
              { id: 'a4', label: 'A4' },
              { id: 'letter', label: 'Letter' },
              { id: 'auto', label: 'Auto Fit' },
            ].map((sz) => (
              <button key={sz.id} type="button" className={pageSize === sz.id ? 'active' : ''} onClick={() => setPageSize(sz.id)}>
                {sz.label}
              </button>
            ))}
          </div>

          {pageSize !== 'auto' && (
            <div className="toggle-pair" style={{ marginTop: 10 }}>
              <button type="button" className={orientation === 'portrait' ? 'active' : ''} onClick={() => setOrientation('portrait')}>Portrait</button>
              <button type="button" className={orientation === 'landscape' ? 'active' : ''} onClick={() => setOrientation('landscape')}>Landscape</button>
            </div>
          )}

          <label className="check-row">
            <input type="checkbox" checked={marginOn} onChange={(e) => setMarginOn(e.target.checked)} />
            <span>Clean white page margin</span>
          </label>
        </section>

        {error && <p className="ins-error" role="alert">{error}</p>}

        <div className="ins-cta">
          <button type="button" className="btn-lime full" disabled={!pages.length || busy} onClick={exportPdf}>
            <ArrowDownToLine size={15} />
            {busy ? 'Building PDF…' : `Download PDF (${pages.length} ${pages.length === 1 ? 'page' : 'pages'})`}
          </button>
          <div className="toggle-pair" style={{ marginTop: 0 }}>
            <button type="button" disabled={!activePage || busy} onClick={() => downloadSingleImage('image/jpeg')}>Save Page JPG</button>
            <button type="button" disabled={!activePage || busy} onClick={() => downloadSingleImage('image/png')}>Save Page PNG</button>
          </div>
        </div>
      </aside>
    </div>
  )
}
