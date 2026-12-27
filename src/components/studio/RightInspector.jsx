import { useRef, useState } from 'react'
import {
  ArrowDownToLine,
  ArrowUpRight,
  Check,
  Copy,
  Crosshair,
  Eraser,
  FlipHorizontal,
  FlipVertical,
  Frame,
  ImagePlus,
  Lock,
  Palette,
  Redo2,
  RotateCcw,
  RotateCw,
  Save,
  Search,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Type,
  Undo2,
  Unlock,
  Wand2,
} from 'lucide-react'
import { CROP_RATIOS, EXAM_PRESETS, FORMAT_OPTIONS, PHOTO_FILTERS, PHOTO_STICKERS, PHOTO_TEXT_FONTS, SOCIAL_PRESETS, formatBytes } from '../../lib/presets'
import { ADVANCED_EFFECTS } from '../../lib/advancedEffects'
import { AUTO_CLEAR_MODES } from '../../lib/autoClearEngine'
import { generateImageDescription } from '../../lib/aiMagic'
import { estimateExportBytes } from '../../lib/fileSizeEstimator'
import { t } from '../../lib/i18n'

const PHOTO_TABS = [
  { id: 'resize', label: 'Resize', icon: Wand2 },
  { id: 'edit', label: 'Edit', icon: SlidersHorizontal },
  { id: 'effects', label: 'Effects', icon: Palette },
  { id: 'text', label: 'Text+', icon: Type },
]

const LOGO_CORNERS = [
  { id: 'tl', label: 'TL' },
  { id: 'tr', label: 'TR' },
  { id: 'center', label: 'MID' },
  { id: 'bl', label: 'BL' },
  { id: 'br', label: 'BR' },
]

const BORDER_SWATCHES = ['#ffffff', '#0f172a', '#e2e8f0', '#f59e0b', '#6366f1']

