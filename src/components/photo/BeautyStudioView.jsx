import { useEffect, useRef, useState } from 'react'
import { ArrowDownToLine, RotateCcw, Sparkles, Upload } from 'lucide-react'
import { CompareCanvas } from '../studio/CompareCanvas'
import {
  BEAUTY_FILTERS,
  BEAUTY_TOOL_GROUPS,
  DEFAULT_BEAUTY_STATE,
  applyBeautyAdjustments,
  hasActiveBeauty,
} from '../../lib/beautyEngine'
import { formatBytes } from '../../lib/presets'

export function BeautyStudioView({
  file,
  sourceUrl,
  dimensions,
  analysis,
  analyzing,
  onLoadFile,
  onLoadDemo,
  onOpenPicker,
  onFocusChange,
}) {
  const [beauty, setBeauty] = useState(DEFAULT_BEAUTY_STATE)
  const [activeFilterId, setActiveFilterId] = useState('')
  const [resultUrl, setResultUrl] = useState('')
  const [resultBytes, setResultBytes] = useState(0)
  const [resultDims, setResultDims] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const resultUrlRef = useRef('')

  useEffect(() => () => {
    if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current)
  }, [])

  // Clear stale rendered comparison when user uploads a new photo
  useEffect(() => {
    if (resultUrlRef.current) {
      URL.revokeObjectURL(resultUrlRef.current)
      resultUrlRef.current = ''
    }
    setResultUrl('')
    setResultBytes(0)
    setResultDims(null)
    setError('')
  }, [sourceUrl])

  const renderBeauty = async (overrideState = null) => {
    if (!sourceUrl || !file) return
    const nextBeauty = overrideState || beauty
    setBusy(true)
    setError('')
    try {
      const img = new Image()
      img.crossOrigin = 'anonymous'
      await new Promise((resolve, reject) => {
        img.onload = resolve
        img.onerror = () => reject(new Error('Could not decode photo for Beauty Studio.'))
        img.src = sourceUrl
      })
      const canvas = document.createElement('canvas')
      canvas.width = img.naturalWidth
      canvas.height = img.naturalHeight
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      ctx.drawImage(img, 0, 0)
      if (hasActiveBeauty(nextBeauty)) {
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
        applyBeautyAdjustments(imageData, nextBeauty, analysis?.focusPoint)
        ctx.putImageData(imageData, 0, 0)
      }
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.93))
      if (!blob) throw new Error('Could not render beauty output.')
      if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current)
      const url = URL.createObjectURL(blob)
      resultUrlRef.current = url
      setResultUrl(url)
      setResultBytes(blob.size)
      setResultDims({ width: canvas.width, height: canvas.height })
    } catch (err) {
      setError(err?.message || 'Beauty rendering failed.')
    } finally {
      setBusy(false)
    }
  }

  const applyFilter = (fx) => {
    setActiveFilterId(fx.id)
    setBeauty(fx.preset)
    if (file) {
      window.setTimeout(() => renderBeauty(fx.preset), 20)
    }
  }

  const resetAll = () => {
    setActiveFilterId('')
    setBeauty(DEFAULT_BEAUTY_STATE)
    if (resultUrlRef.current) {
      URL.revokeObjectURL(resultUrlRef.current)
      resultUrlRef.current = ''
    }
    setResultUrl('')
    setResultBytes(0)
    setResultDims(null)
  }

  const downloadOutput = () => {
    if (!resultUrl) return
    const link = document.createElement('a')
    link.href = resultUrl
    link.download = `${(file?.name || 'beauty-photo').replace(/\.[^.]+$/, '')}-beauty.jpg`
    link.click()
  }

  const updateTool = (key, value) => {
    setActiveFilterId('')
    setBeauty((prev) => ({ ...prev, [key]: value }))
  }

  return (
    <div className="split-view">
      <div className="split-main">
        <CompareCanvas
          file={file}
          sourceUrl={sourceUrl}
          resultUrl={resultUrl}
          resultBytes={resultBytes}
          resultDims={resultDims}
          dimensions={dimensions}
          analysis={analysis}
          analyzing={analyzing}
          cssFilter="none"
          cropRatio={0}
          smartCrop={false}
          rotation={0}
          flipH={false}
          flipV={false}
          stampEnabled={false}
          stampName=""
          stampDate=""
          onLoadFile={onLoadFile}
          onLoadDemo={onLoadDemo}
          onOpenPicker={onOpenPicker}
          onFocusChange={onFocusChange}
          showHeatmapDefault={false}
        />
      </div>

      <aside className="inspector" aria-label="Beauty Studio filters and portrait tools">
        <section className="ins-card glow-card">
          <div className="ins-head">
            <span className="ins-kicker"><Sparkles size={11} /> BEAUTY FILTERS</span>
            <small className="mono">{BEAUTY_FILTERS.length}</small>
          </div>
          <p className="ins-muted">
            One-click local portrait filters. Tip: toggle <strong>AI Focus</strong> on the canvas to reposition the face centre if needed.
          </p>
          <div className="beauty-filter-grid">
            {BEAUTY_FILTERS.map((fx) => (
              <button
                key={fx.id}
                type="button"
                className={`beauty-filter-tile ${activeFilterId === fx.id ? 'active' : ''}`}
                onClick={() => applyFilter(fx)}
              >
                <span className="lut-swatch" style={{ background: fx.swatch }} />
                <strong>{fx.label}</strong>
                <small>{fx.desc}</small>
              </button>
            ))}
          </div>
        </section>

        <section className="ins-card">
          <div className="ins-head">
            <span className="ins-kicker"><Sparkles size={11} /> ADVANCED BEAUTY TOOLS</span>
            <button type="button" className="link-reset" onClick={resetAll}>
              <RotateCcw size={11} /> Reset
            </button>
          </div>

          {BEAUTY_TOOL_GROUPS.map((group) => (
            <div key={group.id}>
              <div className="pro-group-label">{group.title}</div>
              <div className="slider-stack">
                {group.tools.map((tool) => {
                  const val = beauty[tool.key] ?? 0
                  return (
                    <label key={tool.key} className="slider-field">
                      <span>
                        {tool.label}{' '}
                        <b className="mono">{tool.min < 0 && val > 0 ? `+${val}` : val}{tool.min < 0 ? '' : '%'}</b>
                      </span>
                      <input
                        type="range"
                        min={tool.min}
                        max={tool.max}
                        value={val}
                        onChange={(e) => updateTool(tool.key, Number(e.target.value))}
                      />
                    </label>
                  )
                })}
              </div>
            </div>
          ))}
        </section>

        {error && <p className="ins-error" role="alert">{error}</p>}

        <div className="ins-cta">
          {!file ? (
            <button type="button" className="btn-lime full" onClick={onOpenPicker}>
              <Upload size={15} /> Upload Portrait Photo
            </button>
          ) : (
            <button type="button" className="btn-lime full" disabled={busy} onClick={() => renderBeauty()}>
              {busy ? 'Rendering Beauty Photo…' : 'Apply & Compare Beauty Photo →'}
            </button>
          )}
          {resultUrl && (
            <button type="button" className="btn-cyan full" onClick={downloadOutput}>
              <ArrowDownToLine size={15} /> Download ({formatBytes(resultBytes)})
            </button>
          )}
        </div>
      </aside>
    </div>
  )
}
