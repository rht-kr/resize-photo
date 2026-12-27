import { useRef, useState } from 'react'
import JSZip from 'jszip'
import { ArrowDownToLine, Check, Layers, Trash2, Upload, Zap } from 'lucide-react'
import { processStudioImage } from '../../lib/imageProcessor'
import { convertHeicToJpegFile, isHeicFile } from '../../lib/heicConverter'
import { BATCH_RECIPES, FORMAT_OPTIONS, extensionFor, formatBytes } from '../../lib/presets'

export function BatchView({ avifSupported, onRecordBatch }) {
  const inputRef = useRef(null)
  const [files, setFiles] = useState([])
  const [width, setWidth] = useState(1200)
  const [height, setHeight] = useState(800)
  const [format, setFormat] = useState('image/webp')
  const [targetKB, setTargetKB] = useState(120)
  const [pattern, setPattern] = useState('{name}_{w}x{h}')
  const [smartCrop, setSmartCrop] = useState(false)
  const [sharpen, setSharpen] = useState(15)
  const [results, setResults] = useState([])
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState('')

  const handleFiles = (list) => {
    const arr = Array.from(list || [])
    const valid = arr.filter(
      (f) =>
        (f.type.startsWith('image/') || isHeicFile(f) || /\.(jpe?g|png|webp|avif|gif|bmp)$/i.test(f.name || '')) &&
        f.size <= 30 * 1024 * 1024
    )
    if (valid.length > 100) {
      setError('Maximum 100 images per batch.')
      return
    }
    setError(valid.length < arr.length ? 'Skipped unsupported or >30 MB files.' : '')
    setFiles(valid)
    setResults([])
    setProgress(0)
  }

  const applyRecipe = (r) => {
    setWidth(r.width)
    setHeight(r.height)
    setFormat(r.format)
    setTargetKB(r.targetKB)
    setSmartCrop(r.smartCrop)
    setResults([])
  }

  const runBatch = async () => {
    if (!files.length || busy) return
    setBusy(true)
    setError('')
    setResults([])
    setProgress(0)
    const out = []
    let origTotal = 0
    let newTotal = 0

    try {
      for (let i = 0; i < files.length; i += 1) {
        const rawSource = files[i]
        const source = isHeicFile(rawSource) ? await convertHeicToJpegFile(rawSource) : rawSource
        origTotal += rawSource.size
        const res = await processStudioImage({
          file: source,
          width: Number(width),
          height: Number(height),
          mime: format,
          quality: 0.86,
          targetBytes: targetKB > 0 ? targetKB * 1024 : 0,
          cropRatio: smartCrop ? Number(width) / Math.max(1, Number(height)) : 0,
          sharpen,
        })
        newTotal += res.blob.size
        const base = source.name.replace(/\.[^.]+$/, '')
        const ext = extensionFor(format)
        const name = `${pattern
          .replace('{name}', base)
          .replace('{w}', String(res.width))
          .replace('{h}', String(res.height))
          .replace('{i}', String(i + 1).padStart(2, '0'))}.${ext}`

        out.push({
          id: `${source.name}-${i}`,
          origName: source.name,
          name,
          origSize: source.size,
          newSize: res.blob.size,
          width: res.width,
          height: res.height,
          blob: res.blob,
        })
        setProgress(Math.round(((i + 1) / files.length) * 100))
      }
      setResults(out)
      onRecordBatch?.(out.length, Math.max(0, origTotal - newTotal))
    } catch (err) {
      setError(err.message || 'Batch processing failed.')
    } finally {
      setBusy(false)
    }
  }

  const downloadZip = async () => {
    if (!results.length) return
    const zip = new JSZip()
    results.forEach((r) => zip.file(r.name, r.blob))
    const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 5 } })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `resizephoto-batch-${results.length}.zip`
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const totalOrig = results.reduce((s, r) => s + r.origSize, 0)
  const totalNew = results.reduce((s, r) => s + r.newSize, 0)
  const savedBytes = Math.max(0, totalOrig - totalNew)
  const savedPct = totalOrig > 0 ? Math.round((savedBytes / totalOrig) * 100) : 0

  return (
    <div className="split-view">
      <div className="split-main">
        <div
          className="batch-board"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault()
            handleFiles(e.dataTransfer.files)
          }}
        >
          <div className="batch-top">
            <div>
              <span className="ins-kicker"><Layers size={11} /> BATCH AI PIPELINE</span>
              <h2>Process up to 100 photos in one shot</h2>
            </div>
            <div className="batch-top-actions">
              {files.length > 0 && (
                <button type="button" className="btn-ghost" onClick={() => { setFiles([]); setResults([]); setProgress(0) }}>
                  <Trash2 size={14} /> Clear
                </button>
              )}
              <button type="button" className="btn-lime" onClick={() => inputRef.current?.click()}>
                <Upload size={14} /> {files.length ? 'Add / Replace' : 'Select Photos'}
              </button>
            </div>
            <input
              ref={inputRef}
              type="file"
              multiple
              hidden
              accept="image/jpeg,image/png,image/webp,image/avif"
              onChange={(e) => {
                handleFiles(e.target.files)
                e.currentTarget.value = ''
              }}
            />
          </div>

          <div className="recipe-row">
            {BATCH_RECIPES.map((r) => (
              <button key={r.id} type="button" className="recipe-card" onClick={() => applyRecipe(r)}>
                <Zap size={13} />
                <strong>{r.name}</strong>
                <small>{r.detail}</small>
              </button>
            ))}
          </div>

          {busy && (
            <div className="batch-progress">
              <div className="batch-prog-meta">
                <span>Processing batch locally…</span>
                <strong className="mono">{progress}%</strong>
              </div>
              <div className="overlay-bar"><span style={{ width: `${progress}%` }} /></div>
            </div>
          )}

          {results.length > 0 && (
            <div className="savings-banner">
              <Check size={16} />
              <strong>{results.length} photos ready</strong>
              <span className="mono">
                {formatBytes(totalOrig)} → {formatBytes(totalNew)} ({savedPct}% smaller · saved {formatBytes(savedBytes)})
              </span>
            </div>
          )}

          {!files.length ? (
            <button type="button" className="batch-empty-drop" onClick={() => inputRef.current?.click()}>
              <Upload size={28} />
              <strong>Drop a folder of images here</strong>
              <small>JPG · PNG · WEBP · AVIF · Max 100 files · 100% browser-side</small>
            </button>
          ) : (
            <div className="batch-list">
              {files.map((f, i) => {
                const res = results[i]
                const pct = res ? Math.round(((f.size - res.newSize) / f.size) * 100) : null
                return (
                  <div className="batch-row" key={`${f.name}-${f.lastModified}-${i}`}>
                    <span className="batch-idx mono">{String(i + 1).padStart(2, '0')}</span>
                    <div className="batch-name">
                      <strong>{res ? res.name : f.name}</strong>
                      <small className="mono">
                        {formatBytes(f.size)}
                        {res ? ` → ${formatBytes(res.newSize)} (${res.width}×${res.height})` : ''}
                      </small>
                    </div>
                    {res ? (
                      <span className={`hud-pill ${pct >= 0 ? 'saved' : 'larger'}`}>
                        {pct >= 0 ? `-${pct}%` : 'Done'}
                      </span>
                    ) : (
                      <span className="batch-wait mono">QUEUED</span>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      <aside className="inspector">
        <section className="ins-card">
          <div className="ins-head">
            <span className="ins-kicker">PIPELINE SETTINGS</span>
          </div>
          <div className="dim-grid two">
            <label className="ins-field">
              <span>Width</span>
              <div className="ins-input">
                <input type="number" min="1" value={width} onChange={(e) => setWidth(Number(e.target.value))} />
                <small>px</small>
              </div>
            </label>
            <label className="ins-field">
              <span>Height</span>
              <div className="ins-input">
                <input type="number" min="1" value={height} onChange={(e) => setHeight(Number(e.target.value))} />
                <small>px</small>
              </div>
            </label>
          </div>

          <div className="format-row" style={{ marginTop: 12 }}>
            {FORMAT_OPTIONS.map((opt) => (
              <button
                key={opt.mime}
                type="button"
                disabled={opt.mime === 'image/avif' && !avifSupported}
                className={format === opt.mime ? 'active' : ''}
                onClick={() => setFormat(opt.mime)}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <label className="ins-field" style={{ marginTop: 12 }}>
            <span>Max Target Size (KB, 0 = auto)</span>
            <div className="ins-input">
              <input type="number" min="0" max="5000" value={targetKB} onChange={(e) => setTargetKB(Number(e.target.value))} />
              <small>KB</small>
            </div>
          </label>

          <label className="ins-field" style={{ marginTop: 10 }}>
            <span>Filename Pattern</span>
            <div className="ins-input">
              <input type="text" value={pattern} onChange={(e) => setPattern(e.target.value)} />
            </div>
          </label>
          <p className="ins-hint">Tokens: <code>{'{name}'}</code> <code>{'{w}'}</code> <code>{'{h}'}</code> <code>{'{i}'}</code></p>

          <label className="slider-field" style={{ marginTop: 10 }}>
            <span>Crisp Sharpen <b className="mono">{sharpen}%</b></span>
            <input type="range" min="0" max="60" value={sharpen} onChange={(e) => setSharpen(Number(e.target.value))} />
          </label>

          <label className="check-row">
            <input type="checkbox" checked={smartCrop} onChange={(e) => setSmartCrop(e.target.checked)} />
            <span>Center-crop to exact target ratio</span>
          </label>
        </section>

        {error && <p className="ins-error" role="alert">{error}</p>}

        <div className="ins-cta">
          <button type="button" className="btn-lime full" disabled={!files.length || busy} onClick={runBatch}>
            {busy ? `Processing (${progress}%)…` : `Run Batch (${files.length}) →`}
          </button>
          <button type="button" className="btn-cyan full" disabled={!results.length || busy} onClick={downloadZip}>
            <ArrowDownToLine size={15} /> Download ZIP Archive
          </button>
        </div>
      </aside>
    </div>
  )
}
