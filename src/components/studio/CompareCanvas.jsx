import { useEffect, useRef, useState } from 'react'
import {
  Check,
  Crop,
  Crosshair,
  Eye,
  Grid3X3,
  MoveHorizontal,
  RotateCcw,
  ScanFace,
  Sparkles,
  Upload,
  X,
} from 'lucide-react'
import { computeSmartCropRect } from '../../lib/aiVision'
import { ADVANCED_EFFECTS, applyAdvancedEffectData } from '../../lib/advancedEffects'
import { formatBytes } from '../../lib/presets'

const MIN_CROP_SIZE = 0.08
const HANDLES = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w']

const clamp = (v, min, max) => Math.max(min, Math.min(max, v))

export function CompareCanvas({
  file,
  sourceUrl,
  resultUrl,
  resultBytes,
  resultDims,
  dimensions,
  analysis,
  analyzing,
  cssFilter,
  cropRatio,
  smartCrop,
  manualCrop,
  onManualCropChange,
  onApplyManualCrop,
  rotation,
  fineAngle = 0,
  exposure = 0,
  temperature = 0,
  tint = 0,
  fade = 0,
  opacity = 100,
  vignette = 0,
  grain = 0,
  artEffect = 'none',
  artIntensity = 75,
  photoText = '',
  photoTextPos = 'bottom',
  photoTextColor = '#ffffff',
  photoTextFont = '"Plus Jakarta Sans", "Inter", sans-serif',
  photoTextBg = true,
  watermarkTiled = false,
  watermarkOpacity = 0.3,
  sticker = null,
  stickerPos = 'tr',
  stickerSize = 64,
  stickerOpacity = 1,
  logoUrl = '',
  logoOpacity = 0.85,
  logoScale = 0.18,
  logoCorner = 'br',
  borderWidth = 0,
  borderColor = '#ffffff',
  dropShadow = 0,
  flipH,
  flipV,
  stampEnabled,
  stampName,
  stampDate,
  guideMode = 'none',
  onLoadFile,
  onLoadDemo,
  onOpenPicker,
  onFocusChange,
  showHeatmapDefault = false,
  signatureMode = false,
}) {
  const stageRef = useRef(null)
  const heatmapRef = useRef(null)
  const artPreviewRef = useRef(null)
  const dragCropRef = useRef(null)

  const [splitPos, setSplitPos] = useState(50)
  const [draggingSplit, setDraggingSplit] = useState(false)
  const [compareOn, setCompareOn] = useState(true)
  const [showHeatmap, setShowHeatmap] = useState(showHeatmapDefault)
  const [showGrid, setShowGrid] = useState(false)
  const [showGuide, setShowGuide] = useState(guideMode === 'face')
  const [cropEditing, setCropEditing] = useState(false)
  const [draftCrop, setDraftCrop] = useState({ x: 0.1, y: 0.1, w: 0.8, h: 0.8 })
  const [isDragOver, setIsDragOver] = useState(false)

  useEffect(() => {
    setShowGuide(guideMode === 'face')
  }, [guideMode])

  useEffect(() => {
    if (resultUrl) {
      setCompareOn(true)
      setCropEditing(false)
    }
  }, [resultUrl])

  // Render live fast preview of any selected Advanced Effect (at max 440px)
  useEffect(() => {
    const canvas = artPreviewRef.current
    if (!canvas || !sourceUrl || !artEffect || artEffect === 'none' || resultUrl || cropEditing) return undefined
    let cancelled = false
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      if (cancelled) return
      const scale = Math.min(1, 440 / Math.max(img.naturalWidth, img.naturalHeight))
      const w = Math.max(16, Math.round(img.naturalWidth * scale))
      const h = Math.max(16, Math.round(img.naturalHeight * scale))
      canvas.width = w
      canvas.height = h
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      ctx.drawImage(img, 0, 0, w, h)
      const data = ctx.getImageData(0, 0, w, h)
      applyAdvancedEffectData(data, artEffect, artIntensity)
      ctx.putImageData(data, 0, 0)
    }
    img.src = sourceUrl
    return () => { cancelled = true }
  }, [sourceUrl, artEffect, artIntensity, resultUrl, cropEditing])

  // Render real AI Saliency Heatmap overlay onto canvas
  useEffect(() => {
    const canvas = heatmapRef.current
    if (!canvas || !analysis?.saliencyGrid || !showHeatmap) return
    const { w, h, data } = analysis.saliencyGrid
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    const img = ctx.createImageData(w, h)
    for (let i = 0; i < data.length; i += 1) {
      const v = Math.min(1, Math.max(0, data[i]))
      let r = 0
      let g = 0
      let b = 0
      let a = 0
      if (v > 0.25) {
        const t = (v - 0.25) / 0.75
        if (t < 0.5) {
          const k = t * 2
          r = Math.round(30 + k * 150)
          g = Math.round(210 + k * 45)
          b = Math.round(230 - k * 150)
        } else {
          const k = (t - 0.5) * 2
          r = Math.round(180 + k * 75)
          g = Math.round(255 - k * 90)
          b = Math.round(80 - k * 40)
        }
        a = Math.round(t * 175)
      }
      img.data[i * 4] = r
      img.data[i * 4 + 1] = g
      img.data[i * 4 + 2] = b
      img.data[i * 4 + 3] = a
    }
    ctx.putImageData(img, 0, 0)
  }, [analysis, showHeatmap])

  // Before / After split slider dragging
  useEffect(() => {
    if (!draggingSplit) return undefined
    const handleMove = (event) => {
      const rect = stageRef.current?.getBoundingClientRect()
      if (!rect) return
      const clientX = event.touches ? event.touches[0].clientX : event.clientX
      const pct = ((clientX - rect.left) / rect.width) * 100
      setSplitPos(Math.max(4, Math.min(96, pct)))
    }
    const handleUp = () => setDraggingSplit(false)
    window.addEventListener('mousemove', handleMove)
    window.addEventListener('mouseup', handleUp)
    window.addEventListener('touchmove', handleMove)
    window.addEventListener('touchend', handleUp)
    return () => {
      window.removeEventListener('mousemove', handleMove)
      window.removeEventListener('mouseup', handleUp)
      window.removeEventListener('touchmove', handleMove)
      window.removeEventListener('touchend', handleUp)
    }
  }, [draggingSplit])

  // Open manual crop editor initialized to current manual crop or AI Smart Crop rect
  const toggleCropMode = () => {
    if (!cropEditing) {
      if (manualCrop) {
        setDraftCrop(manualCrop)
      } else if (cropRatio && dimensions.width) {
        setDraftCrop(computeSmartCropRect(dimensions.width, dimensions.height, cropRatio, analysis?.focusPoint))
      } else {
        setDraftCrop({ x: 0.08, y: 0.08, w: 0.84, h: 0.84 })
      }
      setCompareOn(false)
      setCropEditing(true)
    } else {
      setCropEditing(false)
    }
  }

  // Pointer drag/resize logic for 8-handle Manual Crop Box
  const startCropDrag = (event, mode) => {
    event.preventDefault()
    event.stopPropagation()
    const rect = stageRef.current?.getBoundingClientRect()
    if (!rect) return
    dragCropRef.current = {
      mode,
      startX: event.clientX,
      startY: event.clientY,
      startBox: { ...draftCrop },
      frameW: rect.width,
      frameH: rect.height,
      imgAspect: dimensions.width && dimensions.height ? dimensions.width / dimensions.height : 1,
    }
    const onMove = (moveEvent) => {
      const state = dragCropRef.current
      if (!state) return
      const dx = (moveEvent.clientX - state.startX) / state.frameW
      const dy = (moveEvent.clientY - state.startY) / state.frameH
      const b = state.startBox

      if (state.mode === 'move') {
        const nextX = clamp(b.x + dx, 0, 1 - b.w)
        const nextY = clamp(b.y + dy, 0, 1 - b.h)
        setDraftCrop({ ...b, x: nextX, y: nextY })
        return
      }

      let left = b.x
      let top = b.y
      let right = b.x + b.w
      let bottom = b.y + b.h

      if (state.mode.includes('w')) left = clamp(b.x + dx, 0, right - MIN_CROP_SIZE)
      if (state.mode.includes('e')) right = clamp(b.x + b.w + dx, left + MIN_CROP_SIZE, 1)
      if (state.mode.includes('n')) top = clamp(b.y + dy, 0, bottom - MIN_CROP_SIZE)
      if (state.mode.includes('s')) bottom = clamp(b.y + b.h + dy, top + MIN_CROP_SIZE, 1)

      let w = right - left
      let h = bottom - top

      // Enforce selected aspect ratio if locked (e.g. 1:1, 4:5, 16:9)
      if (cropRatio > 0) {
        const normRatio = cropRatio / state.imgAspect
        if (state.mode === 'n' || state.mode === 's') {
          w = h * normRatio
          if (w > 1) {
            w = 1
            h = w / normRatio
          }
          left = clamp(b.x + (b.w - w) / 2, 0, 1 - w)
        } else {
          h = w / normRatio
          if (h > 1) {
            h = 1
            w = h * normRatio
          }
          if (state.mode.includes('n')) top = clamp(bottom - h, 0, 1 - h)
          else top = clamp(top, 0, 1 - h)
        }
        if (state.mode.includes('w')) left = clamp(right - w, 0, 1 - w)
      }

      setDraftCrop({
        x: clamp(left, 0, 1 - MIN_CROP_SIZE),
        y: clamp(top, 0, 1 - MIN_CROP_SIZE),
        w: clamp(w, MIN_CROP_SIZE, 1 - clamp(left, 0, 1 - MIN_CROP_SIZE)),
        h: clamp(h, MIN_CROP_SIZE, 1 - clamp(top, 0, 1 - MIN_CROP_SIZE)),
      })
    }
    const onUp = () => {
      dragCropRef.current = null
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
  }

  const snapCropToAI = () => {
    const ratio = cropRatio || (draftCrop.w * dimensions.width) / Math.max(1, draftCrop.h * dimensions.height)
    const snapped = computeSmartCropRect(dimensions.width, dimensions.height, ratio, analysis?.focusPoint)
    setDraftCrop(snapped)
  }

  const commitCrop = () => {
    onManualCropChange?.(draftCrop)
    setCropEditing(false)
    onApplyManualCrop?.(draftCrop)
  }

  const cropRect = !cropEditing && (manualCrop || (smartCrop && cropRatio && dimensions.width
    ? computeSmartCropRect(dimensions.width, dimensions.height, cropRatio, analysis?.focusPoint)
    : null))

  const draftPxW = dimensions.width ? Math.round(draftCrop.w * dimensions.width) : 0
  const draftPxH = dimensions.height ? Math.round(draftCrop.h * dimensions.height) : 0

  const deltaPct = file && resultBytes > 0
    ? Math.round(((file.size - resultBytes) / file.size) * 100)
    : null

  const liveExposureScale = exposure ? Math.max(0.45, Math.min(2.2, Math.pow(2, (exposure / 100) * 0.9))) : 1
  const transformStyle = {
    filter: signatureMode ? 'grayscale(100%) contrast(210%) brightness(115%)' : `${cssFilter}${exposure ? ` brightness(${liveExposureScale.toFixed(2)})` : ''}`,
    opacity: Math.max(0.1, Math.min(1, Number(opacity ?? 100) / 100)),
    transform: cropEditing ? 'none' : `rotate(${rotation + fineAngle}deg) scale(${(flipH ? -1 : 1) * (fineAngle ? 1 + Math.abs(fineAngle) * 0.012 : 1)}, ${(flipV ? -1 : 1) * (fineAngle ? 1 + Math.abs(fineAngle) * 0.012 : 1)})`,
  }

  const handleStageClick = (event) => {
    if (!file || !showHeatmap || cropEditing || !onFocusChange) return
    const rect = event.currentTarget.getBoundingClientRect()
    const x = clamp((event.clientX - rect.left) / rect.width, 0.08, 0.92)
    const y = clamp((event.clientY - rect.top) / rect.height, 0.08, 0.92)
    onFocusChange({ x, y })
  }

  return (
    <div
      className={`canvas-shell ${isDragOver ? 'drag-over' : ''}`}
      onDragOver={(event) => {
        event.preventDefault()
        setIsDragOver(true)
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={(event) => {
        event.preventDefault()
        setIsDragOver(false)
        const dropped = event.dataTransfer.files?.[0]
        if (dropped) onLoadFile(dropped)
      }}
    >
      {!file ? (
        <div className="canvas-empty">
          <div className="canvas-empty-rings" aria-hidden="true" />
          <div className="canvas-empty-card">
            <button type="button" className="drop-icon-btn" onClick={onOpenPicker} aria-label="Upload photo">
              <Upload size={26} />
            </button>
            <h2>Drop, paste, or pick a photo</h2>
            <p>
              Press <kbd>⌘V</kbd> to paste from clipboard. JPG, PNG, WEBP &amp; AVIF up to 25 MB.
            </p>
            <div className="empty-actions">
              <button type="button" className="btn-lime" onClick={onOpenPicker}>
                <Upload size={15} /> Choose Photo
              </button>
            </div>
            <div className="sample-strip">
              <span>OR TRY INSTANT DEMO:</span>
              <div className="sample-buttons">
                <button type="button" onClick={() => onLoadDemo('portrait')}>
                  <Sparkles size={12} /> Portrait
                </button>
                <button type="button" onClick={() => onLoadDemo('landscape')}>
                  <Sparkles size={12} /> Landscape
                </button>
                <button type="button" onClick={() => onLoadDemo('signature')}>
                  <Sparkles size={12} /> Signature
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
              <strong title={file.name}>{file.name}</strong>
              <span className="meta-sep">/</span>
              <span className="mono">{dimensions.width}×{dimensions.height}</span>
              <span className="meta-sep">/</span>
              <span className="mono">{formatBytes(file.size)}</span>
              {analyzing && <span className="ai-scanning-badge">AI Scanning…</span>}
            </div>
            <div className="canvas-tools">
              <button
                type="button"
                className={`tool-pill ${cropEditing ? 'active' : ''}`}
                onClick={toggleCropMode}
                title="Open manual drag-to-crop box (8 resize handles)"
              >
                <Crop size={13} />
                <span>Crop</span>
              </button>
              {resultUrl && !cropEditing && (
                <button
                  type="button"
                  className={`tool-pill ${compareOn ? 'active' : ''}`}
                  onClick={() => setCompareOn((v) => !v)}
                  title="Toggle Before / After Split Slider"
                >
                  <MoveHorizontal size={13} />
                  <span>Compare</span>
                </button>
              )}
              <button
                type="button"
                className={`tool-pill ${showHeatmap ? 'active' : ''}`}
                onClick={() => setShowHeatmap((v) => !v)}
                title="Show AI Focus / Saliency Heatmap"
              >
                <Crosshair size={13} />
                <span>AI Focus</span>
              </button>
              <button
                type="button"
                className={`tool-pill ${showGrid ? 'active' : ''}`}
                onClick={() => setShowGrid((v) => !v)}
                title="Toggle Rule of Thirds Grid"
              >
                <Grid3X3 size={13} />
              </button>
              <button
                type="button"
                className={`tool-pill ${showGuide ? 'active' : ''}`}
                onClick={() => setShowGuide((v) => !v)}
                title="Toggle Biometric Passport Face Guide"
              >
                <ScanFace size={13} />
              </button>
              <button
                type="button"
                className="tool-pill"
                onClick={onOpenPicker}
                title="Replace photo"
              >
                <Upload size={13} />
              </button>
            </div>
          </div>

          <div className="canvas-stage">
            <div
              className="stage-frame"
              ref={stageRef}
              onClick={handleStageClick}
              style={
                !resultUrl && !cropEditing && (borderWidth > 0 || dropShadow > 0)
                  ? {
                      border: borderWidth > 0 ? `${Math.min(28, Math.round(borderWidth * 0.45))}px solid ${borderColor}` : undefined,
                      boxShadow: dropShadow > 0 ? `0 ${Math.round(dropShadow * 0.25)}px ${Math.round(dropShadow * 1.1)}px rgba(0, 0, 0, 0.42)` : undefined,
                    }
                  : undefined
              }
            >
              {/* Base ORIGINAL image */}
              <img
                src={sourceUrl}
                alt="Original photo preview"
                className="stage-img"
                style={resultUrl && compareOn && !cropEditing ? undefined : transformStyle}
                draggable={false}
              />

              {/* Live Advanced Effect Canvas Preview */}
              {!resultUrl && !cropEditing && artEffect !== 'none' && (
                <>
                  <canvas
                    ref={artPreviewRef}
                    className="stage-img"
                    style={{ ...transformStyle, position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain', pointerEvents: 'none', zIndex: 1 }}
                  />
                  <span className="split-badge left mono" style={{ zIndex: 8 }}>
                    FX: {(ADVANCED_EFFECTS.find((e) => e.id === artEffect)?.label || artEffect).toUpperCase()} · {artIntensity}%
                  </span>
                </>
              )}

              {/* Split AFTER overlay */}
              {resultUrl && compareOn && !cropEditing && (
                <div
                  className="stage-after"
                  style={{ clipPath: `inset(0 0 0 ${splitPos}%)` }}
                >
                  <img
                    src={resultUrl}
                    alt="Processed output preview"
                    className="stage-img"
                    draggable={false}
                  />
                </div>
              )}

              {/* Split labels & handle */}
              {resultUrl && compareOn && !cropEditing && (
                <>
                  <span className="split-badge left mono">
                    ORIGINAL · {formatBytes(file.size)}
                  </span>
                  <span className="split-badge right mono">
                    OUTPUT · {formatBytes(resultBytes)}
                  </span>
                  <div
                    className="split-handle"
                    style={{ left: `${splitPos}%` }}
                    onMouseDown={() => setDraggingSplit(true)}
                    onTouchStart={() => setDraggingSplit(true)}
                    role="slider"
                    aria-label="Before and after comparison slider"
                    aria-valuemin={4}
                    aria-valuemax={96}
                    aria-valuenow={Math.round(splitPos)}
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'ArrowLeft') setSplitPos((p) => Math.max(4, p - 4))
                      if (e.key === 'ArrowRight') setSplitPos((p) => Math.min(96, p + 4))
                    }}
                  >
                    <div className="split-knob">
                      <MoveHorizontal size={14} />
                    </div>
                  </div>
                </>
              )}

              {/* AI Saliency Focus Heatmap */}
              {showHeatmap && analysis?.saliencyGrid && (
                <div className="heatmap-overlay" title="Click anywhere to move Smart Crop focus point">
                  <canvas ref={heatmapRef} className="heatmap-canvas" />
                  <span
                    className="focus-reticle"
                    style={{
                      left: `${analysis.focusPoint.x * 100}%`,
                      top: `${analysis.focusPoint.y * 100}%`,
                    }}
                  >
                    <i />
                  </span>
                </div>
              )}

              {/* Interactive Manual 8-Handle Drag-to-Crop Box */}
              {cropEditing && (
                <div className="crop-edit-layer">
                  <div
                    className="manual-crop-box"
                    style={{
                      left: `${draftCrop.x * 100}%`,
                      top: `${draftCrop.y * 100}%`,
                      width: `${draftCrop.w * 100}%`,
                      height: `${draftCrop.h * 100}%`,
                    }}
                    onPointerDown={(e) => startCropDrag(e, 'move')}
                  >
                    <div className="crop-inner-grid" aria-hidden="true">
                      <i className="g-v1" /><i className="g-v2" />
                      <i className="g-h1" /><i className="g-h2" />
                    </div>
                    <span className="crop-dims-badge mono">
                      {draftPxW} × {draftPxH} px
                    </span>
                    {HANDLES.map((h) => (
                      <span
                        key={h}
                        className={`crop-handle handle-${h}`}
                        onPointerDown={(e) => startCropDrag(e, h)}
                        aria-hidden="true"
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Static Smart/Manual Crop Preview Frame */}
              {cropRect && !resultUrl && (
                <div className="crop-overlay" aria-hidden="true">
                  <div
                    className="crop-box"
                    style={{
                      left: `${cropRect.x * 100}%`,
                      top: `${cropRect.y * 100}%`,
                      width: `${cropRect.w * 100}%`,
                      height: `${cropRect.h * 100}%`,
                    }}
                  >
                    <span className="crop-tag">{manualCrop ? 'MANUAL CROP' : 'AI SMART FRAME'}</span>
                  </div>
                </div>
              )}

              {/* Rule of Thirds Grid */}
              {showGrid && !cropEditing && (
                <div className="grid-overlay" aria-hidden="true">
                  <i className="g-v1" /><i className="g-v2" />
                  <i className="g-h1" /><i className="g-h2" />
                </div>
              )}

              {/* Biometric Passport Face Guide */}
              {showGuide && !cropEditing && (
                <div className="bio-guide" aria-hidden="true">
                  <div className="bio-oval">
                    <span className="bio-line eye">EYE LINE</span>
                    <span className="bio-line chin">CHIN</span>
                  </div>
                  <span className="bio-crown">HEAD CROWN MARGIN</span>
                </div>
              )}

              {/* Live Temperature / Tint / Fade Color Wash */}
              {!resultUrl && !cropEditing && (temperature !== 0 || tint !== 0 || fade > 0) && (
                <div
                  className="live-pro-wash"
                  style={{
                    backgroundColor: temperature > 0
                      ? `rgba(255, 165, 64, ${Math.min(0.28, (temperature / 100) * 0.28)})`
                      : temperature < 0
                        ? `rgba(56, 152, 255, ${Math.min(0.28, (Math.abs(temperature) / 100) * 0.28)})`
                        : tint > 0
                          ? `rgba(232, 93, 184, ${Math.min(0.22, (tint / 100) * 0.22)})`
                          : tint < 0
                            ? `rgba(52, 211, 153, ${Math.min(0.22, (Math.abs(tint) / 100) * 0.22)})`
                            : 'transparent',
                    boxShadow: fade > 0 ? `inset 0 0 0 9999px rgba(148, 163, 184, ${(fade / 100) * 0.24})` : undefined,
                  }}
                  aria-hidden="true"
                />
              )}

              {/* Live Vignette Overlay */}
              {!resultUrl && !cropEditing && vignette > 0 && (
                <div
                  className="live-vignette"
                  style={{
                    background: `radial-gradient(circle, rgba(0,0,0,0) 36%, rgba(0,0,0,${Math.min(0.8, vignette / 100)}) 100%)`,
                  }}
                  aria-hidden="true"
                />
              )}

              {/* Live Film Grain Overlay */}
              {!resultUrl && !cropEditing && grain > 0 && (
                <div
                  className="live-film-grain"
                  style={{ opacity: Math.min(0.45, (grain / 100) * 0.45) }}
                  aria-hidden="true"
                />
              )}

              {/* Live Photo Text Watermark / Caption Preview */}
              {!resultUrl && !cropEditing && (photoText || '').trim() && !watermarkTiled && (
                <div
                  className={`live-photo-text pos-${photoTextPos} ${photoTextBg ? 'has-bg' : ''}`}
                  style={{ color: photoTextColor, fontFamily: photoTextFont }}
                >
                  {photoText}
                </div>
              )}

              {/* Live Tiled Diagonal Watermark Preview */}
              {!resultUrl && !cropEditing && (photoText || '').trim() && watermarkTiled && (
                <div className="live-tiled-wm" aria-hidden="true">
                  {Array.from({ length: 12 }).map((_, i) => (
                    <span key={i} style={{ color: photoTextColor, opacity: watermarkOpacity, fontFamily: photoTextFont }}>{photoText.trim()}</span>
                  ))}
                </div>
              )}

              {/* Live Sticker / Badge Preview */}
              {!resultUrl && !cropEditing && sticker && sticker.glyph && (
                <div
                  className={`live-sticker-overlay corner-${stickerPos} ${sticker.isBadge ? 'is-badge' : ''}`}
                  style={{
                    opacity: stickerOpacity,
                    fontSize: sticker.isBadge ? `${Math.round(stickerSize * 0.28)}px` : `${Math.round(stickerSize * 0.6)}px`,
                    backgroundColor: sticker.isBadge ? sticker.bg : 'transparent',
                  }}
                  aria-hidden="true"
                >
                  {sticker.glyph}
                </div>
              )}

              {/* Live Logo Overlay Preview */}
              {!resultUrl && !cropEditing && logoUrl && (
                <img
                  src={logoUrl}
                  alt="Logo overlay preview"
                  className={`live-logo-overlay corner-${logoCorner}`}
                  style={{
                    width: `${Math.round(logoScale * 100)}%`,
                    opacity: logoOpacity,
                  }}
                />
              )}

              {/* Exam Name & Date Stamp Live Preview */}
              {!resultUrl && !cropEditing && stampEnabled && (stampName.trim() || stampDate.trim()) && (
                <div className="live-stamp">
                  {stampName.trim() && <strong>{stampName.trim().toUpperCase()}</strong>}
                  {stampDate.trim() && <span>DOP: {stampDate.trim()}</span>}
                </div>
              )}
            </div>

            {/* Floating Manual Crop Action Toolbar */}
            {cropEditing && (
              <div className="crop-action-bar" role="toolbar" aria-label="Crop actions">
                <span className="mono crop-bar-size">
                  {draftPxW} × {draftPxH} px {cropRatio > 0 ? '· RATIO LOCKED' : '· FREE'}
                </span>
                <button type="button" className="tool-pill" onClick={snapCropToAI}>
                  <Crosshair size={12} /> AI Snap
                </button>
                <button
                  type="button"
                  className="tool-pill"
                  onClick={() => {
                    setDraftCrop({ x: 0, y: 0, w: 1, h: 1 })
                    onManualCropChange?.(null)
                  }}
                >
                  <RotateCcw size={12} /> Reset
                </button>
                <button type="button" className="tool-pill" onClick={() => setCropEditing(false)}>
                  <X size={12} /> Cancel
                </button>
                <button type="button" className="crop-apply-btn" onClick={commitCrop}>
                  <Check size={13} /> Apply Crop
                </button>
              </div>
            )}
          </div>

          <div className="canvas-hud">
            <div className="hud-item">
              <small>SOURCE</small>
              <strong className="mono">{dimensions.width} × {dimensions.height}</strong>
            </div>
            <div className="hud-arrow">→</div>
            <div className="hud-item">
              <small>OUTPUT</small>
              <strong className="mono accent">
                {resultDims ? `${resultDims.width} × ${resultDims.height}` : manualCrop ? `${Math.round(manualCrop.w * dimensions.width)} × ${Math.round(manualCrop.h * dimensions.height)} (cropped)` : 'Live preview'}
              </strong>
            </div>
            {manualCrop && (
              <button
                type="button"
                className="hud-pill clear-crop"
                onClick={() => onManualCropChange?.(null)}
                title="Clear manual crop"
              >
                <X size={11} /> Clear crop
              </button>
            )}
            {deltaPct !== null && (
              <div className={`hud-pill ${deltaPct >= 0 ? 'saved' : 'larger'}`}>
                <Eye size={12} />
                {deltaPct >= 0 ? `Saved ${deltaPct}% (${formatBytes(resultBytes)})` : `${formatBytes(resultBytes)}`}
              </div>
            )}
            {analysis && (
              <div className="hud-pill ai">
                <Sparkles size={12} />
                Score {analysis.qualityScore}/100
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