export function RightInspector({
  file,
  analysis,
  lang = 'en',
  onApplySuggestion,
  onAutoEnhance,
  onAutoClearAI,
  autoClearMode = 'hd',
  setAutoClearMode,
  autoClearReport = null,
  onResetAll,
  canUndo,
  onUndo,
  canRedo,
  onRedo,
  savedPresets = [],
  onSavePreset,
  onApplySavedPreset,
  onDeleteSavedPreset,
  onSelectExamPreset,
  onClearSession,
  onSelectView,
  onOpenCreatorTool,
  dimensions,
  sizeMode,
  setSizeMode,
  width,
  height,
  onWidthChange,
  onHeightChange,
  locked,
  setLocked,
  percent,
  setPercent,
  cropRatio,
  setCropRatio,
  smartCrop,
  setSmartCrop,
  rotation,
  setRotation,
  fineAngle,
  setFineAngle,
  flipH,
  setFlipH,
  flipV,
  setFlipV,
  // Color & Adjust (20 Pro Lightroom-style Controls)
  exposure,
  setExposure,
  brightness,
  setBrightness,
  contrast,
  setContrast,
  highlights,
  setHighlights,
  shadows,
  setShadows,
  whites,
  setWhites,
  blacks,
  setBlacks,
  temperature,
  setTemperature,
  tint,
  setTint,
  saturation,
  setSaturation,
  vibrance,
  setVibrance,
  hueRotate,
  setHueRotate,
  clarity,
  setClarity,
  texture,
  setTexture,
  fade,
  setFade,
  opacity,
  setOpacity,
  vignette,
  setVignette,
  grain,
  setGrain,
  blur,
  setBlur,
  sharpen,
  setSharpen,
  denoise,
  setDenoise,
  beautify,
  setBeautify,
  skinRetouch,
  setSkinRetouch,
  teethWhiten,
  setTeethWhiten,
  redEye,
  setRedEye,
  faceBlur,
  setFaceBlur,
  faceLighting,
  setFaceLighting,
  shadowRemove,
  setShadowRemove,
  restore,
  setRestore,
  colorize,
  setColorize,
  autoWB,
  setAutoWB,
  grayscale,
  setGrayscale,
  sepia,
  setSepia,
  artEffect,
  setArtEffect,
  artIntensity,
  setArtIntensity,
  // Text, Watermark, Logo, Border & Shadow
  photoText,
  setPhotoText,
  photoTextPos,
  setPhotoTextPos,
  photoTextColor,
  setPhotoTextColor,
  photoTextSize,
  setPhotoTextSize,
  photoTextFont,
  setPhotoTextFont,
  photoTextBg,
  setPhotoTextBg,
  watermarkTiled,
  setWatermarkTiled,
  watermarkOpacity,
  setWatermarkOpacity,
  stickerId,
  setStickerId,
  stickerPos,
  setStickerPos,
  stickerSize,
  setStickerSize,
  stickerOpacity,
  setStickerOpacity,
  logoUrl,
  onUploadLogo,
  onClearLogo,
  logoOpacity,
  setLogoOpacity,
  logoScale,
  setLogoScale,
  logoCorner,
  setLogoCorner,
  borderWidth,
  setBorderWidth,
  borderColor,
  setBorderColor,
  dropShadow,
  setDropShadow,
  // Export
  format,
  setFormat,
  avifSupported,
  targetSize,
  setTargetSize,
  targetUnit,
  setTargetUnit,
  quality,
  setQuality,
  onApplySocialPreset,
  onExport,
  onDownload,
  onCopyImage,
  copied,
  busy,
  resultUrl,
  resultBytes,
  error,
  history,
}) {
  const [tab, setTab] = useState('resize')
  const [descCopied, setDescCopied] = useState(false)
  const [presetQuery, setPresetQuery] = useState('')
  const [presetName, setPresetName] = useState('')
  const logoInputRef = useRef(null)
  const strings = t(lang)
  const aiDesc = analysis && dimensions?.width ? generateImageDescription(analysis, dimensions, file?.name) : null

  const estW = sizeMode === 'percent' ? Math.round((dimensions.width || 0) * (percent / 100)) : Number(width) || dimensions.width || 0
  const estH = sizeMode === 'percent' ? Math.round((dimensions.height || 0) * (percent / 100)) : Number(height) || dimensions.height || 0
  const estimatedBytes = estimateExportBytes({
    width: estW,
    height: estH,
    format,
    quality,
    targetSize,
    targetUnit,
    borderWidth,
    dropShadow,
  })

  const filteredPresets = (() => {
    const q = presetQuery.trim().toLowerCase()
    const combined = [
      ...SOCIAL_PRESETS.map((p) => ({ ...p, kind: 'social' })),
      ...EXAM_PRESETS.filter((p) => p.layout !== '4x6' && p.layout !== 'a4').map((p) => ({
        id: p.id,
        name: p.name,
        detail: p.detail,
        width: p.width,
        height: p.height,
        tag: p.targetKB ? `${p.targetKB}KB` : `${p.width}×${p.height}`,
        kind: 'exam',
        raw: p,
      })),
    ]
    if (!q) return combined.slice(0, 8)
    return combined.filter((p) => `${p.name} ${p.detail || ''} ${p.group || ''} ${p.tag || ''}`.toLowerCase().includes(q)).slice(0, 12)
  })()

  const copyDescription = async () => {
    if (!aiDesc) return
    try {
      await navigator.clipboard.writeText(`${aiDesc.summary}\nAlt-text: ${aiDesc.altText}`)
      setDescCopied(true)
      window.setTimeout(() => setDescCopied(false), 1600)
    } catch {
      // Ignore clipboard failures in restricted browsers
    }
  }

  return (
    <aside className="inspector" aria-label="Photo editor controls and AI insights">
      {/* Always-visible High-Level 7-Stage Auto Edit AI Bar above Resize / Edit / Effects / Text+ */}
      <div className="auto-ai-deck">
        <button
          type="button"
          className="auto-ai-hero-btn"
          disabled={!file || busy}
          onClick={() => onAutoClearAI?.(autoClearMode)}
          title="7-stage AI Auto-Levels, Dehaze, White Balance, Bilateral Denoise & Multi-Scale HD Sharpen"
        >
          <span className="auto-ai-hero-icon"><Sparkles size={15} /></span>
          <span className="auto-ai-hero-copy">
            <strong>{busy ? 'Running 7-Stage AI Clear…' : 'Auto Edit AI · HD Clear'}</strong>
            <small>Multi-scale sharpen, dehaze, light fix &amp; compare</small>
          </span>
          <Wand2 size={14} />
        </button>
        <div className="auto-ai-modes">
          {AUTO_CLEAR_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              title={m.desc}
              disabled={!file || busy}
              className={autoClearMode === m.id ? 'active' : ''}
              onClick={() => {
                setAutoClearMode?.(m.id)
                onAutoClearAI?.(m.id)
              }}
            >
              {m.label}
            </button>
          ))}
        </div>
        {autoClearReport && (
          <div className="auto-ai-metrics mono">
            <span>Quality: {autoClearReport.before.quality} → <strong>{autoClearReport.after.quality}/100</strong></span>
            <span>Sharp: {autoClearReport.before.sharpness} → <strong>{autoClearReport.after.sharpness}</strong></span>
          </div>
        )}
      </div>

      {/* Clean 4-Tab Photo Editor Bar */}
      <div className="vinsp-tabs photo-tabs" role="tablist">
        {PHOTO_TABS.map((tItem) => {
          const Icon = tItem.icon
          return (
            <button
              key={tItem.id}
              type="button"
              role="tab"
              aria-selected={tab === tItem.id}
              className={tab === tItem.id ? 'active' : ''}
              onClick={() => setTab(tItem.id)}
            >
              <Icon size={13} />
              <span>{strings.tabs[tItem.id] || tItem.label}</span>
            </button>
          )
        })}
      </div>

      {/* RESIZE TAB */}
      {tab === 'resize' && (
        <>
          <section className="ins-card ai-audit-card">
            <div className="ins-head">
              <span className="ins-kicker"><Sparkles size={11} /> AI PHOTO AUDIT</span>
              {analysis && <span className="score-pill mono">{analysis.qualityScore}/100</span>}
            </div>
            {analysis ? (
              <>
                <div className="audit-bars">
                  {[
                    { label: 'Sharpness', value: analysis.sharpnessScore },
                    { label: 'Exposure', value: analysis.exposureScore },
                    { label: 'Contrast', value: analysis.contrastScore },
                  ].map((bar) => (
                    <div className="audit-bar-row" key={bar.label}>
                      <span>{bar.label}</span>
                      <div className="audit-track"><i style={{ width: `${bar.value}%` }} /></div>
                      <b className="mono">{bar.value}</b>
                    </div>
                  ))}
                </div>
                <div className="palette-row">
                  <small>PALETTE</small>
                  <div className="palette-swatches">
                    {analysis.palette.map((hex) => (
                      <span key={hex} className="palette-dot" style={{ backgroundColor: hex }} title={hex} />
                    ))}
                  </div>
                </div>
                {analysis.suggestions.length > 0 && (
                  <div className="suggestion-stack">
                    {analysis.suggestions.map((s) => (
                      <button key={s.id} type="button" className="suggestion-btn" onClick={() => onApplySuggestion(s)}>
                        <span><strong>{s.label}</strong><small>{s.detail}</small></span>
                        <Wand2 size={12} />
                      </button>
                    ))}
                  </div>
                )}
                <button type="button" className="auto-enhance-inline" onClick={onAutoEnhance}>
                  <Sparkles size={13} /> One-Click AI Auto-Enhance
                </button>
                {aiDesc && (
                  <div className="ai-desc-box">
                    <div className="ai-desc-head">
                      <small>AI IMAGE DESCRIPTION</small>
                      <button type="button" className="link-reset" onClick={copyDescription}>
                        {descCopied ? <><Check size={10} /> Copied</> : <><Copy size={10} /> Copy</>}
                      </button>
                    </div>
                    <p>{aiDesc.summary}</p>
                    <small className="ai-desc-meta">Best for: {aiDesc.useCase}</small>
                  </div>
                )}
              </>
            ) : (
              <p className="ins-muted">Load any photo to inspect sharpness, exposure, palette &amp; smart framing.</p>
            )}
          </section>

          <section className="ins-card">
            <div className="ins-head">
              <span className="ins-kicker">SMART PRESETS</span>
              <small className="mono">{filteredPresets.length}</small>
            </div>
            <div className="preset-search-box">
              <Search size={13} />
              <input
                type="text"
                value={presetQuery}
                onChange={(e) => setPresetQuery(e.target.value)}
                placeholder={strings.presetSearch}
                aria-label="Search presets"
              />
            </div>
            <div className="preset-chips-scroll">
              {filteredPresets.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`mini-preset ${Number(width) === p.width && Number(height) === p.height ? 'active' : ''}`}
                  onClick={() => {
                    if (p.kind === 'exam' && p.raw) {
                      onSelectExamPreset?.(p.raw)
                    } else {
                      onApplySocialPreset(p)
                    }
                  }}
                >
                  <strong>{p.name}</strong>
                  <small className="mono">{p.tag}</small>
                </button>
              ))}
              {filteredPresets.length === 0 && (
                <p className="ins-muted" style={{ gridColumn: '1 / -1', margin: 0 }}>No matching preset.</p>
              )}
            </div>
          </section>

          <section className="ins-card">
            <div className="ins-head">
              <span className="ins-kicker"><Save size={11} /> {strings.savedPresets}</span>
              <small className="mono">{savedPresets.length}</small>
            </div>
            <form
              className="save-preset-row"
              onSubmit={(e) => {
                e.preventDefault()
                const nm = presetName.trim()
                if (!nm) return
                onSavePreset?.(nm)
                setPresetName('')
              }}
            >
              <input
                type="text"
                value={presetName}
                onChange={(e) => setPresetName(e.target.value)}
                placeholder={strings.presetNamePlaceholder}
                maxLength={28}
              />
              <button type="submit" disabled={!presetName.trim()} title={strings.savePreset}>
                <Save size={12} /> {lang === 'hi' ? 'सेव' : 'Save'}
              </button>
            </form>
            {savedPresets.length > 0 && (
              <div className="saved-preset-list">
                {savedPresets.map((sp) => (
                  <div key={sp.id} className="saved-preset-chip">
                    <button type="button" onClick={() => onApplySavedPreset?.(sp)}>
                      {sp.name}
                    </button>
                    <button
                      type="button"
                      className="saved-preset-del"
                      onClick={() => onDeleteSavedPreset?.(sp.id)}
                      aria-label={`Delete preset ${sp.name}`}
                    >
                      <Trash2 size={10} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="ins-card">
            <div className="ins-head">
              <span className="ins-kicker">DIMENSIONS &amp; ROTATE</span>
              <div className="seg-mini">
                <button type="button" className={sizeMode === 'pixels' ? 'active' : ''} onClick={() => setSizeMode('pixels')}>PX</button>
                <button type="button" className={sizeMode === 'percent' ? 'active' : ''} onClick={() => setSizeMode('percent')}>%</button>
              </div>
            </div>

            {sizeMode === 'pixels' ? (
              <div className="dim-grid">
                <label className="ins-field">
                  <span>Width</span>
                  <div className="ins-input">
                    <input type="number" min="1" value={width} onChange={(e) => onWidthChange(e.target.value)} placeholder="1080" />
                    <small>px</small>
                  </div>
                </label>
                <button
                  type="button"
                  className={`lock-btn ${locked ? 'locked' : ''}`}
                  onClick={() => setLocked(!locked)}
                  title={locked ? 'Unlock aspect ratio' : 'Lock aspect ratio'}
                >
                  {locked ? <Lock size={13} /> : <Unlock size={13} />}
                </button>
                <label className="ins-field">
                  <span>Height</span>
                  <div className="ins-input">
                    <input type="number" min="1" value={height} onChange={(e) => onHeightChange(e.target.value)} placeholder="1080" />
                    <small>px</small>
                  </div>
                </label>
              </div>
            ) : (
              <div className="pct-row">
                {[25, 50, 75, 100, 150, 200].map((val) => (
                  <button key={val} type="button" className={percent === val ? 'active' : ''} onClick={() => setPercent(val)}>
                    {val}%
                  </button>
                ))}
              </div>
            )}

            <div className="sub-row">
              <span className="sub-label">CROP RATIO</span>
              <button
                type="button"
                className={`smart-toggle ${smartCrop ? 'active' : ''}`}
                onClick={() => setSmartCrop((v) => !v)}
              >
                <Crosshair size={11} /> Smart Frame
              </button>
            </div>
            <div className="ratio-grid">
              {CROP_RATIOS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  className={cropRatio === item.value ? 'active' : ''}
                  onClick={() => {
                    setCropRatio(item.value)
                    if (item.value && sizeMode === 'pixels' && (width || dimensions.width)) {
                      const w = Number(width || dimensions.width)
                      onHeightChange(String(Math.max(1, Math.round(w / item.value))))
                    }
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="transform-strip">
              <button type="button" onClick={() => setRotation((r) => (r + 270) % 360)} title="Rotate left"><RotateCcw size={13} /></button>
              <button type="button" onClick={() => setRotation((r) => (r + 90) % 360)} title="Rotate right"><RotateCw size={13} /></button>
              <button type="button" className={flipH ? 'active' : ''} onClick={() => setFlipH((v) => !v)} title="Flip horizontal"><FlipHorizontal size={13} /></button>
              <button type="button" className={flipV ? 'active' : ''} onClick={() => setFlipV((v) => !v)} title="Flip vertical"><FlipVertical size={13} /></button>
              <span className="mono rot-val">{rotation}°</span>
            </div>

            <label className="slider-field" style={{ marginTop: 10 }}>
              <span>Straighten <b className="mono">{fineAngle > 0 ? `+${fineAngle}` : fineAngle}°</b></span>
              <input type="range" min="-25" max="25" step="0.5" value={fineAngle} onChange={(e) => setFineAngle(Number(e.target.value))} />
            </label>
          </section>
        </>
      )}

      {/* EDIT / ADJUST TAB */}
      {tab === 'edit' && (
        <>
          <section className="ins-card">
            <div className="ins-head">
              <span className="ins-kicker"><SlidersHorizontal size={11} /> LIGHT &amp; DETAIL</span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="link-reset" onClick={onUndo} disabled={!canUndo} title="Undo (Ctrl+Z)" style={{ opacity: canUndo ? 1 : 0.4 }}>
                  <Undo2 size={11} /> {strings.undo}
                </button>
                <button type="button" className="link-reset" onClick={onRedo} disabled={!canRedo} title="Redo (Ctrl+Shift+Z)" style={{ opacity: canRedo ? 1 : 0.4 }}>
                  <Redo2 size={11} /> {strings.redo}
                </button>
                <button type="button" className="link-reset" onClick={onResetAll}>{strings.reset}</button>
              </div>
            </div>

            <button type="button" className="auto-enhance-inline" onClick={onAutoEnhance} style={{ marginTop: 0, marginBottom: 12 }}>
              <Sparkles size={13} /> One-Click Photo Enhancer
            </button>

            <div className="pro-group-label">LIGHT</div>
            <div className="slider-stack">
              <label className="slider-field">
                <span>Exposure <b className="mono">{exposure > 0 ? `+${exposure}` : exposure}</b></span>
                <input type="range" min="-100" max="100" value={exposure} onChange={(e) => setExposure(Number(e.target.value))} />
              </label>
              <label className="slider-field">
                <span>Brightness <b className="mono">{brightness}%</b></span>
                <input type="range" min="40" max="160" value={brightness} onChange={(e) => setBrightness(Number(e.target.value))} />
              </label>
              <label className="slider-field">
                <span>Contrast <b className="mono">{contrast}%</b></span>
                <input type="range" min="40" max="170" value={contrast} onChange={(e) => setContrast(Number(e.target.value))} />
              </label>
              <label className="slider-field">
                <span>Highlights <b className="mono">{highlights > 0 ? `+${highlights}` : highlights}</b></span>
                <input type="range" min="-100" max="100" value={highlights} onChange={(e) => setHighlights(Number(e.target.value))} />
              </label>
              <label className="slider-field">
                <span>Shadows <b className="mono">{shadows > 0 ? `+${shadows}` : shadows}</b></span>
                <input type="range" min="-100" max="100" value={shadows} onChange={(e) => setShadows(Number(e.target.value))} />
              </label>
              <label className="slider-field">
                <span>Whites <b className="mono">{whites > 0 ? `+${whites}` : whites}</b></span>
                <input type="range" min="-100" max="100" value={whites} onChange={(e) => setWhites(Number(e.target.value))} />
              </label>
              <label className="slider-field">
                <span>Blacks <b className="mono">{blacks > 0 ? `+${blacks}` : blacks}</b></span>
                <input type="range" min="-100" max="100" value={blacks} onChange={(e) => setBlacks(Number(e.target.value))} />
              </label>
            </div>

            <div className="pro-group-label">COLOR</div>
            <div className="slider-stack">
              <label className="slider-field">
                <span>Temperature <b className="mono">{temperature > 0 ? `+${temperature}` : temperature}</b></span>
                <input type="range" min="-100" max="100" value={temperature} onChange={(e) => setTemperature(Number(e.target.value))} />
              </label>
              <label className="slider-field">
                <span>Tint <b className="mono">{tint > 0 ? `+${tint}` : tint}</b></span>
                <input type="range" min="-100" max="100" value={tint} onChange={(e) => setTint(Number(e.target.value))} />
              </label>
              <label className="slider-field">
                <span>Saturation <b className="mono">{saturation}%</b></span>
                <input type="range" min="0" max="200" value={saturation} onChange={(e) => setSaturation(Number(e.target.value))} />
              </label>
              <label className="slider-field">
                <span>Vibrance <b className="mono">{vibrance > 0 ? `+${vibrance}` : vibrance}</b></span>
                <input type="range" min="-100" max="100" value={vibrance} onChange={(e) => setVibrance(Number(e.target.value))} />
              </label>
              <label className="slider-field">
                <span>Hue <b className="mono">{hueRotate}°</b></span>
                <input type="range" min="-180" max="180" value={hueRotate} onChange={(e) => setHueRotate(Number(e.target.value))} />
              </label>
            </div>

            <div className="pro-group-label">DETAIL &amp; EFFECTS</div>
            <div className="slider-stack">
              <label className="slider-field">
                <span>Clarity <b className="mono">{clarity > 0 ? `+${clarity}` : clarity}</b></span>
                <input type="range" min="-100" max="100" value={clarity} onChange={(e) => setClarity(Number(e.target.value))} />
              </label>
              <label className="slider-field">
                <span>Texture <b className="mono">{texture > 0 ? `+${texture}` : texture}</b></span>
                <input type="range" min="-100" max="100" value={texture} onChange={(e) => setTexture(Number(e.target.value))} />
              </label>
              <label className="slider-field">
                <span>Sharpness / Blur Fixer <b className="mono">{sharpen}%</b></span>
                <input type="range" min="0" max="100" value={sharpen} onChange={(e) => setSharpen(Number(e.target.value))} />
              </label>
              <label className="slider-field">
                <span>Fade <b className="mono">{fade}%</b></span>
                <input type="range" min="0" max="100" value={fade} onChange={(e) => setFade(Number(e.target.value))} />
              </label>
              <label className="slider-field">
                <span>Vignette <b className="mono">{vignette}%</b></span>
                <input type="range" min="0" max="80" value={vignette} onChange={(e) => setVignette(Number(e.target.value))} />
              </label>
              <label className="slider-field">
                <span>Grain <b className="mono">{grain}%</b></span>
                <input type="range" min="0" max="100" value={grain} onChange={(e) => setGrain(Number(e.target.value))} />
              </label>
              <label className="slider-field">
                <span>Blur <b className="mono">{blur}px</b></span>
                <input type="range" min="0" max="10" value={blur} onChange={(e) => setBlur(Number(e.target.value))} />
              </label>
              <label className="slider-field">
                <span>Opacity <b className="mono">{opacity}%</b></span>
                <input type="range" min="10" max="100" value={opacity} onChange={(e) => setOpacity(Number(e.target.value))} />
              </label>
              <label className="slider-field">
                <span>Noise Reduction <b className="mono">{denoise}%</b></span>
                <input type="range" min="0" max="100" value={denoise} onChange={(e) => setDenoise(Number(e.target.value))} />
              </label>
              <label className="slider-field">
                <span>AI Shadow Remover <b className="mono">{shadowRemove}%</b></span>
                <input type="range" min="0" max="100" value={shadowRemove} onChange={(e) => setShadowRemove(Number(e.target.value))} />
              </label>
              <label className="slider-field">
                <span>AI Face Lighting <b className="mono">{faceLighting}%</b></span>
                <input type="range" min="0" max="100" value={faceLighting} onChange={(e) => setFaceLighting(Number(e.target.value))} />
              </label>
            </div>
          </section>

          <section className="ins-card">
            <div className="ins-head">
              <span className="ins-kicker"><Sparkles size={11} /> PORTRAIT &amp; PRIVACY</span>
            </div>
            <div className="slider-stack">
              <label className="slider-field">
                <span>Face Retouch / Smooth <b className="mono">{beautify}%</b></span>
                <input type="range" min="0" max="100" value={beautify} onChange={(e) => setBeautify(Number(e.target.value))} />
              </label>
              <label className="slider-field">
                <span>Skin Enhancer <b className="mono">{skinRetouch}%</b></span>
                <input type="range" min="0" max="100" value={skinRetouch} onChange={(e) => setSkinRetouch(Number(e.target.value))} />
              </label>
              <label className="slider-field">
                <span>Teeth Whitening <b className="mono">{teethWhiten}%</b></span>
                <input type="range" min="0" max="100" value={teethWhiten} onChange={(e) => setTeethWhiten(Number(e.target.value))} />
              </label>
              <label className="slider-field">
                <span>Red Eye Remover <b className="mono">{redEye}%</b></span>
                <input type="range" min="0" max="100" value={redEye} onChange={(e) => setRedEye(Number(e.target.value))} />
              </label>
              <label className="slider-field">
                <span>Face Blur (Privacy) <b className="mono">{faceBlur}%</b></span>
                <input type="range" min="0" max="100" value={faceBlur} onChange={(e) => setFaceBlur(Number(e.target.value))} />
              </label>
            </div>
            <p className="ins-hint" style={{ marginTop: 8 }}>Face Blur uses the AI Focus point — toggle AI Focus on the canvas to reposition it.</p>
          </section>

          <section className="ins-card">
            <div className="ins-head">
              <span className="ins-kicker"><Eraser size={11} /> AI CLEANUP &amp; UPSCALE</span>
            </div>
            <div className="quick-jump-grid">
              <button type="button" className="quick-jump-btn" onClick={() => onSelectView?.('enhance')}>
                <Sparkles size={13} />
                <span><strong>Image Upscaler</strong><small>2× / 4× HD enlarge</small></span>
                <ArrowUpRight size={12} />
              </button>
              <button type="button" className="quick-jump-btn" onClick={() => onOpenCreatorTool?.('inpaint')}>
                <Eraser size={13} />
                <span><strong>Object &amp; Watermark</strong><small>Brush spot remover</small></span>
                <ArrowUpRight size={12} />
              </button>
            </div>
          </section>
        </>
      )}

      {/* EFFECTS & FILTERS TAB */}
      {tab === 'effects' && (
        <>
          <section className="ins-card">
            <div className="ins-head">
              <span className="ins-kicker"><Palette size={11} /> ONE-CLICK FILTERS</span>
              <small className="mono">{PHOTO_FILTERS.length}</small>
            </div>
            <div className="lut-grid photo-filter-scroll">
              {PHOTO_FILTERS.map((fx) => {
                const active =
                  brightness === fx.brightness &&
                  contrast === fx.contrast &&
                  saturation === fx.saturation &&
                  hueRotate === (fx.hueRotate || 0) &&
                  vignette === (fx.vignette || 0) &&
                  grain === (fx.grain || 0) &&
                  blur === fx.blur &&
                  grayscale === fx.grayscale &&
                  sepia === fx.sepia
                return (
                  <button
                    key={fx.id}
                    type="button"
                    title={fx.effect}
                    className={`lut-tile ${active ? 'active' : ''}`}
                    onClick={() => {
                      setBrightness(fx.brightness)
                      setContrast(fx.contrast)
                      setSaturation(fx.saturation)
                      setHueRotate(fx.hueRotate || 0)
                      setVignette(fx.vignette || 0)
                      setGrain(fx.grain || 0)
                      setBlur(fx.blur)
                      setGrayscale(fx.grayscale)
                      setSepia(fx.sepia)
                    }}
                  >
                    <span className="lut-swatch" style={{ background: fx.swatch }} />
                    <small>{fx.label}</small>
                  </button>
                )
              })}
            </div>
            <div className="toggle-pair">
              <button type="button" className={grayscale ? 'active' : ''} onClick={() => setGrayscale((v) => !v)}>B&amp;W Mono</button>
              <button type="button" className={sepia ? 'active' : ''} onClick={() => setSepia((v) => !v)}>Warm Sepia</button>
            </div>
          </section>

          <section className="ins-card">
            <div className="ins-head">
              <span className="ins-kicker"><Sparkles size={11} /> ADVANCED FX</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {artEffect !== 'none' && (
                  <button type="button" className="link-reset" onClick={() => setArtEffect('none')}>Clear</button>
                )}
                <small className="mono">{ADVANCED_EFFECTS.length}</small>
              </div>
            </div>
            <div className="lut-grid photo-filter-scroll">
              {ADVANCED_EFFECTS.map((fx) => (
                <button
                  key={fx.id}
                  type="button"
                  title={fx.desc}
                  className={`lut-tile ${artEffect === fx.id ? 'active' : ''}`}
                  onClick={() => setArtEffect(artEffect === fx.id ? 'none' : fx.id)}
                >
                  <span className="lut-swatch" style={{ background: fx.swatch }} />
                  <small>{fx.label}</small>
                </button>
              ))}
            </div>
            {artEffect !== 'none' && (
              <label className="slider-field" style={{ marginTop: 10 }}>
                <span>Effect Intensity <b className="mono">{artIntensity}%</b></span>
                <input type="range" min="15" max="100" value={artIntensity} onChange={(e) => setArtIntensity(Number(e.target.value))} />
              </label>
            )}
          </section>

          <section className="ins-card">
            <div className="ins-head">
              <span className="ins-kicker"><Sparkles size={11} /> PHOTO RESTORATION</span>
            </div>
            <div className="slider-stack">
              <label className="slider-field">
                <span>Old Photo Restoration <b className="mono">{restore}%</b></span>
                <input type="range" min="0" max="100" value={restore} onChange={(e) => setRestore(Number(e.target.value))} />
              </label>
              <label className="slider-field">
                <span>AI Photo Colorizer <b className="mono">{colorize}%</b></span>
                <input type="range" min="0" max="100" value={colorize} onChange={(e) => setColorize(Number(e.target.value))} />
              </label>
              <label className="slider-field">
                <span>Auto White Balance <b className="mono">{autoWB}%</b></span>
                <input type="range" min="0" max="100" value={autoWB} onChange={(e) => setAutoWB(Number(e.target.value))} />
              </label>
            </div>
          </section>
        </>
      )}

      {/* TEXT, WATERMARK, LOGO, BORDER & SHADOW TAB */}
      {tab === 'text' && (
        <>
          <section className="ins-card">
            <div className="ins-head">
              <span className="ins-kicker"><Type size={11} /> ADD TEXT &amp; WATERMARK</span>
              {photoText && <button type="button" className="link-reset" onClick={() => setPhotoText('')}>Clear</button>}
            </div>
            <label className="ins-field">
              <span>Text / Watermark</span>
              <div className="ins-input">
                <input
                  type="text"
                  value={photoText}
                  onChange={(e) => setPhotoText(e.target.value)}
                  placeholder="e.g. © Rohit Studio · Sample"
                  maxLength={60}
                />
              </div>
            </label>
            <div className="caption-controls" style={{ marginTop: 10 }}>
              <div className="seg-mini" style={{ flex: 1 }}>
                {['top', 'center', 'bottom'].map((pos) => (
                  <button key={pos} type="button" className={photoTextPos === pos ? 'active' : ''} onClick={() => setPhotoTextPos(pos)} disabled={watermarkTiled}>
                    {pos.toUpperCase()}
                  </button>
                ))}
              </div>
              <input type="color" value={photoTextColor} onChange={(e) => setPhotoTextColor(e.target.value)} className="caption-color-pick" />
              <button type="button" className={`tool-pill ${photoTextBg ? 'active' : ''}`} onClick={() => setPhotoTextBg((v) => !v)} disabled={watermarkTiled}>
                BG
              </button>
            </div>
            <label className="slider-field" style={{ marginTop: 12 }}>
              <span>Text Size <b className="mono">{photoTextSize}px</b></span>
              <input type="range" min="18" max="90" value={photoTextSize} onChange={(e) => setPhotoTextSize(Number(e.target.value))} />
            </label>
            <div className="seg-mini" style={{ width: '100%', marginTop: 10 }}>
              {PHOTO_TEXT_FONTS.map((f) => (
                <button key={f.id} type="button" className={photoTextFont === f.stack ? 'active' : ''} onClick={() => setPhotoTextFont(f.stack)}>
                  {f.label}
                </button>
              ))}
            </div>
            <label className="tile-wm-toggle">
              <input
                type="checkbox"
                checked={watermarkTiled}
                onChange={(e) => setWatermarkTiled(e.target.checked)}
              />
              <span>Repeat as diagonal tiled watermark</span>
            </label>
            {watermarkTiled && (
              <label className="slider-field" style={{ marginTop: 10 }}>
                <span>Watermark Opacity <b className="mono">{Math.round(watermarkOpacity * 100)}%</b></span>
                <input type="range" min="10" max="80" value={Math.round(watermarkOpacity * 100)} onChange={(e) => setWatermarkOpacity(Number(e.target.value) / 100)} />
              </label>
            )}
          </section>

          <section className="ins-card">
            <div className="ins-head">
              <span className="ins-kicker"><Sparkles size={11} /> STICKERS &amp; BADGES</span>
              {stickerId !== 'none' && (
                <button type="button" className="link-reset" onClick={() => setStickerId('none')}>Clear</button>
              )}
            </div>
            <div className="photo-sticker-grid">
              {PHOTO_STICKERS.filter((s) => s.id !== 'none').map((s) => (
                <button
                  key={s.id}
                  type="button"
                  title={s.label}
                  className={`photo-sticker-tile ${stickerId === s.id ? 'active' : ''} ${s.isBadge ? 'is-badge' : ''}`}
                  style={s.isBadge ? { backgroundColor: s.bg, color: '#ffffff' } : undefined}
                  onClick={() => setStickerId(stickerId === s.id ? 'none' : s.id)}
                >
                  {s.glyph}
                </button>
              ))}
            </div>
            {stickerId !== 'none' && (
              <>
                <div className="seg-mini logo-corner-grid" style={{ marginTop: 10 }}>
                  {LOGO_CORNERS.map((c) => (
                    <button key={c.id} type="button" className={stickerPos === c.id ? 'active' : ''} onClick={() => setStickerPos(c.id)}>
                      {c.label}
                    </button>
                  ))}
                </div>
                <div className="slider-stack" style={{ marginTop: 10 }}>
                  <label className="slider-field">
                    <span>Sticker Size <b className="mono">{stickerSize}px</b></span>
                    <input type="range" min="28" max="140" value={stickerSize} onChange={(e) => setStickerSize(Number(e.target.value))} />
                  </label>
                  <label className="slider-field">
                    <span>Sticker Opacity <b className="mono">{Math.round(stickerOpacity * 100)}%</b></span>
                    <input type="range" min="20" max="100" value={Math.round(stickerOpacity * 100)} onChange={(e) => setStickerOpacity(Number(e.target.value) / 100)} />
                  </label>
                </div>
              </>
            )}
          </section>

          <section className="ins-card">
            <div className="ins-head">
              <span className="ins-kicker"><ImagePlus size={11} /> ADD LOGO</span>
              {logoUrl && (
                <button type="button" className="link-reset" onClick={onClearLogo}>
                  <Trash2 size={11} /> Remove
                </button>
              )}
            </div>
            <input
              ref={logoInputRef}
              type="file"
              hidden
              accept="image/*"
              onChange={(e) => {
                onUploadLogo?.(e.target.files?.[0])
                e.currentTarget.value = ''
              }}
            />
            {!logoUrl ? (
              <button type="button" className="logo-upload-btn" onClick={() => logoInputRef.current?.click()}>
                <ImagePlus size={15} /> Upload PNG / Logo Overlay
              </button>
            ) : (
              <>
                <div className="logo-preview-row">
                  <img src={logoUrl} alt="Logo preview" className="logo-thumb" />
                  <button type="button" className="tool-pill" onClick={() => logoInputRef.current?.click()}>
                    Replace Logo
                  </button>
                </div>
                <div className="seg-mini logo-corner-grid">
                  {LOGO_CORNERS.map((c) => (
                    <button key={c.id} type="button" className={logoCorner === c.id ? 'active' : ''} onClick={() => setLogoCorner(c.id)}>
                      {c.label}
                    </button>
                  ))}
                </div>
                <div className="slider-stack" style={{ marginTop: 10 }}>
                  <label className="slider-field">
                    <span>Logo Size <b className="mono">{Math.round(logoScale * 100)}%</b></span>
                    <input type="range" min="8" max="45" value={Math.round(logoScale * 100)} onChange={(e) => setLogoScale(Number(e.target.value) / 100)} />
                  </label>
                  <label className="slider-field">
                    <span>Opacity <b className="mono">{Math.round(logoOpacity * 100)}%</b></span>
                    <input type="range" min="15" max="100" value={Math.round(logoOpacity * 100)} onChange={(e) => setLogoOpacity(Number(e.target.value) / 100)} />
                  </label>
                </div>
              </>
            )}
          </section>

          <section className="ins-card">
            <div className="ins-head">
              <span className="ins-kicker"><Frame size={11} /> ADD BORDER &amp; SHADOW</span>
              {(borderWidth > 0 || dropShadow > 0) && (
                <button
                  type="button"
                  className="link-reset"
                  onClick={() => { setBorderWidth(0); setDropShadow(0) }}
                >
                  Clear
                </button>
              )}
            </div>
            <div className="slider-stack">
              <label className="slider-field">
                <span>Border Width <b className="mono">{borderWidth}px</b></span>
                <input type="range" min="0" max="60" value={borderWidth} onChange={(e) => setBorderWidth(Number(e.target.value))} />
              </label>
              <div className="border-color-row">
                <small>Border Color</small>
                <div className="border-swatches">
                  {BORDER_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      className={`border-dot ${borderColor === hex ? 'active' : ''}`}
                      style={{ backgroundColor: hex }}
                      onClick={() => setBorderColor(hex)}
                      aria-label={`Set border color ${hex}`}
                    />
                  ))}
                  <input type="color" value={borderColor} onChange={(e) => setBorderColor(e.target.value)} className="caption-color-pick" />
                </div>
              </div>
              <label className="slider-field">
                <span>Drop Shadow <b className="mono">{dropShadow}px</b></span>
                <input type="range" min="0" max="60" value={dropShadow} onChange={(e) => setDropShadow(Number(e.target.value))} />
              </label>
            </div>
            <p className="ins-hint" style={{ marginTop: 8 }}>PNG / WEBP keep outer shadow background transparent when Border Width is 0.</p>
          </section>
        </>
      )}

      {/* ALWAYS-PINNED EXPORT CARD */}
      <section className="ins-card export-pin">
        <div className="ins-head">
          <span className="ins-kicker">EXPORT &amp; COMPRESS</span>
        </div>
        <div className="format-row">
          {FORMAT_OPTIONS.map((opt) => {
            const disabled = opt.mime === 'image/avif' && !avifSupported
            return (
              <button
                key={opt.mime}
                type="button"
                disabled={disabled}
                className={format === opt.mime ? 'active' : ''}
                onClick={() => setFormat(opt.mime)}
                title={disabled ? 'AVIF not supported by this browser' : opt.note}
              >
                {opt.label}
              </button>
            )
          })}
        </div>

        <div className="target-row">
          <label className="ins-field">
            <span>Target Size (0 = quality mode)</span>
            <div className="ins-input target-input">
              <input type="number" min="0" max="5000" value={targetSize} onChange={(e) => setTargetSize(Number(e.target.value))} />
              <select
                value={targetUnit}
                onChange={(e) => {
                  const next = e.target.value
                  if (targetSize) {
                    setTargetSize(next === 'MB' ? Number((targetSize / 1024).toFixed(2)) : Math.round(targetSize * 1024))
                  }
                  setTargetUnit(next)
                }}
              >
                <option value="KB">KB</option>
                <option value="MB">MB</option>
              </select>
            </div>
          </label>
        </div>

        <div className="kb-pills">
          {[20, 50, 100, 200, 500].map((kb) => (
            <button
              key={kb}
              type="button"
              className={targetUnit === 'KB' && targetSize === kb ? 'active' : ''}
              onClick={() => { setTargetSize(kb); setTargetUnit('KB') }}
            >
              {kb}KB
            </button>
          ))}
        </div>

        <label className="slider-field">
          <span>Quality <b className="mono">{quality}%</b></span>
          <input type="range" min="30" max="100" value={quality} onChange={(e) => setQuality(Number(e.target.value))} />
        </label>

        {estimatedBytes > 0 && (
          <div className="est-size-row">
            <span>{strings.estSize}</span>
            <strong className="mono">{estW}×{estH} · ~{formatBytes(estimatedBytes)}</strong>
          </div>
        )}

        {error && <p className="ins-error" role="alert" style={{ marginTop: 8 }}>{error}</p>}

        <div className="ins-cta" style={{ marginTop: 10 }}>
          <button type="button" className="btn-lime full" disabled={!file || busy} onClick={onExport}>
            {busy ? strings.processing : strings.exportBtn}
          </button>
          {resultUrl && (
            <div className="export-action-row">
              <button type="button" className="btn-cyan" onClick={onDownload}>
                <ArrowDownToLine size={15} /> {strings.saveBtn} ({formatBytes(resultBytes)})
              </button>
              <button type="button" className="btn-ghost" onClick={onCopyImage} title="Copy image to clipboard">
                {copied ? <Check size={14} /> : <Copy size={14} />}
                {copied ? 'Copied' : strings.copyBtn}
              </button>
            </div>
          )}
        </div>
      </section>

      {history.length > 0 && (
        <section className="ins-card history-card">
          <div className="ins-head">
            <span className="ins-kicker">{strings.recentExports}</span>
            <button type="button" className="link-reset" onClick={onClearSession} title={strings.clearSession}>
              <Trash2 size={10} /> {strings.clearSession}
            </button>
          </div>
          <div className="history-list">
            {history.slice(0, 4).map((item) => (
              <button
                key={item.id}
                type="button"
                className="history-item"
                onClick={() => {
                  const link = document.createElement('a')
                  link.href = item.url
                  link.download = item.filename
                  link.click()
                }}
              >
                <img src={item.url} alt="" />
                <span><strong>{item.dims}</strong><small className="mono">{item.size} · {item.ext.toUpperCase()}</small></span>
                <ArrowDownToLine size={12} />
              </button>
            ))}
          </div>
        </section>
      )}
    </aside>
  )
}
