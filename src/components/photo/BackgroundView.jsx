import { useEffect, useRef, useState } from 'react'
import { ArrowDownToLine, Check, Eraser, ImagePlus, Sparkles, Trash2, Upload } from 'lucide-react'
import { compositeCutout } from '../../lib/aiVision'
import { convertHeicToJpegFile, isHeicFile } from '../../lib/heicConverter'
import { BG_BACKDROPS, formatBytes } from '../../lib/presets'

export function BackgroundView({
  file,
  sourceUrl,
  onLoadFile,
  onLoadDemo,
  onOpenPicker,
  backdrop,
  setBackdrop,
  triggerRunCount,
  onSendToStudio,
}) {
  const workerRef = useRef(null)
  const previewUrlRef = useRef('')
  const customBgUrlRef = useRef('')
  const bgInputRef = useRef(null)
  const [maskState, setMaskState] = useState(null) // { maskData, maskWidth, maskHeight, width, height }
  const [customColor, setCustomColor] = useState('#38bdf8')
  const [customBgUrl, setCustomBgUrl] = useState('')
  const [edgeThreshold, setEdgeThreshold] = useState(0.38)
  const [edgeFeather, setEdgeFeather] = useState(0.16)
  const [bokehBlur, setBokehBlur] = useState(14)
  const [previewUrl, setPreviewUrl] = useState('')
  const [outputBlob, setOutputBlob] = useState(null)
  const [outputMime, setOutputMime] = useState('image/png')
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState({ stage: '', progress: 0, message: '' })
  const [error, setError] = useState('')
  const lastFileRef = useRef(null)

  useEffect(() => () => {
    workerRef.current?.terminate()
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current)
    if (customBgUrlRef.current) URL.revokeObjectURL(customBgUrlRef.current)
  }, [])

  const handleUploadBgImage = async (bgFile) => {
    if (!bgFile) return
    try {
      const ready = isHeicFile(bgFile) ? await convertHeicToJpegFile(bgFile) : bgFile
      const url = URL.createObjectURL(ready)
      if (customBgUrlRef.current) URL.revokeObjectURL(customBgUrlRef.current)
      customBgUrlRef.current = url
      setCustomBgUrl(url)
      setBackdrop('image')
      setError('')
    } catch (err) {
      setError(err?.message || 'Could not load background photo.')
    }
  }

  const clearCustomBg = () => {
    if (customBgUrlRef.current) {
      URL.revokeObjectURL(customBgUrlRef.current)
      customBgUrlRef.current = ''
    }
    setCustomBgUrl('')
    if (backdrop === 'image') setBackdrop('white')
  }

  // Clear mask when a new file is loaded
  useEffect(() => {
    if (lastFileRef.current !== file) {
      lastFileRef.current = file
      setMaskState(null)
      setOutputBlob(null)
      setError('')
      setProgress({ stage: '', progress: 0, message: '' })
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current)
        previewUrlRef.current = ''
      }
      setPreviewUrl('')
    }
  }, [file])

  const runRemoval = () => {
    if (!file || busy) return
    setBusy(true)
    setError('')
    setProgress({ stage: 'preparing', progress: 4, message: 'Starting on-device AI engine…' })
    if (!workerRef.current) {
      workerRef.current = new Worker(new URL('../../workers/background.worker.js', import.meta.url), { type: 'module' })
    }
    const worker = workerRef.current
    const requestId = Date.now()
    worker.onmessage = ({ data }) => {
      if (data.id !== requestId) return
      if (data.error) {
        setError(data.error)
        setBusy(false)
        return
      }
      if (data.done) {
        setMaskState({
          maskData: data.maskData,
          maskWidth: data.maskWidth,
          maskHeight: data.maskHeight,
          width: data.width,
          height: data.height,
        })
        setProgress({ stage: 'done', progress: 100, message: 'Subject isolated!' })
        setBusy(false)
        return
      }
      setProgress({ stage: data.stage, progress: data.progress, message: data.message })
    }
    worker.onerror = () => {
      setError('Neural worker could not start. Reload and try again.')
      setBusy(false)
      worker.terminate()
      workerRef.current = null
    }
    worker.postMessage({ id: requestId, file })
  }

  // Allow command bar to trigger removal automatically
  useEffect(() => {
    if (triggerRunCount > 0 && file && !busy && !maskState) {
      runRemoval()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [triggerRunCount])

  // Re-composite instantaneously whenever backdrop, feather, threshold or bokeh changes
  useEffect(() => {
    if (!maskState || !sourceUrl) return undefined
    let cancelled = false
    const preset = BG_BACKDROPS.find((b) => b.id === backdrop)
    const solidColor = backdrop === 'custom' ? customColor : preset?.type === 'solid' ? preset.value : '#ffffff'
    const mode = backdrop === 'image' && customBgUrl
      ? 'image'
      : backdrop === 'transparent'
        ? 'transparent'
        : backdrop === 'bokeh'
          ? 'bokeh'
          : preset?.type === 'gradient'
            ? backdrop
            : solidColor

    const timer = window.setTimeout(async () => {
      try {
        const res = await compositeCutout({
          originalUrl: sourceUrl,
          maskData: maskState.maskData,
          maskWidth: maskState.maskWidth,
          maskHeight: maskState.maskHeight,
          outWidth: maskState.width,
          outHeight: maskState.height,
          backdrop: mode,
          customColor: solidColor,
          customBgUrl,
          edgeThreshold,
          edgeFeather,
          bokehBlur,
        })
        if (cancelled) return
        if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current)
        const url = URL.createObjectURL(res.blob)
        previewUrlRef.current = url
        setPreviewUrl(url)
        setOutputBlob(res.blob)
        setOutputMime(res.mime)
      } catch (err) {
        if (!cancelled) setError(err.message)
      }
    }, 60)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [maskState, sourceUrl, backdrop, customColor, customBgUrl, edgeThreshold, edgeFeather, bokehBlur])

  const downloadCutout = () => {
    if (!outputBlob) return
    const ext = outputMime === 'image/png' ? 'png' : 'jpg'
    const url = URL.createObjectURL(outputBlob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${file?.name.replace(/\.[^.]+$/, '') || 'cutout'}-${backdrop}.${ext}`
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const useInStudio = () => {
    if (!outputBlob) return
    const ext = outputMime === 'image/png' ? 'png' : 'jpg'
    const nextFile = new File([outputBlob], `${file?.name.replace(/\.[^.]+$/, '') || 'cutout'}-${backdrop}.${ext}`, { type: outputMime })
    onSendToStudio(nextFile)
  }

  return (
    <div className="split-view">
      <div className="split-main">
        <div
          className="canvas-shell"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault()
            const dropped = e.dataTransfer.files?.[0]
            if (dropped) onLoadFile(dropped)
          }}
        >
          {!file ? (
            <div className="canvas-empty">
              <div className="canvas-empty-rings" aria-hidden="true" />
              <div className="canvas-empty-card">
                <button type="button" className="drop-icon-btn" onClick={onOpenPicker}>
                  <Eraser size={26} />
                </button>
                <h2>AI Background Studio</h2>
                <p>Remove, blur (Portrait Bokeh), or replace any background with colors, gradients, or your own photo — 100% locally.</p>
                <button type="button" className="btn-lime" onClick={onOpenPicker}>
                  <Upload size={15} /> Upload Portrait / Product
                </button>
                <div className="sample-strip">
                  <span>TEST WITH REAL PHOTO:</span>
                  <div className="sample-buttons">
                    <button type="button" onClick={() => onLoadDemo('portrait')}>
                      <Sparkles size={12} /> Demo Portrait
                    </button>
                    <button type="button" onClick={() => onLoadDemo('landscape')}>
                      <Sparkles size={12} /> Landscape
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
                  <strong>{file.name}</strong>
                  <span className="meta-sep">/</span>
                  <span className="mono">{maskState ? 'CUTOUT READY' : 'READY FOR NEURAL CUTOUT'}</span>
                </div>
                <div className="canvas-tools">
                  <button type="button" className="tool-pill" onClick={onOpenPicker}>
                    <Upload size={13} /> Change
                  </button>
                </div>
              </div>

              <div className={`canvas-stage ${backdrop === 'transparent' ? 'checker-bg' : ''}`}>
                <div className="stage-frame bg-stage-frame">
                  <img
                    src={previewUrl || sourceUrl}
                    alt={previewUrl ? 'Background removed preview' : 'Original photo'}
                    className="stage-img"
                  />
                  {busy && (
                    <div className="ai-progress-overlay">
                      <div className="neural-ring" />
                      <strong>{progress.message || 'Running AI model…'}</strong>
                      <div className="overlay-bar">
                        <span style={{ width: `${Math.max(8, progress.progress)}%` }} />
                      </div>
                      <small className="mono">{progress.progress}%</small>
                    </div>
                  )}
                </div>
              </div>

              <div className="canvas-hud">
                <div className="hud-item">
                  <small>MODEL</small>
                  <strong className="mono">bg-remover-512 · q8</strong>
                </div>
                {outputBlob && (
                  <div className="hud-pill saved">
                    <Check size={12} /> {formatBytes(outputBlob.size)} · {outputMime === 'image/png' ? 'PNG' : 'JPG'}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      <aside className="inspector">
        <section className="ins-card glow-card">
          <div className="ins-head">
            <span className="ins-kicker"><Eraser size={11} /> NEURAL CUTOUT</span>
            <span className="chip-cyan mono">WEBGPU/WASM</span>
          </div>
          <p className="ins-muted">
            First run downloads the ~50 MB on-device segmentation model (cached locally). Photos never leave your browser.
          </p>
          <button type="button" className="btn-lime full" disabled={!file || busy} onClick={runRemoval}>
            {busy ? 'Isolating Subject…' : maskState ? 'Re-Run Neural Cutout' : 'Remove Background with AI ✦'}
          </button>
          {error && <p className="ins-error" role="alert">{error}</p>}
        </section>

        <section className="ins-card">
          <div className="ins-head">
            <span className="ins-kicker">REMOVE, BLUR &amp; REPLACE</span>
          </div>
          <input
            ref={bgInputRef}
            type="file"
            hidden
            accept="image/*"
            onChange={(e) => {
              handleUploadBgImage(e.target.files?.[0])
              e.currentTarget.value = ''
            }}
          />
          <div className="backdrop-grid">
            {BG_BACKDROPS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`backdrop-tile ${backdrop === item.id ? 'active' : ''}`}
                onClick={() => setBackdrop(item.id)}
              >
                <span
                  className={`bd-swatch bd-${item.type}`}
                  style={item.type === 'solid' || item.type === 'gradient' ? { background: item.value } : undefined}
                />
                <small>{item.label}</small>
              </button>
            ))}
            <label className={`backdrop-tile ${backdrop === 'custom' ? 'active' : ''}`}>
              <input
                type="color"
                value={customColor}
                onChange={(e) => {
                  setCustomColor(e.target.value)
                  setBackdrop('custom')
                }}
              />
              <small>Custom</small>
            </label>
          </div>

          <div style={{ marginTop: 10 }}>
            {!customBgUrl ? (
              <button type="button" className="logo-upload-btn" onClick={() => bgInputRef.current?.click()}>
                <ImagePlus size={14} /> Replace with Custom Photo
              </button>
            ) : (
              <div className="logo-preview-row" style={{ marginBottom: 0 }}>
                <img src={customBgUrl} alt="Custom background" className="logo-thumb" />
                <div style={{ display: 'flex', gap: 6 }}>
                  <button type="button" className="tool-pill" onClick={() => bgInputRef.current?.click()}>
                    Change
                  </button>
                  <button type="button" className="tool-pill" onClick={clearCustomBg} aria-label="Remove custom background">
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        <section className="ins-card">
          <div className="ins-head">
            <span className="ins-kicker">EDGE REFINEMENT</span>
            <small className="mono">{maskState ? 'INSTANT' : 'AFTER CUTOUT'}</small>
          </div>
          <div className="slider-stack">
            <label className="slider-field">
              <span>Cutout Threshold <b className="mono">{Math.round(edgeThreshold * 100)}%</b></span>
              <input
                type="range"
                min="0.1"
                max="0.75"
                step="0.01"
                value={edgeThreshold}
                onChange={(e) => setEdgeThreshold(Number(e.target.value))}
              />
            </label>
            <label className="slider-field">
              <span>Edge Feather <b className="mono">{Math.round(edgeFeather * 100)}%</b></span>
              <input
                type="range"
                min="0.02"
                max="0.35"
                step="0.01"
                value={edgeFeather}
                onChange={(e) => setEdgeFeather(Number(e.target.value))}
              />
            </label>
            {backdrop === 'bokeh' && (
              <label className="slider-field">
                <span>Bokeh Blur <b className="mono">{bokehBlur}px</b></span>
                <input
                  type="range"
                  min="4"
                  max="32"
                  value={bokehBlur}
                  onChange={(e) => setBokehBlur(Number(e.target.value))}
                />
              </label>
            )}
          </div>
        </section>

        <div className="ins-cta">
          <button type="button" className="btn-cyan full" disabled={!outputBlob || busy} onClick={downloadCutout}>
            <ArrowDownToLine size={15} /> Download Cutout
          </button>
          <button type="button" className="btn-ghost full" disabled={!outputBlob || busy} onClick={useInStudio}>
            Resize in AI Studio / Exam Pro →
          </button>
        </div>
      </aside>
    </div>
  )
}
